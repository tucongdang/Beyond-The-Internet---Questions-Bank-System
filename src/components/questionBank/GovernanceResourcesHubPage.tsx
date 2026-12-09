import React, { useEffect, useState } from 'react';
import { FolderPlus, Scale, Sparkles, Users } from 'lucide-react';
import { GovernanceSubTab, LegalDocument, QuestionItem } from '../../types';
import { questionBankManager } from '../../services/questionBankManager';
import { CategoriesManagementPanel } from './management/CategoriesManagementPanel';
import { TagsManagementPanel } from './management/TagsManagementPanel';
import { SmartTaggingPanel } from './management/SmartTaggingPanel';
import { UserRbacManagementPanel } from './management/UserRbacManagementPanel';
import { LegalDocumentLibrary } from './LegalDocumentLibrary';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap } from '../../utils/hapticUtils';

interface GovernanceResourcesHubPageProps {
  defaultSubTab?: GovernanceSubTab;
  subTabTriggerNonce?: number;
  onSubTabChange?: (sub: GovernanceSubTab) => void;
  questions: QuestionItem[];
  smartTagTargetQuestion?: QuestionItem | null;
  smartTagSelectedQuestions?: QuestionItem[];
  onQuestionsUpdated?: () => void;
  onShowToast?: (
    title: string,
    message: string,
    type?: 'success' | 'error' | 'warning' | 'info'
  ) => void;
  onSelectLegalDocForAI?: (doc: LegalDocument) => void;
  onUserChanged?: () => void;
  onLogout?: () => void;
}

export const GovernanceResourcesHubPage: React.FC<GovernanceResourcesHubPageProps> = ({
  defaultSubTab = 'CATEGORIES',
  subTabTriggerNonce = 0,
  onSubTabChange,
  questions,
  smartTagTargetQuestion,
  smartTagSelectedQuestions = [],
  onQuestionsUpdated,
  onShowToast,
  onSelectLegalDocForAI,
  onUserChanged,
  onLogout
}) => {
  const [activeSub, setActiveSub] = useState<GovernanceSubTab>(defaultSubTab);
  const [customTags, setCustomTags] = useState<string[]>(() => questionBankManager.getCustomTags());
  const [categoriesCount, setCategoriesCount] = useState<number>(
    () => questionBankManager.getCustomCategories().length
  );
  const [usersCount, setUsersCount] = useState<number>(() => questionBankManager.getUsers().length);
  const [docsCount, setDocsCount] = useState<number>(() => questionBankManager.getDocuments().length);

  useEffect(() => {
    setActiveSub(defaultSubTab);
  }, [defaultSubTab, subTabTriggerNonce]);

  useEffect(() => {
    const syncMeta = () => {
      setCustomTags(questionBankManager.getCustomTags());
      setCategoriesCount(questionBankManager.getCustomCategories().length);
      setUsersCount(questionBankManager.getUsers().length);
      setDocsCount(questionBankManager.getDocuments().length);
    };
    syncMeta();
    return questionBankManager.subscribe(syncMeta);
  }, []);

  const handleSelectSub = (sub: GovernanceSubTab) => {
    vibrateTap();
    soundFx.playClick();
    setActiveSub(sub);
    onSubTabChange?.(sub);
  };

  const isCategoriesOrTags = activeSub === 'CATEGORIES' || activeSub === 'TAGS';

  return (
    <div className="space-y-5 font-sans animate-fadeIn">
      {/* Unified Governance & Legal Header Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div
          role="tablist"
          aria-label="Phân khu Quản trị và Học liệu"
          className="flex items-center gap-1 overflow-x-auto custom-scrollbar"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isCategoriesOrTags}
            onClick={() => handleSelectSub(activeSub === 'TAGS' ? 'TAGS' : 'CATEGORIES')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-[4px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isCategoriesOrTags
                ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
            }`}
          >
            <FolderPlus className="w-3.5 h-3.5 shrink-0" />
            <span>Danh Mục &amp; Thẻ</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSub === 'SMART_TAGGING'}
            onClick={() => handleSelectSub('SMART_TAGGING')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-[4px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeSub === 'SMART_TAGGING'
                ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-300 shrink-0" />
            <span>Gắn Thẻ Thông Minh AI</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSub === 'USERS_RBAC'}
            onClick={() => handleSelectSub('USERS_RBAC')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-[4px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeSub === 'USERS_RBAC'
                ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span>Phân Quyền RBAC</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSub === 'LEGAL_DOCS'}
            onClick={() => handleSelectSub('LEGAL_DOCS')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-[4px] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeSub === 'LEGAL_DOCS'
                ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>Thư Viện Pháp Lý</span>
          </button>
        </div>

        {/* Clean Unboxed Counts */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#B6A6D8]/70 font-mono tabular-nums shrink-0">
          <span>
            Danh mục: <strong className="text-white">{categoriesCount}</strong>
          </span>
          <span className="text-white/25" aria-hidden="true">·</span>
          <span>
            Thẻ: <strong className="text-white">{customTags.length}</strong>
          </span>
          <span className="text-white/25" aria-hidden="true">·</span>
          <span>
            Nhân sự: <strong className="text-white">{usersCount}</strong>
          </span>
          <span className="text-white/25" aria-hidden="true">·</span>
          <span>
            Văn bản: <strong className="text-white">{docsCount}</strong>
          </span>
        </div>
      </div>

      {(activeSub === 'CATEGORIES' || activeSub === 'TAGS') && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
          <CategoriesManagementPanel questions={questions} onUpdated={onQuestionsUpdated} />
          <TagsManagementPanel tags={customTags} onUpdated={onQuestionsUpdated} />
        </div>
      )}

      {activeSub === 'SMART_TAGGING' && (
        <SmartTaggingPanel
          targetQuestion={smartTagTargetQuestion}
          selectedQuestions={smartTagSelectedQuestions}
          allQuestions={questions}
          onShowToast={onShowToast}
          onQuestionUpdated={() => onQuestionsUpdated?.()}
        />
      )}

      {activeSub === 'USERS_RBAC' && (
        <UserRbacManagementPanel onUserChanged={onUserChanged} onLogout={onLogout} />
      )}

      {activeSub === 'LEGAL_DOCS' && (
        <LegalDocumentLibrary onSelectForAI={(doc) => onSelectLegalDocForAI?.(doc)} />
      )}
    </div>
  );
};
