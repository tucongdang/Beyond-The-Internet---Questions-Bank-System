import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Award,
  Camera,
  Database,
  HardDrive,
  Keyboard,
  Layers,
  LayoutDashboard,
  Minimize2,
  MoreHorizontal,
  PackageCheck,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2
} from 'lucide-react';
import { questionDraftService, QuestionDraft } from '../../services/questionDraftService';
import {
  QuestionItem,
  ApprovalStatus,
  CognitiveLevel,
  MainTab,
  AnalyticsSubTab,
  AiStudioSubTab,
  GovernanceSubTab,
  OverviewSubTab,
  PackagingSubTab,
  QuestionsQualitySubTab,
  QuestionsWorkspaceView,
  SettingsModalTab,
  DashboardActionType
} from '../../types';
import { MAIN_TAB_LABELS } from '../WorkspaceSidebar';
import {
  getRoundGroupByFormat,
  BtiRoundGroupKey
} from '../../data/digitalCompetencyData';
import { questionBankManager } from '../../services/questionBankManager';
import { AIQuestionStudio, GeminiStudioTabKey } from './AIQuestionStudio';
import { QuestionEditorTab } from './UnifiedQuestionAuthoringView';
import { AnalyticsMatrixHubPage } from './AnalyticsMatrixHubPage';
import { ExamPackagingHubPage } from './ExamPackagingHubPage';
import { GovernanceResourcesHubPage } from './GovernanceResourcesHubPage';
import { QuestionsQualityPanel } from './QuestionsQualityPanel';
import { DifficultyAdvisorPanel } from './management/DifficultyAdvisorPanel';
import { QuestionImportHubModal, ImportHubTab } from './QuestionImportHubModal';
import { QuestionPublishExportHubModal, PublishExportTab } from './QuestionPublishExportHubModal';
import { InteractiveScenarioSimulatorModal } from './InteractiveScenarioSimulatorModal';
import { BtiDigitalCertificateModal } from './BtiDigitalCertificateModal';
import { BulkActionToolbar } from './BulkActionToolbar';
import { BulkCategoryChangeModal } from './BulkCategoryChangeModal';
import { BulkDeleteConfirmModal } from './BulkDeleteConfirmModal';
import { QuestionDetailHubModal, QuestionDetailHubTab } from './QuestionDetailHubModal';
import { QuestionCompareModal } from './QuestionCompareModal';
import { InteractiveQuizPreviewModal } from './InteractiveQuizPreviewModal';
import { questionReviewService, getStatusInfo } from '../../services/questionReviewService';
import { BtiCompetencyMatrixQuickPopup } from './BtiCompetencyMatrixQuickPopup';
import { MatrixStatusFilterType } from './BtiCompetencyMatrixFilterBar';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { QuestionBankEmptyState } from './QuestionBankEmptyState';
import { QuestionBankFilterBar } from './QuestionBankFilterBar';
import { ModeratorReviewView } from './ModeratorReviewView';
import { QuestionBankOverviewTab } from './QuestionBankOverviewTab';
import { BtiQuestionCoverageHeatmapView } from './BtiQuestionCoverageHeatmapView';
import { QuestionBankToastContainer, useQuestionBankToasts } from './QuestionBankToast';
import { batchClassifyAndTagWithMatrix } from '../../services/smartCategorizationService';
import { fullTextSearchQuestions } from '../../services/fullTextSearchService';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap, vibrateSuccess, vibrateWarning } from '../../utils/hapticUtils';
import { QuestionBankControlToolbar } from './repository/QuestionBankControlToolbar';
import { QuestionCompactTableView } from './repository/QuestionCompactTableView';
import { QuestionDetailedCardGridView } from './repository/QuestionDetailedCardGridView';

interface QuestionBankDashboardProps {
  activeTab?: MainTab;
  onTabChange?: (tab: MainTab) => void;
  pendingAction?: { type: DashboardActionType; searchText?: string; nonce: number } | null;
  onOpenGeminiStudio?: (tab?: GeminiStudioTabKey) => void;
  onOpenAuthoringSuite?: () => void;
  onOpenSettings?: (tab?: SettingsModalTab) => void;
  isFocusMode?: boolean;
  onToggleFocusMode?: () => void;
  onAdminLogout?: () => void;
  onUserChanged?: () => void;
  overviewSubTab?: OverviewSubTab;
  overviewTriggerNonce?: number;
  onOverviewSubTabChange?: (tab: OverviewSubTab) => void;
  onOpenOverviewSubTab?: (tab: OverviewSubTab) => void;
  questionsView?: QuestionsWorkspaceView;
  onQuestionsViewChange?: (view: QuestionsWorkspaceView) => void;
  onOpenQuestionsView?: (view: QuestionsWorkspaceView) => void;
  questionsQualitySubTab?: QuestionsQualitySubTab;
  questionsQualityNonce?: number;
  onQuestionsQualityChange?: (sub: QuestionsQualitySubTab) => void;
  onOpenQuestionsQuality?: (sub: QuestionsQualitySubTab) => void;
  aiStudioSubTab?: AiStudioSubTab;
  aiStudioTriggerNonce?: number;
  onAiStudioSubTabChange?: (tab: AiStudioSubTab) => void;
  onOpenAiStudioSubTab?: (tab: AiStudioSubTab) => void;
  geminiToolTab?: GeminiStudioTabKey;
  geminiToolTriggerNonce?: number;
  onGeminiToolTabChange?: (tab: GeminiStudioTabKey) => void;
  packagingSubTab?: PackagingSubTab;
  packagingTriggerNonce?: number;
  onPackagingSubTabChange?: (tab: PackagingSubTab) => void;
  onOpenPackagingSubTab?: (tab: PackagingSubTab) => void;
  governanceSubTab?: GovernanceSubTab;
  governanceTriggerNonce?: number;
  onGovernanceSubTabChange?: (tab: GovernanceSubTab) => void;
  onOpenGovernanceSubTab?: (tab: GovernanceSubTab) => void;
}

