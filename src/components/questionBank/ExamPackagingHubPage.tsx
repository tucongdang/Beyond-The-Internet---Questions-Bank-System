import React, { useEffect, useState } from 'react';
import {
  Dices,
  Download,
  FileText,
  Layers,
  Lock,
  PlayCircle,
  Printer
} from 'lucide-react';
import { GeneratedExam, PackagingSubTab, QuestionItem } from '../../types';
import { MockExamGeneratorPanel } from './management/MockExamGeneratorPanel';
import { BankOperationsPage } from './BankOperationsPage';
import { PrintPreviewModal } from './PrintPreviewModal';
import { QuestionExportModal } from './QuestionExportModal';
import { PracticeExamView } from './PracticeExamView';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap } from '../../utils/hapticUtils';

type UnifiedExportFormatTab = 'WORD_STUDIO' | 'PRINT_A4' | 'EXPORT_FILES';

interface ExamPackagingHubPageProps {
  defaultSubTab?: PackagingSubTab;
  subTabTriggerNonce?: number;
  onSubTabChange?: (tab: PackagingSubTab) => void;
  questions: QuestionItem[];
  filteredQuestions?: QuestionItem[];
  selectedQuestions?: QuestionItem[];
  filteredCount: number;
  selectedCount: number;
  onOpenPublishHub?: (tab: 'PRINT_A4' | 'EXPORT_FILES') => void;
  onQuestionsUpdated?: () => void;
  onExamCreated?: (exam: GeneratedExam) => void;
  onNavigateToAutopilot?: (prefillPrompt?: string) => void;
  onExitPractice?: () => void;
  onShowToast?: (
    title: string,
    message: string,
    type?: 'success' | 'error' | 'warning' | 'info'
  ) => void;
}

const PACKAGING_TABS: ReadonlyArray<{
  key: PackagingSubTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'EXAM_GENERATOR', label: 'Tạo Bộ Đề Ma Trận', icon: Dices },
  { key: 'EXPORT_PRINT', label: 'Xuất Bản & In A4', icon: Download },
  { key: 'SEAL_VAULT', label: 'Niêm Phong SHA-256', icon: Lock },
  { key: 'LIFECYCLE_RESERVE', label: 'Cách Ly & Dự Phòng', icon: Layers },
  { key: 'PRACTICE', label: 'Thi Thử BTI 2026', icon: PlayCircle }
];

