import React, { useEffect, useState } from 'react';
import { Activity, BookOpen, Compass, ShieldAlert } from 'lucide-react';
import { QuestionItem, QuestionsQualitySubTab } from '../../types';
import { DuplicateCheckerPanel } from './management/DuplicateCheckerPanel';
import { BankOperationsPage, BankOperationsTabKey } from './BankOperationsPage';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap } from '../../utils/hapticUtils';

interface QuestionsQualityPanelProps {
  questions: QuestionItem[];
  defaultSubTab?: QuestionsQualitySubTab;
  subTabTriggerNonce?: number;
  onSubTabChange?: (sub: QuestionsQualitySubTab) => void;
  onEditQuestion?: (q: QuestionItem) => void;
  onQuestionsUpdated?: () => void;
  onNavigateToAutopilot?: (prefillPrompt?: string) => void;
}

const QUALITY_SUBTABS: ReadonlyArray<{
  key: QuestionsQualitySubTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'DUPLICATES', label: 'Trùng Lặp AI', icon: ShieldAlert },
  { key: 'PSYCHOMETRICS', label: 'Lệch Đáp Án & CTT', icon: Activity },
  { key: 'LINTER', label: 'Thuật Ngữ & Pháp Lý', icon: BookOpen },
  { key: 'GAP_ANALYSIS', label: 'Khoảng Trống Ma Trận', icon: Compass }
];

export const QuestionsQualityPanel: React.FC<QuestionsQualityPanelProps> = ({
  questions,
  defaultSubTab = 'DUPLICATES',
  subTabTriggerNonce = 0,
  onSubTabChange,
  onEditQuestion,
  onQuestionsUpdated,
  onNavigateToAutopilot
}) => {
  const [activeSub, setActiveSub] = useState<QuestionsQualitySubTab>(defaultSubTab);
  const [localTriggerNonce, setLocalTriggerNonce] = useState<number>(0);

  useEffect(() => {
    setActiveSub(defaultSubTab);
    setLocalTriggerNonce((prev) => prev + 1);
  }, [defaultSubTab, subTabTriggerNonce]);

  const handleSelectSub = (sub: QuestionsQualitySubTab) => {
    vibrateTap();
    soundFx.playClick();
    setActiveSub(sub);
    setLocalTriggerNonce((prev) => prev + 1);
    onSubTabChange?.(sub);
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="pb-2 border-b border-white/10">
        <div
          role="tablist"
          aria-label="Công cụ soát chất lượng câu hỏi"
          className="flex items-center gap-1 overflow-x-auto custom-scrollbar"
        >
          {QUALITY_SUBTABS.map((item) => {
            const Icon = item.icon;
            const isSelected = activeSub === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectSub(item.key)}
                className={`px-3.5 py-2 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                    : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isSelected ? 'text-[#F7CAC9]' : 'text-[#B6A6D8]/75'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeSub === 'DUPLICATES' ? (
        <DuplicateCheckerPanel
          questions={questions}
          onEditQuestion={onEditQuestion}
          onUpdated={onQuestionsUpdated}
        />
      ) : (
        <BankOperationsPage
          defaultTab={activeSub as BankOperationsTabKey}
          tabTriggerNonce={localTriggerNonce + subTabTriggerNonce}
          hideShellHeader={true}
          onTabChange={(tab) => {
            if (tab === 'PSYCHOMETRICS' || tab === 'LINTER' || tab === 'GAP_ANALYSIS') {
              handleSelectSub(tab);
            }
          }}
          onQuestionsUpdated={onQuestionsUpdated}
          onNavigateToAutopilot={onNavigateToAutopilot}
        />
      )}
    </div>
  );
};
