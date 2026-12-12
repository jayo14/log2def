export interface FieldCompleteness {
  field: string;
  label: string;
  status: 'Found' | 'Missing' | 'Uncertain';
  confidence: number;
  value: any;
  required: boolean;
  provenance?: {
    status: 'RECORDED' | 'INFERRED' | 'MISSING';
    source_page_id?: number | null;
    source_page_num?: number | null;
    reasoning?: string | null;
  };
}

export interface CompletenessResult {
  is_complete: boolean;
  can_generate: boolean;
  overall_score: number;
  missing_required_fields: string[];
  uncertain_fields: string[];
  field_status: Record<string, FieldCompleteness>;
  blocking_reasons: string[];
  date_validation: {
    is_valid: boolean;
    errors: string[];
    warnings: string[];
  };
}

export function getApiBaseUrl(): string {
  // 1. If explicitly configured with a public URL, use it
  if (process.env.NEXT_PUBLIC_API_URL) {
    const pub = process.env.NEXT_PUBLIC_API_URL.trim().replace(/\/+$/, '');
    return pub || '/api';
  }

  // 2. In browser context: use relative '/api' proxy path (forwarded by next.config.ts)
  if (typeof window !== 'undefined') {
    return '/api';
  }

  // 3. In server / SSR context: fallback to backend internal URL
  return (
    process.env.BACKEND_INTERNAL_URL ||
    process.env.BACKEND_API_URL ||
    'http://127.0.0.1:8000/api'
  ).trim().replace(/\/+$/, '');
}

const TOKEN_KEY = 'log2def_token';
const REFRESH_KEY = 'log2def_refresh';

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(REFRESH_KEY);
}

export function setAuthToken(token: string, refresh?: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(TOKEN_KEY, token);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
    scheduleTokenRefresh();
  }
}

export function removeAuthToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem('log2def_user');
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = null;
  }
}

/** Seconds since epoch at which a JWT expires, or null if it cannot be read. */
export function tokenExpiry(token: string | null): number | null {
  if (!token) return null;
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')));
    return typeof json.exp === 'number' ? json.exp : null;
  } catch {
    return null;
  }
}

let refreshInFlight: Promise<boolean> | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Exchange the refresh token for a new access token (single flight).
 * Returns true on success. Only an explicit rejection (400/401) ends the session;
 * network errors keep the tokens so the user can retry when back online.
 */
export function refreshAccessToken(): Promise<boolean> {
  if (refreshInFlight) return refreshInFlight;
  const refresh = getRefreshToken();
  if (!refresh) return Promise.resolve(false);
  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/auth/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      });
      if (res.ok) {
        const data = await res.json();
        setAuthToken(data.access, data.refresh);
        return true;
      }
      if (res.status === 400 || res.status === 401) removeAuthToken();
      return false;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

/** Refresh shortly before the access token expires so raw fetch() callers keep working. */
export function scheduleTokenRefresh() {
  if (typeof window === 'undefined') return;
  if (refreshTimer) clearTimeout(refreshTimer);
  const exp = tokenExpiry(getAuthToken());
  if (!exp || !getRefreshToken()) return;
  const delayMs = Math.max(5_000, exp * 1000 - Date.now() - 2 * 60_000);
  refreshTimer = setTimeout(() => { void refreshAccessToken(); }, delayMs);
}

async function ensureFreshToken() {
  const exp = tokenExpiry(getAuthToken());
  if (exp && exp * 1000 - Date.now() < 30_000 && getRefreshToken()) {
    await refreshAccessToken();
  }
}

