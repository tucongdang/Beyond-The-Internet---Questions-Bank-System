import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Loader2,
  Plus,
  RefreshCw,
  Redo2,
  RotateCcw,
  Save,
  Scale,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  Undo2,
  Upload,
  Users,
  Wand2,
  WifiOff,
  X,
  Zap,
  AlertCircle,
  AlertTriangle
} from 'lucide-react';
import {
  CognitiveLevel,
  CompetitionStage,
  DigitalCompetencyDomainKey,
  QuestionItem,
  QuestionRoundFormat,
  QuestionTranslation,
  RoundType
} from '../../types';
import {
  BTI_ROUND_GROUPS,
  BtiRoundGroupKey,
  COGNITIVE_LEVELS,
  COMPETITION_STAGES,
  DIGITAL_COMPETENCY_DOMAINS,
  QUESTION_ROUND_FORMATS,
  getActiveFormatsForRoundGroup,
  getRoundGroupByFormat,
  getRoundGroupsForStage
} from '../../data/digitalCompetencyData';
import { questionBankManager } from '../../services/questionBankManager';
import { useUndoRedo } from '../../hooks/useUndoRedo';
import { soundFx } from '../../services/audioEffects';
import { vibrateError, vibrateSuccess, vibrateTap, vibrateWarning } from '../../utils/hapticUtils';
import { notifyApp } from './QuestionBankToast';
import { ResponsiveModal } from '../ui/ResponsiveModal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { QuestionDraft, questionDraftService } from '../../services/questionDraftService';
import { AutoTagResult, extractLocalRuleClassification, generateAutoTagsWithAI, mergeTagsList } from '../../services/aiAutoTaggingService';
import { DifficultySuggestionResult, difficultySuggestionService } from '../../services/difficultySuggestionService';
import { GooglePickerTriggerButton } from '../common/GooglePickerTriggerButton';
import { googlePickerService } from '../../services/googlePickerService';
import {
  authoringAssistantService,
  BalanceAuditResult,
  DistractorResult,
  LegalGroundingResult,
  SmartRubricResult,
  TwinVariantItem
} from '../../services/authoringAssistantService';
import { checkContentCompliance } from '../../utils/vnLawCompliance';
import { SUPPORTED_TRANSLATION_LANGUAGES, translationService } from '../../services/translationService';

export type QuestionEditorTab = 'MATRIX' | 'CONTENT' | 'LEGAL' | 'MEDIA';

const normalizeCorrectKeyForFormat = (
  fmt: QuestionRoundFormat,
  rType: RoundType,
  currentKey: string,
  optCount: number
): string => {
  const trimmed = (currentKey || '').trim().toUpperCase();
  const isMcq4 =
    rType === 'MULTIPLE_CHOICE' ||
    fmt === 'BGD_MULTIPLE_CHOICE' ||
    fmt === 'KD_TRAC_NGHIEM_ABCD' ||
    fmt === 'VD_AID_4';
  const isElim6 = rType === 'ELIMINATION_6' || fmt === 'TT_TRAC_NGHIEM_6';
  const isSeq = rType === 'SEQUENCING' || fmt === 'TT_SAP_XEP';
  const isTf2 = rType === 'TRUE_FALSE';
  const isTf4 = rType === 'TRUE_FALSE_4' || fmt === 'BGD_TRUE_FALSE_4' || fmt === 'VD_TRUE_FALSE_4';

  if (isMcq4) {
    return ['A', 'B', 'C', 'D'].includes(trimmed) ? trimmed : 'A';
  }
  if (isElim6) {
    return ['A', 'B', 'C', 'D', 'E', 'F'].includes(trimmed) ? trimmed : 'A';
  }
  if (isSeq) {
    return /^[A-F](-[A-F])+$/.test(trimmed)
      ? trimmed
      : ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, Math.min(6, Math.max(4, optCount))).join('-');
  }
  if (isTf2) {
    return trimmed === 'A' || trimmed === 'B' ? trimmed : 'A';
  }
  if (isTf4) {
    return trimmed;
  }
  if (/^[A-F]$/.test(trimmed) || /^[A-F](-[A-F])+$/.test(trimmed)) {
    return '';
  }
  return currentKey;
};

const DOMAIN_SUGGESTED_TOPICS: Record<string, string[]> = {
  MIEN_1: [
    'Phân biệt tin giả (Fake news) mạo danh cơ quan nhà nước',
    'Kỹ năng tìm kiếm tài liệu chuẩn học thuật',
    'Nhận diện thông tin lừa đảo trên mạng xã hội',
    'Xác thực nguồn gốc hình ảnh bằng công cụ số'
  ],
  MIEN_2: [
    'Bạo lực mạng (Cyberbullying) chốn học đường',
    'Quy tắc ứng xử văn minh trong nhóm chat lớp học',
    'Tác hại của phát ngôn thù ghét trên mạng xã hội',
    'Bảo vệ hình ảnh cá nhân khi chia sẻ trực tuyến'
  ],
  MIEN_3: [
    'Nhận diện Deepfake audio lừa đảo mượn tiền',
    'Liêm chính học thuật & GenAI trong nhà trường',
    'Bản quyền sở hữu trí tuệ sản phẩm AI tạo sinh',
    'Rủi ro pháp lý khi chế ảnh, meme người khác'
  ],
  MIEN_4: [
    'Bảo vệ dữ liệu cá nhân Luật 91/2025/QH15',
    'Phishing & Lừa đảo OTP ngân hàng trực tuyến',
    'Cài đặt bảo mật 2 lớp (2FA) chống chiếm đoạt tài khoản',
    'Phòng chống mã độc tống tiền (Ransomware)'
  ],
  MIEN_5: [
    'Cân bằng thời gian sử dụng thiết bị số (Screen time)',
    'Tác động của ánh sáng xanh đến giấc ngủ và thị lực',
    'Phòng tránh nghiện game online và mạng xã hội',
    'An toàn sức khỏe thể chất khi học trực tuyến'
  ],
  MIEN_6: [
    'Định hướng nghề nghiệp số thời đại AI',
    'Kỹ năng học tập suốt đời trên nền tảng số',
    'Dấu chân số & xây dựng thương hiệu cá nhân tích cực',
    'Giải quyết vấn đề bằng ứng dụng công nghệ an toàn'
  ]
};

export interface AiTopicPrefill {
  topic: string;
  legalReference?: string;
  docId?: string;
  nonce: number;
}

export interface UnifiedQuestionAuthoringViewProps {
  questionToEdit?: QuestionItem | null;
  initialRoundGroup?: BtiRoundGroupKey;
  initialDomain?: string;
  initialCognitiveLevel?: CognitiveLevel;
  defaultTab?: QuestionEditorTab;
  sessionNonce?: number;
  returnLabel?: string | null;
  onCancelReturn?: () => void;
  onSaved?: (savedQuestion: QuestionItem) => void;
  onClearEditTarget?: () => void;
  aiTopicPrefill?: AiTopicPrefill | null;
  onConsumeAiPrefill?: () => void;
  isActiveView?: boolean;
  onOpenBulkGenerator?: () => void;
}

