import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  Edit3,
  GripVertical,
  History,
  Layers,
  MoreHorizontal,
  PlayCircle,
  Scale,
  ShieldCheck,
  Tag
} from 'lucide-react';
import { QuestionItem } from '../../../types';
import {
  BtiRoundGroupKey,
  DIGITAL_COMPETENCY_DOMAINS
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

export interface QuestionCompactTableViewProps {
  questions: QuestionItem[];
  selectedIds: Set<string>;
  expandedCompactIds: Set<string>;
  isSelectionMode: boolean;
  isDragDropEnabled: boolean;
  draggedId: string | null;
  dragOverId: string | null;
  copiedId: string | null;
  searchQuery: string;
  selectedTags: string[];
  getQuestionRoundGroup: (q: QuestionItem) => BtiRoundGroupKey;
  onSelectAllVisible: () => void;
  onToggleSelect: (id: string) => void;
  onToggleExpandCompact: (id: string) => void;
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
}

export const QuestionCompactTableView: React.FC<QuestionCompactTableViewProps> = ({
  questions,
  selectedIds,
  expandedCompactIds,
  isSelectionMode,
  isDragDropEnabled,
  draggedId,
  dragOverId,
  copiedId,
  searchQuery,
  selectedTags,
  getQuestionRoundGroup,
  onSelectAllVisible,
  onToggleSelect,
  onToggleExpandCompact,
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
  onOpenHistory
}) => {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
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
    <div ref={menuContainerRef} className="overflow-visible rounded-[6px] bg-[#16082E] border border-white/10">
      {/* Table Header */}
      <div className="bg-[#1B0B38] border-b border-white/10 px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#B6A6D8]/85 grid grid-cols-12 gap-2 items-center select-none sticky top-0 z-10 rounded-t-[6px]">
        <div className="col-span-3 sm:col-span-2 md:col-span-2 flex items-center gap-2">
          <input
            type="checkbox"
            checked={selectedIds.size === questions.length && questions.length > 0}
            onChange={onSelectAllVisible}
            className="w-3.5 h-3.5 rounded-[4px] bg-[#190839] border-white/25 text-[#F7CAC9] accent-[#F7CAC9] focus:ring-0 cursor-pointer"
            title="Chọn tất cả câu hỏi trong danh sách lọc"
            data-testid="compact-select-all-checkbox"
            aria-label="Chọn tất cả câu hỏi trong danh sách"
          />
          <span>Mã câu</span>
        </div>
        <div className="col-span-2 hidden md:block">Phần thi</div>
        <div className="col-span-2 hidden lg:block">Miền &amp; Mức độ</div>
        <div className="col-span-9 sm:col-span-6 md:col-span-5 lg:col-span-3">Nội dung câu hỏi</div>
        <div className="col-span-2 hidden sm:block text-center">Đáp án</div>
        <div className="col-span-1 hidden xl:block text-center">Trạng thái</div>
        <div className="col-span-3 sm:col-span-2 md:col-span-1 text-right pr-1">Thao tác</div>
      </div>

      {/* Table Body */}
      <div className="divide-y divide-white/5">
        {questions.map((q, idx) => {
          const isSelected = selectedIds.has(q.id);
          const isExpanded = expandedCompactIds.has(q.id);
          const roundGrp = getQuestionRoundGroup(q);
          const isVcnv =
            roundGrp === 'VCNV' ||
            q.round_type === 'VCNV' ||
            Boolean(q.round_format?.includes('VCNV')) ||
            Boolean(q.options && ('clue1' in q.options || 'obstacleImage' in q.options));
          const isTrueFalse4 = q.round_type === 'TRUE_FALSE_4' || q.round_format === 'BGD_TRUE_FALSE_4';

          return (
            <div
              key={q.id}
              draggable={isDragDropEnabled}
              onDragStart={(e) => onDragStart(e, q.id)}
              onDragOver={(e) => onDragOver(e, q.id)}
              onDragLeave={(e) => onDragLeave(e, q.id)}
              onDrop={(e) => onDrop(e, q.id)}
              className={`transition-colors duration-150 ${
                isDragDropEnabled ? 'cursor-grab active:cursor-grabbing' : ''
              } ${
                isSelected
                  ? 'bg-[#3E1D74]/45 ring-1 ring-inset ring-[#F7CAC9]/40'
                  : idx % 2 === 0
                    ? 'bg-transparent hover:bg-[#241148]/70'
                    : 'bg-white/[0.015] hover:bg-[#241148]/70'
              } ${dragOverId === q.id ? 'border-y-2 border-fuchsia-400 opacity-80 bg-fuchsia-950/30' : ''} ${
                draggedId === q.id ? 'opacity-30' : ''
              }`}
            >
              {/* Compact Row */}
              <div
                onClick={() => {
                  if (isSelectionMode) {
                    onToggleSelect(q.id);
                  } else {
                    onToggleExpandCompact(q.id);
                  }
                }}
                className={`px-3 py-2 text-xs grid grid-cols-12 gap-2 items-center cursor-pointer select-none group transition-colors ${
                  isSelectionMode && isSelected ? 'bg-[#3E1D74]/70 ring-1 ring-theme-accent/50' : ''
                }`}
              >
                {/* Drag Handle + Checkbox + Caret + ID */}
                <div
                  className="col-span-3 sm:col-span-2 md:col-span-2 flex items-center gap-1.5 font-mono"
                  onClick={(e) => e.stopPropagation()}
                >
                  {isDragDropEnabled && (
                    <span
                      className="text-amber-400 hover:text-amber-300 cursor-grab active:cursor-grabbing shrink-0"
                      title="Kéo thả để sắp xếp"
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleSelect(q.id)}
                    className={`rounded-[3px] bg-[#190839] border-theme-accent/40 text-theme-accent accent-theme-accent focus:ring-0 cursor-pointer shrink-0 transition-transform ${
                      isSelectionMode ? 'w-4 h-4 ring-1 ring-theme-accent/70' : 'w-3.5 h-3.5'
                    }`}
                    data-testid={`compact-checkbox-${q.id}`}
                    aria-label={`Chọn câu hỏi ${q.id}`}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleExpandCompact(q.id);
                    }}
                    className="p-0.5 text-slate-400 hover:text-theme-accent transition cursor-pointer shrink-0"
                    title={isExpanded ? 'Thu gọn' : 'Xem chi tiết câu hỏi'}
                  >
                    <ChevronRight
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isExpanded ? 'rotate-90 text-theme-accent' : 'text-slate-400'
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onCopyId(q.id, e)}
                    className="font-bold text-theme-accent hover:text-white hover:underline text-[11px] truncate flex items-center gap-1 cursor-pointer"
                    title="Bấm để sao chép mã câu hỏi"
                  >
                    <span className="truncate">{q.id}</span>
                    {copiedId === q.id ? (
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                    ) : (
                      <Copy className="w-2.5 h-2.5 text-slate-500 opacity-0 group-hover:opacity-100 transition shrink-0" />
                    )}
                  </button>
                </div>

                {/* Round / Format */}
                <div className="col-span-2 hidden md:flex items-center gap-1.5 truncate">
                  <span
                    className={`text-[11px] font-sans font-medium truncate ${
                      isVcnv
                        ? 'text-amber-300'
                        : q.id.startsWith('KD')
                          ? 'text-sky-300'
                          : q.id.startsWith('TT')
                            ? 'text-purple-300'
                            : q.id.startsWith('VD')
                              ? 'text-rose-300'
                              : 'text-theme-accent'
                    }`}
                  >
                    {q.round_name || q.stage || 'BTI 2026'}
                  </span>
                </div>

                {/* Domain & Level */}
                <div className="col-span-2 hidden lg:flex items-center gap-1.5 text-[11px] font-sans text-[#B6A6D8] truncate">
                  <DifficultyBadgeAndMeter
                    level={q.cognitive_level}
                    showMeter={false}
                    showTierRange={false}
                    size="xs"
                    interactive={true}
                    onClick={() => onFilterLevel(q.cognitive_level || 'THONG_HIEU')}
                    tooltipText={`Mức độ: ${q.cognitive_level || 'THONG_HIEU'}. Bấm để lọc.`}
                  />
                  <span className="text-white/25" aria-hidden="true">·</span>
                  <span className="truncate text-[#B6A6D8]/80 text-[11px]" title={q.digital_competency_domain}>
                    {q.digital_competency_domain
                      ? DIGITAL_COMPETENCY_DOMAINS[q.digital_competency_domain]?.code || q.digital_competency_domain
                      : 'NL Số'}
                  </span>
                </div>

                {/* Question Text */}
                <div className="col-span-9 sm:col-span-6 md:col-span-5 lg:col-span-3 pr-2">
                  <p className="text-slate-100 font-medium text-xs truncate leading-snug group-hover:text-white" title={q.question_text}>
                    <HighlightedText text={q.question_text} searchQuery={searchQuery} />
                  </p>
                </div>

                {/* Correct Key (Unboxed clean monospace) */}
                <div className="col-span-2 hidden sm:flex items-center justify-center font-mono">
                  <span
                    className="text-emerald-300 font-bold text-xs truncate max-w-[130px]"
                    title={q.correct_key}
                  >
                    {isVcnv ? q.correct_key || 'VCNV' : q.correct_key || '—'}
                  </span>
                </div>

                {/* Status (Clean clickable text) */}
                <div className="col-span-1 hidden xl:flex items-center justify-center font-sans">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenQuickReview(q);
                    }}
                    className={`text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:underline transition ${
                      getStatusInfo(q.approval_status).colorClass
                    }`}
                    title={`Trạng thái: ${getStatusInfo(q.approval_status).label}. Nhấp để Review nhanh`}
                  >
                    {getStatusInfo(q.approval_status).label}
                  </button>
                </div>

                {/* Actions: 2 primary + Overflow menu */}
                <div
                  className="col-span-3 sm:col-span-2 md:col-span-1 flex items-center justify-end gap-0.5 relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onOpenPreview(q)}
                    className="p-1.5 text-[#B6A6D8] hover:text-emerald-300 hover:bg-emerald-950/40 rounded-[4px] transition cursor-pointer shrink-0"
                    title="Xem trước & thử nghiệm câu hỏi"
                  >
                    <PlayCircle className="w-3.5 h-3.5 text-emerald-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditQuestion(q)}
                    className="p-1.5 text-[#B6A6D8] hover:text-theme-accent hover:bg-white/10 rounded-[4px] transition cursor-pointer shrink-0"
                    title="Chỉnh sửa câu hỏi"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenMenuId((prev) => (prev === q.id ? null : q.id))}
                    className={`p-1.5 rounded-[4px] transition cursor-pointer shrink-0 ${
                      openMenuId === q.id
                        ? 'bg-white/15 text-white'
                        : 'text-[#B6A6D8] hover:text-white hover:bg-white/10'
                    }`}
                    title="Thêm thao tác AI & kiểm duyệt"
                    aria-expanded={openMenuId === q.id}
                  >
                    <MoreHorizontal className="w-3.5 h-3.5" />
                  </button>

                  {openMenuId === q.id && (
                    <div className="absolute right-0 top-full mt-1 w-48 py-1 bg-[#15082E] border border-white/15 rounded-[6px] shadow-2xl shadow-black/80 z-[60] text-xs font-sans">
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

              {/* Accordion Expanded Preview (Flat Single-Elevation Layout) */}
              {isExpanded && (
                <div className="p-4 sm:p-5 bg-[#0D0420]/55 border-t border-white/10 space-y-4">
                  {/* Question Header + Actions */}
                  <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-sans text-[#B6A6D8]">
                        <span className="text-theme-accent font-mono font-bold">{q.id}</span>
                        <span className="text-white/25" aria-hidden="true">·</span>
                        <span>{q.stage || 'BTI 2026'}</span>
                        {q.round_name && (
                          <>
                            <span className="text-white/25" aria-hidden="true">·</span>
                            <span>{q.round_name}</span>
                          </>
                        )}
                        <span className="text-white/25" aria-hidden="true">·</span>
                        <DifficultyBadgeAndMeter level={q.cognitive_level} showMeter={false} showTierRange={false} size="xs" />
                      </div>
                      <p className="text-white font-sans font-medium text-xs sm:text-sm leading-relaxed">
                        <HighlightedText text={q.question_text} searchQuery={searchQuery} />
                      </p>

                      {q.tags && q.tags.length > 0 && (
                        <div className="flex items-center gap-x-3 gap-y-1 flex-wrap pt-0.5 text-[11px]">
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
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onOpenAiAudit(q)}
                        className="fluent-btn-secondary px-2.5 py-1.5 rounded-[4px] text-amber-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Scale className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>Thẩm định AI</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenQuickReview(q)}
                        className="fluent-btn-secondary px-2.5 py-1.5 rounded-[4px] text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>Review</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenPreview(q)}
                        className="fluent-btn-secondary px-2.5 py-1.5 rounded-[4px] text-emerald-300 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Xem trước</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditQuestion(q)}
                        className="fluent-btn-primary px-3 py-1.5 rounded-[4px] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5 shrink-0" />
                        <span>Sửa</span>
                      </button>
                    </div>
                  </div>

                  {/* Options / VCNV / True-False */}
                  {(() => {
                    if (isVcnv) {
                      const kw = (q.correct_key || q.options?.riskAnswer || q.options?.centerAnswer || 'DEEPFAKE').toUpperCase();
                      const kwLen = kw.replace(/\s/g, '').length;
                      const rQ = q.options?.riskQuestion;
                      const rA = q.options?.riskAnswer;
                      const centerText = q.options?.centerText;
                      const centerAns = q.options?.centerAnswer;

                      return (
                        <div className="space-y-3 pt-2 border-t border-white/8 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-amber-200 flex items-center gap-1.5">
                              <Layers className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <span>VCNV 7 hàng BTI 2026</span>
                            </span>
                            <span className="text-[#B6A6D8]">
                              Từ khóa: <strong className="font-mono text-amber-300">{kw}</strong>{' '}
                              <span className="font-mono text-amber-400/80 tabular-nums">({kwLen} chữ)</span>
                            </span>
                          </div>

                          <div className="pt-2 border-t border-white/8 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-rose-300">Hàng 2 · Ô Mạo Hiểm (+120đ / -50%)</span>
                              {rA && <span className="font-mono font-semibold text-rose-200">{rA}</span>}
                            </div>
                            <p className="text-slate-300 leading-relaxed">
                              {rQ || <span className="text-slate-500 italic">Chưa thiết lập Ô mạo hiểm</span>}
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                            {[1, 2, 3, 4].map((cNum) => {
                              const clue = q.options?.[`clue${cNum}`];
                              const ans = q.options?.[`ans${cNum}`];
                              return (
                                <div
                                  key={cNum}
                                  className="p-2.5 rounded-[4px] bg-white/[0.025] border border-white/8 space-y-1"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-amber-300 text-[11px]">Hàng ngang {cNum}</span>
                                    {ans && <span className="font-mono font-bold text-emerald-300 text-[11px]">{ans}</span>}
                                  </div>
                                  <p className="text-slate-300 text-[11.5px] leading-relaxed">
                                    {clue || <span className="text-slate-500 italic">Chưa có câu hỏi</span>}
                                  </p>
                                </div>
                              );
                            })}
                          </div>

                          <div className="pt-2 border-t border-white/8 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-purple-300">Hàng 7 · Ô Trung Tâm</span>
                              {centerAns && <span className="font-mono font-semibold text-purple-200">{centerAns}</span>}
                            </div>
                            <p className="text-slate-300 leading-relaxed">
                              {centerText || <span className="text-slate-500 italic">Chưa có gợi ý trung tâm</span>}
                            </p>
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
                                className="p-2.5 rounded-[4px] border border-white/10 bg-white/[0.025] flex items-start justify-between gap-2"
                              >
                                <div className="flex items-start gap-2">
                                  <span className="font-mono font-bold text-sky-300 shrink-0">{key})</span>
                                  <span className="text-slate-200 font-sans">{text}</span>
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

                  {/* Footer with full explanation & legal citation */}
                  <div className="pt-2.5 border-t border-white/8 space-y-2 text-xs">
                    <div className="text-slate-200 leading-relaxed break-words">
                      <span className="text-emerald-400 font-sans font-bold mr-1.5">
                        Đáp án: <span className="font-mono">{q.correct_key || '—'}</span>
                      </span>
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
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