if (typeof window !== 'undefined') {
  scheduleTokenRefresh();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void ensureFreshToken().then(scheduleTokenRefresh);
  });
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {},
  _retriedAfterRefresh = false
): Promise<T> {
  const isAuthEndpoint = /^\/?auth\/(login|register|token|password-reset|logout)/.test(endpoint);
  if (!isAuthEndpoint) await ensureFreshToken();
  const token = getAuthToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  };

  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // If not FormData, default content-type to application/json
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const baseUrl = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  let lastError: any = null;
  const isIdempotentOrSafe = !options.method || ['GET', 'HEAD', 'PATCH', 'PUT'].includes(options.method.toUpperCase());
  const maxRetries = isIdempotentOrSafe ? 2 : 1;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(`${baseUrl}${cleanEndpoint}`, {
        ...options,
        headers,
      });

      if (response.status === 401 && token && !isAuthEndpoint && !_retriedAfterRefresh && getRefreshToken()) {
        if (await refreshAccessToken()) {
          const retryOptions = { ...options, headers: { ...(options.headers as Record<string, string> || {}) } };
          delete (retryOptions.headers as Record<string, string>)['Authorization'];
          return apiRequest<T>(endpoint, retryOptions, true);
        }
      }

      if (!response.ok) {
        // If transient server error (502, 503, 504) and we have retries left, backoff and retry
        if ([502, 503, 504].includes(response.status) && attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
          continue;
        }

        let errorDetail = `Request failed with status ${response.status}`;
        let errJson: any = null;
        try {
          errJson = await response.json();
          if (errJson.error) {
            errorDetail = errJson.error;
          } else if (errJson.detail) {
            errorDetail = errJson.detail;
          } else if (typeof errJson === 'object' && errJson !== null) {
            const messages: string[] = [];
            for (const [key, val] of Object.entries(errJson)) {
              const text = Array.isArray(val) ? val.join(' ') : String(val);
              if (key === 'non_field_errors') {
                messages.push(text);
              } else {
                messages.push(`${key}: ${text}`);
              }
            }
            if (messages.length > 0) {
              errorDetail = messages.join('. ');
            } else {
              errorDetail = JSON.stringify(errJson);
            }
          }
        } catch {
          // fallback to status text
          errorDetail = response.statusText || errorDetail;
        }
        const errObj: any = new Error(errorDetail);
        errObj.status = response.status;
        errObj.data = errJson;
        throw errObj;
      }

      if (response.status === 204) {
        return {} as T;
      }

      return response.json();
    } catch (err: any) {
      lastError = err;
      // If it's a client error (e.g. 400 Bad Request, 401 Unauthorized, 404), do not retry
      if (err?.status && err.status < 500) {
        throw err;
      }
      // If network failure / connection timed out / SSL glitch and we have retries left, wait and retry
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

export interface UploadProgressEvent {
  loaded: number;
  total: number;
  percentage: number;
}

export function uploadFileWithProgress<T = any>(
  endpoint: string,
  formData: FormData,
  onProgress?: (progress: UploadProgressEvent) => void
): Promise<T> {
  return ensureFreshToken().then(() => new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const token = getAuthToken();
    const baseUrl = getApiBaseUrl();
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

    xhr.open('POST', `${baseUrl}${cleanEndpoint}`);

    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          const percentage = Math.min(99, Math.round((event.loaded / event.total) * 100));
          onProgress({
            loaded: event.loaded,
            total: event.total,
            percentage,
          });
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (onProgress) {
            onProgress({ loaded: 1, total: 1, percentage: 100 });
          }
          resolve(data as T);
        } catch {
          resolve(xhr.responseText as unknown as T);
        }
      } else {
        try {
          const err = JSON.parse(xhr.responseText);
          const msg =
            err.error ||
            err.detail ||
            (err.messages ? err.messages.join(', ') : `Upload failed with status ${xhr.status}`);
          reject(new Error(msg));
        } catch {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error during file upload. Please check your internet connection.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('Upload timed out. For very large files, please ensure a stable connection.'));
    };

    // 25 minutes timeout to reliably support large files (500MB+)
    xhr.timeout = 25 * 60 * 1000;

    xhr.send(formData);
  }));
}

