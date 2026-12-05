import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Search,
  Trash2,
  Edit2,
  Check,
  AlertTriangle,
  Folder,
  RefreshCw,
  Layers,
  Plus,
  Zap,
  Sliders,
  ChevronRight,
  Info,
  CheckCircle2,
  Terminal,
  Bell,
  Activity,
  BarChart3,
  AlertCircle,
  ArrowRight
} from 'lucide-react';
import { CustomCategory, QuestionItem } from '../../../types';
import { questionBankManager } from '../../../services/questionBankManager';
import { CATEGORY_COLOR_SCHEMES, getCategoryColorScheme } from '../../../utils/categoryColorUtils';
import {
  smartOrganizeAllQuestionsAsync,
  classifyQuestionSmart,
  SmartOrganizeSummary,
  OrganizeProgressInfo
} from '../../../services/smartCategorizationService';
import { soundFx } from '../../../services/audioEffects';
import { vibrateTap, vibrateSuccess, vibrateError } from '../../../utils/hapticUtils';
import { notifyApp } from '../QuestionBankToast';

interface CategoriesManagementPanelProps {
  questions?: QuestionItem[];
  onUpdated?: () => void;
}

type FilterTab = 'ALL' | 'HAS_QUESTIONS' | 'NO_QUESTIONS' | 'SYSTEM' | 'SMART_REPORT';

