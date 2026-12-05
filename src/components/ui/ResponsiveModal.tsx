import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pin, X } from 'lucide-react';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap } from '../../utils/hapticUtils';

export type ResponsiveModalMaxWidth =
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | '3xl'
  | '4xl'
  | '5xl'
  | '6xl'
  | '7xl';

const MAX_WIDTH_CLASS_MAP: Record<ResponsiveModalMaxWidth, string> = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-xl',
  '2xl': 'sm:max-w-2xl',
  '3xl': 'sm:max-w-3xl',
  '4xl': 'sm:max-w-4xl',
  '5xl': 'sm:max-w-5xl',
  '6xl': 'sm:max-w-6xl',
  '7xl': 'sm:max-w-7xl',
};

export interface ResponsiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: ResponsiveModalMaxWidth;
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  lockBodyScroll?: boolean;
  showMobileHandle?: boolean;
  hideCloseButton?: boolean;
  enableFluentDrag?: boolean;
  enablePin?: boolean;
  closeButtonTitle?: string;
  language?: 'vi' | 'en';
  zIndexClass?: string;
  panelClassName?: string;
  bodyClassName?: string;
  headerClassName?: string;
  footerClassName?: string;
  ariaLabelledBy?: string;
  onMouseMove?: React.MouseEventHandler<HTMLDivElement>;
  onTouchStart?: React.TouchEventHandler<HTMLDivElement>;
  onPanelClick?: React.MouseEventHandler<HTMLDivElement>;
  children?: React.ReactNode;
}

export const ResponsiveModal: React.FC<ResponsiveModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  headerRight,
  footer,
  maxWidth = '2xl',
  closeOnEscape = true,
  closeOnBackdrop = true,
  lockBodyScroll = true,
  showMobileHandle = true,
  hideCloseButton = false,
  enableFluentDrag = true,
  enablePin = true,
  closeButtonTitle,
  language = 'vi',
  zIndexClass = 'z-[9999]',
  panelClassName = '',
  bodyClassName = '',
  headerClassName = '',
  footerClassName = '',
  ariaLabelledBy,
  onMouseMove,
  onTouchStart,
  onPanelClick,
  children,
}) => {
  const [isPinned, setIsPinned] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setIsPinned(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeOnEscape, onClose]);

  useEffect(() => {
    if (!isOpen || !lockBodyScroll || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, lockBodyScroll]);

  if (!isOpen) return null;

  const resolvedCloseButtonTitle =
    closeButtonTitle ?? (language === 'en' ? 'Close dialog (ESC)' : 'Đóng cửa sổ (ESC)');

  const resolvedPinTitle = isPinned
    ? language === 'en'
      ? 'Unpin window'
      : 'Bỏ ghim luôn trên cùng'
    : language === 'en'
      ? 'Always on Top'
      : 'Ghim luôn trên cùng (Always on Top)';

  const modalMarkup = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={ariaLabelledBy}
      className={`fixed inset-0 ${isPinned ? 'z-[2147483646] is-pinned' : zIndexClass} fluent-dialog-overlay !p-0 sm:!p-4 md:!p-6 flex items-end sm:items-center justify-center bg-[#080314]/82 backdrop-blur-[20px] animate-fadeIn`}
      onMouseMove={onMouseMove}
      onTouchStart={onTouchStart}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        data-pinned={isPinned ? 'true' : undefined}
        className={`${enableFluentDrag ? 'fluent-dialog' : ''} ${isPinned ? 'is-pinned' : ''} w-full ${MAX_WIDTH_CLASS_MAP[maxWidth]} border border-white/15 bg-[#14072B]/96 backdrop-blur-[24px] saturate-150 text-[#F5EFF9] rounded-t-[6px] sm:rounded-[6px] shadow-2xl shadow-black/80 flex flex-col max-h-[92dvh] sm:max-h-[90vh] overflow-hidden animate-slideUp sm:animate-fluent-dialog-spring ${panelClassName}`}
        onClick={(e) => {
          e.stopPropagation();
          onPanelClick?.(e);
        }}
      >
        {showMobileHandle && (
          <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
            <span className="w-10 h-1 rounded-[2px] bg-white/30" />
          </div>
        )}

        {(title || icon || headerRight || !hideCloseButton || enablePin) && (
          <div
            className={`${enableFluentDrag ? 'fluent-dialog-header' : ''} flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3 min-h-[54px] border-b border-white/10 bg-white/[0.025] shrink-0 ${headerClassName}`}
          >
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              {icon && <div className="shrink-0">{icon}</div>}
              <div className="flex-1 min-w-0 text-left">
                {title && (
                  <div
                    id={ariaLabelledBy}
                    className="text-sm sm:text-[15px] font-bold font-sans text-white truncate tracking-tight"
                  >
                    {title}
                  </div>
                )}
                {subtitle && (
                  <div className="text-[11px] sm:text-xs font-sans text-[#B6A6D8]/85 truncate mt-0.5">
                    {subtitle}
                  </div>
                )}
              </div>
            </div>

            <div className="fluent-dialog-header-actions flex items-center gap-1.5 shrink-0 ml-auto">
              {headerRight}
              {enablePin && (
                <button
                  type="button"
                  data-role="always-on-top"
                  aria-pressed={isPinned}
                  onClick={() => {
                    vibrateTap();
                    soundFx.playClick();
                    setIsPinned((prev) => !prev);
                  }}
                  title={resolvedPinTitle}
                  aria-label="Always on Top"
                  className={`hidden sm:inline-flex fluent-dialog-pin-btn min-w-[34px] min-h-[34px] ${isPinned ? 'active' : ''}`}
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>
              )}
              {!hideCloseButton && (
                <button
                  type="button"
                  data-role="close"
                  onClick={() => {
                    vibrateTap();
                    soundFx.playClick();
                    onClose();
                  }}
                  aria-label={resolvedCloseButtonTitle}
                  title={resolvedCloseButtonTitle}
                  className="fluent-dialog-close-btn min-w-[40px] min-h-[40px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-[4px] text-[#B6A6D8] hover:text-white hover:bg-white/10 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7CAC9]"
                >
                  <X className="w-4 h-4 stroke-[2.25]" />
                </button>
              )}
            </div>
          </div>
        )}

        <div
          className={`fluent-dialog-body flex-1 overflow-y-auto px-4 sm:px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom,1rem))] sm:pb-5 ${bodyClassName}`}
        >
          {children}
        </div>

        {footer && (
          <div
            className={`fluent-dialog-footer px-4 sm:px-5 py-3 border-t border-white/10 bg-white/[0.025] shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom,0.75rem))] sm:pb-3 ${footerClassName}`}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  const canPortal =
    typeof document !== 'undefined' &&
    typeof HTMLElement !== 'undefined' &&
    document.body instanceof HTMLElement;

  if (canPortal) {
    return createPortal(modalMarkup, document.body);
  }
  return modalMarkup;
};