// Auth API
export const authApi = {
  login: async (credentials: any) => {
    const res = await apiRequest<{ access: string; refresh: string; user: any }>('/auth/login/', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    setAuthToken(res.access, res.refresh);
    if (typeof window !== 'undefined') {
      localStorage.setItem('log2def_user', JSON.stringify(res.user));
    }
    return res;
  },

  register: async (data: any) => {
    const res = await apiRequest<{ tokens: { access: string; refresh: string }; user: any }>('/auth/register/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    setAuthToken(res.tokens.access, res.tokens.refresh);
    if (typeof window !== 'undefined') {
      localStorage.setItem('log2def_user', JSON.stringify(res.user));
    }
    return res;
  },

  logout: async () => {
    const refresh = getRefreshToken();
    if (!refresh) return;
    try {
      await fetch(`${getApiBaseUrl()}/auth/logout/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      });
    } catch {
      // best effort: the refresh token also expires on its own
    }
  },

  getCurrentUser: async () => {
    return apiRequest('/auth/me/');
  },

  requestPasswordReset: async (email: string) => {
    return apiRequest<{ detail: string }>('/auth/password-reset/', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  confirmPasswordReset: async (data: { token: string; password: string; password_confirm: string }) => {
    return apiRequest<{ detail: string }>('/auth/password-reset/confirm/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getAiStatus: async () => {
    return apiRequest('/ai/status/');
  },
};

// Projects API
export const projectsApi = {
  list: async () => {
    return apiRequest<any[]>('/projects/');
  },

  get: async (id: number | string) => {
    return apiRequest(`/projects/${id}/`);
  },

  create: async (data: any) => {
    return apiRequest('/projects/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  update: async (id: number | string, data: any) => {
    return apiRequest(`/projects/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  delete: async (id: number | string) => {
    return apiRequest(`/projects/${id}/`, {
      method: 'DELETE',
    });
  },

  uploadGuideline: async (id: number | string, formData: FormData) => {
    return apiRequest(`/projects/${id}/upload-guideline/`, {
      method: 'POST',
      body: formData,
    });
  },

  // Documents
  uploadDocument: async (
    projectId: number | string,
    formData: FormData,
    onProgress?: (progress: UploadProgressEvent) => void
  ) => {
    return uploadFileWithProgress(`/projects/${projectId}/documents/`, formData, onProgress);
  },

  reorderDocuments: async (projectId: number | string, order: { id: number; page_index: number }[]) => {
    return apiRequest(`/projects/${projectId}/documents/reorder/`, {
      method: 'PATCH',
      body: JSON.stringify({ order }),
    });
  },

  deleteDocument: async (projectId: number | string, docId: number | string) => {
    return apiRequest(`/projects/${projectId}/documents/${docId}/`, {
      method: 'DELETE',
    });
  },

  reprocessDocument: async (projectId: number | string, docId: number | string) => {
    return apiRequest(`/projects/${projectId}/documents/${docId}/reprocess/`, {
      method: 'POST',
    });
  },

  updatePage: async (projectId: number | string, pageId: number | string, data: any) => {
    return apiRequest(`/projects/${projectId}/pages/${pageId}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  // Logbook Entries
  getLogbookEntries: async (projectId: number | string) => {
    return apiRequest<any[]>(`/projects/${projectId}/logbook-entries/`);
  },

  createLogbookEntry: async (projectId: number | string, data: any) => {
    return apiRequest(`/projects/${projectId}/logbook-entries/`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateLogbookEntry: async (projectId: number | string, entryId: number | string, data: any) => {
    return apiRequest(`/projects/${projectId}/logbook-entries/${entryId}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  deleteLogbookEntry: async (projectId: number | string, entryId: number | string) => {
    return apiRequest(`/projects/${projectId}/logbook-entries/${entryId}/`, {
      method: 'DELETE',
    });
  },

  bulkVerifyEntries: async (projectId: number | string, entryIds?: number[]) => {
    return apiRequest(`/projects/${projectId}/logbook-entries/bulk-verify/`, {
      method: 'POST',
      body: JSON.stringify({ entry_ids: entryIds }),
    });
  },

  // Completeness & Missing Information
  getCompleteness: async (projectId: number | string) => {
    return apiRequest<CompletenessResult>(`/projects/${projectId}/completeness/`);
  },

  updateMissingInfo: async (projectId: number | string, data: Record<string, any>) => {
    return apiRequest<{ success: boolean; message: string; project: any }>(`/projects/${projectId}/missing-info/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  getGuidedIntake: async <T = unknown>(projectId: number | string) => {
    return apiRequest<T>(`/projects/${projectId}/intake/`);
  },

  saveGuidedIntakeAnswer: async <T = unknown>(projectId: number | string, key: string, answer: unknown) => {
    return apiRequest<T>(`/projects/${projectId}/intake/`, {
      method: 'PATCH',
      body: JSON.stringify({ key, answer }),
    });
  },

  saveGuidedIntakeAnswers: async <T = unknown>(projectId: number | string, answers: Record<string, unknown>) => {
    return apiRequest<T>(`/projects/${projectId}/intake/`, {
      method: 'PATCH',
      body: JSON.stringify({ answers }),
    });
  },

  getReportImages: async (projectId: number | string) => {
    return apiRequest<any[]>(`/projects/${projectId}/report-images/`);
  },

  uploadReportImage: async (projectId: number | string, formData: FormData) => {
    return apiRequest(`/projects/${projectId}/report-images/`, {
      method: 'POST',
      body: formData,
    });
  },

  updateReportImage: async (projectId: number | string, imageId: number | string, data: Record<string, unknown>) => {
    return apiRequest(`/projects/${projectId}/report-images/${imageId}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  deleteReportImage: async (projectId: number | string, imageId: number | string) => {
    return apiRequest(`/projects/${projectId}/report-images/${imageId}/`, { method: 'DELETE' });
  },

  reorderReportImages: async (projectId: number | string, order: number[]) => {
    return apiRequest(`/projects/${projectId}/report-images/reorder/`, {
      method: 'PATCH',
      body: JSON.stringify({ order }),
    });
  },

  // Report & Sections
  getReport: async (projectId: number | string) => {
    return apiRequest(`/projects/${projectId}/report/`);
  },

  getReportPageStatus: async (projectId: number | string) => {
    return apiRequest(`/projects/${projectId}/report/page-status/`);
  },

  generateReport: async (projectId: number | string, forceAll: boolean = false) => {
    return apiRequest(`/projects/${projectId}/report/generate/`, {
      method: 'POST',
      body: JSON.stringify({ force_all: forceAll }),
    });
  },

  updateSection: async (projectId: number | string, sectionId: number | string, data: any) => {
    return apiRequest(`/projects/${projectId}/report/sections/${sectionId}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  regenerateSection: async (projectId: number | string, sectionId: number | string) => {
    return apiRequest(`/projects/${projectId}/report/sections/${sectionId}/regenerate/`, {
      method: 'POST',
    });
  },

  
  // Report Version Control

  getReportVersions: async (projectId: number | string) => {
    return apiRequest<any[]>(`/projects/${projectId}/report/versions/`);
  },

  createReportVersion: async (projectId: number | string, summary?: string) => {
    return apiRequest(`/projects/${projectId}/report/versions/`, {
      method: 'POST',
      body: JSON.stringify({ summary }),
    });
  },

  revertReportVersion: async (projectId: number | string, versionId: number | string) => {
    return apiRequest(`/projects/${projectId}/report/versions/${versionId}/revert/`, {
      method: 'POST',
    });
  },

  // Payment & Delivery Orders
  getPayments: async (projectId: number | string) => {
    return apiRequest<any[]>(`/projects/${projectId}/payments/`);
  },

  // Squad Payment Gateway
  squadInitialize: async (projectId: number | string, data: any) => {
    return apiRequest<{
      checkout_url: string;
      transaction_reference: string;
      order_reference: string;
      amount: string;
      amount_kobo: number;
      currency: string;
      status: string;
    }>(`/projects/${projectId}/squad/initialize/`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  squadVerify: async (projectId: number | string, transactionRef: string) => {
    return apiRequest<{
      transaction_reference: string;
      order_reference: string;
      squad_status: string;
      squad_amount: number | null;
      squad_currency: string;
      order_status: string;
      amount_matches: boolean;
      currency_matches: boolean;
    }>(`/projects/${projectId}/squad/verify/?transaction_ref=${encodeURIComponent(transactionRef)}`);
  },

  trackEvent: async (
    projectId: number | string,
    eventData: { step_name: string; screen_id: string; event_type: string; metadata?: Record<string, any> }
  ) => {
    return apiRequest(`/projects/${projectId}/events/`, {
      method: 'POST',
      body: JSON.stringify(eventData),
    });
  },

  // Document Export Download URLs & Asynchronous Status
  getExportDocxUrl: (projectId: number | string) => {
    return `${getApiBaseUrl()}/projects/${projectId}/export/docx/`;
  },

  getExportPdfUrl: (projectId: number | string) => {
    return `${getApiBaseUrl()}/projects/${projectId}/export/pdf/`;
  },

  getExportStatus: async (
    projectId: number | string,
    format: 'pdf' | 'docx' = 'pdf',
    trigger: boolean = false,
    timeout: number = 0
  ) => {
    const q = new URLSearchParams({
      doc_format: format,
      format,
      trigger: String(trigger),
    });
    if (timeout > 0) q.set('timeout', String(timeout));
    return apiRequest<{
      project_id: number;
      format: string;
      status: 'idle' | 'processing' | 'ready' | 'failed';
      progress_percent: number;
      download_url: string | null;
      filename: string | null;
      error: string | null;
    }>(`/projects/${projectId}/export/status/?${q.toString()}`);
  },

  pollProjectStatus: async (
    projectId: number | string,
    options: { since?: string; timeout?: number } = {}
  ) => {
    const { since = '', timeout = 15 } = options;
    const q = new URLSearchParams();
    if (since) q.set('since', since);
    if (timeout > 0) q.set('timeout', String(timeout));
    const qs = q.toString() ? `?${q.toString()}` : '';
    return apiRequest<{
      project_id: number;
      has_changes: boolean;
      state_hash: string;
      docs: { total: number; processed: number; errors: number; all_done: boolean };
      entries: { total: number; verified: number };
      report: { generated: boolean; version: number; sections_count: number };
    }>(`/projects/${projectId}/poll/${qs}`);
  },

  downloadWithSignedUrl: async (downloadUrl: string, filename?: string) => {
    const fullUrl = downloadUrl.startsWith('http') ? downloadUrl : `${getApiBaseUrl()}${downloadUrl.startsWith('/') ? '' : '/'}${downloadUrl}`;
    const token = getAuthToken();
    const res = await fetch(fullUrl, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'siwes_report';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  },

  downloadDocx: async (projectId: number | string, filename: string = 'siwes_report.docx') => {
    const token = getAuthToken();
    const res = await fetch(`${getApiBaseUrl()}/projects/${projectId}/export/docx/`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) throw new Error('DOCX download failed');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  },

  downloadPdf: async (projectId: number | string, filename: string = 'siwes_report.pdf') => {
    const token = getAuthToken();
    const res = await fetch(`${getApiBaseUrl()}/projects/${projectId}/export/pdf/`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) throw new Error('PDF download failed');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  },

  // Defence
  generateDefenceQuestions: async (projectId: number | string) => {
    return apiRequest<any[]>(`/projects/${projectId}/defence/generate/`, {
      method: 'POST',
    });
  },

  getDefenceQuestions: async (projectId: number | string) => {
    return apiRequest<any[]>(`/projects/${projectId}/defence/questions/`);
  },

  updateDefenceQuestion: async (projectId: number | string, questionId: number | string, data: any) => {
    return apiRequest(`/projects/${projectId}/defence/questions/${questionId}/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  recordDefenceSession: async (projectId: number | string, data: any) => {
    return apiRequest(`/projects/${projectId}/defence/session/`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getDefenceSlides: async (projectId: number | string) => {
    return apiRequest<{ slides: any[]; total_slides: number; project_title: string }>(
      `/projects/${projectId}/defence/slides/`
    );
  },

  regenerateDefenceSlides: async (projectId: number | string) => {
    return apiRequest<{ slides: any[]; total_slides: number; project_title: string }>(
      `/projects/${projectId}/defence/slides/`,
      { method: 'POST' }
    );
  },

  getDefenceScript: async (projectId: number | string) => {
    return apiRequest<{ script: string; estimated_duration_minutes: number; project_title: string }>(
      `/projects/${projectId}/defence/script/`
    );
  },

  regenerateDefenceScript: async (projectId: number | string) => {
    return apiRequest<{ script: string; estimated_duration_minutes: number; project_title: string }>(
      `/projects/${projectId}/defence/script/`,
      { method: 'POST' }
    );
  },
};

// Configuration & System Feature Flags API
export const configApi = {
  getFeatureFlags: async () => {
    return apiRequest<Record<string, boolean>>('/config/flags/');
  },
};
