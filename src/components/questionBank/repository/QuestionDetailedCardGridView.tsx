import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  GripVertical,
  History,
  Image as ImageIcon,
  Layers,
  MoreHorizontal,
  PlayCircle,
  Scale,
  ShieldCheck,
  Tag,
  Zap
} from 'lucide-react';
import { QuestionItem } from '../../../types';
import {
  BtiRoundGroupKey,
  QUESTION_ROUND_FORMATS
} from '../../../data/digitalCompetencyData';
import { getStatusInfo } from '../../../services/questionReviewService';
import { HighlightedText } from '../../../services/fullTextSearchService';
import { DifficultyBadgeAndMeter } from '../DifficultyBadgeAndMeter';

const INTERNAL_OPTION_KEYS = new Set([
  'kdTurn',
  'obstacleImage',
  'riskQuestion',
  'riskAnswer',
  'clue1',
  'ans1',
  'clue2',
  'ans2',
  'clue3',
  'ans3',
  'clue4',
  'ans4',
  'centerText',
  'centerAnswer',
  '_raw'
]);

export interface QuestionDetailedCardGridViewProps {
  questions: QuestionItem[];
  selectedIds: Set<string>;
  isSelectionMode: boolean;
  isDragDropEnabled: boolean;
  draggedId: string | null;
  dragOverId: string | null;
  copiedId: string | null;
  searchQuery: string;
  selectedTags: string[];
  getQuestionRoundGroup: (q: QuestionItem) => BtiRoundGroupKey;
  onToggleSelect: (id: string) => void;
  onCopyId: (id: string, e: React.MouseEvent) => void;
  onFilterLevel: (level: string) => void;
  onToggleTagFilter: (tag: string) => void;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragOver: (e: React.DragEvent, id: string) => void;
  onDragLeave: (e: React.DragEvent, id: string) => void;
  onDrop: (e: React.DragEvent, id: string) => void;
  onSmartTag: (q: QuestionItem) => void;
  onOpenAiAudit: (q: QuestionItem) => void;
  onOpenQuickReview: (q: QuestionItem) => void;
  onOpenPreview: (q: QuestionItem) => void;
  onEditQuestion: (q: QuestionItem) => void;
  onOpenHistory: (q: QuestionItem) => void;
  onPopulateSampleVcnv: (q: QuestionItem) => void;
}

