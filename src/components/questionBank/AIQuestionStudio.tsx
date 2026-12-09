import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Image as ImageIcon,
  MessageSquare,
  Film,
  Zap,
  Terminal,
  Compass,
  Cpu,
  Theater,
  FileSpreadsheet,
  Camera,
  HardDrive,
  PenSquare,
  Layers
} from 'lucide-react';
import {
  AiStudioSubTab,
  CognitiveLevel,
  QuestionItem
} from '../../types';
import type { BtiRoundGroupKey } from '../../data/digitalCompetencyData';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap, vibrateSuccess } from '../../utils/hapticUtils';
import { NotebookLMChatView } from './NotebookLMChatView';
import { BulkQuestionGeneratorModal } from './BulkQuestionGeneratorModal';
import { AutopilotAuthoringPage } from './AutopilotAuthoringPage';
import { InteractiveScenarioEditor } from './InteractiveScenarioEditor';
import { ExcelTemplateHub } from './ExcelTemplateHub';
import type { ImportHubTab } from './QuestionImportHubModal';
import { GeminiChatTab } from '../gemini/GeminiChatTab';
import { GeminiImageStudioTab } from '../gemini/GeminiImageStudioTab';
import { VeoVideoStudioTab } from '../gemini/VeoVideoStudioTab';
import { AntigravityStudioTab } from '../gemini/AntigravityStudioTab';
import { DeepResearchStudioTab } from '../gemini/DeepResearchStudioTab';
import { AutopilotStudioTab } from '../gemini/AutopilotStudioTab';
import {
  AiTopicPrefill,
  QuestionEditorTab,
  UnifiedQuestionAuthoringView
} from './UnifiedQuestionAuthoringView';

export type GeminiStudioTabKey =
  | 'CHAT'
  | 'AUTOPILOT'
  | 'ANTIGRAVITY'
  | 'DEEP_RESEARCH'
  | 'IMAGE'
  | 'VIDEO';

type ConsolidatedAiToolKey = 'NOTEBOOKLM' | 'CHAT' | 'ANTIGRAVITY' | 'DEEP_RESEARCH' | 'IMAGE' | 'VIDEO';
type ConsolidatedTabKey = 'MANUAL' | 'AUTOMATION' | 'SCENARIO_IMPORT' | 'AI_TOOLS';

export const AI_STUDIO_SUBTABS: ReadonlyArray<{
  key: AiStudioSubTab;
  label: string;
  shortLabel: string;
}> = [
  { key: 'GENERATOR', label: 'Soạn Thủ Công', shortLabel: 'Soạn đề' },
  { key: 'AUTOPILOT', label: 'AutoPilot & Hàng Loạt', shortLabel: 'AutoPilot' },
  { key: 'SCENARIOS', label: 'Kịch Bản & Nhập Đề', shortLabel: 'Kịch bản & Nhập' },
  { key: 'TOOLS', label: 'Trợ Lý & Studio AI', shortLabel: 'Studio AI' }
];

const CONSOLIDATED_AI_TOOLS: ReadonlyArray<{
  key: ConsolidatedAiToolKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'NOTEBOOKLM', label: 'NotebookLM Pháp Lý', icon: BookOpen },
  { key: 'CHAT', label: 'Chatbot Cố Vấn', icon: MessageSquare },
  { key: 'ANTIGRAVITY', label: 'Agent Antigravity', icon: Terminal },
  { key: 'DEEP_RESEARCH', label: 'Deep Research', icon: Compass },
  { key: 'IMAGE', label: 'Tạo & Sửa Ảnh', icon: ImageIcon },
  { key: 'VIDEO', label: 'Video Veo 3.1', icon: Film }
];

const resolveConsolidatedTab = (mode: AiStudioSubTab): ConsolidatedTabKey => {
  if (mode === 'GENERATOR') return 'MANUAL';
  if (mode === 'AUTOPILOT') return 'AUTOMATION';
  if (mode === 'SCENARIOS' || mode === 'EXCEL_IMPORT') return 'SCENARIO_IMPORT';
  return 'AI_TOOLS';
};

