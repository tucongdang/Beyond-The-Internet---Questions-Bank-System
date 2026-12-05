import React, { useState } from 'react';
import { Download, Smartphone, Share2, PlusSquare, Check, Sparkles, Monitor } from 'lucide-react';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { soundFx } from '../services/audioEffects';
import { vibrateTap, vibrateSuccess } from '../utils/hapticUtils';
import { ResponsiveModal } from './ui/ResponsiveModal';

interface InstallAppModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InstallAppModal: React.FC<InstallAppModalProps> = ({ isOpen, onClose }) => {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePwaInstall();
  const [installSuccess, setInstallSuccess] = useState(false);

  const handleInstallClick = async () => {
    soundFx.playClick();
    vibrateTap();
    if (isInstallable) {
      const installed = await promptInstall();
      if (installed) {
        setInstallSuccess(true);
        vibrateSuccess();
        setTimeout(() => {
          onClose();
        }, 2000);
      }
    }
  };

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="md"
      zIndexClass="z-[999999]"
      title="Cài Đặt Ứng Dụng PWA"
      subtitle="Thêm vào Màn hình chính để làm việc mượt mà hơn"
      icon={
        <div className="w-10 h-10 rounded-[4px] bg-theme-accent text-[#190839] flex items-center justify-center font-black text-base shrink-0">
          BTI
        </div>
      }
      bodyClassName="space-y-4 font-sans"
    >
      {/* Benefits list */}
      <div className="space-y-2.5 text-xs text-[#E5DBF7] bg-[#190839]/80 p-4 rounded-[4px] border border-white/12">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-theme-accent shrink-0" />
          <span>Mở nhanh ngay từ Màn hình chính (Home Screen)</span>
        </div>
        <div className="flex items-center gap-2.5">
          <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Toàn màn hình không bị thanh địa chỉ trình duyệt che khuất</span>
        </div>
        <div className="flex items-center gap-2.5">
          <Monitor className="w-4 h-4 text-sky-400 shrink-0" />
          <span>Phản hồi nhanh, hỗ trợ tra cứu ổn định khi ngoại tuyến</span>
        </div>
      </div>

      {/* Action area */}
      {isInstalled ? (
        <div className="space-y-3">
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-[4px] text-center">
            <div className="flex items-center justify-center gap-2 text-emerald-300 font-bold text-sm mb-1">
              <Check className="w-5 h-5" /> Ứng dụng đã được cài đặt
            </div>
            <p className="text-xs text-emerald-200/80">
              Bạn có thể mở ứng dụng trực tiếp từ Màn hình chính của thiết bị.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="fluent-btn-secondary w-full py-2.5 px-4 font-bold rounded-[4px] text-xs transition cursor-pointer"
          >
            Đã hiểu &amp; Đóng
          </button>
        </div>
      ) : installSuccess ? (
        <div className="space-y-3">
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-[4px] text-center animate-fadeIn">
            <div className="flex items-center justify-center gap-2 text-emerald-300 font-bold text-sm">
              <Check className="w-5 h-5" /> Cài đặt thành công
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="fluent-btn-secondary w-full py-2.5 px-4 font-bold rounded-[4px] text-xs transition cursor-pointer"
          >
            Hoàn tất
          </button>
        </div>
      ) : isInstallable ? (
        <div className="space-y-3">
          <button
            id="btn-confirm-pwa-install"
            type="button"
            onClick={handleInstallClick}
            className="fluent-btn-primary w-full py-3 px-4 font-bold rounded-[4px] flex items-center justify-center gap-2 text-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Cài đặt ngay (1 chạm)</span>
          </button>
          <p className="text-[11px] text-center text-[#B6A6D8]/70">
            Nhấn &ldquo;Cài đặt&rdquo; trên hộp thoại xác nhận của trình duyệt để hoàn tất.
          </p>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="fluent-btn-secondary w-full py-2.5 px-4 rounded-[4px] text-xs font-semibold transition cursor-pointer"
          >
            Để sau
          </button>
        </div>
      ) : isIOS ? (
        <div className="space-y-3">
          <div className="bg-[#190839]/80 p-4 rounded-[4px] border border-white/12 space-y-3">
            <h4 className="text-xs font-bold text-theme-accent mb-2">
              Hướng dẫn cài đặt trên iPhone / iPad (Safari):
            </h4>
            <div className="space-y-2 text-xs text-white/90">
              <div className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-[4px] bg-white/10 text-center font-mono tabular-nums font-bold text-[11px] flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  Nhấn nút <Share2 className="w-4 h-4 text-sky-400 inline" /> <strong>Chia sẻ (Share)</strong> ở dưới cùng Safari.
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-[4px] bg-white/10 text-center font-mono tabular-nums font-bold text-[11px] flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  Cuộn xuống và chọn <PlusSquare className="w-4 h-4 text-emerald-400 inline" /> <strong>Thêm vào Màn hình chính</strong>.
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-5 h-5 rounded-[4px] bg-white/10 text-center font-mono tabular-nums font-bold text-[11px] flex items-center justify-center shrink-0">
                  3
                </span>
                <span>
                  Nhấn <strong>Thêm (Add)</strong> ở góc trên bên phải để hoàn tất.
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="fluent-btn-secondary w-full py-2.5 px-4 rounded-[4px] text-xs font-semibold transition cursor-pointer"
          >
            Đã hiểu &amp; Đóng
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="bg-[#190839]/80 p-4 rounded-[4px] border border-white/12 text-center">
            <p className="text-xs text-[#E5DBF7] leading-relaxed">
              Bạn có thể cài đặt bằng cách nhấp biểu tượng <strong>Cài đặt</strong> <Download className="w-3.5 h-3.5 inline mx-1 text-theme-accent" /> trên thanh địa chỉ Chrome / Edge, hoặc chọn <strong>Cài đặt ứng dụng</strong> trong menu trình duyệt.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onClose();
            }}
            className="fluent-btn-secondary w-full py-2.5 px-4 rounded-[4px] text-xs font-semibold transition cursor-pointer"
          >
            Đóng cửa sổ
          </button>
        </div>
      )}
    </ResponsiveModal>
  );
};
