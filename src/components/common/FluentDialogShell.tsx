import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pin, X } from 'lucide-react';
import { useFluentDialogDrag } from '../../hooks/useFluentDialogDrag';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { vibrateTap } from '../../utils/hapticUtils';
import { soundFx } from '../../services/audioEffects';

export interface FluentDialogShellProps {
  isOpen: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  headerExtra?: React.ReactNode;
  subHeader?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
  maxHeightClass?: string;
  bodyClassName?: string;
  headerClassName?: string;
  disableBackdropClose?: boolean;
  disableEscClose?: boolean;
  defaultPinned?: boolean;
  ariaLabel?: string;
  children: React.ReactNode;
}

export const FluentDialogShell: React.FC<FluentDialogShellProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  headerExtra,
  subHeader,
  footer,
  maxWidthClass = 'max-w-3xl',
  maxHeightClass = 'max-h-[90vh]',
  bodyClassName = 'p-4 sm:p-5 space-y-4 custom-scrollbar',
  headerClassName = '',
  disableBackdropClose = false,
  disableEscClose = false,
  defaultPinned = false,
  ariaLabel,
  children,
}) => {
  useLockBodyScroll(isOpen);
  const [isAlwaysOnTop, setIsAlwaysOnTop] = useState(defaultPinned);

  const { dialogRef, headerRef, isDragging, snappedTo, resetPosition } = useFluentDialogDrag({
    enabled: isOpen,
  });

  useEffect(() => {
    if (isOpen) {
      resetPosition();
    }
  }, [isOpen, resetPosition]);

  useEffect(() => {
    if (!isOpen || disableEscClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, disableEscClose, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`fluent-dialog-overlay fixed inset-0 z-[9999999] flex items-center justify-center p-2.5 sm:p-4 bg-black/80 backdrop-blur-md modal-backdrop-isolated font-sans ${
        isAlwaysOnTop ? 'is-pinned' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel || (typeof title === 'string' ? title : 'Hộp thoại hệ thống')}
      onClick={(e) => {
        if (e.target === e.currentTarget && !disableBackdropClose) {
          vibrateTap();
          soundFx.playClick();
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        data-pinned={isAlwaysOnTop ? 'true' : 'false'}
        onClick={(e) => e.stopPropagation()}
        className={`fluent-dialog w-full ${maxWidthClass} ${maxHeightClass} text-[#F5EFF9] select-text ${
          isAlwaysOnTop ? 'is-pinned' : ''
        } ${isDragging ? 'fluent-dialog-dragging' : ''} ${
          snappedTo ? 'fluent-dialog-snapped' : ''
        }`}
      >
        {/* Draggable Fluent Header */}
        <div
          ref={headerRef}
          className={`fluent-dialog-header px-4 py-3 sm:px-5 sm:py-3.5 gap-3 ${headerClassName}`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {icon && (
              <div className="w-9 h-9 rounded-[4px] bg-[#241148] border border-white/15 flex items-center justify-center shrink-0 text-[#F7CAC9]">
                {icon}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight truncate font-sans">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs text-[#B6A6D8] truncate font-sans mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="fluent-dialog-header-actions shrink-0">
            {headerExtra && <div className="fluent-dialog-no-drag flex items-center gap-2 mr-1">{headerExtra}</div>}
            <button
              type="button"
              data-role="always-on-top"
              aria-label="Always on Top"
              aria-pressed={isAlwaysOnTop}
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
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
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                onClose();
              }}
              className="fluent-dialog-close-btn"
              title="Đóng (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional Fixed Sub-Header (Tabs, Notifications) */}
        {subHeader}

        {/* Dedicated Scroll Body */}
        <div className={`fluent-dialog-body ${bodyClassName}`}>{children}</div>

        {/* Optional Footer */}
        {footer && <div className="fluent-dialog-footer px-4 py-3 sm:px-5">{footer}</div>}
      </div>
    </div>,
    document.body
  );
};
