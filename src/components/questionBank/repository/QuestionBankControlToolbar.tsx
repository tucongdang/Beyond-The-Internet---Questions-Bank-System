import React from 'react';
import {
  CheckSquare,
  Grid,
  GripVertical,
  Layers,
  LayoutList,
  List,
  Lock,
  Maximize2,
  Minimize2,
  RotateCcw,
  Unlock
} from 'lucide-react';
import { BtiRoundGroupKey } from '../../../data/digitalCompetencyData';

export interface RoundReindexInfo {
  name: string;
  prefix: string;
  example: string;
  color: string;
}

export interface QuestionBankControlToolbarProps {
  viewMode: 'compact' | 'detailed' | 'heatmap';
  onSwitchViewMode: (mode: 'compact' | 'detailed' | 'heatmap') => void;
  filteredCount: number;
  totalCount: number;
  isSelectionMode: boolean;
  selectedCount: number;
  onToggleSelectionMode: () => void;
  isDragDropEnabled: boolean;
  onToggleDragDrop: () => void;
  onExpandAllCompact: () => void;
  onCollapseAllCompact: () => void;
  filterRoundGroup: BtiRoundGroupKey | 'ALL';
  roundReindexInfo: RoundReindexInfo | null;
  onReindexRound: (groupKey: string) => void;
  hasActiveFilters: boolean;
  onResetAllFilters: () => void;
}

