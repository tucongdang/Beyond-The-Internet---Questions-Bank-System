import React, { useState, useEffect, useRef } from 'react';
import {
  Database,
  Menu,
  Maximize,
  Minimize,
  RefreshCw,
  Download,
  Settings,
  Volume2,
  VolumeX,
  ChevronDown,
  Type,
  Target,
  Key,
  LogOut,
  Search,
  Plus,
  PanelLeft,
  Cookie,
  Wifi,
  WifiOff,
  CloudUpload
} from 'lucide-react';
import { MainTab, PingInfo, SettingsModalTab } from '../types';
import { PolicyTab } from './PolicyPage';
import { soundFx } from '../services/audioEffects';
import { vibrateTap, vibrateSelection } from '../utils/hapticUtils';
import { syncService } from '../services/syncService';
import { questionBankManager } from '../services/questionBankManager';
import { BatteryIndicator } from './BatteryIndicator';
import { geminiKeyService } from '../services/geminiKeyService';
import { useOfflineWorkMode } from '../services/offlineModeService';

interface NavbarProps {
  activeTab?: MainTab;
  onOpenCommandPalette?: () => void;
  onOpenNewQuestion?: () => void;
  onToggleSidebar?: () => void;
  onOpenMobileSidebar?: () => void;
  onOpenFirebaseConfig?: () => void;
  onOpenApiKeyConfig?: () => void;
  isFirebaseConnected: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onAdminLogout?: () => void;
  onOpenInstallModal?: () => void;
  onOpenUserRoles?: () => void;
  onOpenSettings?: (tab?: SettingsModalTab) => void;
  onOpenFontModal?: () => void;
  onOpenPolicy?: (tab?: PolicyTab) => void;
  isFocusMode?: boolean;
  onToggleFocusMode?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab: _activeTab = 'OVERVIEW',
  onOpenCommandPalette,
  onOpenNewQuestion,
  onToggleSidebar,
  onOpenMobileSidebar,
  onOpenFirebaseConfig,
  onOpenApiKeyConfig,
  isFirebaseConnected,
  soundEnabled,
  onToggleSound,
  onAdminLogout,
  onOpenInstallModal,
  onOpenUserRoles,
  onOpenSettings,
  onOpenFontModal,
  onOpenPolicy,
  isFocusMode = false,
  onToggleFocusMode
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);
  const [qbUser, setQbUser] = useState(() => questionBankManager.getCurrentUser());
  const [geminiKeyStatus, setGeminiKeyStatus] = useState(() => geminiKeyService.getStatus());
  const {
    isOfflineWorkMode,
    isNavigatorOnline,
    isEffectiveOffline,
    pendingCount,
    isSyncing,
    toggleOfflineWorkMode,
    syncNow
  } = useOfflineWorkMode();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setIsSettingsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    return questionBankManager.subscribe(() => {
      setQbUser(questionBankManager.getCurrentUser());
    });
  }, []);

  useEffect(() => {
    return geminiKeyService.subscribe(setGeminiKeyStatus);
  }, []);

  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
    }
    return false;
  });

  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFull = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      setIsFullscreen(isFull);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = async () => {
    vibrateSelection();
    soundFx.playClick();
    try {
      if (!isFullscreen) {
        const elem = document.documentElement;
        if (elem.requestFullscreen) await elem.requestFullscreen();
        else if ((elem as any).webkitRequestFullscreen) await (elem as any).webkitRequestFullscreen();
      } else {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if ((document as any).webkitExitFullscreen) await (document as any).webkitExitFullscreen();
      }
    } catch (err) {
      console.warn('Fullscreen request could not be completed:', err);
    }
  };

  const [pingInfo, setPingInfo] = useState<PingInfo>(() => syncService.getPingInfo());
  const [isMeasuringPing, setIsMeasuringPing] = useState(false);

  useEffect(() => {
    const unsubscribe = syncService.subscribeToPing((info) => {
      setPingInfo(info);
      setIsMeasuringPing(false);
    });
    return () => unsubscribe();
  }, []);

  const handleManualPing = async () => {
    vibrateTap();
    soundFx.playClick();
    setIsMeasuringPing(true);
    await syncService.measurePing();
    setIsMeasuringPing(false);
  };

  const pingLabel =
    pingInfo.quality === 'offline' || pingInfo.latencyMs === null
      ? 'Offline'
      : `${pingInfo.latencyMs}ms`;

  return (
    <header
      id="app-navbar"
      className="sticky top-0 z-[100] w-full select-none fluent-navbar text-[#F5EFF9]"
    >
      <div className="max-w-[1920px] mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-3">
        {/* LEFT ZONE: Sidebar Toggle + Clean Brand Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0 min-w-0">
          {onOpenMobileSidebar && (
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                onOpenMobileSidebar();
              }}
              className="lg:hidden fluent-nav-btn p-2"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}

          {onToggleSidebar && (
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                onToggleSidebar();
              }}
              className="hidden lg:inline-flex fluent-nav-btn px-2"
              title="Thu gọn / Mở rộng thanh bên (Ctrl+B)"
              aria-label="Thu gọn / Mở rộng thanh bên"
            >
              <PanelLeft className="w-4 h-4 text-[#B6A6D8]" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              vibrateTap();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 cursor-pointer group shrink-0 text-left"
            title="Ngân Hàng Câu Hỏi & Khảo Thí BTI 2026"
          >
            <div className="w-8 h-8 shrink-0 bg-theme-accent rounded-[4px] flex items-center justify-center font-black text-xs text-[#190839] transition-colors group-hover:bg-[#FCEEEC]">
              BTI
            </div>
            <span className="text-sm sm:text-[15px] font-bold tracking-tight text-white whitespace-nowrap hidden sm:inline">
              BEYOND THE INTERNET <span className="text-theme-accent">2026</span>
            </span>
          </button>
        </div>

        {/* CENTER ZONE: Command Palette Search Trigger */}
        <div className="flex-1 max-w-md hidden md:flex justify-center">
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                onOpenCommandPalette();
              }}
              className="w-full h-8.5 px-3 rounded-[4px] bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-theme-accent/35 text-xs text-[#B6A6D8]/80 hover:text-white flex items-center justify-between gap-2 transition-colors cursor-pointer"
              title="Mở Bảng Lệnh Nhanh (Ctrl + K)"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-theme-accent/80 shrink-0" />
                <span className="truncate">Tìm câu hỏi, chuyển mục hoặc lệnh AI...</span>
              </span>
              <span className="font-mono text-[10px] text-[#B6A6D8]/70 shrink-0">
                Ctrl+K
              </span>
            </button>
          )}
        </div>

        {/* RIGHT ZONE: Primary CTA + Role Switcher + Consolidated System Menu */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Mobile Command Palette Icon */}
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                onOpenCommandPalette();
              }}
              className="md:hidden fluent-nav-btn px-2"
              title="Tìm nhanh (Ctrl+K)"
              aria-label="Tìm nhanh"
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          {/* Primary Action: + Thêm Câu Hỏi */}
          {onOpenNewQuestion && (
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                onOpenNewQuestion();
              }}
              className="fluent-nav-btn-accent h-8.5 px-3 rounded-[4px] text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7CAC9]"
              title="Thêm Câu Hỏi Mới (Ctrl + N)"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Thêm Câu Hỏi</span>
            </button>
          )}

          {/* User Persona Button */}
          <button
            type="button"
            id="btn-navbar-qb-role"
            onClick={() => {
              vibrateTap();
              if (onOpenUserRoles) onOpenUserRoles();
            }}
            className="fluent-nav-btn h-8.5 px-2.5 gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7CAC9]/70"
            title="Phân quyền & Vai trò cán bộ"
          >
            <div className="w-5 h-5 rounded-[4px] bg-theme-accent/20 text-theme-accent font-bold flex items-center justify-center text-[11px] shrink-0">
              {qbUser.name.charAt(0)}
            </div>
            <span className="hidden lg:inline text-xs font-semibold text-white truncate max-w-[115px]">
              {qbUser.name}
            </span>
            <ChevronDown className="w-3 h-3 text-[#B6A6D8] shrink-0" />
          </button>

          {/* Consolidated System Menu (Offline-First, Ping, Outbox & Settings inside dropdown) */}
          <div className="relative shrink-0" ref={settingsRef}>
            <button
              id="btn-navbar-settings-dropdown"
              type="button"
              onClick={() => {
                vibrateTap();
                setIsSettingsOpen((prev) => !prev);
              }}
              aria-expanded={isSettingsOpen}
              className={`fluent-nav-btn h-8.5 px-2.5 gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7CAC9]/70 ${
                isSettingsOpen ? 'border-theme-accent/50 bg-white/10 text-white' : ''
              } ${
                isEffectiveOffline
                  ? '!border-amber-400/40 !text-amber-200'
                  : ''
              }`}
              title={
                isEffectiveOffline
                  ? `Ngoại tuyến (Offline-First)${pendingCount > 0 ? ` · ${pendingCount} thay đổi chờ đồng bộ` : ''} — Nhấp để mở Hệ thống`
                  : pendingCount > 0
                    ? `Hệ thống · ${pendingCount} mục chờ đồng bộ`
                    : 'Hệ thống, Đồng bộ, API & Cài đặt'
              }
              aria-label="Hệ thống và Cài đặt"
            >
              {isEffectiveOffline ? (
                <WifiOff className="w-3.5 h-3.5 shrink-0 text-amber-300" />
              ) : (
                <Settings className={`w-3.5 h-3.5 shrink-0 ${isFirebaseConnected ? 'text-theme-accent' : 'text-amber-300'}`} />
              )}
              <span className="hidden xl:inline text-xs font-medium text-[#E2DBEC]">
                {isEffectiveOffline ? 'Ngoại tuyến' : 'Hệ thống'}
              </span>
              {pendingCount > 0 && (
                <span className="font-mono tabular-nums text-[11px] font-bold text-amber-300">
                  · {pendingCount}
                </span>
              )}
            </button>

            {isSettingsOpen && (
              <div className="absolute right-0 mt-2 w-72 py-1.5 bg-[#15082E]/98 backdrop-blur-2xl border border-white/15 rounded-[6px] shadow-2xl shadow-black/80 z-[130] animate-fadeIn text-xs divide-y divide-white/8">
                {/* Connection, Offline-First & Keys Section */}
                <div className="py-1.5 px-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        if (onOpenSettings) onOpenSettings('CONNECTIONS');
                        else onOpenFirebaseConfig?.();
                        setIsSettingsOpen(false);
                      }}
                      className="flex items-center gap-2 text-left hover:text-white transition cursor-pointer"
                    >
                      <Database className={`w-3.5 h-3.5 ${isFirebaseConnected && !isEffectiveOffline ? 'text-emerald-400' : 'text-amber-400'}`} />
                      <div>
                        <div className="font-semibold text-white">
                          {isOfflineWorkMode
                            ? 'Chế độ Offline-First'
                            : isFirebaseConnected
                              ? 'Firebase Cloud Online'
                              : 'Chế độ Offline Local'}
                        </div>
                        <div className="text-[10px] text-[#B6A6D8]/75 font-mono tabular-nums">
                          Độ trễ: {pingLabel}{pendingCount > 0 ? ` · ${pendingCount} chờ đồng bộ` : ''}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={handleManualPing}
                      disabled={isMeasuringPing}
                      className="p-1.5 rounded-[4px] bg-white/5 hover:bg-white/10 text-white/75 cursor-pointer"
                      title="Đo lại Ping"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isMeasuringPing ? 'animate-spin' : ''}`} />
                    </button>
                  </div>

                  {/* Online / Offline-First Work Mode Toggle (inside System Menu) */}
                  <button
                    type="button"
                    id="btn-navbar-offline-toggle"
                    onClick={() => {
                      vibrateTap();
                      soundFx.playClick();
                      toggleOfflineWorkMode();
                    }}
                    className={`w-full py-1.5 px-2 rounded-[4px] flex items-center justify-between transition cursor-pointer ${
                      isEffectiveOffline
                        ? 'bg-amber-400/12 hover:bg-amber-400/20 text-amber-200 border border-amber-400/30'
                        : 'bg-white/[0.04] hover:bg-white/[0.08] text-[#E2DBEC]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {isEffectiveOffline ? (
                        <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      ) : (
                        <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
                      <span>Làm việc Ngoại tuyến</span>
                    </span>
                    <span className={`text-[11px] font-semibold ${isEffectiveOffline ? 'text-amber-300' : 'text-emerald-400'}`}>
                      {isEffectiveOffline ? 'Đang bật' : 'Online'}
                    </span>
                  </button>

                  {pendingCount > 0 && isNavigatorOnline && (
                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        soundFx.playClick();
                        syncNow({ disableOfflineMode: false });
                      }}
                      disabled={isSyncing}
                      className="w-full py-1.5 px-2 rounded-[4px] bg-amber-400/12 hover:bg-amber-400/20 border border-amber-400/30 flex items-center justify-between text-amber-200 transition cursor-pointer disabled:opacity-50"
                    >
                      <span className="flex items-center gap-2 font-semibold">
                        <CloudUpload className={`w-3.5 h-3.5 text-amber-300 ${isSyncing ? 'animate-spin' : ''}`} />
                        <span>{isSyncing ? 'Đang đồng bộ Outbox...' : 'Đồng bộ thay đổi cục bộ'}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[11px] font-bold text-amber-300">
                        {pendingCount}
                      </span>
                    </button>
                  )}

                  {(onOpenSettings || onOpenApiKeyConfig) && (
                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        soundFx.playClick();
                        if (onOpenSettings) onOpenSettings('CONNECTIONS');
                        else onOpenApiKeyConfig?.();
                        setIsSettingsOpen(false);
                      }}
                      className="w-full py-1.5 px-2 rounded-[4px] bg-white/[0.04] hover:bg-white/[0.08] flex items-center justify-between transition cursor-pointer"
                    >
                      <span className="flex items-center gap-2 text-[#E2DBEC]">
                        <Key className="w-3.5 h-3.5 text-theme-accent" />
                        <span>Kết nối &amp; Gemini API Key</span>
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          geminiKeyStatus === 'valid' ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {geminiKeyStatus === 'valid' ? 'Đã cấu hình' : 'Chưa cài đặt'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Quick Controls Section */}
                <div className="py-1">
                  {onToggleFocusMode && (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleFocusMode();
                        setIsSettingsOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left flex items-center justify-between text-[#F5EFF9]/90 hover:bg-white/8 hover:text-white transition cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Target className="w-4 h-4 text-amber-300" />
                        <span>{isFocusMode ? 'Tắt Chế độ Tập trung' : 'Bật Chế độ Tập trung'}</span>
                      </span>
                      <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded-[4px] bg-black/35 text-[#B6A6D8]">
                        Alt+F
                      </kbd>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      vibrateSelection();
                      onToggleSound();
                    }}
                    className="w-full px-3 py-2 text-left flex items-center justify-between text-[#F5EFF9]/90 hover:bg-white/8 hover:text-white transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      {soundEnabled ? (
                        <Volume2 className="w-4 h-4 text-theme-accent" />
                      ) : (
                        <VolumeX className="w-4 h-4 text-white/45" />
                      )}
                      <span>Âm thanh thao tác</span>
                    </span>
                    <span className="text-[11px] text-[#B6A6D8]">{soundEnabled ? 'Bật' : 'Tắt'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleToggleFullscreen();
                      setIsSettingsOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center justify-between text-[#F5EFF9]/90 hover:bg-white/8 hover:text-white transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      {isFullscreen ? (
                        <Minimize className="w-4 h-4 text-theme-accent" />
                      ) : (
                        <Maximize className="w-4 h-4 text-theme-accent/80" />
                      )}
                      <span>{isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}</span>
                    </span>
                    <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded-[4px] bg-black/35 text-[#B6A6D8]">
                      F11
                    </kbd>
                  </button>

                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        soundFx.playClick();
                        onOpenSettings('APPEARANCE');
                        setIsSettingsOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-[#F5EFF9]/90 hover:bg-white/8 hover:text-white transition cursor-pointer"
                    >
                      <Settings className="w-4 h-4 text-theme-accent" />
                      <span>Cài đặt Hệ thống &amp; Phông chữ</span>
                    </button>
                  )}

                  {!onOpenSettings && onOpenFontModal && (
                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        soundFx.playClick();
                        onOpenFontModal();
                        setIsSettingsOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-[#F5EFF9]/90 hover:bg-white/8 hover:text-white transition cursor-pointer"
                    >
                      <Type className="w-4 h-4 text-theme-accent" />
                      <span>Phông chữ hệ thống</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      vibrateTap();
                      soundFx.playClick();
                      if (onOpenPolicy) {
                        onOpenPolicy('COOKIES');
                      } else {
                        window.dispatchEvent(new CustomEvent('bti-open-cookie-settings'));
                      }
                      setIsSettingsOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-[#F5EFF9]/90 hover:bg-white/8 hover:text-white transition cursor-pointer"
                  >
                    <Cookie className="w-4 h-4 text-[#F7CAC9]" />
                    <span>Chính sách &amp; Cookies</span>
                  </button>
                </div>

                {/* Battery & PWA Section */}
                <div className="py-1">
                  <div className="px-3 py-1.5">
                    <BatteryIndicator
                      showDetails
                      className="w-full text-[10px]"
                      onOpenBatterySaverModal={
                        onOpenSettings
                          ? () => {
                              setIsSettingsOpen(false);
                              onOpenSettings('BATTERY');
                            }
                          : undefined
                      }
                    />
                  </div>

                  {onOpenInstallModal && (
                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        soundFx.playClick();
                        onOpenInstallModal();
                        setIsSettingsOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left flex items-center justify-between text-theme-accent hover:bg-white/8 transition cursor-pointer font-medium"
                    >
                      <span className="flex items-center gap-2.5">
                        <Download className="w-4 h-4" />
                        <span>Cài đặt ứng dụng (PWA)</span>
                      </span>
                      <span className="text-[10px] text-[#B6A6D8]">App</span>
                    </button>
                  )}
                </div>

                {/* Logout */}
                {onAdminLogout && (
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        vibrateTap();
                        soundFx.playClick();
                        onAdminLogout();
                        setIsSettingsOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left flex items-center gap-2.5 text-rose-300 hover:bg-rose-950/40 hover:text-rose-200 transition cursor-pointer font-medium"
                    >
                      <LogOut className="w-4 h-4 text-rose-400" />
                      <span>Đăng xuất tài khoản</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
