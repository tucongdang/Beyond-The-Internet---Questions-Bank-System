import React from 'react';
import { Scale, ShieldCheck } from 'lucide-react';
import { vibrateTap } from '../utils/hapticUtils';

interface AppFooterProps {
  onOpenLegalDocs?: () => void;
  onOpenFirebaseConfig?: () => void;
}

export const AppFooter: React.FC<AppFooterProps> = ({
  onOpenLegalDocs
}) => {
  return (
    <footer className="w-full select-none border-t border-white/8 bg-[#0D0420]/80 backdrop-blur-xl text-[#B6A6D8]/80 py-3.5 px-4 sm:px-6 text-xs">
      <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row items-center justify-between gap-2.5">
        {/* Left: Quiet Wordmark */}
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2 gap-y-1 text-center md:text-left">
          <span className="font-bold text-white tracking-tight">
            BEYOND THE INTERNET 2026
          </span>
          <span className="text-white/25" aria-hidden="true">·</span>
          <span className="text-[#B6A6D8]/75">
            Ngân hàng Câu hỏi &amp; Khảo thí Năng lực số
          </span>
        </div>

        {/* Center: Legal References (Interactive Links, Zero Pill Clutter) */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px]">
          <button
            type="button"
            onClick={() => {
              vibrateTap();
              if (onOpenLegalDocs) onOpenLegalDocs();
            }}
            className="inline-flex items-center gap-1.5 text-theme-accent/90 hover:text-theme-accent transition-colors cursor-pointer"
            title="Thông tư 02/2025/TT-BGDĐT: Quy định Khung năng lực số cho người học trong hệ thống giáo dục quốc dân"
          >
            <Scale className="w-3.5 h-3.5 text-amber-400/90 shrink-0" />
            <span>TT 02/2025/TT-BGDĐT</span>
          </button>

          <span className="text-white/20" aria-hidden="true">·</span>

          <button
            type="button"
            onClick={() => {
              vibrateTap();
              if (onOpenLegalDocs) onOpenLegalDocs();
            }}
            className="inline-flex items-center gap-1.5 text-emerald-300/90 hover:text-emerald-200 transition-colors cursor-pointer"
            title="Nghị định 13/2023/NĐ-CP: Bảo vệ dữ liệu cá nhân & An toàn dữ liệu thí sinh"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400/90 shrink-0" />
            <span>NĐ 13/2023/NĐ-CP</span>
          </button>
        </div>

        {/* Right: Architecture Summary */}
        <div className="text-[11px] text-[#B6A6D8]/65 text-center md:text-right">
          Firebase Cloud Sync <span className="text-white/25 mx-1">·</span> IndexedDB Offline First
        </div>
      </div>
    </footer>
  );
};
