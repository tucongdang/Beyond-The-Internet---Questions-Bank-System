import React, { useState, useEffect, useMemo } from 'react';
import { BarChart3, Grid, TrendingUp } from 'lucide-react';
import {
  AnalyticsSubTab,
  CognitiveLevel,
  DigitalCompetencyDomainKey,
  QuestionItem
} from '../../types';
import { BtiCompetencyMatrixDashboard } from './BtiCompetencyMatrixDashboard';
import { BtiQuestionCoverageHeatmapView } from './BtiQuestionCoverageHeatmapView';
import { QuestionBankStatsView } from './QuestionBankStatsView';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap } from '../../utils/hapticUtils';

export const ANALYTICS_SUBTABS: ReadonlyArray<{
  key: AnalyticsSubTab;
  label: string;
  shortLabel: string;
}> = [
  { key: 'MATRIX', label: 'Ma trận 6×4 & Phủ sóng', shortLabel: 'Ma trận 6×4' },
  { key: 'HEATMAP', label: 'Bản đồ nhiệt chi tiết', shortLabel: 'Bản đồ nhiệt' },
  { key: 'STATS', label: 'Thống kê ngân hàng', shortLabel: 'Thống kê' }
];

interface AnalyticsMatrixHubPageProps {
  questions: QuestionItem[];
  defaultSubTab?: AnalyticsSubTab;
  subTabTriggerNonce?: number;
  hideShellHeader?: boolean;
  onSubTabChange?: (tab: AnalyticsSubTab) => void;
  onFilterMatrixCell?: (domain: DigitalCompetencyDomainKey, level: CognitiveLevel) => void;
  onFilterHeatmapCell?: (domain: string, level: CognitiveLevel, category?: string) => void;
  onNavigateToAIStudio?: (prefill: { domain?: DigitalCompetencyDomainKey; level?: CognitiveLevel }) => void;
  onOpenAddQuestion?: (prefill: { domain?: DigitalCompetencyDomainKey; level?: CognitiveLevel; category?: string }) => void;
  onSwitchToQuestions?: () => void;
  currentFilterDomain?: string;
  currentFilterLevel?: string;
}

export const AnalyticsMatrixHubPage: React.FC<AnalyticsMatrixHubPageProps> = ({
  questions,
  defaultSubTab = 'MATRIX',
  subTabTriggerNonce = 0,
  hideShellHeader = false,
  onSubTabChange,
  onFilterMatrixCell,
  onFilterHeatmapCell,
  onNavigateToAIStudio,
  onOpenAddQuestion,
  onSwitchToQuestions,
  currentFilterDomain,
  currentFilterLevel
}) => {
  const [activeSubTab, setActiveSubTab] = useState<AnalyticsSubTab>(defaultSubTab);
  const [visitedSubTabs, setVisitedSubTabs] = useState<Set<AnalyticsSubTab>>(
    () => new Set([defaultSubTab])
  );

  useEffect(() => {
    setActiveSubTab(defaultSubTab);
  }, [defaultSubTab, subTabTriggerNonce]);

  useEffect(() => {
    setVisitedSubTabs((prev) => {
      if (prev.has(activeSubTab)) return prev;
      const next = new Set(prev);
      next.add(activeSubTab);
      return next;
    });
  }, [activeSubTab]);

  const handleSelectSubTab = (tab: AnalyticsSubTab) => {
    vibrateTap();
    soundFx.playClick();
    setActiveSubTab(tab);
    onSubTabChange?.(tab);
  };

  const summary = useMemo(() => {
    const approved = questions.filter((q) => q.approval_status === 'APPROVED').length;
    const pending = questions.filter((q) => q.approval_status === 'PENDING_REVIEW').length;
    const activeCells = new Set(
      questions
        .filter((q) => q.digital_competency_domain && q.cognitive_level)
        .map((q) => `${q.digital_competency_domain}::${q.cognitive_level}`)
    ).size;

    return {
      total: questions.length,
      approved,
      pending,
      activeCells
    };
  }, [questions]);

  const getTabIcon = (key: AnalyticsSubTab) => {
    if (key === 'MATRIX') return <BarChart3 className="w-3.5 h-3.5 shrink-0" />;
    if (key === 'HEATMAP') return <Grid className="w-3.5 h-3.5 shrink-0" />;
    return <TrendingUp className="w-3.5 h-3.5 shrink-0" />;
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Unified Sub-Workspace Switcher + Unboxed Inline Telemetry */}
      {!hideShellHeader && (
        <div className="pb-2 border-b border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar">
            {ANALYTICS_SUBTABS.map((item) => {
              const isActive = activeSubTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSelectSubTab(item.key)}
                  className={`px-3.5 py-2 rounded-[4px] text-xs font-sans font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                      : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
                  }`}
                >
                  {getTabIcon(item.key)}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-sans text-[#B6A6D8]/85 shrink-0">
            <span>
              Tổng kho:{' '}
              <strong className="font-mono tabular-nums text-white">{summary.total}</strong>
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>
              Đã duyệt:{' '}
              <strong className="font-mono tabular-nums text-emerald-300">{summary.approved}</strong>
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>
              Chờ duyệt:{' '}
              <strong className="font-mono tabular-nums text-amber-300">{summary.pending}</strong>
            </span>
            <span className="text-white/25" aria-hidden="true">·</span>
            <span>
              Ô ma trận phủ:{' '}
              <strong className="font-mono tabular-nums text-[#F7CAC9]">{summary.activeCells}/24</strong>
            </span>
          </div>
        </div>
      )}

      {/* Sub-view 1: Competency Matrix 6x4 Dashboard */}
      {visitedSubTabs.has('MATRIX') && (
        <div className={activeSubTab === 'MATRIX' ? 'block' : 'hidden'}>
          <BtiCompetencyMatrixDashboard
            questions={questions}
            onFilterMatrixCell={onFilterMatrixCell}
            onNavigateToAIStudio={(prefill) => onNavigateToAIStudio?.(prefill)}
            onOpenAddQuestion={(prefill) => onOpenAddQuestion?.(prefill)}
          />
        </div>
      )}

      {/* Sub-view 2: Detailed Multi-Dimension Heatmap */}
      {visitedSubTabs.has('HEATMAP') && (
        <div className={activeSubTab === 'HEATMAP' ? 'block' : 'hidden'}>
          <BtiQuestionCoverageHeatmapView
            questions={questions}
            onFilterMatrixCell={onFilterHeatmapCell}
            onOpenAddQuestion={onOpenAddQuestion}
            onNavigateToAIStudio={onNavigateToAIStudio}
            onSwitchToListView={onSwitchToQuestions}
            currentFilterDomain={currentFilterDomain}
            currentFilterLevel={currentFilterLevel}
          />
        </div>
      )}

      {/* Sub-view 3: Repository Analytics & Stats */}
      {visitedSubTabs.has('STATS') && (
        <div className={activeSubTab === 'STATS' ? 'block' : 'hidden'}>
          <QuestionBankStatsView />
        </div>
      )}
    </div>
  );
};
