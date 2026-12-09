import React, { useState, useEffect, useMemo } from 'react';
import { Eye, ShieldCheck, Scale, History, Edit3, Shuffle, Activity, Stamp } from 'lucide-react';
import { ApprovalStatus, QuestionItem } from '../../types';
import { ResponsiveModal } from '../ui/ResponsiveModal';
import { DifficultyBadgeAndMeter } from './DifficultyBadgeAndMeter';
import { DIGITAL_COMPETENCY_DOMAINS } from '../../data/digitalCompetencyData';
import { questionBankManager } from '../../services/questionBankManager';
import { getStatusInfo } from '../../services/questionReviewService';
import { vibrateTap } from '../../utils/hapticUtils';
import { soundFx } from '../../services/audioEffects';
import { QuestionQuickPreviewPanel } from './QuestionQuickPreviewModal';
import { QuestionQuickReviewPanel } from './QuestionQuickReviewModal';
import { QuestionQualityReviewPanel } from './QuestionQualityReviewModal';
import { QuestionHistoryPanel } from './QuestionHistoryModal';
import {
  QuestionVariantsPanel,
  PsychometricAnalysisPanel,
  MultiTierApprovalPanel
} from './QuestionDetailExtensionPanels';

export type QuestionDetailHubTab = 'PREVIEW' | 'REVIEW' | 'AI_AUDIT' | 'VARIANTS' | 'HISTORY';

export interface QuestionDetailHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  question: QuestionItem | null;
  initialTab?: QuestionDetailHubTab;
  onEdit?: (question: QuestionItem) => void;
  onReviewSaved?: (updatedQuestion: QuestionItem, status: ApprovalStatus, notes: string) => void;
  onQuestionUpdated?: (updatedQuestion: QuestionItem) => void;
  onRevertSuccess?: (updatedQuestion: QuestionItem) => void;
  onShowToast?: (
    title: string,
    message: string,
    type?: 'success' | 'warning' | 'info' | 'error'
  ) => void;
}

const HUB_TABS: Array<{
  key: QuestionDetailHubTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'PREVIEW', label: 'Xem trước & Thi thử', icon: Eye },
  { key: 'REVIEW', label: 'Duyệt & Ký số', icon: ShieldCheck },
  { key: 'AI_AUDIT', label: 'Thẩm định AI & IRT', icon: Scale },
  { key: 'VARIANTS', label: 'Biến thể đề', icon: Shuffle },
  { key: 'HISTORY', label: 'Lịch sử', icon: History }
];

