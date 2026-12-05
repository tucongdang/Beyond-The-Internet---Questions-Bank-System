import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  X,
  Pin,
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
  PanelLeft
} from 'lucide-react';
import { DashboardActionType, MainTab, QuestionItem } from '../types';
import { questionBankManager } from '../services/questionBankManager';
import { soundFx } from '../services/audioEffects';
import { vibrateTap } from '../utils/hapticUtils';
import { useFluentDialogDrag } from '../hooks/useFluentDialogDrag';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  onDispatchDashboardAction: (action: DashboardActionType, searchText?: string) => void;
  onOpenGeminiStudio: () => void;
  onOpenAuthoringSuite: () => void;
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
  onDispatchDashboardAction,
  onOpenGeminiStudio,
  onOpenAuthoringSuite,
  onToggleFocusMode,
  onToggleSidebar,
  onOpenSettings,
  onOpenFontModal
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isAlwaysOnTop, setIsAlwaysOnTop] = useState(false);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const { dialogRef, headerRef, isDragging, snappedTo, resetPosition } =
    useFluentDialogDrag({ enabled: isOpen });

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setQuestions(questionBankManager.getQuestions());
      resetPosition();
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen, resetPosition]);

  const baseCommands: CommandItem[] = useMemo(
    () => [
      {
        id: 'act-new-q',
        group: 'Thao tác nhanh',
        title: 'Thêm Câu Hỏi Mới',
        subtitle: 'Mở trình soạn thảo câu hỏi BTI 2026',
        shortcut: 'Ctrl+N',
        icon: <Plus className="w-4 h-4 text-[#F7CAC9]" />,
        execute: () => onDispatchDashboardAction('NEW_QUESTION')
      },
      {
        id: 'act-autopilot',
        group: 'AI & Khảo thí',
        title: 'AutoPilot 1-Click Master Authoring Suite',
        subtitle: 'Soạn đề, nhiễu, đối soát pháp lý TT 02/2025 & NĐ 13/2023',
        icon: <Zap className="w-4 h-4 text-amber-300" />,
        execute: onOpenAuthoringSuite
      },
      {
        id: 'act-ops-suite',
        group: 'AI & Khảo thí',
        title: 'Bộ 7 Nghiệp Vụ Khảo Thí & Kho Đề NHCH',
        subtitle: 'Vòng đời, Khoảng trống ma trận, Lỗi trắc nghiệm, SHA-256, Word Studio',
        icon: <ClipboardCheck className="w-4 h-4 text-cyan-300" />,
        execute: () => onDispatchDashboardAction('OPERATIONS_SUITE')
      },
      {
        id: 'act-gemini',
        group: 'AI & Khảo thí',
        title: 'Mở Gemini AI Studio Pro',
        subtitle: 'Chatbot đa vai trò, Tạo/Sửa ảnh & Video Veo',
        icon: <Wand2 className="w-4 h-4 text-[#F7CAC9]" />,
        execute: onOpenGeminiStudio
      },
      {
        id: 'act-exam-gen',
        group: 'AI & Khảo thí',
        title: 'Sinh Đề Thi Cân Bằng Ma Trận',
        subtitle: 'AI Mock Quiz Generator',
        shortcut: 'Ctrl+G',
        icon: <Sparkles className="w-4 h-4 text-amber-300" />,
        execute: () => onDispatchDashboardAction('EXAM_GENERATOR')
      },
      {
        id: 'act-dup',
        group: 'AI & Khảo thí',
        title: 'Quét Câu Hỏi Trùng Lặp (Detect Duplicates)',
        subtitle: 'Kiểm tra trùng lặp nội dung trong ngân hàng đề',
        icon: <ShieldCheck className="w-4 h-4 text-rose-300" />,
        execute: () => onDispatchDashboardAction('DUPLICATE_CHECKER')
      },
      {
        id: 'act-import',
        group: 'Thao tác nhanh',
        title: 'Nhập Hàng Loạt (Text / Excel)',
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
        id: 'nav-overview',
        group: 'Điều hướng',
        title: 'Chuyển tới: Tổng Quan',
        shortcut: 'Alt+1',
        icon: <LayoutDashboard className="w-4 h-4" />,
        execute: () => onSelectTab('OVERVIEW')
      },
      {
        id: 'nav-questions',
        group: 'Điều hướng',
        title: 'Chuyển tới: Kho Câu Hỏi',
        shortcut: 'Alt+2',
        icon: <Layers className="w-4 h-4" />,
        execute: () => onSelectTab('QUESTIONS')
      },
      {
        id: 'nav-moderation',
        group: 'Điều hướng',
        title: 'Chuyển tới: Kiểm Duyệt',
        shortcut: 'Alt+3',
        icon: <ShieldCheck className="w-4 h-4" />,
        execute: () => onSelectTab('MODERATION')
      },
      {
        id: 'nav-matrix',
        group: 'Điều hướng',
        title: 'Chuyển tới: Ma Trận & Độ Phủ BTI',
        shortcut: 'Alt+4',
        icon: <BarChart3 className="w-4 h-4" />,
        execute: () => onSelectTab('MATRIX')
      },
      {
        id: 'nav-stats',
        group: 'Điều hướng',
        title: 'Chuyển tới: Thống Kê Ngân Hàng',
        icon: <TrendingUp className="w-4 h-4" />,
        execute: () => onSelectTab('STATS')
      },
      {
        id: 'nav-ai-studio',
        group: 'Điều hướng',
        title: 'Chuyển tới: AI Studio Nội Bộ',
        shortcut: 'Alt+7',
        icon: <Sparkles className="w-4 h-4" />,
        execute: () => onSelectTab('AI_STUDIO')
      },
      {
        id: 'nav-scenarios',
        group: 'Điều hướng',
        title: 'Chuyển tới: Kịch Tương Tác',
        shortcut: 'Alt+5',
        icon: <Theater className="w-4 h-4" />,
        execute: () => onSelectTab('SCENARIOS')
      },
      {
        id: 'nav-legal',
        group: 'Điều hướng',
        title: 'Chuyển tới: Thư Viện Pháp Lý',
        shortcut: 'Alt+6',
        icon: <Scale className="w-4 h-4" />,
        execute: () => onSelectTab('LEGAL_DOCS')
      },
      {
        id: 'nav-excel',
        group: 'Điều hướng',
        title: 'Chuyển tới: Mẫu Excel Phần Mềm Thi',
        shortcut: 'Alt+8',
        icon: <FileSpreadsheet className="w-4 h-4" />,
        execute: () => onSelectTab('EXCEL_HUB')
      },
      {
        id: 'nav-practice',
        group: 'Điều hướng',
        title: 'Chuyển tới: Thi Thử BTI 2026',
        icon: <PlayCircle className="w-4 h-4" />,
        execute: () => onSelectTab('PRACTICE')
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
        title: 'Tùy Chỉnh Giao Diện & Chủ Đề',
        icon: <Settings className="w-4 h-4" />,
        execute: onOpenSettings
      },
      {
        id: 'sys-font',
        group: 'Hệ thống',
        title: 'Cài Đặt Phông Chữ Hệ Thống',
        icon: <Type className="w-4 h-4" />,
        execute: onOpenFontModal
      }
    ],
    [
      onDispatchDashboardAction,
      onOpenAuthoringSuite,
      onOpenGeminiStudio,
      onSelectTab,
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
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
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

  if (!isOpen) return null;

  return createPortal(
    <div
      className={`fluent-dialog-overlay ${isAlwaysOnTop ? 'is-pinned' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        data-pinned={isAlwaysOnTop ? 'true' : 'false'}
        className={`fluent-dialog w-full max-w-2xl ${
          isAlwaysOnTop ? 'is-pinned' : ''
        } ${isDragging ? 'fluent-dialog-dragging' : ''} ${
          snappedTo ? 'fluent-dialog-snapped' : ''
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Bảng Lệnh Nhanh Hệ Thống"
      >
        {/* Header */}
        <div
          ref={headerRef}
          className="fluent-dialog-header py-3 px-4"
        >
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#F7CAC9] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Gõ tên mục, lệnh AI, hoặc mã/nội dung câu hỏi..."
              className="fluent-dialog-no-drag w-full bg-transparent text-sm text-white placeholder:text-white/40 outline-none"
            />
          </div>

          <div className="fluent-dialog-header-actions">
            <button
              type="button"
              data-role="always-on-top"
              aria-label="Always on Top"
              aria-pressed={isAlwaysOnTop}
              onClick={() => {
                vibrateTap();
                setIsAlwaysOnTop((prev) => !prev);
              }}
              className={`fluent-dialog-pin-btn ${isAlwaysOnTop ? 'active' : ''}`}
              title="Ghim trên cùng (Always on Top)"
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              data-role="close"
              aria-label="Đóng"
              onClick={onClose}
              className="fluent-dialog-close-btn"
              title="Đóng (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="fluent-dialog-body p-2 max-h-[60vh]">
          {filteredCommands.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#B6A6D8]/70">
              Không tìm thấy lệnh hoặc câu hỏi phù hợp với "{query}".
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
                    className={`w-full px-3 py-2.5 rounded-[4px] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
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
                        <div className="text-xs font-semibold truncate">{cmd.title}</div>
                        {cmd.subtitle && (
                          <div className="text-[11px] text-[#B6A6D8]/75 truncate">
                            {cmd.subtitle}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:inline text-[10px] text-[#B6A6D8]/55">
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
        </div>

        {/* Footer */}
        <div className="fluent-dialog-footer py-2 px-4 justify-between text-[11px] text-[#B6A6D8]/65">
          <div className="flex items-center gap-3">
            <span>↑↓ Chọn</span>
            <span>Enter Mở</span>
            <span>Esc Đóng</span>
          </div>
          <span className="font-mono tabular-nums">{activeTab}</span>
        </div>
      </div>
    </div>,
    document.body
  );
};
