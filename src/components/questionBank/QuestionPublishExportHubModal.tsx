import React, { useState, useEffect } from 'react';
import {
  Printer,
  Download,
  Layers
} from 'lucide-react';
import { ResponsiveModal } from '../ui/ResponsiveModal';
import { PrintPreviewModal } from './PrintPreviewModal';
import { QuestionExportModal } from './QuestionExportModal';
import { QuestionItem } from '../../types';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap } from '../../utils/hapticUtils';

export type PublishExportTab = 'PRINT_A4' | 'EXPORT_FILES';

export interface QuestionPublishExportHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  allQuestions: QuestionItem[];
  filteredQuestions: QuestionItem[];
  selectedQuestions?: QuestionItem[];
  defaultTab?: PublishExportTab;
  filterContextLabel?: string;
  onToast?: (title: string, message: string, type: 'info' | 'success' | 'warning' | 'error') => void;
}

export const QuestionPublishExportHubModal: React.FC<QuestionPublishExportHubModalProps> = ({
  isOpen,
  onClose,
  allQuestions,
  filteredQuestions,
  selectedQuestions = [],
  defaultTab = 'PRINT_A4',
  filterContextLabel,
  onToast
}) => {
  const [activeTab, setActiveTab] = useState<PublishExportTab>(defaultTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(defaultTab);
    }
  }, [isOpen, defaultTab]);

  if (!isOpen) return null;

  const targetCount = selectedQuestions.length > 0
    ? selectedQuestions.length
    : (filteredQuestions.length || allQuestions.length);

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="7xl"
      zIndexClass="z-[9999]"
      showMobileHandle={false}
      enableFluentDrag={false}
      enablePin={false}
      panelClassName="print-modal-root sm:!max-w-[97vw] 2xl:!max-w-[1500px] h-[95dvh] sm:h-[93vh] print:!h-auto print:!max-h-none print:!w-full print:!max-w-none print:!border-none print:!shadow-none print:!bg-white print:!backdrop-blur-none"
      headerClassName="no-print bg-[#190839]"
      bodyClassName="!p-0 flex-1 flex flex-col overflow-hidden print:!overflow-visible print:!block print:!p-0 font-sans"
      title={
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <span className="font-bold text-white text-base">Trung Tâm Xuất Bản &amp; In Đề Thi</span>
          <span className="text-xs font-mono tabular-nums text-[#F7CAC9]">
            · {targetCount} câu hỏi
          </span>
        </div>
      }
      subtitle={
        <span className="text-xs text-[#B6A6D8]">
          Xem trước khổ in A4 và xuất tệp lưu trữ Word, HTML, JSON
          {filterContextLabel ? ` · ${filterContextLabel}` : ''}
        </span>
      }
      icon={
        <div className="w-8 h-8 rounded-[4px] bg-theme-accent/20 border border-theme-accent/40 flex items-center justify-center text-theme-accent">
          <Printer className="w-4 h-4" />
        </div>
      }
    >
      {/* 2-Tab Navigation Bar */}
      <div className="px-4 py-2 border-b border-white/10 bg-[#14072B] flex items-center justify-between gap-2 overflow-x-auto custom-scrollbar shrink-0 no-print">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              vibrateTap();
              soundFx.playClick();
              setActiveTab('PRINT_A4');
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-[4px] text-xs font-sans font-semibold transition cursor-pointer whitespace-nowrap shrink-0 border ${
              activeTab === 'PRINT_A4'
                ? 'bg-white/15 text-white border-white/30 shadow-sm'
                : 'bg-white/5 text-[#B6A6D8] border-white/8 hover:text-white hover:bg-white/10'
            }`}
          >
            <Printer className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>In Đề Thi &amp; Xem Trước A4</span>
          </button>

          <button
            type="button"
            onClick={() => {
              vibrateTap();
              soundFx.playClick();
              setActiveTab('EXPORT_FILES');
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-[4px] text-xs font-sans font-semibold transition cursor-pointer whitespace-nowrap shrink-0 border ${
              activeTab === 'EXPORT_FILES'
                ? 'bg-white/15 text-white border-white/30 shadow-sm'
                : 'bg-white/5 text-[#B6A6D8] border-white/8 hover:text-white hover:bg-white/10'
            }`}
          >
            <Download className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>Xuất Tệp (Word, HTML, JSON)</span>
          </button>
        </div>

        <div className="text-xs text-[#B6A6D8] font-mono tabular-nums hidden sm:flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-theme-accent" />
          <span>
            {selectedQuestions.length > 0
              ? `Đang chọn: ${selectedQuestions.length} câu`
              : `Toàn bộ: ${filteredQuestions.length || allQuestions.length} câu`}
          </span>
        </div>
      </div>

      {/* Main Tab Panels */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {activeTab === 'PRINT_A4' && (
          <PrintPreviewModal
            isOpen={true}
            isEmbeddedPanel={true}
            onClose={onClose}
            questions={filteredQuestions.length > 0 ? filteredQuestions : allQuestions}
            selectedQuestions={selectedQuestions}
            filterContextLabel={filterContextLabel}
          />
        )}

        {activeTab === 'EXPORT_FILES' && (
          <QuestionExportModal
            isOpen={true}
            isEmbeddedPanel={true}
            onClose={onClose}
            allQuestions={allQuestions}
            filteredQuestions={filteredQuestions}
            selectedQuestions={selectedQuestions}
            onOpenPrintPreview={() => setActiveTab('PRINT_A4')}
            onToast={onToast}
          />
        )}
      </div>
    </ResponsiveModal>
  );
};