export const ExamPackagingHubPage: React.FC<ExamPackagingHubPageProps> = ({
  defaultSubTab = 'EXAM_GENERATOR',
  subTabTriggerNonce = 0,
  onSubTabChange,
  questions,
  filteredQuestions,
  selectedQuestions = [],
  filteredCount,
  selectedCount,
  onQuestionsUpdated,
  onExamCreated,
  onNavigateToAutopilot,
  onExitPractice,
  onShowToast
}) => {
  const [activeSubTab, setActiveSubTab] = useState<PackagingSubTab>(defaultSubTab);
  const [exportFormatMode, setExportFormatMode] = useState<UnifiedExportFormatTab>('WORD_STUDIO');
  const [opsTriggerNonce, setOpsTriggerNonce] = useState<number>(0);

  useEffect(() => {
    setActiveSubTab(defaultSubTab);
    setOpsTriggerNonce((prev) => prev + 1);
  }, [defaultSubTab, subTabTriggerNonce]);

  const handleSelectSubTab = (tab: PackagingSubTab) => {
    vibrateTap();
    soundFx.playClick();
    setActiveSubTab(tab);
    setOpsTriggerNonce((prev) => prev + 1);
    onSubTabChange?.(tab);
  };

  const activeFilteredList =
    filteredQuestions && filteredQuestions.length > 0 ? filteredQuestions : questions;
  const activeCount = selectedCount > 0 ? selectedCount : (filteredCount || questions.length);

  return (
    <div className="space-y-5 font-sans animate-fadeIn">
      {/* Unified Workflow Header Bar */}
      <div className="pb-2 border-b border-white/10">
        <div
          role="tablist"
          aria-label="Phân khu Đóng gói và Thi thử"
          className="flex items-center gap-1 overflow-x-auto custom-scrollbar"
        >
          {PACKAGING_TABS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSubTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectSubTab(item.key)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-[4px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                    : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Mock Exam Generator */}
      {activeSubTab === 'EXAM_GENERATOR' && (
        <MockExamGeneratorPanel
          onExamCreated={(exam) => {
            onExamCreated?.(exam);
            onShowToast?.(
              'Đã tạo đề thi thử AI thành công',
              `Bộ đề "${exam.title}" (${exam.totalQuestions} câu) đã được tạo với tỷ lệ phân hóa cân bằng.`,
              'success'
            );
          }}
        />
      )}

      {/* 2. Unified Export & Print A4 Flow (Inline Single-Surface) */}
      {activeSubTab === 'EXPORT_PRINT' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <div className="flex items-center gap-1 p-1 rounded-[4px] bg-[#16082E] border border-white/10 overflow-x-auto custom-scrollbar">
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  setExportFormatMode('WORD_STUDIO');
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  exportFormatMode === 'WORD_STUDIO'
                    ? 'bg-white/12 text-white'
                    : 'text-[#B6A6D8] hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>Soạn &amp; Xuất Word (.doc)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  setExportFormatMode('PRINT_A4');
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  exportFormatMode === 'PRINT_A4'
                    ? 'bg-white/12 text-white'
                    : 'text-[#B6A6D8] hover:text-white'
                }`}
              >
                <Printer className="w-3.5 h-3.5 text-[#F7CAC9] shrink-0" />
                <span>In Khổ A4</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  setExportFormatMode('EXPORT_FILES');
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  exportFormatMode === 'EXPORT_FILES'
                    ? 'bg-white/12 text-white'
                    : 'text-[#B6A6D8] hover:text-white'
                }`}
              >
                <Download className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span>Xuất PDF / JSON / HTML</span>
              </button>
            </div>

            <span className="text-xs text-[#B6A6D8]/80 font-mono tabular-nums">
              {selectedCount > 0 ? `Đang chọn ${activeCount} câu` : `Nguồn đề: ${activeCount} câu`}
            </span>
          </div>

          {exportFormatMode === 'WORD_STUDIO' && (
            <BankOperationsPage
              defaultTab="WORD_STUDIO"
              tabTriggerNonce={opsTriggerNonce}
              hideShellHeader={true}
              onQuestionsUpdated={onQuestionsUpdated}
              onNavigateToAutopilot={onNavigateToAutopilot}
            />
          )}

          {exportFormatMode === 'PRINT_A4' && (
            <div className="rounded-[6px] border border-white/12 bg-[#14052B] overflow-hidden min-h-[720px] flex flex-col">
              <PrintPreviewModal
                isOpen={true}
                isEmbeddedPanel={true}
                onClose={() => setExportFormatMode('WORD_STUDIO')}
                questions={activeFilteredList}
                selectedQuestions={selectedQuestions}
              />
            </div>
          )}

          {exportFormatMode === 'EXPORT_FILES' && (
            <div className="rounded-[6px] border border-white/12 bg-[#14052B] overflow-hidden min-h-[620px] flex flex-col">
              <QuestionExportModal
                isOpen={true}
                isEmbeddedPanel={true}
                onClose={() => setExportFormatMode('WORD_STUDIO')}
                allQuestions={questions}
                filteredQuestions={activeFilteredList}
                selectedQuestions={selectedQuestions}
                onOpenPrintPreview={() => setExportFormatMode('PRINT_A4')}
                onToast={(title, msg, type) => onShowToast?.(title, msg, type)}
              />
            </div>
          )}
        </div>
      )}

      {/* 3. Cryptographic Seal Vault (SHA-256) */}
      {activeSubTab === 'SEAL_VAULT' && (
        <BankOperationsPage
          defaultTab="SEAL_VAULT"
          tabTriggerNonce={opsTriggerNonce}
          hideShellHeader={true}
          onQuestionsUpdated={onQuestionsUpdated}
          onNavigateToAutopilot={onNavigateToAutopilot}
        />
      )}

      {/* 4. Flattened Lifecycle Quarantine & 1:1 Reserve Variants (No nested sub-tabs) */}
      {activeSubTab === 'LIFECYCLE_RESERVE' && (
        <BankOperationsPage
          defaultTab="LIFECYCLE_RESERVE"
          tabTriggerNonce={opsTriggerNonce}
          hideShellHeader={true}
          onQuestionsUpdated={onQuestionsUpdated}
          onNavigateToAutopilot={onNavigateToAutopilot}
        />
      )}

      {/* 5. Practice Exam BTI 2026 */}
      {activeSubTab === 'PRACTICE' && (
        <PracticeExamView
          onClose={() => {
            if (onExitPractice) onExitPractice();
            else handleSelectSubTab('EXAM_GENERATOR');
          }}
        />
      )}
    </div>
  );
};
