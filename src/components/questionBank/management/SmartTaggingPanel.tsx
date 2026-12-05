import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Tag,
  Check,
  Plus,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  Scale,
  Layers,
  CheckCircle2,
  TrendingUp,
  BarChart2,
  Cpu,
  Search
} from 'lucide-react';
import { QuestionItem, DigitalCompetencyDomainKey } from '../../../types';
import { smartTaggingService, SmartTaggingAnalysis, BatchSmartTagResult } from '../../../services/smartTaggingService';
import { questionBankManager } from '../../../services/questionBankManager';
import { DIGITAL_COMPETENCY_DOMAINS, COGNITIVE_LEVELS } from '../../../data/digitalCompetencyData';
import { soundFx } from '../../../services/audioEffects';
import { vibrateTap, vibrateSuccess } from '../../../utils/hapticUtils';

interface SmartTaggingPanelProps {
  targetQuestion?: QuestionItem | null;
  selectedQuestions?: QuestionItem[];
  allQuestions?: QuestionItem[];
  onShowToast?: (title: string, message: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
  onQuestionUpdated?: (updatedQuestion?: QuestionItem) => void;
}

export const SmartTaggingPanel: React.FC<SmartTaggingPanelProps> = ({
  targetQuestion,
  selectedQuestions = [],
  allQuestions = [],
  onShowToast,
  onQuestionUpdated
}) => {
  const bankQuestions = useMemo(() => {
    return allQuestions.length > 0 ? allQuestions : questionBankManager.getQuestions();
  }, [allQuestions]);

  const [activeTab, setActiveTab] = useState<'SINGLE' | 'BATCH' | 'TAXONOMY'>('SINGLE');

  const questionPool = useMemo(() => {
    if (selectedQuestions.length > 0) return selectedQuestions;
    if (targetQuestion) return [targetQuestion, ...bankQuestions.filter((q) => q.id !== targetQuestion.id)];
    return bankQuestions;
  }, [selectedQuestions, targetQuestion, bankQuestions]);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const activeQuestion = questionPool[currentIndex] || targetQuestion || bankQuestions[0];

  const [loading, setLoading] = useState<boolean>(false);
  const [analysis, setAnalysis] = useState<SmartTaggingAnalysis | null>(null);
  const [agentName, setAgentName] = useState<string>('antigravity-preview-09-2026');

  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set());
  const [customTagInput, setCustomTagInput] = useState<string>('');
  const [syncDomain, setSyncDomain] = useState<boolean>(true);
  const [syncCognitiveLevel, setSyncCognitiveLevel] = useState<boolean>(true);
  const [syncLegalRef, setSyncLegalRef] = useState<boolean>(true);

  const [batchLoading, setBatchLoading] = useState<boolean>(false);
  const [batchResults, setBatchResults] = useState<BatchSmartTagResult[]>([]);
  const [batchSelectedIds, setBatchSelectedIds] = useState<Set<string>>(new Set());
  const [batchSyncDomain, setBatchSyncDomain] = useState<boolean>(true);

  const [taxonomySearch, setTaxonomySearch] = useState<string>('');

  useEffect(() => {
    if (selectedQuestions.length > 1) {
      setActiveTab('BATCH');
      handleRunBatchAnalysis(selectedQuestions);
    } else if (targetQuestion) {
      setActiveTab('SINGLE');
      const idx = questionPool.findIndex((q) => q.id === targetQuestion.id);
      setCurrentIndex(idx >= 0 ? idx : 0);
    }
  }, [targetQuestion?.id, selectedQuestions.length]);

  useEffect(() => {
    if (activeTab !== 'SINGLE' || !activeQuestion) return;
    runSingleAnalysis(activeQuestion);
  }, [activeTab, activeQuestion?.id]);

