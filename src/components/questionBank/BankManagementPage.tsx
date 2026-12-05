import React, { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  FolderPlus,
  Tag,
  Sparkles,
  ShieldAlert,
  TrendingUp,
  Dices,
  Users
} from 'lucide-react';
import { GeneratedExam, QuestionItem } from '../../types';
import { questionBankManager } from '../../services/questionBankManager';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap } from '../../utils/hapticUtils';
import { CategoriesManagementPanel } from './management/CategoriesManagementPanel';
import { TagsManagementPanel } from './management/TagsManagementPanel';
import { SmartTaggingPanel } from './management/SmartTaggingPanel';
import { DuplicateCheckerPanel } from './management/DuplicateCheckerPanel';
import { DifficultyAdvisorPanel } from './management/DifficultyAdvisorPanel';
import { MockExamGeneratorPanel } from './management/MockExamGeneratorPanel';
import { UserRbacManagementPanel } from './management/UserRbacManagementPanel';

export type ManagementSectionKey =
  | 'CATEGORIES'
  | 'TAGS'
  | 'SMART_TAGGING'
  | 'DUPLICATES'
  | 'DIFFICULTY'
  | 'EXAM_GENERATOR'
  | 'USERS_RBAC';

interface BankManagementPageProps {
  defaultSection?: ManagementSectionKey;
  sectionTriggerNonce?: number;
  questions: QuestionItem[];
  smartTagTargetQuestion?: QuestionItem | null;
  smartTagSelectedQuestions?: QuestionItem[];
  onQuestionsUpdated?: () => void;
  onEditQuestion?: (question: QuestionItem) => void;
  onShowToast?: (title: string, message: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
  onExamCreated?: (exam: GeneratedExam) => void;
  onUserChanged?: () => void;
  onLogout?: () => void;
}

export const BankManagementPage: React.FC<BankManagementPageProps> = ({
  defaultSection = 'CATEGORIES',
  sectionTriggerNonce = 0,
  questions,
  smartTagTargetQuestion,
  smartTagSelectedQuestions = [],
  onQuestionsUpdated,
  onEditQuestion,
  onShowToast,
  onExamCreated,
  onUserChanged,
  onLogout
}) => {
  const [activeSection, setActiveSection] = useState<ManagementSectionKey>(defaultSection);
  const [customTags, setCustomTags] = useState<string[]>(() => questionBankManager.getCustomTags());

  useEffect(() => {
    setActiveSection(defaultSection);
  }, [defaultSection, sectionTriggerNonce]);

  useEffect(() => {
    const syncTags = () => setCustomTags(questionBankManager.getCustomTags());
    syncTags();
    return questionBankManager.subscribe(syncTags);
  }, []);

  const navItems: Array<{
    key: ManagementSectionKey;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
  }> = [
    {
      key: 'CATEGORIES',
      label: 'Danh mục & Phân loại AI',
      icon: <FolderPlus className="w-3.5 h-3.5" />,
      badge: questionBankManager.getCustomCategories().length
    },
    {
      key: 'TAGS',
      label: 'Thẻ & Nhãn',
      icon: <Tag className="w-3.5 h-3.5" />,
      badge: customTags.length
    },
    {
      key: 'SMART_TAGGING',
      label: 'Gắn thẻ thông minh',
      icon: <Sparkles className="w-3.5 h-3.5" />
    },
    {
      key: 'DUPLICATES',
      label: 'Kiểm tra trùng lặp',
      icon: <ShieldAlert className="w-3.5 h-3.5" />
    },
    {
      key: 'DIFFICULTY',
      label: 'Chuẩn hóa độ khó',
      icon: <TrendingUp className="w-3.5 h-3.5" />
    },
    {
      key: 'EXAM_GENERATOR',
      label: 'Tạo đề thi thử AI',
      icon: <Dices className="w-3.5 h-3.5" />
    },
    {
      key: 'USERS_RBAC',
      label: 'Thành viên & RBAC',
      icon: <Users className="w-3.5 h-3.5" />,
      badge: questionBankManager.getUsers().length
    }
  ];

  const handleSelectSection = (key: ManagementSectionKey) => {
    vibrateTap();
    soundFx.playClick();
    setActiveSection(key);
  };

  return (
    <div className="space-y-5 font-sans animate-fadeIn">
      {/* Unified Header & Horizontal Section Tabs */}
      <section className="rounded-[6px] bg-[#14072B] border border-white/10 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-[6px] bg-[#F7CAC9]/15 border border-[#F7CAC9]/35 text-[#F7CAC9] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">
                Quản Lý Nghiệp Vụ Ngân Hàng Câu Hỏi
              </h2>
              <p className="text-xs text-[#B6A6D8] mt-0.5">
                Không gian chuyên biệt quản trị danh mục, thẻ tri thức, chống trùng lặp, chuẩn hóa độ khó, tạo đề cân bằng và phân quyền RBAC.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs shrink-0">
            <div className="px-3 py-1.5 rounded-[4px] bg-[#190839] border border-white/12 text-[#E5DBF7]">
              Kho hiện có:{' '}
              <strong className="font-mono tabular-nums text-[#F7CAC9]">{questions.length}</strong> câu
            </div>
          </div>
        </div>

        {/* Single-line Horizontal Sub-Navigation */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#120529] flex items-center gap-1.5 overflow-x-auto custom-scrollbar">
          {navItems.map((item) => {
            const isActive = activeSection === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelectSection(item.key)}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#F7CAC9] text-[#190839] border-[#F7CAC9] font-bold'
                    : 'bg-[#190839]/70 text-[#E5DBF7]/85 border-white/10 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`font-mono tabular-nums text-[10.5px] px-1.5 py-0.2 rounded-[3px] ${
                      isActive ? 'bg-[#190839]/15 text-[#190839]' : 'bg-white/10 text-[#B6A6D8]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Business Management Workspace Content */}
      <div>
        {activeSection === 'CATEGORIES' && (
          <CategoriesManagementPanel
            questions={questions}
            onUpdated={onQuestionsUpdated}
          />
        )}

        {activeSection === 'TAGS' && (
          <TagsManagementPanel
            tags={customTags}
            onUpdated={onQuestionsUpdated}
          />
        )}

        {activeSection === 'SMART_TAGGING' && (
          <SmartTaggingPanel
            targetQuestion={smartTagTargetQuestion}
            selectedQuestions={smartTagSelectedQuestions}
            allQuestions={questions}
            onShowToast={onShowToast}
            onQuestionUpdated={() => onQuestionsUpdated?.()}
          />
        )}

        {activeSection === 'DUPLICATES' && (
          <DuplicateCheckerPanel
            questions={questions}
            onEditQuestion={onEditQuestion}
            onUpdated={onQuestionsUpdated}
          />
        )}

        {activeSection === 'DIFFICULTY' && (
          <DifficultyAdvisorPanel
            questions={questions}
            onApplyComplete={(updatedCount) => {
              onQuestionsUpdated?.();
              onShowToast?.(
                'Chuẩn hóa độ khó thành công',
                `Đã cập nhật mức độ nhận thức cho ${updatedCount} câu hỏi theo đề xuất của AI Difficulty Advisor.`,
                'success'
              );
            }}
          />
        )}

        {activeSection === 'EXAM_GENERATOR' && (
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

        {activeSection === 'USERS_RBAC' && (
          <UserRbacManagementPanel
            onUserChanged={onUserChanged}
            onLogout={onLogout}
          />
        )}
      </div>
    </div>
  );
};
