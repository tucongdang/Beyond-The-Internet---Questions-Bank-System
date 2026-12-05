import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  MessageSquare,
  Image as ImageIcon,
  Film,
  Maximize2,
  Minimize2,
  Compass,
  Terminal,
  Zap,
} from 'lucide-react';
import { ResponsiveModal } from '../ui/ResponsiveModal';
import { GeminiChatTab } from './GeminiChatTab';
import { GeminiImageStudioTab } from './GeminiImageStudioTab';
import { VeoVideoStudioTab } from './VeoVideoStudioTab';
import { AntigravityStudioTab } from './AntigravityStudioTab';
import { DeepResearchStudioTab } from './DeepResearchStudioTab';
import { AutopilotStudioTab } from './AutopilotStudioTab';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap } from '../../utils/hapticUtils';

export type GeminiStudioTabKey =
  | 'CHAT'
  | 'AUTOPILOT'
  | 'ANTIGRAVITY'
  | 'DEEP_RESEARCH'
  | 'IMAGE'
  | 'VIDEO';

interface GeminiAiStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: GeminiStudioTabKey;
  initialImageForVideo?: string | null;
}

const STUDIO_TABS: Array<{
  key: GeminiStudioTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'CHAT', label: 'Chatbot Cố Vấn', icon: MessageSquare },
  { key: 'AUTOPILOT', label: 'AutoPilot Soạn Đề', icon: Zap },
  { key: 'ANTIGRAVITY', label: 'Agent Antigravity', icon: Terminal },
  { key: 'DEEP_RESEARCH', label: 'Deep Research', icon: Compass },
  { key: 'IMAGE', label: 'Tạo & Sửa Ảnh', icon: ImageIcon },
  { key: 'VIDEO', label: 'Video Veo 3.1', icon: Film },
];

export const GeminiAiStudioModal: React.FC<GeminiAiStudioModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'CHAT',
  initialImageForVideo = null,
}) => {
  const [activeTab, setActiveTab] = useState<GeminiStudioTabKey>(defaultTab);
  const [passedImageForVideo, setPassedImageForVideo] = useState<string | null>(
    initialImageForVideo
  );
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (isOpen && defaultTab) {
      setActiveTab(defaultTab);
    }
  }, [isOpen, defaultTab]);

  const handleTabChange = (tab: GeminiStudioTabKey) => {
    setActiveTab(tab);
    vibrateTap();
    soundFx.playClick();
  };

  const handleSendImageToVideo = (base64Image: string) => {
    setPassedImageForVideo(base64Image);
    setActiveTab('VIDEO');
    vibrateTap();
    soundFx.playClick();
  };

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="6xl"
      zIndexClass="z-[9999999]"
      ariaLabelledBy="gemini-ai-studio-title"
      title={
        <div className="flex items-center gap-2 min-w-0">
          <span>Gemini AI Studio</span>
          <span className="text-[11px] font-mono tabular-nums font-semibold text-[#F7CAC9] bg-[#F7CAC9]/12 border border-[#F7CAC9]/30 px-1.5 py-0.5 rounded-[4px] shrink-0">
            BTI 2026
          </span>
        </div>
      }
      subtitle="Cố vấn khảo thí, AutoPilot soạn đề, Sandbox kiểm thử, Deep Research, Tạo ảnh & Video"
      icon={
        <div className="w-9 h-9 rounded-[4px] bg-[#F7CAC9]/15 border border-[#F7CAC9]/35 flex items-center justify-center text-[#F7CAC9] shrink-0">
          <Sparkles className="w-4 h-4" />
        </div>
      }
      headerRight={
        <button
          type="button"
          onClick={() => {
            setIsFullscreen((prev) => !prev);
            vibrateTap();
            soundFx.playClick();
          }}
          className="hidden sm:inline-flex min-w-[34px] min-h-[34px] items-center justify-center rounded-[4px] text-[#B6A6D8] hover:text-white hover:bg-white/10 transition cursor-pointer"
          title={isFullscreen ? 'Thu nhỏ cửa sổ' : 'Toàn màn hình'}
          aria-label={isFullscreen ? 'Thu nhỏ cửa sổ' : 'Toàn màn hình'}
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </button>
      }
      panelClassName={
        isFullscreen
          ? '!w-[99vw] !max-w-[99vw] !h-[98dvh] !max-h-[98dvh]'
          : '!w-[96vw] lg:!w-[92vw] xl:!w-[88vw] !max-w-6xl !h-[88vh] !min-h-[540px] !max-h-[920px]'
      }
      bodyClassName="!p-0 flex-1 min-h-0 flex flex-col overflow-hidden bg-[#0E0322]/90"
    >
      {/* Segmented Navigation Bar */}
      <div
        role="tablist"
        aria-label="Phân hệ Gemini AI Studio"
        className="px-3 sm:px-4 py-2 bg-[#120529]/95 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0"
      >
        {STUDIO_TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleTabChange(tab.key)}
              className={`px-3 py-1.5 rounded-[4px] text-xs font-sans font-semibold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 ${
                isSelected
                  ? 'fluent-btn-primary font-bold'
                  : 'text-[#E5DBF7]/75 hover:text-white hover:bg-white/[0.06] border border-transparent'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 shrink-0 ${
                  isSelected ? 'text-[#190839]' : 'text-[#F7CAC9]/85'
                }`}
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Studio Workspace */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col p-2.5 sm:p-3.5">
        {activeTab === 'CHAT' && <GeminiChatTab />}
        {activeTab === 'AUTOPILOT' && <AutopilotStudioTab />}
        {activeTab === 'ANTIGRAVITY' && <AntigravityStudioTab />}
        {activeTab === 'DEEP_RESEARCH' && <DeepResearchStudioTab />}
        {activeTab === 'IMAGE' && (
          <GeminiImageStudioTab onSendToVideo={handleSendImageToVideo} />
        )}
        {activeTab === 'VIDEO' && (
          <VeoVideoStudioTab initialImage={passedImageForVideo} />
        )}
      </div>
    </ResponsiveModal>
  );
};
