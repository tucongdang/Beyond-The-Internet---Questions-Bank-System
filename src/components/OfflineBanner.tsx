import React, { useState, useEffect, useRef, useCallback } from 'react';
import { WifiOff, RefreshCw, X, CloudUpload, Power } from 'lucide-react';
import { syncService } from '../services/syncService';
import { useOfflineWorkMode } from '../services/offlineModeService';
import { soundFx } from '../services/audioEffects';
import { vibrateTap } from '../utils/hapticUtils';

interface OfflineBannerProps {
  isFirebaseConnected: boolean;
  isDismissed: boolean;
  onDismiss: () => void;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  isFirebaseConnected,
  isDismissed,
  onDismiss
}) => {
  const {
    isOfflineWorkMode,
    isNavigatorOnline,
    isEffectiveOffline,
    pendingCount,
    isSyncing,
    setOfflineWorkMode,
    syncNow
  } = useOfflineWorkMode();

  const [countdown, setCountdown] = useState<number>(5);
  const [isReconnecting, setIsReconnecting] = useState<boolean>(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const triggerReconnect = useCallback(async () => {
    if (isOfflineWorkMode || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      return;
    }
    setIsReconnecting(true);
    try {
      syncService.initializeFirebase();
      await syncService.measurePing();
    } catch (err) {
      console.warn('Reconnect notice:', err);
    } finally {
      setIsReconnecting(false);
      setCountdown(5);
    }
  }, [isOfflineWorkMode]);

  const handleManualRetry = () => {
    vibrateTap();
    soundFx.playClick();
    triggerReconnect();
  };

  const handleSwitchToOffline = () => {
    vibrateTap();
    soundFx.playClick();
    setSyncNotice(null);
    setOfflineWorkMode(true);
  };

  const handleDisableOfflineMode = async () => {
    vibrateTap();
    soundFx.playClick();
    setSyncNotice(null);
    setOfflineWorkMode(false);
    if (isNavigatorOnline) {
      await triggerReconnect();
    }
  };

  const handleSyncNow = async () => {
    if (!isNavigatorOnline || isSyncing) return;
    vibrateTap();
    soundFx.playClick();
    setSyncNotice(null);
    const res = await syncNow({ disableOfflineMode: false });
    await syncService.measurePing().catch(() => undefined);
    if (res.failed > 0) {
      setSyncNotice(`Đã đồng bộ ${res.synced} mục, còn ${res.remaining} mục chờ kết nối máy chủ.`);
    } else if (res.synced > 0) {
      setSyncNotice(`Đã đồng bộ xong ${res.synced} thay đổi lên hệ thống.`);
    } else {
      setSyncNotice('Toàn bộ dữ liệu cục bộ đã ở trạng thái đồng bộ.');
    }
  };

  const handleDismiss = () => {
    vibrateTap();
    soundFx.playClick();
    onDismiss();
  };

  // Only run auto-reconnect countdown in online normal mode when Firebase is disconnected
  const shouldRunCountdown =
    !isDismissed &&
    !isFirebaseConnected &&
    !isOfflineWorkMode &&
    isNavigatorOnline;

  useEffect(() => {
    if (!shouldRunCountdown) {
      setCountdown(5);
      setIsReconnecting(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    setCountdown(5);
    timerRef.current = setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [shouldRunCountdown]);

  useEffect(() => {
    if (countdown === 0 && shouldRunCountdown && !isReconnecting) {
      triggerReconnect();
    }
  }, [countdown, shouldRunCountdown, isReconnecting, triggerReconnect]);

  const shouldShow =
    !isDismissed &&
    (isEffectiveOffline || !isFirebaseConnected || pendingCount > 0);

  if (!shouldShow) {
    return null;
  }

  const progressPercent = Math.max(0, Math.min(100, ((5 - countdown) / 5) * 100));

  // Calm Offline-First state (manual Offline Mode ON or browser navigator.onLine === false)
  if (isEffectiveOffline) {
    return (
      <div
        id="offline-connection-banner"
        role="status"
        aria-live="polite"
        style={{ left: 'auto' }}
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 left-auto z-[9999] max-w-[calc(100vw-2rem)] w-full sm:w-[430px] rounded-[4px] bg-[#160A2A]/95 backdrop-blur-xl text-[#F5EFF9] p-4 shadow-2xl shadow-black/75 border border-amber-400/35 flex flex-col gap-3 transition-all duration-300 animate-fluent-toast-enter select-none"
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-[4px] bg-amber-400/12 border border-amber-400/30 flex items-center justify-center shrink-0">
            <WifiOff className="w-4 h-4 text-amber-300" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs sm:text-[13px] font-bold text-[#F5EFF9] tracking-tight truncate">
                Đang làm việc Ngoại tuyến (Offline-First)
              </h4>
            </div>

            <p className="text-xs text-[#E2DBEC]/80 leading-relaxed mt-1">
              {!isNavigatorOnline
                ? 'Không có kết nối mạng. Mọi thao tác soạn thảo và tra cứu đang chạy cục bộ qua IndexedDB.'
                : 'Đã tạm ngưng tự kết nối lại để ưu tiên thao tác cục bộ ổn định.'}
            </p>

            <div className="mt-1.5 text-[11px] text-[#B6A6D8]">
              {pendingCount > 0 ? (
                <span>
                  Hàng đợi cục bộ:{' '}
                  <strong className="font-mono tabular-nums text-amber-300">
                    {pendingCount}
                  </strong>{' '}
                  thay đổi chờ đồng bộ
                </span>
              ) : (
                <span>Không có thay đổi cục bộ nào đang chờ đồng bộ</span>
              )}
            </div>

            {syncNotice && (
              <p className="mt-1 text-[11px] text-emerald-300 font-medium">
                {syncNotice}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            title="Tạm ẩn thông báo"
            aria-label="Tạm ẩn thông báo"
            className="p-1.5 rounded-[4px] text-[#B6A6D8] hover:text-white hover:bg-white/10 transition shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-white/10 flex-wrap">
          {isOfflineWorkMode && (
            <button
              type="button"
              onClick={handleDisableOfflineMode}
              className="px-3 py-1.5 rounded-[4px] bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-[#F5EFF9] transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Power className="w-3.5 h-3.5 text-[#B6A6D8]" />
              <span>Tắt chế độ Ngoại tuyến</span>
            </button>
          )}

          {isNavigatorOnline && (
            <button
              type="button"
              onClick={handleSyncNow}
              disabled={isSyncing}
              className="px-3.5 py-1.5 rounded-[4px] bg-[#F7CAC9] hover:bg-[#FCEEEC] text-[#190839] text-xs font-bold transition inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <CloudUpload className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // Online browser, Firebase connected, but Outbox still has queued items
  if (isFirebaseConnected && pendingCount > 0) {
    return (
      <div
        id="offline-connection-banner"
        role="status"
        aria-live="polite"
        style={{ left: 'auto' }}
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 left-auto z-[9999] max-w-[calc(100vw-2rem)] w-full sm:w-[410px] rounded-[4px] bg-[#160A2A]/95 backdrop-blur-xl text-[#F5EFF9] p-4 shadow-2xl shadow-black/75 border border-emerald-400/30 flex flex-col gap-3 transition-all duration-300 animate-fluent-toast-enter select-none"
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-[4px] bg-emerald-400/12 border border-emerald-400/30 flex items-center justify-center shrink-0">
            <CloudUpload className="w-4 h-4 text-emerald-300" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs sm:text-[13px] font-bold text-[#F5EFF9]">
              Có dữ liệu cục bộ sẵn sàng đồng bộ
            </h4>
            <p className="text-xs text-[#E2DBEC]/80 mt-1">
              Hiện có{' '}
              <strong className="font-mono tabular-nums text-amber-300">{pendingCount}</strong>{' '}
              thay đổi lưu ngoại tuyến chưa đẩy lên máy chủ.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            title="Tạm ẩn thông báo"
            aria-label="Tạm ẩn thông báo"
            className="p-1.5 rounded-[4px] text-[#B6A6D8] hover:text-white hover:bg-white/10 transition shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={handleSyncNow}
            disabled={isSyncing}
            className="px-3.5 py-1.5 rounded-[4px] bg-[#F7CAC9] hover:bg-[#FCEEEC] text-[#190839] text-xs font-bold transition inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <CloudUpload className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}</span>
          </button>
        </div>
      </div>
    );
  }

  // Normal mode with Firebase disconnected: calm Fluent Acrylic card + option to switch to Offline-First
  return (
    <div
      id="offline-connection-banner"
      role="alert"
      aria-live="assertive"
      style={{ left: 'auto' }}
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 left-auto z-[9999] max-w-[calc(100vw-2rem)] w-full sm:w-[440px] rounded-[4px] bg-[#160A2A]/95 backdrop-blur-xl text-[#F5EFF9] p-4 shadow-2xl shadow-black/80 border border-rose-400/35 flex flex-col gap-3 transition-all duration-300 animate-fluent-toast-enter select-none"
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-[4px] bg-rose-500/12 border border-rose-400/35 flex items-center justify-center shrink-0">
          {isReconnecting ? (
            <RefreshCw className="w-4 h-4 text-rose-300 animate-spin" />
          ) : (
            <WifiOff className="w-4 h-4 text-rose-300" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs sm:text-[13px] font-bold text-[#F5EFF9] tracking-tight truncate">
              Mất kết nối máy chủ Firebase
            </h4>
            <span className="text-[11px] font-mono tabular-nums text-rose-300 shrink-0">
              {isReconnecting ? 'Đang thử...' : `${countdown}s`}
            </span>
          </div>

          <p className="text-xs text-[#E2DBEC]/80 leading-relaxed mt-1">
            {isReconnecting
              ? 'Đang kiểm tra lại kết nối máy chủ...'
              : 'Hệ thống đang thử kết nối lại. Bạn có thể chuyển sang Ngoại tuyến để làm việc cục bộ không bị gián đoạn.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          title="Tạm ẩn thông báo"
          aria-label="Tạm ẩn thông báo"
          className="p-1.5 rounded-[4px] text-[#B6A6D8] hover:text-white hover:bg-white/10 transition shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Subtle reconnect progress bar */}
      <div className="w-full bg-white/10 rounded-[2px] h-1 overflow-hidden">
        <div
          className="h-full bg-rose-400 transition-all duration-1000 ease-linear"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10 flex-wrap">
        <button
          type="button"
          onClick={handleDismiss}
          className="px-2.5 py-1.5 rounded-[4px] text-xs font-semibold text-[#B6A6D8] hover:text-white hover:bg-white/8 transition cursor-pointer"
        >
          Ẩn (60s)
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSwitchToOffline}
            className="px-3 py-1.5 rounded-[4px] bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-amber-200 transition cursor-pointer"
          >
            Chuyển sang Ngoại tuyến
          </button>

          <button
            type="button"
            onClick={handleManualRetry}
            disabled={isReconnecting}
            className="px-3.5 py-1.5 rounded-[4px] bg-[#F7CAC9] hover:bg-[#FCEEEC] text-[#190839] text-xs font-bold transition inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isReconnecting ? 'animate-spin' : ''}`} />
            <span>{isReconnecting ? 'Đang thử...' : 'Thử lại ngay'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
