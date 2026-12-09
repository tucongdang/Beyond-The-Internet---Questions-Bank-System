import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Layers,
  Sparkles,
  PackageCheck,
  SlidersHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Keyboard,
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
  OVERVIEW: 'Phân Tích & Tổng Quan',
  QUESTIONS: 'Kho Đề & Kiểm Duyệt',
  AI_STUDIO: 'Soạn Đề & Trợ Lý AI',
  PACKAGING: 'Đóng Gói & Thi Thử',
  GOVERNANCE: 'Quản Trị & Học Liệu'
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

  useEffect(() => {
    if (!isMobileOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isMobileOpen, onCloseMobile]);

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
    <div className="flex flex-col h-full justify-between py-3.5 px-2.5 select-none">
      <div className="space-y-5 overflow-y-auto custom-scrollbar pr-0.5">
        {/* Group 1: Nghiệp Vụ Đề Thi */}
        <div>
          {!collapsed && (
            <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[#B6A6D8]/65">
              Nghiệp Vụ Đề Thi
            </div>
          )}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleNavClick('OVERVIEW')}
              className={`fluent-rail-item ${activeTab === 'OVERVIEW' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Phân Tích, Ma Trận 6×4, Thống Kê & Độ Khó (Alt+1 / Alt+4)"
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate flex-1 text-left">Phân Tích &amp; Tổng Quan</span>}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('QUESTIONS')}
              className={`fluent-rail-item ${activeTab === 'QUESTIONS' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Kho Đề, Hàng Chờ Kiểm Duyệt & Soát Chất Lượng (Alt+2 / Alt+3)"
            >
              <Layers className="w-4 h-4 shrink-0" />
              {!collapsed && (
                <>
                  <span className="truncate flex-1 text-left">Kho Đề &amp; Kiểm Duyệt</span>
                  <span className="font-mono tabular-nums text-[11px] opacity-80 shrink-0">
                    {counts.total}
                    {counts.pending > 0 && (
                      <span className="text-amber-300 font-bold"> · {counts.pending}</span>
                    )}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('AI_STUDIO')}
              className={`fluent-rail-item ${activeTab === 'AI_STUDIO' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Soạn Thủ Công, Trợ Lý AI, AutoPilot, Kịch Bản & Nhập Excel (Alt+5)"
            >
              <Sparkles className="w-4 h-4 shrink-0 text-amber-300/90" />
              {!collapsed && <span className="truncate flex-1 text-left">Soạn Đề &amp; Trợ Lý AI</span>}
            </button>
          </div>
        </div>

        {/* Group 2: Tổ Chức Thi & Quản Trị */}
        <div className="pt-3 border-t border-white/10">
          {!collapsed && (
            <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[#B6A6D8]/65">
              Tổ Chức Thi &amp; Quản Trị
            </div>
          )}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleNavClick('PACKAGING')}
              className={`fluent-rail-item ${activeTab === 'PACKAGING' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Sinh Bộ Đề, Xuất Word/PDF/In A4, Niêm Phong SHA-256 & Thi Thử (Alt+6)"
            >
              <PackageCheck className="w-4 h-4 shrink-0 text-sky-300" />
              {!collapsed && <span className="truncate flex-1 text-left">Đóng Gói &amp; Thi Thử</span>}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('GOVERNANCE')}
              className={`fluent-rail-item ${activeTab === 'GOVERNANCE' ? 'is-active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
              title="Danh Mục, Thẻ, Gắn Thẻ AI, Phân Quyền RBAC & Thư Viện Pháp Lý (Alt+7 / Alt+8)"
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0 text-[#F7CAC9]" />
              {!collapsed && <span className="truncate flex-1 text-left">Quản Trị &amp; Học Liệu</span>}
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