export const UnifiedQuestionAuthoringView: React.FC<UnifiedQuestionAuthoringViewProps> = ({
  questionToEdit = null,
  initialRoundGroup,
  initialDomain,
  initialCognitiveLevel,
  defaultTab,
  sessionNonce = 0,
  returnLabel = null,
  onCancelReturn,
  onSaved,
  onClearEditTarget,
  aiTopicPrefill = null,
  onConsumeAiPrefill,
  isActiveView = true,
  onOpenBulkGenerator
}) => {
  const documents = questionBankManager.getDocuments();

  // Basic info
  const [questionId, setQuestionId] = useState<string>('');
  const [stage, setStage] = useState<CompetitionStage>('BAN_KET_1');
  const [roundGroup, setRoundGroup] = useState<BtiRoundGroupKey>('KHOI_DONG');
  const [roundFormat, setRoundFormat] = useState<QuestionRoundFormat>('KD_DIEN_CHO_TRONG');
  const [roundName, setRoundName] = useState<string>('Vòng 1: Khởi động (Lượt riêng)');
  const [roundType, setRoundType] = useState<RoundType>('SHORT_ANSWER');
  const [timeLimit, setTimeLimit] = useState<number>(5);
  const [points, setPoints] = useState<number>(10);
  const [kdTurn, setKdTurn] = useState<'RIENG' | 'CHUNG'>('RIENG');

  // Digital Competency & Taxonomy states
  const [domain, setDomain] = useState<DigitalCompetencyDomainKey>(
    (initialDomain && initialDomain !== 'ALL' ? (initialDomain as DigitalCompetencyDomainKey) : 'MIEN_4')
  );
  const [subCompetency, setSubCompetency] = useState<string>('4.2');
  const [cognitiveLevel, setCognitiveLevel] = useState<CognitiveLevel>(initialCognitiveLevel || 'THONG_HIEU');
  const [customCategoryInput, setCustomCategoryInput] = useState<string>('Tư duy Logic');
  const [legalReference, setLegalReference] = useState<string>('Nghị định 13/2023/NĐ-CP Điều 9');
  const [tagsInput, setTagsInput] = useState<string>('an_toan_so, quyen_rieng_tu');

  // VCNV obstacle image
  const [vcnvImage, setVcnvImage] = useState<string>('');

  // Question content
  const [questionText, setQuestionText] = useState<string>('');
  const [explanation, setExplanation] = useState<string>('');

  // Active Editor Sub-Tab (New question starts at Step 1: MATRIX; editing starts at Step 2: CONTENT)
  const resolvedDefaultTab: QuestionEditorTab = defaultTab ?? (questionToEdit ? 'CONTENT' : 'MATRIX');
  const [activeEditorTab, setActiveEditorTab] = useState<QuestionEditorTab>(resolvedDefaultTab);

  useEffect(() => {
    setActiveEditorTab(defaultTab ?? (questionToEdit ? 'CONTENT' : 'MATRIX'));
  }, [defaultTab, questionToEdit, sessionNonce]);

  // Live Matrix Statistics & Deficit Calculator
  const liveMatrixStats = useMemo(() => {
    try {
      return questionBankManager.getMatrixStats();
    } catch {
      return null;
    }
  }, [sessionNonce, domain, cognitiveLevel, questionToEdit]);

  const currentCellCount = liveMatrixStats?.matrix2D?.[domain]?.[cognitiveLevel] ?? 0;
  const isCurrentCellDeficit = currentCellCount < 3;

  // VN Law 2026 Compliance, AI Disclosure & Multi-language Translation
  const [translations, setTranslations] = useState<Record<string, QuestionTranslation>>(
    () => questionToEdit?.translations || {}
  );
  const [selectedTransLang, setSelectedTransLang] = useState<string>('en');
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [isAiAssisted, setIsAiAssisted] = useState<boolean>(
    () => Boolean(questionToEdit?.ai_disclosure?.isAiAssisted)
  );

  // Media
  const [mediaType, setMediaType] = useState<'NONE' | 'IMAGE' | 'VIDEO' | 'AUDIO'>('NONE');
  const [mediaUrl, setMediaUrl] = useState<string>('');

  // Option states
  const [optionCount, setOptionCount] = useState<number>(4);
  const [optionA, setOptionA] = useState<string>('');
  const [optionB, setOptionB] = useState<string>('');
  const [optionC, setOptionC] = useState<string>('');
  const [optionD, setOptionD] = useState<string>('');
  const [optionE, setOptionE] = useState<string>('');
  const [optionF, setOptionF] = useState<string>('');
  const [correctKey, setCorrectKey] = useState<string>('A');

  // TRUE_FALSE_4 items state
  const [tfItems, setTfItems] = useState([
    { key: 'a', text: '', isCorrect: true },
    { key: 'b', text: '', isCorrect: false },
    { key: 'c', text: '', isCorrect: false },
    { key: 'd', text: '', isCorrect: true }
  ]);

  const countLetters = (str: string = '') => str.replace(/\s+/g, '').length;

  // VCNV 7-row states
  const [vcnvRiskQuestion, setVcnvRiskQuestion] = useState('');
  const [vcnvRiskAnswer, setVcnvRiskAnswer] = useState('');
  const [vcnvClue1, setVcnvClue1] = useState('');
  const [vcnvAns1, setVcnvAns1] = useState('');
  const [vcnvClue2, setVcnvClue2] = useState('');
  const [vcnvAns2, setVcnvAns2] = useState('');
  const [vcnvClue3, setVcnvClue3] = useState('');
  const [vcnvAns3, setVcnvAns3] = useState('');
  const [vcnvClue4, setVcnvClue4] = useState('');
  const [vcnvAns4, setVcnvAns4] = useState('');
  const [vcnvCenter, setVcnvCenter] = useState('');
  const [vcnvCenterAns, setVcnvCenterAns] = useState('');

  // Similarity check state
  const [similarQuestions, setSimilarQuestions] = useState<{ question: QuestionItem; score: number }[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (questionText.trim().length >= 16) {
        try {
          const dupes = questionBankManager.findDuplicateQuestions(questionText.trim(), questionToEdit?.id);
          setSimilarQuestions(
            dupes.slice(0, 3).map((q) => ({ question: q, score: 0.85 }))
          );
        } catch {
          setSimilarQuestions([]);
        }
      } else {
        setSimilarQuestions([]);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [questionText, questionToEdit?.id]);

  // Real-time Difficulty Suggestion
  const [diffSuggestion, setDiffSuggestion] = useState<DifficultySuggestionResult | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (questionText && questionText.trim().length >= 8) {
        const optionsMap: Record<string, string> = {};
        if (optionA) optionsMap.A = optionA;
        if (optionB) optionsMap.B = optionB;
        if (optionC) optionsMap.C = optionC;
        if (optionD) optionsMap.D = optionD;

        const res = difficultySuggestionService.suggestDifficulty({
          id: questionId,
          question_text: questionText,
          explanation,
          options: optionsMap,
          cognitive_level: cognitiveLevel
        });
        setDiffSuggestion(res);
      } else {
        setDiffSuggestion(null);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [questionText, explanation, optionA, optionB, optionC, optionD, cognitiveLevel, questionId]);

  // Tags & AI Auto-Tagging
  const [isTagsExpanded, setIsTagsExpanded] = useState<boolean>(false);
  const [isGeneratingAutoTags, setIsGeneratingAutoTags] = useState<boolean>(false);
  const [aiClassificationResult, setAiClassificationResult] = useState<AutoTagResult | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (questionText && questionText.trim().length >= 12 && !aiClassificationResult) {
        const localSuggested = extractLocalRuleClassification({
          questionText,
          options: { A: optionA, B: optionB, C: optionC, D: optionD },
          explanation,
          legalReference,
          domain,
          cognitiveLevel,
          existingTags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean)
        });
        if (localSuggested && (localSuggested.suggestedTags.length > 0 || localSuggested.suggestedSubject)) {
          setAiClassificationResult(localSuggested);
        }
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [questionText, explanation, optionA, optionB, optionC, optionD, legalReference, domain, cognitiveLevel, tagsInput, aiClassificationResult]);

  // Authoring Assistant Engines (Distractors, Rubric, Legal, Balance Audit, Twin Variants)
  const [isGeneratingDistractors, setIsGeneratingDistractors] = useState<boolean>(false);
  const [distractorResult, setDistractorResult] = useState<DistractorResult | null>(null);

  const [isExpandingExplanation, setIsExpandingExplanation] = useState<boolean>(false);
  const [smartRubricResult, setSmartRubricResult] = useState<SmartRubricResult | null>(null);

  const [isGroundingLegal, setIsGroundingLegal] = useState<boolean>(false);
  const [legalGroundingResult, setLegalGroundingResult] = useState<LegalGroundingResult | null>(null);

  const [isAuditingBalance, setIsAuditingBalance] = useState<boolean>(false);
  const [balanceAuditResult, setBalanceAuditResult] = useState<BalanceAuditResult | null>(null);
  const [showBalanceModal, setShowBalanceModal] = useState<boolean>(false);

  const [isGeneratingTwins, setIsGeneratingTwins] = useState<boolean>(false);
  const [twinVariantsList, setTwinVariantsList] = useState<TwinVariantItem[]>([]);
  const [showTwinModal, setShowTwinModal] = useState<boolean>(false);

  // Collapsible AI Assistant Drawer State (STRICTLY COLLAPSED BY DEFAULT)
  const [isAiPanelOpen, setIsAiPanelOpen] = useState<boolean>(false);
  const [aiTopic, setAiTopic] = useState<string>('');
  const [aiSelectedDocId, setAiSelectedDocId] = useState<string>(documents[0]?.id || '');
  const [aiUseSearchGrounding, setAiUseSearchGrounding] = useState<boolean>(true);
  const [aiSuggestionCount, setAiSuggestionCount] = useState<number>(1);
  const [isAiGenerating, setIsAiGenerating] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccessMessage, setAiSuccessMessage] = useState<string | null>(null);
  const [aiPreviewItems, setAiPreviewItems] = useState<any[]>([]);
  const [aiGroundingSources, setAiGroundingSources] = useState<{ title: string; uri: string }[]>([]);
  const [aiSavedPreviewIndices, setAiSavedPreviewIndices] = useState<Set<number>>(new Set());
  const [aiPreviewAudits, setAiPreviewAudits] = useState<Record<number, any>>({});
  const [auditingPreviewIdx, setAuditingPreviewIdx] = useState<number | null>(null);
  const aiTopicInputRef = useRef<HTMLInputElement>(null);
  const [isUtilitiesMenuOpen, setIsUtilitiesMenuOpen] = useState<boolean>(false);
  const utilitiesMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isUtilitiesMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (utilitiesMenuRef.current && !utilitiesMenuRef.current.contains(e.target as Node)) {
        setIsUtilitiesMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsUtilitiesMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isUtilitiesMenuOpen]);

  // Moderation & Review Notes
  const [approvalStatus, setApprovalStatus] = useState<'PENDING_REVIEW' | 'APPROVED' | 'REJECTED'>(
    (questionToEdit?.approval_status as 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED') ||
      (questionBankManager.canAutoApprove() ? 'APPROVED' : 'PENDING_REVIEW')
  );
  const [reviewNotes, setReviewNotes] = useState<string>(questionToEdit?.review_notes || '');

  // Auto-Save & Draft Recovery (IndexedDB)
  const draftKey = questionToEdit ? `edit_${questionToEdit.id}` : 'new';
  const [lastSavedTime, setLastSavedTime] = useState<Date | null>(null);
  const [isAutoSaving, setIsAutoSaving] = useState<boolean>(false);
  const [detectedDraft, setDetectedDraft] = useState<QuestionDraft | null>(null);
  const [showDraftBanner, setShowDraftBanner] = useState<boolean>(false);
  const [showDraftPreviewModal, setShowDraftPreviewModal] = useState<boolean>(false);
  const [isOffline, setIsOffline] = useState<boolean>(typeof navigator !== 'undefined' ? !navigator.onLine : false);
  const [draftToastMessage, setDraftToastMessage] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  const [pendingDuplicateConfirm, setPendingDuplicateConfirm] = useState<{
    msg: string;
    andCreateNew: boolean;
  } | null>(null);

  // Generate Auto Question ID
  const generateAutoId = useCallback((stg: CompetitionStage, fmt: QuestionRoundFormat) => {
    let prefix = 'Q';
    switch (fmt) {
      case 'BGD_MULTIPLE_CHOICE':
        prefix = 'VL_P1';
        break;
      case 'BGD_TRUE_FALSE_4':
        prefix = 'VL_P2';
        break;
      case 'BGD_SHORT_ANSWER':
        prefix = 'VL_P3';
        break;
      case 'KHOI_DONG_RIENG':
        prefix = 'KD_R';
        break;
      case 'KHOI_DONG_CHUNG':
        prefix = 'KD_C';
        break;
      case 'KD_DIEN_CHO_TRONG':
        prefix = 'KD_DCT';
        break;
      case 'KD_DUNG_SAI_NEN':
        prefix = 'KD_DS';
        break;
      case 'KD_HINH_ANH_AM_THANH':
        prefix = 'KD_AV';
        break;
      case 'KD_TINH_HUONG_NGAN':
        prefix = 'KD_TH';
        break;
      case 'KD_TRAC_NGHIEM_ABCD':
        prefix = 'KD_TN';
        break;
      case 'KD_PHAN_TICH_SO_SANH':
        prefix = 'KD_SS';
        break;
      case 'KD_SPOT_THE_FLAW':
        prefix = 'KD_SFL';
        break;
      case 'KD_QUICK_PROCESS':
        prefix = 'KD_QP';
        break;
      case 'VCNV_HANG_NGANG':
      case 'VCNV_TRUNG_TAM':
      case 'VCNV_MAO_HIEM':
      case 'VCNV_DOAN_CHUONG_NGAI': {
        const allQuestions = questionBankManager.getQuestions();
        let nextIndex = 1;
        while (allQuestions.some((q) => q.id === `VCNV_${nextIndex < 10 ? '0' + nextIndex : nextIndex}`)) {
          nextIndex++;
        }
        return `VCNV_${nextIndex < 10 ? '0' + nextIndex : nextIndex}`;
      }
      case 'TANG_TOC':
        prefix = 'TT';
        break;
      case 'TT_SAP_XEP':
        prefix = 'TT_SX';
        break;
      case 'TT_DIEM_KHAC_BIET':
        prefix = 'TT_DKB';
        break;
      case 'TT_DU_KIEN':
        prefix = 'TT_DK';
        break;
      case 'TT_SUY_LUAN_THUONG':
        prefix = 'TT_SL';
        break;
      case 'TT_GIAI_QUYET_TH':
        prefix = 'TT_GTH';
        break;
      case 'TT_TRAC_NGHIEM_6':
        prefix = 'TT_TN6';
        break;
      case 'TT_DOAN_BANG':
        prefix = 'TT_DB';
        break;
      case 'VD_SHORT_ANSWER':
        prefix = 'VD_TLN';
        break;
      case 'VD_TRUE_FALSE_4':
        prefix = 'VD_DS4';
        break;
      case 'VD_AID_4':
        prefix = 'VD_AID';
        break;
      case 'VE_DICH_20':
        prefix = 'VD_20';
        break;
      case 'VE_DICH_30':
        prefix = 'VD_30';
        break;
      case 'VE_DICH_40':
        prefix = 'VD_40';
        break;
      case 'THUC_HANH_TINH_HUONG':
        prefix = 'VD_TH';
        break;
      case 'VE_DICH_HOA_100':
        prefix = 'VD_H100';
        break;
      case 'KICH_TUONG_TAC':
        prefix = 'KICH';
        break;
      case 'CAU_HOI_PHU':
        prefix = 'CHP';
        break;
      default:
        prefix = stg === 'VONG_LOAI' ? 'VL' : 'BTI';
    }
    const rand = Math.floor(100 + Math.random() * 900);
    return `${prefix}_${Date.now().toString().slice(-4)}${rand}`;
  }, []);

  // Populate or reset form when questionToEdit / initial props / sessionNonce changes
  useEffect(() => {
    setDistractorResult(null);
    setSmartRubricResult(null);
    setLegalGroundingResult(null);
    setAiClassificationResult(null);
    setAiError(null);
    setAiSuccessMessage(null);
    setAiPreviewItems([]);
    setAiGroundingSources([]);
    setAiSavedPreviewIndices(new Set());
    setAiPreviewAudits({});

    if (questionToEdit) {
      setQuestionId(questionToEdit.id);
      setStage(questionToEdit.stage || 'BAN_KET_1');

      let resolvedGroup: BtiRoundGroupKey = 'KHOI_DONG';
      let resolvedFormat = questionToEdit.round_format;

      if (questionToEdit.stage === 'VONG_LOAI' || resolvedFormat?.startsWith('BGD_')) {
        resolvedGroup = 'VONG_LOAI';
        if (!resolvedFormat) {
          resolvedFormat = questionToEdit.round_type === 'TRUE_FALSE_4' ? 'BGD_TRUE_FALSE_4' : 'BGD_MULTIPLE_CHOICE';
        }
      } else if (resolvedFormat) {
        resolvedGroup = getRoundGroupByFormat(resolvedFormat) || 'KHOI_DONG';
      } else {
        const idU = (questionToEdit.id || '').toUpperCase();
        const nameL = (questionToEdit.round_name || '').toLowerCase();
        if (idU.startsWith('VCNV') || idU.startsWith('CNV') || nameL.includes('chướng ngại vật') || nameL.includes('vcnv') || questionToEdit.round_type === 'VCNV') {
          resolvedGroup = 'VCNV';
          resolvedFormat = 'VCNV_HANG_NGANG';
        } else if (idU.startsWith('TT') || nameL.includes('tăng tốc') || nameL.includes('tang toc')) {
          resolvedGroup = 'TANG_TOC';
          resolvedFormat = 'TANG_TOC';
        } else if (idU.startsWith('VD') || nameL.includes('về đích') || nameL.includes('ve dich')) {
          resolvedGroup = 'VE_DICH';
          resolvedFormat = 'VE_DICH_20';
        } else {
          resolvedGroup = 'KHOI_DONG';
          resolvedFormat = 'KHOI_DONG_RIENG';
        }
      }

      const isVongLoai = resolvedGroup === 'VONG_LOAI' || questionToEdit.stage === 'VONG_LOAI';
      setRoundFormat(resolvedFormat);
      setRoundGroup(resolvedGroup);
      setRoundName(
        questionToEdit.round_name ||
          (isVongLoai
            ? resolvedFormat === 'BGD_TRUE_FALSE_4'
              ? 'Phần II: Câu hỏi Đúng / Sai 4 ý (Đề Vòng Loại)'
              : 'Phần I: Trắc nghiệm 4 lựa chọn (Đề Vòng Loại)'
            : resolvedGroup === 'VCNV'
              ? 'Vòng 2: Vượt Chướng Ngại Vật'
              : 'Vòng 1: Khởi động')
      );
      setRoundType(
        questionToEdit.round_type ||
          (isVongLoai
            ? resolvedFormat === 'BGD_TRUE_FALSE_4'
              ? 'TRUE_FALSE_4'
              : 'MULTIPLE_CHOICE'
            : resolvedGroup === 'VCNV'
              ? 'VCNV'
              : 'MULTIPLE_CHOICE')
      );
      setTimeLimit(
        isVongLoai
          ? resolvedFormat === 'BGD_TRUE_FALSE_4'
            ? 60
            : 30
          : resolvedGroup === 'VCNV'
            ? questionToEdit.time_limit || 15
            : questionToEdit.time_limit || 15
      );
      setPoints(
        isVongLoai
          ? resolvedFormat === 'BGD_TRUE_FALSE_4'
            ? 4
            : 1
          : resolvedGroup === 'VCNV'
            ? questionToEdit.points || 10
            : questionToEdit.points || 10
      );
      setDomain(questionToEdit.digital_competency_domain || 'MIEN_4');
      setSubCompetency(questionToEdit.digital_sub_competency || '4.2');
      setCognitiveLevel(questionToEdit.cognitive_level || 'THONG_HIEU');
      setCustomCategoryInput(questionToEdit.category || 'Tư duy Logic');
      setLegalReference(questionToEdit.legal_reference || 'Nghị định 13/2023/NĐ-CP');
      setTagsInput((questionToEdit.tags || []).join(', '));
      setQuestionText(questionToEdit.question_text || '');
      setExplanation(questionToEdit.explanation || '');
      setMediaType(questionToEdit.media_type || 'NONE');
      setMediaUrl(questionToEdit.media_url || '');
      setTranslations(questionToEdit.translations || {});
      setIsAiAssisted(Boolean(questionToEdit.ai_disclosure?.isAiAssisted));
      setApprovalStatus(
        (questionToEdit.approval_status as 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED') ||
          (questionBankManager.canAutoApprove() ? 'APPROVED' : 'PENDING_REVIEW')
      );
      setReviewNotes(questionToEdit.review_notes || '');

      const opts = questionToEdit.options || {};
      setOptionA(opts.A || opts.clue1 || opts.a || '');
      setOptionB(opts.B || opts.clue2 || opts.b || '');
      setOptionC(opts.C || opts.clue3 || opts.c || '');
      setOptionD(opts.D || opts.clue4 || opts.d || '');
      setOptionE(opts.E || opts.centerText || '');
      setOptionF(opts.F || '');
      setCorrectKey(questionToEdit.correct_key || 'A');

      if (opts.kdTurn === 'CHUNG' || questionToEdit.round_name?.toLowerCase().includes('chung') || questionToEdit.round_format === 'KHOI_DONG_CHUNG') {
        setKdTurn('CHUNG');
      } else {
        setKdTurn('RIENG');
      }

      setVcnvImage(
        opts.obstacleImage ||
          questionToEdit.obstacle_info?.obstacleImage ||
          (questionToEdit.media_type === 'IMAGE' ? questionToEdit.media_url || '' : '')
      );

      if (questionToEdit.round_type === 'TRUE_FALSE_4' || resolvedFormat === 'BGD_TRUE_FALSE_4') {
        const keyStr = questionToEdit.correct_key || '';
        setTfItems([
          { key: 'a', text: opts.a || '', isCorrect: keyStr.includes('a:Đ') || keyStr.includes('a:T') || keyStr.includes('a:1') },
          { key: 'b', text: opts.b || '', isCorrect: keyStr.includes('b:Đ') || keyStr.includes('b:T') || keyStr.includes('b:1') },
          { key: 'c', text: opts.c || '', isCorrect: keyStr.includes('c:Đ') || keyStr.includes('c:T') || keyStr.includes('c:1') },
          { key: 'd', text: opts.d || '', isCorrect: keyStr.includes('d:Đ') || keyStr.includes('d:T') || keyStr.includes('d:1') }
        ]);
      } else if (
        questionToEdit.round_type === 'VCNV' ||
        resolvedGroup === 'VCNV' ||
        resolvedFormat?.includes('VCNV') ||
        questionToEdit.id?.startsWith('CNV') ||
        questionToEdit.id?.startsWith('VCNV')
      ) {
        setVcnvRiskQuestion(opts.riskQuestion || '');
        setVcnvRiskAnswer(opts.riskAnswer || '');
        setVcnvClue1(opts.clue1 || '');
        setVcnvAns1(opts.ans1 || '');
        setVcnvClue2(opts.clue2 || '');
        setVcnvAns2(opts.ans2 || '');
        setVcnvClue3(opts.clue3 || '');
        setVcnvAns3(opts.ans3 || '');
        setVcnvClue4(opts.clue4 || '');
        setVcnvAns4(opts.ans4 || '');
        setVcnvCenter(opts.centerText || '');
        setVcnvCenterAns(opts.centerAnswer || '');
      }
    } else {
      let initialStage: CompetitionStage = 'BAN_KET_1';
      const initialGroup: BtiRoundGroupKey = initialRoundGroup || 'KHOI_DONG';
      let initialFormat: QuestionRoundFormat = 'KD_DIEN_CHO_TRONG';
      let initRoundName = 'Vòng 1: Khởi động (Lượt riêng)';
      let initRoundType: RoundType = 'SHORT_ANSWER';
      let initTimeLimit = 5;
      let initPoints = 10;

      if (initialGroup === 'VCNV') {
        initialFormat = 'VCNV_HANG_NGANG';
        initRoundName = 'Vòng 2: Vượt Chướng Ngại Vật';
        initRoundType = 'VCNV';
        initTimeLimit = 15;
        initPoints = 10;
      } else if (initialGroup === 'TANG_TOC') {
        initialFormat = 'TT_SUY_LUAN_THUONG';
        initRoundName = 'Vòng 3: Tăng Tốc';
        initRoundType = 'SHORT_ANSWER';
        initTimeLimit = 20;
        initPoints = 40;
      } else if (initialGroup === 'VE_DICH') {
        initialFormat = 'VD_SHORT_ANSWER';
        initRoundName = 'Vòng 4: Về Đích (Gói 20 điểm)';
        initRoundType = 'SHORT_ANSWER';
        initTimeLimit = 15;
        initPoints = 20;
      } else if (initialGroup === 'VONG_LOAI') {
        initialStage = 'VONG_LOAI';
        initialFormat = 'BGD_MULTIPLE_CHOICE';
        initRoundName = 'Phần I: Trắc nghiệm 4 lựa chọn (Đề Vòng Loại)';
        initRoundType = 'MULTIPLE_CHOICE';
        initTimeLimit = 30;
        initPoints = 1;
      } else if (initialGroup === 'PHU') {
        initialFormat = 'CAU_HOI_PHU';
        initRoundName = QUESTION_ROUND_FORMATS.CAU_HOI_PHU.name;
        initRoundType = 'SHORT_ANSWER';
        initTimeLimit = 15;
        initPoints = 10;
      }

      const resolvedDomain: DigitalCompetencyDomainKey =
        initialDomain && initialDomain !== 'ALL'
          ? (initialDomain as DigitalCompetencyDomainKey)
          : 'MIEN_4';
      const firstSub = DIGITAL_COMPETENCY_DOMAINS[resolvedDomain]?.subCompetencies?.[0]?.code || '4.2';

      setStage(initialStage);
      setRoundGroup(initialGroup);
      setRoundFormat(initialFormat);
      setRoundName(initRoundName);
      setRoundType(initRoundType);
      setTimeLimit(initTimeLimit);
      setPoints(initPoints);
      setKdTurn('RIENG');
      setVcnvImage('');
      setDomain(resolvedDomain);
      setSubCompetency(firstSub);
      setCognitiveLevel(initialCognitiveLevel || 'THONG_HIEU');
      setCustomCategoryInput('Tư duy Logic');
      setLegalReference('Nghị định 13/2023/NĐ-CP Điều 9');
      setTagsInput('an_toan_so, quyen_rieng_tu');
      setQuestionText('');
      setExplanation('');
      setMediaType('NONE');
      setMediaUrl('');
      setTranslations({});
      setIsAiAssisted(false);
      setApprovalStatus(questionBankManager.canAutoApprove() ? 'APPROVED' : 'PENDING_REVIEW');
      setReviewNotes('');
      setOptionCount(4);
      setOptionA('');
      setOptionB('');
      setOptionC('');
      setOptionD('');
      setOptionE('');
      setOptionF('');
      setCorrectKey(normalizeCorrectKeyForFormat(initialFormat, initRoundType, '', 4));
      setQuestionId(generateAutoId(initialStage, initialFormat));
      setTfItems([
        { key: 'a', text: '', isCorrect: true },
        { key: 'b', text: '', isCorrect: false },
        { key: 'c', text: '', isCorrect: false },
        { key: 'd', text: '', isCorrect: true }
      ]);
      setVcnvRiskQuestion('');
      setVcnvRiskAnswer('');
      setVcnvClue1('');
      setVcnvAns1('');
      setVcnvClue2('');
      setVcnvAns2('');
      setVcnvClue3('');
      setVcnvAns3('');
      setVcnvClue4('');
      setVcnvAns4('');
      setVcnvCenter('');
      setVcnvCenterAns('');
    }
  }, [questionToEdit, initialRoundGroup, initialDomain, initialCognitiveLevel, sessionNonce, generateAutoId]);

  // Handle NotebookLM / External AI topic prefill -> expand AI assistant drawer while keeping Step 1 format confirmation accessible
  useEffect(() => {
    if (!aiTopicPrefill) return;
    setAiTopic(aiTopicPrefill.topic || '');
    if (aiTopicPrefill.docId) {
      setAiSelectedDocId(aiTopicPrefill.docId);
    }
    if (aiTopicPrefill.legalReference) {
      setLegalReference(aiTopicPrefill.legalReference);
    }
    setIsAiPanelOpen(true);
    onConsumeAiPrefill?.();
    setTimeout(() => aiTopicInputRef.current?.focus(), 80);
  }, [aiTopicPrefill, onConsumeAiPrefill]);

  // Domain & Matrix Helpers
  const handleDomainChange = (newDom: DigitalCompetencyDomainKey) => {
    setDomain(newDom);
    const subList = DIGITAL_COMPETENCY_DOMAINS[newDom]?.subCompetencies || [];
    if (subList.length > 0) {
      setSubCompetency(subList[0].code);
    }
  };

  const handleSuggestDeficitCell = () => {
    vibrateTap();
    soundFx.playClick();
    if (!liveMatrixStats?.matrix2D) return;
    let lowestCount = 9999;
    let lowestDomain: DigitalCompetencyDomainKey = domain;
    let lowestLevel: CognitiveLevel = cognitiveLevel;

    (Object.keys(liveMatrixStats.matrix2D) as DigitalCompetencyDomainKey[]).forEach((d) => {
      (Object.keys(liveMatrixStats.matrix2D[d]) as CognitiveLevel[]).forEach((lvl) => {
        const count = liveMatrixStats.matrix2D[d][lvl];
        if (count < lowestCount) {
          lowestCount = count;
          lowestDomain = d;
          lowestLevel = lvl;
        }
      });
    });

    handleDomainChange(lowestDomain);
    setCognitiveLevel(lowestLevel);
    notifyApp(
      'Đã chọn ô ma trận thiếu hụt',
      `Đã chuyển sang ${DIGITAL_COMPETENCY_DOMAINS[lowestDomain]?.code} - ${COGNITIVE_LEVELS[lowestLevel]?.name} (${lowestCount} câu hiện có).`,
      'info'
    );
  };

  const applyFormatConfig = useCallback(
    (fmt: QuestionRoundFormat, targetStage: CompetitionStage) => {
      const g = getRoundGroupByFormat(fmt);
      const meta = QUESTION_ROUND_FORMATS[fmt];
      const nextRoundType: RoundType =
        g === 'VCNV' ? 'VCNV' : meta?.defaultRoundType || 'SHORT_ANSWER';

      setRoundFormat(fmt);
      setRoundGroup(g);
      setQuestionId(generateAutoId(targetStage, fmt));
      setRoundType(nextRoundType);

      const nextOptCount =
        fmt === 'TT_TRAC_NGHIEM_6' || nextRoundType === 'ELIMINATION_6'
          ? 6
          : fmt === 'TT_SAP_XEP' || nextRoundType === 'SEQUENCING'
            ? Math.min(6, Math.max(4, optionCount))
            : 4;
      setOptionCount(nextOptCount);
      setCorrectKey((prevKey) => normalizeCorrectKeyForFormat(fmt, nextRoundType, prevKey, nextOptCount));

      if (g === 'KHOI_DONG') {
        setRoundName(kdTurn === 'RIENG' ? 'Vòng 1: Khởi động (Lượt riêng)' : 'Vòng 1: Khởi động (Lượt chung)');
        setTimeLimit(kdTurn === 'RIENG' ? 5 : 3);
        setPoints(10);
      } else if (g === 'VCNV') {
        setRoundName('Vòng 2: Vượt Chướng Ngại Vật');
        setTimeLimit(15);
        setPoints(10);
      } else if (g === 'TANG_TOC') {
        setRoundName('Vòng 3: Tăng Tốc');
        setTimeLimit(meta?.defaultTimeLimit || 30);
        setPoints(40);
      } else if (g === 'VE_DICH') {
        if (fmt === 'VE_DICH_HOA_100' || fmt === 'KICH_TUONG_TAC') {
          setRoundName(meta?.name || 'Vòng 4: Về Đích');
          setTimeLimit(meta?.defaultTimeLimit || 30);
          setPoints(meta?.defaultPoints || 30);
        } else {
          const pkgPts =
            fmt === 'VE_DICH_20'
              ? 20
              : fmt === 'VE_DICH_30'
                ? 30
                : fmt === 'VE_DICH_40'
                  ? 40
                  : points === 20 || points === 30 || points === 40
                    ? points
                    : meta?.defaultPoints === 20 || meta?.defaultPoints === 30 || meta?.defaultPoints === 40
                      ? meta.defaultPoints
                      : 20;
          setPoints(pkgPts);
          setTimeLimit(pkgPts === 40 ? 30 : pkgPts === 30 ? 20 : 15);
          setRoundName(`Vòng 4: Về Đích (Gói ${pkgPts} điểm)`);
        }
      } else if (g === 'VONG_LOAI' || targetStage === 'VONG_LOAI') {
        setRoundName(
          fmt === 'BGD_TRUE_FALSE_4'
            ? 'Phần II: Câu hỏi Đúng / Sai 4 ý (Đề Vòng Loại)'
            : 'Phần I: Trắc nghiệm 4 lựa chọn (Đề Vòng Loại)'
        );
        setTimeLimit(fmt === 'BGD_TRUE_FALSE_4' ? 60 : 30);
        setPoints(fmt === 'BGD_TRUE_FALSE_4' ? 4 : 1);
      } else if (meta) {
        setRoundName(meta.name);
        setTimeLimit(meta.defaultTimeLimit);
        setPoints(meta.defaultPoints);
      }
    },
    [generateAutoId, kdTurn, optionCount, points]
  );

  const handleFormatChange = (fmt: QuestionRoundFormat) => {
    applyFormatConfig(fmt, stage);
  };

  const handleRoundGroupChange = (newGroup: BtiRoundGroupKey) => {
    const nextStage: CompetitionStage =
      newGroup === 'VONG_LOAI'
        ? 'VONG_LOAI'
        : stage === 'VONG_LOAI'
          ? 'BAN_KET_1'
          : stage;
    if (nextStage !== stage) {
      setStage(nextStage);
    }

    if (newGroup === 'VONG_LOAI') {
      applyFormatConfig('BGD_MULTIPLE_CHOICE', 'VONG_LOAI');
      return;
    }
    if (newGroup === 'VCNV') {
      applyFormatConfig('VCNV_HANG_NGANG', nextStage);
      return;
    }
    if (newGroup === 'KHOI_DONG') {
      applyFormatConfig('KD_DIEN_CHO_TRONG', nextStage);
      return;
    }
    if (newGroup === 'TANG_TOC') {
      const activeFormats = getActiveFormatsForRoundGroup('TANG_TOC');
      applyFormatConfig(activeFormats[0]?.format || 'TT_SAP_XEP', nextStage);
      return;
    }
    if (newGroup === 'VE_DICH') {
      applyFormatConfig('VD_SHORT_ANSWER', nextStage);
      return;
    }

    const activeFormats = getActiveFormatsForRoundGroup(newGroup);
    if (activeFormats.length > 0) {
      applyFormatConfig(activeFormats[0].format, nextStage);
    }
  };

  const handleStageChange = (newStage: CompetitionStage) => {
    setStage(newStage);
    if (newStage === 'VONG_LOAI') {
      applyFormatConfig('BGD_MULTIPLE_CHOICE', 'VONG_LOAI');
    } else if (roundGroup === 'VONG_LOAI') {
      applyFormatConfig('KD_DIEN_CHO_TRONG', newStage);
    } else {
      setQuestionId(generateAutoId(newStage, roundFormat));
    }
  };

  const handleKdTurnChange = (newTurn: 'RIENG' | 'CHUNG') => {
    setKdTurn(newTurn);
    setRoundName(newTurn === 'RIENG' ? 'Vòng 1: Khởi động (Lượt riêng)' : 'Vòng 1: Khởi động (Lượt chung)');
    setTimeLimit(newTurn === 'RIENG' ? 5 : 3);
    setPoints(10);
  };

  // AI Smart Tag & Classify
  const handleAiSmartTagAndClassify = async (silent = false) => {
    if (!questionText.trim()) {
      if (!silent) {
        soundFx.playWarning();
        vibrateWarning();
        notifyApp('Thiếu nội dung câu hỏi', 'Vui lòng nhập nội dung câu hỏi trước để AI phân tích và đề xuất.', 'warning');
      }
      return;
    }
    setIsGeneratingAutoTags(true);
    if (!silent) vibrateTap();

    try {
      const result = await generateAutoTagsWithAI({
        questionText,
        options: { A: optionA, B: optionB, C: optionC, D: optionD },
        explanation,
        legalReference,
        category: customCategoryInput,
        domain,
        cognitiveLevel,
        existingTags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean)
      });
      setAiClassificationResult(result);
      if (!silent) {
        soundFx.playCorrect();
        vibrateSuccess();
      }
    } catch (err) {
      console.error('AI Auto-Tag & Classify error:', err);
      if (!silent) {
        soundFx.playError();
        vibrateError();
      }
    } finally {
      setIsGeneratingAutoTags(false);
    }
  };

  const handleApplyAllAiClassification = () => {
    if (!aiClassificationResult) return;
    vibrateSuccess();
    soundFx.playCorrect();
    if (aiClassificationResult.suggestedSubject) {
      setCustomCategoryInput(aiClassificationResult.suggestedSubject);
    }
    if (aiClassificationResult.suggestedDomain && DIGITAL_COMPETENCY_DOMAINS[aiClassificationResult.suggestedDomain]) {
      setDomain(aiClassificationResult.suggestedDomain);
      if (aiClassificationResult.suggestedSubCompetency) {
        setSubCompetency(aiClassificationResult.suggestedSubCompetency);
      }
    }
    if (aiClassificationResult.suggestedLegalReference) {
      setLegalReference(aiClassificationResult.suggestedLegalReference);
    }
    if (aiClassificationResult.suggestedCognitiveLevel && COGNITIVE_LEVELS[aiClassificationResult.suggestedCognitiveLevel]) {
      setCognitiveLevel(aiClassificationResult.suggestedCognitiveLevel);
    }
    if (aiClassificationResult.suggestedTags && aiClassificationResult.suggestedTags.length > 0) {
      setTagsInput(mergeTagsList(tagsInput, aiClassificationResult.suggestedTags));
    }
  };

  const handleAddTag = (tag: string) => {
    vibrateTap();
    soundFx.playClick();
    const currentTags = tagsInput.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
    const cleanTag = tag.trim().toLowerCase().replace(/^#/, '');
    if (!currentTags.includes(cleanTag)) {
      setTagsInput(currentTags.length > 0 ? `${currentTags.join(', ')}, ${cleanTag}` : cleanTag);
    }
  };

  // Authoring Assistant Handlers
  const handleGenerateDistractorsAI = async () => {
    if (!questionText.trim()) {
      notifyApp('Thiếu nội dung', 'Vui lòng nhập nội dung câu hỏi trước.', 'warning');
      return;
    }
    const correctVal = correctKey === 'A' ? optionA : correctKey === 'B' ? optionB : correctKey === 'C' ? optionC : optionD;
    if (!correctVal?.trim()) {
      notifyApp('Thiếu đáp án đúng', `Vui lòng nhập nội dung đáp án đúng (Phương án ${correctKey}) trước.`, 'warning');
      return;
    }

    setIsGeneratingDistractors(true);
    vibrateTap();
    soundFx.playClick();

    try {
      const res = await authoringAssistantService.generateDistractors({
        questionText,
        correctKey,
        correctText: correctVal,
        existingOptions: { A: optionA, B: optionB, C: optionC, D: optionD },
        domain,
        cognitiveLevel
      });
      setDistractorResult(res);
      res.distractors.forEach((d) => {
        if (d.key === 'A' && correctKey !== 'A') setOptionA(d.text);
        if (d.key === 'B' && correctKey !== 'B') setOptionB(d.text);
        if (d.key === 'C' && correctKey !== 'C') setOptionC(d.text);
        if (d.key === 'D' && correctKey !== 'D') setOptionD(d.text);
      });
      setIsAiAssisted(true);
      vibrateSuccess();
      soundFx.playSuccess();
    } catch (err) {
      console.error('Distractor error:', err);
      soundFx.playError();
      vibrateError();
    } finally {
      setIsGeneratingDistractors(false);
    }
  };

  const handleExpandExplanationAI = async () => {
    if (!questionText.trim()) {
      notifyApp('Thiếu nội dung', 'Vui lòng nhập nội dung câu hỏi trước khi mở rộng giải thích.', 'warning');
      return;
    }

    setIsExpandingExplanation(true);
    vibrateTap();
    soundFx.playClick();

    try {
      const res = await authoringAssistantService.expandExplanation({
        questionText,
        options: { A: optionA, B: optionB, C: optionC, D: optionD },
        correctKey,
        currentExplanation: explanation,
        legalReference,
        domain
      });
      setSmartRubricResult(res);
      setExplanation(res.formattedExplanation);
      if (res.suggestedLegalArticle && !legalReference) {
        setLegalReference(res.suggestedLegalArticle);
      }
      setIsAiAssisted(true);
      vibrateSuccess();
      soundFx.playSuccess();
    } catch (err) {
      console.error('Explanation error:', err);
      soundFx.playError();
      vibrateError();
    } finally {
      setIsExpandingExplanation(false);
    }
  };

  const handleLegalGroundingAI = async () => {
    if (!questionText.trim()) {
      notifyApp('Thiếu nội dung', 'Vui lòng nhập nội dung câu hỏi trước khi đối soát pháp lý.', 'warning');
      return;
    }

    setIsGroundingLegal(true);
    vibrateTap();
    soundFx.playClick();

    try {
      const res = await authoringAssistantService.groundLegalContext({
        questionText,
        currentReference: legalReference,
        domain
      });
      setLegalGroundingResult(res);
      if (res.recommendedReferenceString) {
        setLegalReference(res.recommendedReferenceString);
      }
      setIsAiAssisted(true);
      vibrateSuccess();
      soundFx.playSuccess();
    } catch (err) {
      console.error('Legal grounding error:', err);
      soundFx.playError();
      vibrateError();
    } finally {
      setIsGroundingLegal(false);
    }
  };

  const handleAuditBalanceAI = async () => {
    if (!questionText.trim()) {
      notifyApp('Thiếu nội dung', 'Vui lòng nhập nội dung câu hỏi trước khi kiểm toán đề.', 'warning');
      return;
    }
    setIsAuditingBalance(true);
    vibrateTap();
    soundFx.playClick();

    try {
      const res = await authoringAssistantService.auditBalanceAndBias({
        questionText,
        options: { A: optionA, B: optionB, C: optionC, D: optionD },
        correctKey,
        cognitiveLevel
      });
      setBalanceAuditResult(res);
      setShowBalanceModal(true);
      vibrateSuccess();
      soundFx.playSuccess();
    } catch (err) {
      console.error('Balance audit error:', err);
      soundFx.playError();
      vibrateError();
    } finally {
      setIsAuditingBalance(false);
    }
  };

  const handleGenerateTwinsAI = async () => {
    if (!questionText.trim()) {
      notifyApp('Thiếu nội dung', 'Vui lòng hoàn thiện câu hỏi gốc trước khi sinh đề song sinh.', 'warning');
      return;
    }

    setIsGeneratingTwins(true);
    vibrateTap();
    soundFx.playClick();

    try {
      const res = await authoringAssistantService.generateTwinVariants({
        question: {
          question_text: questionText,
          options: { A: optionA, B: optionB, C: optionC, D: optionD },
          correct_key: correctKey,
          explanation,
          domain,
          subCompetency,
          cognitiveLevel
        },
        variantCount: 2
      });
      setTwinVariantsList(res);
      setShowTwinModal(true);
      vibrateSuccess();
      soundFx.playSuccess();
    } catch (err) {
      console.error('Twin variants error:', err);
      soundFx.playError();
      vibrateError();
    } finally {
      setIsGeneratingTwins(false);
    }
  };

  const handleSaveTwinToBank = (twin: TwinVariantItem) => {
    vibrateSuccess();
    soundFx.playSuccess();
    const newId = `Q-TWIN-${Date.now().toString(36).toUpperCase()}`;
    questionBankManager.addQuestion({
      id: newId,
      question_text: twin.question_text,
      options: twin.options,
      correct_key: twin.correct_key,
      explanation: twin.explanation,
      digital_competency_domain: domain,
      digital_sub_competency: subCompetency,
      cognitive_level: cognitiveLevel,
      stage,
      round_group: roundGroup,
      round_format: roundFormat,
      round_name: roundName,
      time_limit: timeLimit,
      points,
      legal_reference: legalReference || 'Nghị định 13/2023/NĐ-CP & TT 02/2025',
      tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean).concat(['bien_the_song_sinh', 'ma_de_102']),
      category: customCategoryInput || 'Biến thể Song sinh',
      is_custom: true
    } as any);
    notifyApp('Đã lưu câu hỏi song sinh', `Đã lưu câu hỏi song sinh (${newId}) vào ngân hàng đề.`, 'success');
  };

  // IndexedDB Auto-Save & Draft Recovery
  const draftStateRef = useRef<any>(null);
  useEffect(() => {
    draftStateRef.current = {
      stage,
      roundGroup,
      roundFormat,
      roundName,
      roundType,
      timeLimit,
      points,
      kdTurn,
      vcnvImage,
      domain,
      subCompetency,
      cognitiveLevel,
      customCategoryInput,
      legalReference,
      tagsInput,
      questionText,
      explanation,
      mediaType,
      mediaUrl,
      optionCount,
      optionA,
      optionB,
      optionC,
      optionD,
      optionE,
      optionF,
      correctKey,
      tfItems,
      vcnvRiskQuestion,
      vcnvRiskAnswer,
      vcnvClue1,
      vcnvAns1,
      vcnvClue2,
      vcnvAns2,
      vcnvClue3,
      vcnvAns3,
      vcnvClue4,
      vcnvAns4,
      vcnvCenter,
      vcnvCenterAns
    };
  });

  const performSaveDraft = useCallback(
    async (isManual = false) => {
      const currentState = draftStateRef.current;
      if (!currentState) return false;
      setIsAutoSaving(true);
      try {
        const saved = await questionDraftService.saveDraftToIndexedDB(draftKey, currentState);
        if (saved) {
          setLastSavedTime(new Date());
          if (isManual) {
            soundFx.playCorrect();
            vibrateSuccess();
            setDraftToastMessage('Đã lưu nháp an toàn vào IndexedDB.');
            setTimeout(() => setDraftToastMessage(null), 3000);
          }
          return true;
        }
        return false;
      } catch (err) {
        console.warn('[UnifiedQuestionAuthoringView] Error saving draft:', err);
        return false;
      } finally {
        setTimeout(() => setIsAutoSaving(false), 500);
      }
    },
    [draftKey]
  );

  useEffect(() => {
    let isMounted = true;
    const fetchDraft = async () => {
      try {
        const savedDraft = await questionDraftService.getDraftFromIndexedDB(draftKey);
        if (!isMounted) return;
        if (savedDraft && questionDraftService.isMeaningful(savedDraft)) {
          setDetectedDraft(savedDraft);
          setShowDraftBanner(true);
          if (savedDraft.savedAt) {
            setLastSavedTime(new Date(savedDraft.savedAt));
          }
        } else {
          setShowDraftBanner(false);
          setDetectedDraft(null);
        }
      } catch (err) {
        console.warn('[UnifiedQuestionAuthoringView] Failed to read draft:', err);
      }
    };
    fetchDraft();
    return () => {
      isMounted = false;
    };
  }, [draftKey, sessionNonce]);

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      performSaveDraft(false);
    }, 1400);
    return () => clearTimeout(debounceTimer);
  }, [
    stage,
    roundGroup,
    roundFormat,
    roundName,
    roundType,
    timeLimit,
    points,
    kdTurn,
    vcnvImage,
    domain,
    subCompetency,
    cognitiveLevel,
    customCategoryInput,
    legalReference,
    tagsInput,
    questionText,
    explanation,
    mediaType,
    mediaUrl,
    optionCount,
    optionA,
    optionB,
    optionC,
    optionD,
    optionE,
    optionF,
    correctKey,
    tfItems,
    vcnvRiskQuestion,
    vcnvRiskAnswer,
    vcnvClue1,
    vcnvAns1,
    vcnvClue2,
    vcnvAns2,
    vcnvClue3,
    vcnvAns3,
    vcnvClue4,
    vcnvAns4,
    vcnvCenter,
    vcnvCenterAns,
    performSaveDraft
  ]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setDraftToastMessage('Đã khôi phục kết nối mạng.');
      setTimeout(() => setDraftToastMessage(null), 3000);
    };
    const handleOffline = () => {
      setIsOffline(true);
      performSaveDraft(false);
      setDraftToastMessage('Ngoại tuyến: bản nháp đang được bảo lưu an toàn trong IndexedDB.');
      setTimeout(() => setDraftToastMessage(null), 4000);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [performSaveDraft]);

  const handleRestoreDraft = async (targetDraft?: QuestionDraft | null) => {
    const d = targetDraft || detectedDraft || (await questionDraftService.getDraftFromIndexedDB(draftKey));
    if (!d) return;
    try {
      if (d.stage !== undefined) setStage(d.stage);
      if (d.roundGroup !== undefined) setRoundGroup(d.roundGroup);
      if (d.roundFormat !== undefined) setRoundFormat(d.roundFormat);
      if (d.roundName !== undefined) setRoundName(d.roundName);
      if (d.roundType !== undefined) setRoundType(d.roundType);
      if (d.timeLimit !== undefined) setTimeLimit(d.timeLimit);
      if (d.points !== undefined) setPoints(d.points);
      if (d.kdTurn !== undefined) setKdTurn(d.kdTurn);
      if (d.vcnvImage !== undefined) setVcnvImage(d.vcnvImage);
      if (d.domain !== undefined) setDomain(d.domain);
      if (d.subCompetency !== undefined) setSubCompetency(d.subCompetency);
      if (d.cognitiveLevel !== undefined) setCognitiveLevel(d.cognitiveLevel);
      if (d.customCategoryInput !== undefined) setCustomCategoryInput(d.customCategoryInput);
      if (d.legalReference !== undefined) setLegalReference(d.legalReference);
      if (d.tagsInput !== undefined) setTagsInput(d.tagsInput);
      if (d.questionText !== undefined) setQuestionText(d.questionText);
      if (d.explanation !== undefined) setExplanation(d.explanation);
      if (d.mediaType !== undefined) setMediaType(d.mediaType);
      if (d.mediaUrl !== undefined) setMediaUrl(d.mediaUrl);
      if (d.optionCount !== undefined) setOptionCount(d.optionCount);
      if (d.optionA !== undefined) setOptionA(d.optionA);
      if (d.optionB !== undefined) setOptionB(d.optionB);
      if (d.optionC !== undefined) setOptionC(d.optionC);
      if (d.optionD !== undefined) setOptionD(d.optionD);
      if (d.optionE !== undefined) setOptionE(d.optionE);
      if (d.optionF !== undefined) setOptionF(d.optionF);
      if (d.correctKey !== undefined) setCorrectKey(d.correctKey);
      if (d.tfItems !== undefined) setTfItems(d.tfItems);
      if (d.vcnvRiskQuestion !== undefined) setVcnvRiskQuestion(d.vcnvRiskQuestion);
      if (d.vcnvRiskAnswer !== undefined) setVcnvRiskAnswer(d.vcnvRiskAnswer);
      if (d.vcnvClue1 !== undefined) setVcnvClue1(d.vcnvClue1);
      if (d.vcnvAns1 !== undefined) setVcnvAns1(d.vcnvAns1);
      if (d.vcnvClue2 !== undefined) setVcnvClue2(d.vcnvClue2);
      if (d.vcnvAns2 !== undefined) setVcnvAns2(d.vcnvAns2);
      if (d.vcnvClue3 !== undefined) setVcnvClue3(d.vcnvClue3);
      if (d.vcnvAns3 !== undefined) setVcnvAns3(d.vcnvAns3);
      if (d.vcnvClue4 !== undefined) setVcnvClue4(d.vcnvClue4);
      if (d.vcnvAns4 !== undefined) setVcnvAns4(d.vcnvAns4);
      if (d.vcnvCenter !== undefined) setVcnvCenter(d.vcnvCenter);
      if (d.vcnvCenterAns !== undefined) setVcnvCenterAns(d.vcnvCenterAns);

      soundFx.playCorrect();
      vibrateSuccess();
      setShowDraftBanner(false);
      setShowDraftPreviewModal(false);
      setDraftToastMessage('Đã khôi phục toàn bộ bản nháp từ IndexedDB.');
      setTimeout(() => setDraftToastMessage(null), 4000);
    } catch (err) {
      console.error('[UnifiedQuestionAuthoringView] Error restoring draft:', err);
      soundFx.playWrong();
      vibrateError();
    }
  };

  const handleDiscardDraft = async () => {
    await questionDraftService.clearDraftFromIndexedDB(draftKey);
    setShowDraftBanner(false);
    setDetectedDraft(null);
    setShowDraftPreviewModal(false);
    soundFx.playClick();
    vibrateTap();
    setDraftToastMessage('Đã xóa bản nháp khỏi IndexedDB.');
    setTimeout(() => setDraftToastMessage(null), 3000);
  };

  // Undo / Redo Engine
  const getSnapshot = useCallback(
    () => ({
      questionId,
      stage,
      roundGroup,
      roundFormat,
      roundName,
      roundType,
      timeLimit,
      points,
      kdTurn,
      vcnvImage,
      domain,
      subCompetency,
      cognitiveLevel,
      legalReference,
      tagsInput,
      questionText,
      explanation,
      mediaType,
      mediaUrl,
      optionCount,
      optionA,
      optionB,
      optionC,
      optionD,
      optionE,
      optionF,
      correctKey,
      tfItems,
      vcnvRiskQuestion,
      vcnvRiskAnswer,
      vcnvClue1,
      vcnvAns1,
      vcnvClue2,
      vcnvAns2,
      vcnvClue3,
      vcnvAns3,
      vcnvClue4,
      vcnvAns4,
      vcnvCenter,
      vcnvCenterAns,
      aiTopic,
      approvalStatus,
      reviewNotes
    }),
    [
      questionId,
      stage,
      roundGroup,
      roundFormat,
      roundName,
      roundType,
      timeLimit,
      points,
      kdTurn,
      vcnvImage,
      domain,
      subCompetency,
      cognitiveLevel,
      legalReference,
      tagsInput,
      questionText,
      explanation,
      mediaType,
      mediaUrl,
      optionCount,
      optionA,
      optionB,
      optionC,
      optionD,
      optionE,
      optionF,
      correctKey,
      tfItems,
      vcnvRiskQuestion,
      vcnvRiskAnswer,
      vcnvClue1,
      vcnvAns1,
      vcnvClue2,
      vcnvAns2,
      vcnvClue3,
      vcnvAns3,
      vcnvClue4,
      vcnvAns4,
      vcnvCenter,
      vcnvCenterAns,
      aiTopic,
      approvalStatus,
      reviewNotes
    ]
  );

  const { canUndo, canRedo, undo, redo, pushState } = useUndoRedo(getSnapshot(), 500);

  useEffect(() => {
    pushState(getSnapshot());
  }, [getSnapshot, pushState]);

  const restoreSnapshot = useCallback((snap: any) => {
    setQuestionId(snap.questionId);
    setStage(snap.stage);
    setRoundGroup(snap.roundGroup);
    setRoundFormat(snap.roundFormat);
    setRoundName(snap.roundName);
    setRoundType(snap.roundType);
    setTimeLimit(snap.timeLimit);
    setPoints(snap.points);
    setKdTurn(snap.kdTurn);
    setVcnvImage(snap.vcnvImage);
    setDomain(snap.domain);
    setSubCompetency(snap.subCompetency);
    setCognitiveLevel(snap.cognitiveLevel);
    setLegalReference(snap.legalReference);
    setTagsInput(snap.tagsInput);
    setQuestionText(snap.questionText);
    setExplanation(snap.explanation);
    setMediaType(snap.mediaType);
    setMediaUrl(snap.mediaUrl);
    setOptionCount(snap.optionCount);
    setOptionA(snap.optionA);
    setOptionB(snap.optionB);
    setOptionC(snap.optionC);
    setOptionD(snap.optionD);
    setOptionE(snap.optionE);
    setOptionF(snap.optionF);
    setCorrectKey(snap.correctKey);
    setTfItems(snap.tfItems);
    setVcnvRiskQuestion(snap.vcnvRiskQuestion);
    setVcnvRiskAnswer(snap.vcnvRiskAnswer);
    setVcnvClue1(snap.vcnvClue1);
    setVcnvAns1(snap.vcnvAns1);
    setVcnvClue2(snap.vcnvClue2);
    setVcnvAns2(snap.vcnvAns2);
    setVcnvClue3(snap.vcnvClue3);
    setVcnvAns3(snap.vcnvAns3);
    setVcnvClue4(snap.vcnvClue4);
    setVcnvAns4(snap.vcnvAns4);
    setVcnvCenter(snap.vcnvCenter);
    setVcnvCenterAns(snap.vcnvCenterAns);
    setAiTopic(snap.aiTopic);
    setApprovalStatus(snap.approvalStatus);
    setReviewNotes(snap.reviewNotes);
  }, []);

  const handleUndo = useCallback(() => {
    const snap = undo();
    if (snap) {
      restoreSnapshot(snap);
      vibrateTap();
    }
  }, [undo, restoreSnapshot]);

  const handleRedo = useCallback(() => {
    const snap = redo();
    if (snap) {
      restoreSnapshot(snap);
      vibrateTap();
    }
  }, [redo, restoreSnapshot]);

  // Apply an AI-generated question directly into the manual authoring fields
  const applyAiQuestionToManualForm = useCallback((q: any, sourceLabel?: string) => {
    if (!q) return;
    if (q.questionText || q.question_text) {
      setQuestionText(q.questionText || q.question_text);
    }
    if (q.options) {
      if (q.options.A !== undefined) setOptionA(q.options.A);
      if (q.options.B !== undefined) setOptionB(q.options.B);
      if (q.options.C !== undefined) setOptionC(q.options.C);
      if (q.options.D !== undefined) setOptionD(q.options.D);
      if (q.options.E !== undefined) setOptionE(q.options.E);
      if (q.options.F !== undefined) setOptionF(q.options.F);
    }
    if (Array.isArray(q.tfItems) && q.tfItems.length === 4) {
      setTfItems(
        q.tfItems.map((item: any) => ({
          key: item.key || 'a',
          text: item.text || '',
          isCorrect: Boolean(item.isCorrect)
        }))
      );
    }
    if (q.vcnvData) {
      if (q.vcnvData.riskQuestion) setVcnvRiskQuestion(q.vcnvData.riskQuestion);
      if (q.vcnvData.riskAnswer) setVcnvRiskAnswer(q.vcnvData.riskAnswer);
      if (q.vcnvData.clue1) setVcnvClue1(q.vcnvData.clue1);
      if (q.vcnvData.ans1) setVcnvAns1(q.vcnvData.ans1);
      if (q.vcnvData.clue2) setVcnvClue2(q.vcnvData.clue2);
      if (q.vcnvData.ans2) setVcnvAns2(q.vcnvData.ans2);
      if (q.vcnvData.clue3) setVcnvClue3(q.vcnvData.clue3);
      if (q.vcnvData.ans3) setVcnvAns3(q.vcnvData.ans3);
      if (q.vcnvData.clue4) setVcnvClue4(q.vcnvData.clue4);
      if (q.vcnvData.ans4) setVcnvAns4(q.vcnvData.ans4);
      if (q.vcnvData.centerClue) setVcnvCenter(q.vcnvData.centerClue);
      if (q.vcnvData.centerAns) setVcnvCenterAns(q.vcnvData.centerAns);
      if (q.vcnvData.obstacleKeyword) setCorrectKey(q.vcnvData.obstacleKeyword);
    }
    if ((q.correctKey || q.correct_key) && !q.vcnvData) {
      setCorrectKey(q.correctKey || q.correct_key);
    }
    if (q.explanation) {
      setExplanation(q.explanation);
    }
    if (q.legalReference) {
      setLegalReference(q.legalReference);
    }
    if (q.domain && DIGITAL_COMPETENCY_DOMAINS[q.domain as DigitalCompetencyDomainKey]) {
      setDomain(q.domain as DigitalCompetencyDomainKey);
    }
    if (q.subCompetency) {
      setSubCompetency(q.subCompetency);
    }
    if (q.cognitiveLevel && COGNITIVE_LEVELS[q.cognitiveLevel as CognitiveLevel]) {
      setCognitiveLevel(q.cognitiveLevel as CognitiveLevel);
    }
    if (Array.isArray(q.tags) && q.tags.length > 0) {
      setTagsInput(q.tags.join(', '));
    }
    setIsAiAssisted(true);
    setActiveEditorTab('CONTENT');
    soundFx.playCorrect();
    vibrateSuccess();
    setAiSuccessMessage(
      sourceLabel
        ? `Đã điền câu hỏi gợi ý "${sourceLabel}" vào biểu mẫu thủ công để bạn rà soát và hoàn thiện.`
        : 'Đã điền nội dung AI gợi ý vào biểu mẫu thủ công.'
    );
    setTimeout(() => setAiSuccessMessage(null), 6000);
  }, []);

  // AI Drawer Generation (supports 1 direct-fill OR 2-5 preview cards with Google Search Grounding)
  const handleAiGenerateDraft = async (customTopic?: string) => {
    const topicToUse = (customTopic !== undefined ? customTopic : aiTopic).trim();
    setIsAiGenerating(true);
    setAiError(null);
    setAiSuccessMessage(null);
    setAiSavedPreviewIndices(new Set());
    setAiPreviewAudits({});
    setAiGroundingSources([]);
    vibrateTap();

    try {
      if (aiSuggestionCount === 1 && !aiUseSearchGrounding) {
        // Fast single-question direct draft fill
        const response = await fetch('/api/ai/quick-draft-question', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: topicToUse,
            stage,
            roundFormat,
            domain,
            subCompetency,
            cognitiveLevel,
            legalReference
          })
        });
        const data = await response.json();
        if (!response.ok || !data.success || !data.question) {
          throw new Error(data.error || 'Không thể tạo câu hỏi từ AI.');
        }
        setAiPreviewItems([]);
        applyAiQuestionToManualForm(data.question, topicToUse || 'Chuẩn BTI 2026');
      } else {
        // Advanced generation with optional Search Grounding and 1-5 suggestions
        const selectedDoc = documents.find((d) => d.id === aiSelectedDocId);
        const legalContext = selectedDoc
          ? `${selectedDoc.title} (${selectedDoc.documentNumber}). Tóm tắt: ${selectedDoc.summary}. Các điều khoản chính: ${selectedDoc.keyArticles?.map((a) => `${a.article}: ${a.content}`).join('; ')}`
          : 'Thông tư 02/2025/TT-BGDĐT Khung năng lực số cho người học';
        const formatDetails = QUESTION_ROUND_FORMATS[roundFormat];

        const res = await fetch('/api/ai/generate-advanced-question', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stage,
            roundFormat,
            formatDetails,
            domain,
            subCompetency,
            cognitiveLevel,
            legalReference: legalReference || `${selectedDoc?.title || 'Thông tư 02/2025/TT-BGDĐT'} (${subCompetency})`,
            contextDoc: legalContext,
            topicPrompt: topicToUse || 'Tình huống thực tế khung năng lực số BTI 2026',
            count: aiSuggestionCount,
            useSearchGrounding: aiUseSearchGrounding
          })
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Lỗi khi gọi API AI biên soạn câu hỏi.');
        }

        const list = data.questions || [];
        setAiGroundingSources(data.groundingSources || []);
        if (aiSuggestionCount === 1 && list.length === 1) {
          setAiPreviewItems([]);
          applyAiQuestionToManualForm(list[0], topicToUse || 'Chuẩn BTI 2026');
        } else {
          setAiPreviewItems(list);
          soundFx.playCorrect();
          vibrateSuccess();
        }
      }
    } catch (err: any) {
      console.error('AI Assistant Draft Failed:', err);
      soundFx.playError();
      vibrateError();
      setAiError(err.message || 'Lỗi kết nối với Gemini API. Vui lòng thử lại.');
      setTimeout(() => setAiError(null), 6000);
    } finally {
      setIsAiGenerating(false);
    }
  };

  const handleAuditAiPreview = async (q: any, idx: number) => {
    vibrateTap();
    soundFx.playClick();
    setAuditingPreviewIdx(idx);
    try {
      const res = await fetch('/api/ai/audit-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q })
      });
      const data = await res.json();
      if (data.success && data.audit) {
        setAiPreviewAudits((prev) => ({ ...prev, [idx]: data.audit }));
        soundFx.playCorrect();
      }
    } catch (e) {
      console.error('Audit error:', e);
    } finally {
      setAuditingPreviewIdx(null);
    }
  };

  const handleQuickSaveAiPreview = (q: any, idx: number) => {
    const formatMeta = QUESTION_ROUND_FORMATS[roundFormat];
    const resolvedRoundName = stage === 'VONG_LOAI' ? formatMeta?.name || 'Vòng Loại' : roundName || formatMeta?.roundGroupName || 'Câu hỏi BTI';
    const newItem: QuestionItem = {
      id: `AI_${Date.now().toString(36)}_${idx + 1}`,
      round_name: resolvedRoundName,
      round_type: q.roundType || roundType || formatMeta?.defaultRoundType || 'MULTIPLE_CHOICE',
      round_format: roundFormat,
      category: `${DIGITAL_COMPETENCY_DOMAINS[domain].code}: ${DIGITAL_COMPETENCY_DOMAINS[domain].name}`,
      question_text: q.questionText,
      options: q.options || {},
      correct_key: q.correctKey,
      explanation: q.explanation || '',
      time_limit: q.timeLimit || timeLimit || formatMeta?.defaultTimeLimit || 20,
      points: q.points || points || formatMeta?.defaultPoints || 10,
      stage,
      cognitive_level: (q.cognitiveLevel as CognitiveLevel) || cognitiveLevel,
      digital_competency_domain: domain,
      digital_sub_competency: subCompetency,
      legal_reference: q.legalReference || legalReference || `Thông tư 02/2025/TT-BGDĐT (${subCompetency})`,
      tags: q.tags || [],
      media_type: q.mediaType || 'NONE',
      obstacle_info: q.obstacleInfo
        ? {
            obstacleKey: q.obstacleInfo.answerText || q.obstacleInfo.obstacleKey || q.correctKey,
            obstacleImage: q.obstacleInfo.obstacleImage || '',
            explanation: q.obstacleInfo.clueText || q.obstacleInfo.explanation || ''
          }
        : undefined,
      approval_status: questionBankManager.canAutoApprove() ? 'APPROVED' : 'PENDING_REVIEW',
      created_by: `Trợ lý AI (${questionBankManager.getCurrentUser().name})`,
      created_at: Date.now(),
      ai_disclosure: {
        isAiAssisted: true,
        model: 'Gemini AI Studio',
        generatedAt: new Date().toISOString(),
        lawRef: 'Luật Trí tuệ nhân tạo 134/2025/QH15 (Điều 11)'
      }
    };
    questionBankManager.addQuestion(newItem);
    setAiSavedPreviewIndices((prev) => new Set(prev).add(idx));
    soundFx.playCorrect();
    vibrateSuccess();
    onSaved?.(newItem);
  };

  // Clear / reset form cleanly for new manual authoring
  const resetFormForNext = useCallback(() => {
    onClearEditTarget?.();
    setQuestionId(generateAutoId(stage, roundFormat));
    setQuestionText('');
    setExplanation('');
    setOptionA('');
    setOptionB('');
    setOptionC('');
    setOptionD('');
    setOptionE('');
    setOptionF('');
    setCorrectKey(normalizeCorrectKeyForFormat(roundFormat, roundType, '', optionCount));
    setTfItems([
      { key: 'a', text: '', isCorrect: true },
      { key: 'b', text: '', isCorrect: false },
      { key: 'c', text: '', isCorrect: false },
      { key: 'd', text: '', isCorrect: true }
    ]);
    setVcnvRiskQuestion('');
    setVcnvRiskAnswer('');
    setVcnvClue1('');
    setVcnvAns1('');
    setVcnvClue2('');
    setVcnvAns2('');
    setVcnvClue3('');
    setVcnvAns3('');
    setVcnvClue4('');
    setVcnvAns4('');
    setVcnvCenter('');
    setVcnvCenterAns('');
    setVcnvImage('');
    setMediaUrl('');
    setMediaType('NONE');
    setTranslations({});
    setIsAiAssisted(false);
    setDistractorResult(null);
    setSmartRubricResult(null);
    setLegalGroundingResult(null);
    setActiveEditorTab('MATRIX');
  }, [generateAutoId, onClearEditTarget, optionCount, roundFormat, roundType, stage]);

  // Execute Save
  const executeSave = async (andCreateNew = false, skipDuplicateCheck = false) => {
    if (!questionId.trim()) {
      soundFx.playError();
      vibrateError();
      setActiveEditorTab('MATRIX');
      notifyApp('Thiếu mã câu hỏi', 'Vui lòng nhập Mã câu hỏi (ID) trong tab Ma trận & BTI 2026.', 'warning');
      return;
    }

    if (!questionText.trim() && roundGroup !== 'VCNV') {
      soundFx.playError();
      vibrateError();
      setActiveEditorTab('CONTENT');
      notifyApp('Thiếu nội dung câu hỏi', 'Vui lòng nhập nội dung câu hỏi!', 'warning');
      return;
    }

    if (roundGroup === 'VCNV' && !correctKey.trim()) {
      soundFx.playError();
      vibrateError();
      setActiveEditorTab('CONTENT');
      notifyApp('Thiếu từ khóa VCNV', 'Vui lòng nhập Từ khóa Chướng Ngại Vật chính (Hàng 1)!', 'warning');
      return;
    }

    if ((roundType === 'SHORT_ANSWER' || roundType === 'FILL_IN_BLANK') && !correctKey.trim()) {
      soundFx.playError();
      vibrateError();
      setActiveEditorTab('CONTENT');
      notifyApp('Thiếu đáp án', 'Vui lòng nhập từ khóa / đáp án câu trả lời ngắn!', 'warning');
      return;
    }

    if (roundType === 'TRUE_FALSE_4' && tfItems.some((item) => !item.text.trim())) {
      soundFx.playError();
      vibrateError();
      setActiveEditorTab('CONTENT');
      notifyApp('Thiếu mệnh đề Đúng/Sai', 'Vui lòng nhập đầy đủ nội dung 4 mệnh đề a, b, c, d!', 'warning');
      return;
    }

    const isStandardMcq =
      roundType !== 'VCNV' &&
      roundGroup !== 'VCNV' &&
      roundType !== 'TRUE_FALSE_4' &&
      roundFormat !== 'TT_SAP_XEP' &&
      roundType !== 'SEQUENCING' &&
      roundFormat !== 'TT_TRAC_NGHIEM_6' &&
      roundType !== 'ELIMINATION_6' &&
      roundType !== 'SHORT_ANSWER' &&
      roundType !== 'FILL_IN_BLANK' &&
      roundType !== 'TRUE_FALSE';

    if (isStandardMcq && (!optionA.trim() || !optionB.trim() || !optionC.trim() || !optionD.trim())) {
      soundFx.playError();
      vibrateError();
      setActiveEditorTab('CONTENT');
      notifyApp('Thiếu phương án trả lời', 'Vui lòng nhập đầy đủ 4 phương án A, B, C, D!', 'warning');
      return;
    }

    const finalQuestionText =
      roundGroup === 'VCNV'
        ? questionText.trim() || `Vượt chướng ngại vật: ${correctKey.trim().toUpperCase() || 'Chướng ngại vật số'}`
        : questionText.trim();

    if (!skipDuplicateCheck) {
      const duplicates = questionBankManager.findDuplicateQuestions(finalQuestionText, questionToEdit?.id);
      if (duplicates.length > 0) {
        soundFx.playWarning();
        vibrateWarning();
        const dupIds = duplicates.map((d) => d.id).slice(0, 3).join(', ');
        const msg = `Nội dung câu hỏi này rất giống với ${duplicates.length} câu hỏi đang có trong ngân hàng (VD: ${dupIds}${duplicates.length > 3 ? ', ...' : ''}). Bạn có chắc chắn muốn tiếp tục lưu câu hỏi này không?`;
        setPendingDuplicateConfirm({ msg, andCreateNew });
        return;
      }
    }

    let finalOptions: Record<string, string> = {};
    let finalCorrectKey = correctKey.trim().toUpperCase();

    if (roundGroup === 'KHOI_DONG') {
      finalOptions.kdTurn = kdTurn;
    }

    if (roundType === 'TRUE_FALSE_4') {
      finalOptions = {
        ...finalOptions,
        a: tfItems[0]?.text.trim() || 'Nhận định a',
        b: tfItems[1]?.text.trim() || 'Nhận định b',
        c: tfItems[2]?.text.trim() || 'Nhận định c',
        d: tfItems[3]?.text.trim() || 'Nhận định d'
      };
      finalCorrectKey = `a:${tfItems[0]?.isCorrect ? 'Đ' : 'S'},b:${tfItems[1]?.isCorrect ? 'Đ' : 'S'},c:${tfItems[2]?.isCorrect ? 'Đ' : 'S'},d:${tfItems[3]?.isCorrect ? 'Đ' : 'S'}`;
    } else if (roundType === 'VCNV' || roundGroup === 'VCNV') {
      finalOptions = {};
      if (vcnvImage.trim()) finalOptions.obstacleImage = vcnvImage.trim();
      if (vcnvRiskQuestion.trim()) finalOptions.riskQuestion = vcnvRiskQuestion.trim();
      if (vcnvRiskAnswer.trim()) finalOptions.riskAnswer = vcnvRiskAnswer.trim();
      if (vcnvClue1.trim()) finalOptions.clue1 = vcnvClue1.trim();
      if (vcnvAns1.trim()) finalOptions.ans1 = vcnvAns1.trim().toUpperCase();
      if (vcnvClue2.trim()) finalOptions.clue2 = vcnvClue2.trim();
      if (vcnvAns2.trim()) finalOptions.ans2 = vcnvAns2.trim().toUpperCase();
      if (vcnvClue3.trim()) finalOptions.clue3 = vcnvClue3.trim();
      if (vcnvAns3.trim()) finalOptions.ans3 = vcnvAns3.trim().toUpperCase();
      if (vcnvClue4.trim()) finalOptions.clue4 = vcnvClue4.trim();
      if (vcnvAns4.trim()) finalOptions.ans4 = vcnvAns4.trim().toUpperCase();
      if (vcnvCenter.trim()) finalOptions.centerText = vcnvCenter.trim();
      if (vcnvCenterAns.trim()) finalOptions.centerAnswer = vcnvCenterAns.trim().toUpperCase();
      finalCorrectKey = correctKey.trim().toUpperCase();
    } else if (roundFormat === 'TT_SAP_XEP' || roundType === 'SEQUENCING') {
      const allKeys = ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, optionCount);
      const vals: Record<string, string> = { A: optionA, B: optionB, C: optionC, D: optionD, E: optionE, F: optionF };
      allKeys.forEach((k) => {
        if (vals[k]?.trim()) finalOptions[k] = vals[k].trim();
      });
      finalCorrectKey = correctKey.replace(/[\s,]+/g, '-').toUpperCase();
    } else if (roundFormat === 'TT_TRAC_NGHIEM_6' || roundType === 'ELIMINATION_6') {
      if (optionA.trim()) finalOptions.A = optionA.trim();
      if (optionB.trim()) finalOptions.B = optionB.trim();
      if (optionC.trim()) finalOptions.C = optionC.trim();
      if (optionD.trim()) finalOptions.D = optionD.trim();
      if (optionE.trim()) finalOptions.E = optionE.trim();
      if (optionF.trim()) finalOptions.F = optionF.trim();
      finalCorrectKey = correctKey.toUpperCase();
    } else if (roundType === 'SHORT_ANSWER' || roundType === 'FILL_IN_BLANK') {
      finalCorrectKey = correctKey.trim().toUpperCase();
    } else if (roundType === 'TRUE_FALSE') {
      finalOptions = {
        ...finalOptions,
        A: optionA.trim() || 'Đúng',
        B: optionB.trim() || 'Sai'
      };
      finalCorrectKey = correctKey.toUpperCase();
    } else {
      if (optionA.trim()) finalOptions.A = optionA.trim();
      if (optionB.trim()) finalOptions.B = optionB.trim();
      if (optionCount >= 3 && optionC.trim()) finalOptions.C = optionC.trim();
      if (optionCount >= 4 && optionD.trim()) finalOptions.D = optionD.trim();
      finalCorrectKey = correctKey.toUpperCase();
    }

    const domainInfo = DIGITAL_COMPETENCY_DOMAINS[domain];
    const categoryString = customCategoryInput.trim() || `${domainInfo.code}: ${domainInfo.name}`;
    const tags = tagsInput.split(',').map((t) => t.trim()).filter(Boolean);

    const obstacleInfo =
      roundGroup === 'VCNV' || roundType === 'VCNV'
        ? {
            obstacleKey: correctKey.trim().toUpperCase(),
            obstacleImage: vcnvImage.trim() || undefined,
            explanation: explanation.trim() || undefined
          }
        : undefined;

    const finalMediaType = roundGroup === 'VCNV' && vcnvImage.trim() ? 'IMAGE' : mediaType;
    const finalMediaUrl =
      roundGroup === 'VCNV' && vcnvImage.trim() ? vcnvImage.trim() : mediaType !== 'NONE' ? mediaUrl.trim() : undefined;

    const isVongLoai = roundGroup === 'VONG_LOAI' || stage === 'VONG_LOAI';
    const resolvedTimeLimit =
      roundGroup === 'KHOI_DONG'
        ? kdTurn === 'RIENG'
          ? 5
          : 3
        : roundGroup === 'VCNV'
          ? 15
          : roundGroup === 'TANG_TOC'
            ? QUESTION_ROUND_FORMATS[roundFormat]?.defaultTimeLimit || 30
            : roundGroup === 'VE_DICH'
              ? points === 40
                ? 30
                : points === 30
                  ? 20
                  : 15
              : isVongLoai
                ? roundFormat === 'BGD_TRUE_FALSE_4'
                  ? 60
                  : 30
                : Number(timeLimit) || 15;

    const resolvedPoints =
      roundGroup === 'KHOI_DONG'
        ? 10
        : roundGroup === 'VCNV'
          ? 10
          : roundGroup === 'TANG_TOC'
            ? 40
            : roundGroup === 'VE_DICH'
              ? points === 20 || points === 30 || points === 40
                ? points
                : Number(points) || 20
              : isVongLoai
                ? roundFormat === 'BGD_TRUE_FALSE_4'
                  ? 4
                  : 1
                : Number(points) || 10;

    const questionItem: QuestionItem = {
      id: questionId.trim() || `Q_${Date.now()}`,
      stage,
      round_format: roundFormat,
      round_name: roundName.trim(),
      round_type: roundType,
      category: categoryString,
      question_text: finalQuestionText,
      options: finalOptions,
      correct_key: finalCorrectKey,
      explanation:
        explanation.trim() ||
        (roundGroup === 'VCNV'
          ? `Từ khóa CNV: ${correctKey.trim().toUpperCase()}`
          : 'Căn cứ Thông tư 02/2025/TT-BGDĐT và các quy định pháp luật liên quan.'),
      time_limit: resolvedTimeLimit,
      points: resolvedPoints,
      cognitive_level: cognitiveLevel,
      digital_competency_domain: domain,
      digital_sub_competency: subCompetency,
      legal_reference: legalReference.trim(),
      tags,
      media_type: finalMediaType,
      media_url: finalMediaUrl,
      obstacle_info: obstacleInfo,
      approval_status: approvalStatus,
      review_notes: reviewNotes.trim(),
      approved_by:
        approvalStatus === 'APPROVED'
          ? questionToEdit?.approved_by || questionBankManager.getCurrentUser().name
          : undefined,
      created_by: questionToEdit?.created_by || questionBankManager.getCurrentUser().name,
      created_at: questionToEdit?.created_at || Date.now(),
      translations: Object.keys(translations).length > 0 ? translations : undefined,
      ai_disclosure: isAiAssisted
        ? {
            isAiAssisted: true,
            model: questionToEdit?.ai_disclosure?.model || 'Gemini AI Studio',
            generatedAt: questionToEdit?.ai_disclosure?.generatedAt || new Date().toISOString(),
            lawRef: 'Luật Trí tuệ nhân tạo 134/2025/QH15 (Điều 11)'
          }
        : undefined
    };

    if (questionToEdit) {
      questionBankManager.updateQuestion(questionToEdit.id, questionItem);
    } else {
      questionBankManager.addQuestion(questionItem);
    }

    soundFx.playCorrect();
    vibrateSuccess();

    await questionDraftService.clearDraftFromIndexedDB(draftKey);
    setShowDraftBanner(false);
    setDetectedDraft(null);
    setLastSavedTime(null);

    if (onSaved) onSaved(questionItem);

    if (andCreateNew) {
      resetFormForNext();
      setSaveToast(`Đã lưu [${questionItem.id}]. Biểu mẫu sẵn sàng nhập câu tiếp theo.`);
      setTimeout(() => setSaveToast(null), 4000);
    } else if (onCancelReturn && questionToEdit) {
      onCancelReturn();
    } else {
      resetFormForNext();
      setSaveToast(`Đã lưu [${questionItem.id}] vào ngân hàng đề thành công.`);
      setTimeout(() => setSaveToast(null), 4000);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executeSave(false);
  };

  // Keyboard shortcuts strictly scoped when this page is active
  const executeSaveRef = useRef(executeSave);
  executeSaveRef.current = executeSave;
  const handleUndoRef = useRef(handleUndo);
  handleUndoRef.current = handleUndo;
  const handleRedoRef = useRef(handleRedo);
  handleRedoRef.current = handleRedo;

  useEffect(() => {
    if (!isActiveView) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const isModifier = e.ctrlKey || e.metaKey;
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (isModifier && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        e.stopPropagation();
        if (e.shiftKey) {
          void executeSaveRef.current(true);
        } else {
          void executeSaveRef.current(false);
        }
        return;
      }

      if (!isTextInput && isModifier && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        e.stopPropagation();
        if (e.shiftKey) handleRedoRef.current();
        else handleUndoRef.current();
        return;
      }

      if (!isTextInput && isModifier && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault();
        e.stopPropagation();
        handleRedoRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isActiveView]);

  const currentDomainObj = DIGITAL_COMPETENCY_DOMAINS[domain];

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* 1. UNIFIED AUTHORING CONTEXT HEADER BAR (Manual-First) */}
      <div className="fluent-card rounded-[6px] border border-white/12 bg-[#14052B] px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {onCancelReturn && (
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  onCancelReturn();
                }}
                className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#F7CAC9]" />
                <span>{returnLabel ? `Quay lại ${returnLabel}` : 'Quay lại'}</span>
              </button>
            )}

            <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
              {questionToEdit ? 'Chỉnh Sửa Câu Hỏi Thủ Công' : 'Biên Soạn Câu Hỏi Thủ Công'}
            </h2>

            {questionToEdit && onClearEditTarget && (
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  resetFormForNext();
                }}
                className="text-[11px] font-semibold text-sky-300 hover:text-sky-200 underline cursor-pointer whitespace-nowrap"
              >
                + Chuyển sang tạo câu mới
              </button>
            )}
          </div>

          {/* Unboxed typographic metadata summary */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#B6A6D8]/85">
            <span className="font-mono tabular-nums font-bold text-sky-300">{questionId || 'AUTO'}</span>
            <span aria-hidden="true">·</span>
            <span>{COMPETITION_STAGES[stage]?.name || stage}</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300 font-medium">{QUESTION_ROUND_FORMATS[roundFormat]?.shortName || roundFormat}</span>
            <span aria-hidden="true">·</span>
            <span>
              {DIGITAL_COMPETENCY_DOMAINS[domain]?.code} · {COGNITIVE_LEVELS[cognitiveLevel]?.name}
            </span>
          </div>
        </div>

        {/* Right Toolbar Actions */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {/* Quiet Auto-save indicator */}
          <div className="hidden xl:flex items-center gap-1.5 px-2 py-1 text-[11px] text-[#B6A6D8]/80">
            {isOffline ? (
              <span className="flex items-center gap-1 text-amber-300" title="Ngoại tuyến - Bản nháp lưu trong IndexedDB">
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                <span>Ngoại tuyến</span>
              </span>
            ) : isAutoSaving ? (
              <span className="flex items-center gap-1 text-sky-300">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
                <span>Đang lưu...</span>
              </span>
            ) : lastSavedTime ? (
              <span className="font-mono tabular-nums text-emerald-300/85" title={`Lưu nháp lúc ${lastSavedTime.toLocaleTimeString('vi-VN')}`}>
                Nháp · {questionDraftService.formatFriendlyTime(lastSavedTime.toISOString())}
              </span>
            ) : null}
          </div>

          {/* Undo / Redo */}
          <div className="flex items-center gap-0.5 pr-1.5 border-r border-white/10">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              className="w-7 h-7 flex items-center justify-center rounded-[4px] text-[#E5DBF7] hover:text-white hover:bg-white/10 disabled:opacity-30 transition cursor-pointer"
              title="Hoàn tác (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              className="w-7 h-7 flex items-center justify-center rounded-[4px] text-[#E5DBF7] hover:text-white hover:bg-white/10 disabled:opacity-30 transition cursor-pointer"
              title="Làm lại (Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Compact Advanced Tools Overflow Menu */}
          <div className="relative" ref={utilitiesMenuRef}>
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                setIsUtilitiesMenuOpen((prev) => !prev);
              }}
              aria-expanded={isUtilitiesMenuOpen}
              className={`fluent-btn-secondary px-2.5 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                isUtilitiesMenuOpen ? 'border-[#F7CAC9]/50 text-white' : ''
              }`}
              title="Lưu nháp, Sinh đề song sinh, Kiểm toán đề & Sinh hàng loạt"
            >
              {isGeneratingTwins || isAuditingBalance ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F7CAC9]" />
              ) : (
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#F7CAC9]" />
              )}
              <span>Tiện ích</span>
              <ChevronDown className="w-3 h-3 text-[#B6A6D8]" />
            </button>

            {isUtilitiesMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-64 py-1.5 bg-[#15082E]/98 backdrop-blur-2xl border border-white/15 rounded-[6px] shadow-2xl shadow-black/80 z-[120] animate-fadeIn text-xs divide-y divide-white/8">
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsUtilitiesMenuOpen(false);
                      void performSaveDraft(true);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center justify-between text-[#F5EFF9] hover:bg-white/8 transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Save className="w-3.5 h-3.5 text-theme-accent shrink-0" />
                      <span>Lưu bản nháp ngay</span>
                    </span>
                    <span className="text-[10px] font-mono text-[#B6A6D8]/70">Nháp</span>
                  </button>

                  <button
                    type="button"
                    disabled={isGeneratingTwins}
                    onClick={() => {
                      setIsUtilitiesMenuOpen(false);
                      void handleGenerateTwinsAI();
                    }}
                    className="w-full px-3 py-2 text-left flex items-center justify-between text-[#F5EFF9] hover:bg-white/8 transition cursor-pointer disabled:opacity-50"
                  >
                    <span className="flex items-center gap-2">
                      <Layers className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      <span>{isGeneratingTwins ? 'Đang sinh đề song sinh...' : 'Đề Song Sinh (102/103)'}</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={isAuditingBalance}
                    onClick={() => {
                      setIsUtilitiesMenuOpen(false);
                      void handleAuditBalanceAI();
                    }}
                    className="w-full px-3 py-2 text-left flex items-center justify-between text-[#F5EFF9] hover:bg-white/8 transition cursor-pointer disabled:opacity-50"
                  >
                    <span className="flex items-center gap-2">
                      <Scale className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                      <span>{isAuditingBalance ? 'Đang kiểm toán...' : 'Kiểm Toán Cân Bằng Đề'}</span>
                    </span>
                  </button>
                </div>

                {onOpenBulkGenerator && (
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsUtilitiesMenuOpen(false);
                        onOpenBulkGenerator();
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2 text-sky-200 hover:bg-white/8 transition cursor-pointer font-medium"
                    >
                      <Zap className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                      <span>Sinh Hàng Loạt Theo Ma Trận</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              vibrateTap();
              soundFx.playClick();
              setIsAiPanelOpen((prev) => {
                const next = !prev;
                if (next) {
                  setTimeout(() => aiTopicInputRef.current?.focus(), 60);
                }
                return next;
              });
            }}
            aria-expanded={isAiPanelOpen}
            className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 border ${
              isAiPanelOpen
                ? 'bg-[#3E1D74] text-[#F7CAC9] border-[#F7CAC9]/50'
                : 'bg-white/[0.04] hover:bg-white/[0.09] text-[#E5DBF7] border-white/15'
            }`}
            title="Bật/tắt ngăn Trợ lý AI hỗ trợ biên soạn"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>{isAiPanelOpen ? 'Ẩn Trợ Lý AI' : 'Trợ Lý AI'}</span>
            {isAiPanelOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* 2. DRAFT RECOVERY BANNER */}
      {showDraftBanner && detectedDraft && (
        <div className="p-3.5 bg-[#190839] border border-amber-500/45 rounded-[6px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Database className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs font-bold text-amber-200 flex items-center gap-2 flex-wrap">
                <span>Phát hiện bản nháp chưa hoàn thành trong IndexedDB</span>
                {detectedDraft.savedAt && (
                  <span className="font-mono tabular-nums text-[11px] text-amber-300/80 font-normal">
                    · {questionDraftService.formatFriendlyTime(detectedDraft.savedAt)}
                  </span>
                )}
              </div>
              {detectedDraft.questionText && (
                <p className="text-[11px] text-amber-100/75 truncate max-w-2xl">"{detectedDraft.questionText}"</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleRestoreDraft(detectedDraft)}
              className="fluent-btn-primary px-3 py-1.5 rounded-[4px] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#190839]" />
              <span>Khôi Phục Nháp</span>
            </button>
            <button
              type="button"
              onClick={() => setShowDraftPreviewModal(true)}
              className="fluent-btn-secondary px-2.5 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 text-amber-300" />
              <span>Xem Nháp</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDiscardDraft()}
              className="px-2.5 py-1.5 rounded-[4px] bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Xóa
            </button>
          </div>
        </div>
      )}

      {draftToastMessage && (
        <div className="p-2.5 rounded-[4px] bg-[#190839] border border-theme-accent/45 text-white text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-theme-accent shrink-0" />
          <span className="font-semibold">{draftToastMessage}</span>
        </div>
      )}

      {/* 3. COLLAPSIBLE AI ASSISTANT DRAWER (Default Collapsed: isAiPanelOpen === false) */}
      <div className="rounded-[6px] border border-white/12 bg-[#160731]">
        {!isAiPanelOpen ? (
          <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-[#B6A6D8]/85 min-w-0 flex-wrap">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="font-semibold text-white">Ngăn Trợ Lý AI (Thu gọn)</span>
              <span className="hidden sm:inline text-[#B6A6D8]/70">
                · Soạn nháp theo cấu hình{' '}
                <strong className="text-amber-300 font-medium">
                  {QUESTION_ROUND_FORMATS[roundFormat]?.shortName || roundFormat}
                </strong>{' '}
                ({DIGITAL_COMPETENCY_DOMAINS[domain]?.code})
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                setIsAiPanelOpen(true);
                setTimeout(() => aiTopicInputRef.current?.focus(), 60);
              }}
              className="fluent-btn-secondary px-3 py-1 rounded-[4px] text-xs font-semibold text-amber-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wand2 className="w-3.5 h-3.5 text-amber-300" />
              <span>Mở Trợ Lý AI</span>
            </button>
          </div>
        ) : (
          <div className="p-4 space-y-3.5 animate-fadeIn">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <div>
                  <span className="text-xs sm:text-sm font-bold text-white">Trợ Lý AI Hỗ Trợ Soạn Câu Hỏi</span>
                  <div className="text-[11px] text-[#B6A6D8]/75 flex flex-wrap items-center gap-1.5">
                    <span>
                      Đang soạn cho:{' '}
                      <strong className="text-amber-300 font-medium">
                        {QUESTION_ROUND_FORMATS[roundFormat]?.shortName || roundFormat}
                      </strong>{' '}
                      · {COMPETITION_STAGES[stage]?.name} · {DIGITAL_COMPETENCY_DOMAINS[domain]?.code} ·{' '}
                      {COGNITIVE_LEVELS[cognitiveLevel]?.name}
                    </span>
                    {activeEditorTab !== 'MATRIX' && (
                      <button
                        type="button"
                        onClick={() => {
                          vibrateTap();
                          setActiveEditorTab('MATRIX');
                        }}
                        className="text-theme-accent hover:underline font-semibold cursor-pointer"
                      >
                        (Đổi ở Bước 1)
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {onOpenBulkGenerator && (
                  <button
                    type="button"
                    onClick={onOpenBulkGenerator}
                    className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] text-[11px] font-semibold text-sky-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Zap className="w-3 h-3 text-sky-300" />
                    <span>Sinh Hàng Loạt</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsAiPanelOpen(false)}
                  className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Thu gọn</span>
                </button>
              </div>
            </div>

            {/* Topic Prompt & Controls Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center">
              <div className="lg:col-span-6 relative">
                <input
                  ref={aiTopicInputRef}
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !isAiGenerating) {
                      e.preventDefault();
                      void handleAiGenerateDraft();
                    }
                  }}
                  placeholder="Nhập chủ đề hoặc tình huống (VD: Deepfake giọng nói, NĐ 13/2023...)"
                  className="w-full bg-black/55 border border-white/20 rounded-[4px] pl-3 pr-8 py-2 text-xs text-white placeholder-white/35 focus:border-theme-accent focus:outline-none"
                />
                {aiTopic && (
                  <button
                    type="button"
                    onClick={() => setAiTopic('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white text-xs cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="lg:col-span-3">
                <select
                  value={aiSelectedDocId}
                  onChange={(e) => setAiSelectedDocId(e.target.value)}
                  className="fluent-input fluent-select w-full px-2.5 py-2 text-xs text-white focus:outline-none truncate"
                  title="Tài liệu pháp lý tham chiếu cho AI"
                >
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id} className="bg-[#190839] text-white">
                      {doc.documentNumber} · {doc.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3 flex items-center gap-2">
                <select
                  value={aiSuggestionCount}
                  onChange={(e) => setAiSuggestionCount(Number(e.target.value))}
                  className="fluent-input fluent-select w-28 px-2 py-2 text-xs text-white font-mono font-semibold focus:outline-none shrink-0"
                  title="Số lượng câu gợi ý"
                >
                  <option value={1} className="bg-[#190839]">1 câu (Điền)</option>
                  <option value={2} className="bg-[#190839]">2 gợi ý</option>
                  <option value={3} className="bg-[#190839]">3 gợi ý</option>
                  <option value={5} className="bg-[#190839]">5 gợi ý</option>
                </select>

                <button
                  type="button"
                  disabled={isAiGenerating}
                  onClick={() => void handleAiGenerateDraft()}
                  className="fluent-btn-secondary flex-1 py-2 px-3 rounded-[4px] border-theme-accent/45 text-theme-accent hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {isAiGenerating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang soạn...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>AI Gợi Ý Nháp</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Search Grounding + Suggested Domain Topics */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    vibrateTap();
                    const list = DOMAIN_SUGGESTED_TOPICS[domain] || DOMAIN_SUGGESTED_TOPICS.MIEN_4;
                    const randomTopic = list[Math.floor(Math.random() * list.length)];
                    setAiTopic(randomTopic);
                  }}
                  className="text-[11px] text-amber-300 hover:text-amber-200 flex items-center gap-1 px-2 py-1 rounded-[4px] bg-white/[0.04] border border-white/10 cursor-pointer whitespace-nowrap"
                >
                  <Lightbulb className="w-3 h-3" />
                  <span>Gợi ý ngẫu nhiên</span>
                </button>
                {(DOMAIN_SUGGESTED_TOPICS[domain] || DOMAIN_SUGGESTED_TOPICS.MIEN_4).slice(0, 3).map((topicItem) => (
                  <button
                    key={topicItem}
                    type="button"
                    disabled={isAiGenerating}
                    onClick={() => {
                      setAiTopic(topicItem);
                      void handleAiGenerateDraft(topicItem);
                    }}
                    className="px-2 py-1 bg-white/[0.04] hover:bg-white/10 border border-white/10 rounded-[4px] text-[11px] text-[#E5DBF7] hover:text-white transition cursor-pointer disabled:opacity-50 truncate max-w-xs"
                  >
                    {topicItem}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-emerald-300 shrink-0">
                <input
                  type="checkbox"
                  checked={aiUseSearchGrounding}
                  onChange={(e) => setAiUseSearchGrounding(e.target.checked)}
                  className="w-3.5 h-3.5 rounded-[2px] border-emerald-500 bg-black text-emerald-500 accent-emerald-500 cursor-pointer"
                />
                <Globe className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[11px]">Google Search Grounding</span>
              </label>
            </div>

            {aiSuccessMessage && (
              <div className="p-2.5 bg-emerald-950/50 border border-emerald-500/40 rounded-[4px] text-emerald-200 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{aiSuccessMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleAiGenerateDraft()}
                  disabled={isAiGenerating}
                  className="text-[11px] text-emerald-300 hover:text-white underline flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Tạo phương án khác</span>
                </button>
              </div>
            )}

            {aiError && (
              <div className="p-2.5 bg-rose-950/50 border border-rose-500/40 rounded-[4px] text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{aiError}</span>
              </div>
            )}

            {aiGroundingSources.length > 0 && (
              <div className="p-2.5 bg-emerald-950/30 border border-emerald-500/25 rounded-[4px] space-y-1.5">
                <div className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  <span>Nguồn tham chiếu thực tế (<span className="font-mono tabular-nums">{aiGroundingSources.length}</span>)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {aiGroundingSources.map((src, idx) => (
                    <a
                      key={idx}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-1 rounded-[4px] bg-black/40 border border-emerald-500/20 text-[11px] text-emerald-200 flex items-center justify-between gap-2 hover:border-emerald-400/50"
                    >
                      <span className="truncate">{src.title || src.uri}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Batch Suggestion Preview Cards (when user generates 2-5 suggestions) */}
            {aiPreviewItems.length > 0 && (
              <div className="space-y-2.5 pt-1 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-emerald-400" />
                    <span>Gợi ý từ AI (<span className="font-mono tabular-nums">{aiPreviewItems.length}</span> câu)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      aiPreviewItems.forEach((item, idx) => {
                        if (!aiSavedPreviewIndices.has(idx)) {
                          handleQuickSaveAiPreview(item, idx);
                        }
                      });
                    }}
                    className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] text-[11px] font-semibold text-emerald-300 flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Lưu nhanh tất cả (<span className="font-mono tabular-nums">{aiPreviewItems.length - aiSavedPreviewIndices.size}</span>)</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {aiPreviewItems.map((pq, idx) => {
                    const isSaved = aiSavedPreviewIndices.has(idx);
                    const audit = aiPreviewAudits[idx];
                    const isAuditing = auditingPreviewIdx === idx;
                    return (
                      <div
                        key={idx}
                        className={`p-3 rounded-[6px] border space-y-2 ${
                          isSaved ? 'bg-emerald-950/15 border-emerald-500/45' : 'bg-[#0F0524] border-white/12'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-[11px] text-[#B6A6D8]">
                            <span className="font-mono tabular-nums font-bold text-theme-accent">#{idx + 1}</span>
                            <span aria-hidden="true">·</span>
                            <span>{pq.cognitiveLevel || cognitiveLevel}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleAuditAiPreview(pq, idx)}
                              disabled={isAuditing}
                              className="fluent-btn-secondary px-2 py-1 rounded-[4px] text-[11px] font-semibold text-amber-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              {isAuditing ? <RefreshCw className="w-3 h-3 animate-spin" /> : <ShieldCheck className="w-3 h-3" />}
                              <span>Thẩm định</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => applyAiQuestionToManualForm(pq, `#${idx + 1}`)}
                              className="fluent-btn-primary px-2.5 py-1 rounded-[4px] text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <FileText className="w-3 h-3 text-[#190839]" />
                              <span>Nạp vào khung soạn</span>
                            </button>
                            <button
                              type="button"
                              disabled={isSaved}
                              onClick={() => handleQuickSaveAiPreview(pq, idx)}
                              className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] text-[11px] font-semibold text-emerald-300 flex items-center gap-1 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                            >
                              <Check className="w-3 h-3" />
                              <span>{isSaved ? 'Đã lưu' : 'Lưu nhanh'}</span>
                            </button>
                          </div>
                        </div>

                        <p className="text-xs font-semibold text-white leading-relaxed">{pq.questionText}</p>

                        {pq.options && Object.keys(pq.options).length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                            {Object.entries(pq.options).map(([k, val]) => {
                              const isCorrect = pq.correctKey === k || pq.correctKey?.includes(k);
                              return (
                                <div
                                  key={k}
                                  className={`px-2 py-1.5 rounded-[4px] border flex items-start gap-1.5 ${
                                    isCorrect
                                      ? 'bg-emerald-950/40 border-emerald-500/45 text-emerald-200 font-semibold'
                                      : 'bg-black/35 border-white/10 text-[#E5DBF7]'
                                  }`}
                                >
                                  <span className="font-mono font-bold">{k}.</span>
                                  <span>{String(val)}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {audit && (
                          <div className="p-2.5 rounded-[4px] bg-black/45 border border-amber-500/35 text-[11px] space-y-1">
                            <div className="flex items-center justify-between font-bold text-amber-300">
                              <span className="flex items-center gap-1">
                                <FileCheck2 className="w-3.5 h-3.5" />
                                <span>Đánh giá Hội đồng Khảo thí</span>
                              </span>
                              <span className="font-mono tabular-nums text-emerald-300">{audit.qualityScore}/100</span>
                            </div>
                            {audit.strengths?.length > 0 && (
                              <div className="text-white/80">
                                <span className="text-emerald-300 font-semibold">Ưu điểm:</span> {audit.strengths.join('; ')}
                              </div>
                            )}
                            {audit.weaknesses?.length > 0 && (
                              <div className="text-white/80">
                                <span className="text-rose-300 font-semibold">Cần lưu ý:</span> {audit.weaknesses.join('; ')}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. MAIN MANUAL-FIRST AUTHORING CARD SHELL */}
      <form
        id="unified-question-authoring-form"
        onSubmit={handleSubmit}
        noValidate
        className="fluent-card rounded-[6px] border border-white/12 bg-[#14052B] overflow-hidden"
      >
        {/* 4-Section Causal Editor Navigation: 1. Dạng câu & Ma trận -> 2. Nội dung -> 3. Pháp lý -> 4. Thẻ & Duyệt */}
        <div className="flex items-center gap-1 px-4 bg-[#110424] border-b border-white/10 overflow-x-auto no-scrollbar">
          {[
            {
              id: 'MATRIX' as QuestionEditorTab,
              label: '1. Dạng câu & Ma trận',
              icon: Layers,
              hint: isCurrentCellDeficit ? `Thiếu (${currentCellCount}/3)` : `${currentCellCount} câu`
            },
            { id: 'CONTENT' as QuestionEditorTab, label: '2. Nội dung & Đáp án', icon: FileText },
            { id: 'LEGAL' as QuestionEditorTab, label: '3. Pháp lý & Lời giải', icon: Scale },
            { id: 'MEDIA' as QuestionEditorTab, label: '4. Thẻ, Tệp & Duyệt', icon: ShieldCheck }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeEditorTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveEditorTab(tab.id);
                }}
                className={`px-3.5 py-2.5 text-xs font-sans font-semibold flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-theme-accent text-white bg-white/[0.04]'
                    : 'border-transparent text-[#B6A6D8] hover:text-white hover:bg-white/[0.02]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-theme-accent' : 'text-[#B6A6D8]'}`} />
                <span>{tab.label}</span>
                {tab.hint && (
                  <span
                    className={`text-[10px] font-mono tabular-nums ${
                      isCurrentCellDeficit ? 'text-amber-300 font-bold' : 'text-emerald-300/85'
                    }`}
                  >
                    · {tab.hint}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Form Content Body */}
        <div className="p-4 sm:p-5 text-xs space-y-4">
          {/* TAB 1: QUESTION FORMAT, ROUND & MATRIX */}
          <div className={activeEditorTab === 'MATRIX' ? 'space-y-5' : 'hidden'}>
            {/* Step 1A: Structure: Stage, ID, 2-Level Round Group & Format */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2 text-xs font-bold text-sky-300">
                <span className="flex items-center gap-1.5">
                  <Layers className="w-4 h-4" />
                  <span>Bước 1 · Chọn giai đoạn, vòng thi &amp; dạng câu hỏi BTI 2026</span>
                </span>
                <span className="text-[11px] text-white/45 font-normal">Chuẩn khảo thí 6 vòng</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#B6A6D8] font-semibold mb-1">Giai đoạn thi đấu:</label>
                  <select
                    value={stage}
                    onChange={(e) => handleStageChange(e.target.value as CompetitionStage)}
                    className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-2 text-white font-medium focus:border-sky-400 focus:outline-none"
                  >
                    {Object.values(COMPETITION_STAGES).map((s) => (
                      <option key={s.stage} value={s.stage}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[#B6A6D8] font-semibold">Mã câu hỏi (ID):</label>
                    <button
                      type="button"
                      onClick={() => setQuestionId(generateAutoId(stage, roundFormat))}
                      className="text-[11px] text-sky-400 hover:text-sky-300 font-mono underline cursor-pointer"
                    >
                      Sinh mã mới
                    </button>
                  </div>
                  <input
                    type="text"
                    value={questionId}
                    onChange={(e) => setQuestionId(e.target.value)}
                    className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-2 text-sky-300 font-mono font-bold focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs text-sky-300 mb-1.5 font-bold">
                    Mức 1: {stage === 'VONG_LOAI' ? 'Giai đoạn đề thi' : 'Chọn vòng thi'}
                  </label>
                  {stage === 'VONG_LOAI' ? (
                    <div className="p-2.5 bg-sky-950/35 border border-sky-400/35 rounded-[4px] text-xs space-y-1">
                      <div className="text-sky-300 font-bold">Đề thi Vòng Loại (28 câu duy nhất)</div>
                      <p className="text-white/70 text-[11px]">24 câu Phần I và 4 câu Phần II.</p>
                    </div>
                  ) : (
                    <select
                      value={roundGroup}
                      onChange={(e) => handleRoundGroupChange(e.target.value as BtiRoundGroupKey)}
                      className="w-full bg-black/65 border border-sky-500/40 rounded-[4px] px-3 py-2 text-xs text-white font-medium"
                    >
                      {getRoundGroupsForStage(stage).map((g) => (
                        <option key={g.key} value={g.key}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  {roundGroup === 'VCNV' ? (
                    <div className="p-2.5 bg-black/55 border border-amber-500/35 rounded-[4px] text-xs space-y-1">
                      <div className="text-amber-200 font-bold">Bộ đề VCNV 7 hàng chuẩn hóa</div>
                      <p className="text-white/70 text-[11px]">
                        1 Từ khóa chính + 1 Ô mạo hiểm + 4 Hàng ngang + 1 Ô trung tâm &amp; ảnh gợi ý.
                      </p>
                    </div>
                  ) : (
                    <>
                      <label className="block text-xs text-amber-300 mb-1.5 font-bold">
                        Mức 2: Dạng đề thi / Phần thi
                      </label>
                      <select
                        value={roundFormat}
                        onChange={(e) => handleFormatChange(e.target.value as QuestionRoundFormat)}
                        className="w-full bg-black/65 border border-amber-500/40 rounded-[4px] px-3 py-2 text-xs text-amber-200 font-medium"
                      >
                        {!getActiveFormatsForRoundGroup(stage === 'VONG_LOAI' ? 'VONG_LOAI' : roundGroup).some(
                          (f) => f.format === roundFormat
                        ) &&
                          QUESTION_ROUND_FORMATS[roundFormat] && (
                            <option value={roundFormat}>{QUESTION_ROUND_FORMATS[roundFormat].name}</option>
                          )}
                        {getActiveFormatsForRoundGroup(stage === 'VONG_LOAI' ? 'VONG_LOAI' : roundGroup).map((fmt) => (
                          <option key={fmt.format} value={fmt.format}>
                            {fmt.name}
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                </div>
              </div>

              {roundGroup === 'KHOI_DONG' && (
                <div className="p-3 bg-sky-950/35 border border-sky-500/30 rounded-[4px] space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                      <Users className="w-4 h-4" />
                      <span>Lượt thi Khởi động</span>
                    </label>
                    <span className="text-[11px] font-mono text-emerald-300">
                      {kdTurn === 'RIENG' ? 'Khởi động riêng' : 'Khởi động chung'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleKdTurnChange('RIENG')}
                      className={`p-2.5 rounded-[4px] border text-left cursor-pointer ${
                        kdTurn === 'RIENG' ? 'bg-sky-500/20 border-sky-400 text-white' : 'bg-black/40 border-white/10 text-white/65'
                      }`}
                    >
                      <div className="font-bold text-xs text-sky-200">1. Khởi động riêng</div>
                      <div className="text-[11px] text-white/60">12 câu / 60s cá nhân · +10đ đúng</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleKdTurnChange('CHUNG')}
                      className={`p-2.5 rounded-[4px] border text-left cursor-pointer ${
                        kdTurn === 'CHUNG' ? 'bg-indigo-500/20 border-indigo-400 text-white' : 'bg-black/40 border-white/10 text-white/65'
                      }`}
                    >
                      <div className="font-bold text-xs text-indigo-200">2. Khởi động chung</div>
                      <div className="text-[11px] text-white/60">Bấm chuông 3s · +10đ đúng, -5đ sai</div>
                    </button>
                  </div>
                </div>
              )}

              {QUESTION_ROUND_FORMATS[roundFormat] && (
                <div className="p-2.5 bg-sky-950/30 border border-sky-500/25 rounded-[4px] text-xs space-y-1">
                  <div className="flex items-center justify-between text-sky-300 font-semibold">
                    <span>{QUESTION_ROUND_FORMATS[roundFormat].ruleSection}</span>
                    <span className="font-mono text-[11px]">{QUESTION_ROUND_FORMATS[roundFormat].shortName}</span>
                  </div>
                  <p className="text-white/80 text-[11px]">{QUESTION_ROUND_FORMATS[roundFormat].description}</p>
                  <p className="text-amber-300 text-[11px]">Tính điểm: {QUESTION_ROUND_FORMATS[roundFormat].scoringRule}</p>

                  {roundGroup === 'VE_DICH' && (
                    <div className="pt-2 border-t border-sky-500/20 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold text-amber-300">Gói điểm Về Đích:</span>
                      {[
                        { pts: 20, sec: 15, label: 'Gói 20 điểm (15s)' },
                        { pts: 30, sec: 20, label: 'Gói 30 điểm (20s)' },
                        { pts: 40, sec: 30, label: 'Gói 40 điểm (30s)' }
                      ].map((pkg) => (
                        <button
                          key={pkg.pts}
                          type="button"
                          onClick={() => {
                            setPoints(pkg.pts);
                            setTimeLimit(pkg.sec);
                            setRoundName(`Vòng 4: Về Đích (${pkg.label})`);
                          }}
                          className={`px-2.5 py-1 rounded-[4px] text-xs font-mono font-bold cursor-pointer ${
                            points === pkg.pts ? 'bg-amber-500 text-slate-950' : 'bg-white/10 text-white/75 hover:bg-white/20'
                          }`}
                        >
                          {pkg.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Timing / Points */}
              {['VONG_LOAI', 'KHOI_DONG', 'VCNV', 'TANG_TOC', 'VE_DICH'].includes(roundGroup) || stage === 'VONG_LOAI' ? (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pt-1">
                  <div className="sm:col-span-5">
                    <label className="block text-white/65 mb-1">Tên vòng hiển thị:</label>
                    <input
                      type="text"
                      value={roundName}
                      onChange={(e) => setRoundName(e.target.value)}
                      className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-1.5 text-white text-xs"
                    />
                  </div>
                  <div className="sm:col-span-7">
                    <label className="block text-white/65 mb-1">Thời gian &amp; Thang điểm chuẩn:</label>
                    <div className="p-2 bg-black/50 border border-white/10 rounded-[4px] text-xs font-mono tabular-nums text-amber-300">
                      {timeLimit}s · {points} điểm (tự động theo luật BTI)
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <label className="block text-white/65 mb-1">Tên vòng:</label>
                    <input
                      type="text"
                      value={roundName}
                      onChange={(e) => setRoundName(e.target.value)}
                      className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-1.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-white/65 mb-1">Thời gian (giây):</label>
                    <input
                      type="number"
                      min={5}
                      max={180}
                      value={timeLimit}
                      onChange={(e) => setTimeLimit(Number(e.target.value))}
                      className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-1.5 font-mono font-bold text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-white/65 mb-1">Thang điểm:</label>
                    <input
                      type="number"
                      value={points}
                      onChange={(e) => setPoints(Number(e.target.value))}
                      className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-1.5 font-mono font-bold text-amber-300"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Step 1B: Domain & Cognitive Level + Live Matrix Deficit Advisor */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <span className="font-bold text-purple-300 flex items-center gap-1.5">
                  <Scale className="w-4 h-4" />
                  <span>Khung năng lực số (TT 02/2025) &amp; Mức độ nhận thức</span>
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleSuggestDeficitCell}
                    className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] border-theme-accent/40 text-theme-accent font-semibold text-xs whitespace-nowrap cursor-pointer"
                  >
                    Chọn ô thiếu hụt nhất
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleAiSmartTagAndClassify(false)}
                    disabled={isGeneratingAutoTags}
                    className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] border-purple-400/35 text-purple-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isGeneratingAutoTags ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    )}
                    <span>AI Gợi ý Miền &amp; Chủ đề</span>
                  </button>
                </div>
              </div>

              <div
                className={`px-3 py-2 rounded-[4px] border flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                  isCurrentCellDeficit ? 'bg-amber-950/25 border-amber-500/35' : 'bg-emerald-950/20 border-emerald-500/30'
                }`}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <Target className={`w-3.5 h-3.5 ${isCurrentCellDeficit ? 'text-amber-400' : 'text-emerald-400'}`} />
                  <span className="font-semibold text-white">
                    Ma trận 2D: {DIGITAL_COMPETENCY_DOMAINS[domain]?.code} × {COGNITIVE_LEVELS[cognitiveLevel]?.name}
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      isCurrentCellDeficit ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    · {currentCellCount} câu ({isCurrentCellDeficit ? 'Thiếu < 3' : 'Đạt chuẩn'})
                  </span>
                </div>
                {diffSuggestion && (
                  <span className="text-sky-300 font-mono">
                    Gợi ý từ đề bài: {COGNITIVE_LEVELS[diffSuggestion.suggestedLevel]?.name || diffSuggestion.suggestedLevel}
                  </span>
                )}
              </div>

              {aiClassificationResult && (
                <div className="p-3 rounded-[4px] bg-[#1D093B] border border-purple-500/35 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-white text-xs">Gợi ý phân loại từ nội dung câu hỏi</span>
                    <button
                      type="button"
                      onClick={handleApplyAllAiClassification}
                      className="fluent-btn-primary px-2.5 py-1 rounded-[4px] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3 h-3 text-[#190839]" />
                      <span>Áp dụng tất cả</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    {aiClassificationResult.suggestedSubject && (
                      <div className="p-2 rounded-[4px] bg-black/35 border border-white/10 flex items-center justify-between gap-2">
                        <span className="truncate text-white">Chủ đề: {aiClassificationResult.suggestedSubject}</span>
                        <button
                          type="button"
                          onClick={() => setCustomCategoryInput(aiClassificationResult.suggestedSubject!)}
                          className="text-purple-300 underline font-semibold shrink-0 cursor-pointer"
                        >
                          Áp dụng
                        </button>
                      </div>
                    )}
                    {aiClassificationResult.suggestedDomain && (
                      <div className="p-2 rounded-[4px] bg-black/35 border border-white/10 flex items-center justify-between gap-2">
                        <span className="truncate text-emerald-200">
                          {aiClassificationResult.suggestedDomain} ({aiClassificationResult.suggestedSubCompetency})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (DIGITAL_COMPETENCY_DOMAINS[aiClassificationResult.suggestedDomain!]) {
                              setDomain(aiClassificationResult.suggestedDomain!);
                              if (aiClassificationResult.suggestedSubCompetency) {
                                setSubCompetency(aiClassificationResult.suggestedSubCompetency);
                              }
                            }
                          }}
                          className="text-emerald-300 underline font-semibold shrink-0 cursor-pointer"
                        >
                          Áp dụng
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#B6A6D8] font-semibold mb-1">Miền năng lực số (I–VI):</label>
                  <select
                    value={domain}
                    onChange={(e) => handleDomainChange(e.target.value as DigitalCompetencyDomainKey)}
                    className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-2 text-white font-medium"
                  >
                    {Object.values(DIGITAL_COMPETENCY_DOMAINS).map((d) => (
                      <option key={d.key} value={d.key}>
                        {d.code}: {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#B6A6D8] font-semibold mb-1">Năng lực thành phần:</label>
                  <select
                    value={subCompetency}
                    onChange={(e) => setSubCompetency(e.target.value)}
                    className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-2 text-white font-medium"
                  >
                    {currentDomainObj?.subCompetencies?.map((sub) => (
                      <option key={sub.code} value={sub.code}>
                        Mục {sub.code}: {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#B6A6D8] font-semibold mb-1">Mức độ nhận thức:</label>
                  <select
                    value={cognitiveLevel}
                    onChange={(e) => setCognitiveLevel(e.target.value as CognitiveLevel)}
                    className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-2 text-white font-medium"
                  >
                    {Object.values(COGNITIVE_LEVELS).map((lvl) => (
                      <option key={lvl.level} value={lvl.level}>
                        {lvl.name} ({lvl.levelsRange})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Step 1 -> Step 2 Navigation Bar */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-[#B6A6D8]/75">
                Khung phương án ở Bước 2 sẽ tự động đồng bộ theo dạng câu vừa chọn.
              </span>
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  setActiveEditorTab('CONTENT');
                }}
                className="fluent-btn-secondary px-3.5 py-2 rounded-[4px] border-theme-accent/45 text-theme-accent font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Tiếp tục: 2. Nội dung &amp; Đáp án</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* TAB 2: CONTENT & OPTIONS */}
          <div className={activeEditorTab === 'CONTENT' ? 'space-y-4' : 'hidden'}>
            {/* Compact Matrix Quick-Jump Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white/[0.03] border border-white/10 rounded-[4px] text-[11px]">
              <div className="flex items-center gap-2 flex-wrap text-[#E5DBF7]">
                <span className="font-semibold text-white/70">Đang soạn theo:</span>
                <span>{COMPETITION_STAGES[stage]?.name || stage}</span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span className="text-amber-300 font-medium">{QUESTION_ROUND_FORMATS[roundFormat]?.name || roundFormat}</span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span className="font-mono tabular-nums text-sky-300">{timeLimit}s · {points} điểm</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveEditorTab('MATRIX');
                }}
                className="text-theme-accent hover:underline font-semibold cursor-pointer whitespace-nowrap"
              >
                ← Đổi dạng câu &amp; ma trận
              </button>
            </div>

            {/* Question Stem */}
            {roundGroup !== 'VCNV' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-emerald-400" />
                    <span>Nội dung câu hỏi &amp; Tình huống</span>
                  </span>
                  <span className="text-[11px] text-[#B6A6D8]/70">Bắt buộc nhập trước khi lưu</span>
                </div>

                <div>
                  <label className="block text-[#E5DBF7] mb-1.5 font-semibold">
                    Đề bài / Tình huống thực tiễn <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    placeholder="Nhập chi tiết đề bài, tình huống đặt ra cho thí sinh..."
                    className="w-full bg-black/55 border border-white/15 rounded-[4px] px-3 py-2.5 text-white text-xs sm:text-[13px] placeholder-white/35 focus:border-emerald-400 focus:outline-none leading-relaxed"
                  />
                </div>

                {similarQuestions.length > 0 && (
                  <div className="bg-amber-950/35 border border-amber-500/40 rounded-[4px] p-3 text-xs space-y-2">
                    <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Cảnh báo trùng lặp nội dung (<span className="font-mono tabular-nums">{similarQuestions.length}</span> câu tương tự)</span>
                    </div>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar">
                      {similarQuestions.map((sim, idx) => (
                        <div key={idx} className="bg-black/35 border border-white/10 rounded-[4px] p-2">
                          <div className="flex justify-between items-center mb-0.5 text-[10.5px]">
                            <span className="text-white/55 font-mono">{sim.question.id}</span>
                            <span className="font-mono font-bold text-amber-300">Tương đồng cao</span>
                          </div>
                          <p className="text-white/80 line-clamp-2">{sim.question.question_text}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Answer & Options Configuration */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex items-center justify-between pb-1">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-400" />
                  <span>Cấu hình phương án &amp; Đáp án chuẩn</span>
                </span>
                <span className="text-[11px] font-mono text-[#B6A6D8]">
                  {roundGroup === 'VCNV' ? 'Cấu trúc 7 hàng VCNV' : roundFormat}
                </span>
              </div>

              {/* CASE A: VCNV */}
              {roundType === 'VCNV' || roundGroup === 'VCNV' ? (
                <div className="space-y-3 p-3 bg-black/30 border border-cyan-500/35 rounded-[4px]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-white/10 pb-2">
                    <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <Target className="w-4 h-4" />
                      <span>Cấu trúc 7 hàng Vượt Chướng Ngại Vật (BTI 2026)</span>
                    </span>
                    <span className="text-[11px] text-cyan-300/80">
                      Tự động đếm chữ cái (không tính dấu cách)
                    </span>
                  </div>

                  {/* Row 1: Main Keyword */}
                  <div className="p-3 bg-black/45 border border-amber-500/35 rounded-[4px] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-amber-300">
                        Hàng 1: Từ khóa chướng ngại vật chính <span className="text-rose-400">*</span>
                      </label>
                      <span className="text-xs font-mono tabular-nums font-bold text-amber-300">
                        {countLetters(correctKey)} chữ cái
                      </span>
                    </div>
                    <input
                      type="text"
                      value={correctKey}
                      onChange={(e) => setCorrectKey(e.target.value.toUpperCase())}
                      placeholder="VD: AN TOÀN THÔNG TIN, CHỮ KÝ SỐ, NGHỊ ĐỊNH 13..."
                      className="w-full bg-black/70 border border-amber-500/45 rounded-[4px] px-3 py-2 text-amber-200 font-mono font-black uppercase text-sm focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  {/* Obstacle Image */}
                  <div className="p-3 bg-black/45 border border-cyan-500/35 rounded-[4px] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4" />
                        <span>Ảnh gợi ý chướng ngại vật (4 mảnh ghép che ảnh)</span>
                      </label>
                      {vcnvImage && (
                        <button
                          type="button"
                          onClick={() => setVcnvImage('')}
                          className="text-[11px] text-rose-400 hover:text-rose-300 underline cursor-pointer"
                        >
                          Xóa ảnh
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                      <div className="sm:col-span-6">
                        <label className="block text-[11px] text-white/65 mb-1 flex items-center gap-1">
                          <Upload className="w-3 h-3 text-cyan-400" />
                          <span>Tải ảnh từ máy tính:</span>
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => setVcnvImage(reader.result as string);
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="block w-full text-xs text-white/70 file:mr-2 file:py-1 file:px-2.5 file:rounded-[4px] file:border-0 file:text-xs file:font-semibold file:bg-cyan-600 file:text-white hover:file:bg-cyan-500 cursor-pointer"
                        />
                      </div>

                      <div className="sm:col-span-6">
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] text-white/65">Hoặc chọn từ Drive / URL:</label>
                          <GooglePickerTriggerButton
                            viewId="DOCS_IMAGES"
                            label="Chọn từ Drive"
                            variant="subtle"
                            onFilePicked={async (file) => {
                              const directUrl = await googlePickerService.getDirectImageUrl(file.id);
                              setVcnvImage(directUrl);
                            }}
                          />
                        </div>
                        <input
                          type="text"
                          value={vcnvImage.startsWith('data:') ? '(Ảnh tải từ máy tính)' : vcnvImage}
                          onChange={(e) => setVcnvImage(e.target.value)}
                          placeholder="https://... hoặc /images/obstacle.png"
                          disabled={vcnvImage.startsWith('data:')}
                          className="w-full bg-black/70 border border-white/15 rounded-[4px] px-2.5 py-1.5 text-xs text-white font-mono placeholder-white/30"
                        />
                      </div>
                    </div>

                    {vcnvImage && (
                      <div className="p-2.5 bg-black/70 border border-cyan-500/25 rounded-[4px] flex items-center gap-3">
                        <img
                          src={vcnvImage}
                          alt="Ảnh gợi ý chướng ngại vật"
                          className="w-24 h-16 object-cover rounded-[4px] border border-white/20 bg-[#0D0420] shrink-0"
                        />
                        <div className="text-xs space-y-1">
                          <div className="text-cyan-300 font-semibold flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Đã nạp ảnh gợi ý chướng ngại vật</span>
                          </div>
                          <p className="text-[11px] text-white/60">
                            Ảnh sẽ được chia thành 4 mảnh ghép tương ứng Hàng ngang 3–6 và Ô trung tâm (Hàng 7).
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Row 2: Risk Question */}
                  <div className="p-3 bg-black/45 border border-rose-500/30 rounded-[4px] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-rose-300">
                        Hàng 2: Ô mạo hiểm (+120đ / -50% điểm)
                      </label>
                      <span className="text-[10.5px] text-rose-300/70">Không đếm chữ cái</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                      <div className="md:col-span-7">
                        <textarea
                          rows={2}
                          value={vcnvRiskQuestion}
                          onChange={(e) => setVcnvRiskQuestion(e.target.value)}
                          placeholder="Nội dung câu hỏi tình huống ô mạo hiểm..."
                          className="w-full bg-black/70 border border-white/15 rounded-[4px] px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div className="md:col-span-5">
                        <textarea
                          rows={2}
                          value={vcnvRiskAnswer}
                          onChange={(e) => setVcnvRiskAnswer(e.target.value)}
                          placeholder="Đáp án hoặc biểu điểm ô mạo hiểm..."
                          className="w-full bg-black/70 border border-rose-500/40 rounded-[4px] px-3 py-1.5 text-xs text-rose-200 font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Rows 3-6: Horizontal clues */}
                  <div className="space-y-2">
                    {[
                      { num: 1, label: 'Hàng 3 · Hàng ngang 1', clue: vcnvClue1, setClue: setVcnvClue1, ans: vcnvAns1, setAns: setVcnvAns1 },
                      { num: 2, label: 'Hàng 4 · Hàng ngang 2', clue: vcnvClue2, setClue: setVcnvClue2, ans: vcnvAns2, setAns: setVcnvAns2 },
                      { num: 3, label: 'Hàng 5 · Hàng ngang 3', clue: vcnvClue3, setClue: setVcnvClue3, ans: vcnvAns3, setAns: setVcnvAns3 },
                      { num: 4, label: 'Hàng 6 · Hàng ngang 4', clue: vcnvClue4, setClue: setVcnvClue4, ans: vcnvAns4, setAns: setVcnvAns4 }
                    ].map((row) => (
                      <div key={row.num} className="p-2.5 bg-black/40 border border-white/10 rounded-[4px] space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-sky-300">{row.label} (15s · 10đ)</span>
                          <span className="text-xs font-mono tabular-nums font-bold text-sky-300">
                            {countLetters(row.ans)} chữ cái
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                          <div className="md:col-span-7">
                            <input
                              type="text"
                              value={row.clue}
                              onChange={(e) => row.setClue(e.target.value)}
                              placeholder={`Câu hỏi gợi ý hàng ngang ${row.num}...`}
                              className="w-full bg-black/70 border border-white/15 rounded-[4px] px-3 py-1.5 text-xs text-white"
                            />
                          </div>
                          <div className="md:col-span-5">
                            <input
                              type="text"
                              value={row.ans}
                              onChange={(e) => row.setAns(e.target.value.toUpperCase())}
                              placeholder={`Đáp án hàng ngang ${row.num}...`}
                              className="w-full bg-black/70 border border-sky-500/40 rounded-[4px] px-3 py-1.5 text-xs text-sky-200 font-mono font-bold uppercase"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Row 7: Center Clue */}
                  <div className="p-3 bg-black/45 border border-amber-500/30 rounded-[4px] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-300">Hàng 7: Ô trung tâm (15s · 10đ)</span>
                      <span className="text-xs font-mono tabular-nums font-bold text-amber-300">
                        {countLetters(vcnvCenterAns)} chữ cái
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                      <div className="md:col-span-7">
                        <input
                          type="text"
                          value={vcnvCenter}
                          onChange={(e) => setVcnvCenter(e.target.value)}
                          placeholder="Gợi ý ô trung tâm..."
                          className="w-full bg-black/70 border border-white/15 rounded-[4px] px-3 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div className="md:col-span-5">
                        <input
                          type="text"
                          value={vcnvCenterAns}
                          onChange={(e) => setVcnvCenterAns(e.target.value.toUpperCase())}
                          placeholder="Đáp án ô trung tâm..."
                          className="w-full bg-black/70 border border-amber-500/40 rounded-[4px] px-3 py-1.5 text-xs text-amber-200 font-mono font-bold uppercase"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ) : roundType === 'TRUE_FALSE_4' ? (
                /* CASE B: TRUE_FALSE_4 */
                <div className="space-y-3 p-3 bg-black/25 border border-purple-500/30 rounded-[4px]">
                  <div className="flex items-center justify-between text-purple-300 font-bold">
                    <span>4 Mệnh đề Đúng / Sai (a, b, c, d)</span>
                    <span className="text-[11px] text-purple-200/80 font-normal">Chuẩn Phần II Bộ GD&amp;ĐT &amp; Về Đích 4.2</span>
                  </div>

                  <div className="space-y-2">
                    {tfItems.map((item, idx) => (
                      <div key={item.key} className="flex items-center gap-2">
                        <span className="w-6 font-mono font-bold text-purple-300 text-center">{item.key})</span>
                        <input
                          type="text"
                          value={item.text}
                          onChange={(e) => {
                            const next = [...tfItems];
                            next[idx].text = e.target.value;
                            setTfItems(next);
                          }}
                          placeholder={`Nội dung mệnh đề ${item.key}...`}
                          className="flex-1 bg-black/60 border border-white/15 rounded-[4px] px-3 py-1.5 text-white"
                        />
                        <div className="flex rounded-[4px] overflow-hidden border border-white/15 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...tfItems];
                              next[idx].isCorrect = true;
                              setTfItems(next);
                            }}
                            className={`px-3 py-1 font-mono font-bold text-xs cursor-pointer ${
                              item.isCorrect ? 'bg-emerald-600 text-white' : 'bg-white/5 text-white/45 hover:text-white'
                            }`}
                          >
                            ĐÚNG
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...tfItems];
                              next[idx].isCorrect = false;
                              setTfItems(next);
                            }}
                            className={`px-3 py-1 font-mono font-bold text-xs cursor-pointer ${
                              !item.isCorrect ? 'bg-rose-600 text-white' : 'bg-white/5 text-white/45 hover:text-white'
                            }`}
                          >
                            SAI
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="text-[11px] font-mono text-purple-200/85 bg-black/40 p-2 rounded-[4px] border border-purple-500/20">
                    Đáp án tổng hợp: {tfItems.map((i) => `${i.key}: ${i.isCorrect ? 'Đ' : 'S'}`).join(' · ')}
                  </div>
                </div>
              ) : roundFormat === 'TT_SAP_XEP' || roundType === 'SEQUENCING' ? (
                /* CASE C: SEQUENCING */
                <div className="space-y-3 p-3 bg-black/25 border border-amber-500/30 rounded-[4px]">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <span className="text-amber-300 font-bold text-xs">Các bước quy trình (Tăng tốc - Sắp xếp)</span>
                      <p className="text-[11px] text-white/55">Thí sinh nộp câu trả lời dạng thứ tự (VD: B-C-A-D)</p>
                    </div>
                    <div className="flex gap-1">
                      {[4, 5, 6].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => {
                            setOptionCount(num);
                            setCorrectKey(['A', 'B', 'C', 'D', 'E', 'F'].slice(0, num).join('-'));
                          }}
                          className={`px-2.5 py-1 rounded-[4px] text-[11px] font-mono font-bold cursor-pointer ${
                            optionCount === num ? 'bg-amber-500 text-slate-950' : 'bg-white/10 text-white/65'
                          }`}
                        >
                          {num} bước
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { key: 'A', val: optionA, setVal: setOptionA },
                      { key: 'B', val: optionB, setVal: setOptionB },
                      { key: 'C', val: optionC, setVal: setOptionC },
                      { key: 'D', val: optionD, setVal: setOptionD },
                      ...(optionCount >= 5 ? [{ key: 'E', val: optionE, setVal: setOptionE }] : []),
                      ...(optionCount >= 6 ? [{ key: 'F', val: optionF, setVal: setOptionF }] : [])
                    ].map((step) => (
                      <div key={step.key}>
                        <label className="block text-white/65 text-[11px] font-mono mb-0.5">Bước {step.key}:</label>
                        <input
                          type="text"
                          value={step.val}
                          onChange={(e) => step.setVal(e.target.value)}
                          placeholder={`Nội dung bước ${step.key}...`}
                          className="w-full bg-black/60 border border-white/15 rounded-[4px] px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="p-2.5 bg-black/45 border border-amber-500/35 rounded-[4px] space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-amber-300 font-bold text-xs">Trình tự sắp xếp đúng (nối bằng dấu -):</label>
                      <button
                        type="button"
                        onClick={() => {
                          const keys = ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, optionCount);
                          setCorrectKey(keys.reverse().join('-'));
                        }}
                        className="text-[11px] font-mono text-sky-400 hover:text-sky-300 underline cursor-pointer"
                      >
                        Đảo ngược mẫu
                      </button>
                    </div>
                    <input
                      type="text"
                      value={correctKey}
                      onChange={(e) => setCorrectKey(e.target.value.toUpperCase())}
                      placeholder="VD: B-C-A-D"
                      className="w-full bg-black/70 border border-amber-500/45 rounded-[4px] px-3 py-1.5 text-amber-300 font-mono font-bold uppercase text-sm"
                    />
                  </div>
                </div>
              ) : roundFormat === 'TT_TRAC_NGHIEM_6' || roundType === 'ELIMINATION_6' ? (
                /* CASE D: 6-OPTION ELIMINATION */
                <div className="space-y-3 p-3 bg-black/25 border border-blue-500/35 rounded-[4px]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2">
                    <span className="text-blue-300 font-bold text-xs">6 Phương án lựa chọn (Tăng tốc)</span>
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] text-white/60 mr-1">Đáp án đúng:</span>
                      {['A', 'B', 'C', 'D', 'E', 'F'].map((key) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setCorrectKey(key)}
                          className={`w-6 h-6 rounded-[4px] text-xs font-mono font-bold cursor-pointer ${
                            correctKey === key ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-white/70 hover:bg-white/20'
                          }`}
                        >
                          {key}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[
                      { key: 'A', val: optionA, setVal: setOptionA },
                      { key: 'B', val: optionB, setVal: setOptionB },
                      { key: 'C', val: optionC, setVal: setOptionC },
                      { key: 'D', val: optionD, setVal: setOptionD },
                      { key: 'E', val: optionE, setVal: setOptionE },
                      { key: 'F', val: optionF, setVal: setOptionF }
                    ].map((opt) => {
                      const isSelected = correctKey === opt.key;
                      return (
                        <div
                          key={opt.key}
                          className={`p-2 rounded-[4px] border ${
                            isSelected ? 'bg-emerald-950/35 border-emerald-400' : 'bg-black/45 border-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className={`text-xs font-mono font-bold ${isSelected ? 'text-emerald-300' : 'text-white/75'}`}>
                              Phương án {opt.key}
                            </span>
                            <button
                              type="button"
                              onClick={() => setCorrectKey(opt.key)}
                              className={`px-2 py-0.5 rounded-[4px] text-[10.5px] font-mono font-bold cursor-pointer ${
                                isSelected ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-white/65 hover:text-white'
                              }`}
                            >
                              {isSelected ? 'Đáp án đúng' : 'Chọn đúng'}
                            </button>
                          </div>
                          <input
                            type="text"
                            value={opt.val}
                            onChange={(e) => opt.setVal(e.target.value)}
                            placeholder={`Nội dung phương án ${opt.key}...`}
                            className="w-full bg-black/60 border border-white/15 rounded-[4px] px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : roundType === 'SHORT_ANSWER' || roundType === 'FILL_IN_BLANK' ? (
                /* CASE E: SHORT ANSWER */
                <div className="p-3.5 bg-black/25 border border-cyan-500/30 rounded-[4px] space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-cyan-300 font-bold text-xs">
                      Từ khóa / Đáp án ngắn chuẩn xác <span className="text-rose-400">*</span>
                    </label>
                    <span className="text-xs font-mono tabular-nums font-bold text-cyan-300">
                      {countLetters(correctKey)} chữ cái
                    </span>
                  </div>
                  <input
                    type="text"
                    value={correctKey}
                    onChange={(e) => setCorrectKey(e.target.value)}
                    placeholder="VD: NGHỊ ĐỊNH 13, 1986, CHỮ KÝ SỐ..."
                    className="w-full bg-black/60 border border-cyan-500/40 rounded-[4px] px-3 py-2 text-cyan-200 font-mono font-bold uppercase text-sm focus:border-cyan-400 focus:outline-none"
                  />
                  <div className="text-[11px] text-white/55 flex items-center justify-between">
                    <span>Hệ thống tự động đối khớp không phân biệt hoa thường.</span>
                    {correctKey && <span className="font-mono tabular-nums">{correctKey.length} ký tự</span>}
                  </div>
                </div>
              ) : (
                /* CASE F: STANDARD MULTIPLE CHOICE A-D */
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <span className="text-[#B6A6D8]">
                      4 phương án lựa chọn ·{' '}
                      <strong className="text-amber-300">
                        {roundFormat === 'KD_TRAC_NGHIEM_ABCD'
                          ? 'Khởi động trắc nghiệm ABCD'
                          : roundFormat === 'VD_AID_4'
                            ? 'Về Đích AID 4 phương án'
                            : 'Trắc nghiệm chuẩn'}
                      </strong>
                    </span>

                    <button
                      type="button"
                      onClick={() => void handleGenerateDistractorsAI()}
                      disabled={isGeneratingDistractors}
                      className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] border-amber-400/35 text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                      title="AI phân tích câu hỏi và đáp án đúng để điền 3 phương án nhiễu còn lại"
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${isGeneratingDistractors ? 'animate-spin' : ''}`} />
                      <span>{isGeneratingDistractors ? 'Đang tạo nhiễu...' : 'AI Sinh Phương Án Nhiễu'}</span>
                    </button>
                  </div>

                  {distractorResult && (
                    <div className="p-3 bg-black/35 border border-amber-500/35 rounded-[4px] space-y-2 text-xs">
                      <div className="flex items-center justify-between font-bold text-amber-300">
                        <span>Đã sinh {distractorResult.distractors.length} phương án nhiễu sư phạm</span>
                        <span className="text-[11px] font-mono text-amber-200/70">BTI Distractor Engine</span>
                      </div>
                      {distractorResult.authoringAdvice && (
                        <p className="text-white/75 text-[11px]">{distractorResult.authoringAdvice}</p>
                      )}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        {distractorResult.distractors.map((d) => (
                          <div key={d.key} className="p-2 rounded-[4px] bg-black/45 border border-white/10 space-y-1">
                            <div className="flex items-center justify-between font-mono text-[11px]">
                              <span className="font-bold text-amber-300">Phương án {d.key}</span>
                              <span className="tabular-nums text-amber-200">{d.plausibilityScore}%</span>
                            </div>
                            <p className="text-white/65 text-[11px] line-clamp-2">{d.rationale}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { key: 'A', val: optionA, setVal: setOptionA },
                      { key: 'B', val: optionB, setVal: setOptionB },
                      { key: 'C', val: optionC, setVal: setOptionC },
                      { key: 'D', val: optionD, setVal: setOptionD }
                    ].map((opt) => (
                      <div key={opt.key}>
                        <label className="block text-[#B6A6D8] font-mono mb-1 text-xs">
                          Phương án {opt.key} <span className="text-rose-400">*</span>
                        </label>
                        <input
                          type="text"
                          value={opt.val}
                          onChange={(e) => opt.setVal(e.target.value)}
                          placeholder={`Nội dung phương án ${opt.key}...`}
                          className="w-full bg-black/55 border border-white/15 rounded-[4px] px-3 py-2 text-white text-xs focus:border-theme-accent focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-emerald-400 font-bold mb-1 text-xs">
                      Đáp án đúng chuẩn:
                    </label>
                    <select
                      value={correctKey}
                      onChange={(e) => setCorrectKey(e.target.value)}
                      className="w-full sm:w-64 bg-black/60 border border-emerald-500/40 rounded-[4px] px-3 py-2 text-emerald-300 font-mono font-bold text-xs"
                    >
                      <option value="A">Phương án A</option>
                      <option value="B">Phương án B</option>
                      <option value="C">Phương án C</option>
                      <option value="D">Phương án D</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
            {/* Step 2 Navigation Bar */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveEditorTab('MATRIX');
                }}
                className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>1. Dạng câu &amp; Ma trận</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  setActiveEditorTab('LEGAL');
                }}
                className="fluent-btn-secondary px-3.5 py-1.5 rounded-[4px] border-theme-accent/45 text-theme-accent font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <span>Tiếp tục: 3. Pháp lý &amp; Lời giải</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* TAB 3: LEGAL, EXPLANATION & TRANSLATION */}
          <div className={activeEditorTab === 'LEGAL' ? 'space-y-4' : 'hidden'}>
            {/* Explanation */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-[#E5DBF7] font-semibold">
                  Giải thích đáp án, bóc tách bẫy &amp; bài học thực tiễn:
                </label>
                <button
                  type="button"
                  onClick={() => void handleExpandExplanationAI()}
                  disabled={isExpandingExplanation}
                  className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] border-amber-400/35 text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isExpandingExplanation ? 'animate-spin' : ''}`} />
                  <span>{isExpandingExplanation ? 'Đang mở rộng...' : 'AI Mở Rộng Rubric'}</span>
                </button>
              </div>
              <textarea
                rows={4}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Giải thích vì sao đáp án này đúng, căn cứ vào điều luật nào và dấu hiệu nhận biết..."
                className="w-full bg-black/55 border border-white/15 rounded-[4px] px-3 py-2 text-white placeholder-white/35 focus:border-blue-400 focus:outline-none leading-relaxed"
              />
              {smartRubricResult && (
                <div className="p-3 bg-black/35 border border-purple-500/30 rounded-[4px] space-y-1 text-xs text-white/85">
                  <div className="font-bold text-purple-300">Phân tích Rubric sư phạm</div>
                  <div><strong className="text-emerald-300">Vì sao đúng:</strong> {smartRubricResult.rubric.whyCorrect}</div>
                  <div><strong className="text-amber-300">Cạm bẫy thí sinh:</strong> {smartRubricResult.rubric.commonPitfalls}</div>
                  <div><strong className="text-cyan-300">Bài học cốt lõi:</strong> {smartRubricResult.rubric.coreTakeaway}</div>
                </div>
              )}
            </div>

            {/* Legal Reference */}
            <div className="pt-4 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[#E5DBF7] font-semibold">Căn cứ pháp lý tham chiếu (Luật / Nghị định / Thông tư):</label>
                <button
                  type="button"
                  onClick={() => void handleLegalGroundingAI()}
                  disabled={isGroundingLegal}
                  className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] border-amber-400/35 text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Scale className={`w-3.5 h-3.5 ${isGroundingLegal ? 'animate-spin' : ''}`} />
                  <span>{isGroundingLegal ? 'Đang đối soát...' : 'AI Gợi Ý Căn Cứ'}</span>
                </button>
              </div>
              <input
                type="text"
                value={legalReference}
                onChange={(e) => setLegalReference(e.target.value)}
                placeholder="VD: Nghị định 13/2023/NĐ-CP Điều 9, Luật 91/2025/QH15..."
                className="w-full bg-black/55 border border-white/15 rounded-[4px] px-3 py-2 text-amber-300 font-mono"
              />
              {legalGroundingResult && (
                <div className="p-2.5 rounded-[4px] bg-amber-950/35 border border-amber-500/30 text-[11px] text-amber-200 space-y-1">
                  <div className="font-bold text-amber-300">
                    {legalGroundingResult.bestMatchDecree}
                    {legalGroundingResult.isOutdated && <span className="ml-2 text-rose-300">(Hết hiệu lực)</span>}
                  </div>
                  <div className="text-white/80">{legalGroundingResult.complianceSummary}</div>
                </div>
              )}
            </div>

            {/* VN Law Compliance, AI Disclosure & Translation */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold text-white">Kiểm duyệt pháp lý &amp; Dịch đa ngôn ngữ</span>
                </div>
                {(() => {
                  const fullContent = `${questionText} ${explanation} ${legalReference} ${optionA} ${optionB} ${optionC} ${optionD}`;
                  const compliance = checkContentCompliance(fullContent, 'QUESTION_BANK');
                  return compliance.isSafe ? (
                    <span className="text-[11px] font-mono text-emerald-300">Đạt chuẩn Luật 91/2025 &amp; 116/2025</span>
                  ) : (
                    <span className="text-[11px] font-mono text-amber-300">{compliance.reasonVi}</span>
                  );
                })()}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                <label className="inline-flex items-center gap-2 text-xs text-white/85 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isAiAssisted}
                    onChange={(e) => setIsAiAssisted(e.target.checked)}
                    className="rounded-[2px] border-white/30 bg-black/40 text-[#F7CAC9]"
                  />
                  <span>
                    Gắn nhãn có AI hỗ trợ biên soạn{' '}
                    <span className="text-[11px] font-mono text-[#B6A6D8]">(Điều 11 Luật AI 134/2025/QH15)</span>
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <select
                    value={selectedTransLang}
                    onChange={(e) => setSelectedTransLang(e.target.value)}
                    className="px-2 py-1 rounded-[4px] bg-[#0D0420] border border-white/15 text-xs text-white font-mono"
                    aria-label="Chọn ngôn ngữ dịch"
                  >
                    {SUPPORTED_TRANSLATION_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.nativeLabel} ({lang.code.toUpperCase()})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={isTranslating || !questionText.trim()}
                    onClick={async () => {
                      vibrateTap();
                      setIsTranslating(true);
                      setTranslationError(null);
                      try {
                        const translated = await translationService.translateQuestion(
                          {
                            id: questionId || `draft_${Date.now()}`,
                            question_text: questionText,
                            options: { A: optionA, B: optionB, C: optionC, D: optionD },
                            explanation
                          },
                          selectedTransLang
                        );
                        setTranslations((prev) => ({ ...prev, [selectedTransLang]: translated }));
                        vibrateSuccess();
                      } catch (err: any) {
                        setTranslationError(err?.message || 'Không thể dịch câu hỏi.');
                      } finally {
                        setIsTranslating(false);
                      }
                    }}
                    className="fluent-btn-secondary px-3 py-1 rounded-[4px] border-[#F7CAC9]/35 text-[#F7CAC9] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isTranslating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
                    <span>{isTranslating ? 'Đang dịch...' : 'Dịch bằng AI'}</span>
                  </button>
                </div>
              </div>

              {translationError && (
                <div className="text-[11px] font-mono text-rose-300 bg-rose-950/40 border border-rose-500/30 px-2.5 py-1.5 rounded-[4px]">
                  {translationError}
                </div>
              )}

              {translations[selectedTransLang] && (
                <div className="p-2.5 rounded-[4px] bg-black/35 border border-white/10 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#F7CAC9]">
                    <span>Bản dịch ({selectedTransLang.toUpperCase()})</span>
                    <span>Đã đính kèm câu hỏi</span>
                  </div>
                  <p className="text-white/95 font-medium">{translations[selectedTransLang].question_text}</p>
                </div>
              )}
            </div>

            {/* Step 3 Navigation Bar */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveEditorTab('CONTENT');
                }}
                className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>2. Nội dung &amp; Đáp án</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  setActiveEditorTab('MEDIA');
                }}
                className="fluent-btn-secondary px-3.5 py-1.5 rounded-[4px] border-theme-accent/45 text-theme-accent font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <span>Tiếp tục: 4. Thẻ, Tệp &amp; Duyệt</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* TAB 4: MEDIA, TAGS & APPROVAL */}
          <div className={activeEditorTab === 'MEDIA' ? 'space-y-5' : 'hidden'}>
            {/* Media Attachment */}
            <div className="space-y-3">
              <div className="font-bold text-sky-300 pb-1 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4" />
                <span>Phương tiện minh họa &amp; Google Drive</span>
              </div>

              {roundGroup === 'VCNV' ? (
                <p className="text-[11px] text-amber-300/90">
                  Với vòng Vượt Chướng Ngại Vật, ảnh gợi ý mảnh ghép được cấu hình trực tiếp trong tab 2 (Nội dung &amp; Đáp án).
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#B6A6D8] mb-1">Loại phương tiện đính kèm:</label>
                    <select
                      value={mediaType}
                      onChange={(e) => setMediaType(e.target.value as any)}
                      className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-1.5 text-white"
                    >
                      <option value="NONE">Không đính kèm</option>
                      <option value="IMAGE">Hình ảnh (URL)</option>
                      <option value="VIDEO">Video (URL / YouTube)</option>
                      <option value="AUDIO">Âm thanh (URL Audio)</option>
                    </select>
                  </div>

                  {mediaType !== 'NONE' && (
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[#B6A6D8]">Đường dẫn liên kết (URL):</label>
                        <GooglePickerTriggerButton
                          viewId={mediaType === 'IMAGE' ? 'DOCS_IMAGES' : mediaType === 'VIDEO' ? 'DOCS_VIDEOS' : 'ALL'}
                          label="Chọn từ Google Drive"
                          variant="subtle"
                          onFilePicked={async (file) => {
                            if (mediaType === 'IMAGE') {
                              const directUrl = await googlePickerService.getDirectImageUrl(file.id);
                              setMediaUrl(directUrl);
                            } else if (file.url) {
                              setMediaUrl(file.url);
                            }
                          }}
                        />
                      </div>
                      <input
                        type="url"
                        value={mediaUrl}
                        onChange={(e) => setMediaUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-1.5 text-sky-300 font-mono"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Category & Tags */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex items-center justify-between pb-1">
                <span className="font-bold text-purple-300">Chủ đề &amp; Thẻ phân loại</span>
                <button
                  type="button"
                  onClick={() => void handleAiSmartTagAndClassify(false)}
                  disabled={isGeneratingAutoTags}
                  className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] border-purple-400/35 text-purple-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isGeneratingAutoTags ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3 text-amber-300" />}
                  <span>Auto-Tag với AI</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#B6A6D8] mb-1 font-semibold">Danh mục có sẵn:</label>
                  <select
                    value={customCategoryInput}
                    onChange={(e) => setCustomCategoryInput(e.target.value)}
                    className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-1.5 text-purple-200"
                  >
                    {questionBankManager.getCustomCategories().map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                    {!questionBankManager.getCustomCategories().some((c) => c.name === customCategoryInput) &&
                      customCategoryInput && <option value={customCategoryInput}>{customCategoryInput}</option>}
                  </select>
                </div>
                <div>
                  <label className="block text-[#B6A6D8] mb-1 font-semibold">Hoặc nhập chủ đề mới:</label>
                  <input
                    type="text"
                    value={customCategoryInput}
                    onChange={(e) => setCustomCategoryInput(e.target.value)}
                    placeholder="Tự nhập chủ đề..."
                    className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-1.5 text-purple-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#B6A6D8] mb-1">Thẻ phân loại (cách nhau bởi dấu phẩy):</label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="an_toan_so, quyen_rieng_tu..."
                  className="w-full bg-black/60 border border-white/15 rounded-[4px] px-3 py-1.5 text-white/85 font-mono"
                />

                <div className="mt-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] text-white/50">Nhấn vào thẻ để gắn nhanh:</span>
                    {questionBankManager.getCustomTags().length > 10 && (
                      <button
                        type="button"
                        onClick={() => setIsTagsExpanded(!isTagsExpanded)}
                        className="text-[11px] text-sky-400 hover:text-sky-300 cursor-pointer"
                      >
                        {isTagsExpanded ? 'Thu gọn' : 'Xem tất cả'}
                      </button>
                    )}
                  </div>
                  <div className={`flex flex-wrap gap-1.5 overflow-hidden ${isTagsExpanded ? 'max-h-56 overflow-y-auto custom-scrollbar' : 'max-h-[52px]'}`}>
                    {questionBankManager.getCustomTags().map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleAddTag(tag)}
                        className="px-2 py-0.5 rounded-[4px] text-[11px] font-mono border border-white/15 text-purple-200 bg-white/[0.04] hover:bg-white/10 cursor-pointer"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Approval Status & Notes */}
            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <span className="text-amber-300 font-bold text-xs">Trạng thái phê duyệt &amp; Ghi chú thẩm định</span>
                {questionToEdit?.approved_by && (
                  <span className="text-[11px] font-mono text-emerald-300">Người duyệt: {questionToEdit.approved_by}</span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  {
                    id: 'PENDING_REVIEW' as const,
                    label: 'Chờ duyệt',
                    sub: 'Đưa vào hàng chờ kiểm duyệt',
                    activeCls: 'bg-amber-500/20 border-amber-400 text-amber-200'
                  },
                  {
                    id: 'APPROVED' as const,
                    label: 'Đã duyệt',
                    sub: 'Sẵn sàng đưa vào bộ đề thi',
                    activeCls: 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  },
                  {
                    id: 'REJECTED' as const,
                    label: 'Cần sửa lại',
                    sub: 'Gắn cờ cần chỉnh sửa thêm',
                    activeCls: 'bg-rose-500/20 border-rose-400 text-rose-200'
                  }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      vibrateTap();
                      setApprovalStatus(opt.id);
                    }}
                    className={`p-2.5 rounded-[4px] border text-left transition cursor-pointer ${
                      approvalStatus === opt.id
                        ? opt.activeCls
                        : 'bg-black/40 border-white/10 text-white/55 hover:text-white hover:border-white/20'
                    }`}
                  >
                    <div className="font-bold text-xs">{opt.label}</div>
                    <div className="text-[11px] opacity-75 mt-0.5">{opt.sub}</div>
                  </button>
                ))}
              </div>

              <textarea
                rows={2}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Nhập nhận xét thẩm định hoặc yêu cầu chỉnh sửa..."
                className="w-full bg-black/55 border border-white/15 rounded-[4px] px-3 py-2 text-amber-200 text-xs placeholder-white/30"
              />
            </div>

            {/* Step 4 Navigation Bar */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveEditorTab('LEGAL');
                }}
                className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>3. Pháp lý &amp; Lời giải</span>
              </button>
              <span className="text-[11px] text-emerald-300/85">
                Hoàn tất thông tin và nhấn lưu bên dưới để đưa câu hỏi vào kho đề.
              </span>
            </div>
          </div>

          {saveToast && (
            <div className="p-2.5 rounded-[4px] bg-emerald-950/75 border border-emerald-500/45 text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-semibold">{saveToast}</span>
            </div>
          )}
        </div>

        {/* Sticky / Bottom Action Footer */}
        <div className="px-4 sm:px-5 py-3 bg-[#110424] border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-[11px] text-[#B6A6D8]/80 flex-wrap">
            <span>Phím tắt:</span>
            <span><kbd className="font-mono text-theme-accent">Ctrl+S</kbd> Lưu</span>
            <span><kbd className="font-mono text-sky-300">Ctrl+Shift+S</kbd> Lưu &amp; Thêm Tiếp</span>
            <span><kbd className="font-mono text-white/80">Ctrl+Z</kbd> Hoàn tác</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            {onCancelReturn && (
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  onCancelReturn();
                }}
                className="fluent-btn-secondary px-3.5 py-2 rounded-[4px] text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Hủy &amp; Quay lại
              </button>
            )}

            <button
              type="button"
              onClick={() => void executeSave(true)}
              className="fluent-btn-secondary px-3.5 py-2 rounded-[4px] border-sky-400/40 text-sky-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-sky-300" />
              <span>Lưu &amp; Thêm Tiếp</span>
            </button>

            <button
              type="submit"
              className="fluent-btn-primary px-4 sm:px-5 py-2 rounded-[4px] text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Save className="w-4 h-4 text-[#190839]" />
              <span>{questionToEdit ? 'Cập Nhật Câu Hỏi' : 'Lưu Vào Ngân Hàng'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* DRAFT PREVIEW MODAL */}
      <ResponsiveModal
        isOpen={Boolean(showDraftPreviewModal && detectedDraft)}
        onClose={() => setShowDraftPreviewModal(false)}
        maxWidth="2xl"
        zIndexClass="z-[10000000]"
        title="Chi Tiết Bản Nháp IndexedDB"
        subtitle={
          detectedDraft?.savedAt
            ? `Lưu lúc ${new Date(detectedDraft.savedAt).toLocaleString('vi-VN')} · ${questionDraftService.formatFriendlyTime(detectedDraft.savedAt)}`
            : undefined
        }
        icon={
          <div className="w-8 h-8 rounded-[4px] bg-amber-500/20 border border-amber-400/35 flex items-center justify-center text-amber-300">
            <Eye className="w-4 h-4" />
          </div>
        }
        bodyClassName="space-y-3 text-xs font-sans"
        footer={
          detectedDraft ? (
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => void handleDiscardDraft()}
                className="px-3 py-1.5 rounded-[4px] bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa Bản Nháp</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowDraftPreviewModal(false)}
                  className="fluent-btn-secondary px-3.5 py-1.5 rounded-[4px] text-xs cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => void handleRestoreDraft(detectedDraft)}
                  className="fluent-btn-primary px-4 py-1.5 rounded-[4px] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#190839]" />
                  <span>Khôi Phục Bản Nháp</span>
                </button>
              </div>
            </div>
          ) : undefined
        }
      >
        {detectedDraft && (
          <div className="space-y-3">
            <div className="text-xs text-[#B6A6D8] flex flex-wrap gap-2 font-mono">
              <span>{detectedDraft.stage}</span>
              <span>·</span>
              <span>{detectedDraft.roundFormat}</span>
              <span>·</span>
              <span>{detectedDraft.cognitiveLevel}</span>
            </div>
            <div className="p-3 rounded-[4px] bg-[#0D0420] border border-white/10 text-white whitespace-pre-wrap leading-relaxed">
              {detectedDraft.questionText || '(Chưa có nội dung câu hỏi)'}
            </div>
            {detectedDraft.explanation && (
              <div className="p-2.5 rounded-[4px] bg-[#0D0420] border border-white/10 text-[#E5DBF7]">
                <strong>Giải thích:</strong> {detectedDraft.explanation}
              </div>
            )}
          </div>
        )}
      </ResponsiveModal>

      {/* BALANCE & BIAS AUDIT MODAL */}
      <ResponsiveModal
        isOpen={Boolean(showBalanceModal && balanceAuditResult)}
        onClose={() => setShowBalanceModal(false)}
        maxWidth="lg"
        zIndexClass="z-[10000000]"
        title="Kiểm Toán Cân Bằng & Thiên Kiến Đề Thi"
        subtitle="Đánh giá chất lượng phương án & ngôn ngữ khảo thí"
        icon={
          <div className="w-8 h-8 rounded-[4px] bg-sky-500/20 text-sky-300 flex items-center justify-center border border-sky-400/40">
            <Scale className="w-4 h-4" />
          </div>
        }
        bodyClassName="space-y-3 text-xs font-sans"
        footer={
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowBalanceModal(false)}
              className="fluent-btn-primary px-4 py-2 rounded-[4px] text-xs font-bold cursor-pointer"
            >
              Quay lại soạn thảo
            </button>
          </div>
        }
      >
        {balanceAuditResult && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-[4px] bg-[#0D0420] border border-white/10 space-y-1">
                <span className="text-[#B6A6D8] text-[11px]">Điểm cân bằng tổng thể</span>
                <div className="text-2xl font-black text-sky-300 font-mono tabular-nums">
                  {balanceAuditResult.overallScore}
                  <span className="text-sm text-white/50">/100</span>
                </div>
                <div className="text-[11px] font-bold text-emerald-300">
                  {balanceAuditResult.balanceRating === 'EXCELLENT' ? 'Cân bằng tốt' : 'Cần điều chỉnh'}
                </div>
              </div>
              <div className="p-3 rounded-[4px] bg-[#0D0420] border border-white/10 space-y-1">
                <span className="text-[#B6A6D8] text-[11px]">Độ rõ ràng ngữ nghĩa</span>
                <div className="text-2xl font-black text-emerald-300 font-mono tabular-nums">
                  {balanceAuditResult.clarityScore}%
                </div>
              </div>
            </div>

            <div className="p-3 rounded-[4px] bg-[#0D0420] border border-white/10 space-y-1">
              <div className="font-bold text-white">Cân đối độ dài phương án</div>
              <p className="text-[#E5DBF7] leading-relaxed">{balanceAuditResult.lengthDetails}</p>
            </div>

            <div className="p-3 rounded-[4px] bg-[#0D0420] border border-white/10 space-y-1">
              <div className="font-bold text-white">Rủi ro thiên kiến: {balanceAuditResult.biasRisk}</div>
              <p className="text-[#E5DBF7]">{balanceAuditResult.biasNotes}</p>
            </div>

            {balanceAuditResult.recommendations && balanceAuditResult.recommendations.length > 0 && (
              <div className="p-3 rounded-[4px] bg-sky-950/30 border border-sky-500/30 space-y-1">
                <span className="font-bold text-sky-300">Gợi ý cải tiến:</span>
                <ul className="list-disc pl-4 space-y-0.5 text-[#E5DBF7]">
                  {balanceAuditResult.recommendations.map((rec, idx) => (
                    <li key={idx}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </ResponsiveModal>

      {/* TWIN VARIANTS MODAL */}
      <ResponsiveModal
        isOpen={Boolean(showTwinModal && twinVariantsList.length > 0)}
        onClose={() => setShowTwinModal(false)}
        maxWidth="2xl"
        zIndexClass="z-[10000000]"
        title="Đề Thi Song Sinh (Mã đề 102/103)"
        subtitle="Cùng chuẩn ma trận, khác kịch bản thực tiễn"
        icon={
          <div className="w-8 h-8 rounded-[4px] bg-emerald-500/20 text-emerald-300 flex items-center justify-center border border-emerald-400/40">
            <Layers className="w-4 h-4" />
          </div>
        }
        bodyClassName="space-y-3 text-xs font-sans"
        footer={
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowTwinModal(false)}
              className="fluent-btn-secondary px-4 py-1.5 rounded-[4px] text-xs cursor-pointer"
            >
              Đóng
            </button>
          </div>
        }
      >
        {twinVariantsList.map((twin, idx) => (
          <div key={idx} className="p-3.5 rounded-[6px] bg-[#0D0420] border border-emerald-500/30 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-bold text-emerald-300">{twin.title || `Biến thể Song sinh #${idx + 1}`}</span>
              {twin.variationTechnique && (
                <span className="text-[11px] text-emerald-200 font-mono">{twin.variationTechnique}</span>
              )}
            </div>
            <p className="text-white text-xs font-medium leading-relaxed bg-white/[0.04] p-2.5 rounded-[4px] border border-white/10">
              {twin.question_text}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              {Object.entries(twin.options || {}).map(([k, val]) => (
                <div
                  key={k}
                  className={`p-2 rounded-[4px] border flex items-center gap-2 ${
                    k === twin.correct_key
                      ? 'bg-emerald-950/40 border-emerald-400 text-emerald-200 font-bold'
                      : 'bg-[#160A2A] border-white/10 text-[#E5DBF7]'
                  }`}
                >
                  <span className="font-mono">{k}.</span>
                  <span className="truncate">{val}</span>
                </div>
              ))}
            </div>
            {twin.explanation && (
              <div className="text-[11px] text-[#B6A6D8] bg-white/[0.04] p-2 rounded-[4px]">
                <strong className="text-white">Giải thích:</strong> {twin.explanation}
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleSaveTwinToBank(twin)}
                className="fluent-btn-primary px-3 py-1.5 font-bold rounded-[4px] text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#190839]" />
                <span>Lưu Biến Thể Vào Ngân Hàng</span>
              </button>
            </div>
          </div>
        ))}
      </ResponsiveModal>

      {/* DUPLICATE CONFIRM DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(pendingDuplicateConfirm)}
        onClose={() => setPendingDuplicateConfirm(null)}
        onConfirm={() => {
          if (!pendingDuplicateConfirm) return;
          const { andCreateNew } = pendingDuplicateConfirm;
          setPendingDuplicateConfirm(null);
          void executeSave(andCreateNew, true);
        }}
        tone="warning"
        zIndexClass="z-[10000001]"
        title="Cảnh báo trùng lặp nội dung câu hỏi"
        description={pendingDuplicateConfirm?.msg || ''}
        confirmLabel="Tiếp tục lưu"
        cancelLabel="Quay lại chỉnh sửa"
      />
    </div>
  );
};
