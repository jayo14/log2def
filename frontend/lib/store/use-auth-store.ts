import { create } from 'zustand';
import { authApi, getAuthToken, removeAuthToken } from '../api';

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  preferred_university?: string;
  tier?: 'basic' | 'pro';
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  login: (credentials: any) => Promise<any>;
  register: (data: any) => Promise<any>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setUser: (user: User | null) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: true,
  error: null,

  setUser: (user) => set({ user }),
  clearError: () => set({ error: null }),

  refreshUser: async () => {
    try {
      const currentToken = getAuthToken();
      if (!currentToken) {
        set({ user: null, token: null, isLoading: false, error: null });
        return;
      }
      set({ token: currentToken });
      const userData = await authApi.getCurrentUser();
      set({ user: userData, isLoading: false, error: null });
    } catch (err: any) {
      if (err.status === 401 || err.status === 403) {
        removeAuthToken();
        set({ user: null, token: null, isLoading: false, error: err.message || 'Session expired' });
      } else {
        set({ isLoading: false, error: err.message || 'Could not verify user session' });
      }
    }
  },

  login: async (credentials: any) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authApi.login(credentials);
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem('log2def_active_project_id');
        } catch {}
      }
      set({ user: res.user, token: res.access, isLoading: false, error: null });
      return res;
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Login failed' });
      throw err;
    }
  },

  register: async (data: any) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authApi.register(data);
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem('log2def_active_project_id');
        } catch {}
      }
      set({ user: res.user, token: res.tokens.access, isLoading: false, error: null });
      return res;
    } catch (err: any) {
      set({ isLoading: false, error: err.message || 'Registration failed' });
      throw err;
    }
  },

  logout: () => {
    void authApi.logout();
    removeAuthToken();
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('log2def_active_project_id');
      } catch {}
      // Drop anything the service worker cached for this user (shared devices).
      try {
        navigator.serviceWorker?.controller?.postMessage({ type: 'CLEAR_USER_CACHES' });
        void caches?.delete('log2def-runtime-v1.0.2');
      } catch {}
    }
    set({ user: null, token: null, isLoading: false, error: null });
  },
}));
