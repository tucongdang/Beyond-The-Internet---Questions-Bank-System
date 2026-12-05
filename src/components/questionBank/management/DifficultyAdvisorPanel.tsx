import React, { useState, useMemo, useEffect } from 'react';
import {
  Sparkles,
  CheckCircle2,
  RefreshCw,
  Check,
  ChevronRight,
  CheckSquare,
  Square,
  Search,
  X
} from 'lucide-react';
import { QuestionItem } from '../../../types';
import { DIFFICULTY_CONFIGS } from '../DifficultyBadgeAndMeter';
import { difficultySuggestionService, BatchDifficultyAnalysisSummary } from '../../../services/difficultySuggestionService';
import { soundFx } from '../../../services/audioEffects';
import { vibrateTap, vibrateSuccess } from '../../../utils/hapticUtils';

interface DifficultyAdvisorPanelProps {
  questions: QuestionItem[];
  onApplyComplete?: (count: number) => void;
}

export const DifficultyAdvisorPanel: React.FC<DifficultyAdvisorPanelProps> = ({
  questions,
  onApplyComplete
}) => {
  const [onlyUnverified, setOnlyUnverified] = useState<boolean>(true);
  const [filterDifference, setFilterDifference] = useState<'ALL' | 'ONLY_CHANGES'>('ONLY_CHANGES');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  const analysisSummary: BatchDifficultyAnalysisSummary = useMemo(() => {
    return difficultySuggestionService.analyzeBatchQuestions(questions, onlyUnverified);
  }, [questions, onlyUnverified]);

  useEffect(() => {
    const diffIds = new Set<string>();
    analysisSummary.items.forEach((item) => {
      if (item.currentLevel !== item.suggestedLevel) {
        diffIds.add(item.questionId);
      }
    });
    setSelectedIds(diffIds);
  }, [analysisSummary]);

  const displayedItems = analysisSummary.items.filter((item) => {
    if (filterDifference === 'ONLY_CHANGES' && item.currentLevel === item.suggestedLevel) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.questionText.toLowerCase().includes(q) ||
        item.reasoning.toLowerCase().includes(q) ||
        item.questionId.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const toggleSelect = (id: string) => {
    vibrateTap();
    soundFx.playClick();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    vibrateTap();
    soundFx.playClick();
    if (selectedIds.size === displayedItems.length && displayedItems.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(displayedItems.map((i) => i.questionId)));
    }
  };

  const handleApplySelected = () => {
    if (selectedIds.size === 0) return;
    vibrateTap();
    soundFx.playClick();
    setIsApplying(true);

    setTimeout(() => {
      const updates = analysisSummary.items
        .filter((item) => selectedIds.has(item.questionId))
        .map((item) => ({
          questionId: item.questionId,
          suggestedLevel: item.suggestedLevel
        }));

      const result = difficultySuggestionService.applyBatchSuggestions(updates);
      setIsApplying(false);
      soundFx.playSuccess();
      vibrateSuccess();
      setAppliedBanner(`Đã chuẩn hóa mức độ nhận thức cho ${result.updatedCount} câu hỏi.`);
      setTimeout(() => setAppliedBanner(null), 5000);
      onApplyComplete?.(result.updatedCount);
    }, 350);
  };

  return (
    <div className="space-y-5 font-sans">
      {appliedBanner && (
        <div className="p-3.5 rounded-[4px] bg-emerald-950/90 border border-emerald-500/40 text-emerald-100 flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{appliedBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setAppliedBanner(null)}
            className="p-1 text-emerald-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3.5 rounded-[4px] bg-[#190839] border border-white/12 space-y-1">
          <span className="text-[11px] text-[#B6A6D8] block">Tổng câu phân tích</span>
          <span className="text-xl font-bold font-mono tabular-nums text-white">{analysisSummary.totalAnalyzed} câu</span>
        </div>

        <div className="p-3.5 rounded-[4px] bg-[#190839] border border-amber-400/30 space-y-1">
          <span className="text-[11px] text-amber-300 block">Đề xuất điều chỉnh</span>
          <span className="text-xl font-bold font-mono tabular-nums text-amber-300">
            {analysisSummary.totalWithSuggestedChange} câu
          </span>
        </div>

        <div className="p-3.5 rounded-[4px] bg-[#190839] border border-white/12 space-y-1">
          <span className="text-[11px] text-[#B6A6D8] block">Độ phức tạp trung bình</span>
          <span className="text-xl font-bold font-mono tabular-nums text-white">
            {analysisSummary.averageComplexity} / 4.0
          </span>
        </div>

        <div className="p-3.5 rounded-[4px] bg-[#190839] border border-emerald-400/30 space-y-1">
          <span className="text-[11px] text-emerald-300 block">Đang chọn áp dụng</span>
          <span className="text-xl font-bold font-mono tabular-nums text-emerald-300">{selectedIds.size} câu</span>
        </div>
      </div>

      {/* Filter & Action Toolbar */}
      <div className="p-3.5 bg-[#190839] border border-white/12 rounded-[6px] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="inline-flex rounded-[4px] bg-[#0D0420] p-0.5 border border-white/12">
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                setFilterDifference('ONLY_CHANGES');
              }}
              className={`px-3 py-1.5 rounded-[3px] text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                filterDifference === 'ONLY_CHANGES'
                  ? 'bg-theme-accent text-[#190839]'
                  : 'text-[#B6A6D8] hover:text-white'
              }`}
            >
              Có đề xuất (<span className="font-mono tabular-nums">{analysisSummary.totalWithSuggestedChange}</span>)
            </button>
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                setFilterDifference('ALL');
              }}
              className={`px-3 py-1.5 rounded-[3px] text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                filterDifference === 'ALL'
                  ? 'bg-theme-accent text-[#190839]'
                  : 'text-[#B6A6D8] hover:text-white'
              }`}
            >
              Tất cả (<span className="font-mono tabular-nums">{analysisSummary.totalAnalyzed}</span>)
            </button>
          </div>

          <label className="flex items-center gap-1.5 text-xs text-[#E5DBF7] cursor-pointer ml-1">
            <input
              type="checkbox"
              checked={onlyUnverified}
              onChange={(e) => setOnlyUnverified(e.target.checked)}
              className="rounded border-white/25 accent-theme-accent cursor-pointer"
            />
            <span>Chỉ duyệt câu nháp / chờ duyệt</span>
          </label>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative w-52 sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#B6A6D8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Lọc nội dung hoặc mã câu..."
              className="w-full fluent-input pl-9 pr-3 py-1.5 text-xs"
            />
          </div>

          <button
            type="button"
            onClick={toggleSelectAll}
            className="fluent-btn-secondary px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {selectedIds.size === displayedItems.length && displayedItems.length > 0 ? (
              <CheckSquare className="w-3.5 h-3.5 text-theme-accent" />
            ) : (
              <Square className="w-3.5 h-3.5" />
            )}
            <span>{selectedIds.size === displayedItems.length && displayedItems.length > 0 ? 'Bỏ chọn hết' : 'Chọn tất cả'}</span>
          </button>

          <button
            type="button"
            onClick={handleApplySelected}
            disabled={selectedIds.size === 0 || isApplying}
            className="fluent-btn-primary px-4 py-1.5 rounded-[4px] font-bold text-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
          >
            {isApplying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            <span>
              {isApplying ? 'Đang cập nhật...' : `Áp dụng (${selectedIds.size} câu)`}
            </span>
          </button>
        </div>
      </div>

      {/* Recommendations List */}
      <div className="space-y-2.5">
        {displayedItems.length === 0 ? (
          <div className="p-10 text-center bg-[#190839]/70 border border-dashed border-white/15 rounded-[6px] text-[#B6A6D8] space-y-2">
            <CheckCircle2 className="w-9 h-9 text-emerald-400 mx-auto" />
            <p className="font-bold text-sm text-white">Tất cả câu hỏi đều đã chuẩn hóa đúng mức độ nhận thức!</p>
            <p className="text-xs">Không có đề xuất thay đổi nào cần cập nhật theo bộ lọc hiện tại.</p>
          </div>
        ) : (
          displayedItems.map((item, idx) => {
            const isSelected = selectedIds.has(item.questionId);
            const isDifferent = item.currentLevel !== item.suggestedLevel;
            const currentCfg = DIFFICULTY_CONFIGS[item.currentLevel];
            const suggestedCfg = DIFFICULTY_CONFIGS[item.suggestedLevel];

            return (
              <div
                key={item.questionId}
                onClick={() => toggleSelect(item.questionId)}
                className={`p-4 rounded-[6px] border transition cursor-pointer text-xs space-y-2.5 ${
                  isSelected
                    ? 'bg-[#210D44] border-theme-accent/60'
                    : 'bg-[#190839] border-white/12 hover:border-white/25'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <div className="pt-0.5">
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-theme-accent shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[#B6A6D8] shrink-0" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="text-[11px] font-mono tabular-nums text-[#B6A6D8] font-semibold">
                        #{idx + 1} · {item.questionId}
                      </div>
                      <p className="text-[13px] text-white font-medium leading-snug">{item.questionText}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-[4px] text-[10.5px] font-bold ${currentCfg.bgBadge} ${currentCfg.textColor} border ${currentCfg.borderBadge}`}
                    >
                      {currentCfg.label}
                    </span>
                    {isDifferent && (
                      <>
                        <ChevronRight className="w-3.5 h-3.5 text-amber-300" />
                        <span
                          className={`px-2 py-0.5 rounded-[4px] text-[10.5px] font-bold ${suggestedCfg.bgBadge} ${suggestedCfg.textColor} border ${suggestedCfg.borderBadge}`}
                        >
                          {suggestedCfg.label}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#B6A6D8]">
                  <div className="flex items-center gap-1.5 text-amber-200/90">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>{item.reasoning}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 text-[11px]">
                    <span>
                      Độ phức tạp: <strong className="font-mono tabular-nums text-white">{item.complexityIndex}/4.0</strong>
                    </span>
                    <span>·</span>
                    <span className="text-emerald-300">
                      Tin cậy: <strong className="font-mono tabular-nums">{item.confidenceScore}%</strong>
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