interface AIQuestionStudioProps {
  defaultMode?: AiStudioSubTab;
  modeTriggerNonce?: number;
  onModeChange?: (mode: AiStudioSubTab) => void;
  defaultToolTab?: GeminiStudioTabKey;
  toolTabTriggerNonce?: number;
  onToolTabChange?: (tab: GeminiStudioTabKey) => void;
  autopilotInitialPrompt?: string | null;
  onConsumeAutopilotPrompt?: () => void;
  onAutopilotSuccessAdded?: (count: number) => void;
  onShowToast?: (title: string, message: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
  onNavigateToQuestions?: () => void;
  onQuestionCreated?: () => void;
  onOpenGeminiStudio?: (tab?: GeminiStudioTabKey) => void;
  onOpenAuthoringSuite?: () => void;
  onOpenImportHub?: (tab?: ImportHubTab) => void;
  onExcelImportComplete?: () => void;
  // Unified Manual-First Authoring Props
  authoringQuestion?: QuestionItem | null;
  authoringInitialRound?: BtiRoundGroupKey;
  authoringInitialDomain?: string;
  authoringInitialLevel?: CognitiveLevel;
  authoringDefaultTab?: QuestionEditorTab;
  authoringSessionNonce?: number;
  authoringReturnLabel?: string | null;
  onCancelAuthoringReturn?: () => void;
  onClearAuthoringTarget?: () => void;
  onQuestionSaved?: (savedQuestion: QuestionItem, wasEdit: boolean) => void;
  isActiveMainTab?: boolean;
}

export const AIQuestionStudio: React.FC<AIQuestionStudioProps> = ({
  defaultMode = 'GENERATOR',
  modeTriggerNonce = 0,
  onModeChange,
  defaultToolTab = 'CHAT',
  toolTabTriggerNonce = 0,
  onToolTabChange,
  autopilotInitialPrompt,
  onConsumeAutopilotPrompt,
  onAutopilotSuccessAdded,
  onShowToast,
  onNavigateToQuestions,
  onQuestionCreated,
  onOpenAuthoringSuite,
  onOpenImportHub,
  onExcelImportComplete,
  authoringQuestion = null,
  authoringInitialRound,
  authoringInitialDomain,
  authoringInitialLevel,
  authoringDefaultTab = authoringQuestion ? 'CONTENT' : 'MATRIX',
  authoringSessionNonce = 0,
  authoringReturnLabel = null,
  onCancelAuthoringReturn,
  onClearAuthoringTarget,
  onQuestionSaved,
  isActiveMainTab = true
}) => {
  const [studioMode, setStudioMode] = useState<AiStudioSubTab>(defaultMode);
  const [visitedTabs, setVisitedTabs] = useState<Set<ConsolidatedTabKey>>(
    () => new Set([resolveConsolidatedTab(defaultMode)])
  );
  const [automationSubMode, setAutomationSubMode] = useState<'ONE_CLICK' | 'STUDIO'>('ONE_CLICK');
  const [scenarioImportSubMode, setScenarioImportSubMode] = useState<'SCENARIOS' | 'EXCEL_IMPORT'>(() =>
    defaultMode === 'EXCEL_IMPORT' ? 'EXCEL_IMPORT' : 'SCENARIOS'
  );
  const [activeAiTool, setActiveAiTool] = useState<ConsolidatedAiToolKey>(() => {
    if (defaultMode === 'CHAT') return 'NOTEBOOKLM';
    return defaultToolTab === 'AUTOPILOT' ? 'CHAT' : defaultToolTab;
  });
  const [passedImageForVideo, setPassedImageForVideo] = useState<string | null>(null);
  const [showBulkGeneratorModal, setShowBulkGeneratorModal] = useState<boolean>(false);
  const [aiTopicPrefill, setAiTopicPrefill] = useState<AiTopicPrefill | null>(null);

  useEffect(() => {
    setStudioMode(defaultMode);
    if (defaultMode === 'SCENARIOS' || defaultMode === 'EXCEL_IMPORT') {
      setScenarioImportSubMode(defaultMode);
    } else if (defaultMode === 'CHAT') {
      setActiveAiTool('NOTEBOOKLM');
    } else if (defaultMode === 'TOOLS' && activeAiTool === 'NOTEBOOKLM') {
      setActiveAiTool(defaultToolTab === 'AUTOPILOT' ? 'CHAT' : defaultToolTab);
    }
  }, [defaultMode, modeTriggerNonce]);

  useEffect(() => {
    if (defaultToolTab === 'AUTOPILOT') {
      setAutomationSubMode('STUDIO');
      if (toolTabTriggerNonce > 0) {
        setStudioMode('AUTOPILOT');
      }
    } else {
      setActiveAiTool(defaultToolTab);
    }
  }, [defaultToolTab, toolTabTriggerNonce]);

  const activeConsolidatedTab = resolveConsolidatedTab(studioMode);

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (prev.has(activeConsolidatedTab)) return prev;
      const next = new Set(prev);
      next.add(activeConsolidatedTab);
      return next;
    });
  }, [activeConsolidatedTab]);

  const handleSwitchStudioMode = (mode: AiStudioSubTab) => {
    vibrateTap();
    soundFx.playClick();
    setStudioMode(mode);
    onModeChange?.(mode);
  };

  const handleSwitchAiTool = (tool: ConsolidatedAiToolKey) => {
    vibrateTap();
    soundFx.playClick();
    setActiveAiTool(tool);
    if (tool === 'NOTEBOOKLM') {
      setStudioMode('CHAT');
      onModeChange?.('CHAT');
    } else {
      setStudioMode('TOOLS');
      onModeChange?.('TOOLS');
      onToolTabChange?.(tool);
    }
  };

  const handleSendImageToVideo = (base64Image: string) => {
    setPassedImageForVideo(base64Image);
    handleSwitchAiTool('VIDEO');
  };

  const handleUseNotebookLMContext = (params: {
    topic: string;
    legalReference?: string;
    docId?: string;
    contextText?: string;
  }) => {
    setAiTopicPrefill({
      topic: params.topic || '',
      legalReference: params.legalReference,
      docId: params.docId,
      nonce: Date.now()
    });
    handleSwitchStudioMode('GENERATOR');
    soundFx.playCorrect();
    vibrateSuccess();
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* 1. STREAMLINED 4-TAB WORKSPACE BAR */}
      <div className="pb-2 border-b border-white/10">
        <div
          role="tablist"
          aria-label="Phân khu Soạn Đề và Trợ Lý AI"
          className="flex items-center gap-1 overflow-x-auto custom-scrollbar"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeConsolidatedTab === 'MANUAL'}
            onClick={() => handleSwitchStudioMode('GENERATOR')}
            className={`px-3.5 py-2 text-xs font-sans font-semibold rounded-[4px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeConsolidatedTab === 'MANUAL'
                ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
            }`}
          >
            <PenSquare className="w-3.5 h-3.5 text-[#F7CAC9] shrink-0" />
            <span>Soạn Thủ Công</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeConsolidatedTab === 'AUTOMATION'}
            onClick={() => {
              handleSwitchStudioMode('AUTOPILOT');
              onOpenAuthoringSuite?.();
            }}
            className={`px-3.5 py-2 text-xs font-sans font-semibold rounded-[4px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeConsolidatedTab === 'AUTOMATION'
                ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>AutoPilot &amp; Hàng Loạt</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeConsolidatedTab === 'SCENARIO_IMPORT'}
            onClick={() => handleSwitchStudioMode(scenarioImportSubMode)}
            className={`px-3.5 py-2 text-xs font-sans font-semibold rounded-[4px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeConsolidatedTab === 'SCENARIO_IMPORT'
                ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span>Kịch Bản &amp; Nhập Đề</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeConsolidatedTab === 'AI_TOOLS'}
            onClick={() => handleSwitchStudioMode(activeAiTool === 'NOTEBOOKLM' ? 'CHAT' : 'TOOLS')}
            className={`px-3.5 py-2 text-xs font-sans font-semibold rounded-[4px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeConsolidatedTab === 'AI_TOOLS'
                ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>Trợ Lý &amp; Studio AI</span>
          </button>
        </div>
      </div>

      {/* 2. TAB 1 DEFAULT: UNIFIED MANUAL-FIRST AUTHORING + COLLAPSIBLE AI ASSISTANT */}
      {visitedTabs.has('MANUAL') && (
        <div className={activeConsolidatedTab === 'MANUAL' ? 'block' : 'hidden'}>
          <UnifiedQuestionAuthoringView
            questionToEdit={authoringQuestion}
            initialRoundGroup={authoringInitialRound}
            initialDomain={authoringInitialDomain}
            initialCognitiveLevel={authoringInitialLevel}
            defaultTab={authoringDefaultTab}
            sessionNonce={authoringSessionNonce}
            returnLabel={authoringReturnLabel}
            onCancelReturn={onCancelAuthoringReturn}
            onClearEditTarget={onClearAuthoringTarget}
            aiTopicPrefill={aiTopicPrefill}
            onConsumeAiPrefill={() => setAiTopicPrefill(null)}
            isActiveView={isActiveMainTab && activeConsolidatedTab === 'MANUAL'}
            onOpenBulkGenerator={() => setShowBulkGeneratorModal(true)}
            onSaved={(savedQ) => {
              if (onQuestionSaved) {
                onQuestionSaved(savedQ, Boolean(authoringQuestion));
              } else if (onQuestionCreated) {
                onQuestionCreated();
              }
            }}
          />
        </div>
      )}

      {/* 3. TAB 2: UNIFIED AUTOPILOT & BULK BATCH WORKSPACE */}
      {visitedTabs.has('AUTOMATION') && (
        <div className={activeConsolidatedTab === 'AUTOMATION' ? 'block space-y-4' : 'hidden'}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <div className="flex items-center gap-1 p-1 rounded-[4px] bg-[#16082E] border border-white/10">
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  setAutomationSubMode('ONE_CLICK');
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  automationSubMode === 'ONE_CLICK'
                    ? 'bg-white/12 text-white'
                    : 'text-[#B6A6D8] hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>AutoPilot 1-Click</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  setAutomationSubMode('STUDIO');
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  automationSubMode === 'STUDIO'
                    ? 'bg-white/12 text-white'
                    : 'text-[#B6A6D8] hover:text-white'
                }`}
              >
                <Cpu className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span>AutoPilot Studio (Theo Luồng)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                setShowBulkGeneratorModal(true);
              }}
              className="fluent-btn-primary px-3.5 py-1.5 rounded-[4px] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="Sinh bộ câu hỏi hàng loạt theo ma trận năng lực số"
            >
              <Layers className="w-3.5 h-3.5 text-[#190839] shrink-0" />
              <span>Sinh Hàng Loạt Theo Ma Trận</span>
            </button>
          </div>

          {automationSubMode === 'ONE_CLICK' ? (
            <AutopilotAuthoringPage
              initialPrompt={autopilotInitialPrompt}
              onConsumeInitialPrompt={onConsumeAutopilotPrompt}
              onSuccessAdded={onAutopilotSuccessAdded}
              onShowToast={onShowToast}
              onNavigateToQuestions={onNavigateToQuestions}
            />
          ) : (
            <div className="fluent-card rounded-[6px] border border-white/12 p-3 sm:p-4 min-h-[580px] flex flex-col">
              <AutopilotStudioTab />
            </div>
          )}
        </div>
      )}

      {/* 4. TAB 3: SCENARIOS & MULTI-FORMAT IMPORT */}
      {visitedTabs.has('SCENARIO_IMPORT') && (
        <div className={activeConsolidatedTab === 'SCENARIO_IMPORT' ? 'block space-y-4' : 'hidden'}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <div className="flex items-center gap-1 p-1 rounded-[4px] bg-[#16082E] border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setScenarioImportSubMode('SCENARIOS');
                  handleSwitchStudioMode('SCENARIOS');
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  scenarioImportSubMode === 'SCENARIOS'
                    ? 'bg-white/12 text-white'
                    : 'text-[#B6A6D8] hover:text-white'
                }`}
              >
                <Theater className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                <span>Kịch Bản Tương Tác</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setScenarioImportSubMode('EXCEL_IMPORT');
                  handleSwitchStudioMode('EXCEL_IMPORT');
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  scenarioImportSubMode === 'EXCEL_IMPORT'
                    ? 'bg-white/12 text-white'
                    : 'text-[#B6A6D8] hover:text-white'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>Nhập &amp; Mẫu Excel</span>
              </button>
            </div>

            {onOpenImportHub && scenarioImportSubMode === 'EXCEL_IMPORT' && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenImportHub('EXCEL_TEXT')}
                  className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Nhập Text / Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenImportHub('SCANNER')}
                  className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Camera className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>Quét Ảnh / PDF (OCR)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenImportHub('DRIVE')}
                  className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <HardDrive className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Google Drive</span>
                </button>
              </div>
            )}
          </div>

          {scenarioImportSubMode === 'SCENARIOS' ? (
            <InteractiveScenarioEditor />
          ) : (
            <ExcelTemplateHub onImportComplete={onExcelImportComplete} />
          )}
        </div>
      )}

      {/* 5. TAB 4: UNIFIED NOTEBOOKLM & GEMINI STUDIO TOOLS */}
      {visitedTabs.has('AI_TOOLS') && (
        <div className={activeConsolidatedTab === 'AI_TOOLS' ? 'block' : 'hidden'}>
          <div className="fluent-card rounded-[6px] border border-white/12 overflow-hidden flex flex-col min-h-[640px] animate-fadeIn">
            <div
              role="tablist"
              aria-label="Công cụ Trợ lý AI và Gemini mở rộng"
              className="px-3 sm:px-4 py-2 bg-[#120529] border-b border-white/10 flex items-center gap-1.5 overflow-x-auto custom-scrollbar shrink-0"
            >
              {CONSOLIDATED_AI_TOOLS.map((tool) => {
                const Icon = tool.icon;
                const isSelected = activeAiTool === tool.key;
                return (
                  <button
                    key={tool.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSwitchAiTool(tool.key)}
                    className={`px-3 py-1.5 rounded-[4px] text-xs font-sans font-semibold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
                      isSelected
                        ? 'fluent-btn-primary font-bold'
                        : 'text-[#E5DBF7]/75 hover:text-white hover:bg-white/[0.06] border border-transparent'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[#190839]' : 'text-[#F7CAC9]/85'}`} />
                    <span>{tool.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 min-h-[580px] p-3 sm:p-4 flex flex-col">
              {activeAiTool === 'NOTEBOOKLM' && (
                <NotebookLMChatView onUseForExamQuestion={handleUseNotebookLMContext} />
              )}
              {activeAiTool === 'CHAT' && <GeminiChatTab />}
              {activeAiTool === 'ANTIGRAVITY' && <AntigravityStudioTab />}
              {activeAiTool === 'DEEP_RESEARCH' && <DeepResearchStudioTab />}
              {activeAiTool === 'IMAGE' && (
                <GeminiImageStudioTab onSendToVideo={handleSendImageToVideo} />
              )}
              {activeAiTool === 'VIDEO' && (
                <VeoVideoStudioTab initialImage={passedImageForVideo} />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bulk Question Generator Modal */}
      {showBulkGeneratorModal && (
        <BulkQuestionGeneratorModal
          isOpen={showBulkGeneratorModal}
          onClose={() => setShowBulkGeneratorModal(false)}
          onQuestionsAdded={() => {
            if (onQuestionCreated) {
              onQuestionCreated();
            }
          }}
        />
      )}
    </div>
  );
};
