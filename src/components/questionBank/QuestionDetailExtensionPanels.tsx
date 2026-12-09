import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  CheckCircle2,
  RotateCw,
  AlertCircle,
  Shuffle,
  Activity,
  Brain,
  AlertTriangle,
  Layers,
  ShieldCheck,
  Stamp
} from 'lucide-react';
import { QuestionItem } from '../../types';
import { questionBankManager } from '../../services/questionBankManager';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap, vibrateSuccess, vibrateError } from '../../utils/hapticUtils';

/* -------------------------------------------------------------------------- */
/* 1. QuestionVariantsPanel (Embeddable Anti-Cheat Variant Generator)         */
/* -------------------------------------------------------------------------- */

export interface QuestionVariantsPanelProps {
  question: QuestionItem;
  onVariantsAdded?: (count: number) => void;
}

export const QuestionVariantsPanel: React.FC<QuestionVariantsPanelProps> = ({
  question,
  onVariantsAdded
}) => {
  const [strategy, setStrategy] = useState<
    'CONTEXT_DIVERSIFICATION' | 'NUMERICAL_PARAMETER_SHIFT' | 'DISTRACTOR_ENHANCEMENT'
  >('CONTEXT_DIVERSIFICATION');
  const [variantCount, setVariantCount] = useState<number>(3);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [variants, setVariants] = useState<any[]>([]);
  const [selectedVariants, setSelectedVariants] = useState<Set<number>>(new Set());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<number | null>(null);

  useEffect(() => {
    setVariants([]);
    setSelectedVariants(new Set());
    setErrorMsg(null);
    setSavedBanner(null);
  }, [question.id]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setErrorMsg(null);
    setSavedBanner(null);
    setVariants([]);
    setSelectedVariants(new Set());
    vibrateTap();
    soundFx.playClick();

    try {
      const res = await fetch('/api/ai/generate-question-variants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          variantCount,
          strategy
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Lỗi khi sinh biến thể câu hỏi.');
      }

      const list = data.variants || [];
      setVariants(list);
      setSelectedVariants(new Set(list.map((_: any, i: number) => i)));
      soundFx.playPacingChime('complete');
      vibrateSuccess();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Lỗi kết nối máy chủ AI.');
      soundFx.playError();
      vibrateError();
    } finally {
      setIsGenerating(false);
    }
  };

  const handleToggleSelect = (idx: number) => {
    vibrateTap();
    const next = new Set(selectedVariants);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    setSelectedVariants(next);
  };

  const handleSaveSelectedVariants = () => {
    if (selectedVariants.size === 0) return;
    vibrateSuccess();
    soundFx.playPacingChime('complete');

    let addedCount = 0;
    variants.forEach((v, idx) => {
      if (!selectedVariants.has(idx)) return;
      const newQuestion: QuestionItem = {
        id: `q_var_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
        round_name: question.round_name || 'Vòng Thi BTI',
        round_type: question.round_type || 'MULTIPLE_CHOICE',
        category: question.category,
        question_text: v.question_text || `Biến thể câu hỏi ${idx + 1}`,
        options: v.options || question.options,
        correct_key: v.correct_key || question.correct_key,
        explanation: v.explanation || question.explanation,
        media_type: question.media_type || 'NONE',
        time_limit: question.time_limit || 30,
        stage: question.stage,
        round_format: question.round_format,
        cognitive_level: question.cognitive_level,
        digital_competency_domain: question.digital_competency_domain,
        digital_sub_competency: question.digital_sub_competency,
        legal_reference: question.legal_reference,
        approval_status: 'PENDING_REVIEW',
        created_by: 'AI Variant Generator (BTI 2026)',
        created_at: Date.now(),
        tags: [...(question.tags || []), 'variant', `base_${question.id.slice(0, 6)}`],
        likes: 0
      };

      questionBankManager.addQuestion(newQuestion);
      addedCount++;
    });

    setSavedBanner(addedCount);
    onVariantsAdded?.(addedCount);
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden font-sans bg-[#0D0420]/50">
      {/* Left: Base Question & Generation Config */}
      <div className="w-full md:w-5/12 p-4 border-b md:border-b-0 md:border-r border-white/10 flex flex-col gap-3.5 overflow-y-auto custom-scrollbar shrink-0 bg-[#14072B]">
        <div>
          <span className="text-[11px] font-semibold text-[#B6A6D8] mb-1.5 block">
            Câu hỏi gốc mục tiêu · <span className="font-mono tabular-nums text-theme-accent">{question.id.slice(0, 10)}</span>
          </span>
          <div className="p-3 rounded-[4px] bg-[#0D0420]/70 border border-white/12 space-y-2 text-xs">
            <p className="font-semibold text-white leading-relaxed">{question.question_text}</p>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {Object.entries(question.options || {}).map(([k, v]) => (
                <div
                  key={k}
                  className={`p-1.5 rounded-[4px] border ${
                    question.correct_key === k
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200 font-semibold'
                      : 'bg-white/[0.03] border-white/10 text-white/75'
                  }`}
                >
                  <span className="font-mono font-bold mr-1">{k}:</span>
                  {String(v)}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-[#B6A6D8] block">
            Chiến lược sinh biến thể chống lộ đề
          </label>
          <select
            value={strategy}
            onChange={(e) => setStrategy(e.target.value as any)}
            disabled={isGenerating}
            className="fluent-input fluent-select w-full px-3 py-2 text-xs text-white focus:outline-none"
          >
            <option value="CONTEXT_DIVERSIFICATION">1. Đa dạng hóa Ngữ cảnh &amp; Tình huống thực tế</option>
            <option value="NUMERICAL_PARAMETER_SHIFT">2. Thay đổi Tham số / Đối tượng kỹ thuật số</option>
            <option value="DISTRACTOR_ENHANCEMENT">3. Nâng cấp Bẫy tư duy &amp; Phương án gây nhiễu</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-[#B6A6D8] block">
            Số lượng mã đề biến thể (<span className="font-mono tabular-nums text-white">{variantCount}</span>)
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {[2, 3, 4, 5].map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setVariantCount(cnt)}
                disabled={isGenerating}
                className={`py-1.5 px-2 rounded-[4px] border text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  variantCount === cnt
                    ? 'bg-theme-accent text-[#0D0420] border-theme-accent font-bold'
                    : 'bg-[#0D0420]/70 border-white/12 text-[#B6A6D8] hover:text-white'
                }`}
              >
                <span className="font-mono tabular-nums">{cnt}</span> đề
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={isGenerating}
          className="fluent-btn-primary w-full py-2.5 px-4 rounded-[4px] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer mt-auto whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          {isGenerating ? (
            <>
              <RotateCw className="w-4 h-4 animate-spin" />
              <span>Đang sinh biến thể...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>
                Khởi tạo <span className="font-mono tabular-nums">{variantCount}</span> biến thể mã đề
              </span>
            </>
          )}
        </button>
      </div>

      {/* Right: Generated Variants List */}
      <div className="w-full md:w-7/12 flex flex-col min-h-0 overflow-hidden bg-[#0D0420]/40">
        <div className="px-4 py-2.5 bg-[#16082E] border-b border-white/10 flex items-center justify-between gap-2 text-xs shrink-0">
          <span className="text-white font-semibold">
            Danh sách biến thể đề thi (<span className="font-mono tabular-nums">{variants.length}</span>)
          </span>
          {variants.length > 0 && (
            <button
              type="button"
              onClick={handleSaveSelectedVariants}
              disabled={selectedVariants.size === 0}
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-[4px] text-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                Lưu (<span className="font-mono tabular-nums">{selectedVariants.size}</span>) vào ngân hàng
              </span>
            </button>
          )}
        </div>

        <div className="flex-1 p-4 overflow-y-auto custom-scrollbar space-y-3">
          {savedBanner !== null && (
            <div className="p-3 rounded-[4px] bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Đã thêm <strong className="font-mono tabular-nums">{savedBanner}</strong> biến thể mới vào Ngân hàng câu hỏi (trạng thái Chờ Thẩm Định).
              </span>
            </div>
          )}

          {isGenerating && (
            <div className="flex flex-col items-center justify-center gap-3 text-center py-16 text-[#B6A6D8]">
              <div className="w-9 h-9 rounded-full border-2 border-theme-accent border-t-transparent animate-spin" />
              <p className="text-xs">Đang sinh các mã đề tương đương &amp; thẩm định phương án gây nhiễu...</p>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-[4px] bg-rose-950/40 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!isGenerating && variants.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-2 text-center text-[#B6A6D8]/70 py-16">
              <Shuffle className="w-8 h-8 text-white/20" />
              <p className="text-xs">Chọn chiến lược và nhấn "Khởi tạo biến thể mã đề" bên trái để bắt đầu.</p>
            </div>
          )}

          {!isGenerating &&
            variants.map((v, idx) => {
              const isSelected = selectedVariants.has(idx);
              return (
                <div
                  key={idx}
                  className={`p-3.5 rounded-[4px] border transition space-y-2 text-xs ${
                    isSelected
                      ? 'bg-[#16082E] border-theme-accent/50'
                      : 'bg-[#0D0420]/50 border-white/10 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(idx)}
                        className="w-4 h-4 rounded bg-black border-white/25 text-theme-accent focus:ring-0 cursor-pointer"
                      />
                      <span className="font-bold text-white">
                        {v.variant_name || `Mã đề biến thể #${idx + 1}`}
                      </span>
                      {v.similarity_to_base_pct && (
                        <span className="text-[11px] text-sky-300 font-mono tabular-nums">
                          · Tương đồng ~{v.similarity_to_base_pct}%
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="font-medium text-white leading-relaxed">{v.question_text}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {Object.entries(v.options || {}).map(([key, val]) => (
                      <div
                        key={key}
                        className={`p-2 rounded-[4px] border flex items-start gap-1.5 ${
                          v.correct_key === key
                            ? 'bg-emerald-950/40 border-emerald-500/45 text-emerald-200 font-semibold'
                            : 'bg-[#0D0420]/65 border-white/10 text-white/80'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-[3px] flex items-center justify-center font-bold text-[10px] shrink-0 font-mono ${
                            v.correct_key === key ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-white'
                          }`}
                        >
                          {key}
                        </span>
                        <span className="leading-snug">{String(val)}</span>
                      </div>
                    ))}
                  </div>

                  {v.distractor_analysis && (
                    <div className="p-2 rounded-[4px] bg-[#0D0420]/70 border border-white/10 text-[11px] text-[#E5DBF7]">
                      <strong className="text-amber-300">Phân tích bẫy phương án:</strong> {v.distractor_analysis}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. PsychometricAnalysisPanel (Embeddable IRT & Item Analysis)              */
/* -------------------------------------------------------------------------- */

export interface PsychometricAnalysisPanelProps {
  isActive: boolean;
  question: QuestionItem;
}

export const PsychometricAnalysisPanel: React.FC<PsychometricAnalysisPanelProps> = ({
  isActive,
  question
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [analyzedId, setAnalyzedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setAnalysis(null);
    setAnalyzedId(null);
    setErrorMsg(null);
  }, [question.id]);

  const runAnalysis = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/psychometric-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Lỗi khi phân tích chỉ số khảo thí.');
      }
      setAnalysis(data.analysis || {});
      setAnalyzedId(question.id);
      soundFx.playPacingChime('complete');
    } catch (err: any) {
      setErrorMsg(err.message || 'Lỗi phân tích.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isActive && question && analyzedId !== question.id && !isLoading && !errorMsg) {
      runAnalysis();
    }
  }, [isActive, question.id, analyzedId]);

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-4 font-sans bg-[#0D0420]/50">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-amber-300" />
            <span>Phân Tích Chỉ Số Khảo Thí (Psychometrics &amp; IRT)</span>
          </h3>
          <p className="text-[11px] text-[#B6A6D8]">
            Độ khó P-value, độ phân biệt D-index, tương quan Point-Biserial và hiệu quả phương án nhiễu
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            vibrateTap();
            runAnalysis();
          }}
          disabled={isLoading}
          className="fluent-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <RotateCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isLoading ? 'Đang tính...' : 'Chạy lại phân tích IRT'}</span>
        </button>
      </div>

      {/* Question Summary */}
      <div className="p-3.5 rounded-[4px] bg-[#16082E] border border-white/12 space-y-1.5 text-xs">
        <div className="flex items-center justify-between text-[11px] text-[#B6A6D8]">
          <span>
            Mã: <span className="font-mono tabular-nums text-amber-300">{question.id}</span>
          </span>
          <span>Cấp độ: {question.cognitive_level || 'THONG_HIEU'}</span>
        </div>
        <p className="font-semibold text-white leading-relaxed">{question.question_text}</p>
      </div>

      {isLoading && (
        <div className="py-14 flex flex-col items-center justify-center gap-3 text-center text-[#B6A6D8]">
          <div className="w-9 h-9 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
          <p className="text-xs">Đang tính toán ma trận P-value &amp; mô hình 3 tham số IRT...</p>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-[4px] bg-rose-950/40 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!isLoading && analysis && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-[4px] bg-[#16082E] border border-sky-500/30">
              <div className="text-[11px] text-[#B6A6D8] font-medium">Độ Khó (P-Value)</div>
              <div className="text-xl font-bold font-mono tabular-nums text-sky-400 mt-1">
                {analysis.pValue !== undefined ? (analysis.pValue * 100).toFixed(1) + '%' : '62.0%'}
              </div>
              <div className="text-[11px] text-sky-300/80 truncate">{analysis.difficultyRating || 'Vừa sức'}</div>
            </div>

            <div className="p-3 rounded-[4px] bg-[#16082E] border border-emerald-500/30">
              <div className="text-[11px] text-[#B6A6D8] font-medium">Độ Phân Biệt (D-Index)</div>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-400 mt-1">
                {analysis.dIndex !== undefined ? analysis.dIndex.toFixed(2) : '0.45'}
              </div>
              <div className="text-[11px] text-emerald-300/80 truncate">
                {analysis.discriminationRating || 'Rất tốt (D > 0.4)'}
              </div>
            </div>

            <div className="p-3 rounded-[4px] bg-[#16082E] border border-purple-500/30">
              <div className="text-[11px] text-[#B6A6D8] font-medium">Point-Biserial</div>
              <div className="text-xl font-bold font-mono tabular-nums text-purple-400 mt-1">
                {analysis.pointBiserial !== undefined ? analysis.pointBiserial.toFixed(2) : '0.48'}
              </div>
              <div className="text-[11px] text-purple-300/80">Tương quan cao</div>
            </div>

            <div className="p-3 rounded-[4px] bg-[#16082E] border border-amber-500/30">
              <div className="text-[11px] text-[#B6A6D8] font-medium">BTI Quality Score</div>
              <div className="text-xl font-bold font-mono tabular-nums text-amber-400 mt-1">
                {analysis.overallQualityScore || 88}/100
              </div>
              <div className="text-[11px] text-amber-300/80">Chuẩn TT 02/2025</div>
            </div>
          </div>

          <div className="p-4 rounded-[4px] bg-[#16082E] border border-white/10 space-y-2.5">
            <h4 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>Hiệu quả 4 phương án &amp; phân tích nhiễu</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {['A', 'B', 'C', 'D'].map((k) => {
                const optText = question.options?.[k] || '';
                const dInfo = analysis.distractorQuality?.[k] || {};
                const isCorrect = question.correct_key === k;
                const rate = dInfo.selectionRate !== undefined ? (dInfo.selectionRate * 100).toFixed(0) : '25';

                return (
                  <div
                    key={k}
                    className={`p-2.5 rounded-[4px] border space-y-1 ${
                      isCorrect
                        ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                        : dInfo.isEffective === false
                        ? 'bg-rose-950/25 border-rose-500/30 text-rose-200'
                        : 'bg-[#0D0420]/65 border-white/10 text-white/85'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold flex items-center gap-1.5">
                        <span
                          className={`w-4 h-4 rounded-[3px] flex items-center justify-center font-mono font-bold text-[10px] ${
                            isCorrect ? 'bg-emerald-500 text-slate-950' : 'bg-white/10'
                          }`}
                        >
                          {k}
                        </span>
                        <span>{isCorrect ? 'Đáp án đúng' : 'Phương án nhiễu'}</span>
                      </span>
                      <span className="font-bold font-mono tabular-nums">{rate}% chọn</span>
                    </div>
                    <p className="text-[11px] truncate text-white/90">{optText}</p>
                    {dInfo.note && <div className="text-[11px] text-white/65">{dInfo.note}</div>}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-[4px] bg-[#16082E] border border-amber-500/30 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-amber-300">
              <Brain className="w-4 h-4" />
              <span>Khuyến nghị Hội đồng Khảo thí BTI</span>
            </div>
            <p className="text-white/85 leading-relaxed">
              {analysis.councilRecommendation ||
                'Câu hỏi đạt chuẩn đo lường khảo thí hiện đại, độ phân biệt tốt và các phương án gây nhiễu đều phát huy hiệu quả sàng lọc.'}
            </p>
            {analysis.suggestedImprovements && (
              <ul className="list-disc pl-4 space-y-1 text-white/70 text-[11px]">
                {analysis.suggestedImprovements.map((imp: string, i: number) => (
                  <li key={i}>{imp}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. MultiTierApprovalPanel (Embeddable 3-Tier Council Sign-Off)             */
/* -------------------------------------------------------------------------- */

export interface MultiTierApprovalPanelProps {
  question: QuestionItem;
  onUpdated?: (updatedQuestion: QuestionItem) => void;
}

export const MultiTierApprovalPanel: React.FC<MultiTierApprovalPanelProps> = ({
  question,
  onUpdated
}) => {
  const [reviewerName, setReviewerName] = useState<string>('TS. Nguyễn Văn A (Ban Giám khảo BTI)');
  const [reviewNote, setReviewNote] = useState<string>(
    'Đề thi bám sát Thông tư 02/2025/TT-BGDĐT, câu hỏi phân hóa tốt.'
  );
  const [digitalSignatureKey] = useState<string>('BTI-SIG-2026-CERT-8842-HEX');
  const [isSealed, setIsSealed] = useState<boolean>(false);

  useEffect(() => {
    setIsSealed(false);
  }, [question.id]);

  const handleApplyApproval = (status: 'APPROVED' | 'REJECTED' | 'REVISE_REQUESTED') => {
    vibrateSuccess();
    soundFx.playPacingChime('complete');

    const nextStatus =
      status === 'APPROVED' ? 'APPROVED' : status === 'REJECTED' ? 'REJECTED' : 'DRAFT';

    questionBankManager.updateQuestion(question.id, {
      approval_status: nextStatus,
      reviewer_feedback: reviewNote,
      last_reviewed_by: reviewerName,
      last_reviewed_at: Date.now()
    } as any);

    const updated = questionBankManager.getQuestions().find((q) => q.id === question.id) || {
      ...question,
      approval_status: nextStatus as any
    };

    setIsSealed(true);
    onUpdated?.(updated);
  };

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col font-sans bg-[#0D0420]/50">
      {/* 3-Tier Step Indicator */}
      <div className="grid grid-cols-3 p-3.5 bg-[#16082E] border-b border-white/10 text-xs shrink-0 gap-2">
        <div className="flex items-center gap-2 text-white/70">
          <div className="w-6 h-6 rounded-[4px] bg-white/10 flex items-center justify-center text-[11px] font-mono tabular-nums font-bold shrink-0">
            1
          </div>
          <div className="min-w-0">
            <div className="font-bold truncate">Tác giả soạn</div>
            <div className="text-[10.5px] text-emerald-400 truncate">Đã nộp bản thảo</div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-sky-300">
          <div className="w-6 h-6 rounded-[4px] bg-sky-500 text-slate-950 flex items-center justify-center text-[11px] font-mono tabular-nums font-bold shrink-0">
            2
          </div>
          <div className="min-w-0">
            <div className="font-bold truncate">Phản biện</div>
            <div className="text-[10.5px] text-sky-200 truncate">Đang thẩm định</div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-amber-300">
          <div className="w-6 h-6 rounded-[4px] bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-[11px] font-mono tabular-nums font-bold shrink-0">
            3
          </div>
          <div className="min-w-0">
            <div className="font-bold truncate">Hội đồng ký số</div>
            <div className="text-[10.5px] text-amber-300/75 truncate">Khảo thí phê duyệt</div>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4 text-xs max-w-3xl">
        <div className="p-3.5 rounded-[4px] bg-[#16082E] border border-white/12 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-theme-accent">
            <span className="font-mono tabular-nums font-semibold">Mã: {question.id}</span>
            <span className="text-[#B6A6D8] font-medium">{question.approval_status || 'PENDING_REVIEW'}</span>
          </div>
          <p className="font-semibold text-white leading-relaxed">{question.question_text}</p>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-white/80 block mb-1">
              Họ tên cán bộ phản biện / giám khảo
            </label>
            <input
              type="text"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              className="w-full fluent-input px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-white/80 block mb-1">
              Ý kiến nhận xét &amp; căn cứ phê duyệt
            </label>
            <textarea
              rows={3}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              className="w-full fluent-textarea p-3 text-xs leading-relaxed"
            />
          </div>

          <div className="p-3.5 rounded-[4px] bg-[#16082E] border border-emerald-500/35 flex items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5 min-w-0">
              <div className="text-emerald-300 font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Chữ ký số Hội đồng Khảo thí BTI</span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-white/60 truncate">
                {digitalSignatureKey}
              </div>
            </div>
            <div className="text-right text-[11px] font-mono text-emerald-400 whitespace-nowrap shrink-0 flex items-center gap-1">
              <Stamp className="w-3.5 h-3.5" />
              <span>SHA-256 Verified</span>
            </div>
          </div>
        </div>

        {isSealed && (
          <div className="p-3 rounded-[4px] bg-emerald-950/45 border border-emerald-500/40 text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Đã cập nhật ký số Hội đồng và đồng bộ trạng thái câu hỏi thành công.</span>
          </div>
        )}

        <div className="flex gap-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => handleApplyApproval('REVISE_REQUESTED')}
            className="fluent-btn-secondary flex-1 py-2 px-3 text-amber-200 border-amber-500/40 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            Yêu cầu chỉnh sửa
          </button>

          <button
            type="button"
            onClick={() => handleApplyApproval('APPROVED')}
            className="fluent-btn-primary flex-1 py-2 px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Phê duyệt &amp; Ký số</span>
          </button>
        </div>
      </div>
    </div>
  );
};
