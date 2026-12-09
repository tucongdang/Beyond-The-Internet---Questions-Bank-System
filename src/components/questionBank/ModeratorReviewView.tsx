import React, { useState, useMemo, useEffect } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  FileEdit,
  Search,
  Sparkles,
  AlertTriangle,
  CheckCheck,
  Edit3,
  Eye,
  ChevronDown,
  BookOpen,
  Scale,
  MessageSquare,
  Send,
  Layers,
  Check,
  X,
  Copy,
  History,
  Printer,
  SlidersHorizontal,
  Wrench
} from 'lucide-react';
import { QuestionItem, ApprovalStatus } from '../../types';
import { questionBankManager } from '../../services/questionBankManager';
import {
  BTI_ROUND_GROUPS,
  COGNITIVE_LEVELS,
  DIGITAL_COMPETENCY_DOMAINS
} from '../../data/digitalCompetencyData';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap, vibrateSuccess, vibrateWarning } from '../../utils/hapticUtils';
import { exportQuestionsToPdf } from '../../utils/printExport';
import { QuestionDetailHubModal } from './QuestionDetailHubModal';
import { getStatusInfo } from '../../services/questionReviewService';
import { HighlightedText } from '../../services/fullTextSearchService';
import { ResponsiveModal } from '../ui/ResponsiveModal';

interface ModeratorReviewViewProps {
  onEditQuestion: (question: QuestionItem) => void;
  onPreviewQuestion?: (question: QuestionItem) => void;
  onSelectQuestionForDetails?: (question: QuestionItem) => void;
  toastMessage?: string | null;
  onShowToast: (msg: string) => void;
}

interface AiAuditResult {
  recommendation: 'APPROVED' | 'REJECTED' | 'NEEDS_REVISION';
  qualityScore: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  legalCheck: {
    isCompliant: boolean;
    notes: string;
  };
  suggestedReviewNotes: string;
  suggestedFixes?: string;
}

