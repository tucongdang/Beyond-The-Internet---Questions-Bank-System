import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  CheckCircle2,
  Trash2,
  GitMerge,
  Search,
  RefreshCw,
  Zap,
  Sliders,
  Sparkles,
  Download,
  Edit3,
  Lightbulb
} from 'lucide-react';
import { QuestionItem } from '../../../types';
import { questionBankManager } from '../../../services/questionBankManager';
import {
  scanForDuplicates,
  detectDuplicatesWithAI,
  mergeDuplicateQuestions,
  autoResolveExactDuplicates,
  DuplicatePair,
  DuplicateScanSummary,
} from '../../../services/duplicateDetectionService';
import { soundFx } from '../../../services/audioEffects';
import { vibrateTap, vibrateSuccess, vibrateWarning } from '../../../utils/hapticUtils';

interface DuplicateCheckerPanelProps {
  questions?: QuestionItem[];
  onEditQuestion?: (question: QuestionItem) => void;
  onUpdated?: () => void;
}

type PairFilterTab = 'ALL' | 'EXACT' | 'SEMANTIC' | 'DOMAIN' | 'REDUNDANT';

export const DuplicateCheckerPanel: React.FC<DuplicateCheckerPanelProps> = ({
  questions = [],
  onEditQuestion,
  onUpdated
}) => {
  const [threshold, setThreshold] = useState<number>(65);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanStatusMessage, setScanStatusMessage] = useState<string>('');
  const [scanProgressPercent, setScanProgressPercent] = useState<number>(0);
  const [scanMode, setScanMode] = useState<'AI' | 'FAST'>('AI');

  const [pairs, setPairs] = useState<DuplicatePair[]>([]);
  const [summary, setSummary] = useState<DuplicateScanSummary | null>(null);
  const [activeTab, setActiveTab] = useState<PairFilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [toastNotification, setToastNotification] = useState<{
    type: 'success' | 'info' | 'warning';
    title: string;
    message: string;
  } | null>(null);

  const allQuestions = questions.length > 0 ? questions : questionBankManager.getQuestions();

  useEffect(() => {
    handleRunFastScan(threshold);
  }, []);

  const handleRunAiScan = async (minThreshold: number = threshold) => {
    soundFx.playClick();
    vibrateTap();
    setIsScanning(true);
    setScanMode('AI');
    setScanProgressPercent(10);
    setScanStatusMessage('Đang chuẩn bị dữ liệu và quét ngữ nghĩa...');

    try {
      const result = await detectDuplicatesWithAI(
        allQuestions,
        minThreshold,
        (stepMsg, pct) => {
          setScanStatusMessage(stepMsg);
          setScanProgressPercent(pct);
        }
      );
      setSummary(result);
      setPairs(result.pairs);
      soundFx.playCorrect();
      vibrateSuccess();
    } catch (err: any) {
      console.error('Error during AI duplicate scan:', err);
      const fallbackResult = scanForDuplicates(allQuestions, minThreshold);
      setSummary(fallbackResult);
      setPairs(fallbackResult.pairs);
      soundFx.playWarning();
      vibrateWarning();
    } finally {
      setIsScanning(false);
    }
  };

  const handleRunFastScan = (minThreshold: number = threshold) => {
    setIsScanning(true);
    setScanMode('FAST');
    setScanProgressPercent(50);
    setScanStatusMessage('Đang quét nhanh từ khóa và cấu trúc văn bản...');

    setTimeout(() => {
      const result = scanForDuplicates(allQuestions, minThreshold);
      setSummary(result);
      setPairs(result.pairs);
      setIsScanning(false);
      setScanProgressPercent(100);
    }, 200);
  };

  const handleAutoDeleteExact = () => {
    soundFx.playClick();
    vibrateTap();

    const exactPairs = pairs.filter((p) => p.similarityScore === 100);
    if (exactPairs.length === 0) {
      setToastNotification({
        type: 'info',
        title: 'Không có câu trùng 100%',
        message: 'Không tìm thấy cặp câu trùng lặp tuyệt đối nào.'
      });
      setTimeout(() => setToastNotification(null), 3000);
      return;
    }

    const { deletedCount } = autoResolveExactDuplicates(pairs);
    onUpdated?.();
    handleRunAiScan(threshold);
    soundFx.playCorrect();
    vibrateSuccess();

    setToastNotification({
      type: 'success',
      title: 'Đã tự động xử lý trùng lặp!',
      message: `Đã dọn dẹp ${deletedCount} câu trùng 100% để giữ ngân hàng đề trong sạch.`
    });
    setTimeout(() => setToastNotification(null), 5000);
  };

  const handleDeleteQuestionB = (pairId: string, qB: QuestionItem) => {
    soundFx.playClick();
    vibrateTap();

    questionBankManager.deleteQuestion(qB.id);
    setPairs((prev) => prev.filter((p) => p.id !== pairId));
    onUpdated?.();
    soundFx.playCorrect();
    vibrateSuccess();

    setToastNotification({
      type: 'success',
      title: 'Đã xóa câu trùng lặp!',
      message: `Đã xóa câu "${(qB.question_text || '').slice(0, 45)}..."`
    });
    setTimeout(() => setToastNotification(null), 3000);
  };

  const handleMergeQuestions = (pairId: string, qA: QuestionItem, qB: QuestionItem) => {
    soundFx.playClick();
    vibrateTap();

    if (mergeDuplicateQuestions(qA, qB)) {
      setPairs((prev) => prev.filter((p) => p.id !== pairId));
      onUpdated?.();
      soundFx.playCorrect();
      vibrateSuccess();

      setToastNotification({
        type: 'success',
        title: 'Đã gộp câu thành công!',
        message: 'Đã tổng hợp thẻ tag, giải thích vào Câu A và xóa Câu B.'
      });
      setTimeout(() => setToastNotification(null), 3000);
    }
  };

  const handleIgnorePair = (pairId: string) => {
    soundFx.playClick();
    vibrateTap();
    setPairs((prev) => prev.filter((p) => p.id !== pairId));
    setToastNotification({
      type: 'info',
      title: 'Đã giữ cả 2 câu',
      message: 'Đã bỏ qua cặp này và giữ nguyên trong ngân hàng đề.'
    });
    setTimeout(() => setToastNotification(null), 2500);
  };

  const handleExportReport = () => {
    vibrateTap();
    soundFx.playClick();

    const reportData = {
      scanDate: new Date().toISOString(),
      totalScanned: allQuestions.length,
      thresholdPercent: threshold,
      summary,
      pairs: pairs.map((p) => ({
        similarityScore: p.similarityScore,
        domainOverlapScore: p.domainOverlapScore,
        duplicateType: p.duplicateType,
        isRedundant: p.isRedundant,
        matchReason: p.matchReason,
        overlappingConcepts: p.overlappingConcepts,
        analysis: p.analysis,
        recommendation: p.recommendation,
        differentiateSuggestion: p.differentiateSuggestion,
        questionA: {
          id: p.questionA.id,
          text: p.questionA.question_text,
          category: p.questionA.category,
          domain: p.questionA.digital_competency_domain || (p.questionA as any).domain,
          subCompetency: p.questionA.digital_sub_competency || (p.questionA as any).subCompetency
        },
        questionB: {
          id: p.questionB.id,
          text: p.questionB.question_text,
          category: p.questionB.category,
          domain: p.questionB.digital_competency_domain || (p.questionB as any).domain,
          subCompetency: p.questionB.digital_sub_competency || (p.questionB as any).subCompetency
        }
      }))
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BTI_2026_Duplicate_Audit_Report_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);

    soundFx.playSuccess();
    vibrateSuccess();
  };

  const filteredPairs = useMemo(() => {
    let list = pairs;

    if (activeTab === 'EXACT') {
      list = list.filter((p) => p.similarityScore === 100 || p.duplicateType === 'EXACT');
    } else if (activeTab === 'SEMANTIC') {
      list = list.filter((p) => p.duplicateType === 'SEMANTIC_PARAPHRASE' || (p.similarityScore >= 75 && p.similarityScore < 100));
    } else if (activeTab === 'DOMAIN') {
      list = list.filter((p) => p.duplicateType === 'DOMAIN_OVERLAP' || (p.domainOverlapScore && p.domainOverlapScore >= 70));
    } else if (activeTab === 'REDUNDANT') {
      list = list.filter((p) => p.isRedundant || p.similarityScore >= 80);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          (p.questionA.question_text || '').toLowerCase().includes(q) ||
          (p.questionB.question_text || '').toLowerCase().includes(q) ||
          (p.questionA.category || '').toLowerCase().includes(q) ||
          (p.matchReason || '').toLowerCase().includes(q)
      );
    }

    return list;
  }, [pairs, activeTab, searchQuery]);

  const getDuplicateTypeLabel = (type?: string) => {
    if (type === 'EXACT') return 'Trùng toàn văn';
    if (type === 'SEMANTIC_PARAPHRASE') return 'Diễn đạt tương đồng';
    if (type === 'DOMAIN_OVERLAP') return 'Trùng miền năng lực';
    return 'Tương đồng nhẹ';
  };

  return (
    <div className="space-y-5 font-sans">
      {toastNotification && (
        <div className="p-3.5 rounded-[4px] bg-emerald-950/90 border border-emerald-500/40 text-emerald-100 flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-emerald-300">{toastNotification.title}</h4>
              <p className="text-[11.5px] text-emerald-100/90">{toastNotification.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setToastNotification(null)}
            className="p-1 hover:bg-white/10 rounded-[4px] text-emerald-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Scanner Controls */}
      <div className="p-5 rounded-[6px] border border-white/12 bg-[#190839] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 flex-1 max-w-md">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#E5DBF7] font-semibold flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-theme-accent" />
                <span>Ngưỡng nhạy tương đồng</span>
              </span>
              <strong className="text-theme-accent font-mono tabular-nums text-sm">{threshold}%</strong>
            </div>
            <input
              type="range"
              min="40"
              max="100"
              step="5"
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-full h-1.5 bg-[#0D0420] rounded-[4px] appearance-none cursor-pointer accent-theme-accent"
            />
            <div className="flex justify-between text-[10.5px] text-[#B6A6D8] tabular-nums">
              <span>40% (Bao quát)</span>
              <span>65% (Khuyên dùng)</span>
              <span>100% (Tuyệt đối)</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleRunAiScan(threshold)}
              disabled={isScanning}
              className="fluent-btn-primary px-4 py-2 text-xs font-semibold flex items-center gap-2 rounded-[4px] cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {isScanning && scanMode === 'AI' ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Đang phân tích AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    Quét trùng lặp AI (<span className="font-mono tabular-nums">{threshold}%</span>)
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                vibrateTap();
                handleRunFastScan(threshold);
              }}
              disabled={isScanning}
              className="fluent-btn-secondary px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 rounded-[4px] cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Quét nhanh</span>
            </button>

            <button
              type="button"
              onClick={handleAutoDeleteExact}
              disabled={isScanning || !summary || summary.exactMatchesCount === 0}
              className="px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 rounded-[4px] cursor-pointer bg-amber-400/15 hover:bg-amber-400/25 text-amber-200 border border-amber-400/35 disabled:opacity-40 transition whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span>
                Xóa trùng 100% (<span className="font-mono tabular-nums">{summary?.exactMatchesCount || 0}</span>)
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportReport}
              className="fluent-btn-secondary px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 rounded-[4px] cursor-pointer whitespace-nowrap"
              title="Xuất báo cáo kiểm định trùng lặp JSON"
            >
              <Download className="w-3.5 h-3.5 text-emerald-300" />
              <span>Xuất JSON</span>
            </button>
          </div>
        </div>

        {isScanning && (
          <div className="space-y-1.5 pt-2.5 border-t border-white/10 animate-fadeIn">
            <div className="flex justify-between text-xs text-[#E5DBF7]">
              <span className="flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-theme-accent" />
                <span>{scanStatusMessage || 'Đang phân tích và so sánh từng câu hỏi...'}</span>
              </span>
              <span className="font-mono tabular-nums text-[#B6A6D8]">{allQuestions.length} câu</span>
            </div>
            <div className="w-full h-1.5 bg-[#0D0420] rounded-[2px] overflow-hidden border border-white/10">
              <div
                className="h-full bg-theme-accent transition-all duration-300"
                style={{ width: `${scanProgressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* KPI Metrics */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="p-3.5 rounded-[4px] bg-[#190839] border border-white/12 space-y-0.5">
            <span className="text-[11px] text-[#B6A6D8] block">Tổng câu đã quét</span>
            <strong className="text-xl font-bold font-mono tabular-nums text-white">{summary.totalScanned}</strong>
          </div>

          <div className="p-3.5 rounded-[4px] bg-[#190839] border border-rose-400/30 space-y-0.5">
            <span className="text-[11px] text-rose-200/80 block">Cặp nghi vấn trùng</span>
            <strong className="text-xl font-bold font-mono tabular-nums text-rose-300">{pairs.length}</strong>
          </div>

          <div className="p-3.5 rounded-[4px] bg-[#190839] border border-amber-400/30 space-y-0.5">
            <span className="text-[11px] text-amber-200/80 block">Trùng tuyệt đối 100%</span>
            <strong className="text-xl font-bold font-mono tabular-nums text-amber-300">{summary.exactMatchesCount}</strong>
          </div>

          <div className="p-3.5 rounded-[4px] bg-[#190839] border border-theme-accent/30 space-y-0.5">
            <span className="text-[11px] text-[#B6A6D8] block">Trùng ngữ nghĩa AI</span>
            <strong className="text-xl font-bold font-mono tabular-nums text-theme-accent">{summary.semanticMatchesCount}</strong>
          </div>

          <div className="p-3.5 rounded-[4px] bg-[#190839] border border-sky-400/30 space-y-0.5 col-span-2 sm:col-span-1">
            <span className="text-[11px] text-sky-200/80 block">Trùng miền tri thức</span>
            <strong className="text-xl font-bold font-mono tabular-nums text-sky-300">{summary.domainOverlapCount}</strong>
          </div>
        </div>
      )}

      {/* Filter Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-1.5 flex-wrap text-xs">
          {[
            { id: 'ALL' as PairFilterTab, label: 'Tất cả', count: pairs.length },
            {
              id: 'REDUNDANT' as PairFilterTab,
              label: 'Cần dọn dẹp',
              count: pairs.filter((p) => p.isRedundant || p.similarityScore >= 80).length,
            },
            {
              id: 'SEMANTIC' as PairFilterTab,
              label: 'Ngữ nghĩa AI',
              count: pairs.filter((p) => p.duplicateType === 'SEMANTIC_PARAPHRASE' || (p.similarityScore >= 75 && p.similarityScore < 100)).length,
            },
            {
              id: 'DOMAIN' as PairFilterTab,
              label: 'Miền tri thức',
              count: pairs.filter((p) => p.duplicateType === 'DOMAIN_OVERLAP' || (p.domainOverlapScore && p.domainOverlapScore >= 70)).length,
            },
            {
              id: 'EXACT' as PairFilterTab,
              label: 'Trùng 100%',
              count: pairs.filter((p) => p.similarityScore === 100).length,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-[4px] font-semibold transition cursor-pointer border whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-theme-accent text-[#190839] border-theme-accent'
                  : 'bg-[#190839] text-[#B6A6D8] border-white/12 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              {tab.label} (<span className="font-mono tabular-nums">{tab.count}</span>)
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#B6A6D8]" />
          <input
            type="text"
            placeholder="Tìm nội dung, từ khóa..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full fluent-input pl-9 pr-3 py-1.5 text-xs placeholder-white/30"
          />
        </div>
      </div>

      {/* Pairs List */}
      <div className="space-y-4">
        {filteredPairs.length === 0 ? (
          <div className="p-10 text-center bg-[#190839]/70 border border-dashed border-white/15 rounded-[6px] space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-400/80 mx-auto" />
            <h3 className="text-sm font-bold text-white">Không phát hiện câu trùng lặp!</h3>
            <p className="text-xs text-[#B6A6D8] max-w-md mx-auto">
              {pairs.length === 0
                ? `Toàn bộ ngân hàng câu hỏi đạt chuẩn phân biệt và đa dạng hóa tốt ở ngưỡng ${threshold}%.`
                : 'Không tìm thấy cặp câu trùng phù hợp với bộ lọc hiện tại.'}
            </p>
          </div>
        ) : (
          filteredPairs.map((pair) => (
            <div
              key={pair.id}
              className={`p-4 rounded-[6px] bg-[#190839] border transition space-y-3 ${
                pair.isRedundant || pair.similarityScore >= 85
                  ? 'border-rose-400/45'
                  : 'border-white/12 hover:border-white/25'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-[4px] border flex items-center gap-1 font-mono tabular-nums ${
                      pair.similarityScore === 100
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                        : pair.similarityScore >= 80
                          ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                          : 'bg-theme-accent/15 text-theme-accent border-theme-accent/35'
                    }`}
                  >
                    <Zap className="w-3 h-3" />
                    <span>{pair.similarityScore}%</span>
                  </span>

                  <span className="text-xs text-[#E5DBF7] font-medium">
                    {getDuplicateTypeLabel(pair.duplicateType)}
                    {pair.domainOverlapScore !== undefined && pair.domainOverlapScore > 50 && (
                      <>
                        {' · '}
                        <span className="text-sky-300 font-mono tabular-nums">{pair.domainOverlapScore}%</span> trùng miền
                      </>
                    )}
                    {pair.isAiAnalyzed && (
                      <>
                        {' · '}
                        <span className="text-amber-300">AI Verified</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleMergeQuestions(pair.id, pair.questionA, pair.questionB)}
                    className="px-2.5 py-1.5 bg-white/[0.06] hover:bg-white/[0.12] text-[#F5EFF9] border border-white/15 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                  >
                    <GitMerge className="w-3.5 h-3.5 text-theme-accent" />
                    <span>Gộp 2 câu</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteQuestionB(pair.id, pair.questionB)}
                    className="px-2.5 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/35 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa câu B</span>
                  </button>

                  {onEditQuestion && (
                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        soundFx.playClick();
                        onEditQuestion(pair.questionB);
                      }}
                      className="px-2.5 py-1.5 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-400/35 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Sửa câu B</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleIgnorePair(pair.id)}
                    className="px-2.5 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] text-[#B6A6D8] hover:text-white border border-white/10 rounded-[4px] text-xs transition cursor-pointer whitespace-nowrap"
                  >
                    Giữ cả hai
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-[4px] bg-[#0D0420]/80 border border-white/10 text-xs space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-theme-accent font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Nhận định &amp; Khuyến nghị của AI</span>
                  {pair.recommendation && (
                    <span className="px-1.5 py-0.5 rounded-[3px] text-[10px] font-bold bg-rose-500/20 text-rose-200 border border-rose-400/30">
                      {pair.recommendation === 'DELETE_B'
                        ? 'NÊN XÓA CÂU B'
                        : pair.recommendation === 'MERGE'
                          ? 'NÊN GỘP CÂU'
                          : pair.recommendation === 'DIFFERENTIATE'
                            ? 'NÊN CHỈNH SỬA PHÂN HÓA'
                            : 'HỢP LỆ'}
                    </span>
                  )}
                </div>
                <p className="text-[#E5DBF7] leading-relaxed text-xs">
                  {pair.analysis || pair.matchReason}
                </p>

                {pair.overlappingConcepts && pair.overlappingConcepts.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                    <span className="text-[#B6A6D8]">Khái niệm trùng:</span>
                    {pair.overlappingConcepts.map((kw, i) => (
                      <span key={i} className="px-2 py-0.5 bg-rose-500/15 text-rose-200 border border-rose-400/25 rounded-[3px]">
                        {kw}
                      </span>
                    ))}
                  </div>
                )}

                {pair.differentiateSuggestion && (
                  <div className="mt-2 text-xs text-amber-200 flex items-start gap-2 bg-amber-500/10 p-2.5 rounded-[4px] border border-amber-400/25">
                    <Lightbulb className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-amber-300 block text-[11px]">Gợi ý phân hóa nếu muốn giữ cả 2 câu:</strong>
                      <span>{pair.differentiateSuggestion}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-[6px] bg-[#110424] border border-emerald-400/35 space-y-2">
                  <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-[3px] bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                      CÂU A (CÂU GỐC / GIỮ LẠI)
                    </span>
                    <span className="text-[10.5px] font-mono tabular-nums text-[#B6A6D8]">ID: {pair.questionA.id}</span>
                  </div>
                  <p className="text-xs font-semibold text-white leading-relaxed">
                    {pair.questionA.question_text || 'Không có nội dung câu hỏi'}
                  </p>
                  {pair.questionA.options && (
                    <div className="p-2 rounded-[4px] bg-black/25 border border-white/8 space-y-1 text-[11px]">
                      {Object.entries(pair.questionA.options).map(([k, v]) => (
                        <div key={k} className="text-[#E5DBF7]">
                          <strong className="text-theme-accent font-mono mr-1">{k}:</strong> {v}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="text-[11px] text-[#B6A6D8] space-y-0.5 pt-1 border-t border-white/8">
                    <span className="block">
                      Miền: {pair.questionA.digital_competency_domain || 'Chưa gán'} · Thành phần:{' '}
                      {pair.questionA.digital_sub_competency || 'N/A'}
                    </span>
                    {pair.questionA.legal_reference && (
                      <span className="text-emerald-300 block text-[10.5px]">Căn cứ: {pair.questionA.legal_reference}</span>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-[6px] bg-[#1F0727] border border-rose-400/35 space-y-2">
                  <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                    <span className="px-2 py-0.5 text-[10px] font-bold rounded-[3px] bg-rose-500/15 text-rose-300 border border-rose-400/30">
                      CÂU B (NGHI VẤN TRÙNG LẶP)
                    </span>
                    <span className="text-[10.5px] font-mono tabular-nums text-[#B6A6D8]">ID: {pair.questionB.id}</span>
                  </div>
                  <p className="text-xs font-semibold text-rose-100 leading-relaxed">
                    {pair.questionB.question_text || 'Không có nội dung câu hỏi'}
                  </p>
                  {pair.questionB.options && (
                    <div className="p-2 rounded-[4px] bg-black/25 border border-white/8 space-y-1 text-[11px]">
                      {Object.entries(pair.questionB.options).map(([k, v]) => (
                        <div key={k} className="text-rose-100/90">
                          <strong className="text-rose-300 font-mono mr-1">{k}:</strong> {v}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="text-[11px] text-[#B6A6D8] space-y-0.5 pt-1 border-t border-white/8">
                    <span className="block">
                      Miền: {pair.questionB.digital_competency_domain || 'Chưa gán'} · Thành phần:{' '}
                      {pair.questionB.digital_sub_competency || 'N/A'}
                    </span>
                    {pair.questionB.legal_reference && (
                      <span className="text-rose-300 block text-[10.5px]">Căn cứ: {pair.questionB.legal_reference}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
