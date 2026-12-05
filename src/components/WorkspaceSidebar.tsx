import React, { useEffect, useState } from 'react';
import {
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
  PanelLeftClose,
  PanelLeftOpen,
  Keyboard,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { DashboardActionType, MainTab } from '../types';
import { questionBankManager } from '../services/questionBankManager';
import { questionReviewService } from '../services/questionReviewService';
import { soundFx } from '../services/audioEffects';
import { vibrateTap } from '../utils/hapticUtils';

interface WorkspaceSidebarProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onDispatchDashboardAction: (action: DashboardActionType) => void;
}

export const MAIN_TAB_LABELS: Record<MainTab, string> = {
  OVERVIEW: 'Tổng Quan',
  QUESTIONS: 'Kho Câu Hỏi',
  MODERATION: 'Kiểm Duyệt',
  MATRIX: 'Ma Trận & Độ Phủ',
  STATS: 'Thống Kê',
  AI_STUDIO: 'AI Studio',
  AUTOPILOT: 'AutoPilot Soạn Đề',
  OPERATIONS: 'Nghiệp Vụ Khảo Thí',
  MANAGEMENT: 'Quản Lý Nghiệp Vụ',
  SCENARIOS: 'Kịch Bản Tương Tác',
  LEGAL_DOCS: 'Thư Viện Pháp Lý',
  EXCEL_HUB: 'Mẫu Excel Thi',
  PRACTICE: 'Thi Thử BTI 2026'
};

