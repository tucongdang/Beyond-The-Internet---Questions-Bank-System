import React, { useState, useEffect, useCallback } from 'react';
import { syncService } from './services/syncService';
import { soundFx } from './services/audioEffects';
import { vibrateTap } from './utils/hapticUtils';
import { Navbar } from './components/Navbar';
import { WorkspaceSidebar } from './components/WorkspaceSidebar';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { FirebaseConfigModal } from './components/FirebaseConfigModal';
import { ApiKeyConfigModal } from './components/ApiKeyConfigModal';
import { OfflineBanner } from './components/OfflineBanner';
import { InstallAppModal } from './components/InstallAppModal';
import { FluentTooltip } from './components/FluentTooltip';
import { getWorkspaceHighContrast } from './utils/themeManager';
import { applyBatterySaverClasses, getBatterySaverMode, useBatterySaver } from './utils/batterySaverUtils';
import { QuestionBankDashboard } from './components/questionBank/QuestionBankDashboard';
import { UserRoleManagerModal } from './components/questionBank/UserRoleManagerModal';
import { WorkspaceSettingsModal } from './components/WorkspaceSettingsModal';
import { FontSettingsModal } from './components/FontSettingsModal';
import { GeminiAiStudioModal, GeminiStudioTabKey } from './components/gemini/GeminiAiStudioModal';
import { AllInOneAuthoringSuiteModal } from './components/questionBank/AllInOneAuthoringSuiteModal';
import { AppFooter } from './components/AppFooter';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { LegalTrustModal } from './components/LegalTrustModal';
import { PolicyTab } from './components/PolicyPage';
import { PasswordGate } from './components/PasswordGate';
import { AdminUser, AppUser, DashboardActionType, MainTab, TECHNICAL_ROLES } from './types';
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

  // Unified Workspace Navigation & Shell State
  const [activeTab, setActiveTab] = useState<MainTab>('OVERVIEW');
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
      setPendingDashboardAction({
        type,
        searchText,
        nonce: Date.now() + Math.random()
      });
    },
    []
  );

  // Global Modals & System Settings
  const [isUserRolesOpen, setIsUserRolesOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFontModalOpen, setIsFontModalOpen] = useState(false);
  const [isFirebaseConfigOpen, setIsFirebaseConfigOpen] = useState<boolean>(false);
  const [isApiKeyConfigOpen, setIsApiKeyConfigOpen] = useState<boolean>(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isGeminiStudioOpen, setIsGeminiStudioOpen] = useState<boolean>(false);
  const [isAuthoringSuiteOpen, setIsAuthoringSuiteOpen] = useState<boolean>(false);
  const [legalTrustModal, setLegalTrustModal] = useState<{ isOpen: boolean; tab: PolicyTab }>({
    isOpen: false,
    tab: 'TERMS'
  });

  const handleOpenPolicy = useCallback((tab: PolicyTab = 'TERMS') => {
    setLegalTrustModal({ isOpen: true, tab });
  }, []);
  const [geminiStudioTab, setGeminiStudioTab] = useState<GeminiStudioTabKey>('CHAT');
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

  const handleOpenGeminiStudio = (tab: GeminiStudioTabKey = 'CHAT') => {
    if (isGeminiStudioOpen && geminiStudioTab === tab) {
      setIsGeminiStudioOpen(false);
      return;
    }
    setGeminiStudioTab(tab);
    setIsGeminiStudioOpen(true);
  };

  useEffect(() => {
    const handleHcChange = () => setIsWorkspaceHighContrast(getWorkspaceHighContrast());
    window.addEventListener('wshc_change', handleHcChange);
    return () => window.removeEventListener('wshc_change', handleHcChange);
  }, []);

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
        if (isGeminiStudioOpen) {
          setIsGeminiStudioOpen(false);
          closed = true;
        }
        if (isAuthoringSuiteOpen) {
          setIsAuthoringSuiteOpen(false);
          closed = true;
        }
        if (isApiKeyConfigOpen) {
          setIsApiKeyConfigOpen(false);
          closed = true;
        }
        if (isUserRolesOpen) {
          setIsUserRolesOpen(false);
          closed = true;
        }
        if (isFirebaseConfigOpen) {
          setIsFirebaseConfigOpen(false);
          closed = true;
        }
        if (isSettingsOpen) {
          setIsSettingsOpen(false);
          closed = true;
        }
        if (isFontModalOpen) {
          setIsFontModalOpen(false);
          closed = true;
        }
        if (isInstallModalOpen) {
          setIsInstallModalOpen(false);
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
    isGeminiStudioOpen,
    isAuthoringSuiteOpen,
    isApiKeyConfigOpen,
    isUserRolesOpen,
    isFirebaseConfigOpen,
    isInstallModalOpen,
    isSettingsOpen,
    isFontModalOpen,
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
          onOpenFirebaseConfig={() => setIsFirebaseConfigOpen(true)}
          onOpenApiKeyConfig={() => setIsApiKeyConfigOpen(true)}
          isFirebaseConnected={isFirebaseConnected}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onAdminLogout={handleAdminLogout}
          onOpenInstallModal={() => setIsInstallModalOpen(true)}
          onOpenUserRoles={() => setIsUserRolesOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenFontModal={() => setIsFontModalOpen(true)}
          onOpenPolicy={handleOpenPolicy}
        />
      )}

      {/* Unified Workspace Shell: Collapsible Left Rail + Scrollable Content Canvas */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {!isFocusMode && (
          <WorkspaceSidebar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={handleToggleSidebar}
            isMobileOpen={isMobileSidebarOpen}
            onCloseMobile={() => setIsMobileSidebarOpen(false)}
            onOpenGeminiStudio={() => handleOpenGeminiStudio('CHAT')}
            onOpenAuthoringSuite={() => setIsAuthoringSuiteOpen(true)}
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
              onTabChange={setActiveTab}
              pendingAction={pendingDashboardAction}
              onOpenGeminiStudio={handleOpenGeminiStudio}
              onOpenAuthoringSuite={() => setIsAuthoringSuiteOpen(true)}
              isFocusMode={isFocusMode}
              onToggleFocusMode={handleToggleFocusMode}
            />
          </div>

          {!isFocusMode && (
            <AppFooter
              onOpenLegalDocs={() => setActiveTab('LEGAL_DOCS')}
              onOpenPolicy={handleOpenPolicy}
              onOpenFirebaseConfig={() => setIsFirebaseConfigOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Ctrl+K Quick Command Palette */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onDispatchDashboardAction={handleDispatchDashboardAction}
        onOpenGeminiStudio={() => handleOpenGeminiStudio('CHAT')}
        onOpenAuthoringSuite={() => setIsAuthoringSuiteOpen(true)}
        onToggleFocusMode={handleToggleFocusMode}
        onToggleSidebar={handleToggleSidebar}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenFontModal={() => setIsFontModalOpen(true)}
      />

      {/* Gemini AI Studio Modal */}
      <GeminiAiStudioModal
        isOpen={isGeminiStudioOpen}
        onClose={() => setIsGeminiStudioOpen(false)}
        defaultTab={geminiStudioTab}
      />

      {/* AutoPilot 1-Click Master Authoring Suite Modal */}
      <AllInOneAuthoringSuiteModal
        isOpen={isAuthoringSuiteOpen}
        onClose={() => setIsAuthoringSuiteOpen(false)}
        onSuccessAdded={() => {
          setIsFirebaseConnected(syncService.getIsFirebaseConnected());
        }}
      />

      {/* API Key Config Modal */}
      <ApiKeyConfigModal
        isOpen={isApiKeyConfigOpen}
        onClose={() => {
          setIsApiKeyConfigOpen(false);
          setIsFirebaseConnected(syncService.getIsFirebaseConnected());
        }}
      />

      {/* Firebase Database Config Modal */}
      <FirebaseConfigModal
        isOpen={isFirebaseConfigOpen}
        onClose={() => {
          setIsFirebaseConfigOpen(false);
          setIsFirebaseConnected(syncService.getIsFirebaseConnected());
        }}
        isConnected={isFirebaseConnected}
      />

      {/* PWA Home Screen Install Modal */}
      <InstallAppModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
      />

      <WorkspaceSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onOpenFontModal={() => setIsFontModalOpen(true)}
      />

      <FontSettingsModal
        isOpen={isFontModalOpen}
        onClose={() => setIsFontModalOpen(false)}
      />

      {isUserRolesOpen && (
        <UserRoleManagerModal
          onClose={() => setIsUserRolesOpen(false)}
          onLogout={() => {
            setIsUserRolesOpen(false);
            handleAdminLogout();
          }}
          onUserChanged={() => {
            setIsFirebaseConnected(syncService.getIsFirebaseConnected());
          }}
        />
      )}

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
