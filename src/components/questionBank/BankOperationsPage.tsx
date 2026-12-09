import React, { useState, useMemo, useEffect } from 'react';
import {
  ShieldCheck,
  GitBranch,
  Layers,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Download,
  Upload,
  X,
  Lock,
  Unlock,
  Activity,
  Compass,
  BookOpen,
  Zap
} from 'lucide-react';
import { QuestionItem, CompetitionStage } from '../../types';
import { questionBankManager } from '../../services/questionBankManager';
import { questionLifecycleService } from '../../services/questionLifecycleService';
import { bankGapAnalysisService } from '../../services/bankGapAnalysisService';
import { psychometricFlawService } from '../../services/psychometricFlawService';
import { isomorphicVariantService } from '../../services/isomorphicVariantService';
import { examSealService } from '../../services/examSealService';
import { wordExamService } from '../../services/wordExamService';
import { regulatoryLinterService } from '../../services/regulatoryLinterService';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap, vibrateSuccess, vibrateWarning } from '../../utils/hapticUtils';

export type BankOperationsTabKey =
  | 'LIFECYCLE'
  | 'LIFECYCLE_RESERVE'
  | 'GAP_ANALYSIS'
  | 'PSYCHOMETRICS'
  | 'VARIANTS'
  | 'SEAL_VAULT'
  | 'WORD_STUDIO'
  | 'LINTER';

export const OPERATIONS_TABS: ReadonlyArray<{
  key: BankOperationsTabKey;
  shortLabel: string;
}> = [
  { key: 'LIFECYCLE', shortLabel: 'Vòng đời & Cách ly' },
  { key: 'GAP_ANALYSIS', shortLabel: 'Khoảng trống ma trận' },
  { key: 'PSYCHOMETRICS', shortLabel: 'Thẩm định & Lệch đáp án' },
  { key: 'VARIANTS', shortLabel: 'Biến thể song sinh 1:1' },
  { key: 'SEAL_VAULT', shortLabel: 'Niêm phong SHA-256' },
  { key: 'WORD_STUDIO', shortLabel: 'Soạn thảo Word .docx' },
  { key: 'LINTER', shortLabel: 'Thuật ngữ & Pháp lý' }
];

interface BankOperationsPageProps {
  defaultTab?: BankOperationsTabKey;
  tabTriggerNonce?: number;
  hideShellHeader?: boolean;
  onTabChange?: (tab: BankOperationsTabKey) => void;
  onQuestionsUpdated?: () => void;
  onNavigateToAutopilot?: (prefillPrompt?: string) => void;
}

