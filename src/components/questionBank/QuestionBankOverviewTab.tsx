import React, { useMemo } from 'react';
import { 
  BarChart3, 
  Sparkles,
  Layers,
  Compass,
  Rocket,
  Flag,
  FileSpreadsheet,
  Theater,
  BookOpen,
  Zap,
  Plus,
  ShieldAlert,
  ArrowRight,
  Target,
  FileText,
  Clock,
  CheckCircle2,
  CheckCircle,
  FileEdit,
  Terminal,
  Award,
  PlayCircle,
  TrendingUp
} from 'lucide-react';
import { QuestionItem, BtiRoundGroupKey, DigitalCompetencyDomainKey } from '../../types';
import { DIGITAL_COMPETENCY_DOMAINS } from '../../data/digitalCompetencyData';
import { DashboardOverviewHeader } from './DashboardOverviewHeader';
import { KnowledgeAreaDifficultyWidget } from './KnowledgeAreaDifficultyWidget';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap } from '../../utils/hapticUtils';

interface QuestionBankOverviewTabProps {
  questions: QuestionItem[];
  stats: any;
  onNavigateTab: (tab: 'QUESTIONS' | 'MODERATION' | 'AI_STUDIO' | 'EXCEL_HUB' | 'SCENARIOS' | 'LEGAL_DOCS' | 'MATRIX' | 'STATS' | 'PRACTICE') => void;
  onFilterRound: (round: BtiRoundGroupKey) => void;
  onFilterLevel: (level: string) => void;
  onFilterDomain?: (domain: string) => void;
  onFilterStatus: (status: string) => void;
  onOpenAddQuestion: () => void;
  onOpenBulkImport: () => void;
  onOpenExamGenerator: () => void;
  onOpenDuplicateChecker?: () => void;
  onOpenBulkGenerator?: () => void;
  onOpenSimulator?: () => void;
  onOpenCertificate?: () => void;
}

