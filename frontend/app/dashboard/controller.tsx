'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  useProjectStore,
  useReportStore,
} from '@/lib/store';
import { getApiBaseUrl, getAuthToken, projectsApi } from '@/lib/api';
import { detectDeviceOS, isStandaloneApp, DeviceOS } from '@/lib/device';
import { validReportImageCaption } from '@/lib/report-images';
import { SN, GS, SEC, RECOMMENDATION_SUGGESTIONS, FLD, COLLEGES, INSTITUTIONS, CAMPUS_LOCATIONS, LogPage, LogEntry, ReportImage, formatBytes } from './constants';

// All dashboard state, effects and handlers. Views receive this object as `ctx`.
export function useDashboardController() {
  const { user, logout, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();

  // Redirect to login if user is not authenticated
  useEffect(() => {
    if (!isAuthLoading && !user && !getAuthToken()) {
      router.push('/login?redirect=/dashboard');
    }
  }, [isAuthLoading, user, router]);

  const {
    projects,
    activeProject,
    fetchProjects,
    fetchActiveProject,
    ensureActiveProject,
    createProject,
    switchProject,
    updateActiveProject,
    deleteProject,
    clearActiveProject,
    uploadDocument,
    deleteDocument,
    reorderDocuments,
    reprocessDocument,
    fetchLogbookEntries,
    createLogbookEntry,
    updateLogbookEntry,
    deleteLogbookEntry,
    bulkVerifyEntries,
    fetchCompleteness,
    updateMissingInfo,
    payments,
    fetchPayments,
    initiateSquadPayment,
    verifySquadPayment,
    isSwitchingProject,
    switchingProjectId,
    getWorkspaceFromCache,
    setWorkspaceCache,
    clearWorkspaceCache,
  } = useProjectStore();

  const {
    report: dbReport,
    fetchReport,
    generateReport: storeGenerateReport,
    saveSection,
    isGeneratingReport,
    resetReportState,
  } = useReportStore();

  // Primary navigation tab: 'home' | 'logbooks' | 'reports' | 'settings'
  const [currentTab, setCurrentTab] = useState<'home' | 'logbooks' | 'reports' | 'settings'>('home');
  const [inFlow, setInFlow] = useState<boolean>(false);
  const [isScrolled, setIsScrolled] = useState<boolean>(false);
  const [isHydrated, setIsHydrated] = useState<boolean>(false);

  // Logbook screen sub-view: 'pages' | 'report'
  const [logbookView, setLogbookView] = useState<'pages' | 'report'>('pages');

  // Wizard Flow step: 1 to 7
  const [step, setStep] = useState<number>(1);
  const [method, setMethod] = useState<'manual' | 'photos'>('manual');

  const userFullName = user
    ? [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username
    : '';

  const isPro = Boolean(
    activeProject?.tier === 'pro' ||
    activeProject?.is_pro === true ||
    (user as any)?.tier === 'pro'
  );

  const [details, setDetails] = useState<Record<string, string>>({
    name: userFullName,
    inst: '',
    fac: 'College of Basic Science',
    degree: '',
    dept: '',
    matric: '',
    co: '',
    addr: '',
    unit: '',
    start: '',
    end: '',
    sup: '',
    isup: '',
  });
  const [fieldSources, setFieldSources] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSavingStep4, setIsSavingStep4] = useState(false);
  const [step4SaveError, setStep4SaveError] = useState<string | null>(null);
  const [shortDurationConfirmed, setShortDurationConfirmed] = useState<boolean>(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  // Step 4: Organisation 4-screen flow state
  const [orgScreen, setOrgScreen] = useState<1 | 2 | 3 | 4>(1);
  const [orgWhat, setOrgWhat] = useState<string>('');
  const [orgWhen, setOrgWhen] = useState<string>('');
  const [orgWhere, setOrgWhere] = useState<string>('');
  const [orgObjectives, setOrgObjectives] = useState<string>('');
  const [orgPasteMode, setOrgPasteMode] = useState<boolean>(false);
  const [orgPasteText, setOrgPasteText] = useState<string>('');
  const [orgNotSure, setOrgNotSure] = useState<boolean>(false);
  const [headTitle, setHeadTitle] = useState<string>('');
  const [orgUnits, setOrgUnits] = useState<string[]>(['Technical Department', 'Operations Unit', 'Administration']);
  const [newUnitInput, setNewUnitInput] = useState<string>('');
  const [studentUnit, setStudentUnit] = useState<string>('');
  const [supervisorTitle, setSupervisorTitle] = useState<string>('');
  const [customTreeText, setCustomTreeText] = useState<string>('');
  const [isEditingTree, setIsEditingTree] = useState<boolean>(false);

  // Step 5: Your Experience state
  const [experienceDuties, setExperienceDuties] = useState<string>('');
  const [experienceAdditional, setExperienceAdditional] = useState<string>('');
  const [experienceTools, setExperienceTools] = useState<string[]>(['VS Code', 'Git', 'Linux', 'Python']);
  const [newToolInput, setNewToolInput] = useState<string>('');
  const [challengesNone, setChallengesNone] = useState<boolean>(true);
  const [challengeText, setChallengeText] = useState<string>('');
  const [solutionText, setSolutionText] = useState<string>('');
  const [challenge2Text, setChallenge2Text] = useState<string>('');
  const [solution2Text, setSolution2Text] = useState<string>('');
  const [showSecondPair, setShowSecondPair] = useState<boolean>(false);
  const [selectedRecommendations, setSelectedRecommendations] = useState<string[]>([]);
  const [customRecommendation, setCustomRecommendation] = useState<string>('');

  // Step 6: Extras state (all optional)
  const [dedicationText, setDedicationText] = useState<string>('');
  const [acknowledgementText, setAcknowledgementText] = useState<string>('');

  const [pages, setPages] = useState<LogPage[]>([]);
  const [reading, setReading] = useState<boolean>(false);
  const [readProgress, setReadProgress] = useState<number>(0);
  const [readDone, setReadDone] = useState<boolean>(false);

  const [entries, setEntries] = useState<LogEntry[]>([]);

  // Step 7 report generation state: 0: not started, 1: generating, 2: ready
  const [genState, setGenState] = useState<0 | 1 | 2>(0);
  const [genProgress, setGenProgress] = useState<number>(0);
  const [genError, setGenError] = useState<string | null>(null);

  // Guided-intake state used by Step 4 missing-info routing and Step 5 blocked-
  // generation recovery. Kept in local state so the wizard can focus the first
  // missing field without re-fetching on every render.
  const [intake, setIntake] = useState<Record<string, any>>({});
  const [intakeLoading, setIntakeLoading] = useState<boolean>(false);
  const [intakeFocusKey, setIntakeFocusKey] = useState<string | null>(null);
  const [savingOrganisation, setSavingOrganisation] = useState(false);
  const [organisationError, setOrganisationError] = useState('');
  const intakeRefs = useRef<
    Record<string, HTMLTextAreaElement | HTMLInputElement | HTMLSelectElement | null>
  >({});
  const [lastGenerateBlock, setLastGenerateBlock] = useState<{
    missing: string[];
    labels: string[];
    canGenerate: boolean;
  } | null>(null);
  const [reportImages, setReportImages] = useState<ReportImage[]>([]);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState('');

  // Report editor / preview state (Housed in Logbook screen)
  const [editorTab, setEditorTab] = useState<'edit' | 'prev'>('edit');
  const [currentSectionIdx, setCurrentSectionIdx] = useState<number>(0);
  const [chapterEdits, setChapterEdits] = useState<Record<number, string>>({});
  const [isRefreshingQuality, setIsRefreshingQuality] = useState(false);
  const [saveStatusText, setSaveStatusText] = useState<'saved' | 'saving'>('saved');

  // Payment & Checkout State
  const [checkoutModal, setCheckoutModal] = useState<'digital' | 'delivery' | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'transfer'>('card');
  const [hasPaidDigital, setHasPaidDigital] = useState<boolean>(false);
  const [downloadLoading, setDownloadLoading] = useState<boolean>(false);

  const [paymentSuccess, setPaymentSuccess] = useState<{
    type: 'digital' | 'delivery';
    txRef: string;
    deliveryDetails?: {
      location: string;
      customAddress: string;
      date: string;
      recipient: string;
      phone: string;
    };
  } | null>(null);

  // Delivery form state (for NGN 4,000 physical print & binding delivery)
  const [deliveryData, setDeliveryData] = useState({
    recipientName: '',
    phone: '',
    campusLocation: CAMPUS_LOCATIONS[0],
    customAddress: '',
    deliveryDate: '',
    notes: '',
  });

  // OS-Aware PWA Installation state
  const [deviceOS, setDeviceOS] = useState<DeviceOS>('pc');
  // Default to "not installed" until hydration resolves; defaults to true caused
  // the install button to flash in after the mount effect corrected the value.
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallModal, setShowInstallModal] = useState<boolean>(false);
  // Persist "Got it" dismissal so the install sheet does not recur after the user
  // has explicitly dismissed it (or once the app is actually installed).
  const [installDismissed, setInstallDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('log2def_install_dismissed') === 'true';
    } catch {
      return false;
    }
  });

  // Multi-report & project management state
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState<boolean>(false);
  const [isCreateReportModalOpen, setIsCreateReportModalOpen] = useState<boolean>(false);
  const [isCreatingReport, setIsCreatingReport] = useState<boolean>(false);
  const [projectToDelete, setProjectToDelete] = useState<any | null>(null);
  const [reportsFilter, setReportsFilter] = useState<'all' | 'ready' | 'in_progress'>('all');
  const [projectSearchQuery, setProjectSearchQuery] = useState<string>('');
  const loadedProjectIdRef = useRef<number | null>(null);
  const switchSequenceRef = useRef<number>(0);
  const isSwitchingRef = useRef<boolean>(false);
  const switchingToIdRef = useRef<number | null>(null);

  // Close project switcher dropdown on Escape key
  useEffect(() => {
    if (!isProjectDropdownOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsProjectDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isProjectDropdownOpen]);

  useEffect(() => {
    try {
      const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
      setDeliveryData(prev => ({
        ...prev,
        recipientName: prev.recipientName || userFullName,
        deliveryDate: prev.deliveryDate || tomorrow,
      }));
    } catch {
      // fallback
    }
  }, [userFullName]);

  // Fetch the guided-intake (report interview) answers once the active project is
  // known, so Step 4 can render the required fields and Step 5 can recover from a
  // blocked generation by focusing the first missing field.
  useEffect(() => {
    const pid =
      activeProject?.id ||
      useProjectStore.getState().activeProject?.id;
    if (!pid || isSwitchingRef.current || loadedProjectIdRef.current === pid) return;

    let cancelled = false;
    setIntakeLoading(true);
    if (typeof projectsApi?.getGuidedIntake === 'function') {
      projectsApi.getGuidedIntake(pid)
        .then((data: any) => {
          if (!cancelled) {
            const ans = (data?.answers || data || {}) as Record<string, any>;
            setIntake((prev) => (Object.keys(ans || {}).length ? ans : prev));

            if (ans.organisation_what) setOrgWhat(ans.organisation_what);
            if (ans.organisation_not_sure !== undefined) setOrgNotSure(Boolean(ans.organisation_not_sure));
            if (ans.organisation_when_where) {
              const match = ans.organisation_when_where.match(/^(\d{4})\s*(.*)$/);
              if (match) {
                setOrgWhen(match[1]);
                if (match[2]) setOrgWhere(match[2]);
              } else {
                setOrgWhere(ans.organisation_when_where);
              }
            }
            if (ans.organisation_objectives) setOrgObjectives(ans.organisation_objectives);
            if (ans.organisation_paste_text) {
              setOrgPasteText(ans.organisation_paste_text);
              if (!ans.organisation_objectives || ans.organisation_objectives === ans.organisation_paste_text) {
                setOrgPasteMode(true);
              }
            }
            if (ans.head_title) setHeadTitle(ans.head_title);
            if (Array.isArray(ans.organisation_units) && ans.organisation_units.length > 0) {
              setOrgUnits(ans.organisation_units);
            }
            if (ans.student_unit) setStudentUnit(ans.student_unit);
            if (ans.supervisor_title) setSupervisorTitle(ans.supervisor_title);
            if (ans.organogram_tree) setCustomTreeText(ans.organogram_tree);

            if (ans.duties) setExperienceDuties(ans.duties);
            if (ans.challenge_pairs) {
              setChallengesNone(Boolean(ans.challenge_pairs.none));
              if (Array.isArray(ans.challenge_pairs.pairs) && ans.challenge_pairs.pairs.length > 0) {
                setChallengeText(ans.challenge_pairs.pairs[0].challenge || '');
                setSolutionText(ans.challenge_pairs.pairs[0].solution || '');
                if (ans.challenge_pairs.pairs.length > 1) {
                  setShowSecondPair(true);
                  setChallenge2Text(ans.challenge_pairs.pairs[1].challenge || '');
                  setSolution2Text(ans.challenge_pairs.pairs[1].solution || '');
                }
              }
            }
            if (ans.recommendations) {
              const recLines = ans.recommendations.split('\n').map((s: string) => s.trim()).filter(Boolean);
              setSelectedRecommendations(recLines.filter((l: string) => RECOMMENDATION_SUGGESTIONS.includes(l)));
              const custom = recLines.filter((l: string) => !RECOMMENDATION_SUGGESTIONS.includes(l)).join('\n');
              if (custom) setCustomRecommendation(custom);
            }
            if (ans.dedication) setDedicationText(ans.dedication);
            if (ans.acknowledgement) setAcknowledgementText(ans.acknowledgement);
          }
        })
        .catch(() => {
          if (!cancelled) {
            // Keep any previously fetched answers; the interview route is the
            // authoritative place to fix guided-intake fields.
          }
        })
        .finally(() => {
          if (!cancelled) setIntakeLoading(false);
        });
    } else {
      setIntakeLoading(false);
    }
    return () => {
      cancelled = true;
    };
  }, [activeProject?.id]);

  useEffect(() => {
    const pid = activeProject?.id || useProjectStore.getState().activeProject?.id;
    if (!pid || isSwitchingRef.current || loadedProjectIdRef.current === pid) return;
    if (typeof projectsApi?.getReportImages === 'function') {
      projectsApi.getReportImages(pid)
        .then((items) => setReportImages(items || []))
        .catch(() => setReportImages([]));
    }
  }, [activeProject?.id]);

  // Clear the focus key after it has been applied, so a re-render (for example after
  // the user saves the focused field) does not re-focus the same field.
  useEffect(() => {
    if (!intakeFocusKey) return;
    const el = intakeRefs.current[intakeFocusKey];
    if (!el || typeof el.focus !== 'function') return;
    el.focus();
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    // Clear immediately after focusing; the setTimeout in startGenerating's catch
    // block is what triggers the mount-and-focus path, and this effect covers the
    // case where the key is already set when Step 4 renders.
    setIntakeFocusKey(null);
  }, [intakeFocusKey]);

  // Bottom sheet modal state for editing details & entries
  const [activeSheet, setActiveSheet] = useState<
    | { type: 'editWeek'; index: number }
    | { type: 'editField'; key: string; label: string }
    | { type: 'editDetails' }
    | null
  >(null);

  // Camera overlay state
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraFacingMode, setCameraFacingMode] = useState<'environment' | 'user'>('environment');
  const [retakeIndex, setRetakeIndex] = useState<number>(-1);
  const [cameraFlash, setCameraFlash] = useState<boolean>(false);

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string>('');
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const scrRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Render editor content only when the section changes. We deliberately do NOT
  // bind innerHTML via dangerouslySetInnerHTML on every render: typing triggers
  // setChapterEdits, which would re-render and clobber the DOM node under the
  // caret, throwing the cursor to the top of the editor. Setting innerHTML here
  // (and in the section-tab handlers) keeps the caret where the user is editing.
  useEffect(() => {
    if (!editorRef.current) return;
    const target = getSectionHtml(currentSectionIdx);
    // Only rewrite the editor DOM when the section content actually changes.
    // Resetting innerHTML on every switch clobbers the caret and scroll position,
    // so skip it when the target content is already what's on screen.
    if (editorRef.current.innerHTML !== target) {
      editorRef.current.innerHTML = target;
    }
    editorRef.current.focus();
  }, [currentSectionIdx]);
  const camInputRef = useRef<HTMLInputElement>(null);
  const lastSavedDetailsRef = useRef<string>('');
  const lastSavedStep4Ref = useRef<string>('');
  const lastSavedStep5Ref = useRef<string>('');
  const lastSavedStep6Ref = useRef<string>('');

  // Show Toast helper
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage('');
    }, 2300);
  }, []);

  // Detect OS and listen for PWA install eligibility
  useEffect(() => {
    const os = detectDeviceOS();
    setDeviceOS(os);
    const standalone = isStandaloneApp();
    setIsInstalled(standalone);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstalled(false);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowInstallModal(false);
      setInstallDismissed(true);
      try {
        localStorage.setItem('pwa_installed', 'true');
        localStorage.setItem('log2def_install_dismissed', 'true');
      } catch {}
      showToast('Log2Def installed successfully!');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [showToast]);

  const handleInstallClick = () => {
    if (installDismissed) return; // respect an explicit dismissal: do not re-open
    if (deviceOS === 'android' && deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choice: any) => {
        if (choice?.outcome === 'accepted') {
          setIsInstalled(true);
          setInstallDismissed(true);
          try {
            localStorage.setItem('pwa_installed', 'true');
            localStorage.setItem('log2def_install_dismissed', 'true');
          } catch {}
          showToast('Log2Def installed successfully!');
        }
        setDeferredPrompt(null);
      });
    } else {
      setShowInstallModal(true);
    }
  };

  // Sync user info on mount without overwriting active project student particulars
  useEffect(() => {
    if (user) {
      const name = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username;
      if (name) {
        setDetails((prev) => {
          if (prev.name && prev.name !== userFullName) return prev;
          if (activeProject?.full_name) return prev;
          return { ...prev, name };
        });
        setDeliveryData((prev) => ({ ...prev, recipientName: prev.recipientName || name }));
      }
    }
  }, [user]);

  // Report chapter templates
  const getSectionDefaultHtml = (i: number): string => {
    const N = details.name || userFullName || '[STUDENT NAME]';
    const C = details.co || '[ORGANISATION NAME]';
    const A = details.addr || answers.addr || '[ORGANISATION ADDRESS]';
    const c = 'style="text-align:center"';
    const per = `${details.start || answers.start || '[START DATE]'} to ${details.end || answers.end || '[END DATE]'}`;

    const chapters = [
      `<p ${c}><b>TECHNICAL REPORT ON THE STUDENT INDUSTRIAL WORK EXPERIENCE SCHEME (SIWES)</b></p><p ${c}>Undertaken at<br><b>${C}</b><br>${A}</p><p ${c}>BY<br><b>${N}</b><br>${details.matric || ''}<br>${details.dept || ''}</p><p ${c}>${details.inst || ''}<br>${per}</p>`,
      `<p ${c}><b>CERTIFICATION</b></p><p>This is to certify that ${N} (${details.matric || ''}) completed the industrial training at ${C}.</p><p>________________<br>Industry-based supervisor${details.sup ? ': ' + details.sup : ''}</p><p>________________<br>Institution-based supervisor${details.isup ? ': ' + details.isup : ''}</p>`,
      `<p ${c}><b>DEDICATION</b></p><p>[Add your dedication here.]</p>`,
      `<p ${c}><b>ACKNOWLEDGEMENT</b></p><p>[Add your acknowledgements here.]</p>`,
      `<p ${c}><b>ABSTRACT</b></p><p>This report presents the industrial training of ${N} at ${C}. It covers the organisation, the activities recorded in the logbook, the skills gained and the challenges met.</p>`,
      `<p><b>CHAPTER ONE: INTRODUCTION</b></p><p>The Student Industrial Work Experience Scheme (SIWES) exposes students to practical work in their field. This report describes the training of ${N} at ${C}.</p>`,
      `<p><b>CHAPTER TWO: ORGANISATION PROFILE</b></p><p>${C} is located at ${A}.${details.unit ? ' The student worked in the ' + details.unit + ' unit.' : ''}</p><p>[Add the company’s background, structure and services.]</p>`,
      `<p><b>CHAPTER THREE: TRAINING ACTIVITIES</b></p>${entries.map((e) => `<p>Week ${e.w}: ${e.t}</p>`).join('')}`,
      `<p><b>CHAPTER FOUR: SKILLS AND EXPERIENCE</b></p><p>Skills worked on in the recorded activities: ${Array.from(new Set(entries.map((e) => e.tools).filter(Boolean))).join(', ')}.</p><p>[Add challenges you met and how you solved them.]</p>`,
      `<p><b>CHAPTER FIVE: CONCLUSION AND RECOMMENDATIONS</b></p><p>[Add your conclusion and recommendations.]</p>`,
      `<p ${c}><b>REFERENCES</b></p><p>[Add references, if you used any.]</p>`,
    ];

    return chapters[i] || '';
  };

  // Maps 28 backend institutional sections into the 11 presentation views
  const getSectionForChapterTab = (tabIdx: number, sections: any[]) => {
    if (!sections || !sections.length) return null;
    if (sections.some((section) => section.section_key === 'ch1_importance')) return sections[tabIdx] || null;
    switch (tabIdx) {
      case 0:
        return sections.find((s) => s.section_key === 'cover') || sections.find((s) => s.section_key === 'title_page') || sections[0];
      case 1:
        return sections.find((s) => s.section_key === 'certification');
      case 2:
        return sections.find((s) => s.section_key === 'dedication');
      case 3:
        return sections.find((s) => s.section_key === 'acknowledgements');
      case 4:
        return sections.find((s) => s.section_key === 'abstract');
      case 5:
        return sections.find((s) => s.section_key === 'ch1_background') || sections.find((s) => s.chapter_number === 1);
      case 6:
        return sections.find((s) => s.section_key === 'ch2_org_profile') || sections.find((s) => s.chapter_number === 2);
      case 7:
        return sections.find((s) => s.section_key === 'ch3_training_env') || sections.find((s) => s.chapter_number === 3);
      case 8:
        return sections.find((s) => s.section_key === 'ch4_skills') || sections.find((s) => s.chapter_number === 4);
      case 9:
        return sections.find((s) => s.section_key === 'ch5_summary') || sections.find((s) => s.chapter_number === 5);
      case 10:
        return sections.find((s) => s.section_key === 'references');
      default:
        return sections[tabIdx] || null;
    }
  };

  const mapBackendSectionsToChapters = (sections: any[]): Record<number, string> => {
    const edits: Record<number, string> = {};
    if (!sections || sections.length === 0) return edits;
    if (sections.some((section) => section.section_key === 'ch1_importance')) {
      sections.forEach((section, index) => { edits[index] = section.content || ''; });
      return edits;
    }

    const findByKey = (k: string) => sections.find((s) => s.section_key === k)?.content || '';
    const findByChapter = (chapNum: number) =>
      sections
        .filter((s) => s.chapter_number === chapNum)
        .map((s) => `<h3>${s.title}</h3>${s.content}`)
        .join('<br/><br/>');

    // 0: Cover page
    edits[0] = findByKey('cover') || findByKey('title_page') || getSectionDefaultHtml(0);
    // 1: Certification
    edits[1] = findByKey('certification') || getSectionDefaultHtml(1);
    // 2: Dedication
    edits[2] = findByKey('dedication') || getSectionDefaultHtml(2);
    // 3: Acknowledgement
    edits[3] = findByKey('acknowledgements') || getSectionDefaultHtml(3);
    // 4: Abstract
    edits[4] = findByKey('abstract') || getSectionDefaultHtml(4);
    // 5: Chapter 1: Introduction
    edits[5] = findByChapter(1) || getSectionDefaultHtml(5);
    // 6: Chapter 2: Organisation profile
    edits[6] = findByChapter(2) || getSectionDefaultHtml(6);
    // 7: Chapter 3: Training activities
    edits[7] = findByChapter(3) || getSectionDefaultHtml(7);
    // 8: Chapter 4: Skills and experience
    edits[8] = findByChapter(4) || getSectionDefaultHtml(8);
    // 9: Chapter 5: Conclusion
    edits[9] = findByChapter(5) || getSectionDefaultHtml(9);
    // 10: References
    edits[10] = findByChapter(6) || findByKey('references') || getSectionDefaultHtml(10);

    return edits;
  };

  // Zero-bleed workspace state reset: cleanly purges all memory of previous report
  const resetAllWorkspaceState = useCallback(() => {
    setPages([]);
    setEntries([]);
    setGenState(0);
    setGenProgress(0);
    setGenError(null);
    setChapterEdits({});
    resetReportState();
    setIntake({});
    setReportImages([]);
    setReadDone(false);
    setReading(false);
    setReadProgress(0);
    setHasPaidDigital(false);
    setPaymentSuccess(null);
    setShortDurationConfirmed(false);
    setCurrentSectionIdx(0);

    // Reset Step 4 Organisation state
    setOrgScreen(1);
    setOrgWhat('');
    setOrgWhen('');
    setOrgWhere('');
    setOrgObjectives('');
    setOrgPasteMode(false);
    setOrgPasteText('');
    setOrgNotSure(false);
    setHeadTitle('');
    setOrgUnits(['Technical Department', 'Operations Unit', 'Administration']);
    setStudentUnit('');
    setSupervisorTitle('');
    setCustomTreeText('');
    setIsEditingTree(false);

    // Reset Step 5 Experience state
    setExperienceDuties('');
    setExperienceAdditional('');
    setExperienceTools(['VS Code', 'Git', 'Linux', 'Python']);
    setChallengesNone(true);
    setChallengeText('');
    setSolutionText('');
    setChallenge2Text('');
    setSolution2Text('');
    setShowSecondPair(false);
    setSelectedRecommendations([]);
    setCustomRecommendation('');

    // Reset Step 6 Extras state
    setDedicationText('');
    setAcknowledgementText('');

    // Clear autosave dirty check hashes
    lastSavedDetailsRef.current = '';
    lastSavedStep4Ref.current = '';
    lastSavedStep5Ref.current = '';
    lastSavedStep6Ref.current = '';
  }, [resetReportState]);

  // Apply workspace data cleanly into state and synchronize autosave baseline hashes
  const applyWorkspaceData = useCallback(
    (
      freshProj: any,
      entriesData: any[],
      repData: any,
      paymentsData: any[],
      intakeData: any,
      imagesData: any[]
    ) => {
      // 1. Hydrate project details & source documents
      if (freshProj) {
        const loadedDetails = {
          name: freshProj.full_name || '',
          matric: freshProj.matric_number || '',
          dept: freshProj.department || '',
          fac: freshProj.college || freshProj.faculty_school || 'College of Basic Science',
          degree: freshProj.degree || '',
          inst: freshProj.university_name || '',
          co: freshProj.organization_name || '',
          addr: freshProj.organization_address || '',
          unit: freshProj.industry_department || '',
          start: freshProj.training_start_date ? freshProj.training_start_date.slice(0, 10) : '',
          end: freshProj.training_end_date ? freshProj.training_end_date.slice(0, 10) : '',
          sup: freshProj.industry_supervisor_name || '',
          isup: freshProj.institution_supervisor_name || '',
        };
        setDetails(loadedDetails);
        lastSavedDetailsRef.current = JSON.stringify(loadedDetails);

        if (freshProj.source_documents && freshProj.source_documents.length > 0) {
          setPages(
            freshProj.source_documents.map((d: any) => ({
              id: d.id,
              n: d.original_filename || `Page ${d.page_index + 1}`,
              pdf: d.file_type === 'pdf',
              th:
                d.presigned_url ||
                (d.file
                  ? d.file.startsWith('http')
                    ? d.file
                    : `${getApiBaseUrl().replace(/\/api\/?$/, '')}${d.file.startsWith('/') ? '' : '/'}${d.file}`
                  : ''),
              status: d.status,
            }))
          );
          setReadDone(true);
        } else {
          setPages([]);
          setReadDone(false);
        }
      } else {
        setPages([]);
        setReadDone(false);
      }

      // 2. Hydrate logbook entries
      if (entriesData && entriesData.length > 0) {
        setEntries(
          entriesData.map((e: any) => ({
            id: e.id,
            w: e.week_number || 1,
            t: e.verified_text || e.raw_text || e.activity_summary || '',
            area: e.technical_area || 'Practical Engineering',
            tools: e.tools_used || '',
            u:
              e.is_flagged ||
              (e.confidence_scores?.overall !== undefined && e.confidence_scores?.overall < 0.75)
                ? 1
                : 0,
            ph: e.department_unit || 'activity details',
            ok: e.is_verified ? 1 : 0,
          }))
        );
      } else {
        setEntries([]);
      }

      // 3. Hydrate report sections and compiled state
      if (repData && repData.sections && repData.sections.length > 0) {
        const hasContent = repData.sections.some(
          (s: any) => s.content && s.content.trim().length > 20
        );
        if (hasContent) {
          setGenState(2);
          setChapterEdits(mapBackendSectionsToChapters(repData.sections));
        } else {
          setGenState(0);
          setChapterEdits({});
        }
        useReportStore.setState({
          report: repData,
          activeSectionId: repData.sections[0]?.id || null,
          sectionDrafts: repData.sections.reduce((acc: any, s: any) => {
            acc[s.id] = s.content || '';
            return acc;
          }, {}),
          isLoadingReport: false,
        });
      } else {
        setGenState(0);
        setChapterEdits({});
        useReportStore.getState().resetReportState();
      }

      // 4. Hydrate payment orders
      if (paymentsData && paymentsData.length > 0) {
        const isPaid = paymentsData.some((p: any) => p.status === 'paid');
        setHasPaidDigital(isPaid);
        useProjectStore.setState({ payments: paymentsData });
      } else {
        setHasPaidDigital(false);
        useProjectStore.setState({ payments: [] });
      }

      // 5. Hydrate guided intake answers
      if (intakeData) {
        const rawIntake = intakeData as any;
        const ans = (rawIntake?.answers || rawIntake || {}) as Record<string, any>;
        setIntake(ans);
        setOrgWhat(ans.organisation_what || '');
        setOrgNotSure(Boolean(ans.organisation_not_sure));
        if (ans.organisation_when_where) {
          const match = ans.organisation_when_where.match(/^(\d{4})\s*(.*)$/);
          if (match) {
            setOrgWhen(match[1]);
            setOrgWhere(match[2] || '');
          } else {
            setOrgWhen('');
            setOrgWhere(ans.organisation_when_where);
          }
        } else {
          setOrgWhen('');
          setOrgWhere('');
        }
        setOrgObjectives(ans.organisation_objectives || '');
        if (ans.organisation_paste_text) {
          setOrgPasteText(ans.organisation_paste_text);
          if (!ans.organisation_objectives || ans.organisation_objectives === ans.organisation_paste_text) {
            setOrgPasteMode(true);
          } else {
            setOrgPasteMode(false);
          }
        } else {
          setOrgPasteText('');
          setOrgPasteMode(false);
        }
        setHeadTitle(ans.head_title || '');
        if (Array.isArray(ans.organisation_units) && ans.organisation_units.length > 0) {
          setOrgUnits(ans.organisation_units);
        } else {
          setOrgUnits(['Technical Department', 'Operations Unit', 'Administration']);
        }
        setStudentUnit(ans.student_unit || freshProj?.placement_department || '');
        setSupervisorTitle(ans.supervisor_title || freshProj?.industry_supervisor_title || '');
        setCustomTreeText(ans.organogram_tree || '');

        setExperienceDuties(ans.duties || '');
        setExperienceAdditional(ans.additional_experience || '');
        if (ans.tools_used) {
          const tools = ans.tools_used.split(',').map((s: string) => s.trim()).filter(Boolean);
          if (tools.length > 0) setExperienceTools(tools);
        } else if (freshProj?.tools_used) {
          const tools = freshProj.tools_used.split(',').map((s: string) => s.trim()).filter(Boolean);
          if (tools.length > 0) setExperienceTools(tools);
        } else {
          setExperienceTools(['VS Code', 'Git', 'Linux', 'Python']);
        }

        if (ans.challenge_pairs) {
          setChallengesNone(Boolean(ans.challenge_pairs.none));
          if (Array.isArray(ans.challenge_pairs.pairs) && ans.challenge_pairs.pairs.length > 0) {
            setChallengeText(ans.challenge_pairs.pairs[0].challenge || '');
            setSolutionText(ans.challenge_pairs.pairs[0].solution || '');
            if (ans.challenge_pairs.pairs.length > 1) {
              setShowSecondPair(true);
              setChallenge2Text(ans.challenge_pairs.pairs[1].challenge || '');
              setSolution2Text(ans.challenge_pairs.pairs[1].solution || '');
            } else {
              setShowSecondPair(false);
              setChallenge2Text('');
              setSolution2Text('');
            }
          } else {
            setShowSecondPair(false);
            setChallengeText('');
            setSolutionText('');
            setChallenge2Text('');
            setSolution2Text('');
          }
        } else {
          setChallengesNone(true);
          setShowSecondPair(false);
          setChallengeText('');
          setSolutionText('');
          setChallenge2Text('');
          setSolution2Text('');
        }

        if (ans.recommendations) {
          const recLines = ans.recommendations.split('\n').map((s: string) => s.trim()).filter(Boolean);
          setSelectedRecommendations(recLines.filter((l: string) => RECOMMENDATION_SUGGESTIONS.includes(l)));
          const custom = recLines.filter((l: string) => !RECOMMENDATION_SUGGESTIONS.includes(l)).join('\n');
          setCustomRecommendation(custom);
        } else {
          setSelectedRecommendations([]);
          setCustomRecommendation('');
        }

        setDedicationText(ans.dedication || '');
        setAcknowledgementText(ans.acknowledgement || '');

        // Sync autosave refs with the clean loaded answers
        lastSavedStep4Ref.current = JSON.stringify({
          organisation_what: ans.organisation_what || '',
          organisation_not_sure: Boolean(ans.organisation_not_sure),
          organisation_when_where: ans.organisation_when_where || '',
          organisation_objectives: ans.organisation_objectives || '',
          organisation_paste_text: ans.organisation_paste_text || '',
          head_title: ans.head_title || '',
          organisation_units: ans.organisation_units || [],
          student_unit: ans.student_unit || '',
          supervisor_title: ans.supervisor_title || '',
          organogram_tree: ans.organogram_tree || '',
        });
        lastSavedStep5Ref.current = JSON.stringify({
          duties: ans.duties || '',
          additional_experience: ans.additional_experience || '',
          tools_used: ans.tools_used || '',
          challenge_pairs: ans.challenge_pairs || null,
          recommendations: ans.recommendations || '',
        });
        lastSavedStep6Ref.current = JSON.stringify({
          dedication: ans.dedication || '',
          acknowledgement: ans.acknowledgement || '',
        });
      } else {
        setIntake({});
        setOrgWhat('');
        setOrgWhen('');
        setOrgWhere('');
        setOrgObjectives('');
        setOrgPasteMode(false);
        setOrgPasteText('');
        setOrgNotSure(false);
        setHeadTitle('');
        setOrgUnits(['Technical Department', 'Operations Unit', 'Administration']);
        setStudentUnit(freshProj?.placement_department || '');
        setSupervisorTitle(freshProj?.industry_supervisor_title || '');
        setCustomTreeText('');
        setIsEditingTree(false);
        setExperienceDuties('');
        setExperienceAdditional('');
        if (freshProj?.tools_used) {
          const tools = freshProj.tools_used.split(',').map((s: string) => s.trim()).filter(Boolean);
          if (tools.length > 0) setExperienceTools(tools);
        } else {
          setExperienceTools(['VS Code', 'Git', 'Linux', 'Python']);
        }
        setChallengesNone(true);
        setChallengeText('');
        setSolutionText('');
        setChallenge2Text('');
        setSolution2Text('');
        setShowSecondPair(false);
        setSelectedRecommendations([]);
        setCustomRecommendation('');
        setDedicationText('');
        setAcknowledgementText('');
      }

      // 6. Hydrate report images
      if (imagesData && Array.isArray(imagesData)) {
        setReportImages(imagesData);
      } else {
        setReportImages([]);
      }

      // 7. Update active project in store
      if (freshProj) {
        useProjectStore.setState({ activeProject: freshProj });
        if (typeof window !== 'undefined') {
          localStorage.setItem('log2def_active_project_id', String(freshProj.id));
        }
      }
    },
    []
  );

  // Background revalidation: update cache silently without disrupting UI
  const revalidateWorkspaceInBackground = useCallback(
    async (projId: number, expectedSwitchSeq: number) => {
      try {
        const [freshProj, entriesData, repData, paymentsData, intakeData, imagesData] = await Promise.all([
          projectsApi.get(projId).catch(() => null),
          projectsApi.getLogbookEntries(projId).catch(() => []),
          projectsApi.getReport(projId).catch(() => null),
          projectsApi.getPayments(projId).catch(() => []),
          typeof projectsApi?.getGuidedIntake === 'function'
            ? projectsApi.getGuidedIntake(projId).catch(() => null)
            : Promise.resolve(null),
          typeof projectsApi?.getReportImages === 'function'
            ? projectsApi.getReportImages(projId).catch(() => [])
            : Promise.resolve([]),
        ]);

        if (expectedSwitchSeq !== switchSequenceRef.current) return;

        if (freshProj) {
          useProjectStore.getState().setWorkspaceCache(projId, {
            project: freshProj,
            entries: entriesData,
            report: repData,
            payments: paymentsData,
            intake: intakeData,
            images: imagesData,
          });
        }
      } catch (err) {
        console.warn('Background workspace revalidation failed:', err);
      }
    },
    []
  );

  // Fast, anti-bleed workspace loader with caching & race-condition cancellation
  const loadProjectWorkspace = useCallback(
    async (
      projId: number,
      options?: { targetStep?: number; keepFlow?: boolean; forceFresh?: boolean }
    ) => {
      if (!projId) return;

      // Immediately cancel any pending autosave timers
      if (detailsDebounceTimer.current) {
        clearTimeout(detailsDebounceTimer.current);
        detailsDebounceTimer.current = null;
      }

      switchSequenceRef.current += 1;
      const thisSwitchSeq = switchSequenceRef.current;

      isSwitchingRef.current = true;
      switchingToIdRef.current = projId;
      loadedProjectIdRef.current = projId;

      // 1. Check workspace cache for instant 0ms switching
      const cached = !options?.forceFresh
        ? useProjectStore.getState().getWorkspaceFromCache(projId)
        : null;

      if (cached) {
        applyWorkspaceData(
          cached.project,
          cached.entries || [],
          cached.report,
          cached.payments || [],
          cached.intake,
          cached.images || []
        );

        isSwitchingRef.current = false;
        switchingToIdRef.current = null;

        if (options?.targetStep !== undefined) {
          setStep(options.targetStep);
          setInFlow(true);
        }

        // Revalidate in background
        revalidateWorkspaceInBackground(projId, thisSwitchSeq);
        return;
      }

      // 2. Cache miss: Clean slate reset to guarantee zero cross-report bleeding
      resetAllWorkspaceState();

      try {
        // Fetch all project records concurrently in ONE single network batch
        const [freshProj, entriesData, repData, paymentsData, intakeData, imagesData] = await Promise.all([
          projectsApi.get(projId).catch(() => null),
          projectsApi.getLogbookEntries(projId).catch(() => []),
          projectsApi.getReport(projId).catch(() => null),
          projectsApi.getPayments(projId).catch(() => []),
          typeof projectsApi?.getGuidedIntake === 'function'
            ? projectsApi.getGuidedIntake(projId).catch(() => null)
            : Promise.resolve(null),
          typeof projectsApi?.getReportImages === 'function'
            ? projectsApi.getReportImages(projId).catch(() => [])
            : Promise.resolve([]),
        ]);

        // If a newer switch was initiated while in-flight, discard this obsolete response
        if (thisSwitchSeq !== switchSequenceRef.current) {
          return;
        }

        // Store into workspace cache
        if (freshProj) {
          useProjectStore.getState().setWorkspaceCache(projId, {
            project: freshProj,
            entries: entriesData,
            report: repData,
            payments: paymentsData,
            intake: intakeData,
            images: imagesData,
          });
        }

        // Hydrate data into state cleanly
        applyWorkspaceData(
          freshProj,
          entriesData,
          repData,
          paymentsData,
          intakeData,
          imagesData
        );

        if (options?.targetStep !== undefined) {
          setStep(options.targetStep);
          setInFlow(true);
        }
      } catch (err) {
        console.error('Failed to load project workspace:', err);
      } finally {
        if (thisSwitchSeq === switchSequenceRef.current) {
          isSwitchingRef.current = false;
          switchingToIdRef.current = null;
        }
      }
    },
    [
      resetAllWorkspaceState,
      applyWorkspaceData,
      revalidateWorkspaceInBackground,
    ]
  );

  // Switch project handler with instant responsiveness and race protection
  const handleSwitchProject = useCallback(
    async (projectId: number, targetView?: 'wizard' | 'report' | 'dashboard') => {
      if (isSwitchingRef.current && switchingToIdRef.current === projectId) {
        return; // Already switching to this project
      }
      try {
        await loadProjectWorkspace(projectId);
        if (targetView === 'wizard') {
          const freshStoreProj = useProjectStore.getState().activeProject;
          const hasDocs = (freshStoreProj?.source_documents?.length || 0) > 0;
          setStep(hasDocs ? 2 : 1);
          setInFlow(true);
          if (scrRef.current) scrRef.current.scrollTop = 0;
        } else if (targetView === 'report') {
          setLogbookView('report');
          setCurrentTab('logbooks');
          setInFlow(false);
          if (scrRef.current) scrRef.current.scrollTop = 0;
        }
        const active = useProjectStore.getState().activeProject;
        const nameOrTitle = active?.full_name
          ? `${active.full_name} (${active.title})`
          : active?.title || 'Report';
        showToast(`Switched to ${nameOrTitle}`);
      } catch (err: any) {
        showToast(err.message || 'Failed to switch project');
      }
    },
    [loadProjectWorkspace, showToast]
  );

  // Initialize and synchronize project from PostgreSQL database on mount
  useEffect(() => {
    let isMounted = true;
    const initProject = async () => {
      try {
        await fetchProjects().catch(() => []);
        const current = await ensureActiveProject().catch(() => null);
        const projId = current?.id;

        if (projId && isMounted && loadedProjectIdRef.current !== projId) {
          await loadProjectWorkspace(projId);
        }
      } catch (err) {
        console.error('Failed to init project from database:', err);
      }
    };
    initProject();
    return () => {
      isMounted = false;
    };
  }, [user, fetchProjects, ensureActiveProject, loadProjectWorkspace]);

  // Synchronize workspace whenever active project changes externally
  useEffect(() => {
    if (activeProject?.id && loadedProjectIdRef.current !== activeProject.id && !isSwitchingRef.current) {
      loadProjectWorkspace(activeProject.id);
    }
  }, [activeProject?.id, loadProjectWorkspace]);

  // Synchronize state directly from active database project
  useEffect(() => {
    if (!activeProject || isSwitchingRef.current) return;

    setDetails((prev) => {
      const next = {
        name: activeProject.full_name || '',
        matric: activeProject.matric_number || '',
        dept: activeProject.department || '',
        fac: activeProject.college || activeProject.faculty_school || 'College of Basic Science',
        degree: activeProject.degree || '',
        inst: activeProject.university_name || '',
        co: activeProject.organization_name || '',
        addr: activeProject.organization_address || '',
        unit: activeProject.industry_department || '',
        start: activeProject.training_start_date ? activeProject.training_start_date.slice(0, 10) : '',
        end: activeProject.training_end_date ? activeProject.training_end_date.slice(0, 10) : '',
        sup: activeProject.industry_supervisor_name || '',
        isup: activeProject.institution_supervisor_name || '',
      };
      const isDiff = Object.keys(next).some((k) => (next as any)[k] !== (prev as any)[k]);
      if (!isDiff) return prev;
      lastSavedDetailsRef.current = JSON.stringify(next);
      return next;
    });

    if (activeProject.source_documents && activeProject.source_documents.length > 0) {
      setPages(
        activeProject.source_documents.map((doc: any, i: number) => {
          let thumb = doc.presigned_url || '';
          if (!thumb && doc.file) {
            thumb = doc.file.startsWith('http')
              ? doc.file
              : `${getApiBaseUrl().replace(/\/api\/?$/, '')}${doc.file.startsWith('/') ? '' : '/'}${doc.file}`;
          }
          return {
            id: doc.id,
            n: doc.original_filename || `Page ${i + 1}`,
            pdf: doc.file_type === 'pdf',
            th: thumb,
            status: doc.status,
          };
        })
      );
    } else {
      setPages([]);
    }

    if (activeProject.logbook_entries && activeProject.logbook_entries.length > 0) {
      setEntries(
        activeProject.logbook_entries.map((e: any) => ({
          id: e.id,
          w: e.week_number || 1,
          t: e.verified_text || e.raw_text || e.activity_summary || '',
          area: e.technical_area || 'Practical Engineering',
          tools: e.tools_used || '',
          u: e.is_flagged || (e.confidence_scores?.overall !== undefined && e.confidence_scores?.overall < 0.75) ? 1 : 0,
          ph: e.department_unit || 'activity details',
          ok: e.is_verified ? 1 : 0,
        }))
      );
      setReadDone(true);
    } else {
      setEntries([]);
      setReadDone(false);
    }

    setStudentUnit(activeProject.placement_department || '');
    setSupervisorTitle(activeProject.industry_supervisor_title || '');
    if (activeProject.tools_used) {
      const tools = activeProject.tools_used.split(',').map((s: string) => s.trim()).filter(Boolean);
      if (tools.length > 0) setExperienceTools(tools);
    } else {
      setExperienceTools(['VS Code', 'Git', 'Linux', 'Python']);
    }
  }, [activeProject, userFullName]);

  // Synchronize compiled report sections from PostgreSQL
  useEffect(() => {
    if (isSwitchingRef.current) return;
    if (dbReport && dbReport.sections && dbReport.sections.length > 0) {
      setGenState(2);
      setChapterEdits((prev) => {
        if (Object.keys(prev).length === 0) {
          return mapBackendSectionsToChapters(dbReport.sections);
        }
        const next: Record<number, string> = { ...prev };
        let changed = false;
        dbReport.sections.forEach((s: any, idx: number) => {
          if (next[idx] === undefined) {
            next[idx] = s.content || '';
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }
  }, [dbReport]);

  // Synchronize payment records directly from PostgreSQL
  useEffect(() => {
    if (payments && payments.length > 0) {
      const digitalPaid = payments.find((p: any) => p.order_type === 'digital' && p.status === 'paid');
      if (digitalPaid) {
        setHasPaidDigital(true);
      }
      const deliveryPaid = payments.find((p: any) => p.order_type === 'delivery' && p.status === 'paid');
      if (deliveryPaid) {
        setDeliveryData((prev) => ({
          ...prev,
          recipientName: deliveryPaid.recipient_name || prev.recipientName,
          phone: deliveryPaid.phone_number || prev.phone,
          campusLocation: deliveryPaid.campus_location || prev.campusLocation,
          customAddress: deliveryPaid.custom_address || prev.customAddress,
          deliveryDate: deliveryPaid.delivery_date ? deliveryPaid.delivery_date.slice(0, 10) : prev.deliveryDate,
        }));
      }
    }
  }, [payments]);

  // Auto-save student details directly to database (debounced and dirty-checked)
  const detailsDebounceTimer = useRef<NodeJS.Timeout | null>(null);
  useEffect(() => {
    if (!isHydrated || !activeProject?.id || isSwitchingRef.current) return;

    const serialized = JSON.stringify(details);
    if (serialized === lastSavedDetailsRef.current) return;

    if (detailsDebounceTimer.current) clearTimeout(detailsDebounceTimer.current);
    detailsDebounceTimer.current = setTimeout(async () => {
      if (isSwitchingRef.current) return;
      const currentSerialized = JSON.stringify(details);
      if (currentSerialized === lastSavedDetailsRef.current) return;
      lastSavedDetailsRef.current = currentSerialized;
      try {
        await updateActiveProject(activeProject.id, {
          full_name: details.name || undefined,
          matric_number: details.matric || undefined,
          department: details.dept || undefined,
          college: details.fac || undefined,
          faculty_school: details.fac || undefined,
          degree: details.degree || undefined,
          university_name: details.inst || undefined,
          organization_name: details.co || undefined,
          organization_address: details.addr || undefined,
          industry_department: details.unit || undefined,
          training_start_date: details.start || undefined,
          training_end_date: details.end || undefined,
          industry_supervisor_name: details.sup || undefined,
          institution_supervisor_name: details.isup || undefined,
        });
      } catch (err) {
        console.warn('Auto-save student details failed:', err);
      }
    }, 1000);

    return () => {
      if (detailsDebounceTimer.current) clearTimeout(detailsDebounceTimer.current);
    };
  }, [details, activeProject?.id, isHydrated, updateActiveProject]);

  // 1. Initial hydration: parse URL parameters and hash to set active screen/phase
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let restoredInFlow = false;
    let restoredStep = 1;
    let restoredTab: 'home' | 'logbooks' | 'reports' | 'settings' = 'home';
    let restoredView: 'pages' | 'report' = 'pages';
    let restoredGenState: 0 | 1 | 2 = 0;
    let restoredCheckout: 'digital' | 'delivery' | null = null;
    let restoredPaymentSuccess: any = null;

    // Parse URL parameters and hash to determine the active screen/phase
    const searchParams = new URLSearchParams(window.location.search);
    const hash = window.location.hash.replace('#/', '').replace('#', '').toLowerCase();

    if (hash === 'new' || searchParams.get('action') === 'new') {
      restoredTab = 'reports';
      restoredInFlow = false;
      setIsCreateReportModalOpen(true);
    }

    const paramStep = searchParams.get('step');
    const paramTab = searchParams.get('tab');
    const paramView = searchParams.get('view');
    const paramStatus = searchParams.get('status');
    const paramCheckout = searchParams.get('checkout');

    if (paramStep) {
      if (paramStep === 'success' || paramStep === 'ready') {
        restoredInFlow = true;
        restoredStep = 5;
        restoredGenState = 2;
      } else {
        const s = parseInt(paramStep, 10);
        if (s >= 1 && s <= 7) {
          restoredStep = s;
          restoredInFlow = true;
        }
      }
    } else if (hash.startsWith('step-')) {
      if (hash === 'step-success') {
        restoredInFlow = true;
        restoredStep = 5;
        restoredGenState = 2;
      } else {
        const s = parseInt(hash.replace('step-', ''), 10);
        if (s >= 1 && s <= 7) {
          restoredStep = s;
          restoredInFlow = true;
        }
      }
    }

    if (paramStatus === 'ready' || paramStatus === 'success' || hash === 'step-success' || hash === 'generated') {
      restoredInFlow = true;
      restoredStep = 5;
      restoredGenState = 2;
    }

    if (paramTab === 'home' || hash === 'home' || hash === 'home-view') {
      restoredTab = 'home';
      restoredInFlow = false;
    } else if (paramTab === 'reports' || hash === 'reports' || hash === 'reports-view') {
      restoredTab = 'reports';
      restoredInFlow = false;
    } else if (paramTab === 'settings' || hash === 'settings' || hash === 'settings-view') {
      restoredTab = 'settings';
      restoredInFlow = false;
    } else if (paramTab === 'logbooks' || hash === 'logbooks' || hash === 'logbook-pages' || hash === 'report' || hash === 'technical-report') {
      restoredTab = 'logbooks';
      restoredInFlow = false;
      if (paramView === 'report' || hash === 'report' || hash === 'technical-report') {
        restoredView = 'report';
      } else {
        restoredView = 'pages';
      }
    }

    if (paramCheckout === 'digital' || hash === 'checkout-digital') {
      restoredCheckout = 'digital';
    } else if (paramCheckout === 'delivery' || hash === 'checkout-delivery') {
      restoredCheckout = 'delivery';
    }

    if (paramStatus === 'paid' || hash === 'payment-success') {
      restoredPaymentSuccess = {
        type: 'digital',
        txRef: `L2D_PAID_${Date.now().toString().slice(-6)}`,
      };
    } else if (paramStatus === 'delivery-confirmed' || hash === 'delivery-success') {
      restoredPaymentSuccess = {
        type: 'delivery',
        txRef: `L2D_DEL_${Date.now().toString().slice(-6)}`,
      };
    }

    setStep(restoredStep);
    setInFlow(restoredInFlow);
    setCurrentTab(restoredTab);
    setLogbookView(restoredView);
    setGenState(restoredGenState);
    if (restoredCheckout) setCheckoutModal(restoredCheckout);
    if (restoredPaymentSuccess) setPaymentSuccess(restoredPaymentSuccess);

    setIsHydrated(true);
  }, []);

  // 3. Keep the URL search parameters and hash updated across all phases, screens, and modals
  useEffect(() => {
    if (!isHydrated || typeof window === 'undefined') return;

    const path = window.location.pathname;
    const params = new URLSearchParams();
    let hash = '';

    if (checkoutModal === 'digital') {
      params.set('checkout', 'digital');
      hash = '#checkout-digital';
    } else if (checkoutModal === 'delivery') {
      params.set('checkout', 'delivery');
      hash = '#checkout-delivery';
    } else if (paymentSuccess?.type === 'digital') {
      params.set('status', 'paid');
      hash = '#payment-success';
    } else if (paymentSuccess?.type === 'delivery') {
      params.set('status', 'delivery-confirmed');
      hash = '#delivery-success';
    } else if (inFlow) {
      if (step === 7 && genState === 2) {
        params.set('step', '7');
        params.set('status', 'ready');
        hash = '#step-success';
      } else {
        params.set('step', String(step));
        hash = `#step-${step}`;
      }
    } else {
      if (currentTab === 'logbooks') {
        params.set('tab', 'logbooks');
        if (logbookView === 'report') {
          params.set('view', 'report');
          hash = '#technical-report';
        } else {
          params.set('view', 'pages');
          hash = '#logbook-pages';
        }
      } else if (currentTab === 'reports') {
        params.set('tab', 'reports');
        hash = '#reports-view';
      } else if (currentTab === 'settings') {
        params.set('tab', 'settings');
        hash = '#settings-view';
      } else {
        params.set('tab', 'home');
        hash = '#home-view';
      }
    }

    const paramStr = params.toString();
    const newUrl = `${path}${paramStr ? '?' + paramStr : ''}${hash}`;
    const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (currentFull !== newUrl) {
      window.history.replaceState({ tab: currentTab, step, inFlow, logbookView }, '', newUrl);
    }
  }, [
    isHydrated,
    inFlow,
    step,
    currentTab,
    logbookView,
    genState,
    checkoutModal,
    paymentSuccess,
  ]);

  // 4. Handle browser Back/Forward and manual hash navigation
  useEffect(() => {
    const handleUrlChange = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const hash = window.location.hash.replace('#/', '').replace('#', '').toLowerCase();

      const paramStep = searchParams.get('step');
      const paramTab = searchParams.get('tab');
      const paramView = searchParams.get('view');
      const paramStatus = searchParams.get('status');
      const paramCheckout = searchParams.get('checkout');

      if (hash === 'new' || searchParams.get('action') === 'new') {
        switchTab('reports');
        setInFlow(false);
        setIsCreateReportModalOpen(true);
      }

      if (paramStep) {
        if (paramStep === 'success' || paramStep === 'ready') {
          setInFlow(true);
          setStep(7);
          setGenState(2);
        } else {
          const s = parseInt(paramStep, 10);
          if (s >= 1 && s <= 7) {
            setStep(s);
            setInFlow(true);
          }
        }
      } else if (hash.startsWith('step-')) {
        if (hash === 'step-success') {
          setInFlow(true);
          setStep(7);
          setGenState(2);
        } else {
          const s = parseInt(hash.replace('step-', ''), 10);
          if (s >= 1 && s <= 7) {
            setStep(s);
            setInFlow(true);
          }
        }
      }

      if (hash === 'step-success' || hash === 'generated' || paramStatus === 'ready' || paramStatus === 'success') {
        setInFlow(true);
        setStep(7);
        setGenState(2);
      }

      if (paramTab === 'home' || hash === 'home' || hash === 'home-view') {
        setCurrentTab('home');
        setInFlow(false);
      } else if (paramTab === 'reports' || hash === 'reports' || hash === 'reports-view') {
        setCurrentTab('reports');
        setInFlow(false);
      } else if (paramTab === 'settings' || hash === 'settings' || hash === 'settings-view') {
        setCurrentTab('settings');
        setInFlow(false);
      } else if (paramTab === 'logbooks' || hash === 'logbooks' || hash === 'logbook-pages' || hash === 'report' || hash === 'technical-report') {
        setCurrentTab('logbooks');
        setInFlow(false);
        setLogbookView(paramView === 'report' || hash === 'report' || hash === 'technical-report' ? 'report' : 'pages');
      }

      if (paramCheckout === 'digital' || hash === 'checkout-digital') {
        setCheckoutModal('digital');
      } else if (paramCheckout === 'delivery' || hash === 'checkout-delivery') {
        setCheckoutModal('delivery');
      } else {
        setCheckoutModal(null);
      }
    };

    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, []);

  // 5. Handle Squad payment callback URL params (returning from Squad checkout)
  useEffect(() => {
    const handleSquadCallback = async () => {
      const searchParams = new URLSearchParams(window.location.search);
      const transactionRef =
        searchParams.get('transaction_ref') ||
        searchParams.get('transaction_reference') ||
        searchParams.get('transactionRef') ||
        searchParams.get('reference');
      const orderRef = searchParams.get('order_ref');
      const type = searchParams.get('type');
      const error = searchParams.get('error');

      if (error) {
        showToast('Payment was not completed. Please try again.');
        window.history.replaceState({}, document.title, window.location.pathname);
        return;
      }

      if (transactionRef && activeProject?.id) {
        try {
          setSquadCheckoutLoading(true);
          const result = await verifySquadPayment(activeProject.id, transactionRef);
          if (result.order_status === 'paid') {
            setCheckoutModal(null);
            setHasPaidDigital(true);
            setPaymentSuccess({
              type: type === 'delivery' ? 'delivery' : 'digital',
              txRef: orderRef || transactionRef,
              deliveryDetails: {
                location: deliveryData.campusLocation,
                customAddress: deliveryData.customAddress,
                date: deliveryData.deliveryDate,
                recipient: deliveryData.recipientName || details.name || userFullName,
                phone: deliveryData.phone,
              },
            });
            showToast('Payment verified! Report unlocked.');
          } else {
            showToast('Payment not yet confirmed. Please try again.');
          }
        } catch (err: any) {
          showToast(err.message || 'Payment verification failed');
        } finally {
          setSquadCheckoutLoading(false);
        }
        // Clean up URL params
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    };

    handleSquadCallback();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 6. Restore payment state from backend on load
  useEffect(() => {
    const restorePaymentState = async () => {
      if (!activeProject?.id || isSwitchingRef.current) return;
      try {
        const payments = await fetchPayments(activeProject.id);
        const paidDigital = (payments || []).find(
          (p: any) => p.order_type === 'digital' && p.status === 'paid'
        );
        const paidDelivery = (payments || []).find(
          (p: any) => p.order_type === 'delivery' && p.status === 'paid'
        );

        setHasPaidDigital(Boolean(paidDigital));
        if (paidDigital) {
          setPaymentSuccess({
            type: 'digital',
            txRef: paidDigital.transaction_reference || paidDigital.order_reference,
          });
        } else if (paidDelivery) {
          setPaymentSuccess({
            type: 'delivery',
            txRef: paidDelivery.transaction_reference || paidDelivery.order_reference,
            deliveryDetails: {
              location: paidDelivery.campus_location || '',
              customAddress: paidDelivery.custom_address || '',
              date: paidDelivery.delivery_date || '',
              recipient: paidDelivery.recipient_name || '',
              phone: paidDelivery.phone_number || '',
            },
          });
        } else {
          setPaymentSuccess(null);
        }
      } catch (err) {
        // Silently fail - payments will be fetched when needed
      }
    };

    restorePaymentState();
  }, [activeProject?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update document title based on view
  useEffect(() => {
    let t = 'Home';
    if (inFlow) t = `Step ${step} of 7 · ${SN[step - 1]}`;
    else if (currentTab === 'logbooks') t = logbookView === 'report' ? 'Technical Report' : 'Logbooks';
    else if (currentTab === 'reports') t = 'Reports';
    else if (currentTab === 'settings') t = 'Settings';
    document.title = `Log2Def: ${t}`;
  }, [inFlow, step, currentTab, logbookView]);

  // Scroll handler for top bar border reveal
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const top = e.currentTarget.scrollTop;
    setIsScrolled(top > 10);
  };

  const hasStarted = Boolean(details.co || pages.length || step > 1);

  const computeOrganogramTree = (
    head: string,
    units: string[],
    selectedUnit: string,
    supervisor: string
  ) => {
    if (!head.trim()) return '';
    const lines: string[] = [head.trim()];
    const cleanPlacement = selectedUnit.trim();
    let placed = false;
    units.forEach((u) => {
      lines.push(`  ${u.trim()}`);
      if (cleanPlacement && u.trim().toLowerCase() === cleanPlacement.toLowerCase() && !placed) {
        placed = true;
        if (supervisor.trim()) {
          lines.push(`    ${supervisor.trim()}`);
          lines.push(`      SIWES Intern`);
        } else {
          lines.push(`    SIWES Intern`);
        }
      }
    });
    if (!placed && supervisor.trim()) {
      if (lines.length > 1) {
        lines.splice(2, 0, `    ${supervisor.trim()}`, `      SIWES Intern`);
      } else {
        lines.push(`  ${supervisor.trim()}`, `    SIWES Intern`);
      }
    }
    return lines.join('\n');
  };

  const buildStructureNarrative = (
    head: string,
    units: string[],
    selectedUnit: string,
    supervisor: string
  ): string => {
    if (!head.trim()) return '';
    const narrative: string[] = [`The organisation is headed by the ${head.trim()}.`];
    const cleanUnits = units.map((u) => u.trim()).filter(Boolean);
    if (cleanUnits.length === 1) {
      narrative.push(`The primary operating unit is the ${cleanUnits[0]}.`);
    } else if (cleanUnits.length > 1) {
      const unitsStr = cleanUnits.slice(0, -1).join(', ') + ' and ' + cleanUnits[cleanUnits.length - 1];
      narrative.push(`The operational divisions comprise the ${unitsStr}.`);
    }
    if (selectedUnit.trim()) {
      const superStr = supervisor.trim() ? ` under the supervision of the ${supervisor.trim()}` : '';
      narrative.push(`During the training period, the student was assigned to the ${selectedUnit.trim()}${superStr}.`);
    }
    return narrative.join(' ');
  };

  const saveStep2Data = useCallback(async () => {
    if (isSwitchingRef.current) return;
    const projId = activeProject?.id || useProjectStore.getState().activeProject?.id;
    if (!projId) return;

    const currentSerialized = JSON.stringify(details);
    if (currentSerialized === lastSavedDetailsRef.current) return;
    lastSavedDetailsRef.current = currentSerialized;

    setAutoSaveStatus('saving');
    try {
      await updateActiveProject(projId, {
        full_name: details.name || undefined,
        matric_number: details.matric,
        department: details.dept,
        college: details.fac,
        faculty_school: details.fac,
        degree: details.degree,
        university_name: details.inst,
        organization_name: details.co,
        organization_address: details.addr,
        training_start_date: details.start || undefined,
        training_end_date: details.end || undefined,
        industry_supervisor_name: details.sup || undefined,
        institution_supervisor_name: details.isup || undefined,
      });
      setAutoSaveStatus('saved');
    } catch (err) {
      console.warn('Step 2 autosave failed:', err);
      setAutoSaveStatus('error');
    }
  }, [activeProject?.id, details, updateActiveProject]);

  const saveStep4Data = useCallback(
    async (overrides?: Record<string, any>) => {
      if (isSwitchingRef.current) return;
      const projId = activeProject?.id || useProjectStore.getState().activeProject?.id;
      if (!projId) return;

      const treeToSave = isEditingTree && customTreeText.trim()
        ? customTreeText.trim()
        : computeOrganogramTree(headTitle, orgUnits, studentUnit, supervisorTitle);
      const structureNarrative = buildStructureNarrative(headTitle, orgUnits, studentUnit, supervisorTitle);
      const objText = (orgPasteMode && orgPasteText.trim()) ? orgPasteText.trim() : orgObjectives.trim();
      const whatText = orgWhat.trim() || (orgNotSure ? `${details.co || 'The organisation'} is an established technical organisation located in ${details.addr || 'Nigeria'}.` : '');
      const whenWhereText = `${orgWhen.trim()} ${orgWhere.trim()}`.trim();

      const placementUnit = studentUnit.trim() || orgUnits[0] || details.unit || activeProject?.placement_department || activeProject?.industry_department || '';
      const payload: Record<string, any> = {
        organisation_not_sure: orgNotSure,
        ...(whatText ? { organisation_what: whatText } : {}),
        ...(whenWhereText ? { organisation_when_where: whenWhereText } : {}),
        ...(objText ? { organisation_objectives: objText } : {}),
        ...(orgPasteMode && orgPasteText.trim() ? { organisation_paste_text: orgPasteText.trim() } : {}),
        ...(headTitle.trim() ? { head_title: headTitle.trim() } : {}),
        organisation_units: orgUnits,
        ...(placementUnit ? { student_unit: placementUnit } : {}),
        ...(supervisorTitle.trim() ? { supervisor_title: supervisorTitle.trim() } : {}),
        ...(treeToSave ? { organogram_tree: treeToSave } : {}),
        ...(structureNarrative ? { organisation_structure: structureNarrative } : {}),
        ...(overrides || {}),
      };

      const serialized = JSON.stringify(payload);
      if (!overrides && serialized === lastSavedStep4Ref.current) return;
      lastSavedStep4Ref.current = serialized;

      setAutoSaveStatus('saving');
      try {
        await projectsApi.saveGuidedIntakeAnswers(projId, payload);
        setAutoSaveStatus('saved');
      } catch (err) {
        console.warn('Step 4 autosave failed:', err);
        setAutoSaveStatus('error');
      }
    },
    [
      activeProject?.id,
      orgWhat,
      orgNotSure,
      orgWhen,
      orgWhere,
      orgObjectives,
      orgPasteMode,
      orgPasteText,
      headTitle,
      orgUnits,
      studentUnit,
      supervisorTitle,
      customTreeText,
      isEditingTree,
      details.co,
      details.addr,
    ]
  );

  const saveStep5Data = useCallback(
    async (overrides?: Record<string, any>) => {
      if (isSwitchingRef.current) return;
      const projId = activeProject?.id || useProjectStore.getState().activeProject?.id;
      if (!projId) return;

      const allEntries = entries.length > 0 ? entries : (activeProject?.logbook_entries || []);
      const logbookDuties = allEntries
        .map((e: any) => (e.t || e.activity_summary || e.verified_text || e.raw_text || '').trim())
        .filter((text: string): text is string => Boolean(text));
      const finalDuties = (experienceDuties.trim() || (logbookDuties.length > 0 ? logbookDuties.slice(0, 5).join('\n') : '') || experienceAdditional.trim() || 'Participated in core technical operations, software workflows, and assigned departmental tasks under engineering supervision.').trim();

      let challengePayload: any = { none: true, pairs: [] };
      if (!challengesNone) {
        const pairs: { challenge: string; solution: string }[] = [];
        if (challengeText.trim()) {
          pairs.push({
            challenge: challengeText.trim(),
            solution: solutionText.trim() || 'Addressed through consultation with industrial supervisor.',
          });
        }
        if (showSecondPair && challenge2Text.trim()) {
          pairs.push({
            challenge: challenge2Text.trim(),
            solution: solution2Text.trim() || 'Resolved under the guidance of technical team leads.',
          });
        }
        if (pairs.length > 0) {
          challengePayload = { none: false, pairs };
        }
      }

      const allRecs = [...selectedRecommendations, customRecommendation.trim()].filter(Boolean);

      const payload: Record<string, any> = {
        ...(finalDuties ? { duties: finalDuties } : {}),
        challenge_pairs: challengePayload,
        ...(allRecs.length > 0 ? { recommendations: allRecs.join('\n') } : {}),
        ...(overrides || {}),
      };

      const serialized = JSON.stringify({ payload, tools: experienceTools });
      if (!overrides && serialized === lastSavedStep5Ref.current) return;
      lastSavedStep5Ref.current = serialized;

      setAutoSaveStatus('saving');
      try {
        await projectsApi.saveGuidedIntakeAnswers(projId, payload);
        if (experienceTools.length > 0) {
          await updateActiveProject(projId, { tools_used: experienceTools.join(', ') }).catch(() => {});
        }
        setAutoSaveStatus('saved');
      } catch (err) {
        console.warn('Step 5 autosave failed:', err);
        setAutoSaveStatus('error');
      }
    },
    [
      activeProject?.id,
      entries,
      experienceDuties,
      experienceAdditional,
      experienceTools,
      challengesNone,
      challengeText,
      solutionText,
      showSecondPair,
      challenge2Text,
      solution2Text,
      selectedRecommendations,
      customRecommendation,
      updateActiveProject,
    ]
  );

  const saveStep6Data = useCallback(async () => {
    if (isSwitchingRef.current) return;
    const projId = activeProject?.id || useProjectStore.getState().activeProject?.id;
    if (!projId) return;

    const payload: Record<string, any> = {
      ...(dedicationText.trim() ? { dedication: dedicationText.trim() } : {}),
      ...(acknowledgementText.trim() ? { acknowledgement: acknowledgementText.trim() } : {}),
    };
    if (Object.keys(payload).length === 0) return;

    const serialized = JSON.stringify(payload);
    if (serialized === lastSavedStep6Ref.current) return;
    lastSavedStep6Ref.current = serialized;

    setAutoSaveStatus('saving');
    try {
      await projectsApi.saveGuidedIntakeAnswers(projId, payload);
      setAutoSaveStatus('saved');
    } catch (err) {
      console.warn('Step 6 autosave failed:', err);
      setAutoSaveStatus('error');
    }
  }, [activeProject?.id, dedicationText, acknowledgementText]);

  // Debounced autosave effects per step
  useEffect(() => {
    if (step !== 2 || !activeProject?.id || isSwitchingRef.current) return;
    const timer = setTimeout(() => {
      saveStep2Data();
    }, 800);
    return () => clearTimeout(timer);
  }, [step, activeProject?.id, details, saveStep2Data]);

  useEffect(() => {
    if (step !== 4 || !activeProject?.id || isSwitchingRef.current) return;
    const timer = setTimeout(() => {
      saveStep4Data();
    }, 700);
    return () => clearTimeout(timer);
  }, [
    step,
    activeProject?.id,
    orgWhat,
    orgNotSure,
    orgWhen,
    orgWhere,
    orgObjectives,
    orgPasteMode,
    orgPasteText,
    headTitle,
    orgUnits,
    studentUnit,
    supervisorTitle,
    customTreeText,
    isEditingTree,
    saveStep4Data,
  ]);

  useEffect(() => {
    if (step !== 5 || !activeProject?.id || isSwitchingRef.current) return;
    const timer = setTimeout(() => {
      saveStep5Data();
    }, 700);
    return () => clearTimeout(timer);
  }, [
    step,
    activeProject?.id,
    experienceDuties,
    experienceAdditional,
    experienceTools,
    challengesNone,
    challengeText,
    solutionText,
    showSecondPair,
    challenge2Text,
    solution2Text,
    selectedRecommendations,
    customRecommendation,
    saveStep5Data,
  ]);

  useEffect(() => {
    if (step !== 6 || !activeProject?.id || isSwitchingRef.current) return;
    const timer = setTimeout(() => {
      saveStep6Data();
    }, 700);
    return () => clearTimeout(timer);
  }, [step, activeProject?.id, dedicationText, acknowledgementText, saveStep6Data]);

  const trackWizardEvent = useCallback((stepName: string, screenId: string, eventType: string, meta: Record<string, any> = {}) => {
    const projId = activeProject?.id;
    if (!projId) return;
    projectsApi.trackEvent(projId, {
      step_name: stepName,
      screen_id: screenId,
      event_type: eventType,
      metadata: meta,
    }).catch(() => {});
  }, [activeProject?.id]);

  // Field helpers
  const getVal = (k: string) => details[k] || answers[k] || '';

  const checkCompleteness = () => {
    return FLD.map(([key, label]) => {
      const v = details[key] || '';
      const exists = Boolean(v && v.trim());
      const source =
        fieldSources[key] === 'logbook'
          ? 'your logbook'
          : fieldSources[key] === 'you added'
          ? 'you added'
          : 'your details';
      return { key, label, exists, source, value: v };
    });
  };

  const isStep4Invalid = () => {
    const items = checkCompleteness();
    const hasMissing = items.some((item) => !item.exists);
    const st = details.start;
    const en = details.end;
    const badDate = Boolean(st && en && en <= st);
    return hasMissing || badDate;
  };

  const handleConfirmField = async (key: string) => {
    const val = (answers[key] ?? '').trim();
    if (!val) {
      showToast('Please enter a value before confirming');
      return;
    }

    // Date validation
    if (key === 'start') {
      const en = details.end || answers.end;
      if (en && en <= val) {
        showToast('Start date must be before end date');
        return;
      }
    }
    if (key === 'end') {
      const st = details.start || answers.start;
      if (st && val <= st) {
        showToast('End date must be after start date');
        return;
      }
    }

    setDetails((prev) => ({ ...prev, [key]: val }));
    setFieldSources((prev) => ({ ...prev, [key]: 'you added' }));

    if (activeProject?.id) {
      try {
        await updateMissingInfo(activeProject.id, { [key]: val }).catch(() => {});
        const payload: Record<string, any> = {};
        if (key === 'co') payload.organization_name = val;
        if (key === 'addr') payload.organization_address = val;
        if (key === 'start') payload.training_start_date = val;
        if (key === 'end') payload.training_end_date = val;
        if (key === 'matric') payload.matric_number = val;
        if (key === 'dept') payload.department = val;
        if (key === 'fac') payload.faculty_school = val;
        if (key === 'inst') payload.university_name = val;
        if (key === 'sup') payload.industry_supervisor_name = val;
        if (key === 'isup') payload.institution_supervisor_name = val;
        await updateActiveProject(activeProject.id, payload).catch(() => {});
        showToast('Confirmed and saved');
      } catch (err) {
        console.warn('Could not save field to DB:', err);
      }
    }
  };

  // Step 3 Reading logic: runs OCR & fetches real logbook entries from PostgreSQL database
  const startReading = async (forceReread = false) => {
    setReading(true);
    setReadProgress(0);

    // Resolve active project robustly
    let proj = activeProject || useProjectStore.getState().activeProject;
    let projId = proj?.id;

    if (!projId) {
      try {
        proj = await ensureActiveProject();
        projId = proj?.id || useProjectStore.getState().activeProject?.id;
      } catch (err) {
        console.warn('Could not ensure active project in startReading:', err);
      }
    }

    if (!projId) {
      const allProjects = useProjectStore.getState().projects;
      if (allProjects && allProjects.length > 0) {
        try {
          proj = await fetchActiveProject(allProjects[0].id);
          projId = proj?.id;
        } catch {
          projId = allProjects[0].id;
        }
      }
    }

    if (!projId) {
      setReading(false);
      const token = getAuthToken();
      if (!token) {
        showToast('Please sign in or register to analyze your logbook with AI OCR');
        router.push('/login?redirect=/dashboard');
      } else {
        showToast('No active report project found. Please try refreshing or re-uploading.');
      }
      return;
    }

    try {
      // If there are uploaded pages with files that haven't been saved to DB yet, upload them now
      const pendingUploads = pages.filter((p) => p.file && !p.id);
      if (pendingUploads.length > 0 && projId) {
        showToast(`Uploading ${pendingUploads.length} pending logbook page${pendingUploads.length > 1 ? 's' : ''} to server...`);
        for (let i = 0; i < pages.length; i++) {
          const page = pages[i];
          if (page.file && !page.id) {
            const fd = new FormData();
            fd.append('file', page.file);
            fd.append('page_index', String(i));
            try {
              const uploadedDoc = await uploadDocument(projId, fd, (progress) => {
                setPages((prev) => {
                  const next = [...prev];
                  if (next[i]) {
                    next[i] = {
                      ...next[i],
                      uploadProgress: progress.percentage,
                      bytesUploaded: progress.loaded,
                      totalBytes: progress.total,
                    };
                  }
                  return next;
                });
              });
              if (uploadedDoc?.id) {
                setPages((prev) => {
                  const next = [...prev];
                  if (next[i]) {
                    next[i] = {
                      ...next[i],
                      id: uploadedDoc.id,
                      isUploading: false,
                      uploadProgress: 100,
                      bytesUploaded: page.file?.size,
                      totalBytes: page.file?.size,
                    };
                  }
                  return next;
                });
              }
            } catch (uErr) {
              console.warn(`Pending upload error on page ${i}:`, uErr);
            }
          }
        }
      }

      const freshProj = await fetchActiveProject(projId).catch(() => proj);
      const docs = freshProj?.source_documents || proj?.source_documents || [];
      const totalDocs = Math.max(docs.length, pages.length, 1);

      const iv = setInterval(() => {
        setReadProgress((prev) => (prev < totalDocs ? prev + 1 : prev));
      }, 350);

      let dbEntries = await fetchLogbookEntries(projId).catch(() => []);

      if (docs.length === 0 && pages.length === 0 && dbEntries.length === 0) {
        clearInterval(iv);
        setReading(false);
        showToast('No logbook pages uploaded yet. Please upload pages in Step 2 first.');
        return;
      }

      if (forceReread || dbEntries.length === 0) {
        if (docs.length > 0) {
          showToast(`Analyzing ${docs.length} logbook page${docs.length > 1 ? 's' : ''} with AI OCR...`);
          for (let dIdx = 0; dIdx < docs.length; dIdx++) {
            const doc = docs[dIdx];
            setReadProgress(dIdx + 1);
            try {
              await reprocessDocument(projId, doc.id);
            } catch (e) {
              console.warn(`OCR reprocess error on doc ${doc.id}:`, e);
            }
          }
          dbEntries = await fetchLogbookEntries(projId).catch(() => []);
          // Refresh active project in case cover details were updated during OCR
          await fetchActiveProject(projId).catch(() => {});
        }
      }

      clearInterval(iv);
      setReadProgress(totalDocs);

      if (dbEntries && dbEntries.length > 0) {
        const dayRank: Record<string, number> = {
          monday: 1, mon: 1,
          tuesday: 2, tue: 2, tues: 2,
          wednesday: 3, wed: 3,
          thursday: 4, thu: 4, thur: 4, thurs: 4,
          friday: 5, fri: 5,
        };
        const sorted = [...dbEntries].sort((a: any, b: any) => {
          const wA = Number(a.week_number) || 1;
          const wB = Number(b.week_number) || 1;
          if (wA !== wB) return wA - wB;
          const rA = dayRank[String(a.day_of_week || '').toLowerCase().trim()] || (Number(a.order) ?? 99);
          const rB = dayRank[String(b.day_of_week || '').toLowerCase().trim()] || (Number(b.order) ?? 99);
          return rA - rB;
        });

        setEntries(
          sorted.map((e: any) => ({
            id: e.id,
            w: e.week_number || 1,
            t: e.verified_text || e.raw_text || e.activity_summary || '',
            area: e.technical_area || 'Practical Engineering',
            tools: e.tools_used || '',
            u: e.is_flagged || (e.confidence_scores?.overall !== undefined && e.confidence_scores?.overall < 0.75) ? 1 : 0,
            ph: e.department_unit || 'activity details',
            ok: e.is_verified ? 1 : 0,
          }))
        );
        showToast(`AI OCR reading complete: ${sorted.length} entries extracted across weeks (5 per week)`);
      } else {
        showToast('Pages scanned. You can confirm or add weekly entries directly below.');
      }
    } catch (err: any) {
      console.warn('Could not re-read logbook with OCR:', err);
      showToast(err.message || 'OCR reading error');
    } finally {
      setReading(false);
      setReadDone(true);
    }
  };

  // Step 7 Report Generation: triggers real generation in PostgreSQL
  const startGenerating = async () => {
    setGenError(null);
    setLastGenerateBlock(null);
    setGenState(1);
    setGenProgress(0);
    if (scrRef.current) scrRef.current.scrollTop = 0;

    // Flush any pending intake and details data before generation
    await saveStep2Data().catch(() => {});
    await saveStep4Data().catch(() => {});
    await saveStep5Data().catch(() => {});
    await saveStep6Data().catch(() => {});

    // Progress smoothly through the 8 stages (up to 7 while waiting for backend)
    const iv = setInterval(() => {
      setGenProgress((prev) => (prev < GS.length - 1 ? prev + 1 : prev));
    }, 2800);

    try {
      const projId = activeProject?.id || useProjectStore.getState().activeProject?.id;
      if (!projId) {
        throw new Error('No active project found. Please select or initialize your report project.');
      }

      const rep = await storeGenerateReport(projId, false);
      clearInterval(iv);
      setGenProgress(GS.length); // All 8 completed
      await new Promise((r) => setTimeout(r, 600));

      if (rep && rep.sections && rep.sections.length > 0) {
        const edits = mapBackendSectionsToChapters(rep.sections);
        setChapterEdits(edits);
      }
      setGenState(2);
      showToast('Institutional report compiled!');
    } catch (err: any) {
      clearInterval(iv);

      // Check if report sections actually exist in the database despite any transient proxy/network hiccup
      const projId = activeProject?.id || useProjectStore.getState().activeProject?.id;
      if (projId) {
        try {
          const fallbackRep = await fetchReport(projId);
          if (fallbackRep && fallbackRep.sections && fallbackRep.sections.length > 0) {
            setGenProgress(GS.length);
            const edits = mapBackendSectionsToChapters(fallbackRep.sections);
            setChapterEdits(edits);
            setGenState(2);
            showToast('Institutional report compiled!');
            return;
          }
        } catch {}
      }

      setGenState(0);

      // Surface a human-friendly message; keep the raw payload for routing.
      const raw = (err && (err as any).data) || null;
      const missingFields: string[] = raw
        ? (raw.missing_required_fields || (raw.completeness && (raw.completeness as any).missing_required_fields) || [])
        : [];
      const missingLabels: string[] = raw ? (raw.missing_labels || []) : [];
      const canGenerate: boolean = raw
        ? !!(raw.completeness && (raw.completeness as any).can_generate !== false)
        : false;

      if (missingFields.length > 0) {
        // Stash the blocked-generation payload so Step 4 / Step 5 can render the
        // right list and focus the first missing field on retry.
        setLastGenerateBlock({ missing: missingFields, labels: missingLabels, canGenerate });

        const hasGuidedIntake = missingFields.some(
          (k) => typeof k === 'string' && k.startsWith('guided_intake:')
        );

        // Build a friendly message from the backend's labels when available.
        const labelLine =
          missingLabels.length > 0
            ? missingLabels
                .map((l: string) => (l && l.trim() ? l.trim() : l))
                .filter(Boolean)
                .join(', ')
            : null;
        let msg: string;
        if (labelLine) {
          msg = `We couldn’t generate the report yet — these are still needed: ${labelLine}.`;
        } else {
          msg = 'We couldn’t generate the report yet — some required information is still missing.';
        }
        if (hasGuidedIntake) {
          msg += ' Review and confirm details in Step 4 (Organisation) or Step 5 (Experience).';
        }
        setGenError(msg);

        // Route to the appropriate step if fields are missing
        const firstDetailMissing = missingFields.find(
          (k) => typeof k === 'string' && !k.startsWith('guided_intake:') && !k.startsWith('section:') && FLD.some(([key]) => key === k)
        ) || null;
        const firstGuidedMissing = missingFields.find(
          (k) => typeof k === 'string' && k.startsWith('guided_intake:')
        ) || null;

        if (firstDetailMissing) {
          setStep(2);
          setIntakeFocusKey(firstDetailMissing as string);
          setTimeout(() => {
            const el = intakeRefs.current[firstDetailMissing as string];
            if (el && typeof el.focus === 'function') {
              el.focus();
              el.scrollIntoView({ block: 'center', behavior: 'smooth' });
            }
          }, 0);
        } else if (firstGuidedMissing) {
          const rawKey = firstGuidedMissing.replace(/^guided_intake:/, '');
          if (['organisation_what', 'organisation_when_where', 'organisation_objectives', 'organisation_structure', 'organogram_tree', 'student_unit', 'head_title'].includes(rawKey)) {
            setStep(4);
            if (['organisation_structure', 'organogram_tree', 'head_title', 'student_unit'].includes(rawKey)) {
              setOrgScreen(4);
            } else if (rawKey === 'organisation_objectives') {
              setOrgScreen(3);
            } else if (rawKey === 'organisation_when_where') {
              setOrgScreen(2);
            } else {
              setOrgScreen(1);
            }
          } else if (['duties', 'challenge_pairs', 'recommendations'].includes(rawKey)) {
            setStep(5);
          }
        }
        showToast('Report generation note — check required details.');
      } else {
        setGenError(err.message || 'Report generation failed. Please try again.');
        showToast(err.message || 'Report generation error');
      }
    }
  };

  const getSectionHtml = (i: number): string => {
    if (chapterEdits[i] !== undefined) return chapterEdits[i];
    if (dbReport && dbReport.sections && dbReport.sections.length > 0) {
      if (dbReport.template_version === 'lasustech_cs:2.0.0') {
        return dbReport.sections[i]?.content || '';
      }
      const mapped = mapBackendSectionsToChapters(dbReport.sections);
      if (mapped[i]) return mapped[i];
    }
    return getSectionDefaultHtml(i);
  };

  // Academic Layout calculations
  const computeLayout = () => {
    const R: { t: string; h: string; l: string; p: number }[] = [];
    let r = 0;
    let n = 0;
    const rm = ['i', 'ii', 'iii', 'iv', 'v'];
    let tot = 0;

    const words = (h: string) => h.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    const pg = (h: string) => Math.max(1, Math.ceil(words(h) / 230));

    // Cover
    R.push({ t: SEC[0], h: getSectionHtml(0), l: '', p: 1 });
    tot += 1;

    // Front matter
    for (let i = 1; i <= 3; i++) {
      R.push({ t: SEC[i], h: getSectionHtml(i), l: rm[r], p: 1 });
      r++;
      tot++;
    }

    // Abstract
    R.push({ t: SEC[4], h: getSectionHtml(4), l: rm[r], p: 1 });
    r++;
    tot++;

    // Contents page
    const tp = { t: 'Contents', h: '', l: rm[r], p: 1 };
    r++;
    tot++;
    R.push(tp);

    // Chapters 1 to 5 + References
    const toc: [string, number][] = [];
    for (let j = 5; j <= 10; j++) {
      const p = pg(getSectionHtml(j));
      R.push({ t: SEC[j], h: getSectionHtml(j), l: String(n + 1), p });
      toc.push([SEC[j], n + 1]);
      n += p;
      tot += p;
    }

    tp.h =
      '<p style="text-align:center"><b>TABLE OF CONTENTS</b></p>' +
      toc.map((x) => `<p>${x[0]} ........ ${x[1]}</p>`).join('');

    return { rows: R, total: tot };
  };

  // Thumbnail generator
  const generateThumbnail = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      if (!file.type.startsWith('image/')) {
        resolve('');
        return;
      }
      const u = URL.createObjectURL(file);
      const im = new window.Image();
      im.onload = () => {
        const c = document.createElement('canvas');
        const k = Math.min(1, 200 / Math.max(im.width, im.height));
        c.width = Math.round(im.width * k);
        c.height = Math.round(im.height * k);
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.drawImage(im, 0, 0, c.width, c.height);
          URL.revokeObjectURL(u);
          resolve(c.toDataURL('image/jpeg', 0.6));
        } else {
          URL.revokeObjectURL(u);
          resolve('');
        }
      };
      im.onerror = () => {
        URL.revokeObjectURL(u);
        resolve('');
      };
      im.src = u;
    });
  };

  // File uploads directly to Neon S3 storage bucket and DB
  const handleFilesAdded = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    let proj = activeProject || useProjectStore.getState().activeProject;
    let projId = proj?.id;

    if (!projId) {
      try {
        proj = await ensureActiveProject();
        projId = proj?.id || useProjectStore.getState().activeProject?.id;
      } catch (err) {
        console.warn('Could not ensure active project for file upload:', err);
      }
    }

    if (!projId) {
      const list = useProjectStore.getState().projects;
      if (list && list.length > 0) {
        projId = list[0].id;
      }
    }

    const token = getAuthToken();
    if (!projId && !token) {
      showToast('Please sign in or register to upload logbook pages');
      router.push('/login?redirect=/dashboard');
      return;
    }

    if (!projId) {
      showToast('Could not initialize report project. Please refresh the page.');
      return;
    }

    const count = files.length;
    showToast(`Uploading ${count} logbook page${count > 1 ? 's' : ''}...`);

    const startingIndex = pages.length;
    const fileArr = Array.from(files);
    const initialPlaceholders: LogPage[] = fileArr.map((f: File) => ({
      n: f.name,
      pdf: f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
      th: '',
      file: f,
      isUploading: true,
      uploadProgress: 0,
      bytesUploaded: 0,
      totalBytes: f.size,
    }));

    setPages((prev) => [...prev, ...initialPlaceholders]);

    const queue = fileArr.map((f, i) => ({ file: f, pageIdx: startingIndex + i }));
    let successCount = 0;

    const uploadWorker = async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (!item) break;
        const { file: f, pageIdx } = item;

        const localThPromise = generateThumbnail(f);
        const fd = new FormData();
        fd.append('file', f);
        fd.append('page_index', String(pageIdx));
        fd.append('async', 'true');

        try {
          const uploadedDoc = await uploadDocument(projId, fd, (progress) => {
            setPages((prev) => {
              const idx = prev.findIndex((p) => p.file === f);
              if (idx === -1) return prev;
              const next = [...prev];
              next[idx] = {
                ...next[idx],
                uploadProgress: progress.percentage,
                bytesUploaded: progress.loaded,
                totalBytes: progress.total,
              };
              return next;
            });
          });

          successCount++;
          const localTh = await localThPromise;
          let finalTh = localTh;
          if (uploadedDoc) {
            if (uploadedDoc.presigned_url) {
              finalTh = uploadedDoc.presigned_url;
            } else if (uploadedDoc.file) {
              finalTh = uploadedDoc.file.startsWith('http')
                ? uploadedDoc.file
                : `${getApiBaseUrl().replace(/\/api\/?$/, '')}${uploadedDoc.file.startsWith('/') ? '' : '/'}${uploadedDoc.file}`;
            }
          }

          // Complete progress to 100%
          setPages((prev) => {
            const idx = prev.findIndex((p) => p.file === f);
            if (idx === -1) return prev;
            const next = [...prev];
            next[idx] = {
              ...next[idx],
              id: uploadedDoc?.id,
              uploadProgress: 100,
              bytesUploaded: f.size,
              totalBytes: f.size,
            };
            return next;
          });

          // Short 200ms pause so the student sees 100% completion
          await new Promise((r) => setTimeout(r, 200));

          setPages((prev) => {
            const idx = prev.findIndex((p) => p.file === f);
            if (idx === -1) return prev;
            const next = [...prev];
            next[idx] = {
              ...next[idx],
              id: uploadedDoc?.id,
              th: finalTh,
              isUploading: false,
              uploadProgress: 100,
            };
            return next;
          });
        } catch (err: any) {
          const localTh = await localThPromise;
          setPages((prev) => {
            const idx = prev.findIndex((p) => p.file === f);
            if (idx === -1) return prev;
            const next = [...prev];
            next[idx] = {
              ...next[idx],
              th: localTh,
              isUploading: false,
              q: 'error',
            };
            return next;
          });
          showToast(`Upload error on ${f.name}: ${err.message || 'failed'}`);
        }
      }
    };

    // Parallel upload workers (concurrency = 2) for maximum speed with 500MB+ files
    const CONCURRENCY = 2;
    await Promise.all(
      Array.from({ length: Math.min(CONCURRENCY, fileArr.length) }, () => uploadWorker())
    );

    if (fileInputRef.current) fileInputRef.current.value = '';
    if (camInputRef.current) camInputRef.current.value = '';

    if (projId) {
      await fetchActiveProject(projId).catch(() => {});
      await fetchLogbookEntries(projId).catch(() => {});
    }

    if (successCount > 0) {
      showToast(`${successCount} logbook page${successCount > 1 ? 's' : ''} uploaded successfully!`);
    } else {
      showToast('Page upload failed. Please check network connection and retry.');
    }
  };

  // In-app Camera
  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async (targetIndex = -1) => {
    setRetakeIndex(targetIndex);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Camera unavailable');
      if (camInputRef.current) camInputRef.current.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: cameraFacingMode },
          width: { ideal: 1920 },
          height: { ideal: 1440 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      showToast('Camera blocked. Allow it, or upload files');
      if (camInputRef.current) camInputRef.current.click();
    }
  };

  const closeCamera = () => {
    stopCameraStream();
    setIsCameraActive(false);
  };

  const switchCamera = () => {
    const nextMode = cameraFacingMode === 'environment' ? 'user' : 'environment';
    setCameraFacingMode(nextMode);
    stopCameraStream();
    setTimeout(() => {
      startCamera(retakeIndex);
    }, 100);
  };

  const snapPhoto = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;

    const k = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(v.videoWidth * k);
    c.height = Math.round(v.videoHeight * k);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, c.width, c.height);

    // Luminance check
    const t = document.createElement('canvas');
    t.width = 24;
    t.height = 24;
    const tx = t.getContext('2d');
    let avgLuminance = 100;
    if (tx) {
      tx.drawImage(c, 0, 0, 24, 24);
      const d = tx.getImageData(0, 0, 24, 24).data;
      let sum = 0;
      for (let z = 0; z < d.length; z += 4) {
        sum += d[z] * 0.3 + d[z + 1] * 0.59 + d[z + 2] * 0.11;
      }
      avgLuminance = sum / 576;
    }

    const thCanvas = document.createElement('canvas');
    const k2 = 200 / Math.max(c.width, c.height);
    thCanvas.width = Math.round(c.width * k2);
    thCanvas.height = Math.round(c.height * k2);
    const thCtx = thCanvas.getContext('2d');
    let thumbUrl = '';
    if (thCtx) {
      thCtx.drawImage(c, 0, 0, thCanvas.width, thCanvas.height);
      thumbUrl = thCanvas.toDataURL('image/jpeg', 0.6);
    }

    const isDark = avgLuminance < 40;
    const pageItem: LogPage = {
      n: 'Camera page',
      pdf: false,
      th: thumbUrl,
      q: isDark ? 'dark' : undefined,
    };

    setCameraFlash(true);
    setTimeout(() => setCameraFlash(false), 200);

    // Save camera photo blob to S3 bucket & DB
    c.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `camera_page_${Date.now()}.jpg`, { type: 'image/jpeg' });
      let proj = activeProject || useProjectStore.getState().activeProject;
      let projId = proj?.id;
      if (!projId) {
        try {
          proj = await ensureActiveProject();
          projId = proj?.id || useProjectStore.getState().activeProject?.id;
        } catch (e) {
          console.error('Could not ensure active project:', e);
        }
      }
      if (!projId) {
        const list = useProjectStore.getState().projects;
        if (list && list.length > 0) {
          projId = list[0].id;
        }
      }

      if (projId) {
        showToast('Saving photo to database...');
        const fd = new FormData();
        fd.append('file', file);
        fd.append('page_index', String(retakeIndex >= 0 ? retakeIndex : pages.length));
        fd.append('async', 'true');
        try {
          await uploadDocument(projId, fd);
          await fetchActiveProject(projId);
          await fetchLogbookEntries(projId).catch(() => {});
          showToast('Captured page saved to cloud');
        } catch (err: any) {
          showToast(err.message || 'Failed to save captured page');
        }
      }
    }, 'image/jpeg', 0.85);

    if (retakeIndex >= 0) {
      setPages((prev) => {
        const copy = [...prev];
        copy[retakeIndex] = pageItem;
        return copy;
      });
      closeCamera();
      return;
    }

    setPages((prev) => [...prev, pageItem]);
    if (isDark) {
      showToast(`Page ${pages.length + 1} looks dark`);
    }
  };

  const movePage = async (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= pages.length) return;
    const reordered = [...pages];
    const temp = reordered[index];
    reordered[index] = reordered[target];
    reordered[target] = temp;
    setPages(reordered);

    const projId = activeProject?.id || useProjectStore.getState().activeProject?.id;
    if (projId) {
      const orderPayload = reordered
        .filter((p) => p.id !== undefined)
        .map((p, idx) => ({ id: p.id as number, page_index: idx }));
      if (orderPayload.length > 0) {
        await reorderDocuments(projId, orderPayload).catch(() => {});
      }
    }
  };

  const removePage = async (index: number) => {
    const page = pages[index];
    setPages((prev) => prev.filter((_, i) => i !== index));

    const projId = activeProject?.id || useProjectStore.getState().activeProject?.id;
    if (projId && page?.id) {
      try {
        await deleteDocument(projId, page.id);
        await fetchActiveProject(projId).catch(() => {});
        const fresh = await fetchLogbookEntries(projId).catch(() => []);
        if (fresh && Array.isArray(fresh)) {
          setEntries(
            fresh.map((e: any) => ({
              id: e.id,
              w: e.week_number || 1,
              t: e.verified_text || e.raw_text || e.activity_summary || '',
              area: e.technical_area || 'Practical Engineering',
              tools: e.tools_used || '',
              u: e.is_flagged || (e.confidence_scores?.overall !== undefined && e.confidence_scores?.overall < 0.75) ? 1 : 0,
              ph: e.department_unit || 'activity details',
              ok: e.is_verified ? 1 : 0,
            }))
          );
        }
        showToast('Page removed');
      } catch (err: any) {
        showToast(err.message || 'Failed to remove page from server');
      }
    } else {
      showToast('Page removed');
    }
  };

  // ========================================================
  // REAL DOWNLOAD EXECUTION (PDF / DOCX FROM DATABASE)
  // ========================================================
  const executeRealFileDownload = async (format: 'PDF' | 'Word', specificProjectId?: number) => {
    const projId = specificProjectId || activeProject?.id || useProjectStore.getState().activeProject?.id;
    if (!projId) {
      showToast('No active project');
      return;
    }
    setDownloadLoading(true);
    showToast(`Preparing your ${format} download...`);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    try {
      const fmt = format === 'PDF' ? 'pdf' : 'docx';

      // First check if export is already generated or poll server
      try {
        const statusRes = await projectsApi.getExportStatus(projId, fmt, true, 8);
        if (statusRes && statusRes.status === 'failed') {
          showToast(statusRes.error || 'Export generation failed. Please review your chapters.');
          return;
        }
      } catch (pollErr: any) {
        console.warn('Export status pre-check warning:', pollErr);
        // Continue to direct squad download endpoint which handles fallback generation
      }

      // Download file via secure backend endpoint
      const url = `${getApiBaseUrl()}/projects/${projId}/squad/download/${fmt}/`;
      const token = getAuthToken();
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        if (res.status === 403) {
          showToast(errJson?.error || 'You must complete payment before downloading.');
        } else if (res.status === 422) {
          showToast(errJson?.error || 'Report validation issue. Please review your chapters.');
        } else {
          showToast(errJson?.error || 'Document is being compiled. Please tap download again in a moment.');
        }
        return;
      }

      const blob = await res.blob();
      const filename =
        res.headers.get('content-disposition')?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i)?.[1]?.replace(/^"|"$/g, '') ||
        `SIWES_Report_${projId}.${fmt}`;
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      a.remove();
      showToast(`${format} download ready`);
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        showToast('Download timed out. Document is still compiling, please tap download again.');
      } else {
        showToast(err.message || 'Download failed');
      }
    } finally {
      clearTimeout(timeoutId);
      setDownloadLoading(false);
    }
  };

  // ========================================================
  // SQUAD PAYMENT HANDLERS
  // ========================================================
  const [squadCheckoutLoading, setSquadCheckoutLoading] = useState<boolean>(false);
  const [squadTxRef, setSquadTxRef] = useState<string | null>(null);

  const initiateDigitalSquadPayment = async () => {
    if (!activeProject?.id) {
      showToast('No active project found');
      return;
    }
    setSquadCheckoutLoading(true);
    try {
      const result = await initiateSquadPayment(activeProject.id, {
        order_type: 'digital',
        recipient_name: details.name || userFullName,
        phone_number: '',
        campus_location: '',
        custom_address: '',
        delivery_date: '',
        notes: '',
      });
      setSquadTxRef(result.transaction_reference);
      // Redirect to Squad hosted checkout
      window.location.href = result.checkout_url;
    } catch (err: any) {
      setSquadCheckoutLoading(false);
      showToast(err.message || 'Failed to start payment');
    }
  };

  const initiateDeliverySquadPayment = async () => {
    if (!deliveryData.phone.trim()) {
      showToast('Please enter your phone number');
      return;
    }
    if (!deliveryData.recipientName.trim()) {
      showToast('Please enter recipient name');
      return;
    }
    if (!activeProject?.id) {
      showToast('No active project found');
      return;
    }

    setSquadCheckoutLoading(true);
    try {
      const result = await initiateSquadPayment(activeProject.id, {
        order_type: 'delivery',
        recipient_name: deliveryData.recipientName,
        phone_number: deliveryData.phone,
        campus_location: deliveryData.campusLocation,
        custom_address: deliveryData.customAddress,
        delivery_date: deliveryData.deliveryDate,
        notes: deliveryData.notes,
      });
      setSquadTxRef(result.transaction_reference);
      // Redirect to Squad hosted checkout
      window.location.href = result.checkout_url;
    } catch (err: any) {
      setSquadCheckoutLoading(false);
      showToast(err.message || 'Failed to start payment');
    }
  };

  const verifySquadPaymentStatus = async (transactionRef: string) => {
    if (!activeProject?.id) return;
    try {
      const result = await verifySquadPayment(activeProject.id, transactionRef);
      if (result.order_status === 'paid') {
        if (result.type === 'digital' || (result as any).order_type === 'digital') {
          setHasPaidDigital(true);
        }
        setCheckoutModal(null);
        setPaymentSuccess({
          type: (result as any).order_type === 'delivery' ? 'delivery' : 'digital',
          txRef: transactionRef,
          deliveryDetails: {
            location: deliveryData.campusLocation,
            customAddress: deliveryData.customAddress,
            date: deliveryData.deliveryDate,
            recipient: deliveryData.recipientName || details.name || userFullName,
            phone: deliveryData.phone,
          },
        });
        showToast('Payment verified! Order confirmed.');
      } else {
        showToast('Payment not yet confirmed. Please try again.');
      }
    } catch (err: any) {
      showToast(err.message || 'Payment verification failed');
    }
  };

  // Step 1 Submission
  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (method === 'photos') {
      if (!activeProject?.id) {
        await ensureActiveProject().catch(() => {});
      }
      setStep(2);
      if (scrRef.current) scrRef.current.scrollTop = 0;
      return;
    }

    const required = ['name', 'matric', 'dept', 'fac', 'inst', 'co'];
    let firstBadField: string | null = null;

    for (const k of required) {
      const val = details[k] ? details[k].trim() : '';
      if (!val) {
        firstBadField = k;
        break;
      }
    }

    if (firstBadField) {
      const el = document.getElementById(firstBadField);
      if (el) el.focus();
      return;
    }

    let proj = activeProject || useProjectStore.getState().activeProject;
    let projId = proj?.id;
    if (!projId) {
      proj = await ensureActiveProject().catch(() => null);
      projId = proj?.id;
    }

    if (projId) {
      updateActiveProject(projId, {
        full_name: details.name || undefined,
        matric_number: details.matric,
        department: details.dept,
        college: details.fac,
        faculty_school: details.fac,
        degree: details.degree,
        university_name: details.inst,
        organization_name: details.co,
        organization_address: details.addr,
        training_start_date: details.start || undefined,
        training_end_date: details.end || undefined,
        industry_supervisor_name: details.sup || undefined,
        institution_supervisor_name: details.isup || undefined,
      }).catch(() => {});
    }

    setStep(2);
    if (scrRef.current) scrRef.current.scrollTop = 0;
  };

  const closeSheet = () => setActiveSheet(null);

  const switchTab = (tab: 'home' | 'logbooks' | 'reports' | 'settings') => {
    setCurrentTab(tab);
    setInFlow(false);
    if (scrRef.current) scrRef.current.scrollTop = 0;
  };

  const goToFlow = (targetStep = 1) => {
    setStep(targetStep);
    setInFlow(true);
    if (scrRef.current) scrRef.current.scrollTop = 0;
  };

  const stepIcons = ['photo_camera', 'badge', 'fact_check', 'domain', 'psychology', 'stars', 'auto_awesome'];
  const stepNames = ['Upload', 'Details', 'Review', 'Organisation', 'Experience', 'Extras', 'Ready'];
  const stepSubtitles = [
    'Upload your logbook pages',
    'Confirm your details',
    'Check what we read',
    'About your organisation',
    'Your experience and tools',
    'Optional extras',
    'Ready to generate',
  ];
  return { acknowledgementText, activeProject, activeSheet, answers, applyWorkspaceData, autoSaveStatus, buildStructureNarrative, bulkVerifyEntries, camInputRef, cameraFacingMode, cameraFlash, challenge2Text, challengeText, challengesNone, chapterEdits, checkCompleteness, checkoutModal, clearActiveProject, clearWorkspaceCache, closeCamera, closeSheet, computeLayout, computeOrganogramTree, createLogbookEntry, createProject, currentSectionIdx, currentTab, customRecommendation, customTreeText, dbReport, dedicationText, deferredPrompt, deleteDocument, deleteLogbookEntry, deleteProject, deliveryData, details, detailsDebounceTimer, deviceOS, downloadLoading, editorRef, editorTab, ensureActiveProject, entries, executeRealFileDownload, experienceAdditional, experienceDuties, experienceTools, fetchActiveProject, fetchCompleteness, fetchLogbookEntries, fetchPayments, fetchProjects, fetchReport, fieldSources, fileInputRef, genError, genProgress, genState, generateThumbnail, getSectionDefaultHtml, getSectionForChapterTab, getSectionHtml, getVal, getWorkspaceFromCache, goToFlow, handleConfirmField, handleFilesAdded, handleInstallClick, handleScroll, handleStep1Submit, handleSwitchProject, hasPaidDigital, hasStarted, headTitle, imageError, imageUploading, inFlow, initiateDeliverySquadPayment, initiateDigitalSquadPayment, initiateSquadPayment, installDismissed, intake, intakeFocusKey, intakeLoading, intakeRefs, isAuthLoading, isCameraActive, isCreateReportModalOpen, isCreatingReport, isEditingTree, isGeneratingReport, isHydrated, isInstalled, isPro, isProjectDropdownOpen, isRefreshingQuality, isSavingStep4, isScrolled, isStep4Invalid, isSwitchingProject, isSwitchingRef, lastGenerateBlock, lastSavedDetailsRef, lastSavedStep4Ref, lastSavedStep5Ref, lastSavedStep6Ref, loadProjectWorkspace, loadedProjectIdRef, logbookView, logout, mapBackendSectionsToChapters, method, movePage, newToolInput, newUnitInput, orgNotSure, orgObjectives, orgPasteMode, orgPasteText, orgScreen, orgUnits, orgWhat, orgWhen, orgWhere, organisationError, pages, paymentMethod, paymentSuccess, payments, projectSearchQuery, projectToDelete, projects, readDone, readProgress, reading, removePage, reorderDocuments, reportImages, reportsFilter, reprocessDocument, resetAllWorkspaceState, resetReportState, retakeIndex, revalidateWorkspaceInBackground, router, saveSection, saveStatusText, saveStep2Data, saveStep4Data, saveStep5Data, saveStep6Data, saveTimerRef, savingOrganisation, scrRef, selectedRecommendations, setAcknowledgementText, setActiveSheet, setAnswers, setAutoSaveStatus, setCameraFacingMode, setCameraFlash, setChallenge2Text, setChallengeText, setChallengesNone, setChapterEdits, setCheckoutModal, setCurrentSectionIdx, setCurrentTab, setCustomRecommendation, setCustomTreeText, setDedicationText, setDeferredPrompt, setDeliveryData, setDetails, setDeviceOS, setDownloadLoading, setEditorTab, setEntries, setExperienceAdditional, setExperienceDuties, setExperienceTools, setFieldSources, setGenError, setGenProgress, setGenState, setHasPaidDigital, setHeadTitle, setImageError, setImageUploading, setInFlow, setInstallDismissed, setIntake, setIntakeFocusKey, setIntakeLoading, setIsCameraActive, setIsCreateReportModalOpen, setIsCreatingReport, setIsEditingTree, setIsHydrated, setIsInstalled, setIsProjectDropdownOpen, setIsRefreshingQuality, setIsSavingStep4, setIsScrolled, setLastGenerateBlock, setLogbookView, setMethod, setNewToolInput, setNewUnitInput, setOrgNotSure, setOrgObjectives, setOrgPasteMode, setOrgPasteText, setOrgScreen, setOrgUnits, setOrgWhat, setOrgWhen, setOrgWhere, setOrganisationError, setPages, setPaymentMethod, setPaymentSuccess, setProjectSearchQuery, setProjectToDelete, setReadDone, setReadProgress, setReading, setReportImages, setReportsFilter, setRetakeIndex, setSaveStatusText, setSavingOrganisation, setSelectedRecommendations, setShortDurationConfirmed, setShowInstallModal, setShowSecondPair, setSolution2Text, setSolutionText, setSquadCheckoutLoading, setSquadTxRef, setStep, setStep4SaveError, setStudentUnit, setSupervisorTitle, setToastMessage, setWorkspaceCache, shortDurationConfirmed, showInstallModal, showSecondPair, showToast, snapPhoto, solution2Text, solutionText, squadCheckoutLoading, squadTxRef, startCamera, startGenerating, startReading, step, step4SaveError, stepIcons, stepNames, stepSubtitles, stopCameraStream, storeGenerateReport, streamRef, studentUnit, supervisorTitle, switchCamera, switchProject, switchSequenceRef, switchTab, switchingProjectId, switchingToIdRef, toastMessage, toastTimeoutRef, trackWizardEvent, updateActiveProject, updateLogbookEntry, updateMissingInfo, uploadDocument, user, userFullName, verifySquadPayment, verifySquadPaymentStatus, videoRef };
}

export type DashboardCtx = ReturnType<typeof useDashboardController>;
