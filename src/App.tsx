import React, { useState, useEffect, useCallback } from 'react';
import { syncService } from './services/syncService';
import { soundFx } from './services/audioEffects';
import { vibrateTap } from './utils/hapticUtils';
import { Navbar } from './components/Navbar';
import { WorkspaceSidebar } from './components/WorkspaceSidebar';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { OfflineBanner } from './components/OfflineBanner';
import { InstallAppModal } from './components/InstallAppModal';
import { FluentTooltip } from './components/FluentTooltip';
import { getWorkspaceHighContrast } from './utils/themeManager';
import { applyBatterySaverClasses, getBatterySaverMode, useBatterySaver } from './utils/batterySaverUtils';
import { QuestionBankDashboard } from './components/questionBank/QuestionBankDashboard';
import { GeminiStudioTabKey } from './components/questionBank/AIQuestionStudio';
import { WorkspaceSettingsModal } from './components/WorkspaceSettingsModal';
import { AppFooter } from './components/AppFooter';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { LegalTrustModal } from './components/LegalTrustModal';
import { PolicyTab } from './components/PolicyPage';
import { PasswordGate } from './components/PasswordGate';
import {
  AdminUser,
  AiStudioSubTab,
  AnalyticsSubTab,
  AppUser,
  DashboardActionType,
  GovernanceSubTab,
  MainTab,
  OverviewSubTab,
  PackagingSubTab,
  QuestionsQualitySubTab,
  QuestionsWorkspaceView,
  SettingsModalTab,
  TECHNICAL_ROLES
} from './types';
import { questionBankManager } from './services/questionBankManager';
import { GlobalAppToastContainer } from './components/questionBank/QuestionBankToast';