export const QuestionBankControlToolbar: React.FC<QuestionBankControlToolbarProps> = ({
  viewMode,
  onSwitchViewMode,
  filteredCount,
  totalCount,
  isSelectionMode,
  selectedCount,
  onToggleSelectionMode,
  isDragDropEnabled,
  onToggleDragDrop,
  onExpandAllCompact,
  onCollapseAllCompact,
  filterRoundGroup,
  roundReindexInfo,
  onReindexRound,
  hasActiveFilters,
  onResetAllFilters
}) => {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[6px] bg-[#16082E] border border-white/10 text-xs">
        {/* Left side: View switcher, selection mode, compact expand/collapse */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-[4px] bg-[#0D0420]/70 p-0.5 border border-white/10">
            <button
              type="button"
              onClick={() => onSwitchViewMode('compact')}
              className={`px-2.5 py-1 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'compact'
                  ? 'bg-[#F7CAC9] text-[#190839]'
                  : 'text-[#B6A6D8] hover:text-white hover:bg-white/5'
              }`}
              title="Bảng Rút Gọn (Alt + V)"
            >
              <List className="w-3.5 h-3.5 shrink-0" />
              <span>Bảng Gọn</span>
            </button>

            <button
              type="button"
              onClick={() => onSwitchViewMode('detailed')}
              className={`px-2.5 py-1 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'detailed'
                  ? 'bg-[#F7CAC9] text-[#190839]'
                  : 'text-[#B6A6D8] hover:text-white hover:bg-white/5'
              }`}
              title="Chế độ Thẻ Chi Tiết (Alt + V)"
            >
              <LayoutList className="w-3.5 h-3.5 shrink-0" />
              <span>Thẻ Chi Tiết</span>
            </button>

            <button
              type="button"
              onClick={() => onSwitchViewMode('heatmap')}
              className={`px-2.5 py-1 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'heatmap'
                  ? 'bg-amber-400 text-[#190839]'
                  : 'text-[#B6A6D8] hover:text-amber-200 hover:bg-white/5'
              }`}
              title="Ma Trận Độ Phủ Heatmap 2D (Alt + H)"
            >
              <Grid className="w-3.5 h-3.5 shrink-0" />
              <span>Heatmap 2D</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleSelectionMode}
            className={`px-2.5 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border whitespace-nowrap shrink-0 ${
              isSelectionMode
                ? 'bg-theme-accent/20 text-theme-accent border-theme-accent/50'
                : 'bg-white/[0.03] hover:bg-white/[0.08] text-[#B6A6D8] hover:text-white border-white/10'
            }`}
            title="Bật/Tắt chế độ chọn nhiều câu hỏi"
          >
            <CheckSquare className="w-3.5 h-3.5 shrink-0 text-[#F7CAC9]" />
            <span>
              {isSelectionMode ? (
                <>
                  Chọn (<span className="font-mono tabular-nums">{selectedCount}</span>)
                </>
              ) : (
                'Chọn nhiều'
              )}
            </span>
          </button>

          {viewMode === 'compact' && filteredCount > 0 && (
            <div className="flex items-center gap-1 border-l border-white/10 pl-2">
              <button
                type="button"
                onClick={onExpandAllCompact}
                className="px-2 py-1 rounded-[4px] bg-white/[0.03] hover:bg-white/10 text-[#B6A6D8] hover:text-white text-[11px] flex items-center gap-1 transition cursor-pointer whitespace-nowrap shrink-0"
                title="Mở rộng tất cả dòng"
              >
                <Maximize2 className="w-3 h-3 text-[#F7CAC9] shrink-0" />
                <span className="hidden md:inline">Mở rộng</span>
              </button>
              <button
                type="button"
                onClick={onCollapseAllCompact}
                className="px-2 py-1 rounded-[4px] bg-white/[0.03] hover:bg-white/10 text-[#B6A6D8] hover:text-white text-[11px] flex items-center gap-1 transition cursor-pointer whitespace-nowrap shrink-0"
                title="Thu gọn tất cả dòng"
              >
                <Minimize2 className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="hidden md:inline">Thu gọn</span>
              </button>
            </div>
          )}
        </div>

        {/* Right side: Result count, Drag/Drop toggle, Reindex, Reset */}
        <div className="flex items-center gap-2 flex-wrap ml-auto">
          <span className="text-xs font-mono tabular-nums text-[#B6A6D8]/85">
            <strong className="text-white">{filteredCount}</strong>/{totalCount} câu
          </span>

          <button
            type="button"
            onClick={onToggleDragDrop}
            className={`px-2 py-1 rounded-[4px] text-xs font-medium flex items-center gap-1 transition cursor-pointer border whitespace-nowrap shrink-0 ${
              isDragDropEnabled
                ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                : 'bg-white/[0.03] hover:bg-white/10 text-[#B6A6D8] hover:text-white border-white/10'
            }`}
            title={isDragDropEnabled ? 'Kéo thả đang BẬT: Nhấn để Khóa' : 'Mở khóa kéo thả để sắp xếp thứ tự'}
          >
            {isDragDropEnabled ? (
              <Unlock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-[#B6A6D8]/70 shrink-0" />
            )}
            <span className="hidden sm:inline">{isDragDropEnabled ? 'Đang mở kéo thả' : 'Sắp xếp'}</span>
          </button>

          {filterRoundGroup !== 'ALL' && roundReindexInfo && (
            <button
              type="button"
              onClick={() => onReindexRound(filterRoundGroup)}
              className={`px-2.5 py-1 border rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${roundReindexInfo.color}`}
              title={`Đánh lại mã (${roundReindexInfo.example})`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Đánh lại mã</span>
            </button>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetAllFilters}
              className="px-2.5 py-1 rounded-[4px] bg-white/[0.04] hover:bg-white/10 text-[#E5DDF5] hover:text-white border border-white/10 text-xs flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
              title="Xóa tất cả bộ lọc hiện tại"
            >
              <RotateCcw className="w-3 h-3 text-amber-400 shrink-0" />
              <span className="hidden sm:inline">Đặt lại</span>
            </button>
          )}
        </div>
      </div>

      {/* Drag and Drop Active Banner */}
      {isDragDropEnabled && (
        <div className="px-4 py-2.5 rounded-[6px] bg-amber-500/12 border border-amber-500/35 flex items-center justify-between gap-3 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <Unlock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Đang mở khóa kéo thả:</strong> Giữ biểu tượng{' '}
              <GripVertical className="inline w-3.5 h-3.5 text-amber-400 -mt-0.5" /> để đổi thứ tự tùy chỉnh.
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleDragDrop}
            className="px-2.5 py-1 rounded-[4px] bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer transition whitespace-nowrap"
          >
            <Lock className="w-3 h-3 text-slate-950 shrink-0" />
            <span>Khóa lại</span>
          </button>
        </div>
      )}
    </>
  );
};