export const BankOperationsPage: React.FC<BankOperationsPageProps> = ({
  defaultTab = 'LIFECYCLE',
  tabTriggerNonce = 0,
  hideShellHeader = false,
  onTabChange,
  onQuestionsUpdated,
  onNavigateToAutopilot
}) => {
  const [activeTab, setActiveTab] = useState<BankOperationsTabKey>(defaultTab);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab, tabTriggerNonce]);

  // General Questions state
  const [questions, setQuestions] = useState<QuestionItem[]>(() => questionBankManager.getQuestions());
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    return questionBankManager.subscribe(() => {
      setQuestions(questionBankManager.getQuestions());
    });
  }, []);

  const refreshData = () => {
    const qList = questionBankManager.getQuestions();
    setQuestions(qList);
    if (onQuestionsUpdated) onQuestionsUpdated();
  };

  // 1. LIFECYCLE & QUARANTINE STATE
  const vaultStats = useMemo(() => questionLifecycleService.getVaultStats(), [questions]);
  const quarantinedQuestions = useMemo(() => questionLifecycleService.getQuarantinedQuestions(), [questions]);
  const [quarantineStage, setQuarantineStage] = useState<CompetitionStage>('BAN_KET_1');
  const [quarantineMatchName, setQuarantineMatchName] = useState<string>('Trận Bán Kết 1 - BTI 2026');

  const handleQuarantineStage = () => {
    vibrateTap();
    soundFx.playClick();
    setErrorMsg(null);
    setSuccessMsg(null);
    const stageQuestions = questions.filter((q) => q.stage === quarantineStage);
    if (stageQuestions.length === 0) {
      soundFx.playError();
      vibrateWarning();
      setErrorMsg(`Không tìm thấy câu hỏi nào thuộc giai đoạn ${quarantineStage} để cách ly.`);
      return;
    }
    const count = questionLifecycleService.quarantineQuestionsForMatch(
      stageQuestions.map((q) => q.id),
      quarantineMatchName,
      quarantineStage
    );
    refreshData();
    soundFx.playCorrect();
    vibrateSuccess();
    setSuccessMsg(`Đã cách ly thành công ${count} câu hỏi của "${quarantineMatchName}" để chống lặp đề.`);
  };

  const handleReleaseAllQuarantine = () => {
    vibrateTap();
    soundFx.playPop();
    setErrorMsg(null);
    setSuccessMsg(null);
    const ids = quarantinedQuestions.map((q) => q.id);
    const count = questionLifecycleService.releaseQuarantine(ids);
    refreshData();
    soundFx.playCorrect();
    vibrateSuccess();
    setSuccessMsg(`Đã giải phóng cách ly cho ${count} câu hỏi để sẵn sàng cho mùa thi mới.`);
  };

  // 2. GAP ANALYSIS STATE
  const gapAnalysis = useMemo(() => bankGapAnalysisService.analyzeBank(questions), [questions]);
  const [selectedGapPrompt, setSelectedGapPrompt] = useState<string | null>(null);

  // 3. PSYCHOMETRICS & KEY BALANCE STATE
  const keyDistribution = useMemo(() => psychometricFlawService.analyzeKeyDistribution(questions), [questions]);
  const itemFlaws = useMemo(() => psychometricFlawService.scanBankForFlaws(questions), [questions]);

  // 4. ISOMORPHIC TWINS STATE
  const [selectedParentQId, setSelectedParentQId] = useState<string>(questions[0]?.id || '');
  const [twinQuestionText, setTwinQuestionText] = useState<string>('');
  const [twinCorrectKey, setTwinCorrectKey] = useState<string>('');
  const [twinExplanation, setTwinExplanation] = useState<string>('');
  const parentQuestion = useMemo(
    () => questions.find((q) => q.id === selectedParentQId),
    [questions, selectedParentQId]
  );
  const existingTwins = useMemo(
    () => isomorphicVariantService.getVariantsForQuestion(selectedParentQId),
    [selectedParentQId, questions]
  );

  const handleCreateTwin = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!parentQuestion || !twinQuestionText.trim() || !twinCorrectKey.trim()) {
      soundFx.playError();
      vibrateWarning();
      setErrorMsg('Vui lòng điền nội dung câu hỏi và đáp án cho biến thể song sinh.');
      return;
    }
    vibrateTap();
    soundFx.playClick();
    isomorphicVariantService.createIsomorphicVariant(parentQuestion, {
      question_text: twinQuestionText,
      correct_key: twinCorrectKey,
      explanation: twinExplanation
    });
    setTwinQuestionText('');
    setTwinCorrectKey('');
    setTwinExplanation('');
    refreshData();
    soundFx.playCorrect();
    vibrateSuccess();
    setSuccessMsg(`Đã tạo thành công câu hỏi song sinh dự phòng cho mã ${parentQuestion.id}.`);
  };

  // 5. SEAL VAULT STATE
  const [sealedPackages, setSealedPackages] = useState(() => examSealService.getAllSeals());
  const [sealName, setSealName] = useState<string>('Bộ Đề Bán Kết 1 (Chính Thức)');
  const [sealStage, setSealStage] = useState<CompetitionStage>('BAN_KET_1');
  const [verifyResult, setVerifyResult] = useState<{ id: string; msg: string; isValid: boolean } | null>(null);

  const handleCreateSeal = async () => {
    vibrateTap();
    soundFx.playClick();
    setErrorMsg(null);
    setSuccessMsg(null);
    const stageQs = questions.filter((q) => q.stage === sealStage);
    if (stageQs.length === 0) {
      soundFx.playError();
      vibrateWarning();
      setErrorMsg(`Không có câu hỏi nào thuộc giai đoạn ${sealStage} để niêm phong.`);
      return;
    }
    const sealed = await examSealService.sealExamPackage(
      sealName,
      sealStage,
      stageQs,
      'Hội Đồng Khảo Thí BTI 2026',
      'Chủ Tịch Hội Đồng',
      'Đề thi đã được hội đồng khảo thí duyệt 100%'
    );
    setSealedPackages(examSealService.getAllSeals());
    refreshData();
    soundFx.playCorrect();
    vibrateSuccess();
    setSuccessMsg(
      `Đã niêm phong mật mã SHA-256 thành công cho ${stageQs.length} câu hỏi. Mã Checksum: ${sealed.sha256Checksum.substring(0, 16)}...`
    );
  };

  const handleVerifySeal = async (sealId: string) => {
    vibrateTap();
    soundFx.playClick();
    setErrorMsg(null);
    try {
      const res = await examSealService.verifySealIntegrity(sealId, 'Thư Ký Giám Sát');
      setVerifyResult({
        id: sealId,
        isValid: res.isValid,
        msg: res.notes
      });
      if (res.isValid) {
        soundFx.playCorrect();
        vibrateSuccess();
      } else {
        soundFx.playError();
        vibrateWarning();
      }
    } catch (e: any) {
      soundFx.playError();
      vibrateWarning();
      setErrorMsg(e.message || 'Lỗi đối soát mã băm');
    }
  };

  // 6. WORD STUDIO STATE
  const [wordInputText, setWordInputText] = useState<string>('');
  const [isExportingWord, setIsExportingWord] = useState<boolean>(false);

  const handleParseWordText = () => {
    if (!wordInputText.trim()) return;
    vibrateTap();
    soundFx.playClick();
    setErrorMsg(null);
    setSuccessMsg(null);
    const { questions: parsed, warnings } = wordExamService.parseWordExamText(wordInputText);
    if (parsed.length > 0) {
      questionBankManager.batchImport(parsed);
      refreshData();
      soundFx.playCorrect();
      vibrateSuccess();
      setWordInputText('');
      setSuccessMsg(`Đã bóc tách và nhập khẩu thành công ${parsed.length} câu hỏi từ định dạng Word.`);
    } else {
      soundFx.playError();
      vibrateWarning();
      setErrorMsg(warnings.join(' · ') || 'Không tìm thấy câu hỏi hợp lệ trong văn bản.');
    }
  };

  const handleExportWord = (stage?: CompetitionStage) => {
    vibrateTap();
    soundFx.playClick();
    setErrorMsg(null);
    setIsExportingWord(true);
    try {
      const exportQs = stage ? questions.filter((q) => q.stage === stage) : questions;
      const title = stage
        ? `ĐỀ THI BTI 2026 - GIAI ĐOẠN ${stage}`
        : 'NGÂN HÀNG CÂU HỎI KHẢO THÍ BTI 2026';
      wordExamService.exportExamToWord(exportQs, title, true);
      soundFx.playCorrect();
      vibrateSuccess();
      setSuccessMsg(`Đã xuất tệp Word (.doc) thành công (${exportQs.length} câu hỏi).`);
    } catch (e: any) {
      console.error(e);
      soundFx.playError();
      vibrateWarning();
      setErrorMsg(e?.message || 'Lỗi xuất file Word');
    } finally {
      setIsExportingWord(false);
    }
  };

  // 7. REGULATORY LINTER STATE
  const linterIssues = useMemo(() => regulatoryLinterService.lintBank(questions), [questions]);
  const handleAutoFixAllTerminology = () => {
    vibrateTap();
    soundFx.playClick();
    setErrorMsg(null);
    const count = regulatoryLinterService.autoFixTerminology(questions.map((q) => q.id));
    refreshData();
    soundFx.playCorrect();
    vibrateSuccess();
    setSuccessMsg(
      `Đã tự động chuẩn hóa thuật ngữ CNTT và cập nhật căn cứ pháp lý hiện hành cho ${count} câu hỏi.`
    );
  };

  const navTabs = [
    {
      id: 'LIFECYCLE',
      label: '1. Vòng Đời & Cách Ly',
      icon: Layers,
      count: `${vaultStats.vaultCounts.ARCHIVED} cách ly`
    },
    {
      id: 'GAP_ANALYSIS',
      label: '2. Khoảng Trống Ma Trận',
      icon: Compass,
      count: `${gapAnalysis.healthScore}%`
    },
    {
      id: 'PSYCHOMETRICS',
      label: '3. Thẩm Định & Lệch Đáp Án',
      icon: Activity,
      count: `${itemFlaws.length} lỗi`
    },
    {
      id: 'VARIANTS',
      label: '4. Biến Thể Song Sinh 1:1',
      icon: GitBranch,
      count: 'Dự phòng'
    },
    {
      id: 'SEAL_VAULT',
      label: '5. Niêm Phong SHA-256',
      icon: Lock,
      count: `${sealedPackages.length} gói`
    },
    {
      id: 'WORD_STUDIO',
      label: '6. Soạn Thảo Word .docx',
      icon: FileText,
      count: 'In ấn'
    },
    {
      id: 'LINTER',
      label: '7. Thuật Ngữ & Pháp Lý',
      icon: BookOpen,
      count: `${linterIssues.length} mục`
    }
  ] as const;

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Top 7-Tab Navigation Shell (hidden when embedded in unified AdminOperationsHubPage) */}
      {!hideShellHeader ? (
        <div className="rounded-[6px] bg-[#120529]/90 border border-white/10 overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[4px] bg-cyan-400/12 border border-cyan-400/25 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-cyan-300" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white font-sans">
                  Trung Tâm 7 Nghiệp Vụ Khảo Thí &amp; Sức Khỏe Ngân Hàng
                </h2>
                <p className="text-xs text-[#B6A6D8]/80 font-sans">
                  Vòng đời đề thi, ma trận TT 02/2025, đo lường CTT, biến thể song sinh, niêm phong SHA-256 và Word Studio.
                </p>
              </div>
            </div>

            <div className="text-xs text-[#B6A6D8] font-sans shrink-0">
              Tổng quy mô ngân hàng:{' '}
              <strong className="text-white font-mono tabular-nums">{questions.length} câu hỏi</strong>
            </div>
          </div>

          {errorMsg && (
            <div className="px-4 py-2.5 bg-rose-950/55 border-b border-rose-500/40 text-rose-200 text-xs font-sans flex items-center justify-between gap-2 animate-fadeIn">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="truncate">{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="p-1 text-white/60 hover:text-white rounded-[4px] hover:bg-white/10 transition cursor-pointer shrink-0"
                aria-label="Đóng thông báo lỗi"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {successMsg && (
            <div className="px-4 py-2.5 bg-emerald-950/50 border-b border-emerald-500/40 text-emerald-200 text-xs font-sans flex items-center justify-between gap-2 animate-fadeIn">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">{successMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setSuccessMsg(null)}
                className="p-1 text-white/60 hover:text-white rounded-[4px] hover:bg-white/10 transition cursor-pointer shrink-0"
                aria-label="Đóng thông báo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 7 Functional Tabs Navigation */}
          <div className="flex overflow-x-auto gap-1 px-3 pt-1.5 bg-[#0D0420]/70 scrollbar-none">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    vibrateTap();
                    soundFx.playClick();
                    setErrorMsg(null);
                    const nextTab = tab.id as BankOperationsTabKey;
                    setActiveTab(nextTab);
                    onTabChange?.(nextTab);
                  }}
                  className={`px-3.5 py-2.5 text-xs font-sans font-semibold flex items-center gap-2 border-b-2 transition cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-[#F7CAC9] text-white bg-[#241148]/70 rounded-t-[4px]'
                      : 'border-transparent text-[#B6A6D8]/80 hover:text-white hover:bg-white/5 rounded-t-[4px]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#F7CAC9]' : 'text-[#B6A6D8]/70'}`} />
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      isActive ? 'text-[#F7CAC9]' : 'text-[#B6A6D8]/55'
                    }`}
                  >
                    · {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          {errorMsg && (
            <div className="px-4 py-2.5 rounded-[4px] bg-rose-950/55 border border-rose-500/40 text-rose-200 text-xs font-sans flex items-center justify-between gap-2 animate-fadeIn">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="truncate">{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="p-1 text-white/60 hover:text-white rounded-[4px] hover:bg-white/10 transition cursor-pointer shrink-0"
                aria-label="Đóng thông báo lỗi"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {successMsg && (
            <div className="px-4 py-2.5 rounded-[4px] bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 text-xs font-sans flex items-center justify-between gap-2 animate-fadeIn">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">{successMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setSuccessMsg(null)}
                className="p-1 text-white/60 hover:text-white rounded-[4px] hover:bg-white/10 transition cursor-pointer shrink-0"
                aria-label="Đóng thông báo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </>
      )}

      {/* TAB 1: LIFECYCLE & MATCH QUARANTINE */}
      {(activeTab === 'LIFECYCLE' || activeTab === 'LIFECYCLE_RESERVE') && (
        <div className="space-y-5 animate-fadeIn">
          {/* Vault Partition Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-sans">
            <div className="fluent-card p-4 rounded-[6px] bg-[#160A2A] border border-white/12 space-y-1">
              <span className="text-xs font-medium text-[#B6A6D8]">Kho Đề Thi Đấu</span>
              <div className="text-2xl font-black font-mono tabular-nums text-white">
                {vaultStats.vaultCounts.OFFICIAL} <span className="text-sm font-sans font-semibold">câu</span>
              </div>
              <p className="text-xs text-[#B6A6D8]/70">Sẵn sàng xuất trận đấu</p>
            </div>

            <div className="fluent-card p-4 rounded-[6px] bg-[#160A2A] border border-amber-500/30 space-y-1">
              <span className="text-xs font-medium text-amber-300">Kho Đề Dự Phòng</span>
              <div className="text-2xl font-black font-mono tabular-nums text-amber-300">
                {vaultStats.vaultCounts.RESERVE} <span className="text-sm font-sans font-semibold">câu</span>
              </div>
              <p className="text-xs text-[#B6A6D8]/70">Biến thể song sinh &amp; tie-break</p>
            </div>

            <div className="fluent-card p-4 rounded-[6px] bg-[#160A2A] border border-sky-500/30 space-y-1">
              <span className="text-xs font-medium text-sky-300">Kho Đề Luyện Tập</span>
              <div className="text-2xl font-black font-mono tabular-nums text-sky-300">
                {vaultStats.vaultCounts.PRACTICE} <span className="text-sm font-sans font-semibold">câu</span>
              </div>
              <p className="text-xs text-[#B6A6D8]/70">Mở công khai cho thí sinh ôn</p>
            </div>

            <div className="fluent-card p-4 rounded-[6px] bg-[#160A2A] border border-rose-500/30 space-y-1">
              <span className="text-xs font-medium text-rose-300">Cách Ly / Đã Thi</span>
              <div className="text-2xl font-black font-mono tabular-nums text-rose-300">
                {vaultStats.vaultCounts.ARCHIVED} <span className="text-sm font-sans font-semibold">câu</span>
              </div>
              <p className="text-xs text-[#B6A6D8]/70">Khóa để chống lặp đề</p>
            </div>
          </div>

          {/* Quarantine Action Panel */}
          <div className="fluent-card p-5 rounded-[6px] bg-[#120529]/90 border border-white/10 space-y-4 font-sans">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-300" />
                  <span>Cơ Chế Cách Ly Đề Thi Sau Trận Đấu (Anti-Leak Quarantine)</span>
                </h3>
                <p className="text-xs text-[#B6A6D8]/80 mt-0.5 leading-relaxed">
                  Sau khi một trận đấu diễn ra, toàn bộ câu hỏi của trận đó được đưa vào diện cách ly để các trận sau không bị bốc trùng đề.
                </p>
              </div>

              {quarantinedQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={handleReleaseAllQuarantine}
                  className="fluent-btn-secondary px-3.5 py-1.5 rounded-[4px] text-rose-200 border-rose-500/40 hover:bg-rose-500/15 text-xs font-semibold cursor-pointer transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Unlock className="w-3.5 h-3.5 text-rose-300" />
                  <span>Giải Phóng Toàn Bộ Cách Ly</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#E2DBEC]">Chọn giai đoạn đã thi</label>
                <select
                  value={quarantineStage}
                  onChange={(e) => setQuarantineStage(e.target.value as CompetitionStage)}
                  className="w-full bg-[#0D0420] border border-white/15 rounded-[4px] px-3 py-2 text-xs text-white focus:outline-none focus:border-theme-accent"
                >
                  <option value="BAN_KET_1">Bán Kết 1</option>
                  <option value="BAN_KET_2">Bán Kết 2</option>
                  <option value="BAN_KET_3">Bán Kết 3</option>
                  <option value="CHUNG_KET">Chung Kết</option>
                  <option value="VONG_LOAI">Vòng Loại</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#E2DBEC]">Tên trận đấu ghi nhận</label>
                <input
                  type="text"
                  value={quarantineMatchName}
                  onChange={(e) => setQuarantineMatchName(e.target.value)}
                  placeholder="Ví dụ: Trận Bán Kết 1..."
                  className="w-full bg-[#0D0420] border border-white/15 rounded-[4px] px-3 py-2 text-xs text-white focus:outline-none focus:border-theme-accent"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleQuarantineStage}
                  className="w-full py-2 px-4 rounded-[4px] fluent-btn-primary text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Cách Ly Câu Hỏi Trận Này</span>
                </button>
              </div>
            </div>

            {quarantinedQuestions.length > 0 && (
              <div className="space-y-2 pt-2">
                <span className="text-xs font-semibold text-[#B6A6D8]">
                  Danh sách <span className="font-mono tabular-nums text-white">{quarantinedQuestions.length}</span> câu hỏi đang cách ly:
                </span>
                <div className="max-h-64 overflow-y-auto space-y-1.5 p-2.5 bg-[#0D0420] border border-white/10 rounded-[6px] custom-scrollbar">
                  {quarantinedQuestions.map((q) => (
                    <div
                      key={q.id}
                      className="p-2.5 bg-[#160A2A] border border-white/8 rounded-[4px] text-xs flex items-center justify-between gap-2"
                    >
                      <div className="truncate max-w-2xl">
                        <strong className="text-rose-300 font-mono mr-2">[{q.id}]</strong>
                        <span className="text-[#E2DBEC]">{q.question_text}</span>
                      </div>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-[4px] bg-rose-950/60 text-rose-300 border border-rose-500/30 shrink-0">
                        {q.quarantine_info?.matchName || 'Đã cách ly'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: GAP ANALYSIS & AUTO-FILL */}
      {activeTab === 'GAP_ANALYSIS' && (
        <div className="space-y-5 animate-fadeIn font-sans">
          {/* Health Score Banner */}
          <div className="fluent-card p-5 rounded-[6px] bg-[#160A2A] border border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-theme-accent text-xs font-semibold">
                <Activity className="w-3.5 h-3.5" />
                <span>Chỉ Số Sức Khỏe Ngân Hàng Khảo Thí</span>
              </div>
              <h3 className="text-base font-bold text-white">
                Độ Sẵn Sàng Tổ Chức Mùa Giải BTI 2026
              </h3>
              <p className="text-xs text-[#B6A6D8]/85 leading-relaxed">
                Đánh giá độ phủ ma trận 6 Miền năng lực số (Thông tư 02/2025/TT-BGDĐT), 4 cấp độ tư duy và cơ cấu 5 vòng thi.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="px-4 py-2.5 rounded-[6px] bg-[#0D0420] border border-white/12 text-center">
                <span className="text-[11px] text-[#B6A6D8] block">Hệ Số An Toàn</span>
                <strong className="text-xl font-black font-mono tabular-nums text-sky-300">
                  {gapAnalysis.safetyRatio}x
                </strong>
                <span className="text-[11px] text-[#B6A6D8]/70 block font-mono">chuẩn 1:4</span>
              </div>
              <div className="px-4 py-2.5 rounded-[6px] bg-emerald-950/35 border border-emerald-500/35 text-center">
                <span className="text-[11px] text-emerald-300 block">Chỉ Số Sức Khỏe</span>
                <strong className="text-xl font-black font-mono tabular-nums text-emerald-300">
                  {gapAnalysis.healthScore}%
                </strong>
                <span className="text-[11px] text-emerald-300/75 block">Hoàn thiện</span>
              </div>
            </div>
          </div>

          {/* 6 Domains Coverage Grid */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-white">
              Độ Phủ 6 Miền Năng Lực Số (Thông tư 02/2025/TT-BGDĐT)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Object.entries(gapAnalysis.domainCoverage).map(([dKey, item]) => (
                <div key={dKey} className="fluent-card p-3.5 rounded-[6px] bg-[#160A2A] border border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <strong className="text-[#F7CAC9] font-mono">{dKey}</strong>
                    <span className="text-white font-bold font-mono tabular-nums">
                      {item.count} / {item.required} câu
                    </span>
                  </div>
                  <div className="w-full bg-white/10 h-1.5 rounded-[2px] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        item.healthPct >= 100 ? 'bg-emerald-400' : item.healthPct >= 60 ? 'bg-sky-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${item.healthPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs font-mono tabular-nums text-[#B6A6D8]/80">
                    <span>Đạt {item.healthPct}%</span>
                    <span className={item.gap > 0 ? 'text-amber-300 font-semibold font-sans' : 'text-emerald-300 font-semibold font-sans'}>
                      {item.gap > 0 ? `Thiếu ${item.gap} câu` : 'Đủ chỉ tiêu'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Critical Missing Gaps & AI Prompt Template */}
          <div className="fluent-card p-4 sm:p-5 rounded-[6px] bg-[#120529]/90 border border-white/10 space-y-3.5">
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <span className="text-sm font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-300" />
                <span>
                  Khoảng Trống Cần Ưu Tiên Bổ Sung (
                  <span className="font-mono tabular-nums">{gapAnalysis.criticalGaps.length}</span> vị trí)
                </span>
              </span>
              <span className="text-xs text-[#B6A6D8]/80">1-Click AI Auto-Fill</span>
            </div>

            <div className="space-y-2">
              {gapAnalysis.criticalGaps.slice(0, 5).map((gap, idx) => {
                const autoFillPrompt = bankGapAnalysisService.generateAutoFillPrompt(gap);
                return (
                  <div
                    key={idx}
                    className="p-3.5 bg-[#160A2A] border border-white/10 rounded-[6px] flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-[4px] text-[10.5px] font-mono font-bold ${
                            gap.priority === 'CRITICAL'
                              ? 'bg-rose-950 text-rose-300 border border-rose-500/40'
                              : 'bg-amber-950 text-amber-300 border border-amber-500/40'
                          }`}
                        >
                          {gap.priority}
                        </span>
                        <strong className="text-white font-mono">{gap.category}</strong>
                      </div>
                      <p className="text-[#E2DBEC] leading-relaxed">{gap.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          vibrateTap();
                          soundFx.playClick();
                          setSelectedGapPrompt(autoFillPrompt);
                        }}
                        className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-xs font-semibold cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>Xem Prompt AI</span>
                      </button>

                      {onNavigateToAutopilot && (
                        <button
                          type="button"
                          onClick={() => {
                            vibrateTap();
                            soundFx.playClick();
                            onNavigateToAutopilot(autoFillPrompt);
                          }}
                          className="fluent-btn-primary px-3 py-1.5 rounded-[4px] text-xs font-bold cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Mở AutoPilot Soạn Bù</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {selectedGapPrompt && (
              <div className="p-3.5 bg-[#0D0420] border border-theme-accent/35 rounded-[6px] space-y-2 text-xs">
                <div className="flex items-center justify-between text-[#F7CAC9] font-semibold">
                  <span>Prompt AI Tạo Câu Hỏi Bù Đắp Khoảng Trống</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(selectedGapPrompt);
                      soundFx.playCorrect();
                      vibrateSuccess();
                      setSuccessMsg('Đã sao chép prompt AI vào bộ nhớ tạm.');
                    }}
                    className="text-sky-300 hover:text-sky-200 underline cursor-pointer"
                  >
                    Sao chép Prompt
                  </button>
                </div>
                <pre className="text-[#E2DBEC] text-xs font-mono whitespace-pre-wrap bg-white/[0.04] p-3 rounded-[4px] border border-white/8">
                  {selectedGapPrompt}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PSYCHOMETRICS & KEY BALANCING */}
      {activeTab === 'PSYCHOMETRICS' && (
        <div className="space-y-5 animate-fadeIn font-sans">
          {/* Key Distribution Meter */}
          <div className="fluent-card p-5 rounded-[6px] bg-[#120529]/90 border border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-sky-300" />
                  <span>Phân Bổ Vị Trí Khóa Đáp Án (A, B, C, D Key Balance)</span>
                </h3>
                <p className="text-xs text-[#B6A6D8]/80 mt-0.5">
                  Kiểm tra sự cân bằng giữa các phương án đúng trắc nghiệm để tránh thí sinh bắt bài đoán mò.
                </p>
              </div>
              <span
                className={`text-xs px-2.5 py-1 rounded-[4px] font-semibold shrink-0 ${
                  keyDistribution.isBalanced
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35'
                    : 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                }`}
              >
                {keyDistribution.isBalanced ? 'Phân bổ chuẩn cân đối' : 'Có cảnh báo lệch khóa'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Object.entries(keyDistribution.distribution).map(([key, item]) => (
                <div
                  key={key}
                  className="p-3.5 bg-[#160A2A] border border-white/10 rounded-[6px] text-center space-y-1"
                >
                  <div className="text-xs font-semibold text-sky-300">Khóa {key}</div>
                  <div className="text-2xl font-black font-mono tabular-nums text-white">{item.percentage}%</div>
                  <div className="text-xs font-mono tabular-nums text-[#B6A6D8]/80">{item.count} câu</div>
                </div>
              ))}
            </div>

            {keyDistribution.warnings.length > 0 && (
              <div className="p-3 bg-amber-950/25 border border-amber-500/35 rounded-[4px] space-y-1 text-xs text-amber-200">
                {keyDistribution.warnings.map((w, idx) => (
                  <div key={idx}>• {w}</div>
                ))}
              </div>
            )}
          </div>

          {/* Item Flaws Review */}
          <div className="fluent-card p-5 rounded-[6px] bg-[#120529]/90 border border-white/10 space-y-3.5">
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
              <span className="text-sm font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-300" />
                <span>
                  Phát Hiện Lỗi Soạn Đề Khảo Thí (
                  <span className="font-mono tabular-nums">{itemFlaws.length}</span> phát hiện)
                </span>
              </span>
              <span className="text-xs font-mono text-[#B6A6D8]/75">Classical Test Theory (CTT)</span>
            </div>

            {itemFlaws.length === 0 ? (
              <div className="text-center py-8 text-emerald-300 text-xs">
                Hoàn hảo: Không phát hiện lỗi thiên vị độ dài hay phương án nhiễu chết nào trong ngân hàng.
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto space-y-2.5 custom-scrollbar">
                {itemFlaws.slice(0, 15).map((flaw, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-[#160A2A] border border-white/10 rounded-[6px] space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-amber-300 font-mono">
                        [{flaw.flawType}] Mã câu: {flaw.questionId}
                      </strong>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-[4px] bg-rose-950 text-rose-300 border border-rose-500/35">
                        {flaw.severity}
                      </span>
                    </div>
                    <p className="text-[#E2DBEC] leading-relaxed">{flaw.details}</p>
                    {flaw.suggestedFix && (
                      <div className="text-xs text-sky-300/90">
                        <strong>Khuyến nghị:</strong> {flaw.suggestedFix}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: ISOMORPHIC TWIN VARIANTS */}
      {(activeTab === 'VARIANTS' || activeTab === 'LIFECYCLE_RESERVE') && (
        <div className={`space-y-5 animate-fadeIn font-sans ${activeTab === 'LIFECYCLE_RESERVE' ? 'pt-2 border-t border-white/10' : ''}`}>
          <div className="fluent-card p-5 rounded-[6px] bg-[#120529]/90 border border-white/10 space-y-4">
            <div className="pb-3 border-b border-white/10">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-[#F7CAC9]" />
                <span>Tạo Biến Thể Song Sinh 1:1 Làm Câu Hỏi Dự Phòng Khẩn Cấp</span>
              </h3>
              <p className="text-xs text-[#B6A6D8]/80 mt-0.5 leading-relaxed">
                Câu hỏi song sinh giữ nguyên 100% chuẩn năng lực số và mức độ tư duy nhưng thay đổi thông số hoặc ngữ cảnh kỹ thuật.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Select Parent Question */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#E2DBEC]">Chọn câu hỏi gốc</label>
                  <select
                    value={selectedParentQId}
                    onChange={(e) => setSelectedParentQId(e.target.value)}
                    className="w-full bg-[#0D0420] border border-white/15 rounded-[4px] px-3 py-2 text-xs text-white focus:outline-none focus:border-theme-accent"
                  >
                    {questions.slice(0, 60).map((q) => (
                      <option key={q.id} value={q.id}>
                        [{q.id}] {q.question_text.substring(0, 55)}...
                      </option>
                    ))}
                  </select>
                </div>

                {parentQuestion && (
                  <div className="p-3.5 bg-[#160A2A] border border-white/10 rounded-[6px] space-y-2 text-xs">
                    <div className="text-[#F7CAC9] font-semibold">Nội dung câu gốc</div>
                    <p className="text-white leading-relaxed">{parentQuestion.question_text}</p>
                    <div className="text-emerald-300 font-mono font-bold">
                      Đáp án: {parentQuestion.correct_key}
                    </div>
                    <div className="text-[#B6A6D8]/75 text-[11px] font-mono tabular-nums">
                      Vòng: {parentQuestion.round_name} · {parentQuestion.points || 10}đ · {parentQuestion.time_limit}s
                    </div>
                  </div>
                )}
              </div>

              {/* Create New Twin Form */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#E2DBEC]">Nội dung biến thể song sinh 1:1</label>
                  <textarea
                    value={twinQuestionText}
                    onChange={(e) => setTwinQuestionText(e.target.value)}
                    rows={3}
                    placeholder="Nhập nội dung câu hỏi dự phòng tương đương..."
                    className="fluent-textarea w-full p-2.5 text-xs text-white resize-y"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-[#E2DBEC]">Đáp án chuẩn</label>
                    <input
                      type="text"
                      value={twinCorrectKey}
                      onChange={(e) => setTwinCorrectKey(e.target.value)}
                      placeholder="Ví dụ: B"
                      className="w-full bg-[#0D0420] border border-white/15 rounded-[4px] px-3 py-2 text-xs text-white focus:outline-none focus:border-theme-accent"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-[#E2DBEC]">Giải thích / Chú thích</label>
                    <input
                      type="text"
                      value={twinExplanation}
                      onChange={(e) => setTwinExplanation(e.target.value)}
                      placeholder="Lời giải..."
                      className="w-full bg-[#0D0420] border border-white/15 rounded-[4px] px-3 py-2 text-xs text-white focus:outline-none focus:border-theme-accent"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCreateTwin}
                  className="w-full py-2.5 px-4 rounded-[4px] fluent-btn-primary text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  <GitBranch className="w-4 h-4" />
                  <span>Lưu Biến Thể Vào Kho Dự Phòng</span>
                </button>
              </div>
            </div>

            {existingTwins.length > 1 && (
              <div className="pt-3 border-t border-white/10 space-y-2">
                <span className="text-xs text-[#F7CAC9] font-semibold">
                  Các biến thể liên kết cùng mã câu (
                  <span className="font-mono tabular-nums">{existingTwins.length}</span> câu)
                </span>
                <div className="space-y-1.5">
                  {existingTwins.map((twin) => (
                    <div
                      key={twin.id}
                      className="p-2.5 bg-[#160A2A] border border-white/8 rounded-[4px] text-xs flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-[#F7CAC9] font-bold mr-2">[{twin.id}]</span>
                        <span className="text-[#E2DBEC]">{twin.question_text}</span>
                      </div>
                      <span className="text-[11px] font-sans font-medium px-2 py-0.5 rounded-[4px] bg-[#241148] text-[#F7CAC9] border border-white/15 shrink-0">
                        {twin.id === selectedParentQId ? 'Câu gốc' : 'Song sinh 1:1'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: CRYPTOGRAPHIC EXAM SEAL VAULT */}
      {activeTab === 'SEAL_VAULT' && (
        <div className="space-y-5 animate-fadeIn font-sans">
          <div className="fluent-card p-5 rounded-[6px] bg-[#120529]/90 border border-white/10 space-y-4">
            <div className="pb-3 border-b border-white/10">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <span>Niêm Phong Mật Mã SHA-256 Chống Lộ / Sửa Đổi Đề Thi</span>
              </h3>
              <p className="text-xs text-[#B6A6D8]/80 mt-0.5 leading-relaxed">
                Đề thi được khóa đóng băng toàn vẹn (Tamper-proof Seal) kèm mã băm SHA-256 để đối soát trước giờ mở máy chủ trận đấu.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#E2DBEC]">Tên gói niêm phong</label>
                <input
                  type="text"
                  value={sealName}
                  onChange={(e) => setSealName(e.target.value)}
                  className="w-full bg-[#0D0420] border border-white/15 rounded-[4px] px-3 py-2 text-xs text-white focus:outline-none focus:border-theme-accent"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#E2DBEC]">Giai đoạn trận đấu</label>
                <select
                  value={sealStage}
                  onChange={(e) => setSealStage(e.target.value as CompetitionStage)}
                  className="w-full bg-[#0D0420] border border-white/15 rounded-[4px] px-3 py-2 text-xs text-white focus:outline-none focus:border-theme-accent"
                >
                  <option value="BAN_KET_1">Bán Kết 1</option>
                  <option value="BAN_KET_2">Bán Kết 2</option>
                  <option value="BAN_KET_3">Bán Kết 3</option>
                  <option value="CHUNG_KET">Chung Kết</option>
                  <option value="VONG_LOAI">Vòng Loại</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleCreateSeal}
                  className="w-full py-2 px-4 rounded-[4px] fluent-btn-primary text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Niêm Phong Gói Đề Ngay</span>
                </button>
              </div>
            </div>

            {/* Sealed packages list */}
            <div className="space-y-2.5 pt-3 border-t border-white/10">
              <span className="text-xs font-semibold text-[#E2DBEC]">Các gói đề thi đã niêm phong mật mã</span>
              {sealedPackages.length === 0 ? (
                <div className="p-6 bg-white/[0.02] border border-dashed border-white/15 rounded-[6px] text-center text-xs text-[#B6A6D8]/75">
                  Chưa có gói đề thi nào được niêm phong mật mã.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {sealedPackages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="p-4 bg-[#160A2A] border border-emerald-500/30 rounded-[6px] space-y-2.5 text-xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-[4px] text-[11px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            {pkg.stage}
                          </span>
                          <strong className="text-white text-sm">{pkg.name}</strong>
                          <span className="text-[#B6A6D8]/80 text-xs font-mono tabular-nums">
                            ({pkg.questionCount} câu hỏi)
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleVerifySeal(pkg.id)}
                          className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-xs font-semibold text-sky-200 border-sky-400/35 hover:border-sky-400/60 cursor-pointer transition whitespace-nowrap shrink-0"
                        >
                          Kiểm Tra Toàn Vẹn Mã Băm
                        </button>
                      </div>

                      <div className="p-2.5 bg-[#0D0420] rounded-[4px] border border-white/10 font-mono text-[11px] text-[#E2DBEC] space-y-1">
                        <div className="break-all">
                          <strong className="text-emerald-300">SHA-256 Checksum:</strong>{' '}
                          <code className="text-amber-300">{pkg.sha256Checksum}</code>
                        </div>
                        <div className="text-[11px] text-[#B6A6D8]/75 font-sans">
                          Niêm phong bởi: <strong className="text-white">{pkg.sealedBy}</strong> lúc{' '}
                          <span className="font-mono">{new Date(pkg.sealedAt).toLocaleString('vi-VN')}</span>
                        </div>
                      </div>

                      {verifyResult && verifyResult.id === pkg.id && (
                        <div
                          className={`p-2.5 rounded-[4px] text-xs border ${
                            verifyResult.isValid
                              ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/40'
                              : 'bg-rose-950/40 text-rose-300 border-rose-500/40'
                          }`}
                        >
                          {verifyResult.msg}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: WORD EXAM STUDIO (.docx) */}
      {activeTab === 'WORD_STUDIO' && (
        <div className="space-y-5 animate-fadeIn font-sans">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Left: Parse Word exam text */}
            <div className="fluent-card p-5 rounded-[6px] bg-[#120529]/90 border border-white/10 space-y-3.5">
              <div className="pb-2.5 border-b border-white/10">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#F7CAC9]" />
                  <span>Bóc Tách Đề Thi Soạn Bằng Word</span>
                </h3>
                <p className="text-xs text-[#B6A6D8]/80 mt-0.5">
                  Sao chép và dán đề thi từ file Microsoft Word (.docx) của giảng viên vào đây.
                </p>
              </div>

              <textarea
                value={wordInputText}
                onChange={(e) => setWordInputText(e.target.value)}
                rows={9}
                placeholder={`Ví dụ:\nCâu 1: Khung năng lực số cho người học ban hành kèm Thông tư 02/2025/TT-BGDĐT gồm bao nhiêu miền?\nA. 4 miền\nB. 5 miền\n*C. 6 miền\nD. 8 miền\nĐáp án: C\nLời giải: Theo Điều 1 Thông tư 02/2025/TT-BGDĐT...`}
                className="fluent-textarea w-full p-3 text-xs text-white font-mono resize-y"
              />

              <button
                type="button"
                onClick={handleParseWordText}
                disabled={!wordInputText.trim()}
                className="w-full py-2.5 px-4 rounded-[4px] fluent-btn-primary text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-50"
              >
                <Upload className="w-4 h-4" />
                <span>Bóc Tách &amp; Nạp Vào Ngân Hàng</span>
              </button>
            </div>

            {/* Right: Export Word Official Paper */}
            <div className="fluent-card p-5 rounded-[6px] bg-[#120529]/90 border border-white/10 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="pb-2.5 border-b border-white/10">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Download className="w-4 h-4 text-emerald-400" />
                    <span>Xuất Đề Thi Ra File Word (.doc) Chuẩn Bộ GD&amp;ĐT</span>
                  </h3>
                  <p className="text-xs text-[#B6A6D8]/80 mt-0.5 leading-relaxed">
                    Tệp Word xuất ra gồm Quốc hiệu, Bộ GD&amp;ĐT, bảng thông tin thí sinh, đề thi căn lề chuẩn và Phiếu Soi Đáp Án trên trang riêng.
                  </p>
                </div>

                <div className="pt-3 border-t border-white/10 text-xs text-[#E2DBEC] space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Định dạng tương thích Microsoft Word 100%</span>
                  </div>
                  <div className="text-[#B6A6D8]/90">• Bảng thông tin thí sinh &amp; khung số báo danh chuẩn</div>
                  <div className="text-[#B6A6D8]/90">• Tự động ngắt trang sang bảng đáp án cho giám khảo</div>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleExportWord()}
                  disabled={isExportingWord}
                  className="w-full py-2.5 px-4 rounded-[4px] fluent-btn-primary text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  <span>{isExportingWord ? 'Đang Xuất Word...' : 'Tải File Word (.doc) Toàn Ngân Hàng'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportWord('BAN_KET_1')}
                  className="w-full py-2 px-3 rounded-[4px] fluent-btn-secondary text-xs font-semibold cursor-pointer transition"
                >
                  Xuất File Word Riêng Trận Bán Kết 1
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: REGULATORY & TERMINOLOGY LINTER */}
      {activeTab === 'LINTER' && (
        <div className="space-y-5 animate-fadeIn font-sans">
          <div className="fluent-card p-5 rounded-[6px] bg-[#120529]/90 border border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-sky-300" />
                  <span>Thẩm Tra Thuật Ngữ CNTT &amp; Căn Cứ Pháp Lý Hết Hiệu Lực</span>
                </h3>
                <p className="text-xs text-[#B6A6D8]/80 mt-0.5 leading-relaxed">
                  Tự động quét phát hiện các câu hỏi trích dẫn văn bản cũ hoặc sai chuẩn thuật ngữ CNTT hiện hành.
                </p>
              </div>

              {linterIssues.length > 0 && (
                <button
                  type="button"
                  onClick={handleAutoFixAllTerminology}
                  className="fluent-btn-primary px-4 py-2 rounded-[4px] text-xs font-bold flex items-center gap-2 cursor-pointer transition whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>1-Click Chuẩn Hóa Toàn Bộ</span>
                </button>
              )}
            </div>

            {linterIssues.length === 0 ? (
              <div className="text-center py-8 text-emerald-300 text-xs space-y-2">
                <CheckCircle2 className="w-8 h-8 mx-auto" />
                <div>
                  Toàn bộ câu hỏi trong ngân hàng đều đã chuẩn hóa thuật ngữ và bám sát căn cứ pháp lý hiện hành.
                </div>
              </div>
            ) : (
              <div className="max-h-[460px] overflow-y-auto space-y-2.5 custom-scrollbar">
                {linterIssues.map((issue, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-[#160A2A] border border-white/10 rounded-[6px] space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-amber-300 font-mono">
                        Mã câu: {issue.questionId} —{' '}
                        <span className="font-sans">
                          {issue.flawType === 'DEPRECATED_LEGAL' ? 'Văn bản hết hiệu lực' : 'Thuật ngữ CNTT'}
                        </span>
                      </strong>
                      <span
                        className={`text-[11px] font-mono px-2 py-0.5 rounded-[4px] ${
                          issue.severity === 'CRITICAL'
                            ? 'bg-rose-950 text-rose-300 border border-rose-500/35'
                            : 'bg-sky-950 text-sky-300 border border-sky-500/35'
                        }`}
                      >
                        {issue.severity}
                      </span>
                    </div>
                    <p className="text-[#E2DBEC] leading-relaxed">{issue.details}</p>
                    {issue.suggestedFix && (
                      <div className="text-xs text-emerald-300/95 bg-emerald-950/25 p-2.5 rounded-[4px] border border-emerald-500/25">
                        <strong>Đề xuất cập nhật:</strong> {issue.suggestedFix}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
