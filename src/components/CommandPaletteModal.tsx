import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  LayoutDashboard,
  Layers,
  ShieldCheck,
  BarChart3,
  TrendingUp,
  Sparkles,
  Zap,
  Wand2,
  ClipboardCheck,
  Theater,
  Scale,
  FileSpreadsheet,
  PlayCircle,
  Plus,
  Printer,
  Download,
  Target,
  Keyboard,
  Settings,
  Type,
  ArrowRight,
  PanelLeft,
  SlidersHorizontal,
  FolderPlus,
  Tag,
  Users,
  PackageCheck,
  Lock
} from 'lucide-react';
import {
  AiStudioSubTab,
  AnalyticsSubTab,
  DashboardActionType,
  GovernanceSubTab,
  MainTab,
  OverviewSubTab,
  PackagingSubTab,
  QuestionItem,
  QuestionsQualitySubTab
} from '../types';
import { questionBankManager } from '../services/questionBankManager';
import { soundFx } from '../services/audioEffects';
import { vibrateTap } from '../utils/hapticUtils';
import { ResponsiveModal } from './ui/ResponsiveModal';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  onSelectOverviewSubTab?: (tab: OverviewSubTab) => void;
  onSelectAnalyticsTab?: (tab: AnalyticsSubTab) => void;
  onSelectQuestionsQuality?: (sub: QuestionsQualitySubTab) => void;
  onSelectAiStudioTab?: (tab: AiStudioSubTab) => void;
  onSelectPackagingTab?: (tab: PackagingSubTab) => void;
  onSelectGovernanceTab?: (tab: GovernanceSubTab) => void;
  onDispatchDashboardAction: (action: DashboardActionType, searchText?: string) => void;
  onOpenGeminiStudio: () => void;
  onToggleFocusMode: () => void;
  onToggleSidebar: () => void;
  onOpenSettings: () => void;
  onOpenFontModal: () => void;
}