export const QuestionBankDashboard: React.FC<QuestionBankDashboardProps> = ({ 
  activeTab: propActiveTab,
  onTabChange,
  pendingAction,
  onOpenGeminiStudio,
  onOpenAuthoringSuite,
  onOpenSettings,
  isFocusMode: propIsFocusMode,
  onToggleFocusMode,
  onAdminLogout,
  onUserChanged,
  overviewSubTab: propOverviewSubTab,
  overviewTriggerNonce: propOverviewTriggerNonce,
  onOverviewSubTabChange,
  onOpenOverviewSubTab,
  questionsView: propQuestionsView,
  onQuestionsViewChange,
  onOpenQuestionsView,
  questionsQualitySubTab: propQuestionsQualitySubTab,
  questionsQualityNonce: propQuestionsQualityNonce,
  onQuestionsQualityChange,
  onOpenQuestionsQuality,
  aiStudioSubTab: propAiStudioSubTab,
  aiStudioTriggerNonce: propAiStudioTriggerNonce,
  onAiStudioSubTabChange,
  onOpenAiStudioSubTab,
  geminiToolTab: propGeminiToolTab,
  geminiToolTriggerNonce: propGeminiToolTriggerNonce,
  onGeminiToolTabChange,
  packagingSubTab: propPackagingSubTab,
  packagingTriggerNonce: propPackagingTriggerNonce,
  onPackagingSubTabChange,
  onOpenPackagingSubTab,
  governanceSubTab: propGovernanceSubTab,
  governanceTriggerNonce: propGovernanceTriggerNonce,
  onGovernanceSubTabChange,
  onOpenGovernanceSubTab
}) => {
  const [internalIsFocusMode, setInternalIsFocusMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('bti_qb_focus_mode') === 'true';
    }
    return false;
  });
  const isFocusMode = propIsFocusMode ?? internalIsFocusMode;

  const [internalActiveTab, setInternalActiveTab] = useState<MainTab>('OVERVIEW');
  const activeTab = propActiveTab ?? internalActiveTab;
  const setActiveTab = React.useCallback((tab: MainTab) => {
    setInternalActiveTab(tab);
    onTabChange?.(tab);
  }, [onTabChange]);

  // Cache visited tabs so switching between workspaces preserves unsaved form & AI session state
  const [visitedTabs, setVisitedTabs] = useState<Set<MainTab>>(() => new Set([activeTab]));

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (prev.has(activeTab)) return prev;
      const next = new Set(prev);
      next.add(activeTab);
      return next;
    });
  }, [activeTab]);

  const [questions, setQuestions] = useState<QuestionItem[]>(() => questionBankManager.getQuestions());
  const [stats, setStats] = useState(() => questionBankManager.getMatrixStats());
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => questionBankManager.getCurrentUser());

  // Filters
  const [filterRoundGroup, setFilterRoundGroup] = useState<BtiRoundGroupKey | 'ALL'>('ALL');
  const [filterStage, setFilterStage] = useState<string>('ALL');
  const [filterFormat, setFilterFormat] = useState<string>('ALL');
  const [filterDomain, setFilterDomain] = useState<string>('ALL');
  const [filterSubCompetency, setFilterSubCompetency] = useState<string>('ALL');
  const [filterMatrixStatus, setFilterMatrixStatus] = useState<MatrixStatusFilterType>('ALL');
  const [filterLevel, setFilterLevel] = useState<string>('ALL');
  const [filterTopic, setFilterTopic] = useState<string>('ALL');
  const [filterTag, setFilterTag] = useState<string>('ALL');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [tagMatchMode, setTagMatchMode] = useState<'OR' | 'AND'>('OR');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<string>('NEWEST');
  
  // Ensure QUESTIONS view is active when Focus Mode is turned ON if user is on overview or governance tabs
  useEffect(() => {
    if (isFocusMode && (activeTab === 'OVERVIEW' || activeTab === 'GOVERNANCE')) {
      setActiveTab('QUESTIONS');
    }
  }, [isFocusMode, activeTab, setActiveTab]);
  // Drag and Drop state with lock/unlock control
  const [isDragDropEnabled, setIsDragDropEnabled] = useState<boolean>(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    if (!isDragDropEnabled) {
      e.preventDefault();
      return;
    }
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent, id: string) => {
    if (!isDragDropEnabled) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverId !== id) {
      setDragOverId(id);
    }
  };

  const handleDragLeave = (e: React.DragEvent, id: string) => {
    if (!isDragDropEnabled) return;
    if (dragOverId === id) {
      setDragOverId(null);
    }
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    if (!isDragDropEnabled) return;
    e.preventDefault();
    setDragOverId(null);
    if (!draggedId || draggedId === targetId) return;

    questionBankManager.reorderQuestion(draggedId, targetId);
    setQuestions(questionBankManager.getQuestions());
    setSortBy('MANUAL');
    setDraggedId(null);
    vibrateTap();
    soundFx.playClick();
    addToast('Đã sắp xếp thứ tự', 'Đã lưu vị trí mới cho câu hỏi vừa kéo thả.', 'info');
  };

  const [searchQuery, setSearchQuery] = useState<string>('');

  // Unified Manual-First Authoring Context & Hub Modals
  const [authoringQuestion, setAuthoringQuestion] = useState<QuestionItem | null>(null);
  const [authoringInitialRound, setAuthoringInitialRound] = useState<BtiRoundGroupKey | undefined>(undefined);
  const [authoringInitialDomain, setAuthoringInitialDomain] = useState<string | undefined>(undefined);
  const [authoringInitialLevel, setAuthoringInitialLevel] = useState<CognitiveLevel | undefined>(undefined);
  const [authoringDefaultTab, setAuthoringDefaultTab] = useState<QuestionEditorTab>('MATRIX');
  const [authoringSessionNonce, setAuthoringSessionNonce] = useState<number>(0);
  const [authoringReturnTab, setAuthoringReturnTab] = useState<{
    mainTab: MainTab;
    questionsView?: QuestionsWorkspaceView;
    overviewSubTab?: OverviewSubTab;
    label: string;
  } | null>(null);
  const [importHubTab, setImportHubTab] = useState<ImportHubTab | null>(null);
  const [publishHubTab, setPublishHubTab] = useState<PublishExportTab | null>(null);
  const [showSimulatorModal, setShowSimulatorModal] = useState<boolean>(false);
  const [showCertificateModal, setShowCertificateModal] = useState<boolean>(false);

  // IndexedDB Auto-Saved Draft detection for easy resume after page refresh or navigation
  const [unsavedIndexedDbDraft, setUnsavedIndexedDbDraft] = useState<QuestionDraft | null>(null);

  useEffect(() => {
    let isMounted = true;
    const checkUnsavedDraft = async () => {
      try {
        const draft = await questionDraftService.getDraftFromIndexedDB('new');
        if (!isMounted) return;
        if (draft && questionDraftService.isMeaningful(draft)) {
          setUnsavedIndexedDbDraft(draft);
        } else {
          setUnsavedIndexedDbDraft(null);
        }
      } catch (err) {
        console.warn('[QuestionBankDashboard] Error checking IndexedDB draft:', err);
      }
    };

    checkUnsavedDraft();

    const handleDraftUpdated = () => checkUnsavedDraft();
    window.addEventListener('bti:draft-saved', handleDraftUpdated);
    window.addEventListener('bti:draft-cleared', handleDraftUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener('bti:draft-saved', handleDraftUpdated);
      window.removeEventListener('bti:draft-cleared', handleDraftUpdated);
    };
  }, []);

  const openImportHub = React.useCallback((tab: ImportHubTab = 'EXCEL_TEXT') => {
    vibrateTap();
    soundFx.playClick();
    setImportHubTab(tab);
  }, []);

  const openPublishHub = React.useCallback((tab: PublishExportTab = 'PRINT_A4') => {
    vibrateTap();
    soundFx.playClick();
    setPublishHubTab(tab);
  }, []);

  const [showBulkCategoryModal, setShowBulkCategoryModal] = useState<boolean>(false);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState<boolean>(false);
  const [showBtiMatrixQuickPopup, setShowBtiMatrixQuickPopup] = useState<boolean>(false);
  const [historyQuestion, setHistoryQuestion] = useState<QuestionItem | null>(null);
  const [previewQuestion, setPreviewQuestion] = useState<QuestionItem | null>(null);
  const [quickReviewQuestion, setQuickReviewQuestion] = useState<QuestionItem | null>(null);
  const [showQualityReviewModal, setShowQualityReviewModal] = useState<boolean>(false);
  const [selectedQualityReviewQuestion, setSelectedQualityReviewQuestion] = useState<QuestionItem | null>(null);

  const openQuestionHub = React.useCallback((question: QuestionItem, tab: QuestionDetailHubTab) => {
    vibrateTap();
    soundFx.playClick();
    setPreviewQuestion(tab === 'PREVIEW' ? question : null);
    setQuickReviewQuestion(tab === 'REVIEW' ? question : null);
    setHistoryQuestion(tab === 'HISTORY' ? question : null);
    if (tab === 'AI_AUDIT') {
      setSelectedQualityReviewQuestion(question);
      setShowQualityReviewModal(true);
    } else {
      setShowQualityReviewModal(false);
      setSelectedQualityReviewQuestion(null);
    }
  }, []);
  const [showInteractiveQuizModal, setShowInteractiveQuizModal] = useState<boolean>(false);
  const [interactiveQuizQuestions, setInteractiveQuizQuestions] = useState<QuestionItem[]>([]);
  const [smartTaggingTargetQuestion, setSmartTaggingTargetQuestion] = useState<QuestionItem | null>(null);
  const [smartTaggingSelectedQuestions, setSmartTaggingSelectedQuestions] = useState<QuestionItem[]>([]);
  const [autopilotPrefillPrompt, setAutopilotPrefillPrompt] = useState<string | null>(null);

  const [internalOverviewSubTab, setInternalOverviewSubTab] = useState<OverviewSubTab>('SUMMARY');
  const [internalOverviewTriggerNonce, setInternalOverviewTriggerNonce] = useState<number>(0);
  const [internalQuestionsView, setInternalQuestionsView] = useState<QuestionsWorkspaceView>('REPOSITORY');
  const [internalQuestionsQualitySubTab, setInternalQuestionsQualitySubTab] =
    useState<QuestionsQualitySubTab>('DUPLICATES');
  const [internalQuestionsQualityNonce, setInternalQuestionsQualityNonce] = useState<number>(0);
  const [internalAiStudioTab, setInternalAiStudioTab] = useState<AiStudioSubTab>('GENERATOR');
  const [internalAiStudioTriggerNonce, setInternalAiStudioTriggerNonce] = useState<number>(0);
  const [internalGeminiToolTab, setInternalGeminiToolTab] = useState<GeminiStudioTabKey>('CHAT');
  const [internalGeminiToolTriggerNonce, setInternalGeminiToolTriggerNonce] = useState<number>(0);
  const [internalPackagingTab, setInternalPackagingTab] = useState<PackagingSubTab>('EXAM_GENERATOR');
  const [internalPackagingTriggerNonce, setInternalPackagingTriggerNonce] = useState<number>(0);
  const [internalGovernanceTab, setInternalGovernanceTab] = useState<GovernanceSubTab>('CATEGORIES');
  const [internalGovernanceTriggerNonce, setInternalGovernanceTriggerNonce] = useState<number>(0);

  const overviewSubTab = propOverviewSubTab ?? internalOverviewSubTab;
  const overviewTriggerNonce = propOverviewTriggerNonce ?? internalOverviewTriggerNonce;
  const questionsView = propQuestionsView ?? internalQuestionsView;
  const questionsQualitySubTab = propQuestionsQualitySubTab ?? internalQuestionsQualitySubTab;
  const questionsQualityNonce = propQuestionsQualityNonce ?? internalQuestionsQualityNonce;
  const aiStudioMode = propAiStudioSubTab ?? internalAiStudioTab;
  const aiStudioTriggerNonce = propAiStudioTriggerNonce ?? internalAiStudioTriggerNonce;
  const geminiToolTab = propGeminiToolTab ?? internalGeminiToolTab;
  const geminiToolTriggerNonce = propGeminiToolTriggerNonce ?? internalGeminiToolTriggerNonce;
  const packagingTab = propPackagingSubTab ?? internalPackagingTab;
  const packagingTriggerNonce = propPackagingTriggerNonce ?? internalPackagingTriggerNonce;
  const governanceTab = propGovernanceSubTab ?? internalGovernanceTab;
  const governanceTriggerNonce = propGovernanceTriggerNonce ?? internalGovernanceTriggerNonce;

  const openShortcutsSettings = React.useCallback(() => {
    vibrateTap();
    soundFx.playClick();
    if (onOpenSettings) {
      onOpenSettings('SYSTEM');
    } else {
      window.dispatchEvent(new CustomEvent('bti-open-settings', { detail: { tab: 'SYSTEM' } }));
    }
  }, [onOpenSettings]);

  const setQuestionsView = React.useCallback((view: QuestionsWorkspaceView) => {
    setInternalQuestionsView(view);
    onQuestionsViewChange?.(view);
  }, [onQuestionsViewChange]);

  const openQuestionsView = React.useCallback((view: QuestionsWorkspaceView) => {
    vibrateTap();
    soundFx.playClick();
    if (onOpenQuestionsView) {
      onOpenQuestionsView(view);
    } else {
      setQuestionsView(view);
      setActiveTab('QUESTIONS');
    }
  }, [onOpenQuestionsView, setQuestionsView, setActiveTab]);

  const openQuestionsQuality = React.useCallback((sub: QuestionsQualitySubTab) => {
    vibrateTap();
    soundFx.playClick();
    if (onOpenQuestionsQuality) {
      onOpenQuestionsQuality(sub);
    } else {
      setInternalQuestionsQualitySubTab(sub);
      onQuestionsQualityChange?.(sub);
      setInternalQuestionsQualityNonce((prev) => prev + 1);
      setQuestionsView('QUALITY');
      setActiveTab('QUESTIONS');
    }
  }, [onOpenQuestionsQuality, onQuestionsQualityChange, setQuestionsView, setActiveTab]);

  const openOverviewSubTab = React.useCallback((tab: OverviewSubTab) => {
    vibrateTap();
    soundFx.playClick();
    if (onOpenOverviewSubTab) {
      onOpenOverviewSubTab(tab);
    } else {
      setInternalOverviewSubTab(tab);
      onOverviewSubTabChange?.(tab);
      setInternalOverviewTriggerNonce((prev) => prev + 1);
      setActiveTab('OVERVIEW');
    }
  }, [onOpenOverviewSubTab, onOverviewSubTabChange, setActiveTab]);

  const openAnalyticsSubTab = React.useCallback((tab: AnalyticsSubTab) => {
    openOverviewSubTab(tab);
  }, [openOverviewSubTab]);

  const openAiStudioSubTab = React.useCallback((tab: AiStudioSubTab) => {
    vibrateTap();
    soundFx.playClick();
    if (onOpenAiStudioSubTab) {
      onOpenAiStudioSubTab(tab);
    } else {
      setInternalAiStudioTab(tab);
      setInternalAiStudioTriggerNonce((prev) => prev + 1);
      setActiveTab('AI_STUDIO');
    }
  }, [onOpenAiStudioSubTab, setActiveTab]);

  const openPackagingSubTab = React.useCallback((tab: PackagingSubTab) => {
    vibrateTap();
    soundFx.playClick();
    if (onOpenPackagingSubTab) {
      onOpenPackagingSubTab(tab);
    } else {
      setInternalPackagingTab(tab);
      onPackagingSubTabChange?.(tab);
      setInternalPackagingTriggerNonce((prev) => prev + 1);
      setActiveTab('PACKAGING');
    }
  }, [onOpenPackagingSubTab, onPackagingSubTabChange, setActiveTab]);

  const openGovernanceSubTab = React.useCallback((tab: GovernanceSubTab) => {
    vibrateTap();
    soundFx.playClick();
    if (onOpenGovernanceSubTab) {
      onOpenGovernanceSubTab(tab);
    } else {
      setInternalGovernanceTab(tab);
      onGovernanceSubTabChange?.(tab);
      setInternalGovernanceTriggerNonce((prev) => prev + 1);
      setActiveTab('GOVERNANCE');
    }
  }, [onOpenGovernanceSubTab, onGovernanceSubTabChange, setActiveTab]);

  const openManualAuthoring = React.useCallback((options?: {
    question?: QuestionItem | null;
    initialRound?: BtiRoundGroupKey;
    initialDomain?: string;
    initialLevel?: CognitiveLevel;
    defaultTab?: QuestionEditorTab;
    rememberReturn?: boolean;
  }) => {
    vibrateTap();
    soundFx.playClick();

    const shouldRemember = options?.rememberReturn !== false && activeTab !== 'AI_STUDIO';
    if (shouldRemember) {
      const label =
        activeTab === 'QUESTIONS'
          ? questionsView === 'MODERATION'
            ? 'Hàng Chờ Kiểm Duyệt'
            : questionsView === 'QUALITY'
              ? 'Soát Chất Lượng'
              : 'Kho Câu Hỏi'
          : MAIN_TAB_LABELS[activeTab];
      setAuthoringReturnTab({
        mainTab: activeTab,
        questionsView: activeTab === 'QUESTIONS' ? questionsView : undefined,
        overviewSubTab: activeTab === 'OVERVIEW' ? overviewSubTab : undefined,
        label
      });
    } else if (activeTab === 'AI_STUDIO') {
      setAuthoringReturnTab(null);
    }

    setAuthoringQuestion(options?.question ?? null);
    setAuthoringInitialRound(options?.initialRound);
    setAuthoringInitialDomain(options?.initialDomain);
    setAuthoringInitialLevel(options?.initialLevel);
    setAuthoringDefaultTab(options?.defaultTab ?? (options?.question ? 'CONTENT' : 'MATRIX'));
    setAuthoringSessionNonce((prev) => prev + 1);

    if (onOpenAiStudioSubTab) {
      onOpenAiStudioSubTab('GENERATOR');
    } else {
      setInternalAiStudioTab('GENERATOR');
      setInternalAiStudioTriggerNonce((prev) => prev + 1);
      setActiveTab('AI_STUDIO');
    }
  }, [activeTab, questionsView, overviewSubTab, onOpenAiStudioSubTab, setActiveTab]);

  const handleCancelAuthoringReturn = React.useCallback(() => {
    if (authoringReturnTab) {
      const target = authoringReturnTab;
      setAuthoringReturnTab(null);
      setAuthoringQuestion(null);
      if (target.mainTab === 'QUESTIONS' && target.questionsView) {
        openQuestionsView(target.questionsView);
      } else if (target.mainTab === 'OVERVIEW' && target.overviewSubTab) {
        openOverviewSubTab(target.overviewSubTab);
      } else {
        setActiveTab(target.mainTab);
      }
    } else {
      setAuthoringQuestion(null);
      openQuestionsView('REPOSITORY');
    }
  }, [authoringReturnTab, openQuestionsView, openOverviewSubTab, setActiveTab]);

  // Hero Command Bar Overflow Menu State
  const [activeHeaderMenu, setActiveHeaderMenu] = useState<'ai' | null>(null);
  const headerMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (headerMenuRef.current && !headerMenuRef.current.contains(event.target as Node)) {
        setActiveHeaderMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Compute pending moderation count for Tab badge
  const pendingModerationCount = useMemo(() => {
    return questions.filter(q => (q as any).approval_status === 'PENDING_REVIEW' || (q as any).approvalStatus === 'PENDING_REVIEW' || (q as any).status === 'PENDING_REVIEW').length;
  }, [questions]);

  // Subscribe to real-time question reviews from Firestore
  useEffect(() => {
    const unsubscribe = questionReviewService.subscribe(() => {
      setQuestions(questionBankManager.getQuestions());
      setStats(questionBankManager.getMatrixStats());
    });
    return () => unsubscribe();
  }, []);

  // Batch actions & selection mode
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSelectionMode, setIsSelectionMode] = useState<boolean>(false);

  const handleToggleSelectionMode = () => {
    vibrateTap();
    soundFx.playClick();
    setIsSelectionMode(prev => {
      const next = !prev;
      if (!next) {
        setSelectedIds(new Set());
      }
      return next;
    });
  };

  const handleExitSelectionMode = () => {
    vibrateTap();
    soundFx.playClick();
    setSelectedIds(new Set());
    setIsSelectionMode(false);
  };

  // Toast notifications for CRUD actions
  const {
    toasts,
    removeToast,
    addToast,
    notifyAddQuestion,
    notifyEditQuestion,
    notifyDeleteQuestion,
    notifyBulkDelete,
    notifyBulkUpdate,
    notifyBatchApprove,
    notifyBulkImport,
    notifyReindex
  } = useQuestionBankToasts();

  const handleToggleDragDrop = () => {
    vibrateTap();
    soundFx.playClick();
    if (isDragDropEnabled) {
      setIsDragDropEnabled(false);
      setDraggedId(null);
      setDragOverId(null);
      addToast('Đã khóa kéo thả', 'Đã khóa vị trí câu hỏi, tránh bị kéo thả nhầm.', 'info');
    } else {
      setIsDragDropEnabled(true);
      addToast('Mở khóa kéo thả', 'Bạn có thể kéo thả các câu hỏi để sắp xếp thứ tự tùy chỉnh.', 'info');
    }
  };

  // View mode: 'compact' (Bảng rút gọn - high density) vs 'detailed' (Thẻ chi tiết) vs 'heatmap' (Ma trận độ phủ trực quan)
  const [viewMode, setViewMode] = useState<'compact' | 'detailed' | 'heatmap'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('bti_qb_view_mode');
      if (saved === 'compact' || saved === 'detailed' || saved === 'heatmap') return saved;
    }
    return 'compact';
  });

  // Track expanded items in compact view mode
  const [expandedCompactIds, setExpandedCompactIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleToggleExpandCompact = (id: string) => {
    vibrateTap();
    setExpandedCompactIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleExpandAllCompact = () => {
    vibrateTap();
    soundFx.playClick();
    const allIds = new Set(filteredQuestions.map(q => q.id));
    setExpandedCompactIds(allIds);
  };

  const handleCollapseAllCompact = () => {
    vibrateTap();
    soundFx.playClick();
    setExpandedCompactIds(new Set());
  };

  const handleSwitchViewMode = (mode: 'compact' | 'detailed' | 'heatmap') => {
    vibrateTap();
    soundFx.playClick();
    setViewMode(mode);
    try {
      localStorage.setItem('bti_qb_view_mode', mode);
    } catch {}
  };

  const handleCopyId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    vibrateTap();
    soundFx.playClick();
    navigator.clipboard.writeText(id).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Helper to identify round group of any question item
  const getQuestionRoundGroup = (q: QuestionItem): BtiRoundGroupKey => {
    if (q.stage === 'VONG_LOAI' || (q.round_format && q.round_format.startsWith('BGD_'))) {
      return 'VONG_LOAI';
    }
    if (q.round_format) {
      const grp = getRoundGroupByFormat(q.round_format);
      if (grp) return grp;
    }
    const idUpper = (q.id || '').toUpperCase();
    if (idUpper.startsWith('KD_') || idUpper.startsWith('KD')) return 'KHOI_DONG';
    if (idUpper.startsWith('VCNV_') || idUpper.startsWith('VCNV') || idUpper.startsWith('CNV_') || idUpper.startsWith('CNV')) return 'VCNV';
    if (idUpper.startsWith('TT_') || idUpper.startsWith('TT')) return 'TANG_TOC';
    if (idUpper.startsWith('VD_') || idUpper.startsWith('VD')) return 'VE_DICH';
    
    if (q.round_type === 'VCNV' || ('clue1' in (q.options || {}))) return 'VCNV';

    const nameLower = (q.round_name || '').toLowerCase();
    if (nameLower.includes('khởi động') || nameLower.includes('khoi dong')) return 'KHOI_DONG';
    if (nameLower.includes('chướng ngại vật') || nameLower.includes('vcnv')) return 'VCNV';
    if (nameLower.includes('tăng tốc') || nameLower.includes('tang toc')) return 'TANG_TOC';
    if (nameLower.includes('về đích') || nameLower.includes('ve dich')) return 'VE_DICH';
    
    return 'KHOI_DONG';
  };

  // Subscribe to changes in manager
  useEffect(() => {
    const unsub = questionBankManager.subscribe(() => {
      setQuestions(questionBankManager.getQuestions());
      setStats(questionBankManager.getMatrixStats());
      setCurrentUser(questionBankManager.getCurrentUser());
    });
    return () => unsub();
  }, []);

  // Filter Context summary label for print & quiz previews
  const filterContextLabel = useMemo(() => {
    return [
      filterRoundGroup !== 'ALL' ? `Vòng ${filterRoundGroup}` : '',
      filterDomain !== 'ALL' ? `Miền ${filterDomain}` : '',
      filterLevel !== 'ALL' ? filterLevel : '',
      searchQuery ? `"${searchQuery}"` : ''
    ].filter(Boolean).join(' • ');
  }, [filterRoundGroup, filterDomain, filterLevel, searchQuery]);

  // Filter & Search logic using fullTextSearchQuestions
  const filteredQuestions = useMemo(() => {
    // Pre-calculate 6x4 matrix cell counts when filtering by matrix deficit / target
    const matrixCellCounts: Record<string, number> = {};
    if (filterMatrixStatus === 'GAP_DEFICIT' || filterMatrixStatus === 'MET_TARGET') {
      questions.forEach(q => {
        const d = q.digital_competency_domain;
        const l = q.cognitive_level || 'THONG_HIEU';
        if (d) {
          const key = `${d}_${l}`;
          matrixCellCounts[key] = (matrixCellCounts[key] || 0) + 1;
        }
      });
    }

    let list = questions.filter(q => {
      if (filterRoundGroup !== 'ALL') {
        const grp = getQuestionRoundGroup(q);
        if (grp !== filterRoundGroup) return false;
      }
      if (filterStage !== 'ALL' && q.stage !== filterStage) return false;
      if (filterFormat !== 'ALL' && q.round_format !== filterFormat) return false;
      
      // Competency Domain Filter
      if (filterDomain !== 'ALL') {
        if (filterDomain === 'UNASSIGNED') {
          if (q.digital_competency_domain) return false;
        } else {
          if (q.digital_competency_domain !== filterDomain) return false;
        }
      }

      // Sub-Competency Filter (1.1 - 6.3)
      if (filterSubCompetency !== 'ALL' && q.digital_sub_competency !== filterSubCompetency) {
        return false;
      }

      // Cognitive / Competency Level Filter
      if (filterLevel !== 'ALL' && q.cognitive_level !== filterLevel) return false;

      // Matrix Coverage Status Filter
      if (filterMatrixStatus !== 'ALL') {
        if (filterMatrixStatus === 'UNASSIGNED') {
          if (q.digital_competency_domain) return false;
        } else if (filterMatrixStatus === 'GAP_EMPTY') {
          // Empty cells have 0 questions
          return false;
        } else if (filterMatrixStatus === 'GAP_DEFICIT') {
          const d = q.digital_competency_domain;
          const l = q.cognitive_level || 'THONG_HIEU';
          if (!d) return true;
          const count = matrixCellCounts[`${d}_${l}`] || 0;
          if (count >= 3) return false;
        } else if (filterMatrixStatus === 'MET_TARGET') {
          const d = q.digital_competency_domain;
          const l = q.cognitive_level || 'THONG_HIEU';
          if (!d) return false;
          const count = matrixCellCounts[`${d}_${l}`] || 0;
          if (count < 3) return false;
        }
      }

      if (filterTopic !== 'ALL' && q.category !== filterTopic) return false;
      
      // Multi-tag vs Single-tag filter
      if (selectedTags.length > 0) {
        const qTags = q.tags || [];
        if (tagMatchMode === 'AND') {
          if (!selectedTags.every(t => qTags.includes(t))) return false;
        } else {
          if (!selectedTags.some(t => qTags.includes(t))) return false;
        }
      } else if (filterTag !== 'ALL' && !(q.tags && q.tags.includes(filterTag))) {
        return false;
      }

      if (filterStatus !== 'ALL') {
        if (filterStatus === 'QUARANTINED') {
          if (q.lifecycle_status !== 'QUARANTINED' && !q.quarantine_info) return false;
        } else if (filterStatus === 'ARCHIVED') {
          if (q.lifecycle_status !== 'ARCHIVED' && q.vault_partition !== 'ARCHIVED') return false;
        } else if (filterStatus === 'OFFICIAL') {
          if (q.vault_partition !== 'OFFICIAL' && q.vault_partition !== undefined) return false;
        } else if (filterStatus === 'RESERVE') {
          if (q.vault_partition !== 'RESERVE') return false;
        } else if (filterStatus === 'SEALED') {
          if (!q.is_sealed) return false;
        } else {
          if (q.approval_status !== filterStatus && q.lifecycle_status !== filterStatus) return false;
        }
      }
      return true;
    });

    const searchScoresMap = new Map<string, number>();

    if (searchQuery.trim()) {
      const searchResults = fullTextSearchQuestions(list, searchQuery);
      list = searchResults.map(res => {
        searchScoresMap.set(res.question.id, res.score);
        return res.question;
      });
    }

    const levelWeight: Record<string, number> = {
      'NHAN_BIET': 1,
      'THONG_HIEU': 2,
      'VAN_DUNG': 3,
      'VAN_DUNG_CAO': 4
    };

    return list.sort((a, b) => {
      if (sortBy === 'RELEVANCE' && searchQuery.trim()) {
        const scoreA = searchScoresMap.get(a.id) || 0;
        const scoreB = searchScoresMap.get(b.id) || 0;
        if (scoreB !== scoreA) return scoreB - scoreA;
      }
      if (sortBy === 'MANUAL') {
        return 0;
      } else if (sortBy === 'OLDEST') {
        return (a.created_at || 0) - (b.created_at || 0);
      } else if (sortBy === 'DIFFICULTY_ASC') {
        const wa = levelWeight[a.cognitive_level] || 0;
        const wb = levelWeight[b.cognitive_level] || 0;
        return wa - wb;
      } else if (sortBy === 'DIFFICULTY_DESC') {
        const wa = levelWeight[a.cognitive_level] || 0;
        const wb = levelWeight[b.cognitive_level] || 0;
        return wb - wa;
      }
      // Default NEWEST
      return (b.created_at || 0) - (a.created_at || 0);
    });
  }, [
    questions, 
    filterRoundGroup, 
    filterStage, 
    filterFormat, 
    filterDomain, 
    filterSubCompetency,
    filterMatrixStatus,
    filterLevel, 
    filterTopic, 
    filterTag, 
    selectedTags,
    tagMatchMode,
    filterStatus, 
    searchQuery, 
    sortBy
  ]);

  const handleResetAllFilters = () => {
    vibrateTap();
    soundFx.playClick();
    setSearchQuery('');
    setFilterRoundGroup('ALL');
    setFilterLevel('ALL');
    setFilterTopic('ALL');
    setFilterTag('ALL');
    setSelectedTags([]);
    setTagMatchMode('OR');
    setFilterStatus('ALL');
    setFilterDomain('ALL');
    setFilterSubCompetency('ALL');
    setFilterMatrixStatus('ALL');
    setFilterStage('ALL');
    setFilterFormat('ALL');
    setSortBy('NEWEST');
  };

  const handleToggleSelect = (id: string) => {
    vibrateTap();
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      if (next.size > 0 && !isSelectionMode) {
        setIsSelectionMode(true);
      }
      return next;
    });
  };

  const handleSelectAllVisible = () => {
    vibrateTap();
    if (selectedIds.size === filteredQuestions.length && filteredQuestions.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredQuestions.map(q => q.id)));
      setIsSelectionMode(true);
    }
  };

  const handleClearSelection = () => {
    vibrateTap();
    soundFx.playClick();
    setSelectedIds(new Set());
  };

  const handleSelectAllFiltered = () => {
    vibrateTap();
    soundFx.playClick();
    setSelectedIds(new Set(filteredQuestions.map(q => q.id)));
    setIsSelectionMode(true);
  };

  const handleBatchStatusChange = (status: ApprovalStatus) => {
    if (selectedIds.size === 0) return;
    
    const statusNames: Record<ApprovalStatus, string> = {
      'DRAFT': 'Nháp (Draft)',
      'PENDING_REVIEW': 'Chờ duyệt (Pending Review)',
      'APPROVED': 'Đã duyệt (Approved)',
      'REJECTED': 'Từ chối (Rejected)',
      'NEEDS_REVISION': 'Cần sửa (Needs Revision)'
    };
    
    const ids = Array.from(selectedIds);
    // Tự động phân loại miền năng lực, mức độ nhận thức và gắn thẻ (tags) theo ma trận độ phủ khi batch update trạng thái
    const batchResult = batchClassifyAndTagWithMatrix(ids, status);
    
    setQuestions(questionBankManager.getQuestions());
    setStats(questionBankManager.getMatrixStats());
    
    const deficitInfo = batchResult.deficitFilledCount > 0 
      ? ` (trong đó có ${batchResult.deficitFilledCount} câu bổ sung lấp đầy ô thiếu ma trận)` 
      : '';

    addToast(
      'Cập nhật trạng thái & Tự động gắn thẻ ma trận', 
      `Đã chuyển ${batchResult.processedCount} câu sang "${statusNames[status] || status}". Tự động chuẩn hóa phân loại và gắn ${batchResult.tagsAddedCount} thẻ nhãn theo ma trận độ phủ BTI 2026${deficitInfo}.`, 
      'success'
    );
    vibrateSuccess();
    soundFx.playSuccess();
    
    setSelectedIds(new Set());
  };

  const handleBatchApprove = () => {
    if (selectedIds.size === 0) return;
    vibrateTap();
    handleBatchStatusChange('APPROVED');
  };

  const handleBatchRevert = () => {
    if (selectedIds.size === 0) {
      addToast('Chưa chọn câu hỏi', 'Vui lòng chọn ít nhất 1 câu hỏi để khôi phục phiên bản.', 'warning');
      return;
    }
    vibrateWarning();
    soundFx.playClick();
    
    const result = questionBankManager.batchRevertQuestions(Array.from(selectedIds), 'PREVIOUS');
    if (result.count > 0) {
      soundFx.playCorrect();
      vibrateSuccess();
      setSelectedIds(new Set());
      setQuestions(questionBankManager.getQuestions());
      setStats(questionBankManager.getMatrixStats());
      addToast(
        'Khôi phục thành công',
        `Đã khôi phục ${result.count} câu hỏi về phiên bản liền trước${result.failed > 0 ? ` (${result.failed} câu không có phiên bản cũ)` : ''}.`,
        'success'
      );
    } else {
      addToast(
        'Không có phiên bản cũ',
        'Các câu hỏi đã chọn đang ở phiên bản khởi tạo ban đầu (v1) nên không thể lùi thêm.',
        'warning'
      );
    }
  };

  const handleOpenBulkCategoryModal = () => {
    if (selectedIds.size === 0) {
      addToast('Chưa chọn câu hỏi', 'Vui lòng chọn ít nhất 1 câu hỏi để đổi danh mục / phân loại.', 'warning');
      return;
    }
    vibrateTap();
    soundFx.playClick();
    setShowBulkCategoryModal(true);
  };

  const handleOpenBulkDeleteModal = () => {
    if (selectedIds.size === 0) {
      addToast('Chưa chọn câu hỏi', 'Vui lòng chọn ít nhất 1 câu hỏi để xóa.', 'warning');
      return;
    }
    vibrateTap();
    soundFx.playClick();
    setShowBulkDeleteModal(true);
  };

  const handleBatchAutoTag = () => {
    if (selectedIds.size === 0) {
      addToast('Chưa chọn câu hỏi', 'Vui lòng chọn ít nhất 1 câu hỏi để tự động gắn thẻ thông minh (Smart Tagging).', 'warning');
      return;
    }
    const selectedList = questions.filter(q => selectedIds.has(q.id));
    setSmartTaggingSelectedQuestions(selectedList);
    setSmartTaggingTargetQuestion(selectedList[0] || null);
    openGovernanceSubTab('SMART_TAGGING');
  };

  const handleConfirmBulkDelete = () => {
    if (selectedIds.size === 0) return;
    const deletedCount = questionBankManager.batchDelete(Array.from(selectedIds));
    setSelectedIds(new Set());
    setIsSelectionMode(false);
    setShowBulkDeleteModal(false);
    vibrateSuccess();
    soundFx.playCorrect();
    setQuestions(questionBankManager.getQuestions());
    setStats(questionBankManager.getMatrixStats());
    notifyBulkDelete(deletedCount);
    addToast(
      'Đã xóa hàng loạt', 
      `Đã xóa thành công ${deletedCount} câu hỏi khỏi ngân hàng đề.`, 
      'delete'
    );
  };

  const handleExportSelected = () => {
    openPublishHub('EXPORT_FILES');
  };

  const handlePopulateSampleVcnv = (q: QuestionItem) => {
    vibrateTap();
    soundFx.playClick();
    const sampleOptions = {
      riskQuestion: 'Kỹ thuật sử dụng trí tuệ nhân tạo (AI / Deep Learning) để tổng hợp, hoán đổi hoặc giả mạo hình ảnh, âm thanh, video khuôn mặt và giọng nói của người thật với độ chân thực cực cao là gì?',
      riskAnswer: 'DEEPFAKE',
      clue1: 'Thuật toán học sâu (Deep Learning) sử dụng mạng nơ-ron đối nghịch để tái tạo và tổng hợp khuôn mặt giả mạo có tên viết tắt tiếng Anh là gì?',
      ans1: 'GAN',
      clue2: 'Hành vi sử dụng công nghệ giả mạo hình ảnh, giọng nói nhằm lừa đảo chiếm đoạt tài sản trên không gian mạng vi phạm Luật nào của Việt Nam?',
      ans2: 'AN NINH MANG',
      clue3: 'Hình thức xác thực sinh trắc học nào trên điện thoại thông minh có nguy cơ bị đánh lừa cao nhất khi kẻ xấu sử dụng video Deepfake thời gian thực?',
      ans3: 'KHUON MAT',
      clue4: 'Khi nhận cuộc gọi video có dấu hiệu giật lag, cử động mắt bất thường và yêu cầu chuyển tiền gấp, biện pháp kiểm chứng tức thì an toàn nhất là gì?',
      ans4: 'GOI DIEN LAI',
      centerText: 'Gợi ý Ô Trung Tâm: Công nghệ AI giả mạo tinh vi đang là hiểm họa an toàn thông tin số toàn cầu năm 2026.',
      centerAnswer: 'DEEPFAKE',
      obstacleImage: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&q=80'
    };
    questionBankManager.updateQuestion(q.id, {
      correct_key: 'DEEPFAKE',
      options: sampleOptions,
      obstacle_info: {
        obstacleKey: 'DEEPFAKE',
        obstacleImage: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&q=80',
        explanation: 'Từ khóa Chướng Ngại Vật: DEEPFAKE (8 chữ cái).'
      }
    });
    setQuestions(questionBankManager.getQuestions());
  };

  const getRoundReindexInfo = (groupKey: string) => {
    switch (groupKey) {
      case 'KHOI_DONG':
        return { name: 'Khởi Động', prefix: 'KD', example: 'KD_01, KD_02...', color: 'text-sky-300 border-sky-500/40 bg-sky-500/20 hover:bg-sky-500/30' };
      case 'VCNV':
        return { name: 'VCNV', prefix: 'VCNV', example: 'VCNV_01, VCNV_02...', color: 'text-amber-300 border-amber-500/40 bg-amber-500/20 hover:bg-amber-500/30' };
      case 'TANG_TOC':
        return { name: 'Tăng Tốc', prefix: 'TT', example: 'TT_01, TT_02...', color: 'text-purple-300 border-purple-500/40 bg-purple-500/20 hover:bg-purple-500/30' };
      case 'VE_DICH':
        return { name: 'Về Đích', prefix: 'VD', example: 'VD_01, VD_02...', color: 'text-rose-300 border-rose-500/40 bg-rose-500/20 hover:bg-rose-500/30' };
      case 'VONG_LOAI':
        return { name: 'Vòng Loại', prefix: 'VL', example: 'VL_01, VL_02...', color: 'text-blue-300 border-blue-500/40 bg-blue-500/20 hover:bg-blue-500/30' };
      case 'PHU':
        return { name: 'Câu Hỏi Phụ', prefix: 'PHU', example: 'PHU_01, PHU_02...', color: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/20 hover:bg-emerald-500/30' };
      default:
        return null;
    }
  };

  const [pendingReindexGroup, setPendingReindexGroup] = useState<string | null>(null);

  const handleReindexRound = (groupKey: string) => {
    if (groupKey === 'ALL') return;
    vibrateTap();
    soundFx.playClick();
    const info = getRoundReindexInfo(groupKey);
    if (!info) return;
    setPendingReindexGroup(groupKey);
  };

  const handleConfirmReindexRound = () => {
    if (!pendingReindexGroup) return;
    const info = getRoundReindexInfo(pendingReindexGroup);
    if (!info) {
      setPendingReindexGroup(null);
      return;
    }
    const result = questionBankManager.reindexRoundQuestions(pendingReindexGroup as any);
    setQuestions(questionBankManager.getQuestions());
    setStats(questionBankManager.getMatrixStats());
    setPendingReindexGroup(null);
    notifyReindex(info.name, result.reindexedCount, info.prefix);
  };

  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastHandledActionNonceRef = useRef<number | null>(null);

  // Sync external actions dispatched from Top Bar / Sidebar / Command Palette
  useEffect(() => {
    if (!pendingAction || pendingAction.nonce === lastHandledActionNonceRef.current) return;
    lastHandledActionNonceRef.current = pendingAction.nonce;

    switch (pendingAction.type) {
      case 'NEW_QUESTION':
        openManualAuthoring();
        break;
      case 'MODERATION_VIEW':
        openQuestionsView('MODERATION');
        break;
      case 'OPERATIONS_SUITE':
        if (!onOpenPackagingSubTab) openPackagingSubTab('LIFECYCLE_RESERVE');
        break;
      case 'MANAGEMENT_SUITE':
      case 'CATEGORIES_MANAGER':
        if (!onOpenGovernanceSubTab) openGovernanceSubTab('CATEGORIES');
        break;
      case 'USER_ROLES_MANAGER':
        if (!onOpenGovernanceSubTab) openGovernanceSubTab('USERS_RBAC');
        break;
      case 'SMART_TAGGING': {
        const target = questions[0] || null;
        setSmartTaggingTargetQuestion(target);
        setSmartTaggingSelectedQuestions(selectedIds.size > 0 ? questions.filter(q => selectedIds.has(q.id)) : (target ? [target] : []));
        if (!onOpenGovernanceSubTab) {
          openGovernanceSubTab('SMART_TAGGING');
        }
        break;
      }
      case 'DIFFICULTY_ADVISOR':
        if (!onOpenOverviewSubTab) openOverviewSubTab('DIFFICULTY');
        break;
      case 'PRINT_A4':
        setPublishHubTab('PRINT_A4');
        break;
      case 'EXPORT_QUESTIONS':
        setPublishHubTab('EXPORT_FILES');
        break;
      case 'BULK_IMPORT':
        setImportHubTab('EXCEL_TEXT');
        break;
      case 'EXAM_GENERATOR':
        if (!onOpenPackagingSubTab) openPackagingSubTab('EXAM_GENERATOR');
        break;
      case 'DUPLICATE_CHECKER':
        if (!onOpenQuestionsQuality) openQuestionsQuality('DUPLICATES');
        break;
      case 'TAGS_MANAGER':
        if (!onOpenGovernanceSubTab) openGovernanceSubTab('TAGS');
        break;
      case 'SHORTCUTS_MODAL':
        openShortcutsSettings();
        break;
      case 'FOCUS_SEARCH':
        if (pendingAction.searchText !== undefined) {
          setSearchQuery(pendingAction.searchText);
        }
        openQuestionsView('REPOSITORY');
        setTimeout(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }, 40);
        break;
      default:
        break;
    }
  }, [
    pendingAction,
    openQuestionsView,
    openQuestionsQuality,
    onOpenQuestionsQuality,
    openOverviewSubTab,
    onOpenOverviewSubTab,
    openPackagingSubTab,
    onOpenPackagingSubTab,
    openGovernanceSubTab,
    onOpenGovernanceSubTab,
    openShortcutsSettings,
    openManualAuthoring,
    questions,
    selectedIds
  ]);

  // Comprehensive Global Keyboard Shortcuts for Question Bank System
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const isTyping = Boolean(
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' ||
          activeEl.isContentEditable)
      );

      const isModifier = e.ctrlKey || e.metaKey;

      // 1. ESC KEY HANDLER
      if (e.key === 'Escape') {
        if (activeEl === searchInputRef.current) {
          e.preventDefault();
          setSearchQuery('');
          searchInputRef.current?.blur();
          return;
        }
        if (selectedIds.size > 0) {
          e.preventDefault();
          setSelectedIds(new Set());
          setIsSelectionMode(false);
          vibrateTap();
          soundFx.playClick();
          return;
        }
        if (isFocusMode) {
          e.preventDefault();
          vibrateTap();
          soundFx.playClick();
          if (onToggleFocusMode) onToggleFocusMode();
          else setInternalIsFocusMode(false);
          return;
        }
      }

      // If any modal is open, don't intercept typing or editor shortcuts
      const isModalOpen =
        Boolean(importHubTab) ||
        Boolean(publishHubTab) ||
        showBulkCategoryModal ||
        showBulkDeleteModal ||
        isCompareModalOpen ||
        Boolean(previewQuestion) ||
        Boolean(quickReviewQuestion) ||
        (showQualityReviewModal && Boolean(selectedQualityReviewQuestion)) ||
        Boolean(historyQuestion);

      if (isModalOpen) return;

      // 2. SHORTCUT: ? / F1 -> Open Unified Shortcuts Settings
      if ((!isTyping && e.key === '?') || e.key === 'F1') {
        e.preventDefault();
        e.stopPropagation();
        openShortcutsSettings();
        return;
      }

      // 3. SHORTCUT: Ctrl + N / Cmd + N -> New Question
      if (isModifier && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        e.stopPropagation();
        openManualAuthoring();
        return;
      }

      // 4. SHORTCUT: Ctrl + F / Cmd + F / / -> Search Focus
      if ((isModifier && (e.key === 'f' || e.key === 'F')) || (!isTyping && e.key === '/')) {
        e.preventDefault();
        e.stopPropagation();
        if (activeTab !== 'QUESTIONS') setActiveTab('QUESTIONS');
        setTimeout(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }, 30);
        return;
      }

      // 5. SHORTCUT: Ctrl + P / Cmd + P -> Print Preview A4
      if (isModifier && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        e.stopPropagation();
        openPublishHub('PRINT_A4');
        return;
      }

      // 5b. SHORTCUT: Ctrl + E / Cmd + E -> Export Questions (PDF / JSON)
      if (isModifier && (e.key === 'e' || e.key === 'E')) {
        e.preventDefault();
        e.stopPropagation();
        openPublishHub('EXPORT_FILES');
        return;
      }

      // 6. SHORTCUT: Ctrl + I / Cmd + I -> Bulk Import Hub
      if (isModifier && (e.key === 'i' || e.key === 'I')) {
        e.preventDefault();
        e.stopPropagation();
        openImportHub('EXCEL_TEXT');
        return;
      }

      // 7. SHORTCUT: Ctrl + G / Cmd + G -> Exam Generator
      if (isModifier && (e.key === 'g' || e.key === 'G')) {
        e.preventDefault();
        e.stopPropagation();
        openPackagingSubTab('EXAM_GENERATOR');
        return;
      }

      // 8. SHORTCUT: Ctrl + Shift + T -> Custom Tags Manager
      if (isModifier && e.shiftKey && (e.key === 't' || e.key === 'T')) {
        e.preventDefault();
        e.stopPropagation();
        openGovernanceSubTab('TAGS');
        return;
      }

      // 9. SHORTCUT: Ctrl + Shift + M -> Custom Categories Manager
      if (isModifier && e.shiftKey && (e.key === 'm' || e.key === 'M')) {
        e.preventDefault();
        e.stopPropagation();
        openGovernanceSubTab('CATEGORIES');
        return;
      }

      // 10. SHORTCUT: Ctrl + Shift + A -> Select All Filtered Questions
      if (isModifier && e.shiftKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        e.stopPropagation();
        vibrateTap();
        soundFx.playClick();
        const allFilteredIds = new Set(filteredQuestions.map(q => q.id));
        setSelectedIds(allFilteredIds);
        setIsSelectionMode(true);
        addToast(
          'Đã Chọn Tất Cả (Ctrl + Shift + A)',
          `Đã chọn ${allFilteredIds.size} câu hỏi trong bảng`,
          'info'
        );
        return;
      }

      // 11. SHORTCUT: Ctrl + Shift + C -> Bulk Category Change
      if (isModifier && e.shiftKey && (e.key === 'c' || e.key === 'C')) {
        if (selectedIds.size > 0) {
          e.preventDefault();
          e.stopPropagation();
          vibrateTap();
          soundFx.playClick();
          setShowBulkCategoryModal(true);
          return;
        }
      }

      // 12. SHORTCUT: Delete / Ctrl + Shift + D -> Bulk Delete Selected
      if ((!isTyping && e.key === 'Delete') || (isModifier && e.shiftKey && (e.key === 'd' || e.key === 'D'))) {
        if (selectedIds.size > 0) {
          e.preventDefault();
          e.stopPropagation();
          vibrateWarning();
          soundFx.playWarning();
          setShowBulkDeleteModal(true);
          return;
        }
      }

      // 13. SHORTCUT: Alt + V -> Toggle Compact vs Detailed View
      if (e.altKey && (e.key === 'v' || e.key === 'V')) {
        e.preventDefault();
        e.stopPropagation();
        vibrateTap();
        soundFx.playClick();
        setViewMode(prev => {
          const next = prev === 'compact' ? 'detailed' : 'compact';
          try {
            localStorage.setItem('bti_qb_view_mode', next);
          } catch {}
          return next;
        });
        return;
      }

      // 13b. SHORTCUT: Alt + H -> Toggle Heatmap View
      if (e.altKey && (e.key === 'h' || e.key === 'H')) {
        e.preventDefault();
        e.stopPropagation();
        vibrateTap();
        soundFx.playClick();
        setViewMode(prev => {
          const next = prev === 'heatmap' ? 'compact' : 'heatmap';
          try {
            localStorage.setItem('bti_qb_view_mode', next);
          } catch {}
          return next;
        });
        return;
      }

      // 14. SHORTCUT: Alt + F -> Toggle Focus Mode
      if (e.altKey && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        e.stopPropagation();
        vibrateTap();
        soundFx.playClick();
        if (onToggleFocusMode) {
          onToggleFocusMode();
        } else {
          setInternalIsFocusMode(prev => {
            const next = !prev;
            try {
              localStorage.setItem('bti_qb_focus_mode', String(next));
            } catch {}
            return next;
          });
        }
        return;
      }

      // 15. SHORTCUT: Alt + 1-8 -> Switch 5 Workspaces & Key Subviews
      if (e.altKey && !isModifier && !e.shiftKey) {
        const keyNum = parseInt(e.key, 10);
        if (keyNum >= 1 && keyNum <= 8) {
          e.preventDefault();
          switch (keyNum) {
            case 1:
              openOverviewSubTab('SUMMARY');
              break;
            case 2:
              openQuestionsView('REPOSITORY');
              break;
            case 3:
              openQuestionsView('MODERATION');
              break;
            case 4:
              openOverviewSubTab('MATRIX');
              break;
            case 5:
              openAiStudioSubTab('GENERATOR');
              break;
            case 6:
              openPackagingSubTab('EXAM_GENERATOR');
              break;
            case 7:
              openGovernanceSubTab('CATEGORIES');
              break;
            case 8:
              openGovernanceSubTab('LEGAL_DOCS');
              break;
            default:
              break;
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [
    importHubTab, publishHubTab,
    showBulkCategoryModal, showBulkDeleteModal,
    isCompareModalOpen,
    previewQuestion, quickReviewQuestion,
    showQualityReviewModal, selectedQualityReviewQuestion, historyQuestion,
    activeTab, selectedIds, filteredQuestions,
    openOverviewSubTab, openQuestionsView, openQuestionsQuality,
    openAiStudioSubTab, openPackagingSubTab, openGovernanceSubTab,
    openShortcutsSettings, openManualAuthoring, openImportHub, openPublishHub, isFocusMode, onToggleFocusMode, setActiveTab
  ]);

  const tabDescriptions: Record<MainTab, string> = {
    OVERVIEW: 'Cơ cấu ngân hàng đề, ma trận 6 miền × 4 bậc nhận thức, thống kê và cố vấn độ khó BTI 2026.',
    QUESTIONS: 'Tìm kiếm toàn văn, lọc ma trận, kiểm duyệt phát hành và soát chất lượng đề thi.',
    AI_STUDIO: 'Soạn thảo thủ công chuẩn BTI (ưu tiên), ngăn Trợ lý AI, AutoPilot 1-Click, kịch bản và nhập Excel.',
    PACKAGING: 'Tạo bộ đề ma trận, xuất Word/PDF/In A4, niêm phong SHA-256, cách ly dự phòng và thi thử.',
    GOVERNANCE: 'Quản trị danh mục, thẻ tri thức, gắn thẻ AI, phân quyền RBAC và thư viện pháp lý.'
  };

  return (
    <div className="space-y-5 pb-16 sm:pb-6">
      {/* Sleek Minimal Focus Mode Bar */}
      {isFocusMode && (
        <div className="flex items-center justify-between gap-3 px-4 py-2 rounded-[6px] bg-[#241148]/95 border border-amber-500/35 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <Target className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="font-semibold text-amber-200 text-xs">Chế độ tập trung</span>
            <span className="text-xs text-[#B6A6D8]/70 hidden md:inline truncate">
              · Đã ẩn thanh điều hướng để tối đa không gian biên soạn
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openManualAuthoring()}
              className="fluent-btn-primary px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer rounded-[4px]"
              title="Thêm Câu Hỏi Mới (Ctrl + N)"
            >
              <Plus className="w-3.5 h-3.5 text-[#190839]" />
              <span>Thêm Câu Hỏi</span>
            </button>

            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                if (onToggleFocusMode) onToggleFocusMode();
                else setInternalIsFocusMode(false);
              }}
              className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-xs flex items-center gap-1.5 cursor-pointer"
              title="Thoát Chế Độ Tập Trung (Alt + F hoặc Esc)"
            >
              <Minimize2 className="w-3.5 h-3.5 text-amber-300" />
              <span>Thoát (Alt+F)</span>
            </button>
          </div>
        </div>
      )}

      {/* Sleek 1-Row Contextual View Header (Hidden in Focus Mode) */}
      {!isFocusMode && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-white/10 relative z-30">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {MAIN_TAB_LABELS[activeTab]}
              </h1>
              <div className="flex items-center gap-2 text-xs text-[#B6A6D8]/80 font-mono tabular-nums">
                <span>{questions.length} câu hỏi</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-300/90">{stats.byStatus?.APPROVED || 0} đã duyệt</span>
                {pendingModerationCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-300">{pendingModerationCount} chờ duyệt</span>
                  </>
                )}
              </div>
            </div>
            <p className="text-xs sm:text-[13px] text-[#B6A6D8]/80 leading-relaxed max-w-2xl">
              {tabDescriptions[activeTab]}
            </p>
          </div>

          {/* Streamlined Contextual Utilities Menu (No duplicate CTAs or tab shortcuts) */}
          <div className="flex items-center gap-2 shrink-0 relative" ref={headerMenuRef}>
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveHeaderMenu(prev => prev === 'ai' ? null : 'ai');
                }}
                className={`fluent-btn-secondary px-2.5 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer rounded-[4px] ${
                  activeHeaderMenu === 'ai' ? 'border-[#F7CAC9]/60 bg-[#3E1D74]/60 text-white' : ''
                }`}
                title="Tiện ích nhanh & Công cụ bổ trợ"
                aria-label="Tiện ích nhanh và công cụ bổ trợ"
                aria-expanded={activeHeaderMenu === 'ai'}
              >
                <MoreHorizontal className="w-4 h-4" />
                <span className="hidden sm:inline text-[#E2DBEC]">Tiện ích</span>
              </button>

              {activeHeaderMenu === 'ai' && (
                <div className="absolute right-0 mt-1.5 w-64 py-1.5 bg-[#170933]/98 backdrop-blur-2xl border border-[#F7CAC9]/25 rounded-[6px] shadow-2xl shadow-black/80 z-[110] animate-fadeIn text-xs divide-y divide-white/8">
                  <div className="py-1">
                    <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#B6A6D8]/55">
                      Nhập nhanh từ nguồn ngoài
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveHeaderMenu(null);
                        openImportHub('SCANNER');
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-white hover:bg-white/8 transition cursor-pointer"
                    >
                      <Camera className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>Quét Ảnh / PDF Đề Thi (OCR)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveHeaderMenu(null);
                        openImportHub('DRIVE');
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-white hover:bg-white/8 transition cursor-pointer"
                    >
                      <HardDrive className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>Nhập từ Google Drive</span>
                    </button>
                  </div>

                  <div className="py-1">
                    <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#B6A6D8]/55">
                      Tiện ích tra cứu &amp; Mô phỏng
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        soundFx.playClick();
                        setActiveHeaderMenu(null);
                        setShowBtiMatrixQuickPopup(true);
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-white hover:bg-white/8 transition cursor-pointer"
                    >
                      <Target className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Tra Cứu Nhanh Ma Trận BTI</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        soundFx.playClick();
                        setActiveHeaderMenu(null);
                        setShowSimulatorModal(true);
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-white hover:bg-white/8 transition cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
                      <span>Giả Lập An Toàn Số (NĐ 13/2023)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        soundFx.playClick();
                        setActiveHeaderMenu(null);
                        setShowCertificateModal(true);
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-white hover:bg-white/8 transition cursor-pointer"
                    >
                      <Award className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Chứng Nhận Năng Lực Số (QR)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveHeaderMenu(null);
                        openShortcutsSettings();
                      }}
                      className="w-full px-3 py-2 text-left flex items-center justify-between text-white hover:bg-white/8 transition cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Keyboard className="w-4 h-4 text-amber-300 shrink-0" />
                        <span>Bảng Phím Tắt</span>
                      </span>
                      <kbd className="font-mono text-[10px] text-white/50">?</kbd>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Unsaved IndexedDB Draft Resume Alert Banner */}
      {unsavedIndexedDbDraft && !(activeTab === 'AI_STUDIO' && aiStudioMode === 'GENERATOR') && (
        <div className="p-3.5 rounded-[6px] bg-amber-950/55 border border-amber-500/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-[4px] bg-amber-500/20 border border-amber-500/40 text-amber-300 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-amber-200">
                  Bản nháp câu hỏi chưa lưu trong IndexedDB
                </span>
                <span className="text-[11px] font-mono tabular-nums text-amber-300/80">
                  · {questionDraftService.formatFriendlyTime(unsavedIndexedDbDraft.savedAt)}
                </span>
              </div>
              <p className="text-xs text-amber-100/85 truncate max-w-xl">
                {unsavedIndexedDbDraft.titleSnippet ? `"${unsavedIndexedDbDraft.titleSnippet}"` : 'Bản nháp đang soạn thảo dở dang'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                openManualAuthoring({
                  defaultTab: unsavedIndexedDbDraft.questionText ? 'CONTENT' : 'MATRIX'
                })
              }
              className="fluent-btn-primary px-3.5 py-1.5 rounded-[4px] flex items-center gap-1.5 cursor-pointer text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#190839]" />
              <span>Tiếp Tục Soạn Thảo</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                vibrateTap();
                soundFx.playClick();
                await questionDraftService.clearDraftFromIndexedDB('new');
                setUnsavedIndexedDbDraft(null);
                addToast('Đã xóa bản nháp', 'Bản nháp IndexedDB đã được dọn sạch.', 'info');
              }}
              className="fluent-btn-secondary px-2.5 py-1.5 rounded-[4px] cursor-pointer"
              title="Xóa bỏ bản nháp này"
            >
              <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-rose-400" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: PHÂN TÍCH & TỔNG QUAN */}
      {visitedTabs.has('OVERVIEW') && (
        <div className={activeTab === 'OVERVIEW' ? 'space-y-4' : 'hidden'}>
          <div
            role="tablist"
            aria-label="Phân khu Phân tích và Tổng quan"
            className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-white/10 custom-scrollbar"
          >
            {(
              [
                { key: 'SUMMARY', label: 'Tổng Quan Ngân Hàng' },
                { key: 'MATRIX', label: 'Ma Trận 6×4' },
                { key: 'HEATMAP', label: 'Bản Đồ Nhiệt' },
                { key: 'STATS', label: 'Thống Kê' },
                { key: 'DIFFICULTY', label: 'Độ Khó AI' }
              ] as const
            ).map((sub) => {
              const isActive = overviewSubTab === sub.key;
              return (
                <button
                  key={sub.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => openOverviewSubTab(sub.key)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-[4px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                      : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>

          {overviewSubTab === 'SUMMARY' ? (
            <QuestionBankOverviewTab
              questions={questions}
              stats={stats}
              onNavigateTab={(tab) => {
                vibrateTap();
                soundFx.playClick();
                if ((tab as string) === 'MODERATION') {
                  openQuestionsView('MODERATION');
                } else if ((tab as string) === 'ANALYTICS') {
                  openOverviewSubTab('MATRIX');
                } else {
                  setActiveTab(tab as MainTab);
                }
              }}
              onOpenMatrix={() => openOverviewSubTab('MATRIX')}
              onOpenScenarios={() => openAiStudioSubTab('SCENARIOS')}
              onOpenLegalDocs={() => openGovernanceSubTab('LEGAL_DOCS')}
              onFilterRound={(r) => {
                setFilterRoundGroup(r);
                openQuestionsView('REPOSITORY');
              }}
              onFilterLevel={(lvl) => {
                setFilterLevel(lvl);
                openQuestionsView('REPOSITORY');
              }}
              onFilterDomain={(dom) => {
                setFilterDomain(dom);
                openQuestionsView('REPOSITORY');
              }}
              onFilterStatus={(st) => {
                setFilterStatus(st);
                openQuestionsView('REPOSITORY');
              }}
              onOpenDifficultyAdvisor={() => openOverviewSubTab('DIFFICULTY')}
            />
          ) : overviewSubTab === 'DIFFICULTY' ? (
            <DifficultyAdvisorPanel
              questions={questions}
              onApplyComplete={(updatedCount) => {
                setQuestions(questionBankManager.getQuestions());
                setStats(questionBankManager.getMatrixStats());
                addToast(
                  'Chuẩn hóa độ khó thành công',
                  `Đã cập nhật mức độ nhận thức cho ${updatedCount} câu hỏi theo đề xuất của AI Difficulty Advisor.`,
                  'success'
                );
              }}
            />
          ) : (
            <AnalyticsMatrixHubPage
              hideShellHeader={true}
              questions={questions}
              defaultSubTab={overviewSubTab}
              subTabTriggerNonce={overviewTriggerNonce}
              onSubTabChange={(sub) => {
                setInternalOverviewSubTab(sub);
                onOverviewSubTabChange?.(sub);
              }}
              onFilterMatrixCell={(domain, level) => {
                vibrateTap();
                soundFx.playClick();
                setFilterDomain(domain);
                setFilterLevel(level);
                openQuestionsView('REPOSITORY');
              }}
              onFilterHeatmapCell={(domain, level, category) => {
                vibrateTap();
                soundFx.playClick();
                if (category) setFilterTopic(category);
                else if (domain) setFilterDomain(domain);
                if (level) setFilterLevel(level);
                openQuestionsView('REPOSITORY');
              }}
              onNavigateToAIStudio={(prefill) => {
                vibrateTap();
                soundFx.playClick();
                if (prefill?.domain) setFilterDomain(prefill.domain);
                if (prefill?.level) setFilterLevel(prefill.level);
                openAiStudioSubTab('GENERATOR');
              }}
              onOpenAddQuestion={(prefill) => {
                if (prefill?.level) setFilterLevel(prefill.level);
                openManualAuthoring({
                  initialDomain: prefill?.domain,
                  initialLevel: prefill?.level as CognitiveLevel | undefined
                });
              }}
              onSwitchToQuestions={() => openQuestionsView('REPOSITORY')}
              currentFilterDomain={filterDomain}
              currentFilterLevel={filterLevel}
            />
          )}
        </div>
      )}

      {/* TAB 2: KHO ĐỀ, KIỂM DUYỆT & SOÁT CHẤT LƯỢNG */}
      {visitedTabs.has('QUESTIONS') && (
        <div className={activeTab === 'QUESTIONS' ? 'space-y-4' : 'hidden'}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div role="tablist" aria-label="Chế độ Kho, Kiểm duyệt và Soát chất lượng" className="flex items-center gap-1 overflow-x-auto custom-scrollbar">
              <button
                type="button"
                role="tab"
                aria-selected={questionsView === 'REPOSITORY'}
                onClick={() => openQuestionsView('REPOSITORY')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-[4px] whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors cursor-pointer ${
                  questionsView === 'REPOSITORY'
                    ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                    : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Kho Câu Hỏi</span>
                <span className="font-mono tabular-nums text-[11px] opacity-80">{questions.length}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={questionsView === 'MODERATION'}
                onClick={() => openQuestionsView('MODERATION')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-[4px] whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors cursor-pointer ${
                  questionsView === 'MODERATION'
                    ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                    : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Hàng Chờ Kiểm Duyệt</span>
                {pendingModerationCount > 0 && (
                  <span className="font-mono tabular-nums text-[11px] text-amber-300 font-bold">
                    {pendingModerationCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={questionsView === 'QUALITY'}
                onClick={() => openQuestionsQuality(questionsQualitySubTab)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-[4px] whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors cursor-pointer ${
                  questionsView === 'QUALITY'
                    ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                    : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                <span>Soát Chất Lượng</span>
              </button>
            </div>
          </div>

          {questionsView === 'MODERATION' ? (
            <ModeratorReviewView
              onEditQuestion={(q) => openManualAuthoring({ question: q })}
              onPreviewQuestion={(q) => openQuestionHub(q, 'PREVIEW')}
              onShowToast={(msg) => addToast('Hệ thống', msg, 'success')}
            />
          ) : questionsView === 'QUALITY' ? (
            <QuestionsQualityPanel
              questions={questions}
              defaultSubTab={questionsQualitySubTab}
              subTabTriggerNonce={questionsQualityNonce}
              onSubTabChange={(sub) => {
                setInternalQuestionsQualitySubTab(sub);
                onQuestionsQualityChange?.(sub);
              }}
              onEditQuestion={(q) => openManualAuthoring({ question: q })}
              onQuestionsUpdated={() => {
                setQuestions(questionBankManager.getQuestions());
                setStats(questionBankManager.getMatrixStats());
                addToast('Đồng bộ ngân hàng đề', 'Dữ liệu câu hỏi đã được cập nhật thành công.', 'success');
              }}
              onNavigateToAutopilot={(prefillPrompt) => {
                if (prefillPrompt) setAutopilotPrefillPrompt(prefillPrompt);
                openAiStudioSubTab('AUTOPILOT');
              }}
            />
          ) : (
            <div className="space-y-4">
              {/* Consolidated 1-Row Search + Expandable Filter Panel */}
          <QuestionBankFilterBar
            isFocusMode={isFocusMode}
            questions={questions}
            filteredCount={filteredQuestions.length}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchInputRef={searchInputRef}
            filterRoundGroup={filterRoundGroup}
            onRoundGroupChange={setFilterRoundGroup}
            filterLevel={filterLevel}
            onLevelChange={setFilterLevel}
            filterTopic={filterTopic}
            onTopicChange={setFilterTopic}
            onManageCategoriesClick={() => openGovernanceSubTab('CATEGORIES')}
            filterTag={filterTag}
            onTagChange={setFilterTag}
            selectedTags={selectedTags}
            onTagsChange={setSelectedTags}
            tagMatchMode={tagMatchMode}
            onTagMatchModeChange={setTagMatchMode}
            onManageTagsClick={() => openGovernanceSubTab('TAGS')}
            filterStatus={filterStatus}
            onStatusChange={setFilterStatus}
            sortBy={sortBy}
            onSortChange={setSortBy}
            filterDomain={filterDomain}
            onDomainChange={setFilterDomain}
            filterSubCompetency={filterSubCompetency}
            onSubCompetencyChange={setFilterSubCompetency}
            filterMatrixStatus={filterMatrixStatus}
            onMatrixStatusChange={setFilterMatrixStatus}
            onOpenAddQuestionForSlot={(dKey, lvl) => {
              setFilterLevel(lvl);
              openManualAuthoring({
                initialDomain: dKey,
                initialLevel: lvl as CognitiveLevel
              });
            }}
            onNavigateToFullMatrix={() => openAnalyticsSubTab('MATRIX')}
            filterStage={filterStage}
            onStageChange={setFilterStage}
            onResetAllFilters={handleResetAllFilters}
          />

          {/* DEDICATED BULK ACTION TOOLBAR (Accessible whenever selection mode is active or questions are selected) */}
          {(isSelectionMode || selectedIds.size > 0) && filteredQuestions.length > 0 && (
            <BulkActionToolbar
              totalCount={questions.length}
              filteredCount={filteredQuestions.length}
              selectedCount={selectedIds.size}
              isAllSelected={selectedIds.size === filteredQuestions.length && filteredQuestions.length > 0}
              isSelectionMode={isSelectionMode}
              onToggleSelectionMode={handleToggleSelectionMode}
              onExitSelectionMode={handleExitSelectionMode}
              onToggleSelectAll={handleSelectAllVisible}
              onSelectAllFiltered={handleSelectAllFiltered}
              onClearSelection={handleClearSelection}
              onDeleteSelected={handleOpenBulkDeleteModal}
              onChangeCategory={handleOpenBulkCategoryModal}
              onBatchApprove={handleBatchApprove}
              onBatchRevert={handleBatchRevert}
              onBatchAutoTag={handleBatchAutoTag}
              onBatchAutoPilot={() => openAiStudioSubTab('AUTOPILOT')}
              onBatchDifficultySuggest={() => openOverviewSubTab('DIFFICULTY')}
              onDetectDuplicates={() => openQuestionsQuality('DUPLICATES')}
              onChangeStatus={handleBatchStatusChange}
              onExportSelected={handleExportSelected}
              onCompareSelected={() => setIsCompareModalOpen(true)}
              onInteractiveQuizPreview={() => {
                vibrateTap();
                soundFx.playClick();
                const selectedList = questions.filter(q => selectedIds.has(q.id));
                setInteractiveQuizQuestions(selectedList);
                setShowInteractiveQuizModal(true);
              }}
              onPrintSelected={() => openPublishHub('PRINT_A4')}
              currentRoundName={filterRoundGroup !== 'ALL' ? getRoundReindexInfo(filterRoundGroup)?.name : undefined}
              canApprove={true}
              canDelete={true}
            />
          )}

          {/* Unified Compact Control & Action Toolbar */}
          <QuestionBankControlToolbar
            viewMode={viewMode}
            onSwitchViewMode={handleSwitchViewMode}
            filteredCount={filteredQuestions.length}
            totalCount={questions.length}
            isSelectionMode={isSelectionMode}
            selectedCount={selectedIds.size}
            onToggleSelectionMode={handleToggleSelectionMode}
            isDragDropEnabled={isDragDropEnabled}
            onToggleDragDrop={handleToggleDragDrop}
            onExpandAllCompact={handleExpandAllCompact}
            onCollapseAllCompact={handleCollapseAllCompact}
            filterRoundGroup={filterRoundGroup}
            roundReindexInfo={filterRoundGroup !== 'ALL' ? getRoundReindexInfo(filterRoundGroup) : null}
            onReindexRound={handleReindexRound}
            hasActiveFilters={
              filteredQuestions.length !== questions.length ||
              Boolean(searchQuery) ||
              filterRoundGroup !== 'ALL' ||
              filterLevel !== 'ALL' ||
              filterStatus !== 'ALL'
            }
            onResetAllFilters={handleResetAllFilters}
          />

          {/* Questions Grid / List (Compact Table OR Detailed Cards) */}
          {filteredQuestions.length === 0 ? (
            <QuestionBankEmptyState
              filterRoundGroup={filterRoundGroup}
              filterTopic={filterTopic}
              filterDomain={filterDomain}
              filterSubCompetency={filterSubCompetency}
              filterMatrixStatus={filterMatrixStatus}
              filterStage={filterStage}
              filterLevel={filterLevel}
              searchQuery={searchQuery}
              totalQuestionsCount={questions.length}
              onAddQuestion={() => {
                openManualAuthoring({
                  initialRound: filterRoundGroup !== 'ALL' ? filterRoundGroup : undefined,
                  initialDomain: filterDomain !== 'ALL' ? filterDomain : undefined,
                  initialLevel: filterLevel !== 'ALL' ? (filterLevel as CognitiveLevel) : undefined
                });
              }}
              onOpenAIStudio={() => {
                vibrateTap();
                soundFx.playClick();
                setActiveTab('AI_STUDIO');
              }}
              onImportExcel={() => {
                openAiStudioSubTab('EXCEL_IMPORT');
              }}
              onScanCamera={() => openImportHub('SCANNER')}
              onResetFilters={handleResetAllFilters}
            />
          ) : viewMode === 'heatmap' ? (
            /* HEATMAP COVERAGE MATRIX VIEW */
            <BtiQuestionCoverageHeatmapView
              questions={questions}
              onFilterMatrixCell={(domain, level, category) => {
                vibrateTap();
                soundFx.playClick();
                if (category) {
                  setFilterTopic(category);
                } else if (domain) {
                  setFilterDomain(domain);
                }
                if (level) {
                  setFilterLevel(level);
                }
                setViewMode('compact');
                addToast('Đã lọc câu hỏi theo ô ma trận', `Đang hiển thị các câu hỏi thuộc ô ${domain || category} - ${level}`, 'info');
              }}
              onOpenAddQuestion={(prefill) => {
                openManualAuthoring({
                  initialDomain: prefill.domain,
                  initialLevel: prefill.level as CognitiveLevel | undefined
                });
              }}
              onNavigateToAIStudio={(prefill) => {
                vibrateTap();
                soundFx.playClick();
                if (prefill.domain) setFilterDomain(prefill.domain);
                if (prefill.level) setFilterLevel(prefill.level);
                setActiveTab('AI_STUDIO');
              }}
              onSwitchToListView={() => handleSwitchViewMode('compact')}
              currentFilterDomain={filterDomain}
              currentFilterLevel={filterLevel}
            />
          ) : viewMode === 'compact' ? (
            /* COMPACT HIGH-DENSITY TABLE VIEW */
            <QuestionCompactTableView
              questions={filteredQuestions}
              selectedIds={selectedIds}
              expandedCompactIds={expandedCompactIds}
              isSelectionMode={isSelectionMode}
              isDragDropEnabled={isDragDropEnabled}
              draggedId={draggedId}
              dragOverId={dragOverId}
              copiedId={copiedId}
              searchQuery={searchQuery}
              selectedTags={selectedTags}
              getQuestionRoundGroup={getQuestionRoundGroup}
              onSelectAllVisible={handleSelectAllVisible}
              onToggleSelect={handleToggleSelect}
              onToggleExpandCompact={handleToggleExpandCompact}
              onCopyId={handleCopyId}
              onFilterLevel={(lvl) => setFilterLevel(lvl)}
              onToggleTagFilter={(tag) => {
                vibrateTap();
                soundFx.playClick();
                setSelectedTags((prev) =>
                  prev.includes(tag) ? prev.filter((st) => st !== tag) : [...prev, tag]
                );
              }}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onSmartTag={(q) => {
                setSmartTaggingTargetQuestion(q);
                setSmartTaggingSelectedQuestions([q]);
                openGovernanceSubTab('SMART_TAGGING');
              }}
              onOpenAiAudit={(q) => openQuestionHub(q, 'AI_AUDIT')}
              onOpenQuickReview={(q) => openQuestionHub(q, 'REVIEW')}
              onOpenPreview={(q) => openQuestionHub(q, 'PREVIEW')}
              onEditQuestion={(q) => openManualAuthoring({ question: q })}
              onOpenHistory={(q) => openQuestionHub(q, 'HISTORY')}
            />
          ) : (
            /* DETAILED CARDS VIEW (2 Columns Layout) */
            <QuestionDetailedCardGridView
              questions={filteredQuestions}
              selectedIds={selectedIds}
              isSelectionMode={isSelectionMode}
              isDragDropEnabled={isDragDropEnabled}
              draggedId={draggedId}
              dragOverId={dragOverId}
              copiedId={copiedId}
              searchQuery={searchQuery}
              selectedTags={selectedTags}
              getQuestionRoundGroup={getQuestionRoundGroup}
              onToggleSelect={handleToggleSelect}
              onCopyId={handleCopyId}
              onFilterLevel={(lvl) => setFilterLevel(lvl)}
              onToggleTagFilter={(tag) => {
                vibrateTap();
                soundFx.playClick();
                setSelectedTags((prev) =>
                  prev.includes(tag) ? prev.filter((st) => st !== tag) : [...prev, tag]
                );
              }}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onSmartTag={(q) => {
                setSmartTaggingTargetQuestion(q);
                setSmartTaggingSelectedQuestions([q]);
                openGovernanceSubTab('SMART_TAGGING');
              }}
              onOpenAiAudit={(q) => openQuestionHub(q, 'AI_AUDIT')}
              onOpenQuickReview={(q) => openQuestionHub(q, 'REVIEW')}
              onOpenPreview={(q) => openQuestionHub(q, 'PREVIEW')}
              onEditQuestion={(q) => openManualAuthoring({ question: q })}
              onOpenHistory={(q) => openQuestionHub(q, 'HISTORY')}
              onPopulateSampleVcnv={handlePopulateSampleVcnv}
            />
          )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SOẠN ĐỀ & TRỢ LÝ AI (Soạn Thủ Công [mặc định] + AutoPilot + Kịch Bản + Excel + NotebookLM + Gemini Tools) */}
      {visitedTabs.has('AI_STUDIO') && (
        <div className={activeTab === 'AI_STUDIO' ? 'block' : 'hidden'}>
          <AIQuestionStudio
            defaultMode={aiStudioMode}
            modeTriggerNonce={aiStudioTriggerNonce}
            onModeChange={(mode) => {
              setInternalAiStudioTab(mode);
              onAiStudioSubTabChange?.(mode);
            }}
            defaultToolTab={geminiToolTab}
            toolTabTriggerNonce={geminiToolTriggerNonce}
            onToolTabChange={(tool) => {
              setInternalGeminiToolTab(tool);
              onGeminiToolTabChange?.(tool);
            }}
            autopilotInitialPrompt={autopilotPrefillPrompt}
            onConsumeAutopilotPrompt={() => setAutopilotPrefillPrompt(null)}
            onAutopilotSuccessAdded={(count) => {
              setQuestions(questionBankManager.getQuestions());
              setStats(questionBankManager.getMatrixStats());
              addToast('Hoàn tất thêm đề thi', `Đã thêm thành công ${count} câu hỏi vào ngân hàng đề BTI 2026.`, 'success');
            }}
            onShowToast={(title, msg, type) => addToast(title, msg, type)}
            onNavigateToQuestions={() => openQuestionsView('REPOSITORY')}
            onOpenGeminiStudio={
              onOpenGeminiStudio ||
              ((tab) => {
                setInternalGeminiToolTab(tab || 'CHAT');
                setInternalGeminiToolTriggerNonce((prev) => prev + 1);
                openAiStudioSubTab('TOOLS');
              })
            }
            onOpenAuthoringSuite={onOpenAuthoringSuite}
            onOpenImportHub={(tab) => openImportHub(tab || 'EXCEL_TEXT')}
            onExcelImportComplete={() => {
              setQuestions(questionBankManager.getQuestions());
              setStats(questionBankManager.getMatrixStats());
              addToast('Nhập Excel hoàn tất', 'Dữ liệu câu hỏi từ bảng tính Excel đã được đồng bộ vào ngân hàng.', 'success');
            }}
            onQuestionCreated={() => {
              setQuestions(questionBankManager.getQuestions());
              setStats(questionBankManager.getMatrixStats());
              addToast('Đã thêm câu hỏi mới', 'Câu hỏi mới đã được lưu thành công vào ngân hàng đề.', 'add');
            }}
            authoringQuestion={authoringQuestion}
            authoringInitialRound={authoringInitialRound}
            authoringInitialDomain={authoringInitialDomain}
            authoringInitialLevel={authoringInitialLevel}
            authoringDefaultTab={authoringDefaultTab}
            authoringSessionNonce={authoringSessionNonce}
            authoringReturnLabel={authoringReturnTab?.label || null}
            onCancelAuthoringReturn={handleCancelAuthoringReturn}
            onClearAuthoringTarget={() => setAuthoringQuestion(null)}
            isActiveMainTab={activeTab === 'AI_STUDIO'}
            onQuestionSaved={(savedQuestion, wasEdit) => {
              if (wasEdit) {
                notifyEditQuestion(savedQuestion.id, savedQuestion.question_text);
              } else {
                notifyAddQuestion(savedQuestion.id, savedQuestion.question_text);
              }
              setQuestions(questionBankManager.getQuestions());
              setStats(questionBankManager.getMatrixStats());
            }}
          />
        </div>
      )}

      {/* TAB 4: ĐÓNG GÓI & THI THỬ */}
      {visitedTabs.has('PACKAGING') && (
        <div className={activeTab === 'PACKAGING' ? 'block' : 'hidden'}>
          <ExamPackagingHubPage
            defaultSubTab={packagingTab}
            subTabTriggerNonce={packagingTriggerNonce}
            onSubTabChange={(sub) => {
              setInternalPackagingTab(sub);
              onPackagingSubTabChange?.(sub);
            }}
            questions={questions}
            filteredQuestions={filteredQuestions}
            selectedQuestions={questions.filter(q => selectedIds.has(q.id))}
            filteredCount={filteredQuestions.length}
            selectedCount={selectedIds.size}
            onOpenPublishHub={(tab) => openPublishHub(tab)}
            onQuestionsUpdated={() => {
              setQuestions(questionBankManager.getQuestions());
              setStats(questionBankManager.getMatrixStats());
              addToast('Đồng bộ ngân hàng đề', 'Dữ liệu ngân hàng câu hỏi đã được cập nhật thành công.', 'success');
            }}
            onExamCreated={(exam) => {
              addToast(
                'Đã tạo đề thi thử AI thành công',
                `Bộ đề "${exam.title}" (${exam.totalQuestions} câu) đã được tạo với tỷ lệ phân hóa cân bằng.`,
                'success'
              );
            }}
            onNavigateToAutopilot={(prefillPrompt) => {
              if (prefillPrompt) setAutopilotPrefillPrompt(prefillPrompt);
              openAiStudioSubTab('AUTOPILOT');
            }}
            onExitPractice={() => openOverviewSubTab('SUMMARY')}
            onShowToast={(title, msg, type) => addToast(title, msg, type)}
          />
        </div>
      )}

      {/* TAB 5: QUẢN TRỊ & HỌC LIỆU */}
      {visitedTabs.has('GOVERNANCE') && (
        <div className={activeTab === 'GOVERNANCE' ? 'block' : 'hidden'}>
          <GovernanceResourcesHubPage
            defaultSubTab={governanceTab}
            subTabTriggerNonce={governanceTriggerNonce}
            onSubTabChange={(sub) => {
              setInternalGovernanceTab(sub);
              onGovernanceSubTabChange?.(sub);
            }}
            questions={questions}
            smartTagTargetQuestion={smartTaggingTargetQuestion}
            smartTagSelectedQuestions={smartTaggingSelectedQuestions}
            onQuestionsUpdated={() => {
              setQuestions(questionBankManager.getQuestions());
              setStats(questionBankManager.getMatrixStats());
              addToast('Đồng bộ ngân hàng đề', 'Dữ liệu ngân hàng câu hỏi đã được cập nhật thành công.', 'success');
            }}
            onShowToast={(title, msg, type) => addToast(title, msg, type)}
            onSelectLegalDocForAI={() => openAiStudioSubTab('GENERATOR')}
            onUserChanged={onUserChanged}
            onLogout={onAdminLogout}
          />
        </div>
      )}

      {/* Unified Publish & Print Hub Modal (Print A4 + Export Word/HTML/JSON) */}
      {publishHubTab && (
        <QuestionPublishExportHubModal
          isOpen={true}
          onClose={() => setPublishHubTab(null)}
          allQuestions={questions}
          filteredQuestions={filteredQuestions}
          selectedQuestions={questions.filter(q => selectedIds.has(q.id))}
          defaultTab={publishHubTab}
          filterContextLabel={filterContextLabel}
          onToast={(title, msg, type) => addToast(title, msg, type)}
        />
      )}

      {/* Unified Import Hub Modal (Excel/Text + AI Generator + Camera/OCR + Google Drive) */}
      {importHubTab && (
        <QuestionImportHubModal
          isOpen={true}
          onClose={() => setImportHubTab(null)}
          initialTab={importHubTab}
          onImportSuccess={(count) => {
            notifyBulkImport(count);
            setQuestions(questionBankManager.getQuestions());
            setStats(questionBankManager.getMatrixStats());
          }}
        />
      )}

      {/* Bulk Category / Round Change Modal */}
      <QuestionCompareModal
        isOpen={isCompareModalOpen}
        onClose={() => setIsCompareModalOpen(false)}
        questions={selectedIds.size === 2 ? [
          questionBankManager.getQuestionById(Array.from(selectedIds)[0])!,
          questionBankManager.getQuestionById(Array.from(selectedIds)[1])!
        ] : [null as any, null as any]}
      />

      {showBulkCategoryModal && (
        <BulkCategoryChangeModal
          isOpen={showBulkCategoryModal}
          onClose={() => setShowBulkCategoryModal(false)}
          selectedQuestionIds={Array.from(selectedIds)}
          questions={questions}
          onSuccess={(updatedCount) => {
            setSelectedIds(new Set());
            notifyBulkUpdate(updatedCount);
            setQuestions(questionBankManager.getQuestions());
            setStats(questionBankManager.getMatrixStats());
          }}
        />
      )}

      {/* Unified Question Detail Hub Modal (Preview, Review, AI Audit, History) */}
      {(() => {
        const activeHubQuestion =
          (showQualityReviewModal ? selectedQualityReviewQuestion : null) ||
          quickReviewQuestion ||
          historyQuestion ||
          previewQuestion;
        const activeHubTab: QuestionDetailHubTab =
          showQualityReviewModal && selectedQualityReviewQuestion
            ? 'AI_AUDIT'
            : quickReviewQuestion
              ? 'REVIEW'
              : historyQuestion
                ? 'HISTORY'
                : 'PREVIEW';
        return (
          <QuestionDetailHubModal
            isOpen={Boolean(activeHubQuestion)}
            question={activeHubQuestion}
            initialTab={activeHubTab}
            onClose={() => {
              setPreviewQuestion(null);
              setQuickReviewQuestion(null);
              setHistoryQuestion(null);
              setShowQualityReviewModal(false);
              setSelectedQualityReviewQuestion(null);
            }}
            onEdit={(q) => {
              setPreviewQuestion(null);
              setQuickReviewQuestion(null);
              setHistoryQuestion(null);
              setShowQualityReviewModal(false);
              setSelectedQualityReviewQuestion(null);
              openManualAuthoring({ question: q });
            }}
            onReviewSaved={(updatedQ, status) => {
              setQuestions(questionBankManager.getQuestions());
              setStats(questionBankManager.getMatrixStats());
              setQuickReviewQuestion(updatedQ);
              addToast(
                'Review nhanh thành công',
                `Câu hỏi ${updatedQ.id} đã chuyển trạng thái [${getStatusInfo(status).label}] và lưu trực tiếp vào Firestore.`,
                'success'
              );
            }}
            onQuestionUpdated={(updatedQ) => {
              setQuestions(questionBankManager.getQuestions());
              setStats(questionBankManager.getMatrixStats());
              setSelectedQualityReviewQuestion(updatedQ);
            }}
            onRevertSuccess={(updatedQ) => {
              setQuestions(questionBankManager.getQuestions());
              setStats(questionBankManager.getMatrixStats());
              setHistoryQuestion(updatedQ);
              addToast('Đã khôi phục phiên bản', `Câu hỏi ${updatedQ.id} đã được khôi phục thành công.`, 'success');
            }}
            onShowToast={(title, msg, type) => {
              addToast(title, msg, (type as any) || 'success');
            }}
          />
        );
      })()}

      {/* Bulk Delete Confirm Modal */}
      {showBulkDeleteModal && (
        <BulkDeleteConfirmModal
          isOpen={showBulkDeleteModal}
          onClose={() => setShowBulkDeleteModal(false)}
          onConfirm={handleConfirmBulkDelete}
          selectedQuestions={questions.filter(q => selectedIds.has(q.id))}
        />
      )}

      {/* Quick BTI Competency Matrix Popup */}
      <BtiCompetencyMatrixQuickPopup
        isOpen={showBtiMatrixQuickPopup}
        onClose={() => setShowBtiMatrixQuickPopup(false)}
        questions={questions}
        onOpenAddQuestionForSlot={(dKey, level) => {
          setShowBtiMatrixQuickPopup(false);
          setFilterLevel(level);
          openManualAuthoring({
            initialDomain: dKey,
            initialLevel: level as CognitiveLevel
          });
        }}
        onFilterQuestions={(domain, level) => {
          setFilterDomain(domain);
          setFilterLevel(level);
          setFilterSubCompetency('ALL');
          setFilterMatrixStatus('ALL');
          setActiveTab('QUESTIONS');
        }}
        onNavigateToFullMatrix={() => openAnalyticsSubTab('MATRIX')}
      />



      {/* Feature: Interactive Quiz Preview Simulator Modal */}
      {showInteractiveQuizModal && (
        <InteractiveQuizPreviewModal
          isOpen={showInteractiveQuizModal}
          initialQuestions={interactiveQuizQuestions}
          allAvailableQuestions={filteredQuestions}
          filterContextLabel={filterContextLabel}
          onClose={() => {
            setShowInteractiveQuizModal(false);
            setInteractiveQuizQuestions([]);
          }}
        />
      )}

      {/* Feature 3: Interactive Cyber Safety Simulator Modal */}
      {showSimulatorModal && (
        <InteractiveScenarioSimulatorModal
          isOpen={showSimulatorModal}
          onClose={() => setShowSimulatorModal(false)}
        />
      )}

      {/* Feature 4: BTI Digital Certificate Modal */}
      {showCertificateModal && (
        <BtiDigitalCertificateModal
          isOpen={showCertificateModal}
          onClose={() => setShowCertificateModal(false)}
        />
      )}

      {/* Mobile Compact Bottom Navigation Bar (5 concise workflow stages) */}
      <nav
        aria-label="Thanh điều hướng di động"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 h-12 bg-[#0c031d]/95 backdrop-blur-xl border-t border-white/10 px-1.5 flex items-center justify-around"
      >
        <button
          type="button"
          onClick={() => openOverviewSubTab('SUMMARY')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-1.5 rounded-[4px] transition cursor-pointer ${
            activeTab === 'OVERVIEW' ? 'text-[#F7CAC9] font-semibold' : 'text-[#B6A6D8]/80 hover:text-white'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span className="text-[10px] leading-tight">Phân tích</span>
        </button>

        <button
          type="button"
          onClick={() => openQuestionsView('REPOSITORY')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-1.5 rounded-[4px] relative transition cursor-pointer ${
            activeTab === 'QUESTIONS' ? 'text-[#F7CAC9] font-semibold' : 'text-[#B6A6D8]/80 hover:text-white'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span className="text-[10px] leading-tight">Kho đề</span>
          {pendingModerationCount > 0 && (
            <span className="absolute top-0.5 right-0.5 font-mono tabular-nums text-[9px] font-bold text-amber-300">
              {pendingModerationCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => openAiStudioSubTab('GENERATOR')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-1.5 rounded-[4px] transition cursor-pointer ${
            activeTab === 'AI_STUDIO' ? 'text-[#F7CAC9] font-semibold' : 'text-[#B6A6D8]/80 hover:text-white'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span className="text-[10px] leading-tight">Soạn đề</span>
        </button>

        <button
          type="button"
          onClick={() => openPackagingSubTab('EXAM_GENERATOR')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-1.5 rounded-[4px] transition cursor-pointer ${
            activeTab === 'PACKAGING' ? 'text-[#F7CAC9] font-semibold' : 'text-[#B6A6D8]/80 hover:text-white'
          }`}
        >
          <PackageCheck className="w-4 h-4" />
          <span className="text-[10px] leading-tight">Đóng gói</span>
        </button>

        <button
          type="button"
          onClick={() => openGovernanceSubTab('CATEGORIES')}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 px-1.5 rounded-[4px] transition cursor-pointer ${
            activeTab === 'GOVERNANCE' ? 'text-[#F7CAC9] font-semibold' : 'text-[#B6A6D8]/80 hover:text-white'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span className="text-[10px] leading-tight">Quản trị</span>
        </button>
      </nav>

      {/* Reindex Round Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(pendingReindexGroup)}
        onClose={() => setPendingReindexGroup(null)}
        onConfirm={handleConfirmReindexRound}
        tone="warning"
        title="Đánh lại mã câu hỏi theo chuẩn"
        description={(() => {
          const info = pendingReindexGroup ? getRoundReindexInfo(pendingReindexGroup) : null;
          return info
            ? `Bạn có chắc muốn đánh lại mã toàn bộ câu hỏi ${info.name} theo chuẩn (${info.example})?`
            : 'Bạn có chắc muốn đánh lại mã câu hỏi theo chuẩn?';
        })()}
        confirmLabel="Đánh lại mã"
        cancelLabel="Hủy"
      />

      {/* Question Bank Toast Notifications Container */}
      <QuestionBankToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
  );
};