export const QuestionBankOverviewTab: React.FC<QuestionBankOverviewTabProps> = ({
  questions,
  stats,
  onNavigateTab,
  onFilterRound,
  onFilterLevel,
  onFilterDomain,
  onFilterStatus,
  onOpenAddQuestion,
  onOpenBulkImport,
  onOpenExamGenerator,
  onOpenDuplicateChecker,
  onOpenBulkGenerator,
  onOpenSimulator,
  onOpenCertificate
}) => {
  const totalQuestions = questions.length;

  // 4 Gameshow Rounds Breakdown
  const roundCounts = useMemo(() => {
    const counts = {
      KHOI_DONG: { total: 0, approved: 0, pending: 0, draft: 0 },
      VCNV: { total: 0, approved: 0, pending: 0, draft: 0 },
      TANG_TOC: { total: 0, approved: 0, pending: 0, draft: 0 },
      VE_DICH: { total: 0, approved: 0, pending: 0, draft: 0 },
    };

    questions.forEach(q => {
      const r = q.round_group || (
        q.round_name?.includes('Khởi động') ? 'KHOI_DONG' :
        q.round_name?.includes('Vượt') ? 'VCNV' :
        q.round_name?.includes('Tăng') ? 'TANG_TOC' :
        q.round_name?.includes('Về đích') ? 'VE_DICH' : 'KHOI_DONG'
      );

      const st = q.approval_status;
      if (counts[r as keyof typeof counts]) {
        counts[r as keyof typeof counts].total++;
        if (st === 'APPROVED') counts[r as keyof typeof counts].approved++;
        else if (st === 'PENDING_REVIEW') counts[r as keyof typeof counts].pending++;
        else counts[r as keyof typeof counts].draft++;
      }
    });

    return counts;
  }, [questions]);

  const totalGameshowQuestions = 
    roundCounts.KHOI_DONG.total + 
    roundCounts.VCNV.total + 
    roundCounts.TANG_TOC.total + 
    roundCounts.VE_DICH.total;

  // 4 Gameshow Rounds Config for Compact, Clean Rendering
  const roundConfigs = useMemo(() => [
    {
      key: 'KHOI_DONG' as BtiRoundGroupKey,
      name: 'Khởi Động',
      target: '28 câu / trận',
      subtitle: 'Tốc độ & phản xạ nhanh',
      icon: Zap,
      accentColor: '#fbbf24',
      badgeClass: 'text-amber-400 bg-amber-400/10 border-amber-400/30',
      data: roundCounts.KHOI_DONG
    },
    {
      key: 'VCNV' as BtiRoundGroupKey,
      name: 'Vượt CNV',
      fullName: 'Vượt Chướng Ngại Vật',
      target: '16 câu + Từ khóa',
      subtitle: 'Suy luận & xâu chuỗi',
      icon: Compass,
      accentColor: '#38bdf8',
      badgeClass: 'text-sky-400 bg-sky-400/10 border-sky-400/30',
      data: roundCounts.VCNV
    },
    {
      key: 'TANG_TOC' as BtiRoundGroupKey,
      name: 'Tăng Tốc',
      target: '16 câu / trận',
      subtitle: 'Đột phá điểm số',
      icon: Rocket,
      accentColor: '#c084fc',
      badgeClass: 'text-purple-400 bg-purple-400/10 border-purple-400/30',
      data: roundCounts.TANG_TOC
    },
    {
      key: 'VE_DICH' as BtiRoundGroupKey,
      name: 'Về Đích',
      target: '16 câu / gói',
      subtitle: 'NSHV & Tình huống',
      icon: Flag,
      accentColor: '#fb7185',
      badgeClass: 'text-rose-400 bg-rose-400/10 border-rose-400/30',
      data: roundCounts.VE_DICH
    }
  ], [roundCounts]);

  // Quick Action Hub Configuration
  const quickActions = useMemo(() => [
    {
      id: 'add',
      title: 'Thêm Câu Hỏi Mới',
      subtitle: 'Soạn thủ công KaTeX & Media',
      icon: Plus,
      colorClass: 'text-theme-accent bg-theme-accent/15 border-theme-accent/30 hover:border-theme-accent hover:bg-theme-accent/25',
      iconBg: 'bg-theme-accent/20 text-theme-accent',
      onClick: () => {
        vibrateTap();
        soundFx.playClick();
        onOpenAddQuestion();
      }
    },
    {
      id: 'ai_studio',
      title: 'AI Studio',
      subtitle: 'Sinh đề tự động chuẩn BTI',
      icon: Sparkles,
      colorClass: 'text-purple-300 bg-purple-500/10 border-purple-500/25 hover:border-purple-400 hover:bg-purple-500/20',
      iconBg: 'bg-purple-500/20 text-purple-300',
      onClick: () => {
        vibrateTap();
        soundFx.playClick();
        onNavigateTab('AI_STUDIO');
      }
    },
    {
      id: 'bulk_import',
      title: 'Nhập Hàng Loạt',
      subtitle: 'File Excel (.xlsx) hoặc Text',
      icon: FileSpreadsheet,
      colorClass: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25 hover:border-emerald-400 hover:bg-emerald-500/20',
      iconBg: 'bg-emerald-500/20 text-emerald-300',
      onClick: () => {
        vibrateTap();
        soundFx.playClick();
        onOpenBulkImport();
      }
    },
    ...(onOpenBulkGenerator ? [{
      id: 'antigravity_bulk',
      title: 'Sinh Hàng Loạt Sandbox',
      subtitle: 'Agent Antigravity tạo & kiểm thử',
      icon: Terminal,
      colorClass: 'text-sky-300 bg-sky-500/15 border-sky-500/30 hover:border-sky-400 hover:bg-sky-500/25',
      iconBg: 'bg-sky-500/20 text-sky-300',
      onClick: () => {
        vibrateTap();
        soundFx.playClick();
        onOpenBulkGenerator();
      }
    }] : []),
    {
      id: 'exam_gen',
      title: 'Tạo Đề Thi Thử AI',
      subtitle: 'Cân bằng ma trận độ khó TT 02',
      icon: Sparkles,
      colorClass: 'text-amber-300 bg-amber-500/10 border-amber-500/25 hover:border-amber-400 hover:bg-amber-500/20',
      iconBg: 'bg-amber-500/20 text-amber-300',
      onClick: () => {
        vibrateTap();
        soundFx.playClick();
        onOpenExamGenerator();
      }
    },
    {
      id: 'scenarios',
      title: 'Kịch Bản Tình Huống',
      subtitle: 'Tình huống & 4 Nhánh Kịch',
      icon: Theater,
      colorClass: 'text-rose-300 bg-rose-500/10 border-rose-500/25 hover:border-rose-400 hover:bg-rose-500/20',
      iconBg: 'bg-rose-500/20 text-rose-300',
      onClick: () => {
        vibrateTap();
        soundFx.playClick();
        onNavigateTab('SCENARIOS');
      }
    },
    {
      id: 'excel_hub',
      title: 'Mẫu Excel Chuẩn',
      subtitle: 'Tải template nhập liệu BTI',
      icon: FileSpreadsheet,
      colorClass: 'text-teal-300 bg-teal-500/10 border-teal-500/25 hover:border-teal-400 hover:bg-teal-500/20',
      iconBg: 'bg-teal-500/20 text-teal-300',
      onClick: () => {
        vibrateTap();
        soundFx.playClick();
        onNavigateTab('EXCEL_HUB');
      }
    },
    ...(onOpenSimulator ? [{
      id: 'simulator',
      title: 'Giả Lập An Toàn Số',
      subtitle: 'Mô phỏng Phishing & NĐ 13/2023',
      icon: ShieldAlert,
      colorClass: 'text-sky-300 bg-sky-500/10 border-sky-500/25 hover:border-sky-400 hover:bg-sky-500/20',
      iconBg: 'bg-sky-500/20 text-sky-300',
      onClick: () => {
        vibrateTap();
        soundFx.playClick();
        onOpenSimulator();
      }
    }] : []),
    ...(onOpenCertificate ? [{
      id: 'certificate',
      title: 'Chứng Nhận Năng Lực Số',
      subtitle: 'Cấp chứng chỉ BTI kèm mã QR',
      icon: Award,
      colorClass: 'text-amber-300 bg-amber-500/10 border-amber-500/25 hover:border-amber-400 hover:bg-amber-500/20',
      iconBg: 'bg-amber-500/20 text-amber-300',
      onClick: () => {
        vibrateTap();
        soundFx.playClick();
        onOpenCertificate();
      }
    }] : []),
    ...(onOpenDuplicateChecker ? [{
      id: 'duplicate_checker',
      title: 'Rà Soát Trùng Lặp',
      subtitle: 'Quét đối sánh trùng lặp AI',
      icon: ShieldAlert,
      colorClass: 'text-rose-300 bg-rose-500/10 border-rose-500/25 hover:border-rose-400 hover:bg-rose-500/20',
      iconBg: 'bg-rose-500/20 text-rose-300',
      onClick: () => {
        vibrateTap();
        soundFx.playClick();
        onOpenDuplicateChecker();
      }
    }] : []),
    {
      id: 'stats_dashboard',
      title: 'Thống Kê Toàn Diện',
      subtitle: 'Ma trận nhiệt 6x4 & KPI',
      icon: TrendingUp,
      colorClass: 'text-purple-300 bg-purple-500/10 border-purple-500/25 hover:border-purple-400 hover:bg-purple-500/20',
      iconBg: 'bg-purple-500/20 text-purple-300',
      onClick: () => {
        vibrateTap();
        soundFx.playClick();
        onNavigateTab('STATS');
      }
    },
    {
      id: 'practice_exam',
      title: 'Thi Thử BTI 2026',
      subtitle: 'Luyện tập ngẫu nhiên có bấm giờ',
      icon: PlayCircle,
      colorClass: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25 hover:border-emerald-400 hover:bg-emerald-500/20',
      iconBg: 'bg-emerald-500/20 text-emerald-300',
      onClick: () => {
        vibrateTap();
        soundFx.playClick();
        onNavigateTab('PRACTICE');
      }
    },
    {
      id: 'matrix',
      title: 'Ma Trận 6x4 Toàn Diện',
      subtitle: 'Chi tiết 24 ô chuẩn Bộ GD&ĐT',
      icon: Layers,
      colorClass: 'text-sky-300 bg-sky-500/10 border-sky-500/25 hover:border-sky-400 hover:bg-sky-500/20',
      iconBg: 'bg-sky-500/20 text-sky-300',
      onClick: () => {
        vibrateTap();
        soundFx.playClick();
        onNavigateTab('MATRIX');
      }
    }
  ], [onOpenAddQuestion, onNavigateTab, onOpenBulkImport, onOpenExamGenerator, onOpenDuplicateChecker]);

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* 1. TOURNAMENT STAGE KPI BAR */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Card 1: Tổng câu hỏi */}
        <div 
          onClick={() => {
            vibrateTap();
            soundFx.playClick();
            onNavigateTab('QUESTIONS');
          }}
          className="fluent-card p-4 rounded-[6px] bg-[#1C093B]/80 border border-purple-500/35 hover:border-purple-400/70 transition-colors cursor-pointer space-y-1.5 group"
        >
          <div className="flex items-center justify-between text-xs text-purple-200">
            <span className="font-semibold text-slate-200">Tổng Câu Hỏi</span>
            <Layers className="w-4 h-4 text-purple-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <strong className="text-2xl font-bold text-white group-hover:text-purple-300 font-mono tracking-tight tabular-nums">
              {stats.total}
            </strong>
            <span className="text-[11px] font-mono tabular-nums text-emerald-400">
              ({stats.byStatus?.APPROVED || 0} đã duyệt)
            </span>
          </div>
          <p className="text-[11px] text-purple-200/75 truncate">
            Sẵn sàng xuất đề thi tự động
          </p>
        </div>

        {/* Card 2: Vòng Loại Bộ GD&ĐT */}
        <div 
          onClick={() => {
            vibrateTap();
            soundFx.playClick();
            onFilterRound('VONG_LOAI' as any);
          }}
          className="fluent-card p-4 rounded-[6px] bg-indigo-950/30 border border-indigo-500/35 hover:border-indigo-400/70 transition-colors cursor-pointer space-y-1.5 group"
        >
          <div className="flex items-center justify-between text-xs text-indigo-300">
            <span className="font-semibold text-slate-200">Vòng Loại BGD</span>
            <Zap className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <strong className="text-2xl font-bold text-white group-hover:text-indigo-300 font-mono tracking-tight tabular-nums">
              {stats.byStage?.VONG_LOAI || 0}
            </strong>
            <span className="text-[11px] text-slate-400">câu</span>
          </div>
          <p className="text-[11px] text-indigo-200/75 truncate">
            Chuẩn 28 câu trắc nghiệm &amp; điền
          </p>
        </div>

        {/* Card 3: 3 Vòng Bán Kết */}
        <div 
          onClick={() => {
            vibrateTap();
            soundFx.playClick();
            onFilterRound('BAN_KET' as any);
          }}
          className="fluent-card p-4 rounded-[6px] bg-sky-950/30 border border-sky-500/35 hover:border-sky-400/70 transition-colors cursor-pointer space-y-1.5 group"
        >
          <div className="flex items-center justify-between text-xs text-sky-300">
            <span className="font-semibold text-slate-200">3 Vòng Bán Kết</span>
            <Compass className="w-4 h-4 text-sky-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <strong className="text-2xl font-bold text-white group-hover:text-sky-300 font-mono tracking-tight tabular-nums">
              {(stats.byStage?.BAN_KET_1 || 0) + (stats.byStage?.BAN_KET_2 || 0) + (stats.byStage?.BAN_KET_3 || 0)}
            </strong>
            <span className="text-[11px] text-slate-400">câu</span>
          </div>
          <p className="text-[11px] text-sky-200/75 truncate">
            Lượt riêng &amp; chung 3 trận
          </p>
        </div>

        {/* Card 4: Đêm Chung Kết */}
        <div 
          onClick={() => {
            vibrateTap();
            soundFx.playClick();
            onFilterRound('CHUNG_KET' as any);
          }}
          className="fluent-card p-4 rounded-[6px] bg-rose-950/30 border border-rose-500/35 hover:border-rose-400/70 transition-colors cursor-pointer space-y-1.5 group"
        >
          <div className="flex items-center justify-between text-xs text-rose-300">
            <span className="font-semibold text-slate-200">Đêm Chung Kết</span>
            <Award className="w-4 h-4 text-rose-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <strong className="text-2xl font-bold text-white group-hover:text-rose-300 font-mono tracking-tight tabular-nums">
              {stats.byStage?.CHUNG_KET || 0}
            </strong>
            <span className="text-[11px] text-slate-400">câu</span>
          </div>
          <p className="text-[11px] text-rose-200/75 truncate">
            Tăng tốc &amp; Về đích trực tiếp
          </p>
        </div>

        {/* Card 5: Kịch Bản Tương Tác */}
        <div 
          onClick={() => {
            vibrateTap();
            soundFx.playClick();
            onNavigateTab('SCENARIOS');
          }}
          className="fluent-card p-4 rounded-[6px] bg-amber-950/30 border border-amber-500/35 hover:border-amber-400/70 transition-colors cursor-pointer space-y-1.5 group"
        >
          <div className="flex items-center justify-between text-xs text-amber-300">
            <span className="font-semibold text-slate-200">Kịch Bản Tình Huống</span>
            <Theater className="w-4 h-4 text-amber-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <strong className="text-2xl font-bold text-amber-300 font-mono tracking-tight tabular-nums">
              {stats.scenariosCount || 0}
            </strong>
            <span className="text-[11px] text-slate-400">kịch bản</span>
          </div>
          <p className="text-[11px] text-amber-200/75 truncate">
            4 kịch bản rẽ nhánh thực tế
          </p>
        </div>

        {/* Card 6: Văn Bản Pháp Lý */}
        <div 
          onClick={() => {
            vibrateTap();
            soundFx.playClick();
            onNavigateTab('LEGAL_DOCS');
          }}
          className="fluent-card p-4 rounded-[6px] bg-emerald-950/30 border border-emerald-500/35 hover:border-emerald-400/70 transition-colors cursor-pointer space-y-1.5 group"
        >
          <div className="flex items-center justify-between text-xs text-emerald-300">
            <span className="font-semibold text-slate-200">Văn Bản Pháp Lý</span>
            <BookOpen className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <strong className="text-2xl font-bold text-emerald-300 font-mono tracking-tight tabular-nums">
              {stats.documentsCount || 0}
            </strong>
            <span className="text-[11px] text-slate-400">văn bản</span>
          </div>
          <p className="text-[11px] text-emerald-200/75 truncate">
            Căn cứ TT 02 &amp; NĐ 13
          </p>
        </div>
      </div>

      {/* 2. THỐNG KÊ NGÂN HÀNG ĐỀ (Visual Recharts Dashboard Overview Header) */}
      <DashboardOverviewHeader
        questions={questions}
        onFilterLevel={(lvl) => {
          onFilterLevel(lvl);
        }}
        onFilterStatus={(st) => {
          onFilterStatus(st);
        }}
        onFilterRoundGroup={(r) => {
          if (r !== 'ALL') onFilterRound(r);
        }}
        defaultExpanded={true}
      />

      {/* 3. PHÂN BỔ 4 PHẦN THI GAMESHOW BTI 2026 */}
      <div className="fluent-box p-4 rounded-[6px] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-[4px] bg-theme-accent/15 text-theme-accent shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#F5EFF9] tracking-tight">
                Phân Bổ Câu Hỏi Theo 4 Phần Thi <span className="text-xs font-normal text-[#B6A6D8]">· Gameshow BTI 2026</span>
              </h3>
              <p className="text-xs text-[#B6A6D8]/80">
                Nhấp vào từng phần thi để lọc nhanh câu hỏi tương ứng trong ngân hàng đề.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[#B6A6D8]">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" /> Đã duyệt
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> Chờ duyệt
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-slate-400 inline-block" /> Bản nháp
            </span>
          </div>
        </div>

        {/* 4 Round Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {roundConfigs.map((round) => {
            const Icon = round.icon;
            const roundPct = totalGameshowQuestions > 0 
              ? Math.round((round.data.total / totalGameshowQuestions) * 100) 
              : 0;
            const approvedPct = round.data.total > 0 ? (round.data.approved / round.data.total) * 100 : 0;
            const pendingPct = round.data.total > 0 ? (round.data.pending / round.data.total) * 100 : 0;
            const draftPct = round.data.total > 0 ? (round.data.draft / round.data.total) * 100 : 0;

            return (
              <button
                key={round.key}
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  onFilterRound(round.key);
                }}
                className="group relative p-3.5 rounded-[6px] bg-[#190839]/80 hover:bg-[#241148] border border-white/10 hover:border-theme-accent/60 transition-colors text-left flex flex-col justify-between cursor-pointer"
              >
                <div>
                  {/* Top: Icon + Name + Target */}
                  <div className="flex items-center justify-between gap-1.5 mb-2">
                    <div className="flex items-center gap-2 truncate">
                      <div className="w-6 h-6 rounded-[4px] bg-white/5 flex items-center justify-center shrink-0 border border-white/10" style={{ color: round.accentColor }}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[13px] font-bold text-white group-hover:text-theme-accent transition truncate">
                        {round.name}
                      </span>
                    </div>
                    <span className="text-[10.5px] text-[#B6A6D8] font-mono tabular-nums shrink-0">
                      {round.target}
                    </span>
                  </div>

                  {/* Middle: Count & Breakdown */}
                  <div className="flex items-baseline justify-between mb-1.5">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-bold text-white group-hover:text-theme-accent transition font-mono tabular-nums">
                        {round.data.total}
                      </span>
                      <span className="text-[11px] text-[#B6A6D8] font-mono tabular-nums">câu ({roundPct}%)</span>
                    </div>
                  </div>

                  {/* Segmented Progress Bar */}
                  <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden flex my-2">
                    <div
                      className="bg-emerald-400 h-full transition-all duration-500"
                      style={{ width: `${approvedPct}%` }}
                      title={`Đã duyệt: ${round.data.approved}`}
                    />
                    <div
                      className="bg-amber-400 h-full transition-all duration-500"
                      style={{ width: `${pendingPct}%` }}
                      title={`Chờ duyệt: ${round.data.pending}`}
                    />
                    <div
                      className="bg-slate-400 h-full transition-all duration-500"
                      style={{ width: `${draftPct}%` }}
                      title={`Bản nháp: ${round.data.draft}`}
                    />
                  </div>

                  {/* Status Breakdown */}
                  <div className="flex items-center justify-between text-[11px] text-[#B6A6D8] font-mono tabular-nums pt-1">
                    <span className="text-emerald-400 font-semibold">{round.data.approved} duyệt</span>
                    <span className="text-amber-300">{round.data.pending} chờ</span>
                    <span className="text-slate-300">{round.data.draft} nháp</span>
                  </div>
                </div>

                {/* Bottom: Subtitle & Filter prompt */}
                <div className="flex items-center justify-between text-[11px] text-[#B6A6D8]/80 mt-2.5 pt-2 border-t border-white/5">
                  <span className="truncate">{round.subtitle}</span>
                  <span className="text-[11px] font-semibold text-theme-accent group-hover:translate-x-0.5 transition-transform shrink-0">
                    Lọc →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. MA TRẬN ĐỘ PHỦ & PHÂN BỐ MIỀN TRI THỨC */}
      <KnowledgeAreaDifficultyWidget
        questions={questions}
        onFilterDomainAndLevel={(domainKey, level) => {
          vibrateTap();
          soundFx.playClick();
          if (domainKey && domainKey !== 'ALL') {
            onFilterDomain?.(domainKey);
          }
          if (level) {
            onFilterLevel(level);
          }
          onNavigateTab('QUESTIONS');
        }}
        onOpenFullMatrix={() => onNavigateTab('MATRIX')}
      />

      {/* 5. TÁC VỤ NHANH BIÊN TẬP & QUẢN TRỊ */}
      <div className="fluent-box p-4 rounded-[6px] space-y-3.5">
        <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-[4px] bg-amber-400/15 text-amber-400 shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Tác Vụ Nhanh Biên Tập &amp; Quản Trị
              </h3>
              <p className="text-xs text-[#B6A6D8]/80">
                Truy cập tức thì các công cụ tạo lập, kiểm thử, nhập liệu và kiểm duyệt ngân hàng đề
              </p>
            </div>
          </div>
          <span className="text-[11px] text-[#B6A6D8] hidden sm:inline">
            BTI 2026 · Toolkit
          </span>
        </div>

        {/* Action Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={action.onClick}
                className={`p-3 rounded-[6px] border text-left transition-colors flex items-start gap-2.5 group cursor-pointer ${action.colorClass}`}
              >
                <div className={`w-8 h-8 rounded-[4px] flex items-center justify-center shrink-0 ${action.iconBg}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[13px] font-bold text-white block group-hover:text-theme-accent transition truncate">
                    {action.title}
                  </span>
                  <span className="text-[11px] text-white/65 block truncate mt-0.5">
                    {action.subtitle}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