export const QuestionDetailedCardGridView: React.FC<QuestionDetailedCardGridViewProps> = ({
  questions,
  selectedIds,
  isSelectionMode,
  isDragDropEnabled,
  draggedId,
  dragOverId,
  copiedId,
  searchQuery,
  selectedTags,
  getQuestionRoundGroup,
  onToggleSelect,
  onCopyId,
  onFilterLevel,
  onToggleTagFilter,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onSmartTag,
  onOpenAiAudit,
  onOpenQuickReview,
  onOpenPreview,
  onEditQuestion,
  onOpenHistory,
  onPopulateSampleVcnv
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (gridContainerRef.current && !gridContainerRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId]);

  return (
    <div ref={gridContainerRef} className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start">
      {questions.map((q) => {
        const isSelected = selectedIds.has(q.id);
        const roundGroup = getQuestionRoundGroup(q);
        const isVcnv =
          roundGroup === 'VCNV' ||
          q.round_type === 'VCNV' ||
          Boolean(q.round_format?.includes('VCNV')) ||
          Boolean(
            q.options &&
              ('clue1' in q.options || 'ans1' in q.options || 'obstacleImage' in q.options || 'riskQuestion' in q.options)
          );
        const isTrueFalse4 = q.round_type === 'TRUE_FALSE_4' || q.round_format === 'BGD_TRUE_FALSE_4';

        return (
          <div
            key={q.id}
            draggable={isDragDropEnabled}
            onDragStart={(e) => onDragStart(e, q.id)}
            onDragOver={(e) => onDragOver(e, q.id)}
            onDragLeave={(e) => onDragLeave(e, q.id)}
            onDrop={(e) => onDrop(e, q.id)}
            onClick={() => {
              if (isSelectionMode) {
                onToggleSelect(q.id);
              }
            }}
            className={`rounded-[6px] bg-[#16082E] border p-4 sm:p-5 space-y-3.5 transition-colors flex flex-col justify-between ${
              isVcnv ? 'lg:col-span-2' : ''
            } ${isDragDropEnabled ? 'cursor-grab active:cursor-grabbing hover:border-amber-400/50' : ''} ${
              isSelected
                ? 'border-theme-accent bg-[#3E1D74]/40'
                : isSelectionMode
                  ? 'border-white/15 hover:border-theme-accent/50 hover:bg-[#1E0C3D] cursor-pointer'
                  : 'border-white/10 hover:border-white/20'
            } ${dragOverId === q.id ? 'border-dashed border-2 border-fuchsia-400 opacity-70 bg-fuchsia-950/30' : ''} ${
              draggedId === q.id ? 'opacity-30' : ''
            }`}
          >
            {/* Meta row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                {isDragDropEnabled && (
                  <span
                    className="text-amber-400 hover:text-amber-300 cursor-grab active:cursor-grabbing shrink-0"
                    title="Kéo thả để đổi thứ tự câu hỏi"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                )}
                <label
                  className="flex items-center gap-1.5 cursor-pointer select-none"
                  onClick={(e) => e.stopPropagation()}
                  title={isSelected ? 'Bỏ chọn câu hỏi này' : 'Tích chọn để xóa hoặc đổi trạng thái hàng loạt'}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleSelect(q.id)}
                    className={`rounded-[3px] bg-[#190839] border-theme-accent/50 text-theme-accent accent-theme-accent focus:ring-1 focus:ring-theme-accent cursor-pointer transition-transform ${
                      isSelectionMode ? 'w-4 h-4 scale-110 ring-1 ring-theme-accent/70' : 'w-4 h-4'
                    }`}
                    aria-label={`Chọn câu hỏi ${q.id}`}
                    data-testid={`checkbox-question-${q.id}`}
                  />
                </label>
                <button
                  type="button"
                  onClick={(e) => onCopyId(q.id, e)}
                  className="font-mono font-bold text-theme-accent hover:text-white text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  title="Sao chép mã câu hỏi"
                >
                  <span>{q.id}</span>
                  {copiedId === q.id ? (
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                  ) : (
                    <Copy className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                  )}
                </button>
                <span className="text-[11px] font-sans text-[#B6A6D8]">
                  {q.stage || 'BAN_KET_1'}
                  {q.round_format && QUESTION_ROUND_FORMATS[q.round_format] && (
                    <>
                      <span className="mx-1 text-white/25" aria-hidden="true">·</span>
                      <span className="text-emerald-300 font-medium">{QUESTION_ROUND_FORMATS[q.round_format].shortName}</span>
                    </>
                  )}
                  {q.round_name && (
                    <>
                      <span className="mx-1 text-white/25" aria-hidden="true">·</span>
                      <span>{q.round_name}</span>
                    </>
                  )}
                </span>
                <DifficultyBadgeAndMeter
                  level={q.cognitive_level}
                  showMeter={false}
                  showTierRange={false}
                  size="xs"
                  interactive={true}
                  onClick={() => onFilterLevel(q.cognitive_level || 'THONG_HIEU')}
                  tooltipText={`Mức độ: ${q.cognitive_level || 'THONG_HIEU'}. Bấm để lọc.`}
                />
              </div>

              <div className="flex items-center gap-1.5 relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenQuickReview(q);
                  }}
                  className={`text-[11px] font-sans font-semibold px-1.5 py-1 rounded-[4px] hover:bg-white/[0.06] flex items-center gap-1 cursor-pointer transition whitespace-nowrap shrink-0 ${
                    getStatusInfo(q.approval_status).colorClass
                  }`}
                  title="Bấm để Review nhanh trạng thái & ghi chú"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{getStatusInfo(q.approval_status).label}</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenPreview(q);
                  }}
                  className="p-1.5 text-[#B6A6D8] hover:text-emerald-300 hover:bg-emerald-950/40 rounded-[4px] transition cursor-pointer shrink-0"
                  title="Xem trước & thử nghiệm câu hỏi"
                >
                  <PlayCircle className="w-3.5 h-3.5 text-emerald-400" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditQuestion(q);
                  }}
                  className="p-1.5 text-[#B6A6D8] hover:text-theme-accent hover:bg-[#241148] rounded-[4px] transition cursor-pointer shrink-0"
                  title="Chỉnh sửa câu hỏi"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenMenuId((prev) => (prev === q.id ? null : q.id));
                  }}
                  className={`p-1.5 rounded-[4px] transition cursor-pointer shrink-0 ${
                    openMenuId === q.id
                      ? 'bg-white/15 text-white'
                      : 'text-[#B6A6D8] hover:text-white hover:bg-white/10'
                  }`}
                  title="Thêm thao tác AI & lịch sử"
                  aria-expanded={openMenuId === q.id}
                >
                  <MoreHorizontal className="w-3.5 h-3.5" />
                </button>

                {openMenuId === q.id && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-0 top-full mt-1 w-48 py-1 bg-[#15082E] border border-white/15 rounded-[6px] shadow-2xl shadow-black/80 z-[60] text-xs font-sans"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId(null);
                        onSmartTag(q);
                      }}
                      className="w-full px-3 py-1.5 text-left text-[#E5DBF7] hover:bg-white/10 hover:text-white flex items-center gap-2 cursor-pointer"
                    >
                      <Tag className="w-3.5 h-3.5 text-purple-400" />
                      <span>Smart Tag AI</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId(null);
                        onOpenAiAudit(q);
                      }}
                      className="w-full px-3 py-1.5 text-left text-[#E5DBF7] hover:bg-white/10 hover:text-white flex items-center gap-2 cursor-pointer"
                    >
                      <Scale className="w-3.5 h-3.5 text-amber-400" />
                      <span>Thẩm định AI</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId(null);
                        onOpenQuickReview(q);
                      }}
                      className="w-full px-3 py-1.5 text-left text-[#E5DBF7] hover:bg-white/10 hover:text-white flex items-center gap-2 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Review nhanh</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId(null);
                        onOpenHistory(q);
                      }}
                      className="w-full px-3 py-1.5 text-left text-[#E5DBF7] hover:bg-white/10 hover:text-white flex items-center gap-2 cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5 text-sky-400" />
                      <span>Lịch sử thay đổi</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Question text */}
            <p className="text-sm font-semibold text-slate-100 leading-relaxed font-sans">
              <HighlightedText text={q.question_text} searchQuery={searchQuery} />
            </p>

            {/* Unboxed Question Smart Tags */}
            {q.tags && q.tags.length > 0 && (
              <div className="flex items-center gap-x-3 gap-y-1 flex-wrap text-[11px]">
                {q.tags.map((t) => {
                  const isTagActive = selectedTags.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleTagFilter(t);
                      }}
                      className={`cursor-pointer transition whitespace-nowrap ${
                        isTagActive
                          ? 'text-theme-accent font-bold underline underline-offset-4'
                          : 'text-sky-300/85 hover:text-sky-200 hover:underline'
                      }`}
                      title={`Lọc theo nhãn "${t}"`}
                    >
                      #{t}
                    </button>
                  );
                })}
              </div>
            )}

            {/* QUESTION CONTENT / OPTIONS / VCNV BOARD (Flat Single-Elevation Layout) */}
            {(() => {
              if (isVcnv) {
                const kw = (q.correct_key || q.options?.riskAnswer || q.options?.centerAnswer || 'DEEPFAKE').toUpperCase();
                const kwLen = kw.replace(/\s/g, '').length;
                const rQ = q.options?.riskQuestion;
                const rA = q.options?.riskAnswer;
                const centerText = q.options?.centerText;
                const centerAns = q.options?.centerAnswer;
                const imgUrl = q.options?.obstacleImage || q.obstacle_info?.obstacleImage || (q.media_type === 'IMAGE' ? q.media_url : '');
                const hasAnyClues = Boolean(q.options?.clue1 && q.options?.ans1);

                return (
                  <div className="space-y-3 pt-3 border-t border-white/8 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-amber-400 shrink-0" />
                        <span className="font-semibold text-amber-200">
                          Vượt Chướng Ngại Vật (7 hàng BTI 2026)
                        </span>
                      </div>

                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-[#B6A6D8]">
                          Từ khóa: <strong className="font-mono text-amber-300 tracking-wider">{kw}</strong>{' '}
                          <span className="font-mono text-amber-400/80 tabular-nums">({kwLen} chữ)</span>
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPopulateSampleVcnv(q);
                          }}
                          className="text-amber-300 hover:text-amber-200 hover:underline text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Zap className="w-3 h-3 shrink-0" />
                          <span>{hasAnyClues ? 'Khôi phục 7 hàng' : 'Nạp mẫu 7 hàng'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Row 2: Risk */}
                    <div className="pt-2.5 border-t border-white/8 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-rose-300">
                          Hàng 2 · Ô Mạo Hiểm (+120đ / -50%)
                        </span>
                        {rA ? (
                          <span className="text-rose-200 font-mono font-semibold">{rA}</span>
                        ) : (
                          <span className="text-rose-400/60 text-[11px] italic">Chưa có đáp án</span>
                        )}
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        {rQ || <span className="text-slate-500 italic">Chưa thiết lập câu hỏi Ô mạo hiểm.</span>}
                      </p>
                    </div>

                    {/* Rows 3-6 */}
                    <div className="pt-2.5 border-t border-white/8 space-y-2">
                      <div className="text-[11px] font-semibold text-sky-300 flex items-center justify-between">
                        <span>4 Hàng ngang gợi ý (Hàng 3 - 6)</span>
                        <span className="text-[#B6A6D8]/70 font-mono tabular-nums">15s · +10đ / hàng</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {[
                          { rowNum: 3, clueNum: 1 },
                          { rowNum: 4, clueNum: 2 },
                          { rowNum: 5, clueNum: 3 },
                          { rowNum: 6, clueNum: 4 }
                        ].map(({ rowNum, clueNum }) => {
                          const clue = q.options?.[`clue${clueNum}`];
                          const ans = q.options?.[`ans${clueNum}`];
                          const ansLen = ans ? ans.replace(/\s/g, '').length : 0;
                          return (
                            <div
                              key={clueNum}
                              className="p-2.5 rounded-[4px] bg-white/[0.025] border border-white/8 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-amber-300 text-[11px]">
                                  Hàng {rowNum} · Hàng ngang {clueNum}
                                </span>
                                {ans ? (
                                  <span className="text-emerald-300 font-mono font-semibold text-[11px]">
                                    {ans} <span className="text-[#B6A6D8]/70 font-normal">({ansLen})</span>
                                  </span>
                                ) : (
                                  <span className="text-slate-500 text-[11px] italic">Trống</span>
                                )}
                              </div>
                              <p className="text-[11.5px] text-slate-300 leading-relaxed">
                                {clue || <span className="text-slate-500 italic">Chưa thiết lập gợi ý hàng ngang {clueNum}</span>}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Row 7: Center */}
                    <div className="pt-2.5 border-t border-white/8 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-purple-300">
                          Hàng 7 · Ô Trung Tâm (15s · 10đ)
                        </span>
                        {centerAns ? (
                          <span className="text-purple-200 font-mono font-semibold">
                            {centerAns} ({centerAns.replace(/\s/g, '').length})
                          </span>
                        ) : (
                          <span className="text-purple-400/60 text-[11px] italic">Chưa có đáp án</span>
                        )}
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        {centerText || <span className="text-slate-500 italic">Chưa thiết lập gợi ý Ô Trung Tâm.</span>}
                      </p>
                    </div>

                    {/* Obstacle Image */}
                    <div className="pt-2.5 border-t border-white/8 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-cyan-300 font-medium inline-flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>Ảnh gợi ý Chướng Ngại Vật</span>
                      </span>
                      {imgUrl ? (
                        <div className="flex items-center gap-2 shrink-0">
                          <img
                            src={imgUrl}
                            alt="Minh họa CNV"
                            className="w-10 h-7 object-cover rounded-[3px] border border-white/15 bg-black"
                          />
                          <span className="text-[11px] text-cyan-200 truncate max-w-[200px]">
                            {imgUrl.startsWith('data:') ? 'Ảnh đính kèm sẵn' : imgUrl}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#B6A6D8]/60 italic">Chưa có ảnh gợi ý</span>
                      )}
                    </div>
                  </div>
                );
              }

              if (isTrueFalse4) {
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-2 border-t border-white/8">
                    {['a', 'b', 'c', 'd'].map((key) => {
                      const text = q.options?.[key] || q.options?.[key.toUpperCase()];
                      if (!text) return null;
                      const correctStr = q.correct_key || '';
                      const isTrue =
                        correctStr.includes(`${key}:Đ`) ||
                        correctStr.includes(`${key}:T`) ||
                        correctStr.includes(`${key}:1`) ||
                        correctStr.includes(`${key.toUpperCase()}:Đ`);
                      const isFalse =
                        correctStr.includes(`${key}:S`) ||
                        correctStr.includes(`${key}:F`) ||
                        correctStr.includes(`${key}:0`) ||
                        correctStr.includes(`${key.toUpperCase()}:S`);
                      return (
                        <div
                          key={key}
                          className="p-2.5 rounded-[4px] border border-white/8 bg-white/[0.025] flex items-start justify-between gap-2 text-xs"
                        >
                          <div className="flex items-start gap-2">
                            <span className="font-mono font-bold text-sky-300 shrink-0">{key})</span>
                            <span className="text-slate-200 leading-relaxed font-sans">
                              <HighlightedText text={text} searchQuery={searchQuery} />
                            </span>
                          </div>
                          <span
                            className={`text-[11px] font-bold shrink-0 whitespace-nowrap ${
                              isTrue ? 'text-emerald-300' : isFalse ? 'text-rose-300' : 'text-[#B6A6D8]'
                            }`}
                          >
                            {isTrue ? 'Đúng' : isFalse ? 'Sai' : 'Đ/S'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              }

              const validOptions = Object.entries(q.options || {}).filter(
                ([k, v]) => !INTERNAL_OPTION_KEYS.has(k) && v !== '' && v !== undefined && v !== null
              );

              if (validOptions.length === 0) {
                return (
                  <div className="pt-2 border-t border-white/8 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#B6A6D8]">Hình thức: Tự luận / Trả lời ngắn</span>
                    <span className="text-emerald-300 font-semibold">
                      Đáp án: <strong className="font-mono">{q.correct_key || 'Chưa thiết lập'}</strong>
                    </span>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-2 border-t border-white/8">
                  {validOptions.map(([k, v]) => {
                    const isCorrect = q.correct_key === k || q.correct_key?.includes(k);
                    return (
                      <div
                        key={k}
                        className={`p-2.5 rounded-[4px] border flex items-start gap-2.5 transition ${
                          isCorrect
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200 font-semibold'
                            : 'bg-white/[0.025] border-white/8 text-[#E5DDF5]'
                        }`}
                      >
                        <span
                          className={`min-w-[20px] h-5 px-1.5 rounded-[3px] flex items-center justify-center font-bold text-[11px] shrink-0 font-mono ${
                            isCorrect ? 'bg-emerald-500 text-slate-950' : 'bg-white/8 text-[#E5DDF5]'
                          }`}
                        >
                          {k}
                        </span>
                        <span className="leading-relaxed mt-0.5 break-words font-sans">
                          <HighlightedText text={String(v)} searchQuery={searchQuery} />
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            {/* Explanation & Legal footer */}
            <div className="pt-2.5 border-t border-white/8 space-y-2 text-xs">
              <div className="text-slate-200 leading-relaxed break-words">
                {getQuestionRoundGroup(q) === 'VCNV' || q.round_type === 'VCNV' || q.round_format?.includes('VCNV') ? (
                  <span className="text-amber-300 font-sans font-bold mr-2 inline-block">
                    Từ khóa CNV:{' '}
                    <strong className="font-mono text-amber-200 tracking-wider text-xs">{q.correct_key || 'DEEPFAKE'}</strong>
                    {q.correct_key && (
                      <span className="font-normal font-mono tabular-nums text-amber-300/80">
                        {' '}
                        ({q.correct_key.replace(/\s/g, '').length} chữ)
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="text-emerald-400 font-sans font-bold mr-1.5">
                    Đáp án: <span className="font-mono">{q.correct_key || '—'}</span>
                  </span>
                )}
                {q.explanation && (
                  <span className="text-slate-300 font-sans">
                    — <HighlightedText text={q.explanation} searchQuery={searchQuery} />
                  </span>
                )}
              </div>

              {q.legal_reference && (
                <div className="flex items-start gap-1.5 border-l-2 border-amber-400/50 pl-2.5 text-amber-200/90 text-[11px] font-sans leading-relaxed break-words">
                  <Scale className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <HighlightedText text={q.legal_reference} searchQuery={searchQuery} />
                  </span>
                </div>
              )}

              {q.review_notes && (
                <div className="border-l-2 border-amber-400/40 pl-2.5 text-amber-200/90 text-xs space-y-0.5">
                  <span className="font-sans font-semibold text-amber-300 text-[11px]">
                    Ghi chú ({getStatusInfo(q.approval_status).label}):
                  </span>
                  <p className="italic font-sans text-amber-100/85 leading-relaxed">"{q.review_notes}"</p>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
