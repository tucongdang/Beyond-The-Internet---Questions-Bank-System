import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  CartesianGrid
} from 'recharts';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  FileEdit,
  XCircle,
  Target,
  Zap,
  Flame,
  Crown,
  Layers,
  ChevronDown,
  ChevronUp,
  Filter,
  TrendingUp,
  Activity,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';
import { QuestionItem, CognitiveLevel, ApprovalStatus, BtiRoundGroupKey } from '../../types';
import { DIFFICULTY_CONFIGS, DifficultyBadgeAndMeter } from './DifficultyBadgeAndMeter';
import { DifficultyTrendChart30D } from './DifficultyTrendChart30D';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap } from '../../utils/hapticUtils';

interface DashboardOverviewHeaderProps {
  questions: QuestionItem[];
  currentFilterLevel?: string;
  currentFilterStatus?: string;
  currentFilterRoundGroup?: string;
  onFilterLevel?: (level: string) => void;
  onFilterStatus?: (status: string) => void;
  onFilterRoundGroup?: (round: BtiRoundGroupKey | 'ALL') => void;
  onResetFilters?: () => void;
  onOpenDifficultyAdvisor?: () => void;
  defaultExpanded?: boolean;
  className?: string;
}

type HeaderViewTab = 'COMBINED' | 'DIFFICULTY' | 'DIFFICULTY_TREND_30D' | 'STATUS' | 'STACKED_MATRIX';

// Custom Recharts Dark Glass Tooltip
const CustomChartTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[#160832]/95 border border-theme-accent/40 px-3 py-2.5 rounded-[4px] shadow-2xl text-xs font-sans z-[1000] text-white min-w-[160px] max-w-[260px] sm:max-w-[300px] pointer-events-none select-none">
        <div className="flex items-center gap-1.5 pb-1.5 border-b border-white/10 font-bold text-theme-accent">
          {data.icon && <data.icon className="w-3.5 h-3.5 shrink-0 text-theme-accent" />}
          <span className="whitespace-normal break-words">{data.name || label}</span>
        </div>
        <div className="pt-1.5 space-y-1">
          {payload.map((entry: any, index: number) => (
            <div key={`item-${index}`} className="flex items-center justify-between gap-3">
              <span className="text-slate-300 flex items-center gap-1.5 shrink-0">
                <span className="w-2 h-2 rounded-[2px] inline-block shrink-0" style={{ backgroundColor: entry.color || entry.fill }} />
                <span>{entry.name || 'Số lượng'}:</span>
              </span>
              <span className="font-mono tabular-nums font-bold text-white shrink-0">
                {entry.value} câu {data.percentage !== undefined ? `(${data.percentage}%)` : ''}
              </span>
            </div>
          ))}
          {data.description && (
            <p className="text-[10px] text-slate-300 pt-1.5 border-t border-white/10 leading-relaxed whitespace-normal break-words">
              {data.description}
            </p>
          )}
        </div>
      </div>
    );
  }
  return null;
};