export default function App() {
  const { isBatterySaver } = useBatterySaver();

  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return (
        sessionStorage.getItem('BTI2026_ADMIN_AUTH') === 'true' ||
        localStorage.getItem('BTI2026_ADMIN_AUTH') === 'true'
      );
    }
    return false;
  });

  const handleAdminAuthenticated = (user?: AdminUser) => {
    setIsAdminAuthenticated(true);
    if (user) {
      const appUser: AppUser = {
        id: user.id,
        name: user.fullName || user.username,
        email: user.email,
        role: user.role || 'SUPER_ADMIN',
        title: user.technicalRole ? TECHNICAL_ROLES[user.technicalRole]?.label : undefined,
        organization: 'Ban Đề Thi BTI 2026',
        lastActive: Date.now()
      };
      questionBankManager.setCurrentUser(appUser);
    }
  };

  const handleAdminLogout = () => {
    soundFx.playClick();
    vibrateTap();
    setIsAdminAuthenticated(false);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('BTI2026_ADMIN_AUTH');
      sessionStorage.removeItem('BTI2026_ADMIN_TOKEN');
      sessionStorage.removeItem('BTI2026_TECH_USER');
      localStorage.removeItem('BTI2026_ADMIN_AUTH');
      localStorage.removeItem('BTI2026_ADMIN_TOKEN');
      localStorage.removeItem('BTI2026_TECH_USER');
    }
  };

  // Unified 5-Stage Workflow Navigation & Shell State
  const [activeTab, setActiveTab] = useState<MainTab>(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem('bti_qb_active_tab');
      const validTabs: MainTab[] = [
        'OVERVIEW',
        'QUESTIONS',
        'AI_STUDIO',
        'PACKAGING',
        'GOVERNANCE'
      ];
      if (saved && (validTabs as string[]).includes(saved)) return saved as MainTab;
      if (saved === 'MODERATION') return 'QUESTIONS';
      if (saved === 'ANALYTICS' || saved === 'MATRIX' || saved === 'STATS') return 'OVERVIEW';
      if (saved === 'AUTOPILOT' || saved === 'SCENARIOS' || saved === 'EXCEL_HUB') return 'AI_STUDIO';
      if (saved === 'PRACTICE') return 'PACKAGING';
      if (saved === 'LEGAL_DOCS') return 'GOVERNANCE';
      if (saved === 'ADMIN_OPS' || saved === 'OPERATIONS' || saved === 'MANAGEMENT') {
        const prevSec =
          sessionStorage.getItem('bti_qb_admin_ops_section') ||
          sessionStorage.getItem('bti_qb_ops_tab') ||
          sessionStorage.getItem('bti_qb_mgmt_section');
        if (prevSec === 'DIFFICULTY') return 'OVERVIEW';
        if (
          prevSec === 'DUPLICATES' ||
          prevSec === 'PSYCHOMETRICS' ||
          prevSec === 'LINTER' ||
          prevSec === 'GAP_ANALYSIS'
        ) {
          return 'QUESTIONS';
        }
        if (
          prevSec === 'EXAM_GENERATOR' ||
          prevSec === 'LIFECYCLE' ||
          prevSec === 'VARIANTS' ||
          prevSec === 'SEAL_VAULT' ||
          prevSec === 'WORD_STUDIO'
        ) {
          return 'PACKAGING';
        }
        return 'GOVERNANCE';
      }
      if (saved === 'RESOURCES') {
        const prevRes = sessionStorage.getItem('bti_qb_resources_subtab');
        if (prevRes === 'PRACTICE') return 'PACKAGING';
        if (prevRes === 'SCENARIOS' || prevRes === 'EXCEL_HUB') return 'AI_STUDIO';
        return 'GOVERNANCE';
      }
    }
    return 'OVERVIEW';
  });

  const [overviewSubTab, setOverviewSubTab] = useState<OverviewSubTab>(() => {
    if (typeof window !== 'undefined') {
      const legacyTab = sessionStorage.getItem('bti_qb_active_tab');
      const prevOpsSec = sessionStorage.getItem('bti_qb_admin_ops_section');
      if (
        (legacyTab === 'ADMIN_OPS' || legacyTab === 'OPERATIONS' || legacyTab === 'MANAGEMENT') &&
        prevOpsSec === 'DIFFICULTY'
      ) {
        return 'DIFFICULTY';
      }
      if (legacyTab === 'STATS') return 'STATS';
      if (legacyTab === 'MATRIX' || legacyTab === 'ANALYTICS') {
        const legacyAnalytics = sessionStorage.getItem('bti_qb_analytics_subtab') as AnalyticsSubTab | null;
        if (legacyAnalytics === 'HEATMAP' || legacyAnalytics === 'STATS' || legacyAnalytics === 'MATRIX') {
          return legacyAnalytics;
        }
        return 'MATRIX';
      }
      const saved = sessionStorage.getItem('bti_qb_overview_subtab') as OverviewSubTab | null;
      if (
        saved === 'SUMMARY' ||
        saved === 'MATRIX' ||
        saved === 'HEATMAP' ||
        saved === 'STATS' ||
        saved === 'DIFFICULTY'
      ) {
        return saved;
      }
    }
    return 'SUMMARY';
  });
  const [overviewTriggerNonce, setOverviewTriggerNonce] = useState<number>(0);

  const [questionsView, setQuestionsView] = useState<QuestionsWorkspaceView>(() => {
    if (typeof window !== 'undefined') {
      const legacyTab = sessionStorage.getItem('bti_qb_active_tab');
      if (legacyTab === 'MODERATION') return 'MODERATION';
      const prevOpsSec = sessionStorage.getItem('bti_qb_admin_ops_section');
      if (
        (legacyTab === 'ADMIN_OPS' || legacyTab === 'OPERATIONS' || legacyTab === 'MANAGEMENT') &&
        (prevOpsSec === 'DUPLICATES' ||
          prevOpsSec === 'PSYCHOMETRICS' ||
          prevOpsSec === 'LINTER' ||
          prevOpsSec === 'GAP_ANALYSIS')
      ) {
        return 'QUALITY';
      }
      const saved = sessionStorage.getItem('bti_qb_questions_view') as QuestionsWorkspaceView | null;
      if (saved === 'REPOSITORY' || saved === 'MODERATION' || saved === 'QUALITY') return saved;
    }
    return 'REPOSITORY';
  });

  const [questionsQualitySubTab, setQuestionsQualitySubTab] = useState<QuestionsQualitySubTab>(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem('bti_qb_questions_quality_sub') as QuestionsQualitySubTab | null;
      if (
        saved === 'DUPLICATES' ||
        saved === 'PSYCHOMETRICS' ||
        saved === 'LINTER' ||
        saved === 'GAP_ANALYSIS'
      ) {
        return saved;
      }
      const prevOpsSec = sessionStorage.getItem('bti_qb_admin_ops_section');
      if (
        prevOpsSec === 'DUPLICATES' ||
        prevOpsSec === 'PSYCHOMETRICS' ||
        prevOpsSec === 'LINTER' ||
        prevOpsSec === 'GAP_ANALYSIS'
      ) {
        return prevOpsSec;
      }
    }
    return 'DUPLICATES';
  });
  const [questionsQualityNonce, setQuestionsQualityNonce] = useState<number>(0);

  const [aiStudioSubTab, setAiStudioSubTab] = useState<AiStudioSubTab>(() => {
    if (typeof window !== 'undefined') {
      const legacyTab = sessionStorage.getItem('bti_qb_active_tab');
      if (legacyTab === 'AUTOPILOT') return 'AUTOPILOT';
      if (legacyTab === 'SCENARIOS') return 'SCENARIOS';
      if (legacyTab === 'EXCEL_HUB') return 'EXCEL_IMPORT';
      if (legacyTab === 'RESOURCES') {
        const prevRes = sessionStorage.getItem('bti_qb_resources_subtab');
        if (prevRes === 'SCENARIOS') return 'SCENARIOS';
        if (prevRes === 'EXCEL_HUB') return 'EXCEL_IMPORT';
      }
      const saved = sessionStorage.getItem('bti_qb_ai_subtab') as AiStudioSubTab | null;
      if (
        saved === 'GENERATOR' ||
        saved === 'AUTOPILOT' ||
        saved === 'SCENARIOS' ||
        saved === 'EXCEL_IMPORT' ||
        saved === 'CHAT' ||
        saved === 'TOOLS'
      ) {
        return saved;
      }
    }
    return 'GENERATOR';
  });
  const [aiStudioTriggerNonce, setAiStudioTriggerNonce] = useState<number>(0);
  const [geminiToolTab, setGeminiToolTab] = useState<GeminiStudioTabKey>('CHAT');
  const [geminiToolTriggerNonce, setGeminiToolTriggerNonce] = useState<number>(0);

  const [packagingSubTab, setPackagingSubTab] = useState<PackagingSubTab>(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem('bti_qb_packaging_subtab') as PackagingSubTab | null;
      if (
        saved === 'EXAM_GENERATOR' ||
        saved === 'EXPORT_PRINT' ||
        saved === 'SEAL_VAULT' ||
        saved === 'LIFECYCLE_RESERVE' ||
        saved === 'PRACTICE'
      ) {
        return saved;
      }
      const legacyTab = sessionStorage.getItem('bti_qb_active_tab');
      if (legacyTab === 'PRACTICE') return 'PRACTICE';
      if (legacyTab === 'RESOURCES' && sessionStorage.getItem('bti_qb_resources_subtab') === 'PRACTICE') {
        return 'PRACTICE';
      }
      const prevOpsSec = sessionStorage.getItem('bti_qb_admin_ops_section');
      if (prevOpsSec === 'EXAM_GENERATOR') return 'EXAM_GENERATOR';
      if (prevOpsSec === 'WORD_STUDIO') return 'EXPORT_PRINT';
      if (prevOpsSec === 'SEAL_VAULT') return 'SEAL_VAULT';
      if (prevOpsSec === 'LIFECYCLE' || prevOpsSec === 'VARIANTS') return 'LIFECYCLE_RESERVE';
    }
    return 'EXAM_GENERATOR';
  });
  const [packagingTriggerNonce, setPackagingTriggerNonce] = useState<number>(0);

  const [governanceSubTab, setGovernanceSubTab] = useState<GovernanceSubTab>(() => {
    if (typeof window !== 'undefined') {
      const saved = sessionStorage.getItem('bti_qb_governance_subtab') as GovernanceSubTab | null;
      if (
        saved === 'CATEGORIES' ||
        saved === 'TAGS' ||
        saved === 'SMART_TAGGING' ||
        saved === 'USERS_RBAC' ||
        saved === 'LEGAL_DOCS'
      ) {
        return saved;
      }
      const legacyTab = sessionStorage.getItem('bti_qb_active_tab');
      if (legacyTab === 'LEGAL_DOCS') return 'LEGAL_DOCS';
      if (legacyTab === 'RESOURCES' && sessionStorage.getItem('bti_qb_resources_subtab') === 'LEGAL_DOCS') {
        return 'LEGAL_DOCS';
      }
      const prevOpsSec = sessionStorage.getItem('bti_qb_admin_ops_section');
      if (
        prevOpsSec === 'CATEGORIES' ||
        prevOpsSec === 'TAGS' ||
        prevOpsSec === 'SMART_TAGGING' ||
        prevOpsSec === 'USERS_RBAC'
      ) {
        return prevOpsSec;
      }
    }
    return 'CATEGORIES';
  });
  const [governanceTriggerNonce, setGovernanceTriggerNonce] = useState<number>(0);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('bti_qb_sidebar_collapsed') === 'true';
    }
    return false;
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [pendingDashboardAction, setPendingDashboardAction] = useState<{
    type: DashboardActionType;
    searchText?: string;
    nonce: number;
  } | null>(null);

  // Unified Settings Modal & Global Dialogs
  const [settingsModal, setSettingsModal] = useState<{ isOpen: boolean; tab: SettingsModalTab }>({
    isOpen: false,
    tab: 'APPEARANCE'
  });
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [legalTrustModal, setLegalTrustModal] = useState<{ isOpen: boolean; tab: PolicyTab }>({
    isOpen: false,
    tab: 'TERMS'
  });

  const openSettingsTab = useCallback((tab: SettingsModalTab = 'APPEARANCE') => {
    setSettingsModal({ isOpen: true, tab });
  }, []);

  const handleOpenPolicy = useCallback((tab: PolicyTab = 'TERMS') => {
    setLegalTrustModal({ isOpen: true, tab });
  }, []);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isOfflineBannerDismissed, setIsOfflineBannerDismissed] = useState<boolean>(false);
  const [isFirebaseConnected, setIsFirebaseConnected] = useState<boolean>(() =>
    syncService.getIsFirebaseConnected()
  );
  const [isWorkspaceHighContrast, setIsWorkspaceHighContrast] = useState<boolean>(
    getWorkspaceHighContrast()
  );
  const [isFocusMode, setIsFocusMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('bti_qb_focus_mode') === 'true';
    }
    return false;
  });

  const handleSelectTab = useCallback((tab: MainTab) => {
    setActiveTab(tab);
    try {
      sessionStorage.setItem('bti_qb_active_tab', tab);
    } catch {}
  }, []);

  const handleOverviewSubTabSync = useCallback((tab: OverviewSubTab) => {
    setOverviewSubTab(tab);
    try {
      sessionStorage.setItem('bti_qb_overview_subtab', tab);
    } catch {}
  }, []);

  const handleSelectOverviewSubTab = useCallback(
    (tab: OverviewSubTab) => {
      handleOverviewSubTabSync(tab);
      setOverviewTriggerNonce((prev) => prev + 1);
      handleSelectTab('OVERVIEW');
    },
    [handleOverviewSubTabSync, handleSelectTab]
  );

  const handleSelectAnalyticsTab = useCallback(
    (tab: AnalyticsSubTab) => {
      handleSelectOverviewSubTab(tab);
    },
    [handleSelectOverviewSubTab]
  );

  const handleQuestionsViewSync = useCallback((view: QuestionsWorkspaceView) => {
    setQuestionsView(view);
    try {
      sessionStorage.setItem('bti_qb_questions_view', view);
    } catch {}
  }, []);

  const handleSelectQuestionsView = useCallback(
    (view: QuestionsWorkspaceView) => {
      handleQuestionsViewSync(view);
      handleSelectTab('QUESTIONS');
    },
    [handleQuestionsViewSync, handleSelectTab]
  );

  const handleQuestionsQualitySync = useCallback((sub: QuestionsQualitySubTab) => {
    setQuestionsQualitySubTab(sub);
    try {
      sessionStorage.setItem('bti_qb_questions_quality_sub', sub);
    } catch {}
  }, []);

  const handleSelectQuestionsQuality = useCallback(
    (sub: QuestionsQualitySubTab) => {
      handleQuestionsQualitySync(sub);
      setQuestionsQualityNonce((prev) => prev + 1);
      handleQuestionsViewSync('QUALITY');
      handleSelectTab('QUESTIONS');
    },
    [handleQuestionsQualitySync, handleQuestionsViewSync, handleSelectTab]
  );

  const handleAiStudioTabSync = useCallback((tab: AiStudioSubTab) => {
    setAiStudioSubTab(tab);
    try {
      sessionStorage.setItem('bti_qb_ai_subtab', tab);
    } catch {}
  }, []);

  const handleSelectAiStudioTab = useCallback(
    (tab: AiStudioSubTab) => {
      handleAiStudioTabSync(tab);
      setAiStudioTriggerNonce((prev) => prev + 1);
      handleSelectTab('AI_STUDIO');
    },
    [handleAiStudioTabSync, handleSelectTab]
  );

  const handleOpenGeminiStudio = useCallback(
    (tab: GeminiStudioTabKey = 'CHAT') => {
      setGeminiToolTab(tab);
      setGeminiToolTriggerNonce((prev) => prev + 1);
      handleSelectAiStudioTab('TOOLS');
    },
    [handleSelectAiStudioTab]
  );

  const handlePackagingTabSync = useCallback((tab: PackagingSubTab) => {
    setPackagingSubTab(tab);
    try {
      sessionStorage.setItem('bti_qb_packaging_subtab', tab);
    } catch {}
  }, []);

  const handleSelectPackagingTab = useCallback(
    (tab: PackagingSubTab) => {
      handlePackagingTabSync(tab);
      setPackagingTriggerNonce((prev) => prev + 1);
      handleSelectTab('PACKAGING');
    },
    [handlePackagingTabSync, handleSelectTab]
  );

  const handleGovernanceTabSync = useCallback((tab: GovernanceSubTab) => {
    setGovernanceSubTab(tab);
    try {
      sessionStorage.setItem('bti_qb_governance_subtab', tab);
    } catch {}
  }, []);

  const handleSelectGovernanceTab = useCallback(
    (tab: GovernanceSubTab) => {
      handleGovernanceTabSync(tab);
      setGovernanceTriggerNonce((prev) => prev + 1);
      handleSelectTab('GOVERNANCE');
    },
    [handleGovernanceTabSync, handleSelectTab]
  );

  const handleToggleSidebar = useCallback(() => {
    vibrateTap();
    soundFx.playClick();
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('bti_qb_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  }, []);

  const handleDispatchDashboardAction = useCallback(
    (type: DashboardActionType, searchText?: string) => {
      switch (type) {
        case 'MODERATION_VIEW':
          handleSelectQuestionsView('MODERATION');
          return;
        case 'DUPLICATE_CHECKER':
          handleSelectQuestionsQuality('DUPLICATES');
          return;
        case 'DIFFICULTY_ADVISOR':
          handleSelectOverviewSubTab('DIFFICULTY');
          return;
        case 'OPERATIONS_SUITE':
          handleSelectPackagingTab('LIFECYCLE_RESERVE');
          return;
        case 'EXAM_GENERATOR':
          handleSelectPackagingTab('EXAM_GENERATOR');
          return;
        case 'MANAGEMENT_SUITE':
        case 'CATEGORIES_MANAGER':
          handleSelectGovernanceTab('CATEGORIES');
          return;
        case 'TAGS_MANAGER':
          handleSelectGovernanceTab('TAGS');
          return;
        case 'USER_ROLES_MANAGER':
          handleSelectGovernanceTab('USERS_RBAC');
          return;
        case 'SMART_TAGGING':
          handleSelectGovernanceTab('SMART_TAGGING');
          break;
        case 'SHORTCUTS_MODAL':
          openSettingsTab('SYSTEM');
          return;
        case 'FOCUS_SEARCH':
          handleSelectQuestionsView('REPOSITORY');
          break;
        default:
          break;
      }

      setPendingDashboardAction({
        type,
        searchText,
        nonce: Date.now() + Math.random()
      });
    },
    [
      handleSelectOverviewSubTab,
      handleSelectQuestionsView,
      handleSelectQuestionsQuality,
      handleSelectPackagingTab,
      handleSelectGovernanceTab,
      openSettingsTab
    ]
  );

  const handleToggleFocusMode = useCallback(() => {
    vibrateTap();
    soundFx.playClick();
    setIsFocusMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('bti_qb_focus_mode', String(next));
      } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    const handleHcChange = () => setIsWorkspaceHighContrast(getWorkspaceHighContrast());
    window.addEventListener('wshc_change', handleHcChange);
    return () => window.removeEventListener('wshc_change', handleHcChange);
  }, []);

  useEffect(() => {
    const handleOpenSettingsEvent = (event: Event) => {
      const customEvent = event as CustomEvent<{ tab?: SettingsModalTab }>;
      openSettingsTab(customEvent.detail?.tab || 'APPEARANCE');
    };
    window.addEventListener('bti-open-settings', handleOpenSettingsEvent);
    return () => window.removeEventListener('bti-open-settings', handleOpenSettingsEvent);
  }, [openSettingsTab]);

  useEffect(() => {
    applyBatterySaverClasses(getBatterySaverMode());
  }, [isBatterySaver]);

  useEffect(() => {
    const unsubConnection = syncService.subscribeToConnection((connected) => {
      setIsFirebaseConnected(connected);
    });
    return () => unsubConnection();
  }, []);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundFx.setEnabled(next);
    if (next) soundFx.playClick();
  };

  // Global Keyboard Shortcuts: Command Palette (Ctrl/Cmd+K), Sidebar Toggle (Ctrl/Cmd+B), Esc
  useEffect(() => {
    const handleGlobalShortcuts = (e: KeyboardEvent) => {
      if (!isAdminAuthenticated) return;
      const isModifier = e.ctrlKey || e.metaKey;

      if (isModifier && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        e.stopPropagation();
        vibrateTap();
        soundFx.playClick();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      if (isModifier && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        e.stopPropagation();
        handleToggleSidebar();
        return;
      }

      if (e.key === 'Escape') {
        let closed = false;
        if (isCommandPaletteOpen) {
          setIsCommandPaletteOpen(false);
          closed = true;
        }
        if (isMobileSidebarOpen) {
          setIsMobileSidebarOpen(false);
          closed = true;
        }
        if (settingsModal.isOpen) {
          setSettingsModal((prev) => ({ ...prev, isOpen: false }));
          closed = true;
        }
        if (isInstallModalOpen) {
          setIsInstallModalOpen(false);
          closed = true;
        }
        if (legalTrustModal.isOpen) {
          setLegalTrustModal((prev) => ({ ...prev, isOpen: false }));
          closed = true;
        }
        if (closed) {
          vibrateTap();
          soundFx.playClick();
        }
      }
    };

    window.addEventListener('keydown', handleGlobalShortcuts, true);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts, true);
  }, [
    isAdminAuthenticated,
    isCommandPaletteOpen,
    isMobileSidebarOpen,
    isInstallModalOpen,
    settingsModal.isOpen,
    legalTrustModal.isOpen,
    handleToggleSidebar
  ]);

  if (!isAdminAuthenticated) {
    return (
      <div className="min-h-[100dvh] h-[100dvh] overflow-hidden bg-[#0D0420] text-[#F5EFF9] font-sans flex flex-col antialiased selection:bg-theme-accent selection:text-[#190839] relative z-0">
        <div className="fixed inset-0 z-[-3] bg-[radial-gradient(ellipse_at_top,_rgba(58,24,112,0.45)_0%,_#14062E_45%,_#0D0420_100%)]" />
        <div className="fixed inset-0 z-[-1] opacity-20 pointer-events-none bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px]" />

        <PasswordGate
          isAuthenticated={isAdminAuthenticated}
          onAuthenticated={handleAdminAuthenticated}
          viewName="Ngân Hàng Câu Hỏi & Khảo Thí BTI 2026"
        >
          {null}
        </PasswordGate>

        <CookieConsentBanner onOpenPolicy={handleOpenPolicy} />
        <LegalTrustModal
          isOpen={legalTrustModal.isOpen}
          onClose={() => setLegalTrustModal((prev) => ({ ...prev, isOpen: false }))}
          initialTab={legalTrustModal.tab}
        />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] h-[100dvh] overflow-hidden bg-[#0D0420] text-[#F5EFF9] font-sans flex flex-col antialiased selection:bg-theme-accent selection:text-[#190839] relative z-0">
      {/* Clean Fluent Mica Background */}
      {isWorkspaceHighContrast ? (
        <div className="fixed inset-0 z-[-3] bg-black" />
      ) : (
        <>
          <div className="fixed inset-0 z-[-3] bg-[radial-gradient(ellipse_at_top,_rgba(58,24,112,0.42)_0%,_#14062E_48%,_#0D0420_100%)]" />
          <div className="fixed inset-0 z-[-1] opacity-20 pointer-events-none bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:24px_24px]" />
        </>
      )}

      {/* 3-Zone Top Navigation Bar (Hidden in Focus Mode) */}
      {!isFocusMode && (
        <Navbar
          activeTab={activeTab}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenNewQuestion={() => handleDispatchDashboardAction('NEW_QUESTION')}
          onToggleSidebar={handleToggleSidebar}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          isFocusMode={isFocusMode}
          onToggleFocusMode={handleToggleFocusMode}
          onOpenFirebaseConfig={() => openSettingsTab('CONNECTIONS')}
          onOpenApiKeyConfig={() => openSettingsTab('CONNECTIONS')}
          isFirebaseConnected={isFirebaseConnected}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onAdminLogout={handleAdminLogout}
          onOpenInstallModal={() => setIsInstallModalOpen(true)}
          onOpenUserRoles={() => handleSelectGovernanceTab('USERS_RBAC')}
          onOpenSettings={(tab) => openSettingsTab(tab || 'APPEARANCE')}
          onOpenFontModal={() => openSettingsTab('APPEARANCE')}
          onOpenPolicy={handleOpenPolicy}
        />
      )}

      {/* Unified Workspace Shell: Collapsible Left Rail + Scrollable Content Canvas */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {!isFocusMode && (
          <WorkspaceSidebar
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={handleToggleSidebar}
            isMobileOpen={isMobileSidebarOpen}
            onCloseMobile={() => setIsMobileSidebarOpen(false)}
            onDispatchDashboardAction={handleDispatchDashboardAction}
          />
        )}

        <main className="flex-1 min-w-0 flex flex-col relative overflow-x-hidden overflow-y-auto custom-scrollbar">
          <div
            className={`flex-1 w-full mx-auto transition-all duration-200 ${
              isFocusMode ? 'max-w-[1800px] p-3 sm:p-4' : 'max-w-[1600px] p-4 sm:p-6'
            }`}
          >
            <QuestionBankDashboard
              activeTab={activeTab}
              onTabChange={handleSelectTab}
              pendingAction={pendingDashboardAction}
              onOpenGeminiStudio={handleOpenGeminiStudio}
              onOpenAuthoringSuite={() => handleSelectAiStudioTab('AUTOPILOT')}
              onOpenSettings={openSettingsTab}
              isFocusMode={isFocusMode}
              onToggleFocusMode={handleToggleFocusMode}
              onAdminLogout={handleAdminLogout}
              onUserChanged={() => setIsFirebaseConnected(syncService.getIsFirebaseConnected())}
              overviewSubTab={overviewSubTab}
              overviewTriggerNonce={overviewTriggerNonce}
              onOverviewSubTabChange={handleOverviewSubTabSync}
              onOpenOverviewSubTab={handleSelectOverviewSubTab}
              questionsView={questionsView}
              onQuestionsViewChange={handleQuestionsViewSync}
              onOpenQuestionsView={handleSelectQuestionsView}
              questionsQualitySubTab={questionsQualitySubTab}
              questionsQualityNonce={questionsQualityNonce}
              onQuestionsQualityChange={handleQuestionsQualitySync}
              onOpenQuestionsQuality={handleSelectQuestionsQuality}
              aiStudioSubTab={aiStudioSubTab}
              aiStudioTriggerNonce={aiStudioTriggerNonce}
              onAiStudioSubTabChange={handleAiStudioTabSync}
              onOpenAiStudioSubTab={handleSelectAiStudioTab}
              geminiToolTab={geminiToolTab}
              geminiToolTriggerNonce={geminiToolTriggerNonce}
              onGeminiToolTabChange={setGeminiToolTab}
              packagingSubTab={packagingSubTab}
              packagingTriggerNonce={packagingTriggerNonce}
              onPackagingSubTabChange={handlePackagingTabSync}
              onOpenPackagingSubTab={handleSelectPackagingTab}
              governanceSubTab={governanceSubTab}
              governanceTriggerNonce={governanceTriggerNonce}
              onGovernanceSubTabChange={handleGovernanceTabSync}
              onOpenGovernanceSubTab={handleSelectGovernanceTab}
            />
          </div>

          {!isFocusMode && (
            <AppFooter
              onOpenLegalDocs={() => handleSelectGovernanceTab('LEGAL_DOCS')}
              onOpenPolicy={handleOpenPolicy}
              onOpenFirebaseConfig={() => openSettingsTab('CONNECTIONS')}
            />
          )}
        </main>
      </div>

      {/* Ctrl+K Quick Command Palette */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onSelectOverviewSubTab={handleSelectOverviewSubTab}
        onSelectAnalyticsTab={handleSelectAnalyticsTab}
        onSelectQuestionsQuality={handleSelectQuestionsQuality}
        onSelectAiStudioTab={handleSelectAiStudioTab}
        onSelectPackagingTab={handleSelectPackagingTab}
        onSelectGovernanceTab={handleSelectGovernanceTab}
        onDispatchDashboardAction={handleDispatchDashboardAction}
        onOpenGeminiStudio={() => handleOpenGeminiStudio('CHAT')}
        onToggleFocusMode={handleToggleFocusMode}
        onToggleSidebar={handleToggleSidebar}
        onOpenSettings={() => openSettingsTab('APPEARANCE')}
        onOpenFontModal={() => openSettingsTab('APPEARANCE')}
      />

      {/* PWA Home Screen Install Modal */}
      <InstallAppModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
      />

      {/* Unified 4-Tab Workspace Settings Modal */}
      <WorkspaceSettingsModal
        isOpen={settingsModal.isOpen}
        onClose={() => setSettingsModal((prev) => ({ ...prev, isOpen: false }))}
        initialTab={settingsModal.tab}
        onConnectionChanged={() => setIsFirebaseConnected(syncService.getIsFirebaseConnected())}
      />

      <OfflineBanner
        isFirebaseConnected={isFirebaseConnected}
        isDismissed={isOfflineBannerDismissed}
        onDismiss={() => {
          setIsOfflineBannerDismissed(true);
          setTimeout(() => {
            setIsOfflineBannerDismissed(false);
          }, 60000);
        }}
      />

      <FluentTooltip />
      <GlobalAppToastContainer />
      <CookieConsentBanner onOpenPolicy={handleOpenPolicy} />
      <LegalTrustModal
        isOpen={legalTrustModal.isOpen}
        onClose={() => setLegalTrustModal((prev) => ({ ...prev, isOpen: false }))}
        initialTab={legalTrustModal.tab}
      />
    </div>
  );
}