export const ModeratorReviewView: React.FC<ModeratorReviewViewProps> = ({
  onEditQuestion,
  onPreviewQuestion,
  onShowToast
}) => {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [currentUser, setCurrentUser] = useState(questionBankManager.getCurrentUser());

  // Filter & Search states
  const [statusTab, setStatusTab] = useState<ApprovalStatus | 'ALL'>('PENDING_REVIEW');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStage, setFilterStage] = useState<string>('ALL');
  const [filterFormat, setFilterFormat] = useState<string>('ALL');
  const [filterLevel, setFilterLevel] = useState<string>('ALL');
  const [filterDomain, setFilterDomain] = useState<string>('ALL');
  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = useState(false);

  // Selection for bulk actions
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Local draft review notes being edited per question ID
  const [editingNotes, setEditingNotes] = useState<Record<string, string>>({});

  // Expanded history logs per question ID
  const [expandedHistory, setExpandedHistory] = useState<Record<string, boolean>>({});
  const [openToolsMenuId, setOpenToolsMenuId] = useState<string | null>(null);

  // AI Audit State
  const [auditingQuestionId, setAuditingQuestionId] = useState<string | null>(null);
  const [auditModalData, setAuditModalData] = useState<{
    question: QuestionItem;
    result: AiAuditResult;
  } | null>(null);

  // Bulk action notes modal
  const [bulkActionModal, setBulkActionModal] = useState<{
    action: 'APPROVE' | 'REJECT' | 'PENDING';
    count: number;
  } | null>(null);
  const [bulkNotes, setBulkNotes] = useState('');
  const [quickReviewQuestion, setQuickReviewQuestion] = useState<QuestionItem | null>(null);
  const [qualityReviewQuestion, setQualityReviewQuestion] = useState<QuestionItem | null>(null);

  useEffect(() => {
    if (!openToolsMenuId) return;
    const handleOutside = () => setOpenToolsMenuId(null);
    window.addEventListener('click', handleOutside);
    return () => window.removeEventListener('click', handleOutside);
  }, [openToolsMenuId]);

  // Subscribe to QuestionBankManager updates
  useEffect(() => {
    const unsub = questionBankManager.subscribe(() => {
      setQuestions([...questionBankManager.getQuestions()]);
      setCurrentUser(questionBankManager.getCurrentUser());
    });
    setQuestions([...questionBankManager.getQuestions()]);
    setCurrentUser(questionBankManager.getCurrentUser());
    return unsub;
  }, []);

  // Quick stats
  const stats = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    let draft = 0;

    questions.forEach(q => {
      if (q.approval_status === 'PENDING_REVIEW') pending++;
      else if (q.approval_status === 'APPROVED') approved++;
      else if (q.approval_status === 'REJECTED') rejected++;
      else draft++;
    });

    return {
      total: questions.length,
      pending,
      approved,
      rejected,
      draft
    };
  }, [questions]);

  // Filter questions according to active tab and filters
  const filteredQuestions = useMemo(() => {
    return questions.filter(q => {
      // Status tab
      if (statusTab !== 'ALL') {
        const qStatus = q.approval_status || 'PENDING_REVIEW';
        if (qStatus !== statusTab) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const qry = searchQuery.toLowerCase().trim();
        const matchId = q.id.toLowerCase().includes(qry);
        const matchText = q.question_text.toLowerCase().includes(qry);
        const matchNotes = (q.review_notes || '').toLowerCase().includes(qry);
        const matchLegal = (q.legal_reference || '').toLowerCase().includes(qry);
        const matchAuthor = (q.created_by || '').toLowerCase().includes(qry);
        const matchKey = (q.correct_key || '').toLowerCase().includes(qry);
        if (!matchId && !matchText && !matchNotes && !matchLegal && !matchAuthor && !matchKey) {
          return false;
        }
      }

      // Filter Stage
      if (filterStage !== 'ALL' && q.stage !== filterStage) {
        return false;
      }

      // Filter Round Format
      if (filterFormat !== 'ALL' && q.round_format !== filterFormat) {
        return false;
      }

      // Filter Cognitive Level
      if (filterLevel !== 'ALL' && q.cognitive_level !== filterLevel) {
        return false;
      }

      // Filter Competency Domain
      if (filterDomain !== 'ALL' && q.digital_competency_domain !== filterDomain) {
        return false;
      }

      return true;
    });
  }, [questions, statusTab, searchQuery, filterStage, filterFormat, filterLevel, filterDomain]);

  // Toggle selection for a question
  const toggleSelect = (id: string) => {
    vibrateTap();
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Select all or deselect visible questions
  const toggleSelectAll = () => {
    vibrateTap();
    if (selectedIds.size === filteredQuestions.length && filteredQuestions.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredQuestions.map(q => q.id)));
    }
  };

  // Handle single question approve
  const handleApprove = (q: QuestionItem) => {
    vibrateSuccess();
    soundFx.playCorrect();
    const notesToSave = editingNotes[q.id] !== undefined ? editingNotes[q.id] : q.review_notes;
    questionBankManager.approveQuestion(q.id, notesToSave);
    onShowToast(`✓ Đã PHÊ DUYỆT câu hỏi [${q.id}] thành công!`);
  };

  // Handle single question reject
  const handleReject = (q: QuestionItem) => {
    vibrateWarning();
    soundFx.playClick();
    const notesToSave = editingNotes[q.id] !== undefined ? editingNotes[q.id] : q.review_notes;
    questionBankManager.rejectQuestion(q.id, notesToSave);
    onShowToast(`✗ Đã TỪ CHỐI câu hỏi [${q.id}] và lưu ghi chú chỉnh sửa.`);
  };

  // Handle set pending
  const handleSetPending = (q: QuestionItem) => {
    vibrateTap();
    const notesToSave = editingNotes[q.id] !== undefined ? editingNotes[q.id] : q.review_notes;
    questionBankManager.setPendingReview(q.id, notesToSave);
    onShowToast(`⏳ Đã chuyển câu hỏi [${q.id}] về trạng thái Chờ Thẩm Định.`);
  };

  // Toggle card expansion (no-op helper kept clean)
  const handleSaveNotesOnly = (q: QuestionItem) => {
    vibrateTap();
    const notesToSave = editingNotes[q.id] || '';
    questionBankManager.updateReviewNotes(q.id, notesToSave);
    onShowToast(`Đã lưu ghi chú thẩm định cho câu hỏi [${q.id}].`);
  };

  // Execute Bulk Action
  const executeBulkAction = () => {
    const ids = Array.from(selectedIds);
    if (!ids.length || !bulkActionModal) return;

    if (bulkActionModal.action === 'APPROVE') {
      questionBankManager.batchApprove(ids, bulkNotes);
      soundFx.playCorrect();
      vibrateSuccess();
      onShowToast(`✓ Đã PHÊ DUYỆT ${ids.length} câu hỏi thành công!`);
    } else if (bulkActionModal.action === 'REJECT') {
      questionBankManager.batchReject(ids, bulkNotes);
      soundFx.playClick();
      vibrateWarning();
      onShowToast(`✗ Đã TỪ CHỐI ${ids.length} câu hỏi và gửi ghi chú thẩm định.`);
    } else if (bulkActionModal.action === 'PENDING') {
      questionBankManager.batchSetPending(ids, bulkNotes);
      vibrateTap();
      onShowToast(`⏳ Đã chuyển ${ids.length} câu hỏi sang Chờ Thẩm Định.`);
    }

    setSelectedIds(new Set());
    setBulkActionModal(null);
    setBulkNotes('');
  };

  // Trigger AI Audit for a single question
  const handleAiAudit = async (q: QuestionItem) => {
    vibrateTap();
    setAuditingQuestionId(q.id);

    try {
      const res = await fetch('/api/ai/audit-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Lỗi khi gọi AI thẩm định.');
      }

      const data = await res.json();
      if (data.success && data.audit) {
        soundFx.playClick();
        setAuditModalData({
          question: q,
          result: data.audit
        });
      }
    } catch (err: any) {
      console.error('AI Audit Error:', err);
      onShowToast(`⚠️ Lỗi AI thẩm định: ${err.message}`);
    } finally {
      setAuditingQuestionId(null);
    }
  };

  // Apply suggested review notes from AI
  const applyAiSuggestedNotes = (questionId: string, suggestedNotes: string) => {
    vibrateTap();
    setEditingNotes(prev => ({
      ...prev,
      [questionId]: suggestedNotes
    }));
    questionBankManager.updateReviewNotes(questionId, suggestedNotes);
    onShowToast(`✓ Đã áp dụng gợi ý AI vào Review Notes của [${questionId}]!`);
    setAuditModalData(null);
  };

  // Preset feedback suggestions
  const presetSnippets = [
    'Đạt chuẩn khảo thí BTI 2026 & TT 02/2025/TT-BGDĐT.',
    'Cần bổ sung trích dẫn điều khoản luật cụ thể.',
    'Phương án gây nhiễu chưa đủ thuyết phục / có thể đa nghĩa.',
    'Cần chuẩn hóa thuật ngữ và chính tả tiếng Việt.',
    'Kiểm tra số lượng chữ cái từ khóa (VCNV / Trả lời ngắn).'
  ];

  return (
    <div className="space-y-4">
      {/* 1. Header Banner & Stats Overview */}
      <div className="bg-[#16082E] p-4 sm:p-5 rounded-[6px] border border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[4px] bg-amber-500/15 text-amber-300 border border-amber-500/35 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Hàng Chờ Thẩm Định &amp; Phê Duyệt
              </h2>
              <p className="text-xs text-[#B6A6D8]">
                Kiểm duyệt 2 vòng theo TT 02/2025/TT-BGDĐT &amp; NĐ 13/2023/NĐ-CP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-[#0D0420]/70 px-3 py-2 rounded-[4px] border border-white/10 self-start lg:self-center shrink-0">
            <div className="w-7 h-7 rounded-[4px] bg-amber-400 text-[#190839] flex items-center justify-center font-bold text-xs shrink-0">
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
            <div className="text-left leading-tight">
              <div className="text-xs font-semibold text-white">
                {currentUser.name}{' '}
                <span className="text-[11px] font-mono text-amber-300">· {currentUser.role}</span>
              </div>
              <div className="text-[11px] text-[#B6A6D8]">
                {currentUser.role === 'SUPER_ADMIN'
                  ? 'Toàn quyền Phê duyệt'
                  : currentUser.role === 'HEAD_EDITOR'
                  ? 'Trưởng Ban Thẩm Định'
                  : 'Cán bộ Khảo thí'}
              </div>
            </div>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div
          role="tablist"
          aria-label="Bộ lọc trạng thái kiểm duyệt"
          className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-4 mt-4 border-t border-white/10 font-sans text-xs"
        >
          {[
            {
              id: 'PENDING_REVIEW' as ApprovalStatus | 'ALL',
              label: 'Chờ Thẩm Định',
              count: stats.pending,
              icon: Clock,
              activeCls: 'bg-amber-400 text-[#190839] font-bold border-amber-300',
              dotCls: 'text-amber-300'
            },
            {
              id: 'APPROVED' as ApprovalStatus | 'ALL',
              label: 'Đã Phê Duyệt',
              count: stats.approved,
              icon: CheckCircle2,
              activeCls: 'bg-emerald-500 text-[#091812] font-bold border-emerald-400',
              dotCls: 'text-emerald-300'
            },
            {
              id: 'REJECTED' as ApprovalStatus | 'ALL',
              label: 'Từ Chối / Sửa',
              count: stats.rejected,
              icon: XCircle,
              activeCls: 'bg-rose-500 text-white font-bold border-rose-400',
              dotCls: 'text-rose-300'
            },
            {
              id: 'DRAFT' as ApprovalStatus | 'ALL',
              label: 'Bản Thảo',
              count: stats.draft,
              icon: FileEdit,
              activeCls: 'bg-[#E5DDF5] text-[#0D0420] font-bold border-white/40',
              dotCls: 'text-[#B6A6D8]'
            },
            {
              id: 'ALL' as ApprovalStatus | 'ALL',
              label: 'Tất Cả',
              count: stats.total,
              icon: Layers,
              activeCls: 'bg-theme-accent text-[#0D0420] font-bold border-theme-accent',
              dotCls: 'text-purple-300'
            }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = statusTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => {
                  vibrateTap();
                  setStatusTab(tab.id);
                  setSelectedIds(new Set());
                }}
                className={`px-3 py-2 rounded-[4px] border flex items-center justify-between gap-2 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? tab.activeCls
                    : 'bg-[#0D0420]/65 border-white/10 text-[#B6A6D8] hover:text-white hover:border-white/25'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0 truncate">
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? '' : tab.dotCls}`} />
                  <span className="truncate">{tab.label}</span>
                </span>
                <span className="font-mono tabular-nums font-bold shrink-0">{tab.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Consolidated Search & Expandable Filters Bar */}
      <div className="bg-[#16082E] border border-white/10 p-3.5 rounded-[6px] space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {/* Search box */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Tìm theo ID, câu hỏi, căn cứ luật, ghi chú..."
              className="fluent-input w-full pl-8 pr-8 py-2 text-xs text-white placeholder-white/40 bg-[#0D0420]/80 border-white/12 rounded-[4px] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              vibrateTap();
              setIsMoreFiltersOpen(prev => !prev);
            }}
            aria-expanded={isMoreFiltersOpen}
            className={`px-3 py-2 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border whitespace-nowrap shrink-0 ${
              isMoreFiltersOpen || filterStage !== 'ALL' || filterFormat !== 'ALL' || filterLevel !== 'ALL' || filterDomain !== 'ALL'
                ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border-[#F7CAC9]/45'
                : 'bg-[#0D0420]/80 hover:bg-white/[0.06] text-[#E5DDF5] border-white/12'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>Bộ lọc mở rộng</span>
            {(filterStage !== 'ALL' || filterFormat !== 'ALL' || filterLevel !== 'ALL' || filterDomain !== 'ALL') && (
              <span className="font-mono tabular-nums text-[11px] font-bold">
                · {(filterStage !== 'ALL' ? 1 : 0) + (filterFormat !== 'ALL' ? 1 : 0) + (filterLevel !== 'ALL' ? 1 : 0) + (filterDomain !== 'ALL' ? 1 : 0)}
              </span>
            )}
          </button>
        </div>

        {isMoreFiltersOpen && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-white/8 animate-fadeIn">
            <select
              value={filterStage}
              onChange={e => setFilterStage(e.target.value)}
              className="fluent-input fluent-select w-full px-2.5 py-1.5 text-xs text-white bg-[#0D0420]/80 border-white/12 rounded-[4px] focus:outline-none"
            >
              <option value="ALL" className="bg-[#16082E]">Vòng thi: Tất cả</option>
              <option value="VONG_LOAI" className="bg-[#16082E]">Vòng Loại (Bộ GD&amp;ĐT)</option>
              <option value="BAN_KET_1" className="bg-[#16082E]">Bán Kết 1</option>
              <option value="BAN_KET_2" className="bg-[#16082E]">Bán Kết 2</option>
              <option value="BAN_KET_3" className="bg-[#16082E]">Bán Kết 3</option>
              <option value="CHUNG_KET" className="bg-[#16082E]">Chung Kết Toàn Quốc</option>
            </select>

            <select
              value={filterFormat}
              onChange={e => setFilterFormat(e.target.value)}
              className="fluent-input fluent-select w-full px-2.5 py-1.5 text-xs text-white bg-[#0D0420]/80 border-white/12 rounded-[4px] focus:outline-none"
            >
              <option value="ALL" className="bg-[#16082E]">Thể thức: Tất cả</option>
              {Object.entries(BTI_ROUND_GROUPS).map(([k, v]) => (
                <option key={k} value={k} className="bg-[#16082E]">{v.name}</option>
              ))}
            </select>

            <select
              value={filterLevel}
              onChange={e => setFilterLevel(e.target.value)}
              className="fluent-input fluent-select w-full px-2.5 py-1.5 text-xs text-white bg-[#0D0420]/80 border-white/12 rounded-[4px] focus:outline-none"
            >
              <option value="ALL" className="bg-[#16082E]">Độ khó: Tất cả</option>
              {Object.values(COGNITIVE_LEVELS).map(lvl => (
                <option key={lvl.level} value={lvl.level} className="bg-[#16082E]">{lvl.name}</option>
              ))}
            </select>

            <select
              value={filterDomain}
              onChange={e => setFilterDomain(e.target.value)}
              className="fluent-input fluent-select w-full px-2.5 py-1.5 text-xs text-white bg-[#0D0420]/80 border-white/12 rounded-[4px] focus:outline-none"
            >
              <option value="ALL" className="bg-[#16082E]">Miền NL: 6 Miền</option>
              {Object.values(DIGITAL_COMPETENCY_DOMAINS).map(d => (
                <option key={d.key} value={d.key} className="bg-[#16082E]">{d.code}: {d.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Active Bulk Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-xs font-sans">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-sans font-semibold flex items-center gap-1.5 transition cursor-pointer border border-white/15 whitespace-nowrap shrink-0"
            >
              <Check className={`w-3 h-3 ${selectedIds.size === filteredQuestions.length && filteredQuestions.length > 0 ? 'text-emerald-400' : 'opacity-50'}`} />
              <span>
                {selectedIds.size === filteredQuestions.length && filteredQuestions.length > 0 ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
              </span>
            </button>

            {selectedIds.size > 0 && (
              <span className="text-amber-300 font-bold text-xs">
                Đã chọn: <span className="font-mono tabular-nums">{selectedIds.size}</span> câu
              </span>
            )}

            {filteredQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  const exportList = selectedIds.size > 0 
                    ? filteredQuestions.filter(q => selectedIds.has(q.id))
                    : filteredQuestions;
                  exportQuestionsToPdf(exportList, 'Ngân Hàng Câu Hỏi - Bộ Đề Thử Nghiệm');
                  onShowToast(`Đang xuất ${exportList.length} câu hỏi ra PDF...`);
                }}
                className="px-2.5 py-1 rounded bg-sky-500/20 hover:bg-sky-500/40 text-sky-300 font-sans font-semibold flex items-center gap-1.5 transition cursor-pointer border border-sky-500/30 ml-1 whitespace-nowrap shrink-0"
                title={selectedIds.size > 0 ? 'Xuất PDF các câu đã chọn' : 'Xuất PDF danh sách đang lọc'}
              >
                <Printer className="w-3 h-3" />
                <span>Xuất PDF</span>
              </button>
            )}
          </div>

          {/* Bulk Action Buttons */}
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-white/50 text-[11px]">Thao tác hàng loạt:</span>
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setBulkActionModal({ action: 'APPROVE', count: selectedIds.size });
                  setBulkNotes('Đã phê duyệt hàng loạt bởi Hội đồng Khảo thí BTI 2026.');
                }}
                className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1 transition cursor-pointer shadow-sm text-xs whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Duyệt (<span className="font-mono tabular-nums">{selectedIds.size}</span>)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setBulkActionModal({ action: 'REJECT', count: selectedIds.size });
                  setBulkNotes('Yêu cầu tác giả rà soát và chỉnh sửa căn cứ pháp lý & phương án đáp án.');
                }}
                className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1 transition cursor-pointer shadow-sm text-xs whitespace-nowrap shrink-0"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Từ chối (<span className="font-mono tabular-nums">{selectedIds.size}</span>)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setBulkActionModal({ action: 'PENDING', count: selectedIds.size });
                  setBulkNotes('Chuyển lại trạng thái Chờ Thẩm Định.');
                }}
                className="px-3 py-1 rounded bg-amber-600/80 hover:bg-amber-600 text-white font-bold flex items-center gap-1 transition cursor-pointer shadow-sm text-xs whitespace-nowrap shrink-0"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Chờ Duyệt (<span className="font-mono tabular-nums">{selectedIds.size}</span>)</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. Question List / Review Cards */}
      {filteredQuestions.length === 0 ? (
        <div className="p-12 text-center bg-[#14072B]/70 border border-white/12 rounded-[6px] space-y-3 font-sans">
          <div className="w-12 h-12 rounded-[6px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center justify-center mx-auto">
            <CheckCheck className="w-6 h-6" />
          </div>
          <h3 className="text-white font-bold text-sm">
            {statusTab === 'PENDING_REVIEW' 
              ? 'Tuyệt vời! Không còn câu hỏi nào đang chờ thẩm định.'
              : 'Không tìm thấy câu hỏi phù hợp với bộ lọc hiện tại.'}
          </h3>
          <p className="text-[#B6A6D8] text-xs max-w-md mx-auto">
            {statusTab === 'PENDING_REVIEW' 
              ? 'Tất cả câu hỏi trong ngân hàng đã được duyệt hoặc xử lý. Bạn có thể xem các tab "Đã Phê Duyệt" hoặc "Tất Cả".'
              : 'Hãy thử thay đổi từ khóa tìm kiếm hoặc điều chỉnh các tiêu chí lọc.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredQuestions.map((q) => {
            const isSelected = selectedIds.has(q.id);
            const currentNotes = editingNotes[q.id] !== undefined ? editingNotes[q.id] : (q.review_notes || '');
            const hasNotesChanged = editingNotes[q.id] !== undefined && editingNotes[q.id] !== (q.review_notes || '');
            const isAuditingThis = auditingQuestionId === q.id;
            const isToolsMenuOpen = openToolsMenuId === q.id;
            const statusTextCls =
              q.approval_status === 'APPROVED'
                ? 'text-emerald-300'
                : q.approval_status === 'REJECTED' || q.approval_status === 'NEEDS_REVISION'
                ? 'text-rose-300'
                : q.approval_status === 'PENDING_REVIEW'
                ? 'text-amber-300'
                : 'text-[#B6A6D8]';

            return (
              <div
                key={q.id}
                className={`bg-[#16082E] rounded-[6px] border transition-colors ${
                  isSelected
                    ? 'border-theme-accent bg-theme-accent/[0.06]'
                    : 'border-white/10 hover:border-white/20'
                }`}
              >
                {/* Top Question Header Bar */}
                <div className="px-4 py-3 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 flex-wrap text-xs font-sans">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(q.id)}
                      className="w-4 h-4 rounded border-white/30 text-amber-500 focus:ring-amber-400 bg-black/50 cursor-pointer"
                    />
                    <span className="font-mono tabular-nums font-bold text-theme-accent">#{q.id}</span>
                    <span className="text-white/25">·</span>
                    <span className="font-semibold text-sky-300">
                      <span className="font-mono">{q.stage}</span> · {q.round_name || q.round_format}
                    </span>
                    <span className="text-white/25">·</span>
                    <span className="text-amber-300 font-semibold">
                      {COGNITIVE_LEVELS[q.cognitive_level]?.name || q.cognitive_level}
                    </span>
                    {q.digital_competency_domain && (
                      <>
                        <span className="text-white/25">·</span>
                        <span className="text-purple-300 font-mono">
                          {DIGITAL_COMPETENCY_DOMAINS[q.digital_competency_domain]?.code || q.digital_competency_domain}
                          {q.digital_sub_competency ? ` (${q.digital_sub_competency})` : ''}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Right Status & Metadata */}
                  <div className="flex items-center gap-2.5 shrink-0 flex-wrap font-sans text-xs">
                    <span className={`font-semibold flex items-center gap-1 whitespace-nowrap ${statusTextCls}`}>
                      {q.approval_status === 'APPROVED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {(q.approval_status === 'REJECTED' || q.approval_status === 'NEEDS_REVISION') && (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {q.approval_status === 'PENDING_REVIEW' && <Clock className="w-3.5 h-3.5" />}
                      <span>{getStatusInfo(q.approval_status).label}</span>
                    </span>

                    {q.approved_by && (
                      <span className="text-[11px] text-emerald-300/90" title="Kiểm duyệt viên đã phê duyệt">
                        · Duyệt: {q.approved_by}
                      </span>
                    )}

                    <span className="text-[11px] text-[#B6A6D8]">
                      · Tác giả: {q.created_by || 'Khảo thí viên'}
                    </span>
                  </div>
                </div>

                {/* Main Content Area */}
                <div className="p-3.5 sm:p-4 space-y-3">
                  {/* Question Stem / Text */}
                  <div className="text-white text-sm leading-relaxed font-sans font-medium">
                    <span className="text-theme-accent font-sans font-bold mr-1.5">Câu hỏi:</span>
                    <HighlightedText text={q.question_text} searchQuery={searchQuery} />
                  </div>

                  {/* Formatted Answer / Structure Breakdown */}
                  {q.round_type === 'MULTIPLE_CHOICE' || q.round_format === 'BGD_MULTIPLE_CHOICE' || q.round_format === 'KD_TRAC_NGHIEM_ABCD' || q.round_format === 'VD_AID_4' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-sans text-xs pt-1">
                      {['A', 'B', 'C', 'D'].map(key => {
                        const optText = (q.options as Record<string, string>)?.[key];
                        const isCorrect = q.correct_key === key;
                        if (!optText) return null;
                        return (
                          <div
                            key={key}
                            className={`fluent-option-btn p-2 rounded-[4px] flex items-start gap-2 ${
                              isCorrect ? 'selected font-semibold' : ''
                            }`}
                          >
                            <span className={`fluent-option-badge w-4 h-4 flex items-center justify-center font-bold text-[10px] shrink-0 font-mono ${
                              isCorrect ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-black' : 'text-white/80'
                            }`}>
                              {key}
                            </span>
                            <span className="flex-1 leading-snug text-white/90">
                              <HighlightedText text={optText} searchQuery={searchQuery} />
                            </span>
                            {isCorrect && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : q.round_type === 'TRUE_FALSE_4' || q.round_format === 'BGD_TRUE_FALSE_4' ? (
                    <div className="pt-2 border-t border-white/8 space-y-1.5 text-xs font-sans">
                      <span className="text-purple-300 font-semibold block text-[11px]">4 Mệnh đề Đúng/Sai</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {q.options && typeof q.options === 'object' && Object.entries(q.options).map(([k, val]) => {
                          const isTrue = (typeof val === 'object' && (val as any).isCorrect) || (typeof val === 'string' && val.includes('ĐÚNG'));
                          return (
                            <div key={k} className="flex items-center justify-between gap-2 p-2 rounded-[4px] bg-white/[0.025] border border-white/8">
                              <span className="text-white/90">
                                <strong className="text-purple-300 font-mono mr-1">{k})</strong> {typeof val === 'string' ? val : (val as any).text}
                              </span>
                              <span className={`font-bold text-[11px] shrink-0 ${isTrue ? 'text-emerald-300' : 'text-rose-300'}`}>
                                {isTrue ? 'Đúng' : 'Sai'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : q.round_type === 'VCNV' || q.round_format === 'VCNV_HANG_NGANG' ? (
                    <div className="pt-2 border-t border-white/8 space-y-1 text-xs font-sans">
                      <div className="flex items-center justify-between text-amber-300 font-semibold">
                        <span>Từ khóa VCNV: <span className="font-mono">{(q.obstacle_info as any)?.obstacleKeyword || q.correct_key}</span></span>
                        <span className="text-[#B6A6D8] font-normal">
                          <span className="font-mono tabular-nums">{(q.obstacle_info as any)?.clues?.length || 4}</span> hàng ngang + Trung Tâm + Hiểm Họa
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#B6A6D8]">
                        Hiểm họa: {(q.obstacle_info as any)?.riskQuestion || 'Chưa thiết lập'} (Đ/A: {(q.obstacle_info as any)?.riskAnswer || 'Chưa có'})
                      </p>
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-white/8 text-xs font-sans flex items-center justify-between gap-2">
                      <span className="text-emerald-300">
                        <strong>Đáp án chuẩn:</strong> <span className="font-mono">{q.correct_key}</span>
                      </span>
                      <span className="text-white/45 text-[11px] font-mono tabular-nums">
                        {q.correct_key ? `${q.correct_key.length} ký tự` : ''}
                      </span>
                    </div>
                  )}

                  {/* Explanation & Legal Basis (Flat hairline section) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2.5 border-t border-white/8 text-xs font-sans">
                    <div className="space-y-1">
                      <span className="text-[#B6A6D8] text-[11px] flex items-center gap-1.5 font-semibold">
                        <BookOpen className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        <span>Giải thích đáp án</span>
                      </span>
                      <p className="text-slate-300 text-xs leading-relaxed">
                        {q.explanation ? <HighlightedText text={q.explanation} searchQuery={searchQuery} /> : 'Chưa có nội dung giải thích chi tiết.'}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[#B6A6D8] text-[11px] flex items-center gap-1.5 font-semibold">
                        <Scale className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>Căn cứ pháp lý</span>
                      </span>
                      <p className="text-amber-200/90 text-xs leading-relaxed">
                        <HighlightedText text={q.legal_reference || 'Thông tư 02/2025/TT-BGDĐT & Nghị định 13/2023/NĐ-CP'} searchQuery={searchQuery} />
                      </p>
                    </div>
                  </div>

                  {/* 4. MODERATOR REVIEW NOTES SECTION */}
                  <div className="pt-2.5 border-t border-white/8 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-amber-300 text-xs font-sans font-semibold flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                        <span>Ghi chú thẩm định</span>
                        {q.approval_status === 'REJECTED' && (
                          <span className="text-rose-400 text-[11px] font-normal">(Lý do từ chối &amp; yêu cầu sửa)</span>
                        )}
                      </label>

                      {hasNotesChanged && (
                        <button
                          type="button"
                          onClick={() => handleSaveNotesOnly(q)}
                          className="fluent-btn-secondary px-2.5 py-0.5 rounded-[4px] text-amber-300 text-[11px] font-sans font-semibold cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <Send className="w-3 h-3" />
                          <span>Lưu ghi chú</span>
                        </button>
                      )}
                    </div>

                    <textarea
                      rows={2}
                      value={currentNotes}
                      onChange={e => {
                        const val = e.target.value;
                        setEditingNotes(prev => ({
                          ...prev,
                          [q.id]: val
                        }));
                      }}
                      placeholder="Nhập nhận xét thẩm định, phân tích tính chuẩn xác hoặc lý do phê duyệt/từ chối..."
                      className="fluent-input fluent-textarea w-full px-3 py-2 text-xs text-amber-100 placeholder-amber-200/35 bg-[#0D0420]/70 border-white/12 rounded-[4px] focus:outline-none leading-relaxed font-sans"
                    />

                    {/* Quick Preset Feedback Links */}
                    <div className="flex items-center gap-x-3 gap-y-1 flex-wrap pt-0.5 font-sans text-[11px]">
                      <span className="text-[#B6A6D8]/70">Mẫu nhanh:</span>
                      {presetSnippets.map(snippet => (
                        <button
                          key={snippet}
                          type="button"
                          onClick={() => {
                            vibrateTap();
                            const newNotes = currentNotes ? `${currentNotes.trim()}\n${snippet}` : snippet;
                            setEditingNotes(prev => ({
                              ...prev,
                              [q.id]: newNotes
                            }));
                            questionBankManager.updateReviewNotes(q.id, newNotes);
                            onShowToast(`Đã thêm ghi chú: "${snippet.slice(0, 30)}..."`);
                          }}
                          className="text-[#B6A6D8] hover:text-amber-300 hover:underline transition cursor-pointer text-left"
                        >
                          + {snippet}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 5. MODERATOR ACTION BUTTONS BAR */}
                  <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
                    {/* Left: Primary Inspect + Consolidated Tools Menu */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          vibrateTap();
                          soundFx.playClick();
                          setQuickReviewQuestion(q);
                        }}
                        className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-amber-200 border-amber-400/35 flex items-center gap-1.5 transition cursor-pointer font-semibold whitespace-nowrap shrink-0"
                        title="Mở hộp thoại Review nhanh & Ký số Hội đồng"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                        <span>Review nhanh</span>
                      </button>

                      {onPreviewQuestion && (
                        <button
                          type="button"
                          onClick={() => {
                            vibrateTap();
                            soundFx.playClick();
                            onPreviewQuestion(q);
                          }}
                          className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-emerald-300 border-emerald-500/35 flex items-center gap-1.5 transition cursor-pointer font-semibold whitespace-nowrap shrink-0"
                          title="Xem trước nội dung câu hỏi & thử nghiệm đồng hồ đếm ngược"
                        >
                          <Eye className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Xem trước</span>
                        </button>
                      )}

                      <div className="relative" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => {
                            vibrateTap();
                            setOpenToolsMenuId((prev) => (prev === q.id ? null : q.id));
                          }}
                          className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-[#E5DBF7] border-white/15 flex items-center gap-1.5 transition cursor-pointer font-semibold whitespace-nowrap shrink-0"
                        >
                          <Wrench className="w-3.5 h-3.5 text-[#B6A6D8]" />
                          <span>{isAuditingThis ? 'Đang AI Thẩm Định...' : 'Công cụ & Thẩm định'}</span>
                          <ChevronDown className="w-3.5 h-3.5 text-[#B6A6D8]" />
                        </button>

                        {isToolsMenuOpen && (
                          <div className="absolute left-0 bottom-full mb-1.5 w-60 rounded-[6px] bg-[#16082E] border border-white/20 shadow-xl py-1 z-30">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenToolsMenuId(null);
                                vibrateTap();
                                soundFx.playClick();
                                setQualityReviewQuestion(q);
                              }}
                              className="w-full px-3 py-2 text-left text-xs text-amber-200 hover:bg-white/[0.08] flex items-center gap-2 cursor-pointer"
                            >
                              <Scale className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                              <span>Thẩm định Deep Research</span>
                            </button>

                            <button
                              type="button"
                              disabled={isAuditingThis}
                              onClick={() => {
                                setOpenToolsMenuId(null);
                                handleAiAudit(q);
                              }}
                              className="w-full px-3 py-2 text-left text-xs text-purple-200 hover:bg-white/[0.08] flex items-center gap-2 cursor-pointer disabled:opacity-50"
                            >
                              <Sparkles className={`w-3.5 h-3.5 text-purple-300 shrink-0 ${isAuditingThis ? 'animate-spin' : ''}`} />
                              <span>AI Thẩm định tự động</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setOpenToolsMenuId(null);
                                vibrateTap();
                                onEditQuestion(q);
                              }}
                              className="w-full px-3 py-2 text-left text-xs text-white hover:bg-white/[0.08] flex items-center gap-2 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                              <span>Sửa chi tiết câu hỏi</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setOpenToolsMenuId(null);
                                setExpandedHistory(prev => ({ ...prev, [q.id]: !prev[q.id] }));
                              }}
                              className="w-full px-3 py-2 text-left text-xs text-[#E5DBF7] hover:bg-white/[0.08] flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <span className="flex items-center gap-2">
                                <History className="w-3.5 h-3.5 text-[#B6A6D8] shrink-0" />
                                <span>Nhật ký lịch sử</span>
                              </span>
                              <span className="font-mono tabular-nums text-[11px] text-[#B6A6D8]">
                                {q.activity_logs?.length || 0}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Decision Action Controls */}
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                      {q.approval_status !== 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() => handleApprove(q)}
                          className="fluent-btn-primary px-4 py-1.5 rounded-[4px] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
                          title="Phê duyệt câu hỏi này vào ngân hàng chính thức"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#190839]" />
                          <span>Phê Duyệt</span>
                        </button>
                      )}

                      {q.approval_status !== 'REJECTED' && (
                        <button
                          type="button"
                          onClick={() => handleReject(q)}
                          className="fluent-btn-secondary px-3.5 py-1.5 rounded-[4px] text-rose-300 hover:text-white hover:bg-rose-600/50 border-rose-500/40 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
                          title="Từ chối câu hỏi và yêu cầu tác giả chỉnh sửa"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Từ Chối</span>
                        </button>
                      )}

                      {q.approval_status !== 'PENDING_REVIEW' && (
                        <button
                          type="button"
                          onClick={() => handleSetPending(q)}
                          className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-amber-300 hover:text-white border-amber-500/40 flex items-center gap-1 transition cursor-pointer text-xs whitespace-nowrap shrink-0"
                          title="Chuyển lại về trạng thái chờ thẩm định"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Chờ Duyệt</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 6. HISTORY LOGS */}
                  {expandedHistory[q.id] && (
                    <div className="pt-3 mt-1 border-t border-white/10 animate-in slide-in-from-top-2">
                      <h4 className="text-xs font-sans font-semibold text-white/50 mb-2 flex items-center gap-1.5 uppercase">
                        <History className="w-3.5 h-3.5" />
                        Nhật ký hoạt động
                      </h4>
                      {(!q.activity_logs || q.activity_logs.length === 0) ? (
                        <div className="text-[11px] text-white/40 italic py-2 px-3 bg-black/20 rounded font-sans">
                          Không có dữ liệu lịch sử hoạt động cho câu hỏi này.
                        </div>
                      ) : (
                        <div className="space-y-1.5 max-h-[150px] overflow-y-auto pr-2 custom-scrollbar">
                          {q.activity_logs.map(log => (
                            <div key={log.id} className="text-xs font-sans bg-black/40 rounded p-2 flex items-start justify-between gap-3 border border-white/5 hover:border-white/10 transition">
                              <div>
                                <div className="flex items-center gap-1.5 mb-1">
                                  <span className={`font-mono font-bold ${
                                    log.action === 'CREATED' ? 'text-emerald-400' :
                                    log.action === 'EDITED' ? 'text-sky-400' :
                                    log.action === 'STATUS_CHANGED' ? 'text-amber-400' :
                                    log.action === 'NOTE_ADDED' ? 'text-purple-400' :
                                    'text-rose-400'
                                  }`}>
                                    {log.action}
                                  </span>
                                  <span className="text-white/40 text-[10px]">•</span>
                                  <span className="text-white/80 font-medium">{log.user}</span>
                                </div>
                                {log.details && (
                                  <p className="text-white/60 text-[11px] mt-0.5">{log.details}</p>
                                )}
                              </div>
                              <span className="text-white/40 text-[10px] font-mono tabular-nums whitespace-nowrap">
                                {new Date(log.timestamp).toLocaleString('vi-VN', {
                                  hour: '2-digit', minute: '2-digit', 
                                  day: '2-digit', month: '2-digit', year: 'numeric'
                                })}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 6. AI AUDIT RESULT MODAL */}
      <ResponsiveModal
        isOpen={Boolean(auditModalData)}
        onClose={() => setAuditModalData(null)}
        maxWidth="2xl"
        title="Báo Cáo Thẩm Định Tự Động AI"
        subtitle="Phân tích chất lượng khảo thí & đối soát pháp quy BTI 2026"
        icon={<Sparkles className="w-4 h-4 text-[#0D0420]" />}
        bodyClassName="space-y-4 font-sans text-xs"
        footer={
          auditModalData ? (
            <div className="flex items-center justify-between gap-3 w-full">
              <button
                type="button"
                onClick={() => setAuditModalData(null)}
                className="fluent-btn-secondary px-4 py-2 text-xs cursor-pointer"
              >
                Đóng
              </button>

              <button
                type="button"
                onClick={() => applyAiSuggestedNotes(auditModalData.question.id, auditModalData.result.suggestedReviewNotes)}
                className="fluent-btn-primary px-4 py-2 font-semibold cursor-pointer flex items-center gap-1.5 text-xs"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Áp Dụng Vào Review Notes</span>
              </button>
            </div>
          ) : null
        }
      >
        {auditModalData && (
          <>
            {/* Question summary */}
            <div className="p-3 bg-[#0D0420]/70 rounded-[4px] border border-white/12">
              <span className="text-[#B6A6D8] text-[11px] block mb-1">Câu hỏi thẩm định:</span>
              <p className="text-white leading-relaxed">{auditModalData.question.question_text}</p>
            </div>

            {/* Recommendation & Score Card */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className={`p-3.5 rounded-[4px] border ${
                auditModalData.result.recommendation === 'APPROVED' ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200' :
                auditModalData.result.recommendation === 'REJECTED' ? 'bg-rose-950/60 border-rose-500/40 text-rose-200' :
                'bg-amber-950/60 border-amber-500/40 text-amber-200'
              }`}>
                <span className="text-[11px] opacity-75 block">Khuyến nghị từ AI:</span>
                <div className="text-base font-bold mt-1 flex items-center gap-2">
                  {auditModalData.result.recommendation === 'APPROVED' && <span>Đề xuất Phê duyệt</span>}
                  {auditModalData.result.recommendation === 'REJECTED' && <span>Đề xuất Từ chối</span>}
                  {auditModalData.result.recommendation === 'NEEDS_REVISION' && <span>Cần chỉnh sửa lại</span>}
                </div>
              </div>

              <div className="p-3.5 rounded-[4px] bg-[#14072B] border border-theme-accent/35 text-purple-200">
                <span className="text-[11px] text-[#B6A6D8] block">Điểm chất lượng khảo thí:</span>
                <div className="text-2xl font-bold font-mono tabular-nums text-theme-accent mt-0.5">
                  {auditModalData.result.qualityScore} / 100
                </div>
              </div>
            </div>

            {/* Summary */}
            <div className="p-3 bg-[#0D0420]/70 rounded-[4px] border border-white/12 space-y-1">
              <span className="text-theme-accent font-bold block">Tổng quan đánh giá:</span>
              <p className="text-[#E5DDF5] leading-relaxed">{auditModalData.result.summary}</p>
            </div>

            {/* Strengths & Weaknesses */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-emerald-950/30 rounded-[4px] border border-emerald-500/30 space-y-1.5">
                <span className="text-emerald-300 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Ưu điểm &amp; Điểm mạnh:
                </span>
                <ul className="space-y-1 text-[#E5DDF5] list-disc list-inside">
                  {auditModalData.result.strengths.map((s, idx) => (
                    <li key={idx} className="leading-relaxed">{s}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3 bg-rose-950/30 rounded-[4px] border border-rose-500/30 space-y-1.5">
                <span className="text-rose-300 font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  Hạn chế &amp; Điểm cần cải thiện:
                </span>
                <ul className="space-y-1 text-[#E5DDF5] list-disc list-inside">
                  {auditModalData.result.weaknesses.map((w, idx) => (
                    <li key={idx} className="leading-relaxed">{w}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Legal Check */}
            <div className="p-3 bg-[#0D0420]/70 rounded-[4px] border border-amber-500/30 space-y-1">
              <span className="text-amber-300 font-bold flex items-center gap-1">
                <Scale className="w-3.5 h-3.5" />
                Kiểm tra tính chuẩn xác pháp lý:
              </span>
              <p className="text-[#E5DDF5] leading-relaxed">
                {auditModalData.result.legalCheck?.notes || 'Đã kiểm tra căn cứ TT 02/2025 và NĐ 13/2023.'}
              </p>
            </div>

            {/* Suggested Review Notes */}
            <div className="p-3 bg-[#14072B] rounded-[4px] border border-purple-500/35 space-y-2">
              <span className="text-purple-300 font-bold block">Gợi ý nội dung ghi chú thẩm định:</span>
              <p className="text-amber-200 bg-[#0D0420]/70 p-2.5 rounded-[4px] border border-white/12 leading-relaxed">
                {auditModalData.result.suggestedReviewNotes}
              </p>
            </div>
          </>
        )}
      </ResponsiveModal>

      {/* 7. BULK ACTION MODAL */}
      <ResponsiveModal
        isOpen={Boolean(bulkActionModal)}
        onClose={() => setBulkActionModal(null)}
        maxWidth="lg"
        title={
          bulkActionModal ? (
            <span>
              Xác nhận thao tác hàng loạt (<span className="font-mono tabular-nums">{bulkActionModal.count}</span> câu)
            </span>
          ) : 'Xác nhận thao tác hàng loạt'
        }
        icon={<ShieldCheck className="w-4 h-4 text-[#0D0420]" />}
        bodyClassName="space-y-4 font-sans text-xs"
        footer={
          bulkActionModal ? (
            <div className="flex items-center justify-end gap-2 w-full">
              <button
                type="button"
                onClick={() => setBulkActionModal(null)}
                className="fluent-btn-secondary px-3.5 py-1.5 cursor-pointer"
              >
                Hủy Bỏ
              </button>
              <button
                type="button"
                onClick={executeBulkAction}
                className={`px-4 py-1.5 rounded-[4px] font-semibold text-white cursor-pointer ${
                  bulkActionModal.action === 'APPROVE' ? 'bg-emerald-600 hover:bg-emerald-500' :
                  bulkActionModal.action === 'REJECT' ? 'bg-rose-600 hover:bg-rose-500' :
                  'bg-amber-600 hover:bg-amber-500'
                }`}
              >
                Xác Nhận Thực Hiện
              </button>
            </div>
          ) : null
        }
      >
        {bulkActionModal && (
          <>
            <p className="text-[#E5DDF5]">
              Bạn đang thực hiện thao tác:{' '}
              <strong className={bulkActionModal.action === 'APPROVE' ? 'text-emerald-400' : bulkActionModal.action === 'REJECT' ? 'text-rose-400' : 'text-amber-400'}>
                {bulkActionModal.action === 'APPROVE' ? 'Phê duyệt hàng loạt' : bulkActionModal.action === 'REJECT' ? 'Từ chối hàng loạt' : 'Chuyển về chờ duyệt'}
              </strong>{' '}
              cho <strong className="font-mono tabular-nums">{bulkActionModal.count}</strong> câu hỏi đã chọn.
            </p>

            <div className="space-y-1.5">
              <label className="text-white/75 block font-medium">Ghi chú thẩm định áp dụng chung (Tùy chọn):</label>
              <textarea
                rows={3}
                value={bulkNotes}
                onChange={e => setBulkNotes(e.target.value)}
                placeholder="Nhập ghi chú hoặc lý do chung..."
                className="fluent-input fluent-textarea w-full p-2.5 text-amber-200"
              />
            </div>
          </>
        )}
      </ResponsiveModal>
      {/* Unified Question Detail & Review Hub */}
      <QuestionDetailHubModal
        isOpen={Boolean(quickReviewQuestion || qualityReviewQuestion)}
        question={qualityReviewQuestion || quickReviewQuestion}
        initialTab={qualityReviewQuestion ? 'AI_AUDIT' : 'REVIEW'}
        onClose={() => {
          setQuickReviewQuestion(null);
          setQualityReviewQuestion(null);
        }}
        onEdit={(q) => onEditQuestion(q)}
        onReviewSaved={(updatedQ, status) => {
          setQuestions([...questionBankManager.getQuestions()]);
          if (quickReviewQuestion?.id === updatedQ.id) setQuickReviewQuestion(updatedQ);
          onShowToast(
            `Đã cập nhật câu hỏi #${updatedQ.id} sang [${getStatusInfo(status).label}] và lưu Firestore thành công!`
          );
        }}
        onQuestionUpdated={(updatedQ) => {
          setQuestions([...questionBankManager.getQuestions()]);
          if (qualityReviewQuestion?.id === updatedQ.id) setQualityReviewQuestion(updatedQ);
          onShowToast(`Đã cập nhật câu hỏi #${updatedQ.id} sau thẩm định pháp quy.`);
        }}
        onRevertSuccess={(updatedQ) => {
          setQuestions([...questionBankManager.getQuestions()]);
          onShowToast(`Đã khôi phục phiên bản câu hỏi #${updatedQ.id}.`);
        }}
        onShowToast={(title, msg) => {
          onShowToast(`${title}: ${msg}`);
        }}
      />
    </div>
  );
};