export const WorkspaceSidebar: React.FC<WorkspaceSidebarProps> = ({
  activeTab,
  onSelectTab,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  onDispatchDashboardAction
}) => {
  const [counts, setCounts] = useState(() => {
    const questions = questionBankManager.getQuestions();
    const pending = questions.filter(
      (q: any) =>
        q.approval_status === 'PENDING_REVIEW' ||
        q.approvalStatus === 'PENDING_REVIEW' ||
        q.status === 'PENDING_REVIEW'
    ).length;
    return {
      total: questions.length,
      pending
    };
  });

  useEffect(() => {
    const syncCounts = () => {
      const questions = questionBankManager.getQuestions();
      const pending = questions.filter(
        (q: any) =>
          q.approval_status === 'PENDING_REVIEW' ||
          q.approvalStatus === 'PENDING_REVIEW' ||
          q.status === 'PENDING_REVIEW'
      ).length;
      setCounts({ total: questions.length, pending });
    };

    const unsubBank = questionBankManager.subscribe(syncCounts);
    const unsubReview = questionReviewService.subscribe(syncCounts);
    return () => {
      unsubBank();
      unsubReview();
    };
  }, []);

  const handleNavClick = (tab: MainTab) => {
    vibrateTap();
    soundFx.playClick();
    onSelectTab(tab);
    onCloseMobile();
  };

  const handleActionClick = (fn: () => void) => {
    vibrateTap();
    soundFx.playClick();
    fn();
    onCloseMobile();
  };

  const renderSidebarBody = (collapsed: boolean) => (
    <div className="flex flex-col h-full justify-between py-3 px-2.5 select-none">
      <div className="space-y-4 overflow-y-auto custom-scrollbar pr-0.5">
        {/* Group 1: Ngân Hàng & Điều Hành */}
        <div>
          {!collapsed && (
            <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[#B6A6D8]/65">
              Ngân Hàng &amp; Điều Hành
            </div>
          )}
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => handleNavClick('OVERVIEW')}
              className={`fluent-rail-item ${activeTab === 'OVERVIEW' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Tổng Quan (Alt+1)"
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate flex-1 text-left">Tổng Quan</span>}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('QUESTIONS')}
              className={`fluent-rail-item ${activeTab === 'QUESTIONS' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Kho Câu Hỏi (Alt+2)"
            >
              <Layers className="w-4 h-4 shrink-0" />
              {!collapsed && (
                <>
                  <span className="truncate flex-1 text-left">Kho Câu Hỏi</span>
                  <span className="font-mono tabular-nums text-[11px] opacity-75">
                    {counts.total}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('MODERATION')}
              className={`fluent-rail-item ${activeTab === 'MODERATION' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Kiểm Duyệt (Alt+3)"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              {!collapsed && (
                <>
                  <span className="truncate flex-1 text-left">Kiểm Duyệt</span>
                  {counts.pending > 0 && (
                    <span className="font-mono tabular-nums text-[11px] font-bold text-amber-300">
                      {counts.pending}
                    </span>
                  )}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('MATRIX')}
              className={`fluent-rail-item ${activeTab === 'MATRIX' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Ma Trận & Độ Phủ (Alt+4)"
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate flex-1 text-left">Ma Trận &amp; Độ Phủ</span>}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('STATS')}
              className={`fluent-rail-item ${activeTab === 'STATS' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Thống Kê Ngân Hàng"
            >
              <TrendingUp className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate flex-1 text-left">Thống Kê</span>}
            </button>
          </div>
        </div>

        {/* Group 2: Soạn Thảo & AI */}
        <div className="pt-2.5 border-t border-white/10">
          {!collapsed && (
            <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[#B6A6D8]/65">
              Soạn Thảo &amp; AI
            </div>
          )}
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => handleNavClick('AI_STUDIO')}
              className={`fluent-rail-item ${activeTab === 'AI_STUDIO' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="AI Studio & AutoPilot Soạn Đề (Alt+7)"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate flex-1 text-left">AI Studio</span>}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('AUTOPILOT')}
              className={`fluent-rail-item ${activeTab === 'AUTOPILOT' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="AutoPilot 1-Click Soạn Đề Toàn Diện (Alt+9)"
            >
              <Zap className="w-4 h-4 shrink-0 text-amber-300/90" />
              {!collapsed && <span className="truncate flex-1 text-left">AutoPilot Soạn Đề</span>}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('OPERATIONS')}
              className={`fluent-rail-item ${activeTab === 'OPERATIONS' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Trung Tâm 7 Nghiệp Vụ Khảo Thí NHCH (Alt+0)"
            >
              <ClipboardCheck className="w-4 h-4 shrink-0 text-cyan-300/90" />
              {!collapsed && (
                <>
                  <span className="truncate flex-1 text-left">Nghiệp Vụ Khảo Thí</span>
                  <span className="font-mono tabular-nums text-[11px] text-cyan-300/80">7</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('MANAGEMENT')}
              className={`fluent-rail-item ${activeTab === 'MANAGEMENT' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Trung Tâm Quản Lý Nghiệp Vụ NHCH (Danh mục, Thẻ, Trùng lặp, Độ khó, Tạo đề, Phân quyền)"
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0 text-[#F7CAC9]" />
              {!collapsed && (
                <>
                  <span className="truncate flex-1 text-left">Quản Lý Nghiệp Vụ</span>
                  <span className="font-mono tabular-nums text-[11px] text-[#F7CAC9]/80">7</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Group 3: Học Liệu & Công Cụ */}
        <div className="pt-2.5 border-t border-white/10">
          {!collapsed && (
            <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[#B6A6D8]/65">
              Học Liệu &amp; Công Cụ
            </div>
          )}
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => handleNavClick('SCENARIOS')}
              className={`fluent-rail-item ${activeTab === 'SCENARIOS' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Kịch Bản Tương Tác (Alt+5)"
            >
              <Theater className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate flex-1 text-left">Kịch Bản Tương Tác</span>}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('LEGAL_DOCS')}
              className={`fluent-rail-item ${activeTab === 'LEGAL_DOCS' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Thư Viện Pháp Lý (Alt+6)"
            >
              <Scale className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate flex-1 text-left">Thư Viện Pháp Lý</span>}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('EXCEL_HUB')}
              className={`fluent-rail-item ${activeTab === 'EXCEL_HUB' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Mẫu Excel Phần Mềm Thi (Alt+8)"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate flex-1 text-left">Mẫu Excel Thi</span>}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('PRACTICE')}
              className={`fluent-rail-item ${activeTab === 'PRACTICE' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Thi Thử BTI 2026"
            >
              <PlayCircle className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate flex-1 text-left">Thi Thử BTI 2026</span>}
            </button>
          </div>
        </div>
      </div>

      {/* Sidebar Bottom Utilities */}
      <div className="pt-2.5 mt-2 border-t border-white/10 space-y-1">
        <button
          type="button"
          onClick={() => handleActionClick(() => onDispatchDashboardAction('SHORTCUTS_MODAL'))}
          className={`fluent-rail-item ${collapsed ? 'justify-center px-2' : ''}`}
          title="Bảng Phím Tắt (?)"
        >
          <Keyboard className="w-4 h-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="truncate flex-1 text-left">Phím Tắt</span>
              <kbd className="font-mono text-[10px] text-white/45">?</kbd>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            vibrateTap();
            soundFx.playClick();
            onToggleCollapse();
          }}
          className={`hidden lg:flex fluent-rail-item ${collapsed ? 'justify-center px-2' : ''}`}
          title={collapsed ? 'Mở rộng thanh bên (Ctrl+B)' : 'Thu gọn thanh bên (Ctrl+B)'}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-4 h-4 shrink-0 text-[#F7CAC9]" />
          ) : (
            <>
              <PanelLeftClose className="w-4 h-4 shrink-0" />
              <span className="truncate flex-1 text-left">Thu gọn</span>
              <kbd className="font-mono text-[10px] text-white/45">Ctrl+B</kbd>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Rail / Sidebar */}
      <aside
        aria-label="Điều hướng không gian làm việc"
        className={`hidden lg:flex flex-col shrink-0 fluent-sidebar transition-[width] duration-200 ease-out overflow-hidden ${
          isCollapsed ? 'w-[64px]' : 'w-[244px]'
        }`}
      >
        {renderSidebarBody(isCollapsed)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[140] flex">
          <div
            className="fixed inset-0 bg-[#080214]/75 backdrop-blur-sm animate-fadeIn"
            onClick={onCloseMobile}
          />
          <aside
            aria-label="Menu điều hướng di động"
            className="relative w-[272px] max-w-[85vw] h-full fluent-sidebar flex flex-col shadow-2xl animate-fadeIn z-10"
          >
            <div className="h-14 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-[4px] bg-[#F7CAC9] text-[#190839] font-black text-xs flex items-center justify-center">
                  BTI
                </div>
                <span className="font-bold text-white text-sm tracking-tight">Điều Hướng Hệ Thống</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-[4px] text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
                aria-label="Đóng menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              {renderSidebarBody(false)}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