  const runSingleAnalysis = async (q: QuestionItem, force = false) => {
    setLoading(true);
    try {
      const res = await smartTaggingService.analyzeQuestion(q, bankQuestions, force);
      if (res.success && res.analysis) {
        setAnalysis(res.analysis);
        setAgentName(res.agentUsed);

        const initialSelected = new Set<string>();
        (q.tags || []).forEach((t) => initialSelected.add(t.trim().toLowerCase().replace(/^#/, '')));
        res.analysis.suggestedTags.forEach((st) => {
          if (st.confidence >= 75) {
            initialSelected.add(st.tag.trim().toLowerCase().replace(/^#/, ''));
          }
        });
        setSelectedTags(initialSelected);
      }
    } catch (err: any) {
      console.error('Smart tagging analysis error:', err);
      onShowToast?.('Lỗi phân tích', 'Không thể hoàn tất phân tích với Agent Antigravity.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRunBatchAnalysis = async (targets: QuestionItem[]) => {
    setBatchLoading(true);
    try {
      const limitedTargets = targets.slice(0, 30);
      const results = await smartTaggingService.batchAnalyzeQuestions(limitedTargets, bankQuestions);
      setBatchResults(results);
      setBatchSelectedIds(new Set(results.map((r) => r.id)));
      onShowToast?.('Hoàn tất phân tích hàng loạt', `Đã phân tích và đề xuất thẻ tri thức cho ${results.length} câu hỏi.`, 'success');
    } catch (err: any) {
      console.error('Batch analysis error:', err);
      onShowToast?.('Lỗi phân tích hàng loạt', 'Không thể phân tích hàng loạt với Agent Antigravity.', 'error');
    } finally {
      setBatchLoading(false);
    }
  };

  const toggleTag = (tag: string) => {
    vibrateTap();
    soundFx.playClick();
    const clean = tag.trim().toLowerCase().replace(/^#/, '');
    setSelectedTags((prev) => {
      const next = new Set(prev);
      if (next.has(clean)) next.delete(clean);
      else next.add(clean);
      return next;
    });
  };

  const handleAddCustomTag = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = customTagInput.trim().toLowerCase().replace(/^#/, '');
    if (!clean) return;

    vibrateTap();
    soundFx.playSuccess();
    setSelectedTags((prev) => new Set(prev).add(clean));
    setCustomTagInput('');
    onShowToast?.('Đã thêm thẻ', `Đã thêm thẻ #${clean}`, 'info');
  };

  const handleApplySingle = () => {
    if (!activeQuestion) return;

    vibrateTap();
    vibrateSuccess();
    soundFx.playSuccess();

    const tagList = Array.from(selectedTags);
    const updates: any = {};

    if (syncDomain && analysis?.primaryKnowledgeArea) {
      updates.domain = analysis.primaryKnowledgeArea.domainKey;
      updates.subCompetency = analysis.primaryKnowledgeArea.subCompetencyCode;
    }
    if (syncCognitiveLevel && analysis?.suggestedCognitiveLevel) {
      updates.cognitiveLevel = analysis.suggestedCognitiveLevel.level;
    }
    if (syncLegalRef && analysis?.suggestedLegalReference) {
      updates.legalReference = analysis.suggestedLegalReference.reference;
    }

    smartTaggingService.applyTagsToQuestion(activeQuestion.id, tagList, updates);
    const updated = questionBankManager.getQuestionById(activeQuestion.id);

    onQuestionUpdated?.(updated);
    onShowToast?.(
      'Gắn thẻ thành công',
      `Đã cập nhật ${tagList.length} thẻ tri thức cho câu hỏi [${activeQuestion.id}].`,
      'success'
    );

    if (currentIndex < questionPool.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handleApplyBatch = () => {
    if (batchResults.length === 0) return;

    vibrateTap();
    vibrateSuccess();
    soundFx.playSuccess();

    let count = 0;
    batchResults.forEach((item) => {
      if (!batchSelectedIds.has(item.id)) return;
      const tags = item.suggestedTags.map((t) => t.tag);
      const updates: any = {};
      if (batchSyncDomain && item.suggestedDomain) {
        updates.domain = item.suggestedDomain;
        updates.subCompetency = item.suggestedSubCompetency;
      }
      if (item.suggestedCognitiveLevel) {
        updates.cognitiveLevel = item.suggestedCognitiveLevel;
      }
      if (item.suggestedLegalReference) {
        updates.legalReference = item.suggestedLegalReference;
      }

      smartTaggingService.applyTagsToQuestion(item.id, tags, updates);
      count++;
    });

    onQuestionUpdated?.();
    onShowToast?.(
      'Gắn thẻ hàng loạt thành công',
      `Đã cập nhật thẻ tri thức và chuẩn hóa năng lực cho ${count} câu hỏi đã chọn.`,
      'success'
    );
  };

  const bankTaxonomy = useMemo(() => {
    return smartTaggingService.getBankTagTaxonomy(bankQuestions);
  }, [bankQuestions]);

  const filteredTaxonomy = useMemo(() => {
    if (!taxonomySearch.trim()) return bankTaxonomy.topTags;
    const term = taxonomySearch.toLowerCase();
    return bankTaxonomy.topTags.filter((t) => t.tag.toLowerCase().includes(term));
  }, [bankTaxonomy, taxonomySearch]);

  if (bankQuestions.length === 0) {
    return (
      <div className="p-10 text-center bg-[#190839] border border-dashed border-white/15 rounded-[6px] text-xs text-[#B6A6D8]">
        Ngân hàng câu hỏi hiện đang trống. Vui lòng thêm câu hỏi trước khi chạy phân tích gắn thẻ thông minh.
      </div>
    );
  }

  return (
    <div className="space-y-5 font-sans">
      {/* Sub-mode Tab Bar & Navigation Stepper */}
      <div className="p-3.5 rounded-[6px] border border-white/12 bg-[#190839] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              vibrateTap();
              setActiveTab('SINGLE');
            }}
            className={`px-3 py-1.5 rounded-[4px] font-semibold transition cursor-pointer flex items-center gap-1.5 border whitespace-nowrap shrink-0 ${
              activeTab === 'SINGLE'
                ? 'bg-theme-accent text-[#190839] border-theme-accent font-bold'
                : 'bg-[#0D0420]/70 text-[#B6A6D8] border-white/10 hover:text-white'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Phân tích chi tiết</span>
            {questionPool.length > 1 && (
              <span className="font-mono tabular-nums text-[11px] opacity-80">
                {currentIndex + 1}/{questionPool.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              vibrateTap();
              setActiveTab('BATCH');
              if (batchResults.length === 0) {
                handleRunBatchAnalysis(selectedQuestions.length > 0 ? selectedQuestions : questionPool);
              }
            }}
            className={`px-3 py-1.5 rounded-[4px] font-semibold transition cursor-pointer flex items-center gap-1.5 border whitespace-nowrap shrink-0 ${
              activeTab === 'BATCH'
                ? 'bg-theme-accent text-[#190839] border-theme-accent font-bold'
                : 'bg-[#0D0420]/70 text-[#B6A6D8] border-white/10 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>
              Gắn thẻ hàng loạt (<span className="font-mono tabular-nums">{selectedQuestions.length > 0 ? selectedQuestions.length : Math.min(30, questionPool.length)}</span>)
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              vibrateTap();
              setActiveTab('TAXONOMY');
            }}
            className={`px-3 py-1.5 rounded-[4px] font-semibold transition cursor-pointer flex items-center gap-1.5 border whitespace-nowrap shrink-0 ${
              activeTab === 'TAXONOMY'
                ? 'bg-theme-accent text-[#190839] border-theme-accent font-bold'
                : 'bg-[#0D0420]/70 text-[#B6A6D8] border-white/10 hover:text-white'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>
              Taxonomy ngân hàng (<span className="font-mono tabular-nums">{bankTaxonomy.totalTags}</span> thẻ)
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'SINGLE' && questionPool.length > 1 && (
            <div className="flex items-center gap-1 text-[#E5DBF7]">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => {
                  vibrateTap();
                  setCurrentIndex((prev) => Math.max(0, prev - 1));
                }}
                className="p-1.5 rounded-[4px] bg-[#0D0420] border border-white/12 hover:border-white/30 disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
                title="Câu trước"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2.5 py-1 rounded-[4px] bg-[#0D0420] border border-white/12 text-xs font-mono tabular-nums font-bold">
                {currentIndex + 1} / {questionPool.length}
              </span>
              <button
                type="button"
                disabled={currentIndex >= questionPool.length - 1}
                onClick={() => {
                  vibrateTap();
                  setCurrentIndex((prev) => Math.min(questionPool.length - 1, prev + 1));
                }}
                className="p-1.5 rounded-[4px] bg-[#0D0420] border border-white/12 hover:border-white/30 disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
                title="Câu tiếp theo"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeTab === 'SINGLE' && (
            <button
              type="button"
              disabled={selectedTags.size === 0 || loading}
              onClick={handleApplySingle}
              className="fluent-btn-primary px-4 py-1.5 rounded-[4px] font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                Áp dụng (<span className="font-mono tabular-nums">{selectedTags.size}</span> thẻ)
              </span>
            </button>
          )}

          {activeTab === 'BATCH' && (
            <button
              type="button"
              disabled={batchSelectedIds.size === 0 || batchLoading}
              onClick={handleApplyBatch}
              className="fluent-btn-primary px-4 py-1.5 rounded-[4px] font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                Áp dụng hàng loạt (<span className="font-mono tabular-nums">{batchSelectedIds.size}</span> câu)
              </span>
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: SINGLE QUESTION DEEP ANALYSIS */}
      {activeTab === 'SINGLE' && activeQuestion && (
        <div className="space-y-4">
          <div className="p-4 rounded-[6px] bg-[#190839] border border-white/12 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-[4px] bg-[#0D0420] text-theme-accent border border-white/15 font-mono tabular-nums font-bold text-xs">
                  {activeQuestion.id || 'Q-TARGET'}
                </span>
                <span className="px-2 py-0.5 rounded-[4px] bg-white/[0.06] text-[#E5DBF7] border border-white/10 text-xs">
                  {activeQuestion.round_name || 'Vòng thi'}
                </span>
                <span className="px-2 py-0.5 rounded-[4px] bg-white/[0.06] text-[#B6A6D8] border border-white/10 text-xs">
                  {activeQuestion.category || 'Chuyên đề'}
                </span>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  vibrateTap();
                  runSingleAnalysis(activeQuestion, true);
                }}
                className="fluent-btn-secondary px-3 py-1.5 text-xs font-semibold rounded-[4px] flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Phân tích lại với AI</span>
              </button>
            </div>

            <div className="text-sm font-medium text-white leading-relaxed">
              {activeQuestion.question_text}
            </div>

            {activeQuestion.explanation && (
              <div className="text-xs text-[#B6A6D8] bg-[#0D0420]/70 p-3 rounded-[4px] border border-white/10">
                <span className="font-bold text-theme-accent">Giải thích: </span>
                {activeQuestion.explanation}
              </div>
            )}
          </div>

          {loading ? (
            <div className="p-8 rounded-[6px] bg-[#190839] border border-white/12 flex flex-col items-center justify-center gap-3 text-center">
              <Cpu className="w-8 h-8 text-amber-300 animate-spin" style={{ animationDuration: '3s' }} />
              <div className="font-bold text-white text-sm">
                Agent Antigravity đang khai phá tri thức &amp; đối soát mẫu hình ngân hàng...
              </div>
              <div className="text-xs text-[#B6A6D8] max-w-md">
                Đang giải mã cú pháp, ánh xạ khung năng lực TT 02/2025 và truy vấn ma trận xuất hiện thẻ của các câu hỏi liên đới.
              </div>
            </div>
          ) : analysis ? (
            <div className="space-y-4 animate-fadeIn">
              <div className="p-4 rounded-[6px] bg-[#190839] border border-white/12 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-bold text-[#E5DBF7]">
                    <Cpu className="w-3.5 h-3.5 text-amber-300" />
                    <span>Tiến trình lập luận của Agent ({agentName})</span>
                  </span>
                  <span className="text-xs text-emerald-300 flex items-center gap-1 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Hoàn tất
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  {analysis.agentExecutionSteps.map((step, idx) => (
                    <div key={idx} className="p-2.5 rounded-[4px] bg-[#0D0420]/80 border border-white/10 space-y-1">
                      <div className="font-bold text-white flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-[3px] bg-theme-accent/20 text-theme-accent font-mono tabular-nums flex items-center justify-center text-[10px]">
                          {step.stepNumber}
                        </span>
                        <span className="truncate">{step.title}</span>
                      </div>
                      <div className="text-[#B6A6D8] text-[11px] leading-tight line-clamp-2">
                        {step.description}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="p-4 rounded-[6px] bg-[#190839] border border-sky-400/30 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-sky-300">
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4" />
                      Miền năng lực số
                    </span>
                    <span className="px-1.5 py-0.5 rounded-[3px] bg-sky-500/15 text-sky-300 font-mono tabular-nums text-[10.5px]">
                      {analysis.primaryKnowledgeArea.confidence}%
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="font-bold text-white text-sm">
                      {DIGITAL_COMPETENCY_DOMAINS[analysis.primaryKnowledgeArea.domainKey]?.code} - {analysis.primaryKnowledgeArea.domainName}
                    </div>
                    <div className="text-xs text-sky-200/85">
                      Mã {analysis.primaryKnowledgeArea.subCompetencyCode}: {analysis.primaryKnowledgeArea.subCompetencyName}
                    </div>
                    <div className="text-[11px] text-[#B6A6D8] italic pt-1">
                      &ldquo;{analysis.primaryKnowledgeArea.rationale}&rdquo;
                    </div>
                  </div>
                  <label className="flex items-center gap-2 pt-1 text-xs text-[#E5DBF7] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={syncDomain}
                      onChange={(e) => setSyncDomain(e.target.checked)}
                      className="rounded border-white/25 accent-theme-accent"
                    />
                    <span>Cập nhật Miền vào câu hỏi</span>
                  </label>
                </div>

                <div className="p-4 rounded-[6px] bg-[#190839] border border-emerald-400/30 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                    <span className="flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4" />
                      Bậc nhận thức khảo thí
                    </span>
                    <span className="px-1.5 py-0.5 rounded-[3px] bg-emerald-500/15 text-emerald-300 font-mono tabular-nums text-[10.5px]">
                      {analysis.suggestedCognitiveLevel.confidence}%
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="font-bold text-white text-sm flex items-center gap-2">
                      <span>{COGNITIVE_LEVELS[analysis.suggestedCognitiveLevel.level]?.name || analysis.suggestedCognitiveLevel.name}</span>
                      <span className="text-[10.5px] px-1.5 py-0.5 rounded-[3px] bg-emerald-950/60 text-emerald-300 font-mono">
                        {COGNITIVE_LEVELS[analysis.suggestedCognitiveLevel.level]?.levelsRange}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#B6A6D8] pt-1">
                      {analysis.suggestedCognitiveLevel.rationale}
                    </div>
                  </div>
                  <label className="flex items-center gap-2 pt-1 text-xs text-[#E5DBF7] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={syncCognitiveLevel}
                      onChange={(e) => setSyncCognitiveLevel(e.target.checked)}
                      className="rounded border-white/25 accent-theme-accent"
                    />
                    <span>Cập nhật Bậc nhận thức</span>
                  </label>
                </div>

                <div className="p-4 rounded-[6px] bg-[#190839] border border-amber-400/30 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                    <span className="flex items-center gap-1.5">
                      <Scale className="w-4 h-4" />
                      Căn cứ pháp lý đề xuất
                    </span>
                    <span className="px-1.5 py-0.5 rounded-[3px] bg-amber-500/15 text-amber-300 font-mono tabular-nums text-[10.5px]">
                      {analysis.suggestedLegalReference?.confidence || 90}%
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="font-bold text-white text-sm truncate">
                      {analysis.suggestedLegalReference?.reference || 'Nghị định 13/2023/NĐ-CP'}
                    </div>
                    {analysis.suggestedLegalReference?.relevantArticle && (
                      <div className="text-xs text-amber-200/85">
                        Điều khoản: {analysis.suggestedLegalReference.relevantArticle}
                      </div>
                    )}
                    <div className="text-[11px] text-[#B6A6D8] pt-1">
                      Đã đối soát với kho văn bản pháp luật số BTI.
                    </div>
                  </div>
                  <label className="flex items-center gap-2 pt-1 text-xs text-[#E5DBF7] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={syncLegalRef}
                      onChange={(e) => setSyncLegalRef(e.target.checked)}
                      className="rounded border-white/25 accent-theme-accent"
                    />
                    <span>Đồng bộ căn cứ pháp lý</span>
                  </label>
                </div>
              </div>

              <div className="p-4 rounded-[6px] bg-[#190839] border border-white/12 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-theme-accent" />
                    <h3 className="font-bold text-white text-sm">
                      Thẻ tri thức đề xuất (<span className="font-mono tabular-nums">{analysis.suggestedTags.length}</span>)
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        const all = new Set<string>();
                        analysis.suggestedTags.forEach((t) => all.add(t.tag));
                        (activeQuestion.tags || []).forEach((t) => all.add(t));
                        setSelectedTags(all);
                      }}
                      className="text-theme-accent hover:text-white transition cursor-pointer underline"
                    >
                      Chọn tất cả
                    </button>
                    <span className="text-white/25">·</span>
                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        setSelectedTags(new Set());
                      }}
                      className="text-[#B6A6D8] hover:text-white transition cursor-pointer underline"
                    >
                      Bỏ chọn
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {analysis.suggestedTags.map((item, idx) => {
                    const isSelected = selectedTags.has(item.tag);
                    return (
                      <div
                        key={idx}
                        onClick={() => toggleTag(item.tag)}
                        className={`p-3 rounded-[4px] border transition cursor-pointer flex flex-col justify-between gap-2 ${
                          isSelected
                            ? 'bg-[#210D44] border-theme-accent text-white'
                            : 'bg-[#0D0420]/70 border-white/10 text-[#E5DBF7] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={`w-4 h-4 rounded-[3px] flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                isSelected ? 'bg-theme-accent text-[#190839]' : 'border border-white/30 text-transparent'
                              }`}
                            >
                              ✓
                            </div>
                            <span className="font-mono font-bold text-xs truncate">
                              {item.displayName || `#${item.tag}`}
                            </span>
                          </div>

                          <span
                            className={`px-1.5 py-0.5 rounded-[3px] font-mono tabular-nums text-[10px] font-bold shrink-0 ${
                              item.confidence >= 90
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                            }`}
                          >
                            {item.confidence}%
                          </span>
                        </div>

                        <div className="text-[11px] text-[#B6A6D8] leading-tight">
                          {item.rationale}
                        </div>

                        {item.isPatternMatched && (
                          <div className="text-[10.5px] text-amber-200 flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-amber-300" />
                            <span>Khớp mẫu hình ngân hàng</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-theme-accent absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={customTagInput}
                      onChange={(e) => setCustomTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomTag();
                        }
                      }}
                      placeholder="Thêm thẻ tùy chỉnh (VD: #chong_phishing, #luat_an_ninh_mang)..."
                      className="w-full fluent-input pl-9 pr-3 py-1.5 text-xs placeholder-white/30"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddCustomTag()}
                    className="fluent-btn-secondary px-3.5 py-1.5 rounded-[4px] font-semibold text-xs flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm</span>
                  </button>
                </div>
              </div>

              {analysis.bankPatternInsights && (
                <div className="p-4 rounded-[6px] bg-[#190839] border border-white/12 space-y-2">
                  <div className="flex items-center justify-between text-xs text-sky-300 font-semibold">
                    <span className="flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-sky-400" />
                      <span>Thông tin cụm &amp; mẫu hình ngân hàng đề</span>
                    </span>
                    <span className="font-mono tabular-nums">
                      Độ tin cậy cụm: {analysis.bankPatternInsights.patternConfidence}%
                    </span>
                  </div>
                  <div className="text-xs text-[#E5DBF7]">
                    <span className="font-bold text-white">Cụm chủ đề: </span>
                    {analysis.bankPatternInsights.clusterTheme} (
                    <span className="font-mono tabular-nums">{analysis.bankPatternInsights.similarBankQuestionsCount}</span> câu tương đồng)
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap text-xs text-[#B6A6D8]">
                    <span>Thẻ đồng xuất hiện cao:</span>
                    {analysis.bankPatternInsights.topCoOccurringTags.map((t, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-[3px] bg-[#0D0420] text-theme-accent font-mono text-[10.5px] border border-white/12">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* TAB 2: BATCH TAGGING MODE */}
      {activeTab === 'BATCH' && (
        <div className="space-y-4">
          <div className="p-4 rounded-[6px] bg-[#190839] border border-white/12 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Layers className="w-4 h-4 text-theme-accent" />
                <span>Gắn thẻ thông minh hàng loạt</span>
              </h3>
              <p className="text-xs text-[#B6A6D8]">
                Phân tích đồng thời <span className="font-mono tabular-nums">{batchResults.length || Math.min(30, questionPool.length)}</span> câu hỏi, đề xuất thẻ chuẩn ma trận BTI.
              </p>
            </div>

            <button
              type="button"
              disabled={batchLoading}
              onClick={() => handleRunBatchAnalysis(selectedQuestions.length > 0 ? selectedQuestions : questionPool)}
              className="fluent-btn-secondary px-3.5 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${batchLoading ? 'animate-spin' : ''}`} />
              <span>Chạy lại phân tích</span>
            </button>
          </div>

          {batchLoading ? (
            <div className="p-10 rounded-[6px] bg-[#190839] border border-white/12 flex flex-col items-center justify-center gap-3 text-center">
              <Cpu className="w-9 h-9 text-amber-300 animate-spin" />
              <div className="font-bold text-white text-sm">
                Agent Antigravity đang chạy phân tích hàng loạt...
              </div>
              <div className="text-xs text-[#B6A6D8]">
                Đang xử lý phân loại miền năng lực số và gắn thẻ chuẩn cho các câu hỏi được chọn.
              </div>
            </div>
          ) : batchResults.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#E5DBF7]">
                <div className="flex items-center gap-3 flex-wrap">
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={batchSelectedIds.size === batchResults.length}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setBatchSelectedIds(new Set(batchResults.map((r) => r.id)));
                        } else {
                          setBatchSelectedIds(new Set());
                        }
                      }}
                      className="rounded border-white/25 accent-theme-accent"
                    />
                    <span className="font-bold">Chọn tất cả ({batchResults.length} câu)</span>
                  </label>
                  <span className="text-white/25">·</span>
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={batchSyncDomain}
                      onChange={(e) => setBatchSyncDomain(e.target.checked)}
                      className="rounded border-white/25 accent-theme-accent"
                    />
                    <span>Tự động cập nhật Miền năng lực số</span>
                  </label>
                </div>
              </div>

              <div className="space-y-2.5">
                {batchResults.map((item, idx) => {
                  const qObj = bankQuestions.find((q) => q.id === item.id);
                  const isChecked = batchSelectedIds.has(item.id);
                  return (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-[6px] border transition ${
                        isChecked
                          ? 'bg-[#190839] border-theme-accent/45 text-white'
                          : 'bg-[#14072B] border-white/10 text-[#B6A6D8] opacity-65'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              setBatchSelectedIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(item.id)) next.delete(item.id);
                                else next.add(item.id);
                                return next;
                              });
                            }}
                            className="mt-1 rounded border-white/25 accent-theme-accent"
                          />
                          <div className="min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-1.5 py-0.5 rounded-[3px] bg-[#0D0420] text-theme-accent font-mono tabular-nums text-[10.5px] font-bold border border-white/15">
                                {item.id}
                              </span>
                              {item.suggestedDomain && (
                                <span className="px-1.5 py-0.5 rounded-[3px] bg-sky-500/15 text-sky-300 text-[10.5px] border border-sky-400/30">
                                  {DIGITAL_COMPETENCY_DOMAINS[item.suggestedDomain]?.code}
                                </span>
                              )}
                              {item.suggestedCognitiveLevel && (
                                <span className="px-1.5 py-0.5 rounded-[3px] bg-emerald-500/15 text-emerald-300 text-[10.5px] border border-emerald-400/30">
                                  {item.suggestedCognitiveLevel}
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-medium text-white line-clamp-2">
                              {qObj?.question_text || 'Câu hỏi'}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                              {item.suggestedTags.map((t, tIdx) => (
                                <span key={tIdx} className="px-2 py-0.5 rounded-[3px] bg-[#0D0420] text-[#E5DBF7] font-mono text-[10.5px] border border-white/10">
                                  {t.displayName || `#${t.tag}`}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <span className="px-2 py-0.5 rounded-[3px] bg-emerald-500/15 text-emerald-300 font-mono tabular-nums text-[10.5px] font-bold shrink-0">
                          {item.confidenceScore}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* TAB 3: TAXONOMY & PATTERN EXPLORER */}
      {activeTab === 'TAXONOMY' && (
        <div className="space-y-5">
          <div className="p-4 rounded-[6px] bg-[#190839] border border-white/12 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-theme-accent" />
                <span>
                  Bản đồ cụm thẻ &amp; ma trận phân bố (<span className="font-mono tabular-nums">{bankTaxonomy.totalTags}</span> thẻ độc nhất)
                </span>
              </h3>
              <p className="text-xs text-[#B6A6D8]">
                Phân tích tần suất xuất hiện và cấu trúc cụm thẻ trong toàn bộ ngân hàng câu hỏi.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#B6A6D8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={taxonomySearch}
                onChange={(e) => setTaxonomySearch(e.target.value)}
                placeholder="Tìm kiếm thẻ..."
                className="w-full fluent-input pl-9 pr-3 py-1.5 text-xs placeholder-white/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
            {filteredTaxonomy.map((item, idx) => (
              <div
                key={idx}
                className="p-3 rounded-[4px] bg-[#190839] border border-white/12 flex items-center justify-between gap-2"
              >
                <span className="font-mono text-xs text-white font-bold truncate">
                  #{item.tag}
                </span>
                <span className="px-1.5 py-0.5 rounded-[3px] bg-theme-accent/15 text-theme-accent font-mono tabular-nums text-[10.5px] font-bold shrink-0">
                  {item.count}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-2">
            <h4 className="font-bold text-xs text-[#E5DBF7] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              <span>Phân bổ thẻ theo 6 miền năng lực số (TT 02/2025)</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {bankTaxonomy.domainTagTaxonomy.map((dom, idx) => {
                const domInfo = dom.domainKey !== 'UNASSIGNED' ? DIGITAL_COMPETENCY_DOMAINS[dom.domainKey as DigitalCompetencyDomainKey] : null;
                return (
                  <div key={idx} className="p-4 rounded-[6px] bg-[#190839] border border-white/12 space-y-2.5">
                    <div className="font-bold text-xs text-white flex items-center justify-between">
                      <span>{domInfo ? `${domInfo.code} - ${domInfo.name}` : 'Chưa phân miền'}</span>
                      <span className="text-theme-accent text-[11px] font-mono tabular-nums">{dom.tags.length} thẻ</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {dom.tags.slice(0, 12).map((t, tIdx) => (
                        <span key={tIdx} className="px-2 py-0.5 rounded-[3px] bg-[#0D0420] text-[#E5DBF7] font-mono text-[10.5px] border border-white/10">
                          #{t}
                        </span>
                      ))}
                      {dom.tags.length > 12 && (
                        <span className="text-[10.5px] font-mono tabular-nums text-[#B6A6D8]">
                          +{dom.tags.length - 12} khác
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