interface CommandItem {
  id: string;
  group: 'Điều hướng' | 'Thao tác nhanh' | 'AI & Khảo thí' | 'Hệ thống' | 'Câu hỏi khớp từ khóa';
  title: string;
  subtitle?: string;
  shortcut?: string;
  icon: React.ReactNode;
  execute: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  onSelectOverviewSubTab,
  onSelectAnalyticsTab,
  onSelectQuestionsQuality,
  onSelectAiStudioTab,
  onSelectPackagingTab,
  onSelectGovernanceTab,
  onDispatchDashboardAction,
  onOpenGeminiStudio,
  onToggleFocusMode,
  onToggleSidebar,
  onOpenSettings,
  onOpenFontModal
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setQuestions(questionBankManager.getQuestions());
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  const baseCommands: CommandItem[] = useMemo(
    () => [
      {
        id: 'act-new-q',
        group: 'Thao tác nhanh',
        title: 'Thêm Câu Hỏi Mới',
        subtitle: 'Mở không gian soạn thảo thủ công BTI 2026 (kèm Trợ lý AI)',
        shortcut: 'Ctrl+N',
        icon: <Plus className="w-4 h-4 text-[#F7CAC9]" />,
        execute: () => onDispatchDashboardAction('NEW_QUESTION')
      },
      {
        id: 'nav-overview',
        group: 'Điều hướng',
        title: '1. Phân Tích & Tổng Quan',
        subtitle: 'Tổng quan ngân hàng, ma trận 6×4, bản đồ nhiệt & cố vấn độ khó',
        shortcut: 'Alt+1',
        icon: <LayoutDashboard className="w-4 h-4" />,
        execute: () => (onSelectOverviewSubTab ? onSelectOverviewSubTab('SUMMARY') : onSelectTab('OVERVIEW'))
      },
      {
        id: 'nav-questions',
        group: 'Điều hướng',
        title: '2. Kho Đề & Kiểm Duyệt',
        subtitle: 'Tìm kiếm toàn văn, lọc ma trận, kiểm duyệt & soát chất lượng',
        shortcut: 'Alt+2',
        icon: <Layers className="w-4 h-4" />,
        execute: () => onSelectTab('QUESTIONS')
      },
      {
        id: 'nav-moderation',
        group: 'Điều hướng',
        title: 'Hàng Chờ Kiểm Duyệt',
        subtitle: 'Kho Đề & Kiểm Duyệt · Phê duyệt và phản hồi biên tập',
        shortcut: 'Alt+3',
        icon: <ShieldCheck className="w-4 h-4" />,
        execute: () => onDispatchDashboardAction('MODERATION_VIEW')
      },
      {
        id: 'nav-matrix',
        group: 'Điều hướng',
        title: 'Ma Trận 6×4 & Bản Đồ Nhiệt',
        subtitle: 'Phân Tích & Tổng Quan · Độ phủ khung năng lực số TT 02/2025',
        shortcut: 'Alt+4',
        icon: <BarChart3 className="w-4 h-4" />,
        execute: () => (onSelectAnalyticsTab ? onSelectAnalyticsTab('MATRIX') : onSelectTab('OVERVIEW'))
      },
      {
        id: 'nav-stats',
        group: 'Điều hướng',
        title: 'Thống Kê Ngân Hàng Đề',
        subtitle: 'Phân Tích & Tổng Quan · Phân bố vòng thi & mức nhận thức',
        icon: <TrendingUp className="w-4 h-4" />,
        execute: () => (onSelectAnalyticsTab ? onSelectAnalyticsTab('STATS') : onSelectTab('OVERVIEW'))
      },
      {
        id: 'nav-ai-studio',
        group: 'Điều hướng',
        title: '3. Soạn Đề & Trợ Lý AI',
        subtitle: 'Soạn thủ công (ưu tiên), Trợ lý AI, AutoPilot, Kịch bản & Excel',
        shortcut: 'Alt+5',
        icon: <Sparkles className="w-4 h-4 text-amber-300" />,
        execute: () => (onSelectAiStudioTab ? onSelectAiStudioTab('GENERATOR') : onSelectTab('AI_STUDIO'))
      },
      {
        id: 'act-autopilot',
        group: 'Điều hướng',
        title: 'AutoPilot Soạn Đề Trọn Gói 1-Click',
        subtitle: 'Soạn Đề & Trợ Lý AI · Sinh đề, phương án nhiễu & đối soát pháp lý',
        icon: <Zap className="w-4 h-4 text-amber-300" />,
        execute: () => (onSelectAiStudioTab ? onSelectAiStudioTab('AUTOPILOT') : onSelectTab('AI_STUDIO'))
      },
      {
        id: 'nav-scenarios',
        group: 'Điều hướng',
        title: 'Kịch Bản Tương Tác Phân Nhánh',
        subtitle: 'Soạn Đề & Trợ Lý AI · Tình huống sân khấu 4 nhánh A/B/C/D',
        icon: <Theater className="w-4 h-4" />,
        execute: () => (onSelectAiStudioTab ? onSelectAiStudioTab('SCENARIOS') : onSelectTab('AI_STUDIO'))
      },
      {
        id: 'nav-excel',
        group: 'Điều hướng',
        title: 'Nhập Hàng Loạt & Mẫu Excel Thi',
        subtitle: 'Soạn Đề & Trợ Lý AI · Nạp bảng tính chuẩn & trình nhập đa kênh',
        icon: <FileSpreadsheet className="w-4 h-4 text-emerald-300" />,
        execute: () => (onSelectAiStudioTab ? onSelectAiStudioTab('EXCEL_IMPORT') : onSelectTab('AI_STUDIO'))
      },
      {
        id: 'nav-packaging',
        group: 'Điều hướng',
        title: '4. Đóng Gói & Thi Thử',
        subtitle: 'Tạo bộ đề, Xuất Word/PDF/In A4, Niêm phong SHA-256 & Thi thử',
        shortcut: 'Alt+6',
        icon: <PackageCheck className="w-4 h-4 text-sky-300" />,
        execute: () => (onSelectPackagingTab ? onSelectPackagingTab('EXAM_GENERATOR') : onSelectTab('PACKAGING'))
      },
      {
        id: 'nav-practice',
        group: 'Điều hướng',
        title: 'Phòng Thi Thử BTI 2026',
        subtitle: 'Đóng Gói & Thi Thử · Mô phỏng phòng thi tính giờ thực tế',
        icon: <PlayCircle className="w-4 h-4 text-amber-300" />,
        execute: () => (onSelectPackagingTab ? onSelectPackagingTab('PRACTICE') : onSelectTab('PACKAGING'))
      },
      {
        id: 'nav-governance',
        group: 'Điều hướng',
        title: '5. Quản Trị & Học Liệu',
        subtitle: 'Danh mục, Thẻ nhãn, Gắn thẻ AI, Phân quyền RBAC & Pháp lý',
        shortcut: 'Alt+7',
        icon: <SlidersHorizontal className="w-4 h-4 text-[#F7CAC9]" />,
        execute: () => (onSelectGovernanceTab ? onSelectGovernanceTab('CATEGORIES') : onSelectTab('GOVERNANCE'))
      },
      {
        id: 'nav-legal',
        group: 'Điều hướng',
        title: 'Thư Viện Pháp Lý (TT 02/2025 & NĐ 13/2023)',
        subtitle: 'Quản Trị & Học Liệu · Văn bản quy phạm & hiệu lực pháp lý',
        shortcut: 'Alt+8',
        icon: <Scale className="w-4 h-4 text-emerald-300" />,
        execute: () => (onSelectGovernanceTab ? onSelectGovernanceTab('LEGAL_DOCS') : onSelectTab('GOVERNANCE'))
      },
      {
        id: 'act-gemini',
        group: 'AI & Khảo thí',
        title: 'Công Cụ Gemini Studio Mở Rộng',
        subtitle: 'Soạn Đề & Trợ Lý AI · Chatbot, Deep Research, Ảnh & Video Veo',
        icon: <Wand2 className="w-4 h-4 text-[#F7CAC9]" />,
        execute: () => (onSelectAiStudioTab ? onSelectAiStudioTab('TOOLS') : onOpenGeminiStudio())
      },
      {
        id: 'act-exam-gen',
        group: 'AI & Khảo thí',
        title: 'Tạo Bộ Đề Thi Cân Bằng Ma Trận',
        subtitle: 'Đóng Gói & Thi Thử · AI Mock Quiz Generator',
        shortcut: 'Ctrl+G',
        icon: <Sparkles className="w-4 h-4 text-amber-300" />,
        execute: () => onDispatchDashboardAction('EXAM_GENERATOR')
      },
      {
        id: 'act-seal-vault',
        group: 'AI & Khảo thí',
        title: 'Niêm Phong Mật Mã SHA-256 & Xuất Word',
        subtitle: 'Đóng Gói & Thi Thử · Toàn vẹn đề thi & bản in chính thức',
        icon: <Lock className="w-4 h-4 text-emerald-300" />,
        execute: () => (onSelectPackagingTab ? onSelectPackagingTab('SEAL_VAULT') : onSelectTab('PACKAGING'))
      },
      {
        id: 'act-dup',
        group: 'AI & Khảo thí',
        title: 'Quét Trùng Lặp & Soát Chất Lượng CTT',
        subtitle: 'Kho Đề & Kiểm Duyệt · Phát hiện trùng lặp & lệch khóa đáp án',
        icon: <ShieldCheck className="w-4 h-4 text-rose-300" />,
        execute: () =>
          onSelectQuestionsQuality
            ? onSelectQuestionsQuality('DUPLICATES')
            : onDispatchDashboardAction('DUPLICATE_CHECKER')
      },
      {
        id: 'act-difficulty-advisor',
        group: 'AI & Khảo thí',
        title: 'Cố Vấn Chuẩn Hóa Độ Khó AI',
        subtitle: 'Phân Tích & Tổng Quan · Đề xuất bậc nhận thức TT 02/2025',
        icon: <TrendingUp className="w-4 h-4 text-amber-300" />,
        execute: () =>
          onSelectOverviewSubTab
            ? onSelectOverviewSubTab('DIFFICULTY')
            : onDispatchDashboardAction('DIFFICULTY_ADVISOR')
      },
      {
        id: 'act-smart-tag',
        group: 'AI & Khảo thí',
        title: 'Gắn Thẻ Tri Thức Thông Minh (Smart Tagging AI)',
        subtitle: 'Quản Trị & Học Liệu · Phân tầng ma trận năng lực số',
        icon: <Tag className="w-4 h-4 text-purple-300" />,
        execute: () => onDispatchDashboardAction('SMART_TAGGING')
      },
      {
        id: 'act-ops-suite',
        group: 'AI & Khảo thí',
        title: 'Vòng Đời Cách Ly & Biến Thể Dự Phòng',
        subtitle: 'Đóng Gói & Thi Thử · Phân kho chính thức, cách ly chống lặp',
        icon: <ClipboardCheck className="w-4 h-4 text-cyan-300" />,
        execute: () =>
          onSelectPackagingTab ? onSelectPackagingTab('LIFECYCLE_RESERVE') : onDispatchDashboardAction('OPERATIONS_SUITE')
      },
      {
        id: 'act-categories-mgr',
        group: 'Hệ thống',
        title: 'Quản Lý Danh Mục & Phân Loại AI',
        subtitle: 'Quản Trị & Học Liệu · 67 danh mục chuẩn BTI 2026',
        shortcut: 'Ctrl+Shift+M',
        icon: <FolderPlus className="w-4 h-4 text-sky-300" />,
        execute: () => onDispatchDashboardAction('CATEGORIES_MANAGER')
      },
      {
        id: 'act-tags-mgr',
        group: 'Hệ thống',
        title: 'Quản Lý Thẻ Tri Thức & Nhãn',
        subtitle: 'Quản Trị & Học Liệu · Tạo và phối màu nhãn lọc',
        shortcut: 'Ctrl+Shift+T',
        icon: <Tag className="w-4 h-4 text-purple-300" />,
        execute: () => onDispatchDashboardAction('TAGS_MANAGER')
      },
      {
        id: 'act-rbac-mgr',
        group: 'Hệ thống',
        title: 'Quản Lý Thành Viên & Phân Quyền (RBAC)',
        subtitle: 'Quản Trị & Học Liệu · Duyệt tài khoản & phân quyền 6 miền',
        icon: <Users className="w-4 h-4 text-emerald-300" />,
        execute: () => onDispatchDashboardAction('USER_ROLES_MANAGER')
      },
      {
        id: 'act-import',
        group: 'Thao tác nhanh',
        title: 'Nhập Hàng Loạt (Text / Excel / OCR / Drive)',
        shortcut: 'Ctrl+I',
        icon: <FileSpreadsheet className="w-4 h-4 text-emerald-300" />,
        execute: () => onDispatchDashboardAction('BULK_IMPORT')
      },
      {
        id: 'act-print',
        group: 'Thao tác nhanh',
        title: 'Xem Trước & In Đề A4',
        shortcut: 'Ctrl+P',
        icon: <Printer className="w-4 h-4 text-emerald-300" />,
        execute: () => onDispatchDashboardAction('PRINT_A4')
      },
      {
        id: 'act-export',
        group: 'Thao tác nhanh',
        title: 'Xuất Ngân Hàng Đề (PDF / JSON)',
        shortcut: 'Ctrl+E',
        icon: <Download className="w-4 h-4 text-sky-300" />,
        execute: () => onDispatchDashboardAction('EXPORT_QUESTIONS')
      },
      {
        id: 'sys-focus',
        group: 'Hệ thống',
        title: 'Bật / Tắt Chế Độ Tập Trung (Focus Mode)',
        shortcut: 'Alt+F',
        icon: <Target className="w-4 h-4 text-amber-300" />,
        execute: onToggleFocusMode
      },
      {
        id: 'sys-sidebar',
        group: 'Hệ thống',
        title: 'Thu gọn / Mở rộng Thanh Điều Hướng Trái',
        shortcut: 'Ctrl+B',
        icon: <PanelLeft className="w-4 h-4" />,
        execute: onToggleSidebar
      },
      {
        id: 'sys-shortcuts',
        group: 'Hệ thống',
        title: 'Xem Bảng Phím Tắt Toàn Hệ Thống',
        shortcut: '?',
        icon: <Keyboard className="w-4 h-4" />,
        execute: () => onDispatchDashboardAction('SHORTCUTS_MODAL')
      },
      {
        id: 'sys-settings',
        group: 'Hệ thống',
        title: 'Cài Đặt Hệ Thống, Kết Nối & Giao Diện',
        icon: <Settings className="w-4 h-4" />,
        execute: onOpenSettings
      },
      {
        id: 'sys-font',
        group: 'Hệ thống',
        title: 'Cài Đặt Phông Chữ Hệ Thống',
        icon: <Type className="w-4 h-4" />,
        execute: onOpenFontModal || onOpenSettings
      }
    ],
    [
      onDispatchDashboardAction,
      onOpenGeminiStudio,
      onSelectTab,
      onSelectOverviewSubTab,
      onSelectAnalyticsTab,
      onSelectQuestionsQuality,
      onSelectAiStudioTab,
      onSelectPackagingTab,
      onSelectGovernanceTab,
      onToggleFocusMode,
      onToggleSidebar,
      onOpenSettings,
      onOpenFontModal
    ]
  );

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return baseCommands;