export const QuestionDetailHubModal: React.FC<QuestionDetailHubModalProps> = ({
  isOpen,
  onClose,
  question,
  initialTab = 'PREVIEW',
  onEdit,
  onReviewSaved,
  onQuestionUpdated,
  onRevertSuccess,
  onShowToast
}) => {
  const [activeTab, setActiveTab] = useState<QuestionDetailHubTab>(initialTab);
  const [reviewSubMode, setReviewSubMode] = useState<'QUICK' | 'MULTI_TIER'>('QUICK');
  const [auditSubMode, setAuditSubMode] = useState<'LEGAL' | 'IRT'>('LEGAL');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setReviewSubMode('QUICK');
      setAuditSubMode('LEGAL');
    }
  }, [isOpen, initialTab, question?.id]);

  const versionsCount = useMemo(() => {
    if (!question) return 0;
    return questionBankManager.getQuestionVersions(question.id).length;
  }, [question, question?.versions]);

  if (!isOpen || !question) return null;

  const pointsAtStake =
    question.points ||
    (question.round_format === 'VE_DICH_30'
      ? 30
      : question.round_format === 'VE_DICH_20'
        ? 20
        : question.round_format === 'TANG_TOC'
          ? 40
          : 10);

  const statusLabel = getStatusInfo(question.approval_status).label;
  const domainLabel = question.digital_competency_domain
    ? DIGITAL_COMPETENCY_DOMAINS[question.digital_competency_domain]?.name ||
      question.digital_competency_domain
    : 'Năng lực số';

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="6xl"
      zIndexClass="z-[9999999]"
      panelClassName="lg:h-[92vh]"
      title={
        <span className="flex items-center gap-2 flex-wrap">
          <span>Chi tiết &amp; Thẩm định câu hỏi</span>
          <span className="text-xs font-mono tabular-nums font-bold text-[#F7CAC9]">
            · {question.id}
          </span>
        </span>
      }
      subtitle={`${question.round_name || 'BTI 2026'} · +${pointsAtStake} điểm · ${statusLabel} · ${domainLabel}`}
      icon={
        <div className="w-9 h-9 rounded-[6px] bg-theme-accent/15 border border-theme-accent/35 text-theme-accent flex items-center justify-center">
          <Eye className="w-4 h-4" />
        </div>
      }
      headerRight={
        <div className="hidden md:flex items-center gap-2 mr-1">
          <DifficultyBadgeAndMeter
            level={question.cognitive_level}
            showMeter={true}
            showTierRange={true}
            size="sm"
          />
          {onEdit && (
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                onClose();
                onEdit(question);
              }}
              className="px-2.5 py-1.5 rounded-[4px] bg-theme-accent/15 hover:bg-theme-accent/25 text-theme-accent border border-theme-accent/30 font-sans font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0"
              title="Mở trình biên tập chi tiết câu hỏi"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Chỉnh sửa</span>
            </button>
          )}
        </div>
      }
      bodyClassName="!p-0 flex-1 overflow-hidden flex flex-col font-sans"
    >
      {/* Unified Multi-Tab Switcher */}
      <div className="px-4 border-b border-white/10 bg-[#190839] flex items-center justify-between gap-2 overflow-x-auto shrink-0">
        <div className="flex items-center gap-1">
          {HUB_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  setActiveTab(tab.key);
                }}
                className={`px-3.5 py-2.5 text-xs font-sans font-semibold border-b-2 transition flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'border-theme-accent text-theme-accent bg-white/[0.04]'
                    : 'border-transparent text-[#B6A6D8] hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {tab.key === 'HISTORY' && versionsCount > 0 && (
                  <span className="text-[11px] font-mono tabular-nums text-[#B6A6D8]/85">
                    ({versionsCount})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {onEdit && (
          <button
            type="button"
            onClick={() => {
              vibrateTap();
              soundFx.playClick();
              onClose();
              onEdit(question);
            }}
            className="md:hidden px-2.5 py-1 rounded-[4px] bg-theme-accent/15 text-theme-accent border border-theme-accent/30 font-sans font-semibold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Sửa</span>
          </button>
        )}
      </div>

      {/* Active Tab Content */}
      {activeTab === 'PREVIEW' && (
        <QuestionQuickPreviewPanel
          isActive={isOpen && activeTab === 'PREVIEW'}
          question={question}
          onClose={onClose}
          onEdit={onEdit}
          onQuickReview={() => {
            setReviewSubMode('QUICK');
            setActiveTab('REVIEW');
          }}
          onOpenVariantsTab={() => setActiveTab('VARIANTS')}
          onOpenIrtAudit={() => {
            setAuditSubMode('IRT');
            setActiveTab('AI_AUDIT');
          }}
          onOpenTierApproval={() => {
            setReviewSubMode('MULTI_TIER');
            setActiveTab('REVIEW');
          }}
        />
      )}

      {activeTab === 'REVIEW' && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="px-4 py-2 bg-[#14072B] border-b border-white/10 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setReviewSubMode('QUICK')}
              className={`px-3 py-1 rounded-[4px] border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition ${
                reviewSubMode === 'QUICK'
                  ? 'bg-theme-accent text-[#0D0420] border-theme-accent'
                  : 'bg-[#0D0420]/70 border-white/12 text-[#B6A6D8] hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Review nhanh &amp; Ghi chú</span>
            </button>
            <button
              type="button"
              onClick={() => setReviewSubMode('MULTI_TIER')}
              className={`px-3 py-1 rounded-[4px] border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition ${
                reviewSubMode === 'MULTI_TIER'
                  ? 'bg-emerald-500 text-[#091812] border-emerald-400'
                  : 'bg-[#0D0420]/70 border-white/12 text-[#B6A6D8] hover:text-white'
              }`}
            >
              <Stamp className="w-3.5 h-3.5" />
              <span>Quy trình ký số 3 cấp</span>
            </button>
          </div>

          {reviewSubMode === 'QUICK' ? (
            <QuestionQuickReviewPanel
              question={question}
              onReviewSaved={(updatedQ, status, notes) => {
                onReviewSaved?.(updatedQ, status, notes);
              }}
            />
          ) : (
            <MultiTierApprovalPanel
              question={question}
              onUpdated={(updatedQ) => {
                onQuestionUpdated?.(updatedQ);
                onShowToast?.(
                  'Ký số Hội đồng',
                  `Đã cập nhật trạng thái câu hỏi #${updatedQ.id}`,
                  'success'
                );
              }}
            />
          )}
        </div>
      )}

      {activeTab === 'AI_AUDIT' && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="px-4 py-2 bg-[#14072B] border-b border-white/10 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAuditSubMode('LEGAL')}
              className={`px-3 py-1 rounded-[4px] border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition ${
                auditSubMode === 'LEGAL'
                  ? 'bg-theme-accent text-[#0D0420] border-theme-accent'
                  : 'bg-[#0D0420]/70 border-white/12 text-[#B6A6D8] hover:text-white'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Đối soát pháp quy AI</span>
            </button>
            <button
              type="button"
              onClick={() => setAuditSubMode('IRT')}
              className={`px-3 py-1 rounded-[4px] border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition ${
                auditSubMode === 'IRT'
                  ? 'bg-amber-400 text-[#190839] border-amber-300'
                  : 'bg-[#0D0420]/70 border-white/12 text-[#B6A6D8] hover:text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Phân tích khảo thí IRT</span>
            </button>
          </div>

          {auditSubMode === 'LEGAL' ? (
            <QuestionQualityReviewPanel
              isActive={isOpen && activeTab === 'AI_AUDIT' && auditSubMode === 'LEGAL'}
              question={question}
              onQuestionUpdated={(updatedQ) => {
                onQuestionUpdated?.(updatedQ);
              }}
              onShowToast={onShowToast}
            />
          ) : (
            <PsychometricAnalysisPanel
              isActive={isOpen && activeTab === 'AI_AUDIT' && auditSubMode === 'IRT'}
              question={question}
            />
          )}
        </div>
      )}

      {activeTab === 'VARIANTS' && (
        <QuestionVariantsPanel
          question={question}
          onVariantsAdded={(count) => {
            onShowToast?.(
              'Sinh biến thể đề thi',
              `Đã lưu ${count} biến thể mới vào Ngân hàng câu hỏi.`,
              'success'
            );
          }}
        />
      )}

      {activeTab === 'HISTORY' && (
        <QuestionHistoryPanel
          question={question}
          onRevertSuccess={(updatedQ) => {
            onRevertSuccess?.(updatedQ);
          }}
        />
      )}
    </ResponsiveModal>
  );
};