export const DashboardOverviewHeader: React.FC<DashboardOverviewHeaderProps> = ({
  questions,
  currentFilterLevel = 'ALL',
  currentFilterStatus = 'ALL',
  currentFilterRoundGroup = 'ALL',
  onFilterLevel,
  onFilterStatus,
  onFilterRoundGroup,
  onResetFilters,
  onOpenDifficultyAdvisor,
  defaultExpanded = true,
  className = ''
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);
  const [activeTab, setActiveTab] = useState<HeaderViewTab>('COMBINED');

  const totalQuestions = questions.length;

  // 1. Difficulty Level Breakdown
  const difficultyData = useMemo(() => {
    let nhanBiet = 0;
    let thongHieu = 0;
    let vanDung = 0;
    let vanDungCao = 0;

    questions.forEach(q => {
      const lvl = q.cognitive_level;
      if (lvl === 'NHAN_BIET' || (q as any).difficulty === 'EASY') nhanBiet++;
      else if (lvl === 'THONG_HIEU' || (q as any).difficulty === 'MEDIUM') thongHieu++;
      else if (lvl === 'VAN_DUNG' || (q as any).difficulty === 'HARD') vanDung++;
      else if (lvl === 'VAN_DUNG_CAO') vanDungCao++;
      else thongHieu++;
    });

    const divisor = totalQuestions || 1;

    return [
      {
        key: 'NHAN_BIET',
        name: 'Nhận biết (Bậc 1-2)',
        shortName: 'Nhận biết',
        difficultyLabel: 'Dễ',
        count: nhanBiet,
        percentage: Math.round((nhanBiet / divisor) * 100),
        color: '#38bdf8', // sky-400
        hoverColor: '#7dd3fc',
        badgeBg: 'bg-sky-500/15',
        badgeBorder: 'border-sky-500/35',
        badgeText: 'text-sky-300',
        icon: Target,
        description: 'Tái hiện, nhận diện định nghĩa và thao tác cơ bản'
      },
      {
        key: 'THONG_HIEU',
        name: 'Thông hiểu (Bậc 3-4)',
        shortName: 'Thông hiểu',
        difficultyLabel: 'Trung bình',
        count: thongHieu,
        percentage: Math.round((thongHieu / divisor) * 100),
        color: '#34d399', // emerald-400
        hoverColor: '#6ee7b7',
        badgeBg: 'bg-emerald-500/15',
        badgeBorder: 'border-emerald-500/35',
        badgeText: 'text-emerald-300',
        icon: Zap,
        description: 'Hiểu bản chất, giải thích quy trình và phân loại'
      },
      {
        key: 'VAN_DUNG',
        name: 'Vận dụng (Bậc 5-6)',
        shortName: 'Vận dụng',
        difficultyLabel: 'Khá',
        count: vanDung,
        percentage: Math.round((vanDung / divisor) * 100),
        color: '#fbbf24', // amber-400
        hoverColor: '#fde68a',
        badgeBg: 'bg-amber-500/15',
        badgeBorder: 'border-amber-500/35',
        badgeText: 'text-amber-300',
        icon: Flame,
        description: 'Áp dụng kiến thức xử lý tình huống thực tế và sự cố số'
      },
      {
        key: 'VAN_DUNG_CAO',
        name: 'Vận dụng cao (Bậc 7-8)',
        shortName: 'Vận dụng cao',
        difficultyLabel: 'Khó',
        count: vanDungCao,
        percentage: Math.round((vanDungCao / divisor) * 100),
        color: '#f43f5e', // rose-500
        hoverColor: '#fb7185',
        badgeBg: 'bg-rose-500/15',
        badgeBorder: 'border-rose-500/35',
        badgeText: 'text-rose-300',
        icon: Crown,
        description: 'Phân tích đa chiều, phản biện và kiến tạo giải pháp an toàn'
      }
    ];
  }, [questions, totalQuestions]);

  // 2. Status & Pipeline Breakdown (Draft, Reviewed, Published, Rejected)
  const statusData = useMemo(() => {
    let published = 0; // APPROVED
    let reviewed = 0;  // PENDING_REVIEW
    let draft = 0;     // DRAFT / undefined
    let rejected = 0;  // REJECTED

    questions.forEach(q => {
      const st = q.approval_status;
      if (st === 'APPROVED') published++;
      else if (st === 'PENDING_REVIEW') reviewed++;
      else if (st === 'REJECTED') rejected++;
      else draft++;
    });

    const divisor = totalQuestions || 1;

    return [
      {
        key: 'APPROVED',
        name: 'Đã phê duyệt (Published)',
        shortName: 'Đã phê duyệt',
        count: published,
        percentage: Math.round((published / divisor) * 100),
        color: '#10b981', // emerald-500
        hoverColor: '#34d399',
        badgeBg: 'bg-emerald-500/15',
        badgeBorder: 'border-emerald-500/35',
        badgeText: 'text-emerald-300',
        icon: CheckCircle2,
        description: 'Đã qua thẩm định và sẵn sàng sử dụng trong trận đấu'
      },
      {
        key: 'PENDING_REVIEW',
        name: 'Chờ duyệt (Reviewed/Pending)',
        shortName: 'Chờ kiểm duyệt',
        count: reviewed,
        percentage: Math.round((reviewed / divisor) * 100),
        color: '#f59e0b', // amber-500
        hoverColor: '#fbbf24',
        badgeBg: 'bg-amber-500/15',
        badgeBorder: 'border-amber-500/35',
        badgeText: 'text-amber-300',
        icon: Clock,
        description: 'Đã soạn thảo hoàn tất và đang chờ Hội đồng rà soát'
      },
      {
        key: 'DRAFT',
        name: 'Bản nháp (Draft)',
        shortName: 'Bản nháp',
        count: draft,
        percentage: Math.round((draft / divisor) * 100),
        color: '#38bdf8', // sky-400
        hoverColor: '#60a5fa',
        badgeBg: 'bg-sky-500/15',
        badgeBorder: 'border-sky-500/35',
        badgeText: 'text-sky-300',
        icon: FileEdit,
        description: 'Đang biên soạn hoặc chỉnh sửa cục bộ'
      },
      {
        key: 'REJECTED',
        name: 'Cần chỉnh sửa (Revision)',
        shortName: 'Cần chỉnh sửa',
        count: rejected,
        percentage: Math.round((rejected / divisor) * 100),
        color: '#f43f5e', // rose-500
        hoverColor: '#fb7185',
        badgeBg: 'bg-rose-500/15',
        badgeBorder: 'border-rose-500/35',
        badgeText: 'text-rose-300',
        icon: XCircle,
        description: 'Hội đồng yêu cầu điều chỉnh nội dung hoặc căn cứ pháp lý'
      }
    ];
  }, [questions, totalQuestions]);

  // 3. Stacked Cross-Matrix Data: Difficulty Level vs Approval Status
  const stackedDifficultyStatusData = useMemo(() => {
    const map: Record<string, { levelKey: string; name: string; shortName: string; APPROVED: number; PENDING_REVIEW: number; DRAFT: number; REJECTED: number; total: number }> = {
      NHAN_BIET: { levelKey: 'NHAN_BIET', name: 'Nhận biết (Dễ)', shortName: 'Nhận biết', APPROVED: 0, PENDING_REVIEW: 0, DRAFT: 0, REJECTED: 0, total: 0 },
      THONG_HIEU: { levelKey: 'THONG_HIEU', name: 'Thông hiểu (TB)', shortName: 'Thông hiểu', APPROVED: 0, PENDING_REVIEW: 0, DRAFT: 0, REJECTED: 0, total: 0 },
      VAN_DUNG: { levelKey: 'VAN_DUNG', name: 'Vận dụng (Khá)', shortName: 'Vận dụng', APPROVED: 0, PENDING_REVIEW: 0, DRAFT: 0, REJECTED: 0, total: 0 },
      VAN_DUNG_CAO: { levelKey: 'VAN_DUNG_CAO', name: 'Vận dụng cao (Khó)', shortName: 'VD Cao', APPROVED: 0, PENDING_REVIEW: 0, DRAFT: 0, REJECTED: 0, total: 0 }
    };

    questions.forEach(q => {
      const lvl = q.cognitive_level || 'THONG_HIEU';
      const target = map[lvl] || map.THONG_HIEU;
      const st = q.approval_status || 'DRAFT';

      if (st === 'APPROVED') target.APPROVED++;
      else if (st === 'PENDING_REVIEW') target.PENDING_REVIEW++;
      else if (st === 'REJECTED') target.REJECTED++;
      else target.DRAFT++;

      target.total++;
    });

    return Object.values(map);
  }, [questions]);

  // 4. Quick KPI Metrics
  const approvedCount = statusData.find(s => s.key === 'APPROVED')?.count || 0;
  const publishedRate = totalQuestions > 0 ? Math.round((approvedCount / totalQuestions) * 100) : 0;

  // Handler for chart clicks
  const handleDifficultyClick = (levelKey: string) => {
    vibrateTap();
    soundFx.playClick();
    if (onFilterLevel) {
      if (currentFilterLevel === levelKey) {
        onFilterLevel('ALL');
      } else {
        onFilterLevel(levelKey);
      }
    }
  };

  const handleStatusClick = (statusKey: string) => {
    vibrateTap();
    soundFx.playClick();
    if (onFilterStatus) {
      if (currentFilterStatus === statusKey) {
        onFilterStatus('ALL');
      } else {
        onFilterStatus(statusKey);
      }
    }
  };

  const hasActiveFilters = currentFilterLevel !== 'ALL' || currentFilterStatus !== 'ALL' || currentFilterRoundGroup !== 'ALL';

  return (
    <div
      id="dashboard-overview-header"
      className={`rounded-[6px] bg-[#16082E] border border-white/10 overflow-hidden transition-all ${className}`}
    >
      {/* 1. Header Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10">
        <div className="flex items-center gap-2.5 flex-wrap">
          <BarChart3 className="w-4 h-4 text-theme-accent shrink-0" />
          <h3 className="text-sm font-bold text-white tracking-tight flex items-center gap-2">
            <span>Cơ Cấu Ngân Hàng Đề</span>
            <span className="text-xs font-mono font-semibold text-theme-accent tabular-nums">
              · {totalQuestions} câu
            </span>
          </h3>
        </div>

        {/* View Switchers & Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {hasActiveFilters && (
            <div className="flex items-center gap-1.5 text-xs text-amber-300 mr-1">
              <Filter className="w-3 h-3 text-amber-400" />
              {currentFilterLevel !== 'ALL' && (
                <span className="font-semibold">
                  {DIFFICULTY_CONFIGS[currentFilterLevel as CognitiveLevel]?.label || currentFilterLevel}
                </span>
              )}
              {currentFilterStatus !== 'ALL' && (
                <span className="font-semibold">
                  {currentFilterStatus === 'APPROVED' ? 'Đã duyệt' : currentFilterStatus === 'PENDING_REVIEW' ? 'Chờ duyệt' : currentFilterStatus}
                </span>
              )}
              {onResetFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="hover:text-white underline text-[11px] cursor-pointer flex items-center gap-0.5"
                  title="Xóa tất cả bộ lọc"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Xóa</span>
                </button>
              )}
            </div>
          )}

          {/* Tab Selector */}
          <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar text-xs">
            {[
              { id: 'COMBINED' as HeaderViewTab, btnId: 'tab-overview-combined', label: 'Toàn cảnh', icon: Activity },
              { id: 'DIFFICULTY' as HeaderViewTab, btnId: 'tab-overview-difficulty', label: 'Độ khó', icon: Target },
              { id: 'DIFFICULTY_TREND_30D' as HeaderViewTab, btnId: 'tab-overview-trend', label: 'Xu hướng 30 ngày', icon: TrendingUp },
              { id: 'STATUS' as HeaderViewTab, btnId: 'tab-overview-status', label: 'Trạng thái', icon: ShieldCheck },
              { id: 'STACKED_MATRIX' as HeaderViewTab, btnId: 'tab-overview-matrix', label: 'Ma trận chồng', icon: Layers }
            ].map((item) => {
              const Icon = item.icon;
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  id={item.btnId}
                  onClick={() => {
                    vibrateTap();
                    soundFx.playClick();
                    setActiveTab(item.id);
                  }}
                  className={`px-3 py-1.5 rounded-[4px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#3E1D74]/85 text-[#F7CAC9] border border-[#F7CAC9]/40'
                      : 'text-[#B6A6D8] border border-transparent hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Expand/Collapse Toggle */}
          <button
            type="button"
            id="btn-toggle-overview-collapse"
            onClick={() => {
              vibrateTap();
              soundFx.playClick();
              setIsExpanded(!isExpanded);
            }}
            className="p-1.5 rounded-[4px] bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 transition cursor-pointer"
            title={isExpanded ? 'Thu gọn phần tổng quan' : 'Mở rộng phần tổng quan biểu đồ'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4 text-theme-accent" /> : <ChevronDown className="w-4 h-4 text-theme-accent" />}
          </button>
        </div>
      </div>

      {/* 2. Expandable Chart Content */}
      {isExpanded && (
        <div className="p-5 space-y-5 animate-fadeIn">
          {/* TAB 1: COMBINED (Side-by-Side Donut Charts separated by hairline) */}
          {activeTab === 'COMBINED' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-0 lg:divide-x lg:divide-white/10 items-stretch">
              {/* Left Column: Difficulty Donut Chart (6 cols) */}
              <div className="lg:col-span-6 lg:pr-6 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-[13px] font-bold text-white">
                    <Target className="w-4 h-4 text-sky-400" />
                    <span>Phân bổ Mức độ nhận thức (Độ khó)</span>
                  </div>
                  <span className="text-[11px] text-[#B6A6D8] font-mono tabular-nums">4 bậc</span>
                </div>

                {/* Recharts Pie / Donut Chart */}
                <div className="h-[210px] w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={difficultyData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        dataKey="count"
                        onClick={(entry: any) => handleDifficultyClick(String(entry?.key || entry?.payload?.key || ''))}
                        cursor="pointer"
                      >
                        {difficultyData.map((entry) => {
                          const isSelected = currentFilterLevel === entry.key;
                          return (
                            <Cell
                              key={`cell-diff-${entry.key}`}
                              fill={entry.color}
                              stroke={isSelected ? '#ffffff' : 'rgba(255,255,255,0.1)'}
                              strokeWidth={isSelected ? 3 : 1}
                              className="transition-all duration-300 hover:opacity-80"
                            />
                          );
                        })}
                      </Pie>
                      <Tooltip content={<CustomChartTooltip />} wrapperStyle={{ zIndex: 1000, outline: 'none' }} allowEscapeViewBox={{ x: true, y: true }} />
                    </PieChart>
                  </ResponsiveContainer>

                  {/* Centered Donut Summary Label */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
                    <span className="text-[10px] font-sans text-slate-400 uppercase tracking-wider">Độ khó</span>
                    <span className="text-xl font-black text-white font-mono tabular-nums">{totalQuestions}</span>
                    <span className="text-[9.5px] font-mono tabular-nums text-theme-accent">100%</span>
                  </div>
                </div>

                {/* Interactive Legend Items (flat, no nested boxes) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-white/10">
                  {difficultyData.map(item => {
                    const isSelected = currentFilterLevel === item.key;
                    const IconComponent = item.icon;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleDifficultyClick(item.key)}
                        className={`px-2 py-1.5 rounded-[4px] text-left transition cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? `${item.badgeBg} ring-1 ring-current`
                            : 'hover:bg-white/[0.05]'
                        }`}
                        title={`Bấm để lọc: ${item.name} (${item.count} câu, ${item.percentage}%)`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <span className={`text-[10.5px] font-semibold truncate flex items-center gap-1 ${item.badgeText}`}>
                            <IconComponent className="w-3 h-3 shrink-0" />
                            <span className="truncate">{item.shortName}</span>
                          </span>
                          <span className="text-[10px] font-mono tabular-nums text-[#B6A6D8]">{item.percentage}%</span>
                        </div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-sm font-bold text-white font-mono tabular-nums">{item.count}</span>
                          <span className="text-[10px] text-[#B6A6D8]/75">câu</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Status Pipeline Donut Chart (6 cols) */}
              <div className="lg:col-span-6 lg:pl-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/10 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-[13px] font-bold text-white">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Trạng thái kiểm duyệt &amp; Phát hành (Workflow)</span>
                  </div>
                  <span className="text-[11px] text-emerald-400 font-mono tabular-nums">{publishedRate}% Đã duyệt</span>
                </div>

                {/* Recharts Pie / Donut Chart */}
                <div className="h-[210px] w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        dataKey="count"
                        onClick={(entry: any) => handleStatusClick(String(entry?.key || entry?.payload?.key || ''))}
                        cursor="pointer"
                      >
                        {statusData.map((entry) => {
                          const isSelected = currentFilterStatus === entry.key;
                          return (
                            <Cell
                              key={`cell-status-${entry.key}`}
                              fill={entry.color}
                              stroke={isSelected ? '#ffffff' : 'rgba(255,255,255,0.1)'}
                              strokeWidth={isSelected ? 3 : 1}
                              className="transition-all duration-300 hover:opacity-80"
                            />
                          );
                        })}
                      </Pie>
                      <Tooltip content={<CustomChartTooltip />} wrapperStyle={{ zIndex: 1000, outline: 'none' }} allowEscapeViewBox={{ x: true, y: true }} />
                    </PieChart>
                  </ResponsiveContainer>

                  {/* Centered Donut Summary Label */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
                    <span className="text-[10px] font-sans text-slate-400 uppercase tracking-wider">Đã duyệt</span>
                    <span className="text-xl font-black text-emerald-400 font-mono tabular-nums">{approvedCount}</span>
                    <span className="text-[9.5px] font-mono tabular-nums text-slate-400">/{totalQuestions} câu</span>
                  </div>
                </div>

                {/* Interactive Legend Items */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-white/10">
                  {statusData.map(item => {
                    const isSelected = currentFilterStatus === item.key;
                    const IconComponent = item.icon;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleStatusClick(item.key)}
                        className={`px-2 py-1.5 rounded-[4px] text-left transition cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? `${item.badgeBg} ring-1 ring-current`
                            : 'hover:bg-white/[0.05]'
                        }`}
                        title={`Bấm để lọc: ${item.name} (${item.count} câu, ${item.percentage}%)`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <span className={`text-[10.5px] font-semibold truncate flex items-center gap-1 ${item.badgeText}`}>
                            <IconComponent className="w-3 h-3 shrink-0" />
                            <span className="truncate">{item.shortName}</span>
                          </span>
                          <span className="text-[10px] font-mono tabular-nums text-[#B6A6D8]">{item.percentage}%</span>
                        </div>
                        <div className="flex items-baseline gap-1">
                          <span className="text-sm font-bold text-white font-mono tabular-nums">{item.count}</span>
                          <span className="text-[10px] text-[#B6A6D8]/75">câu</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DIFFICULTY DETAILED BAR CHART */}
          {activeTab === 'DIFFICULTY' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-sky-400" />
                  <span className="text-xs font-bold text-white font-sans">Biểu đồ Phân bổ Mức độ nhận thức (Taxonomy 4 bậc)</span>
                </div>
                <span className="text-xs text-[#B6A6D8] font-sans">Bấm trực tiếp vào cột hoặc nhãn để lọc</span>
              </div>

              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={difficultyData} margin={{ top: 10, right: 35, left: 0, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
                    <XAxis 
                      dataKey="shortName" 
                      stroke="#B6A6D8" 
                      fontSize={11}
                      tickLine={false}
                    />
                    <YAxis 
                      stroke="#B6A6D8" 
                      fontSize={11}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip 
                      content={<CustomChartTooltip />} 
                      wrapperStyle={{ zIndex: 1000, outline: 'none' }} 
                      allowEscapeViewBox={{ x: true, y: true }} 
                      cursor={{ fill: 'rgba(247, 202, 201, 0.10)', radius: 4 }} 
                    />
                    <Bar 
                      dataKey="count" 
                      name="Số câu hỏi" 
                      radius={[4, 4, 0, 0]}
                      onClick={(entry: any) => handleDifficultyClick(String(entry?.key || entry?.payload?.key || ''))}
                      cursor="pointer"
                    >
                      {difficultyData.map((entry) => {
                        const isSelected = currentFilterLevel === entry.key;
                        return (
                          <Cell
                            key={`diff-bar-${entry.key}`}
                            fill={entry.color}
                            stroke={isSelected ? '#ffffff' : 'transparent'}
                            strokeWidth={isSelected ? 2 : 0}
                            className="transition-all duration-200 hover:brightness-125 cursor-pointer"
                          />
                        );
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Cognitive Level Explanatory Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-white/10">
                {difficultyData.map(item => {
                  const isSelected = currentFilterLevel === item.key;
                  return (
                    <div
                      key={item.key}
                      onClick={() => handleDifficultyClick(item.key)}
                      className={`p-2.5 rounded-[4px] border transition cursor-pointer ${
                        isSelected
                          ? `${item.badgeBg} ${item.badgeBorder} ring-1 ring-current`
                          : 'bg-black/25 border-white/5 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <DifficultyBadgeAndMeter level={item.key} showMeter={true} size="xs" />
                        <span className="text-xs font-black text-white font-mono">{item.count} câu</span>
                      </div>
                      <p className="text-[10px] text-slate-300 leading-tight">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: STATUS & WORKFLOW DETAILED VIEW */}
          {activeTab === 'STATUS' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-bold text-white font-sans">Quy trình Kiểm duyệt &amp; Phát hành (Workflow Pipeline)</span>
                </div>
                <span className="text-xs text-[#B6A6D8] font-sans"><span className="font-mono tabular-nums">{publishedRate}%</span> Sẵn sàng thi đấu</span>
              </div>

              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statusData} layout="vertical" margin={{ top: 10, right: 35, left: 40, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" horizontal={false} />
                    <XAxis type="number" stroke="#B6A6D8" fontSize={11} tickLine={false} allowDecimals={false} />
                    <YAxis type="category" dataKey="shortName" stroke="#B6A6D8" fontSize={11} tickLine={false} width={90} />
                    <Tooltip 
                      content={<CustomChartTooltip />} 
                      wrapperStyle={{ zIndex: 1000, outline: 'none' }} 
                      allowEscapeViewBox={{ x: true, y: true }} 
                      cursor={{ fill: 'rgba(247, 202, 201, 0.10)', radius: 4 }} 
                    />
                    <Bar 
                      dataKey="count" 
                      name="Số câu" 
                      radius={[0, 4, 4, 0]}
                      onClick={(entry: any) => handleStatusClick(String(entry?.key || entry?.payload?.key || ''))}
                      cursor="pointer"
                    >
                      {statusData.map((entry) => {
                        const isSelected = currentFilterStatus === entry.key;
                        return (
                          <Cell
                            key={`status-bar-${entry.key}`}
                            fill={entry.color}
                            stroke={isSelected ? '#ffffff' : 'transparent'}
                            strokeWidth={isSelected ? 2 : 0}
                            className="transition-all duration-200 hover:brightness-125 cursor-pointer"
                          />
                        );
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Status Action Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-white/10">
                {statusData.map(item => {
                  const isSelected = currentFilterStatus === item.key;
                  const IconComponent = item.icon;
                  return (
                    <div
                      key={item.key}
                      onClick={() => handleStatusClick(item.key)}
                      className={`p-2.5 rounded-[4px] border transition cursor-pointer ${
                        isSelected
                          ? `${item.badgeBg} ${item.badgeBorder} ring-1 ring-current`
                          : 'bg-black/25 border-white/5 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-[11px] font-bold flex items-center gap-1 ${item.badgeText}`}>
                          <IconComponent className="w-3.5 h-3.5" />
                          <span>{item.shortName}</span>
                        </span>
                        <span className="text-xs font-black text-white font-mono">{item.count} câu</span>
                      </div>
                      <p className="text-[10px] text-slate-300 leading-tight">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: STACKED CROSS-MATRIX (Difficulty by Status) */}
          {activeTab === 'STACKED_MATRIX' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-purple-400" />
                  <span className="text-xs font-bold text-white font-sans">Ma trận chồng: Mức độ nhận thức × Trạng thái kiểm duyệt</span>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-sans text-slate-300">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-[1px] bg-emerald-500 inline-block" /> Đã duyệt</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-[1px] bg-amber-500 inline-block" /> Chờ duyệt</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-[1px] bg-sky-400 inline-block" /> Bản nháp</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-[1px] bg-rose-500 inline-block" /> Cần sửa</span>
                </div>
              </div>

              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stackedDifficultyStatusData} margin={{ top: 10, right: 35, left: 0, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
                    <XAxis dataKey="name" stroke="#B6A6D8" fontSize={11} tickLine={false} />
                    <YAxis stroke="#B6A6D8" fontSize={11} tickLine={false} allowDecimals={false} />
                    <Tooltip 
                      content={<CustomChartTooltip />} 
                      wrapperStyle={{ zIndex: 1000, outline: 'none' }} 
                      allowEscapeViewBox={{ x: true, y: true }} 
                      cursor={{ fill: 'rgba(247, 202, 201, 0.10)', radius: 4 }} 
                    />
                    <Bar dataKey="APPROVED" name="Đã duyệt" stackId="a" fill="#10b981" />
                    <Bar dataKey="PENDING_REVIEW" name="Chờ duyệt" stackId="a" fill="#f59e0b" />
                    <Bar dataKey="DRAFT" name="Bản nháp" stackId="a" fill="#38bdf8" />
                    <Bar dataKey="REJECTED" name="Cần sửa" stackId="a" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Table breakdown below */}
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] font-sans text-left border border-white/10 rounded-[4px] overflow-hidden">
                  <thead className="bg-[#0c021c] text-[#B6A6D8]">
                    <tr>
                      <th className="p-2 border-b border-white/10 font-bold">Mức độ nhận thức</th>
                      <th className="p-2 border-b border-white/10 text-emerald-400 text-center font-bold">Đã duyệt</th>
                      <th className="p-2 border-b border-white/10 text-amber-300 text-center font-bold">Chờ duyệt</th>
                      <th className="p-2 border-b border-white/10 text-sky-300 text-center font-bold">Bản nháp</th>
                      <th className="p-2 border-b border-white/10 text-rose-300 text-center font-bold">Cần sửa</th>
                      <th className="p-2 border-b border-white/10 text-white text-right font-bold">Tổng cộng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 bg-black/20">
                    {stackedDifficultyStatusData.map(row => (
                      <tr key={row.levelKey} className="hover:bg-white/5 transition">
                        <td className="p-2 font-bold text-white flex items-center gap-1.5">
                          <DifficultyBadgeAndMeter level={row.levelKey} showMeter={false} size="xs" />
                          <span>{row.name}</span>
                        </td>
                        <td className="p-2 text-center text-emerald-300 font-mono tabular-nums font-bold">{row.APPROVED}</td>
                        <td className="p-2 text-center text-amber-300 font-mono tabular-nums font-bold">{row.PENDING_REVIEW}</td>
                        <td className="p-2 text-center text-sky-300 font-mono tabular-nums font-bold">{row.DRAFT}</td>
                        <td className="p-2 text-center text-rose-300 font-mono tabular-nums font-bold">{row.REJECTED}</td>
                        <td className="p-2 text-right font-mono tabular-nums font-bold text-theme-accent">{row.total} câu</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: DIFFICULTY TREND 30 DAYS LINE CHART */}
          {activeTab === 'DIFFICULTY_TREND_30D' && (
            <DifficultyTrendChart30D
              questions={questions}
              onFilterLevel={onFilterLevel}
              onOpenDifficultyAdvisor={onOpenDifficultyAdvisor}
            />
          )}
        </div>
      )}
    </div>
  );
};