    const matchedCommands = baseCommands.filter(
      (cmd) =>
        cmd.title.toLowerCase().includes(q) ||
        (cmd.subtitle && cmd.subtitle.toLowerCase().includes(q)) ||
        cmd.group.toLowerCase().includes(q)
    );

    if (q.length >= 2) {
      const matchedQuestions: CommandItem[] = questions
        .filter(
          (item) =>
            item.question_text?.toLowerCase().includes(q) ||
            item.id?.toLowerCase().includes(q) ||
            item.category?.toLowerCase().includes(q) ||
            item.round_name?.toLowerCase().includes(q)
        )
        .slice(0, 5)
        .map((item) => ({
          id: `q-jump-${item.id}`,
          group: 'Câu hỏi khớp từ khóa',
          title: item.question_text || item.id,
          subtitle: `${item.id || 'BTI'} · ${item.category || item.round_name || 'Ngân hàng câu hỏi'}`,
          icon: <Search className="w-4 h-4 text-[#F7CAC9]" />,
          execute: () => {
            onSelectTab('QUESTIONS');
            onDispatchDashboardAction('FOCUS_SEARCH', item.id || query.trim());
          }
        }));

      return [...matchedCommands, ...matchedQuestions];
    }

    return matchedCommands;
  }, [query, baseCommands, questions, onSelectTab, onDispatchDashboardAction]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filteredCommands.length > 0 ? (prev + 1) % filteredCommands.length : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filteredCommands.length > 0
            ? (prev - 1 + filteredCommands.length) % filteredCommands.length
            : 0
        );
      } else if (e.key === 'Enter' && filteredCommands[selectedIndex]) {
        e.preventDefault();
        vibrateTap();
        soundFx.playClick();
        const target = filteredCommands[selectedIndex];
        onClose();
        target.execute();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [isOpen, filteredCommands, selectedIndex, onClose]);

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      zIndexClass="z-[9999999]"
      headerClassName="py-3 px-4"
      bodyClassName="!p-2 max-h-[60vh] font-sans"
      icon={<Search className="w-4 h-4 text-[#F7CAC9] shrink-0" />}
      title={
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Gõ tên mục, lệnh AI, hoặc mã/nội dung câu hỏi..."
          aria-label="Tìm lệnh hoặc câu hỏi"
          className="fluent-dialog-no-drag w-full bg-transparent text-sm font-normal text-white placeholder:text-white/45 outline-none font-sans"
        />
      }
      footer={
        <div className="flex items-center justify-between text-[11px] text-[#B6A6D8]/70 font-sans">
          <div className="flex items-center gap-3">
            <span>↑↓ Chọn</span>
            <span>Enter Mở</span>
            <span>Esc Đóng</span>
          </div>
          <span className="font-mono tabular-nums">{activeTab}</span>
        </div>
      }
    >
      {filteredCommands.length === 0 ? (
        <div className="py-10 text-center text-xs text-[#B6A6D8]/75 font-sans">
          Không tìm thấy lệnh hoặc câu hỏi phù hợp với &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="space-y-1">
          {filteredCommands.map((cmd, index) => {
            const isSelected = index === selectedIndex;
            return (
              <button
                key={cmd.id}
                type="button"
                onMouseEnter={() => setSelectedIndex(index)}
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  onClose();
                  cmd.execute();
                }}
                className={`w-full min-h-[44px] px-3 py-2 rounded-[4px] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#F7CAC9]/15 border border-[#F7CAC9]/35 text-white'
                    : 'border border-transparent text-[#F5EFF9]/85 hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-7 h-7 rounded-[4px] bg-[#0D0420]/70 border border-white/10 flex items-center justify-center shrink-0">
                    {cmd.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold font-sans truncate">{cmd.title}</div>
                    {cmd.subtitle && (
                      <div className="text-[11px] text-[#B6A6D8]/75 font-sans truncate">
                        {cmd.subtitle}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden sm:inline text-[11px] font-sans text-[#B6A6D8]/60">
                    {cmd.group}
                  </span>
                  {cmd.shortcut ? (
                    <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-[4px] bg-[#0D0420] border border-white/15 text-[#F7CAC9]">
                      {cmd.shortcut}
                    </kbd>
                  ) : (
                    isSelected && <ArrowRight className="w-3.5 h-3.5 text-[#F7CAC9]" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </ResponsiveModal>
  );
};
