import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  X,
  Filter,
  RotateCcw,
  Sparkles,
  Tag,
  Target,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  History,
  HelpCircle,
  Hash,
  FolderPlus,
  Folder
} from 'lucide-react';
import { getCategoryColorScheme } from '../../utils/categoryColorUtils';
import {
  QuestionItem,
  CognitiveLevel,
  DigitalCompetencyDomainKey
} from '../../types';
import {
  DIGITAL_COMPETENCY_DOMAINS,
  COGNITIVE_LEVELS,
  COMPETITION_STAGES,
  BTI_ROUND_GROUPS,
  BtiRoundGroupKey
} from '../../data/digitalCompetencyData';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap } from '../../utils/hapticUtils';
import { questionBankManager } from '../../services/questionBankManager';
import {
  searchHistoryService,
  POPULAR_SEARCH_PRESETS
} from '../../services/fullTextSearchService';
import { BtiCompetencyMatrixFilterBar, MatrixStatusFilterType } from './BtiCompetencyMatrixFilterBar';
import { ResponsiveModal } from '../ui/ResponsiveModal';

interface QuestionBankFilterBarProps {
  questions: QuestionItem[];
  filteredCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;

  // Filters
  filterRoundGroup: BtiRoundGroupKey | 'ALL';
  onRoundGroupChange: (grp: BtiRoundGroupKey | 'ALL') => void;

  filterLevel: string;
  onLevelChange: (lvl: string) => void;

  filterTopic: string;
  onTopicChange: (topic: string) => void;
  onManageCategoriesClick?: () => void;

  filterTag?: string;
  onTagChange?: (tag: string) => void;

  selectedTags?: string[];
  onTagsChange?: (tags: string[]) => void;
  tagMatchMode?: 'OR' | 'AND';
  onTagMatchModeChange?: (mode: 'OR' | 'AND') => void;
  onManageTagsClick?: () => void;

  filterStatus: string;
  sortBy?: string;
  onSortChange?: (sort: string) => void;
  onStatusChange: (st: string) => void;

  filterDomain: string;
  onDomainChange: (dom: string) => void;

  filterSubCompetency?: string;
  onSubCompetencyChange?: (sub: string) => void;

  filterMatrixStatus?: MatrixStatusFilterType;
  onMatrixStatusChange?: (st: MatrixStatusFilterType) => void;

  onOpenAddQuestionForSlot?: (domainKey: DigitalCompetencyDomainKey, level: CognitiveLevel, subCode?: string) => void;
  onNavigateToFullMatrix?: () => void;

  filterStage: string;
  onStageChange: (stage: string) => void;

  isFocusMode?: boolean;
  onResetAllFilters: () => void;
}

type DrawerSectionTab = 'ATTRIBUTES' | 'MATRIX' | 'TAXONOMY';

