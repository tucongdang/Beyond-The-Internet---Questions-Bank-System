/**
 * Fluent UI v2 Acrylic Cookie & LocalStorage Consent Banner
 * 
 * Features:
 * - Strict adherence to EU Regulation 2016/679 (GDPR Art. 4(11), 7) & Directive 2002/58/EC (ePrivacy).
 * - Equal visual prominence for "Accept All" and "Reject Non-Essential" (EDPB anti-dark-pattern standard).
 * - Fluent UI v2 Acrylic styling (backdrop-filter: blur(24px), 2-4px border radius, high-contrast icons).
 * - Direct consolidation with the Policy & Cookies Trust Center (LegalTrustModal / PolicyPage tab='COOKIES').
 * - Zero component duplication: eliminated redundant 400-line inline customization dialog.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Cookie, 
  Sliders, 
  Check, 
  X, 
  ExternalLink, 
  Lock, 
  SlidersHorizontal,
  ShieldCheck
} from 'lucide-react';
import { soundFx } from '../services/audioEffects';
import { vibrateTap, vibrateSelection } from '../utils/hapticUtils';
import { useLanguage } from '../hooks/useLanguage';
import { 
  CookieConsentState, 
  getCookieConsent, 
  setCookieConsent, 
  createAcceptAllConsent, 
  createRejectNonEssentialConsent, 
  GDPR_COOKIE_VERSION 
} from '../utils/cookieConsentUtils';
import { LegalTrustModal } from './LegalTrustModal';
import { PolicyTab } from './PolicyPage';

interface CookieConsentBannerProps {
  onOpenPolicy?: (targetTab?: PolicyTab) => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({ onOpenPolicy }) => {
  const { localLanguage } = useLanguage();
  const isEn = localLanguage === 'en';

  // Has the user configured cookie consent previously?
  const [hasConsent, setHasConsent] = useState<boolean>(() => {
    return getCookieConsent() !== null;
  });

  // Consolidated Legal Trust Modal state for in-place configuration
  const [isTrustModalOpen, setIsTrustModalOpen] = useState(false);
  const [modalInitialTab, setModalInitialTab] = useState<PolicyTab>('COOKIES');

  // Toast confirmation when user saves preferences
  const [saveToast, setSaveToast] = useState<{ message: string; show: boolean }>({ message: '', show: false });

  // Synchronize state with LocalStorage on mount
  useEffect(() => {
    setHasConsent(getCookieConsent() !== null);
  }, []);

  // Listen for custom global events to reopen cookie settings (from PolicyPage, Navbar, or Profile)
  useEffect(() => {
    const handleOpenSettings = () => {
      soundFx.playClick();
      vibrateTap();
      if (onOpenPolicy) {
        onOpenPolicy('COOKIES');
      } else {
        setModalInitialTab('COOKIES');
        setIsTrustModalOpen(true);
      }
    };

    const handleConsentChanged = (e: Event) => {
      const customEvent = e as CustomEvent<CookieConsentState | null>;
      setHasConsent(customEvent.detail !== null);
    };

    window.addEventListener('bti-open-cookie-settings', handleOpenSettings);
    window.addEventListener('bti-cookie-consent-changed', handleConsentChanged);

    return () => {
      window.removeEventListener('bti-open-cookie-settings', handleOpenSettings);
      window.removeEventListener('bti-cookie-consent-changed', handleConsentChanged);
    };
  }, [onOpenPolicy]);

  const triggerToast = useCallback((msg: string) => {
    setSaveToast({ message: msg, show: true });
    setTimeout(() => {
      setSaveToast({ message: '', show: false });
    }, 3500);
  }, []);

  // Handler: Accept All Cookies
  const handleAcceptAll = useCallback(() => {
    soundFx.playSuccess();
    vibrateSelection();
    const consent = createAcceptAllConsent();
    setCookieConsent(consent);
    setHasConsent(true);
    triggerToast(isEn ? 'All cookies and local storage accepted (GDPR compliant).' : 'Đã chấp nhận toàn bộ cookie & lưu trữ cục bộ theo chuẩn GDPR.');
  }, [isEn, triggerToast]);

  // Handler: Reject All Non-Essential Cookies (Only Necessary)
  const handleRejectNonEssential = useCallback(() => {
    soundFx.playClick();
    vibrateTap();
    const consent = createRejectNonEssentialConsent();
    setCookieConsent(consent);
    setHasConsent(true);
    triggerToast(isEn ? 'Only strictly necessary cookies will be used.' : 'Chỉ kích hoạt cookie & lưu trữ thiết yếu bắt buộc.');
  }, [isEn, triggerToast]);

  // Handler: Open Cookies tab in Legal Trust Center
  const handleOpenCookiesCenter = useCallback(() => {
    soundFx.playClick();
    vibrateTap();
    if (onOpenPolicy) {
      onOpenPolicy('COOKIES');
    } else {
      setModalInitialTab('COOKIES');
      setIsTrustModalOpen(true);
    }
  }, [onOpenPolicy]);

  return (
    <>
      {/* Toast Notification for Consent Updates */}
      {saveToast.show && (
        <div 
          role="status"
          aria-live="polite"
          className="fixed top-20 right-4 z-[9999] bg-[#160832]/95 backdrop-blur-[24px] text-[#F5EFF9] border border-[#F7CAC9]/40 px-4 py-3 rounded-[4px] shadow-2xl flex items-center gap-3 animate-fadeIn text-xs font-sans"
        >
          <div className="w-5 h-5 rounded-[4px] bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0 border border-emerald-500/40">
            <Check className="w-3.5 h-3.5 stroke-[2.25]" />
          </div>
          <div>
            <div className="font-bold text-white text-xs">
              {isEn ? 'EU GDPR Cookie Settings' : 'Cài đặt Cookie theo chuẩn Châu Âu'}
            </div>
            <div className="text-[#E5DBF7]/85">{saveToast.message}</div>
          </div>
        </div>
      )}

      {/* European Cookie Notice Banner (Appears if user hasn't configured consent yet) */}
      {!hasConsent && (
        <aside 
          role="region" 
          aria-label={isEn ? 'European Union GDPR Cookie Notice' : 'Thông báo Cookie theo chuẩn Châu Âu (GDPR)'}
          className="fixed bottom-3 inset-x-3 sm:bottom-4 sm:inset-x-6 z-[80] p-4 sm:p-5 bg-[#120726]/94 backdrop-blur-[24px] border border-white/15 rounded-[6px] shadow-[0_12px_40px_rgba(0,0,0,0.75)] text-[#F5EFF9] animate-slideUp font-sans"
        >
          <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            
            {/* Header, EU Compliance Shield & Summary */}
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-sans">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-sky-500/15 text-sky-300 border border-sky-400/35 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-300 stroke-[2.25]" />
                  <span>GDPR &amp; ePrivacy Compliant</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#F7CAC9]/12 text-[#F7CAC9] border border-[#F7CAC9]/30 font-medium">
                  <Cookie className="w-3 h-3 text-[#F7CAC9] stroke-[2.25]" />
                  <span>Chỉ thị 2002/58/EC &amp; Luật 91/2025/QH15</span>
                </span>
                <span className="text-[11px] font-mono text-[#B6A6D8]/70 tabular-nums">
                  v{GDPR_COOKIE_VERSION}
                </span>
              </div>

              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2 font-sans tracking-tight">
                <span>{isEn ? 'Cookie & Local Storage Preferences (EU Standards)' : 'Thông Báo Cookie & Quyền Riêng Tư Theo Chuẩn Châu Âu'}</span>
              </h2>

              <p className="text-xs text-[#E5DBF7]/85 leading-relaxed max-w-4xl font-sans">
                {isEn ? (
                  <>
                    We comply with EU GDPR Art. 7 and the ePrivacy Directive. BTI 2026 Question Bank uses 
                    <strong className="text-white font-semibold"> strictly necessary</strong> cookies and local storage to preserve authoring session integrity, encrypted drafts, and exam security. 
                    Non-essential preference and telemetry cookies are 
                    <strong className="text-rose-300 font-semibold"> disabled by default</strong> and only activated with your affirmative consent.
                  </>
                ) : (
                  <>
                    Hệ thống Ngân hàng Câu hỏi BTI 2026 tuân thủ GDPR Điều 7, Chỉ thị ePrivacy 2002/58/EC và Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15. Chúng tôi sử dụng các khóa lưu trữ 
                    <strong className="text-white font-semibold"> bắt buộc thiết yếu</strong> để duy trì phiên soạn thảo, bản nháp mã hóa và bảo mật đề thi. 
                    Tùy chọn giao diện, cache dịch AI và thống kê đồng bộ được 
                    <strong className="text-[#F7CAC9] font-semibold"> tắt mặc định</strong> cho đến khi bạn chủ động kích hoạt.
                  </>
                )}
              </p>

              {/* Status Indicator Tags */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-sans">
                <span className="px-2 py-0.5 rounded-[4px] bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 flex items-center gap-1 font-medium">
                  <Lock className="w-3 h-3 stroke-[2.25]" />
                  <span>{isEn ? 'Necessary: Active' : 'Thiết yếu: Luôn bật (Bắt buộc)'}</span>
                </span>
                <span className="px-2 py-0.5 rounded-[4px] bg-white/[0.04] border border-white/10 text-[#B6A6D8]">
                  {isEn ? 'Preferences: Off' : 'Tùy chọn: Tắt'}
                </span>
                <span className="px-2 py-0.5 rounded-[4px] bg-white/[0.04] border border-white/10 text-[#B6A6D8]">
                  {isEn ? 'Analytics: Off' : 'Thống kê: Tắt'}
                </span>
                <span className="px-2 py-0.5 rounded-[4px] bg-white/[0.04] border border-white/10 text-[#B6A6D8]">
                  {isEn ? 'Marketing: Off' : 'Tiếp thị: Tắt'}
                </span>

                <button
                  type="button"
                  onClick={handleOpenCookiesCenter}
                  className="ml-auto text-[#F7CAC9] hover:text-white underline inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                >
                  <span>{isEn ? 'View Technical Inventory & Category Details' : 'Xem Bảng Kỹ Thuật Khóa & Danh Mục Chi Tiết'}</span>
                  <ExternalLink className="w-3 h-3 stroke-[2.25]" />
                </button>
              </div>
            </div>

            {/* EDPB Equal Prominence Action Buttons */}
            <div className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch lg:items-center gap-2 shrink-0 pt-2 lg:pt-0">
              
              {/* Reject Non-Essential (Only Necessary) */}
              <button
                type="button"
                onClick={handleRejectNonEssential}
                aria-label={isEn ? 'Reject all non-essential cookies and keep only necessary' : 'Từ chối các cookie không thiết yếu, chỉ bật bắt buộc'}
                className="fluent-btn-secondary min-h-[40px] px-4 py-2 rounded-[4px] text-xs font-sans font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <X className="w-4 h-4 text-rose-400 stroke-[2.25]" />
                <span>{isEn ? 'Only Necessary' : 'Chỉ Thiết Yếu'}</span>
              </button>

              {/* Customize / Cookie Settings */}
              <button
                type="button"
                onClick={handleOpenCookiesCenter}
                aria-label={isEn ? 'Customize granular cookie categories' : 'Tùy chỉnh chi tiết từng danh mục cookie'}
                className="fluent-btn-secondary min-h-[40px] px-4 py-2 rounded-[4px] text-xs font-sans font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4 text-[#F7CAC9] stroke-[2.25]" />
                <span>{isEn ? 'Customize' : 'Tùy Chỉnh'}</span>
              </button>

              {/* Accept All Cookies */}
              <button
                type="button"
                onClick={handleAcceptAll}
                aria-label={isEn ? 'Accept all cookies and local storage' : 'Chấp nhận tất cả cookie và lưu trữ'}
                className="fluent-btn-primary min-h-[40px] px-5 py-2 rounded-[4px] font-sans font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4 text-[#190839] stroke-[2.25]" />
                <span>{isEn ? 'Accept All' : 'Chấp Nhận Tất Cả'}</span>
              </button>

            </div>
          </div>
        </aside>
      )}

      {/* Integrated Legal Trust Modal when opened via Customize without leaving view */}
      {isTrustModalOpen && (
        <LegalTrustModal
          isOpen={isTrustModalOpen}
          onClose={() => setIsTrustModalOpen(false)}
          initialTab={modalInitialTab}
        />
      )}
    </>
  );
};