export const CategoriesManagementPanel: React.FC<CategoriesManagementPanelProps> = ({
  questions: propQuestions,
  onUpdated
}) => {
  const questions = propQuestions && propQuestions.length > 0 ? propQuestions : questionBankManager.getQuestions();
  const [categories, setCategories] = useState<CustomCategory[]>(() => questionBankManager.getCustomCategories());
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [selectedColor, setSelectedColor] = useState('purple');
  const [formError, setFormError] = useState<string | null>(null);

  const [editingCategory, setEditingCategory] = useState<CustomCategory | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editColor, setEditColor] = useState('purple');

  const [deletingCategory, setDeletingCategory] = useState<CustomCategory | null>(null);
  const [reassignCategoryName, setReassignCategoryName] = useState<string>('Khác / Chưa phân loại');

  const [isOrganizing, setIsOrganizing] = useState(false);
  const [overwriteAllMode, setOverwriteAllMode] = useState<boolean>(false);
  const [organizeSummary, setOrganizeSummary] = useState<SmartOrganizeSummary | null>(null);
  const [progressInfo, setProgressInfo] = useState<OrganizeProgressInfo | null>(null);
  const [liveLogs, setLiveLogs] = useState<string[]>([]);
  const [toastNotification, setToastNotification] = useState<{
    type: 'success' | 'info' | 'warning';
    title: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    const updateCategories = () => {
      questionBankManager.syncCategoriesFromQuestions();
      setCategories(questionBankManager.getCustomCategories());
    };
    updateCategories();
    return questionBankManager.subscribe(updateCategories);
  }, []);

  const handleOrganizeAll = async () => {
    soundFx.playClick();
    vibrateTap();
    setIsOrganizing(true);
    setLiveLogs([]);
    setProgressInfo({
      processed: 0,
      total: questions.length,
      percent: 0,
      movedCount: 0,
      categoryBreakdown: {}
    });

    try {
      const summary = await smartOrganizeAllQuestionsAsync({
        overwriteAll: overwriteAllMode,
        onProgress: (info) => {
          setProgressInfo(info);
          if (info.logMessage) {
            setLiveLogs((prev) => [info.logMessage!, ...prev].slice(0, 10));
          }
        }
      });

      setOrganizeSummary(summary);
      setIsOrganizing(false);
      setCategories(questionBankManager.getCustomCategories());
      onUpdated?.();
      soundFx.playCorrect();
      vibrateSuccess();

      const catCount = Object.keys(summary.categoryBreakdown).length;
      setToastNotification({
        type: 'success',
        title: 'Hoàn tất phân loại thông minh!',
        message: `Đã di chuyển thành công ${summary.totalCategorized} câu hỏi vào ${catCount} danh mục chuẩn BTI 2026.`
      });

      setTimeout(() => {
        setToastNotification(null);
      }, 6000);
    } catch (e) {
      console.error('Error during smart categorization:', e);
      setIsOrganizing(false);
      soundFx.playError();
      vibrateError();
    }
  };

  const categoryUsageMap = useMemo(() => {
    const map: Record<string, number> = {};
    questions.forEach((q) => {
      if (q.category && q.category.trim()) {
        const cat = q.category.trim();
        map[cat] = (map[cat] || 0) + 1;
      }
    });
    return map;
  }, [questions]);

  const smartReportData = useMemo(() => {
    const genericCategories = new Set([
      '', 'khác / chưa phân loại', 'chưa phân loại', 'tổng hợp', 'khác', 'undefined'
    ]);

    const orphanQuestions: {
      question: QuestionItem;
      suggestedCategory: string;
      confidence: 'HIGH' | 'MEDIUM' | 'LOW';
      reasoning: string;
    }[] = [];

    const categoryCounts: Record<string, number> = {};

    questions.forEach((q) => {
      const cat = (q.category || '').trim();
      if (!cat || genericCategories.has(cat.toLowerCase())) {
        const smartResult = classifyQuestionSmart(q);
        orphanQuestions.push({
          question: q,
          suggestedCategory: smartResult.suggestedCategory,
          confidence: smartResult.confidence,
          reasoning: smartResult.reasoning
        });
      }
      const finalCat = cat || 'Khác / Chưa phân loại';
      categoryCounts[finalCat] = (categoryCounts[finalCat] || 0) + 1;
    });

    const totalQuestions = questions.length;
    const orphanCount = orphanQuestions.length;
    const categorizedCount = totalQuestions - orphanCount;
    const categorizationRate = totalQuestions > 0 ? Math.round((categorizedCount / totalQuestions) * 100) : 0;

    const distribution = categories
      .map((c) => {
        const count = categoryCounts[c.name] || 0;
        return {
          id: c.id,
          categoryName: c.name,
          color: c.color || 'purple',
          count,
          percentage: totalQuestions > 0 ? Math.round((count / totalQuestions) * 100) : 0
        };
      })
      .sort((a, b) => b.count - a.count);

    return {
      totalQuestions,
      categorizedCount,
      orphanCount,
      categorizationRate,
      activeCategoriesCount: distribution.filter((d) => d.count > 0).length,
      emptyCategoriesCount: distribution.filter((d) => d.count === 0).length,
      distribution,
      orphanQuestions
    };
  }, [questions, categories]);

  const handleAssignOrphanCategory = (questionId: string, targetCategoryName: string) => {
    soundFx.playClick();
    vibrateTap();
    questionBankManager.batchUpdate([questionId], { category: targetCategoryName });
    setCategories(questionBankManager.getCustomCategories());
    onUpdated?.();
    soundFx.playCorrect();
    vibrateSuccess();

    setToastNotification({
      type: 'success',
      title: 'Đã gán danh mục thành công!',
      message: `Đã xếp câu hỏi vào danh mục "${targetCategoryName}".`
    });

    setTimeout(() => setToastNotification(null), 4000);
  };

  const handleManualSync = () => {
    soundFx.playClick();
    vibrateTap();
    questionBankManager.syncCategoriesFromQuestions();
    const updatedList = questionBankManager.getCustomCategories();
    setCategories(updatedList);
    onUpdated?.();
    soundFx.playCorrect();
    vibrateSuccess();
    notifyApp('Đồng bộ hoàn tất', `Đã đồng bộ ${updatedList.length} danh mục với ngân hàng đề.`, 'success');
  };

  const filteredCategories = useMemo(() => {
    let list = categories;

    if (activeTab === 'HAS_QUESTIONS') {
      list = list.filter((c) => (categoryUsageMap[c.name] || 0) > 0);
    } else if (activeTab === 'NO_QUESTIONS') {
      list = list.filter((c) => (categoryUsageMap[c.name] || 0) === 0);
    } else if (activeTab === 'SYSTEM') {
      list = list.filter((c) => c.isSystem);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.description && c.description.toLowerCase().includes(q))
      );
    }

    return [...list].sort((a, b) => {
      const countA = categoryUsageMap[a.name] || 0;
      const countB = categoryUsageMap[b.name] || 0;
      if (countB !== countA) return countB - countA;
      return a.name.localeCompare(b.name, 'vi');
    });
  }, [categories, searchQuery, activeTab, categoryUsageMap]);

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const name = newName.trim();
    if (!name) {
      setFormError('Vui lòng nhập tên danh mục!');
      soundFx.playError();
      vibrateError();
      return;
    }

    const created = questionBankManager.addCustomCategory({
      name,
      description: newDesc,
      color: selectedColor
    });

    if (!created) {
      setFormError(`Danh mục "${name}" đã tồn tại trong hệ thống!`);
      soundFx.playError();
      vibrateError();
      return;
    }

    soundFx.playCorrect();
    vibrateSuccess();
    setNewName('');
    setNewDesc('');
    setSelectedColor('purple');
    setCategories(questionBankManager.getCustomCategories());
    onUpdated?.();
  };

  const handleStartEdit = (cat: CustomCategory) => {
    setEditingCategory(cat);
    setEditName(cat.name);
    setEditDesc(cat.description || '');
    setEditColor(cat.color || 'purple');
    vibrateTap();
  };

  const handleSaveEdit = () => {
    if (!editingCategory) return;
    const name = editName.trim();
    if (!name) {
      notifyApp('Thiếu thông tin', 'Tên danh mục không được để trống!', 'warning');
      return;
    }

    const success = questionBankManager.updateCustomCategory(editingCategory.id, {
      name,
      description: editDesc,
      color: editColor
    });

    if (success) {
      soundFx.playCorrect();
      vibrateSuccess();
      setEditingCategory(null);
      setCategories(questionBankManager.getCustomCategories());
      onUpdated?.();
    } else {
      soundFx.playError();
      notifyApp('Không thể lưu danh mục', 'Tên danh mục có thể đã bị trùng.', 'error');
    }
  };

  const handleConfirmDelete = () => {
    if (!deletingCategory) return;

    questionBankManager.deleteCustomCategory(deletingCategory.id, reassignCategoryName);
    soundFx.playClick();
    vibrateSuccess();
    setDeletingCategory(null);
    setCategories(questionBankManager.getCustomCategories());
    onUpdated?.();
  };

  const totalCategoriesCount = categories.length;
  const categoriesWithQuestionsCount = categories.filter((c) => (categoryUsageMap[c.name] || 0) > 0).length;
  const emptyCategoriesCount = totalCategoriesCount - categoriesWithQuestionsCount;

  return (
    <div className="space-y-5 font-sans">
      {toastNotification && (
        <div className="p-3.5 rounded-[4px] bg-emerald-950/90 border border-emerald-500/40 text-emerald-100 flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-emerald-300">{toastNotification.title}</h4>
              <p className="text-[11.5px] text-emerald-100/90">{toastNotification.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setToastNotification(null)}
            className="p-1 hover:bg-white/10 rounded-[4px] text-emerald-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Grid: Smart Categorization Engine + Create Category Form */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Smart Categorization Card (7 cols) */}
        <div className="xl:col-span-7 p-5 rounded-[6px] border border-amber-400/30 bg-[#190839] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-[4px] bg-amber-500/15 border border-amber-400/35 text-amber-300 shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-amber-200 tracking-tight">
                    Phân loại thông minh (Smart Categorization)
                  </h3>
                  <span className="px-2 py-0.5 text-[10px] font-semibold rounded-[3px] bg-amber-500/20 text-amber-200 border border-amber-400/30">
                    BTI 2026 Engine
                  </span>
                </div>
                <p className="text-xs text-[#B6A6D8] mt-0.5">
                  Phân tích nội dung, văn bản pháp lý (NĐ 13/2023, TT 02/2025, NĐ 15) &amp; từ khóa để xếp câu hỏi vào đúng thư mục.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleManualSync}
                className="fluent-btn-secondary px-3 py-2 text-xs font-semibold flex items-center gap-1.5 rounded-[4px] cursor-pointer whitespace-nowrap shrink-0"
                title="Đồng bộ tự động tất cả danh mục từ ngân hàng câu hỏi"
              >
                <RefreshCw className="w-3.5 h-3.5 text-theme-accent" />
                <span>Đồng bộ</span>
              </button>

              <button
                type="button"
                onClick={handleOrganizeAll}
                disabled={isOrganizing}
                className="fluent-btn-primary px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 rounded-[4px] cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {isOrganizing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang phân loại...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    <span>Phân loại tất cả</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="text-[11px] text-[#B6A6D8] font-medium flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-amber-300" />
              Chế độ xử lý:
            </span>

            <label className="flex items-center gap-1.5 cursor-pointer text-xs text-[#E5DBF7] hover:text-white">
              <input
                type="radio"
                name="overwriteModePage"
                checked={!overwriteAllMode}
                onChange={() => setOverwriteAllMode(false)}
                className="accent-theme-accent cursor-pointer"
              />
              <span>Chỉ các câu chưa phân loại</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer text-xs text-amber-200 hover:text-amber-100 font-semibold">
              <input
                type="radio"
                name="overwriteModePage"
                checked={overwriteAllMode}
                onChange={() => setOverwriteAllMode(true)}
                className="accent-theme-accent cursor-pointer"
              />
              <span>Phân loại lại toàn bộ ngân hàng đề</span>
            </label>
          </div>

          {(isOrganizing || (progressInfo && progressInfo.processed > 0)) && (
            <div className="p-3.5 bg-[#0D0420] border border-amber-400/35 rounded-[4px] space-y-2.5 animate-fadeIn">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-amber-300 font-semibold">
                  <Activity className={`w-4 h-4 text-amber-400 ${isOrganizing ? 'animate-spin' : ''}`} />
                  <span>Tiến trình phân loại</span>
                </span>
                <span className="text-amber-200 font-bold font-mono tabular-nums text-sm">
                  {progressInfo?.percent || 0}%
                </span>
              </div>

              <div className="w-full h-1.5 bg-white/10 rounded-[2px] overflow-hidden">
                <div
                  className="h-full bg-theme-accent transition-all duration-150"
                  style={{ width: `${progressInfo?.percent || 0}%` }}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] pt-1">
                <div className="p-2 bg-[#190839] border border-white/10 rounded-[4px] flex items-center justify-between">
                  <span className="text-[#B6A6D8]">Đã xử lý:</span>
                  <strong className="text-white font-mono tabular-nums">
                    {progressInfo?.processed || 0} / {progressInfo?.total || 0}
                  </strong>
                </div>

                <div className="p-2 bg-[#190839] border border-emerald-400/25 rounded-[4px] flex items-center justify-between">
                  <span className="text-emerald-300">Đã di chuyển:</span>
                  <strong className="text-emerald-300 font-mono tabular-nums font-bold">
                    {progressInfo?.movedCount || 0} câu
                  </strong>
                </div>

                <div className="col-span-2 sm:col-span-1 p-2 bg-[#190839] border border-amber-400/25 rounded-[4px] flex items-center justify-between">
                  <span className="text-amber-300">Danh mục cập nhật:</span>
                  <strong className="text-amber-200 font-mono tabular-nums font-bold">
                    {Object.keys(progressInfo?.categoryBreakdown || {}).length}
                  </strong>
                </div>
              </div>

              {liveLogs.length > 0 && (
                <div className="bg-[#080214] border border-white/10 rounded-[4px] p-2.5 space-y-1 font-mono text-[10.5px]">
                  <div className="flex items-center justify-between border-b border-white/10 pb-1 mb-1">
                    <span className="text-theme-accent font-semibold font-sans flex items-center gap-1">
                      <Terminal className="w-3.5 h-3.5" />
                      <span>Nhật ký thực thi</span>
                    </span>
                  </div>
                  <div className="space-y-1 max-h-28 overflow-y-auto custom-scrollbar">
                    {liveLogs.map((log, idx) => (
                      <div
                        key={idx}
                        className={`leading-relaxed ${
                          log.includes('[Phân loại]') ? 'text-amber-200 font-semibold' : 'text-[#B6A6D8]'
                        }`}
                      >
                        {log}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Inline Smart Organize Summary */}
          {organizeSummary && (
            <div className="p-4 rounded-[6px] bg-[#14072B] border border-emerald-400/35 space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Kết quả phân loại thông minh</span>
                </div>
                <button
                  type="button"
                  onClick={() => setOrganizeSummary(null)}
                  className="p-1 text-[#B6A6D8] hover:text-white rounded-[4px] hover:bg-white/10 cursor-pointer"
                  aria-label="Đóng kết quả"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-2.5 bg-[#190839] border border-white/12 rounded-[4px] text-center">
                  <span className="text-[11px] text-[#B6A6D8] block">Tổng xử lý</span>
                  <strong className="text-base font-bold text-white font-mono tabular-nums">{organizeSummary.totalProcessed}</strong>
                </div>
                <div className="p-2.5 bg-[#190839] border border-emerald-400/35 rounded-[4px] text-center">
                  <span className="text-[11px] text-emerald-300 block">Đã xếp danh mục</span>
                  <strong className="text-base font-bold text-emerald-300 font-mono tabular-nums">{organizeSummary.totalCategorized}</strong>
                </div>
                <div className="p-2.5 bg-[#190839] border border-white/12 rounded-[4px] text-center">
                  <span className="text-[11px] text-[#B6A6D8] block">Giữ nguyên</span>
                  <strong className="text-base font-bold text-[#E5DBF7] font-mono tabular-nums">{organizeSummary.totalUnchanged}</strong>
                </div>
              </div>

              {Object.keys(organizeSummary.categoryBreakdown).length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(organizeSummary.categoryBreakdown).map(([catName, count]) => (
                    <span
                      key={catName}
                      className="px-2 py-1 text-[11px] font-semibold bg-white/[0.06] border border-white/15 text-[#E5DBF7] rounded-[4px] flex items-center gap-1"
                    >
                      <span>{catName}:</span>
                      <strong className="text-theme-accent font-mono tabular-nums">{count}</strong>
                    </span>
                  ))}
                </div>
              )}

              {organizeSummary.details.length > 0 && (
                <div className="max-h-44 overflow-y-auto space-y-2 custom-scrollbar pr-1">
                  {organizeSummary.details.map((item, idx) => (
                    <div key={idx} className="p-2.5 rounded-[4px] bg-[#190839] border border-white/10 space-y-1 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-[#F5EFF9] line-clamp-1 flex-1">{item.questionText}</span>
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-[3px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shrink-0">
                          {item.confidence}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="text-[#B6A6D8] line-through">{item.oldCategory}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span className="text-amber-300 font-bold">{item.newCategory}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Create New Category Card (5 cols) */}
        <div className="xl:col-span-5 p-5 rounded-[6px] border border-white/12 bg-[#190839] space-y-3.5">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-theme-accent" />
              <span>Thêm danh mục mới</span>
            </h3>
            <span className="text-xs font-mono tabular-nums text-[#B6A6D8]">
              {totalCategoriesCount} chủ đề
            </span>
          </div>

          <form onSubmit={handleAddCategory} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#E5DBF7] mb-1">
                Tên danh mục <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="VD: Miền VII: Đổi mới sáng tạo số..."
                className="w-full fluent-input px-3 py-2 text-xs placeholder-white/30"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#E5DBF7] mb-1">
                Mô tả danh mục (Tùy chọn)
              </label>
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Mô tả phạm vi hoặc chuẩn đầu ra..."
                className="w-full fluent-input px-3 py-2 text-xs placeholder-white/30"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#E5DBF7] mb-1.5">Tông màu nhận diện</label>
              <div className="flex flex-wrap items-center gap-1.5">
                {Object.values(CATEGORY_COLOR_SCHEMES).map((scheme) => (
                  <button
                    key={scheme.id}
                    type="button"
                    onClick={() => setSelectedColor(scheme.id)}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded-[4px] border text-xs font-medium transition cursor-pointer ${
                      selectedColor === scheme.id
                        ? 'border-theme-accent bg-theme-accent/15 text-white'
                        : 'border-white/12 bg-[#0D0420]/70 text-[#B6A6D8] hover:border-white/30 hover:text-white'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-[2px]" style={{ backgroundColor: scheme.hex }} />
                    <span className="text-[11px]">{scheme.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            {formError && (
              <div className="p-2.5 rounded-[4px] bg-rose-500/10 border border-rose-400/30 text-rose-200 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full fluent-btn-primary px-4 py-2 text-xs font-bold flex items-center justify-center gap-1.5 rounded-[4px] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo danh mục mới</span>
            </button>
          </form>
        </div>
      </div>

      {/* Inline Delete Confirmation Banner (replaces nested fixed modal) */}
      {deletingCategory && (
        <div className="p-4 rounded-[6px] bg-rose-950/45 border border-rose-400/45 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-rose-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <h4 className="text-sm font-bold text-white">
                Xác nhận xóa danh mục &ldquo;{deletingCategory.name}&rdquo;
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setDeletingCategory(null)}
              className="p-1 text-rose-200/70 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {categoryUsageMap[deletingCategory.name] > 0 ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <p className="text-xs text-rose-200 flex-1">
                Hiện có <strong className="font-mono tabular-nums underline">{categoryUsageMap[deletingCategory.name]} câu hỏi</strong> đang sử dụng danh mục này. Chọn danh mục thay thế:
              </p>
              <select
                value={reassignCategoryName}
                onChange={(e) => setReassignCategoryName(e.target.value)}
                className="fluent-input px-3 py-1.5 text-xs sm:w-64"
              >
                <option value="Khác / Chưa phân loại" className="bg-[#190839]">Khác / Chưa phân loại</option>
                {categories
                  .filter((c) => c.id !== deletingCategory.id)
                  .map((c) => (
                    <option key={c.id} value={c.name} className="bg-[#190839]">{c.name}</option>
                  ))}
              </select>
            </div>
          ) : (
            <p className="text-xs text-[#E5DBF7]">
              Danh mục này chưa được gán cho câu hỏi nào. Bạn có chắc chắn muốn xóa không?
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeletingCategory(null)}
              className="fluent-btn-secondary px-3.5 py-1.5 text-xs rounded-[4px] cursor-pointer whitespace-nowrap"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="px-4 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-[4px] cursor-pointer transition whitespace-nowrap"
            >
              Xác nhận xóa
            </button>
          </div>
        </div>
      )}

      {/* Search Bar & Filter Tabs */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'ALL' as FilterTab, label: 'Tất cả', count: totalCategoriesCount },
              { id: 'HAS_QUESTIONS' as FilterTab, label: 'Có câu hỏi', count: categoriesWithQuestionsCount },
              { id: 'NO_QUESTIONS' as FilterTab, label: 'Trống', count: emptyCategoriesCount },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold transition cursor-pointer border whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-theme-accent text-[#190839] border-theme-accent'
                    : 'bg-[#190839] text-[#B6A6D8] border-white/12 hover:text-white'
                }`}
              >
                {tab.label} (<span className="font-mono tabular-nums">{tab.count}</span>)
              </button>
            ))}

            <button
              type="button"
              onClick={() => setActiveTab('SMART_REPORT')}
              className={`px-3.5 py-1.5 rounded-[4px] text-xs font-semibold transition cursor-pointer border flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'SMART_REPORT'
                  ? 'bg-amber-400/20 text-amber-200 border-amber-400/60'
                  : 'bg-[#190839] text-amber-300/85 border-amber-400/30 hover:text-amber-200'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-amber-300" />
              <span>Báo cáo phân loại</span>
              {smartReportData.orphanCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono tabular-nums rounded-[3px] bg-rose-500/25 text-rose-200 border border-rose-400/35">
                  {smartReportData.orphanCount}
                </span>
              )}
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#B6A6D8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên danh mục..."
              className="w-full fluent-input pl-9 pr-8 py-1.5 text-xs placeholder-white/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#B6A6D8] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#B6A6D8] px-0.5">
          <span>
            Hiển thị <span className="font-mono tabular-nums text-white">{filteredCategories.length}</span> /{' '}
            <span className="font-mono tabular-nums">{totalCategoriesCount}</span> danh mục
          </span>
          <span className="text-[11px]">Sắp xếp: Số lượng câu hỏi giảm dần</span>
        </div>
      </div>

      {/* Smart Analysis Report vs Categories Grid */}
      {activeTab === 'SMART_REPORT' ? (
        <div className="space-y-5 animate-fadeIn pt-1">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-[4px] bg-[#190839] border border-white/12 space-y-1">
              <span className="text-[11px] text-[#B6A6D8] block">Tổng số câu hỏi</span>
              <strong className="text-xl font-bold text-white font-mono tabular-nums">{smartReportData.totalQuestions}</strong>
              <span className="text-[10.5px] text-theme-accent block">Trong ngân hàng đề</span>
            </div>

            <div className="p-3.5 rounded-[4px] bg-[#190839] border border-emerald-400/30 space-y-1">
              <span className="text-[11px] text-emerald-300 block">Tỷ lệ đã phân loại</span>
              <strong className="text-xl font-bold text-emerald-300 font-mono tabular-nums">
                {smartReportData.categorizationRate}%
              </strong>
              <span className="text-[10.5px] text-[#B6A6D8] font-mono tabular-nums block">
                {smartReportData.categorizedCount} / {smartReportData.totalQuestions} câu
              </span>
            </div>

            <div className="p-3.5 rounded-[4px] bg-[#190839] border border-white/12 space-y-1">
              <span className="text-[11px] text-[#B6A6D8] block">Danh mục hoạt động</span>
              <strong className="text-xl font-bold text-white font-mono tabular-nums">
                {smartReportData.activeCategoriesCount} / 67
              </strong>
              <span className="text-[10.5px] text-[#B6A6D8] block">
                {smartReportData.emptyCategoriesCount} danh mục trống
              </span>
            </div>

            <div
              className={`p-3.5 rounded-[4px] border space-y-1 ${
                smartReportData.orphanCount > 0
                  ? 'bg-[#190839] border-rose-400/35'
                  : 'bg-[#190839] border-emerald-400/30'
              }`}
            >
              <span className={`text-[11px] block ${smartReportData.orphanCount > 0 ? 'text-rose-300' : 'text-emerald-300'}`}>
                Câu chưa xếp danh mục
              </span>
              <strong
                className={`text-xl font-bold font-mono tabular-nums ${
                  smartReportData.orphanCount > 0 ? 'text-rose-300' : 'text-emerald-300'
                }`}
              >
                {smartReportData.orphanCount}
              </strong>
              <span className="text-[10.5px] text-[#B6A6D8] block">
                {smartReportData.orphanCount > 0 ? 'Cần gán danh mục' : 'Hoàn hảo 100%'}
              </span>
            </div>
          </div>

          <div className="p-5 rounded-[6px] bg-[#190839] border border-white/12 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-amber-300" />
                <h3 className="text-xs font-bold text-white">Phân bổ thống kê theo 67 danh mục BTI 2026</h3>
              </div>
              <span className="text-[11px] text-[#B6A6D8]">Sắp xếp theo số câu giảm dần</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto custom-scrollbar pr-1">
              {smartReportData.distribution.map((item) => {
                const scheme = getCategoryColorScheme(item.categoryName, item.color);
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-[4px] bg-[#0D0420]/70 border border-white/10 space-y-2 hover:border-white/25 transition"
                  >
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-[#E5DBF7] line-clamp-1 flex-1">{item.categoryName}</span>
                      <span className="text-amber-300 font-bold font-mono tabular-nums shrink-0">
                        {item.count} <span className="text-[#B6A6D8] font-normal">({item.percentage}%)</span>
                      </span>
                    </div>

                    <div className="w-full h-1.5 bg-white/10 rounded-[2px] overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${Math.max(item.percentage, item.count > 0 ? 3 : 0)}%`,
                          backgroundColor: scheme.hex || '#a855f7'
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-5 rounded-[6px] bg-[#190839] border border-amber-400/30 space-y-3.5">
            <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
              <AlertCircle className="w-4 h-4 text-amber-300 shrink-0" />
              <div>
                <h3 className="text-xs font-bold text-amber-200">
                  Danh sách câu hỏi chưa xếp &amp; gợi ý gán (<span className="font-mono tabular-nums">{smartReportData.orphanCount}</span>)
                </h3>
                <p className="text-[11.5px] text-[#B6A6D8] mt-0.5">
                  Các câu hỏi chưa thuộc 67 thư mục chính thức. Gán nhanh theo gợi ý bên dưới.
                </p>
              </div>
            </div>

            {smartReportData.orphanQuestions.length === 0 ? (
              <div className="p-6 text-center text-xs text-emerald-300 bg-emerald-950/20 rounded-[4px] border border-emerald-400/30 space-y-1">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
                <strong className="block text-sm">Tuyệt vời! Không có câu hỏi chưa xếp danh mục.</strong>
                <p className="text-emerald-200/80">Tất cả câu hỏi trong ngân hàng đề đều đã được xếp vào các thư mục chuẩn.</p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto custom-scrollbar pr-1">
                {smartReportData.orphanQuestions.map((item, idx) => (
                  <div
                    key={item.question.id || idx}
                    className="p-3.5 rounded-[4px] bg-[#0D0420]/70 border border-white/10 space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-semibold text-[#F5EFF9] flex-1 line-clamp-2">
                        {item.question.question_text || 'Không có nội dung câu hỏi'}
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-[3px] bg-rose-500/20 text-rose-300 border border-rose-400/30 shrink-0">
                        Chưa xếp
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#190839] p-2.5 rounded-[4px] border border-white/10">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-semibold">
                          <span>Gợi ý:</span>
                          <span>{item.suggestedCategory}</span>
                        </div>
                        <div className="text-[11px] text-[#B6A6D8] flex items-center gap-1">
                          <Info className="w-3 h-3 text-theme-accent shrink-0" />
                          <span>{item.reasoning}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAssignOrphanCategory(item.question.id, item.suggestedCategory)}
                        className="fluent-btn-primary px-3 py-1.5 text-[11px] font-bold flex items-center gap-1 rounded-[4px] cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <span>Gán danh mục này</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredCategories.length === 0 ? (
            <div className="col-span-full p-8 text-center bg-[#190839]/70 border border-dashed border-white/15 rounded-[6px]">
              <Folder className="w-8 h-8 text-theme-accent/60 mx-auto mb-2" />
              <p className="text-xs text-[#B6A6D8]">
                {searchQuery ? 'Không tìm thấy danh mục phù hợp từ khóa.' : 'Chưa có danh mục nào trong bộ lọc này.'}
              </p>
            </div>
          ) : (
            filteredCategories.map((cat) => {
              const isEditing = editingCategory?.id === cat.id;
              const count = categoryUsageMap[cat.name] || 0;
              const scheme = getCategoryColorScheme(cat.name, isEditing ? editColor : cat.color);

              if (isEditing) {
                return (
                  <div
                    key={cat.id}
                    className="col-span-full p-4 rounded-[6px] bg-[#1E0942] border border-theme-accent space-y-3 animate-fadeIn"
                  >
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <span className="text-xs font-bold text-white">Đang chỉnh sửa: {cat.name}</span>
                      <span className="text-[11px] font-mono tabular-nums text-[#B6A6D8]">{count} câu hỏi đang gán</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#E5DBF7] font-semibold mb-1">Tên danh mục</label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full fluent-input px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#E5DBF7] font-semibold mb-1">Mô tả danh mục</label>
                        <input
                          type="text"
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="w-full fluent-input px-3 py-1.5 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-[#B6A6D8] font-semibold">Tông màu:</span>
                        {Object.values(CATEGORY_COLOR_SCHEMES).map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setEditColor(s.id)}
                            className={`w-5 h-5 rounded-[3px] border transition cursor-pointer ${
                              editColor === s.id ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: s.hex }}
                          />
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingCategory(null)}
                          className="fluent-btn-secondary px-3 py-1.5 text-xs rounded-[4px] cursor-pointer whitespace-nowrap"
                        >
                          Hủy
                        </button>

                        <button
                          type="button"
                          onClick={handleSaveEdit}
                          className="fluent-btn-primary px-3.5 py-1.5 text-xs font-bold flex items-center gap-1 rounded-[4px] cursor-pointer whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Lưu thay đổi</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={cat.id}
                  className="p-3.5 rounded-[6px] bg-[#190839] border border-white/12 hover:border-white/25 transition flex flex-col justify-between gap-2.5 group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className={`px-2 py-0.5 text-xs font-bold rounded-[4px] border ${scheme.badgeStyle} truncate max-w-full`}>
                          {cat.name}
                        </span>
                        {cat.isSystem && (
                          <span className="text-[10.5px] text-theme-accent font-medium">Hệ thống</span>
                        )}
                      </div>
                      <p className="text-[11.5px] text-[#B6A6D8] line-clamp-2 leading-relaxed">
                        {cat.description || <span className="italic text-white/35 text-[11px]">Chưa có mô tả</span>}
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(cat)}
                        className="p-1.5 text-[#B6A6D8] hover:text-white hover:bg-white/10 rounded-[4px] transition cursor-pointer"
                        title="Chỉnh sửa danh mục"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setDeletingCategory(cat);
                          vibrateTap();
                        }}
                        className="p-1.5 text-[#B6A6D8] hover:text-rose-300 hover:bg-rose-500/15 rounded-[4px] transition cursor-pointer"
                        title="Xóa danh mục"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/8 text-[11px]">
                    <span className="text-[#B6A6D8] flex items-center gap-1.5">
                      <Layers className="w-3 h-3 text-theme-accent" />
                      <span>Sử dụng:</span>
                      <strong className={`font-mono tabular-nums font-bold ${count > 0 ? 'text-white' : 'text-white/40'}`}>
                        {count} câu
                      </strong>
                    </span>

                    <span className="text-[10px] text-white/40 font-mono tabular-nums">
                      {cat.id.slice(0, 12)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