export const QuestionBankFilterBar: React.FC<QuestionBankFilterBarProps> = ({
  questions,
  filteredCount,
  searchQuery,
  onSearchChange,
  searchInputRef,
  filterRoundGroup,
  onRoundGroupChange,
  filterLevel,
  onLevelChange,
  filterTopic,
  onTopicChange,
  onManageCategoriesClick,
  filterTag = 'ALL',
  onTagChange,
  selectedTags = [],
  onTagsChange,
  tagMatchMode = 'OR',
  onTagMatchModeChange,
  onManageTagsClick,
  filterStatus,
  onStatusChange,
  sortBy = 'NEWEST',
  onSortChange,
  filterDomain,
  onDomainChange,
  filterSubCompetency = 'ALL',
  onSubCompetencyChange,
  filterMatrixStatus = 'ALL',
  onMatrixStatusChange,
  onOpenAddQuestionForSlot,
  onNavigateToFullMatrix,
  filterStage,
  onStageChange,
  isFocusMode = false,
  onResetAllFilters
}) => {
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerSectionTab>('ATTRIBUTES');
  const [activeTaxonomyTab, setActiveTaxonomyTab] = useState<'CATEGORIES' | 'TAGS'>('CATEGORIES');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [showSyntaxGuide, setShowSyntaxGuide] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  const [hideEmptyCategories, setHideEmptyCategories] = useState(true);
  const [hideEmptyTags, setHideEmptyTags] = useState(true);

  useEffect(() => {
    if (isFocusMode) {
      setIsFilterPanelOpen(false);
    }
  }, [isFocusMode]);

  const activeTagsList = useMemo(() => {
    if (selectedTags && selectedTags.length > 0) return selectedTags;
    if (filterTag && filterTag !== 'ALL') return [filterTag];
    return [];
  }, [selectedTags, filterTag]);

  useEffect(() => {
    setSearchHistory(searchHistoryService.getHistory());
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length >= 3) {
      const timer = setTimeout(() => {
        const updated = searchHistoryService.addQuery(searchQuery.trim());
        setSearchHistory(updated);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [searchQuery]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(e.target as Node)
      ) {
        setIsSearchFocused(false);
        setShowSyntaxGuide(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [searchInputRef]);

  const customCategories = useMemo(() => questionBankManager.getCustomCategories(), []);

  const categoryListWithCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    questions.forEach((q) => {
      if (q.category && q.category.trim()) {
        const catName = q.category.trim();
        counts[catName] = (counts[catName] || 0) + 1;
      }
    });

    const definedNames = new Set(customCategories.map((c) => c.name));
    const result = customCategories.map((c) => ({
      name: c.name,
      color: c.color || 'purple',
      count: counts[c.name] || 0,
      description: c.description
    }));

    Object.keys(counts).forEach((catName) => {
      if (!definedNames.has(catName)) {
        result.push({
          name: catName,
          color: 'purple',
          count: counts[catName],
          description: undefined
        });
      }
    });

    return result;
  }, [questions, customCategories]);

  const availableTags = useMemo(() => {
    const set = new Set<string>(questionBankManager.getCustomTags());
    questions.forEach((q) => {
      if (q.tags && Array.isArray(q.tags)) {
        q.tags.forEach((t) => set.add(t));
      }
    });
    return Array.from(set).filter(Boolean);
  }, [questions]);

  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    questions.forEach((q) => {
      if (q.tags && Array.isArray(q.tags)) {
        q.tags.forEach((t) => {
          counts[t] = (counts[t] || 0) + 1;
        });
      }
    });
    return counts;
  }, [questions]);

  const displayedCategories = useMemo(() => {
    if (!hideEmptyCategories) return categoryListWithCounts;
    return categoryListWithCounts.filter((cat) => cat.count > 0 || filterTopic === cat.name);
  }, [categoryListWithCounts, hideEmptyCategories, filterTopic]);

  const displayedTags = useMemo(() => {
    if (!hideEmptyTags) return availableTags;
    return availableTags.filter((tag) => (tagCounts[tag] || 0) > 0 || activeTagsList.includes(tag));
  }, [availableTags, hideEmptyTags, tagCounts, activeTagsList]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    filterRoundGroup !== 'ALL' ||
    filterLevel !== 'ALL' ||
    filterTopic !== 'ALL' ||
    activeTagsList.length > 0 ||
    filterStatus !== 'ALL' ||
    filterDomain !== 'ALL' ||
    filterSubCompetency !== 'ALL' ||
    filterMatrixStatus !== 'ALL' ||
    filterStage !== 'ALL';

  const expandedFilterCount =
    (filterLevel !== 'ALL' ? 1 : 0) +
    (filterStatus !== 'ALL' ? 1 : 0) +
    (filterStage !== 'ALL' ? 1 : 0) +
    (filterDomain !== 'ALL' ? 1 : 0) +
    (filterSubCompetency !== 'ALL' ? 1 : 0) +
    (filterMatrixStatus !== 'ALL' ? 1 : 0) +
    (filterTopic !== 'ALL' ? 1 : 0) +
    activeTagsList.length +
    (sortBy !== 'NEWEST' && sortBy !== 'RELEVANCE' ? 1 : 0);

  const totalActiveFilters = expandedFilterCount + (filterRoundGroup !== 'ALL' ? 1 : 0);

  const handleSelectPreset = (presetQuery: string) => {
    vibrateTap();
    soundFx.playClick();
    onSearchChange(presetQuery);
    setIsSearchFocused(false);
    setShowSyntaxGuide(false);
    const updated = searchHistoryService.addQuery(presetQuery);
    setSearchHistory(updated);
  };

  const handleRemoveHistory = (e: React.MouseEvent, item: string) => {
    e.stopPropagation();
    const updated = searchHistoryService.removeQuery(item);
    setSearchHistory(updated);
  };

  const handleClearAllHistory = (e: React.MouseEvent) => {
    e.stopPropagation();
    searchHistoryService.clearHistory();
    setSearchHistory([]);
  };

  return (
    <div className="rounded-[6px] bg-[#16082E] border border-white/10 p-3 sm:p-3.5 space-y-3 relative z-30">
      {/* 1. CONSOLIDATED SINGLE-ROW SEARCH & EXPANDABLE FILTER TRIGGER */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        {/* Full-Text Search Input */}
        <div className="relative flex-1 min-w-0 z-40">
          <div className="relative flex items-center">
            <Search
              className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                isSearchFocused || searchQuery ? 'text-theme-accent' : 'text-[#B6A6D8]/60'
              }`}
            />

            <input
              ref={searchInputRef}
              type="text"
              placeholder="Tìm nội dung, mã câu, #nhãn, căn cứ pháp lý... (/)"
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setIsSearchFocused(false);
                  setShowSyntaxGuide(false);
                } else if (e.key === 'Enter') {
                  setIsSearchFocused(false);
                  setShowSyntaxGuide(false);
                  if (searchQuery.trim()) {
                    const updated = searchHistoryService.addQuery(searchQuery.trim());
                    setSearchHistory(updated);
                  }
                }
              }}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (onSortChange && e.target.value.trim() && sortBy === 'NEWEST') {
                  onSortChange('RELEVANCE');
                }
              }}
              className="w-full fluent-input pl-8 pr-16 py-2 text-xs placeholder-[#B6A6D8]/50 bg-[#0D0420]/80 border-white/12 focus:border-theme-accent text-white rounded-[4px] transition-all"
            />

            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    vibrateTap();
                    soundFx.playClick();
                    onSearchChange('');
                    if (onSortChange && sortBy === 'RELEVANCE') {
                      onSortChange('NEWEST');
                    }
                  }}
                  className="text-[#B6A6D8]/70 hover:text-white p-0.5 rounded cursor-pointer transition"
                  title="Xóa tìm kiếm (Esc)"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowSyntaxGuide(!showSyntaxGuide)}
                className={`p-1 rounded text-[10px] transition cursor-pointer ${
                  showSyntaxGuide
                    ? 'text-theme-accent bg-theme-accent/20'
                    : 'text-[#B6A6D8]/60 hover:text-white'
                }`}
                title="Cú pháp tìm kiếm nâng cao (#nhãn, mien:4, level:nhan_biet)"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>

              <span className="hidden sm:inline-block text-[10px] font-mono text-white/35 px-1 pointer-events-none">
                /
              </span>
            </div>
          </div>

          {/* Search Autocomplete & History Dropdown */}
          {(isSearchFocused || showSyntaxGuide) && (
            <div
              ref={dropdownRef}
              className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-[#16082E] border border-theme-accent/35 rounded-[6px] shadow-2xl p-3 space-y-3 text-xs backdrop-blur-md max-h-[60vh] overflow-y-auto custom-scrollbar"
            >
              {showSyntaxGuide && (
                <div className="p-2.5 rounded-[4px] bg-[#0D0420]/70 border border-white/10 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between text-theme-accent font-semibold">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Cú pháp tìm kiếm nâng cao</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSyntaxGuide(false)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10.5px] font-mono text-[#E5DDF5]">
                    <div>
                      <span className="text-amber-300">"an ninh mạng"</span> · Khớp chính xác
                    </div>
                    <div>
                      <span className="text-sky-300">#chinh-thuc</span> · Lọc theo nhãn
                    </div>
                    <div>
                      <span className="text-emerald-300">mien:4</span> · Miền An toàn số
                    </div>
                    <div>
                      <span className="text-purple-300">level:nhan_biet</span> · Bậc nhận thức
                    </div>
                    <div>
                      <span className="text-rose-300">-phishing</span> · Loại trừ từ khóa
                    </div>
                    <div>
                      <span className="text-fuchsia-300">id:KD_01</span> · Mã câu hỏi
                    </div>
                  </div>
                </div>
              )}

              <div>
                <div className="text-[11px] font-sans text-[#B6A6D8] mb-1.5 font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-theme-accent" />
                  <span>Gợi ý tìm nhanh</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_SEARCH_PRESETS.map((preset) => (
                    <button
                      key={preset.query}
                      type="button"
                      onClick={() => handleSelectPreset(preset.query)}
                      className="px-2 py-1 rounded-[4px] bg-white/[0.04] hover:bg-theme-accent/20 hover:text-theme-accent border border-white/10 text-slate-200 text-[11px] font-sans transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {availableTags.length > 0 && (
                <div>
                  <div className="text-[11px] font-sans text-[#B6A6D8] mb-1.5 font-semibold flex items-center gap-1.5">
                    <Hash className="w-3 h-3 text-sky-400" />
                    <span>Nhãn phổ biến</span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 max-h-20 overflow-y-auto">
                    {availableTags.slice(0, 12).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleSelectPreset(`#${tag}`)}
                        className="text-sky-300 hover:text-sky-200 hover:underline text-[11px] font-sans cursor-pointer whitespace-nowrap shrink-0"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {searchHistory.length > 0 && (
                <div>
                  <div className="flex items-center justify-between text-[11px] font-sans text-[#B6A6D8] mb-1.5 font-semibold">
                    <span className="flex items-center gap-1.5">
                      <History className="w-3 h-3 text-slate-400" />
                      <span>Tìm kiếm gần đây</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleClearAllHistory}
                      className="text-[10.5px] text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      Xóa lịch sử
                    </button>
                  </div>
                  <div className="space-y-0.5 max-h-28 overflow-y-auto">
                    {searchHistory.map((item, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleSelectPreset(item)}
                        className="flex items-center justify-between px-2 py-1 rounded-[4px] hover:bg-white/[0.06] text-slate-300 hover:text-white cursor-pointer group transition text-xs font-sans"
                      >
                        <span className="truncate flex items-center gap-1.5">
                          <Search className="w-3 h-3 text-slate-500 group-hover:text-theme-accent" />
                          <span>{item}</span>
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleRemoveHistory(e, item)}
                          className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-rose-400 transition cursor-pointer"
                          title="Xóa mục này"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Controls: Quick Round Dropdown + Unified Expandable Filter Button */}
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={filterRoundGroup}
            onChange={(e) => {
              vibrateTap();
              soundFx.playClick();
              onRoundGroupChange(e.target.value as BtiRoundGroupKey | 'ALL');
            }}
            aria-label="Lọc theo vòng thi"
            className="fluent-input fluent-select px-2.5 py-2 text-xs bg-[#0D0420]/80 border-white/12 text-[#E5DDF5] font-medium rounded-[4px] min-w-[140px]"
          >
            <option value="ALL" className="bg-[#16082E] text-white">
              Tất cả vòng ({questions.length})
            </option>
            {Object.values(BTI_ROUND_GROUPS).map((grp) => (
              <option key={grp.key} value={grp.key} className="bg-[#16082E] text-white">
                {grp.name}
              </option>
            ))}
          </select>

          {/* Desktop Expandable Filter Panel Trigger */}
          <button
            type="button"
            onClick={() => {
              vibrateTap();
              soundFx.playClick();
              setIsFilterPanelOpen((prev) => !prev);
            }}
            aria-expanded={isFilterPanelOpen}
            className={`hidden sm:inline-flex px-3 py-2 rounded-[4px] text-xs font-semibold items-center gap-1.5 transition cursor-pointer border whitespace-nowrap shrink-0 ${
              isFilterPanelOpen || expandedFilterCount > 0
                ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border-[#F7CAC9]/45'
                : 'bg-[#0D0420]/80 hover:bg-white/[0.06] text-[#E5DDF5] border-white/12'
            }`}
            title="Mở rộng toàn bộ bộ lọc: Độ khó, Trạng thái, Ma trận BTI, Danh mục & Nhãn"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>Bộ lọc mở rộng</span>
            {expandedFilterCount > 0 && (
              <span className="font-mono tabular-nums text-[11px] font-bold text-[#F7CAC9]">
                · {expandedFilterCount}
              </span>
            )}
            {isFilterPanelOpen ? (
              <ChevronUp className="w-3.5 h-3.5 opacity-80 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 opacity-80 shrink-0" />
            )}
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => {
              vibrateTap();
              soundFx.playClick();
              setIsMobileDrawerOpen(true);
            }}
            className={`sm:hidden px-3 py-2 rounded-[4px] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer border whitespace-nowrap shrink-0 ${
              totalActiveFilters > 0
                ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border-[#F7CAC9]/45'
                : 'bg-[#0D0420]/80 text-[#E5DDF5] border-white/12'
            }`}
          >
            <Filter className="w-3.5 h-3.5 shrink-0" />
            <span>Bộ lọc</span>
            {totalActiveFilters > 0 && (
              <span className="font-mono tabular-nums text-[11px]">· {totalActiveFilters}</span>
            )}
          </button>
        </div>
      </div>

      {/* 2. UNIFIED EXPANDABLE FILTER DRAWER (Desktop) */}
      {isFilterPanelOpen && (
        <div className="hidden sm:block pt-3 border-t border-white/10 space-y-3 animate-fadeIn">
          {/* Clean 3-tab switcher inside the single filter panel */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Nhóm tiêu chí bộ lọc mở rộng"
              className="flex items-center gap-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === 'ATTRIBUTES'}
                onClick={() => {
                  vibrateTap();
                  setDrawerTab('ATTRIBUTES');
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  drawerTab === 'ATTRIBUTES'
                    ? 'bg-white/12 text-white border border-white/20'
                    : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-theme-accent shrink-0" />
                <span>Thuộc tính &amp; Sắp xếp</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === 'MATRIX'}
                onClick={() => {
                  vibrateTap();
                  setDrawerTab('MATRIX');
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  drawerTab === 'MATRIX'
                    ? 'bg-white/12 text-white border border-white/20'
                    : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
                }`}
              >
                <Target className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Ma trận Năng lực số 6×4</span>
                {(filterDomain !== 'ALL' || filterMatrixStatus !== 'ALL' || filterSubCompetency !== 'ALL') && (
                  <span className="font-mono tabular-nums text-[10.5px] text-amber-300">· Đang lọc</span>
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={drawerTab === 'TAXONOMY'}
                onClick={() => {
                  vibrateTap();
                  setDrawerTab('TAXONOMY');
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  drawerTab === 'TAXONOMY'
                    ? 'bg-white/12 text-white border border-white/20'
                    : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
                }`}
              >
                <Tag className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                <span>Danh mục &amp; Nhãn</span>
                {(filterTopic !== 'ALL' || activeTagsList.length > 0) && (
                  <span className="font-mono tabular-nums text-[10.5px] text-purple-300">
                    · {(filterTopic !== 'ALL' ? 1 : 0) + activeTagsList.length}
                  </span>
                )}
              </button>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  onResetAllFilters();
                }}
                className="text-xs text-rose-300 hover:text-rose-200 inline-flex items-center gap-1 cursor-pointer transition"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Đặt lại tất cả</span>
              </button>
            )}
          </div>

          {/* Drawer Content 1: Attributes & Sort */}
          {drawerTab === 'ATTRIBUTES' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[#B6A6D8]">Mức độ nhận thức</label>
                <select
                  value={filterLevel}
                  onChange={(e) => onLevelChange(e.target.value)}
                  className="w-full fluent-input fluent-select px-2.5 py-1.5 text-xs bg-[#0D0420]/80 border-white/12 text-white rounded-[4px]"
                >
                  <option value="ALL" className="bg-[#16082E]">Tất cả mức độ</option>
                  {Object.values(COGNITIVE_LEVELS).map((lvl) => (
                    <option key={lvl.level} value={lvl.level} className="bg-[#16082E]">
                      {lvl.name} ({lvl.levelsRange})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[#B6A6D8]">Trạng thái phê duyệt</label>
                <select
                  value={filterStatus}
                  onChange={(e) => onStatusChange(e.target.value)}
                  className="w-full fluent-input fluent-select px-2.5 py-1.5 text-xs bg-[#0D0420]/80 border-white/12 text-white rounded-[4px]"
                >
                  <option value="ALL" className="bg-[#16082E]">Tất cả trạng thái</option>
                  <option value="APPROVED" className="bg-[#16082E]">Đã phê duyệt</option>
                  <option value="PENDING_REVIEW" className="bg-[#16082E]">Chờ thẩm định</option>
                  <option value="OFFICIAL" className="bg-[#16082E]">Kho đề chính thức</option>
                  <option value="RESERVE" className="bg-[#16082E]">Kho đề dự phòng</option>
                  <option value="QUARANTINED" className="bg-[#16082E]">Đang cách ly trận đấu</option>
                  <option value="SEALED" className="bg-[#16082E]">Đã niêm phong SHA-256</option>
                  <option value="REJECTED" className="bg-[#16082E]">Từ chối / Cần sửa</option>
                  <option value="DRAFT" className="bg-[#16082E]">Bản thảo</option>
                  <option value="ARCHIVED" className="bg-[#16082E]">Đã lưu trữ</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[#B6A6D8]">Giai đoạn thi đấu</label>
                <select
                  value={filterStage}
                  onChange={(e) => onStageChange(e.target.value)}
                  className="w-full fluent-input fluent-select px-2.5 py-1.5 text-xs bg-[#0D0420]/80 border-white/12 text-white rounded-[4px]"
                >
                  <option value="ALL" className="bg-[#16082E]">Tất cả giai đoạn</option>
                  {Object.values(COMPETITION_STAGES).map((st) => (
                    <option key={st.stage} value={st.stage} className="bg-[#16082E]">
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[#B6A6D8]">Miền năng lực số (TT 02)</label>
                <select
                  value={filterDomain}
                  onChange={(e) => onDomainChange(e.target.value)}
                  className="w-full fluent-input fluent-select px-2.5 py-1.5 text-xs bg-[#0D0420]/80 border-white/12 text-white rounded-[4px]"
                >
                  <option value="ALL" className="bg-[#16082E]">Tất cả 6 miền năng lực</option>
                  {Object.values(DIGITAL_COMPETENCY_DOMAINS).map((d) => (
                    <option key={d.key} value={d.key} className="bg-[#16082E]">
                      {d.code}: {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {filterSubCompetency !== undefined && onSubCompetencyChange && (
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[#B6A6D8]">Tiêu chí thành phần</label>
                  <select
                    value={filterSubCompetency}
                    onChange={(e) => onSubCompetencyChange(e.target.value)}
                    className="w-full fluent-input fluent-select px-2.5 py-1.5 text-xs bg-[#0D0420]/80 border-white/12 text-white rounded-[4px]"
                  >
                    <option value="ALL" className="bg-[#16082E]">Tất cả tiêu chí</option>
                    {filterDomain !== 'ALL' &&
                      DIGITAL_COMPETENCY_DOMAINS[filterDomain as DigitalCompetencyDomainKey]?.subCompetencies?.map(
                        (sub) => (
                          <option key={sub.code} value={sub.code} className="bg-[#16082E]">
                            {sub.code}: {sub.name}
                          </option>
                        )
                      )}
                  </select>
                </div>
              )}

              {onSortChange && (
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[#B6A6D8]">Sắp xếp danh sách</label>
                  <select
                    value={sortBy}
                    onChange={(e) => onSortChange(e.target.value)}
                    className="w-full fluent-input fluent-select px-2.5 py-1.5 text-xs bg-[#0D0420]/80 border-white/12 text-white rounded-[4px]"
                  >
                    {searchQuery.trim() && (
                      <option value="RELEVANCE" className="bg-[#16082E] text-amber-300 font-bold">
                        Độ phù hợp tìm kiếm
                      </option>
                    )}
                    <option value="NEWEST" className="bg-[#16082E]">Mới nhất</option>
                    <option value="OLDEST" className="bg-[#16082E]">Cũ nhất</option>
                    <option value="DIFFICULTY_ASC" className="bg-[#16082E]">Độ khó: Tăng dần</option>
                    <option value="DIFFICULTY_DESC" className="bg-[#16082E]">Độ khó: Giảm dần</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Drawer Content 2: BTI Competency Matrix 6x4 */}
          {drawerTab === 'MATRIX' && (
            <BtiCompetencyMatrixFilterBar
              questions={questions}
              filteredCount={filteredCount}
              filterDomain={filterDomain}
              onDomainChange={onDomainChange}
              filterSubCompetency={filterSubCompetency}
              onSubCompetencyChange={onSubCompetencyChange || (() => {})}
              filterLevel={filterLevel}
              onLevelChange={onLevelChange}
              filterMatrixStatus={filterMatrixStatus}
              onMatrixStatusChange={onMatrixStatusChange || (() => {})}
              onOpenAddQuestionForSlot={onOpenAddQuestionForSlot}
              onNavigateToFullMatrix={onNavigateToFullMatrix}
            />
          )}

          {/* Drawer Content 3: Categories & Smart Tags */}
          {drawerTab === 'TAXONOMY' && (
            <div className="bg-[#0D0420]/55 border border-white/10 rounded-[6px] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap text-xs pb-2 border-b border-white/8">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      vibrateTap();
                      setActiveTaxonomyTab('CATEGORIES');
                    }}
                    className={`px-2.5 py-1 rounded-[4px] font-semibold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                      activeTaxonomyTab === 'CATEGORIES'
                        ? 'bg-[#3E1D74] text-white border border-white/20'
                        : 'text-[#B6A6D8] hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <Folder className="w-3.5 h-3.5 text-purple-300" />
                    <span>
                      Danh mục (<span className="font-mono tabular-nums">{displayedCategories.length}</span>)
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      vibrateTap();
                      setActiveTaxonomyTab('TAGS');
                    }}
                    className={`px-2.5 py-1 rounded-[4px] font-semibold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                      activeTaxonomyTab === 'TAGS'
                        ? 'bg-[#3E1D74] text-white border border-white/20'
                        : 'text-[#B6A6D8] hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5 text-theme-accent" />
                    <span>
                      Thẻ nhãn (<span className="font-mono tabular-nums">{displayedTags.length}</span>)
                    </span>
                  </button>
                </div>

                {activeTaxonomyTab === 'CATEGORIES' ? (
                  <div className="flex items-center gap-3 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        setHideEmptyCategories((prev) => !prev);
                      }}
                      className="text-[#B6A6D8] hover:text-white cursor-pointer"
                    >
                      {hideEmptyCategories ? 'Đang ẩn mục trống (>0)' : 'Đang hiện tất cả'}
                    </button>
                    {onManageCategoriesClick && (
                      <button
                        type="button"
                        onClick={() => {
                          vibrateTap();
                          onManageCategoriesClick();
                        }}
                        className="text-theme-accent hover:underline cursor-pointer inline-flex items-center gap-1 font-medium"
                      >
                        <FolderPlus className="w-3 h-3" />
                        <span>Quản lý</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-3 text-[11px]">
                    {activeTagsList.length > 1 && onTagMatchModeChange && (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onTagMatchModeChange('OR')}
                          className={`px-1.5 py-0.5 rounded-[3px] font-mono cursor-pointer ${
                            tagMatchMode === 'OR' ? 'bg-purple-600 text-white font-bold' : 'text-[#B6A6D8]'
                          }`}
                        >
                          OR
                        </button>
                        <button
                          type="button"
                          onClick={() => onTagMatchModeChange('AND')}
                          className={`px-1.5 py-0.5 rounded-[3px] font-mono cursor-pointer ${
                            tagMatchMode === 'AND' ? 'bg-purple-600 text-white font-bold' : 'text-[#B6A6D8]'
                          }`}
                        >
                          AND
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        setHideEmptyTags((prev) => !prev);
                      }}
                      className="text-[#B6A6D8] hover:text-white cursor-pointer"
                    >
                      {hideEmptyTags ? 'Đang ẩn thẻ trống (>0)' : 'Đang hiện tất cả'}
                    </button>
                    {onManageTagsClick && (
                      <button
                        type="button"
                        onClick={() => {
                          vibrateTap();
                          onManageTagsClick();
                        }}
                        className="text-theme-accent hover:underline cursor-pointer inline-flex items-center gap-1 font-medium"
                      >
                        <Tag className="w-3 h-3" />
                        <span>Quản lý</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {activeTaxonomyTab === 'CATEGORIES' ? (
                <div className="flex items-center gap-x-3 gap-y-1.5 flex-wrap overflow-y-auto custom-scrollbar max-h-[110px] text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      vibrateTap();
                      onTopicChange('ALL');
                    }}
                    className={`cursor-pointer transition ${
                      filterTopic === 'ALL'
                        ? 'text-theme-accent font-bold underline underline-offset-4'
                        : 'text-[#B6A6D8] hover:text-white'
                    }`}
                  >
                    Tất cả (<span className="font-mono tabular-nums">{questions.length}</span>)
                  </button>

                  {displayedCategories.map((cat) => {
                    const isSelected = filterTopic === cat.name;
                    const scheme = getCategoryColorScheme(cat.name, cat.color);
                    return (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => {
                          vibrateTap();
                          onTopicChange(isSelected ? 'ALL' : cat.name);
                        }}
                        className={`inline-flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap ${
                          isSelected
                            ? 'text-white font-bold underline underline-offset-4'
                            : 'text-[#E5DDF5]/85 hover:text-white'
                        }`}
                        title={cat.description || cat.name}
                      >
                        <span
                          className="w-2 h-2 rounded-[2px] inline-block shrink-0"
                          style={{ backgroundColor: scheme.hex }}
                        />
                        <span>{cat.name}</span>
                        <span className="text-[11px] font-mono tabular-nums text-[#B6A6D8]/70">
                          {cat.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center gap-x-3 gap-y-1.5 flex-wrap overflow-y-auto custom-scrollbar max-h-[110px] text-xs">
                  {displayedTags.map((tag) => {
                    const isSelected = activeTagsList.includes(tag);
                    const count = tagCounts[tag] || 0;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          vibrateTap();
                          if (onTagsChange) {
                            onTagsChange(
                              isSelected ? activeTagsList.filter((t) => t !== tag) : [...activeTagsList, tag]
                            );
                          } else if (onTagChange) {
                            onTagChange(isSelected ? 'ALL' : tag);
                          }
                        }}
                        className={`inline-flex items-center gap-1 cursor-pointer transition whitespace-nowrap ${
                          isSelected
                            ? 'text-theme-accent font-bold underline underline-offset-4'
                            : 'text-sky-300/85 hover:text-sky-200'
                        }`}
                      >
                        <span>#{tag}</span>
                        <span className="text-[10.5px] font-mono tabular-nums text-[#B6A6D8]/65">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. QUIET UNBOXED ACTIVE FILTER SUMMARY (Visible only when filters are active) */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/8 text-xs font-sans">
          <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap text-[#B6A6D8]">
            <span className="text-[11px] text-[#B6A6D8]/70">Đang lọc:</span>

            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  if (onSortChange && sortBy === 'RELEVANCE') onSortChange('NEWEST');
                }}
                className="inline-flex items-center gap-1 text-theme-accent hover:text-rose-300 cursor-pointer"
                title="Bỏ từ khóa tìm kiếm"
              >
                <span>"{searchQuery}"</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filterRoundGroup !== 'ALL' && (
              <button
                type="button"
                onClick={() => onRoundGroupChange('ALL')}
                className="inline-flex items-center gap-1 text-sky-300 hover:text-rose-300 cursor-pointer"
              >
                <span>{BTI_ROUND_GROUPS[filterRoundGroup]?.name || filterRoundGroup}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filterLevel !== 'ALL' && (
              <button
                type="button"
                onClick={() => onLevelChange('ALL')}
                className="inline-flex items-center gap-1 text-amber-300 hover:text-rose-300 cursor-pointer"
              >
                <span>{COGNITIVE_LEVELS[filterLevel as CognitiveLevel]?.name || filterLevel}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filterStatus !== 'ALL' && (
              <button
                type="button"
                onClick={() => onStatusChange('ALL')}
                className="inline-flex items-center gap-1 text-emerald-300 hover:text-rose-300 cursor-pointer"
              >
                <span>
                  {filterStatus === 'APPROVED'
                    ? 'Đã duyệt'
                    : filterStatus === 'PENDING_REVIEW'
                      ? 'Chờ duyệt'
                      : filterStatus === 'QUARANTINED'
                        ? 'Cách ly'
                        : filterStatus === 'OFFICIAL'
                          ? 'Kho chính'
                          : filterStatus === 'RESERVE'
                            ? 'Kho dự phòng'
                            : filterStatus === 'SEALED'
                              ? 'Niêm phong SHA'
                              : filterStatus === 'ARCHIVED'
                                ? 'Lưu trữ'
                                : filterStatus === 'REJECTED'
                                  ? 'Từ chối'
                                  : 'Bản thảo'}
                </span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filterStage !== 'ALL' && (
              <button
                type="button"
                onClick={() => onStageChange('ALL')}
                className="inline-flex items-center gap-1 text-[#E5DDF5] hover:text-rose-300 cursor-pointer"
              >
                <span>{COMPETITION_STAGES[filterStage as keyof typeof COMPETITION_STAGES]?.name || filterStage}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filterDomain !== 'ALL' && (
              <button
                type="button"
                onClick={() => onDomainChange('ALL')}
                className="inline-flex items-center gap-1 text-emerald-200 hover:text-rose-300 cursor-pointer"
              >
                <span>
                  {filterDomain === 'UNASSIGNED'
                    ? 'Chưa gán miền'
                    : DIGITAL_COMPETENCY_DOMAINS[filterDomain as DigitalCompetencyDomainKey]?.code || filterDomain}
                </span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filterSubCompetency !== 'ALL' && (
              <button
                type="button"
                onClick={() => onSubCompetencyChange?.('ALL')}
                className="inline-flex items-center gap-1 text-purple-200 hover:text-rose-300 cursor-pointer"
              >
                <span>Tiêu chí {filterSubCompetency}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filterMatrixStatus !== 'ALL' && (
              <button
                type="button"
                onClick={() => onMatrixStatusChange?.('ALL')}
                className="inline-flex items-center gap-1 text-amber-200 hover:text-rose-300 cursor-pointer"
              >
                <span>
                  {filterMatrixStatus === 'GAP_DEFICIT'
                    ? 'Thiếu (<3 câu)'
                    : filterMatrixStatus === 'GAP_EMPTY'
                      ? 'Vùng trắng'
                      : filterMatrixStatus === 'MET_TARGET'
                        ? 'Đạt chuẩn'
                        : 'Chưa gán BTI'}
                </span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filterTopic !== 'ALL' && (
              <button
                type="button"
                onClick={() => onTopicChange('ALL')}
                className="inline-flex items-center gap-1 text-purple-200 hover:text-rose-300 cursor-pointer"
              >
                <span>{filterTopic}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {activeTagsList.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  vibrateTap();
                  if (onTagsChange) {
                    onTagsChange(activeTagsList.filter((t) => t !== tag));
                  } else if (onTagChange) {
                    onTagChange('ALL');
                  }
                }}
                className="inline-flex items-center gap-1 text-sky-300 hover:text-rose-300 cursor-pointer"
              >
                <span>#{tag}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 ml-auto shrink-0">
            <span className="text-[#B6A6D8]/80 text-[11px] font-mono tabular-nums">
              Khớp <strong className="text-white">{filteredCount}</strong>/{questions.length}
            </span>

            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                onResetAllFilters();
              }}
              className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200 text-[11px] font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Xóa lọc</span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile Filter Drawer (ResponsiveModal Sheet) */}
      <ResponsiveModal
        isOpen={isMobileDrawerOpen}
        onClose={() => setIsMobileDrawerOpen(false)}
        maxWidth="md"
        title={
          <span className="flex items-center gap-1.5">
            <span>Bộ Lọc Câu Hỏi BTI</span>
            {totalActiveFilters > 0 && (
              <span className="text-theme-accent text-xs font-mono tabular-nums font-bold">
                ({totalActiveFilters})
              </span>
            )}
          </span>
        }
        icon={<Filter className="w-4 h-4 text-[#0D0420]" />}
        bodyClassName="space-y-4 font-sans text-xs"
        footer={
          <div className="flex items-center gap-2 w-full">
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                onResetAllFilters();
              }}
              className="fluent-btn-secondary flex-1 py-2 px-3 rounded-[4px] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại</span>
            </button>

            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                setIsMobileDrawerOpen(false);
              }}
              className="fluent-btn-primary flex-2 py-2 px-4 rounded-[4px] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>
                Xem <span className="font-mono tabular-nums">{filteredCount}</span> kết quả
              </span>
            </button>
          </div>
        }
      >
        <div>
          <label className="text-[11px] font-semibold text-[#B6A6D8] block mb-1.5">1. Vòng thi đấu</label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                onRoundGroupChange('ALL');
              }}
              className={`py-1.5 px-2 rounded-[4px] text-xs font-semibold border cursor-pointer ${
                filterRoundGroup === 'ALL'
                  ? 'bg-theme-accent text-[#0D0420] border-theme-accent font-bold'
                  : 'bg-[#14072B] text-[#E5DDF5] border-white/12'
              }`}
            >
              Tất cả (<span className="font-mono tabular-nums">{questions.length}</span>)
            </button>
            {Object.values(BTI_ROUND_GROUPS).map((grp) => (
              <button
                key={grp.key}
                type="button"
                onClick={() => {
                  vibrateTap();
                  onRoundGroupChange(grp.key);
                }}
                className={`py-1.5 px-2 rounded-[4px] text-xs font-semibold border truncate cursor-pointer ${
                  filterRoundGroup === grp.key
                    ? 'bg-theme-accent text-[#0D0420] border-theme-accent font-bold'
                    : 'bg-[#14072B] text-[#E5DDF5] border-white/12'
                }`}
              >
                {grp.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-[#B6A6D8] block mb-1.5">2. Mức độ nhận thức</label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                onLevelChange('ALL');
              }}
              className={`py-1.5 px-2 rounded-[4px] text-xs font-semibold border cursor-pointer ${
                filterLevel === 'ALL'
                  ? 'bg-theme-accent text-[#0D0420] border-theme-accent font-bold'
                  : 'bg-[#14072B] text-[#E5DDF5] border-white/12'
              }`}
            >
              Tất cả độ khó
            </button>
            {Object.entries(COGNITIVE_LEVELS).map(([key, val]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  vibrateTap();
                  onLevelChange(key);
                }}
                className={`py-1.5 px-2 rounded-[4px] text-xs font-semibold border truncate cursor-pointer ${
                  filterLevel === key
                    ? 'bg-theme-accent text-[#0D0420] border-theme-accent font-bold'
                    : 'bg-[#14072B] text-[#E5DDF5] border-white/12'
                }`}
              >
                {val.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-[#B6A6D8] block mb-1.5">3. Trạng thái kiểm duyệt</label>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { key: 'ALL', label: 'Tất cả trạng thái' },
              { key: 'APPROVED', label: 'Đã duyệt' },
              { key: 'PENDING_REVIEW', label: 'Chờ duyệt' },
              { key: 'DRAFT', label: 'Bản nháp' }
            ].map((st) => (
              <button
                key={st.key}
                type="button"
                onClick={() => {
                  vibrateTap();
                  onStatusChange(st.key);
                }}
                className={`py-1.5 px-2 rounded-[4px] text-xs font-semibold border truncate cursor-pointer ${
                  filterStatus === st.key
                    ? 'bg-theme-accent text-[#0D0420] border-theme-accent font-bold'
                    : 'bg-[#14072B] text-[#E5DDF5] border-white/12'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-[#B6A6D8] block mb-1.5">
            4. Miền năng lực số (TT 02/2025)
          </label>
          <select
            value={filterDomain}
            onChange={(e) => onDomainChange(e.target.value)}
            className="w-full py-2 px-3 rounded-[4px] bg-[#14072B] border border-white/15 text-white font-sans text-xs"
          >
            <option value="ALL">Tất cả 6 miền</option>
            {Object.entries(DIGITAL_COMPETENCY_DOMAINS).map(([dKey, dVal]) => (
              <option key={dKey} value={dKey}>
                {dVal.code}: {dVal.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-[#B6A6D8] block mb-1.5">5. Chủ đề &amp; Thẻ</label>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={filterTopic}
              onChange={(e) => onTopicChange(e.target.value)}
              className="w-full py-2 px-2.5 rounded-[4px] bg-[#14072B] border border-white/15 text-white font-sans text-xs truncate"
            >
              <option value="ALL">Tất cả chủ đề</option>
              {customCategories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={filterTag}
              onChange={(e) => onTagChange && onTagChange(e.target.value)}
              className="w-full py-2 px-2.5 rounded-[4px] bg-[#14072B] border border-white/15 text-white font-sans text-xs truncate"
            >
              <option value="ALL">Tất cả nhãn</option>
              {questionBankManager.getCustomTags().map((t: any) => {
                const val = typeof t === 'string' ? t : t.name || t.id;
                return (
                  <option key={val} value={val}>
                    #{val}
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </ResponsiveModal>
    </div>
  );
};
