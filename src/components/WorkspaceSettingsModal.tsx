import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Palette,
  Check,
  Settings,
  Contrast,
  Type,
  Database,
  CheckCircle2,
  HardDriveDownload,
  Key,
  Sparkles,
  Eye,
  EyeOff,
  AlertTriangle,
  ExternalLink,
  Save,
  Loader2,
  BatteryCharging,
  BatteryWarning,
  BatteryFull,
  BatteryMedium,
  Power,
  Zap,
  ShieldAlert,
  Smartphone,
  Vibrate,
  Keyboard,
  Search,
  RotateCcw,
  Download,
  Upload,
  Edit3,
  FolderUp,
  AlertCircle,
  X
} from 'lucide-react';
import { SettingsModalTab, FirebaseConfig } from '../types';
import {
  AccentTheme,
  THEMES,
  getAccentTheme,
  setAccentTheme,
  getWorkspaceHighContrast,
  setWorkspaceHighContrast
} from '../utils/themeManager';
import {
  getActiveFont,
  PRESET_FONTS,
  applyPresetFont,
  uploadAndApplyCustomFont,
  resetToDefaultFont,
  ActiveFontState,
  PresetFont
} from '../utils/fontManager';
import { geminiKeyService, KeyStatus } from '../services/geminiKeyService';
import { syncService } from '../services/syncService';
import {
  useBatterySaver,
  getAutoBatterySaverEnabled,
  setAutoBatterySaverEnabled
} from '../utils/batterySaverUtils';
import {
  shortcutService,
  ShortcutDefinition,
  KeyCombo
} from '../services/shortcutService';
import { questionBankManager } from '../services/questionBankManager';
import { INITIAL_QUESTION_BANK } from '../data/questionBank';
import { soundFx } from '../services/audioEffects';
import {
  vibrateTap,
  vibrateSuccess,
  vibrateError,
  vibrateSubmit
} from '../utils/hapticUtils';
import { ResponsiveModal } from './ui/ResponsiveModal';

interface WorkspaceSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsModalTab;
  onConnectionChanged?: () => void;
}

interface BatteryManagerLike extends EventTarget {
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
  level: number;
  addEventListener(type: 'chargingchange' | 'levelchange', listener: () => void): void;
  removeEventListener(type: 'chargingchange' | 'levelchange', listener: () => void): void;
}

const SETTINGS_TABS: ReadonlyArray<{
  key: SettingsModalTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'APPEARANCE', label: 'Giao diện & Font', icon: Palette },
  { key: 'CONNECTIONS', label: 'API & Đám mây', icon: Key },
  { key: 'BATTERY', label: 'Tiết kiệm pin', icon: Zap },
  { key: 'SYSTEM', label: 'Phím tắt & Sao lưu', icon: Keyboard }
];

export const WorkspaceSettingsModal: React.FC<WorkspaceSettingsModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'APPEARANCE',
  onConnectionChanged
}) => {
  const [activeTab, setActiveTab] = useState<SettingsModalTab>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // ── 1. Appearance & Font state ──────────────────────────────────────────
  const [accentTheme, setAccentThemeState] = useState<AccentTheme>(getAccentTheme());
  const [isHighContrast, setIsHighContrast] = useState<boolean>(getWorkspaceHighContrast());
  const [activeFont, setActiveFont] = useState<ActiveFontState>(() => getActiveFont());
  const [isUploadingFont, setIsUploadingFont] = useState(false);
  const [fontMsg, setFontMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fontInputRef = useRef<HTMLInputElement>(null);

  // ── 2. Connections (Gemini API Key + Firebase RTDB) state ───────────────
  const [geminiKey, setGeminiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [keyStatus, setKeyStatus] = useState<KeyStatus>(() => geminiKeyService.getStatus());
  const [serverMasked, setServerMasked] = useState('');
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiMsg, setGeminiMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const existingFirebase = syncService.getFirebaseConfig();
  const [fbUrl, setFbUrl] = useState(existingFirebase?.databaseURL || '');
  const [fbApiKey, setFbApiKey] = useState(existingFirebase?.apiKey || '');
  const [fbProjectId, setFbProjectId] = useState(existingFirebase?.projectId || '');
  const [fbMsg, setFbMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isFirebaseConnected, setIsFirebaseConnected] = useState(() => syncService.getIsFirebaseConnected());

  // ── 3. Battery Saver state ──────────────────────────────────────────────
  const { isBatterySaver, toggleBatterySaver } = useBatterySaver();
  const [autoEnableBattery, setAutoEnableBattery] = useState<boolean>(getAutoBatterySaverEnabled());
  const [batteryState, setBatteryState] = useState({
    supported: false,
    charging: false,
    level: 1,
    chargingTime: 0,
    dischargingTime: Infinity
  });

  // ── 4. System (Backup + Shortcuts) state ────────────────────────────────
  const [questionCount, setQuestionCount] = useState<number>(() => {
    try {
      const q = questionBankManager.getQuestions();
      return q && q.length > 0 ? q.length : INITIAL_QUESTION_BANK.length;
    } catch {
      return INITIAL_QUESTION_BANK.length;
    }
  });
  const [backupStatus, setBackupStatus] = useState<{ status: 'idle' | 'exporting' | 'success'; message?: string }>({
    status: 'idle'
  });
  const [shortcuts, setShortcuts] = useState<ShortcutDefinition[]>(() => shortcutService.getAllShortcuts());
  const [isShortcutsEnabled, setIsShortcutsEnabled] = useState<boolean>(() => shortcutService.isEnabled());
  const [shortcutSearch, setShortcutSearch] = useState('');
  const [editingShortcut, setEditingShortcut] = useState<ShortcutDefinition | null>(null);
  const [recordedCombo, setRecordedCombo] = useState<KeyCombo | null>(null);
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);
  const [shortcutFeedback, setShortcutFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleThemeChange = () => setAccentThemeState(getAccentTheme());
    const handleHcChange = () => setIsHighContrast(getWorkspaceHighContrast());
    const handleFontChange = () => setActiveFont(getActiveFont());
    window.addEventListener('themechange', handleThemeChange);
    window.addEventListener('wshc_change', handleHcChange);
    window.addEventListener('fontchange', handleFontChange);

    const unsubKey = geminiKeyService.subscribe(setKeyStatus);
    geminiKeyService.checkServerStatus().then(({ hasKey, maskedKey }) => {
      if (hasKey && maskedKey) setServerMasked(maskedKey);
    });
    const unsubConn = syncService.subscribeToConnection(setIsFirebaseConnected);
    const unsubShortcuts = shortcutService.subscribe(() => {
      setShortcuts(shortcutService.getAllShortcuts());
      setIsShortcutsEnabled(shortcutService.isEnabled());
    });

    try {
      const q = questionBankManager.getQuestions();
      setQuestionCount(q && q.length > 0 ? q.length : INITIAL_QUESTION_BANK.length);
    } catch {
      setQuestionCount(INITIAL_QUESTION_BANK.length);
    }

    return () => {
      window.removeEventListener('themechange', handleThemeChange);
      window.removeEventListener('wshc_change', handleHcChange);
      window.removeEventListener('fontchange', handleFontChange);
      unsubKey();
      unsubConn();
      unsubShortcuts();
    };
  }, [isOpen]);

  // Battery listener
  useEffect(() => {
    if (!isOpen || activeTab !== 'BATTERY') return;
    let bm: BatteryManagerLike | null = null;
    let mounted = true;
    const updateInfo = (b: BatteryManagerLike) => {
      if (!mounted) return;
      setBatteryState({
        supported: true,
        charging: Boolean(b.charging),
        level: typeof b.level === 'number' ? b.level : 1,
        chargingTime: typeof b.chargingTime === 'number' ? b.chargingTime : 0,
        dischargingTime: typeof b.dischargingTime === 'number' ? b.dischargingTime : Infinity
      });
    };
    const onChange = () => {
      if (bm) updateInfo(bm);
    };
    if (typeof navigator !== 'undefined' && 'getBattery' in navigator && typeof (navigator as any).getBattery === 'function') {
      Promise.resolve((navigator as any).getBattery())
        .then((manager: BatteryManagerLike) => {
          if (!mounted || !manager) return;
          bm = manager;
          updateInfo(manager);
          manager.addEventListener?.('chargingchange', onChange);
          manager.addEventListener?.('levelchange', onChange);
        })
        .catch(() => {
          if (mounted) setBatteryState((prev) => ({ ...prev, supported: false }));
        });
    }
    return () => {
      mounted = false;
      bm?.removeEventListener?.('chargingchange', onChange);
      bm?.removeEventListener?.('levelchange', onChange);
    };
  }, [isOpen, activeTab]);

  // Shortcut key recording listener
  useEffect(() => {
    if (!isOpen || !editingShortcut) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        setEditingShortcut(null);
        setRecordedCombo(null);
        setConflictWarning(null);
        soundFx.playClick();
        return;
      }
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
      const newCombo = shortcutService.parseKeyComboFromEvent(e);
      setRecordedCombo(newCombo);
      soundFx.playClick();
      const conflict = shortcuts.find(
        (s) => s.id !== editingShortcut.id && s.currentCombos.some((c) => shortcutService.matchesEvent(c, e))
      );
      setConflictWarning(
        conflict ? `Trùng với [${conflict.name}]` : null
      );
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, editingShortcut, shortcuts]);

  // Handlers: Appearance & Font
  const handleSetTheme = (t: AccentTheme) => {
    setAccentThemeState(t);
    setAccentTheme(t);
    soundFx.playClick();
    vibrateTap();
  };

  const handleToggleHighContrast = () => {
    setWorkspaceHighContrast(!isHighContrast);
    soundFx.playClick();
    vibrateTap();
  };

  const handleSelectPresetFont = async (preset: PresetFont) => {
    vibrateTap();
    soundFx.playClick();
    setFontMsg({ type: 'success', text: `Đã áp dụng phông chữ "${preset.name}".` });
    await applyPresetFont(preset.id);
    setActiveFont(getActiveFont());
  };

  const handleProcessFontFile = async (file: File) => {
    const valid = ['.ttf', '.otf', '.woff', '.woff2'].some((ext) => file.name.toLowerCase().endsWith(ext));
    if (!valid) {
      setFontMsg({ type: 'error', text: 'Chỉ hỗ trợ tệp .ttf, .otf, .woff hoặc .woff2.' });
      return;
    }
    setIsUploadingFont(true);
    setFontMsg(null);
    try {
      const res = await uploadAndApplyCustomFont(file);
      soundFx.playClick();
      vibrateTap();
      setActiveFont(res);
      setFontMsg({ type: 'success', text: `Đã nạp font "${res.fontName}" toàn hệ thống.` });
    } catch (err: any) {
      setFontMsg({ type: 'error', text: err?.message || 'Không thể nạp file font này.' });
    } finally {
      setIsUploadingFont(false);
      if (fontInputRef.current) fontInputRef.current.value = '';
    }
  };

  const handleResetDefaultFont = async () => {
    vibrateTap();
    soundFx.playClick();
    await resetToDefaultFont();
    setActiveFont(getActiveFont());
    setFontMsg({ type: 'success', text: 'Đã khôi phục font mặc định SVN-Gilroy.' });
  };

  // Handlers: Connections
  const handleSaveGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!geminiKey.trim()) {
      vibrateError();
      setGeminiMsg({ type: 'error', text: 'Vui lòng nhập API Key từ Google AI Studio.' });
      return;
    }
    vibrateSubmit();
    soundFx.playClick();
    setGeminiLoading(true);
    setGeminiMsg(null);
    const { success, error } = await geminiKeyService.saveToServer(geminiKey.trim());
    setGeminiLoading(false);
    if (success) {
      vibrateSuccess();
      setGeminiMsg({ type: 'success', text: 'Đã lưu & xác thực Gemini API Key thành công.' });
      setServerMasked(geminiKey.slice(0, 8) + '...' + geminiKey.slice(-4));
      setGeminiKey('');
      onConnectionChanged?.();
    } else {
      vibrateError();
      setGeminiMsg({ type: 'error', text: error || 'Không thể xác thực API Key.' });
    }
  };

  const handleClearGemini = () => {
    vibrateTap();
    soundFx.playClick();
    geminiKeyService.clearLocal();
    setServerMasked('');
    setGeminiKey('');
    setGeminiMsg({ type: 'success', text: 'Đã xóa key cục bộ.' });
    onConnectionChanged?.();
  };

  const handleSaveFirebase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbUrl.trim()) {
      vibrateError();
      setFbMsg({ type: 'error', text: 'Vui lòng nhập Firebase Database URL.' });
      return;
    }
    soundFx.playClick();
    vibrateSubmit();
    const config: FirebaseConfig = {
      databaseURL: fbUrl.trim(),
      apiKey: fbApiKey.trim() || undefined,
      projectId: fbProjectId.trim() || undefined
    };
    const ok = syncService.initializeFirebase(config);
    if (ok) {
      vibrateSuccess();
      setIsFirebaseConnected(true);
      setFbMsg({ type: 'success', text: 'Đã kết nối Firebase RTDB Cloud.' });
      onConnectionChanged?.();
    } else {
      vibrateError();
      setFbMsg({ type: 'error', text: 'Không thể kết nối. Kiểm tra lại URL.' });
    }
  };

  const handleDisconnectFirebase = () => {
    soundFx.playClick();
    vibrateTap();
    syncService.disconnectFirebase();
    setIsFirebaseConnected(false);
    setFbUrl('');
    setFbApiKey('');
    setFbProjectId('');
    setFbMsg({ type: 'success', text: 'Đã ngắt kết nối Firebase.' });
    onConnectionChanged?.();
  };

  // Handlers: Backup & Shortcuts
  const handleBackupQuestionBank = () => {
    try {
      setBackupStatus({ status: 'exporting' });
      soundFx.playClick();
      vibrateTap();
      let questions = questionBankManager.getQuestions();
      if (!questions || questions.length === 0) questions = [...INITIAL_QUESTION_BANK];
      const blob = new Blob([JSON.stringify(questions, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const now = new Date();
      const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
      const fileName = `BTI2026_NganHangCauHoi_Backup_${dateStr}.json`;
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      soundFx.playSuccess();
      vibrateSuccess();
      setBackupStatus({ status: 'success', message: `Đã sao lưu ${questions.length} câu hỏi (${fileName}).` });
      setTimeout(() => setBackupStatus({ status: 'idle' }), 5000);
    } catch {
      setBackupStatus({ status: 'idle' });
    }
  };

  const filteredShortcuts = useMemo(() => {
    const q = shortcutSearch.trim().toLowerCase();
    return shortcuts.filter((s) => {
      if (s.category !== 'QUESTION_BANK') return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.currentCombos.some((c) => (c.label || c.key).toLowerCase().includes(q))
      );
    });
  }, [shortcuts, shortcutSearch]);

  const showShortcutToast = (msg: string) => {
    setShortcutFeedback(msg);
    setTimeout(() => setShortcutFeedback(null), 3000);
  };

  const batteryPercent = Math.round(batteryState.level * 100);

  return (
    <>
      <ResponsiveModal
        isOpen={isOpen}
        onClose={onClose}
        closeOnEscape={!editingShortcut}
        maxWidth="3xl"
        zIndexClass="z-[9999999]"
        title="Cài Đặt Hệ Thống & Không Gian Làm Việc"
        subtitle="Giao diện, phông chữ, kết nối API/Firebase, tiết kiệm pin, phím tắt & sao lưu"
        icon={
          <div className="w-8 h-8 rounded-[4px] bg-theme-accent/20 text-theme-accent flex items-center justify-center border border-theme-accent/30">
            <Settings className="w-4 h-4" />
          </div>
        }
        bodyClassName="!p-0 flex flex-col overflow-hidden font-sans"
      >
        {/* 4-Tab Bar */}
        <div
          role="tablist"
          aria-label="Danh mục cài đặt"
          className="px-4 py-2 bg-[#120529] border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0"
        >
          {SETTINGS_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  setActiveTab(tab.key);
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'fluent-btn-primary font-bold'
                    : 'text-[#E5DBF7]/75 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[#190839]' : 'text-[#F7CAC9]'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 custom-scrollbar text-xs">
          {/* TAB 1: APPEARANCE & FONT */}
          {activeTab === 'APPEARANCE' && (
            <div className="space-y-4">
              {/* Theme & High Contrast */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-4 rounded-[6px] bg-white/[0.03] border border-white/12 space-y-2.5">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Palette className="w-4 h-4 text-theme-accent" />
                    <span>Màu Chủ Đạo Giao Diện</span>
                  </div>
                  <p className="text-[11px] text-[#B6A6D8]/80">Áp dụng tức thì cho nút chính và điểm nhấn toàn hệ thống.</p>
                  <div className="flex items-center gap-2.5 pt-1">
                    {Object.entries(THEMES).map(([key, themeObj]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleSetTheme(key as AccentTheme)}
                        className={`w-8 h-8 rounded-[4px] border-2 transition cursor-pointer flex items-center justify-center ${
                          accentTheme === key ? 'border-white scale-110' : 'border-transparent hover:scale-105'
                        }`}
                        style={{ backgroundColor: themeObj.color }}
                        title={themeObj.name}
                        aria-label={themeObj.name}
                      >
                        {accentTheme === key && <Check className="w-4 h-4 text-[#190839] stroke-[2.5]" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-[6px] bg-white/[0.03] border border-white/12 flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-bold text-white">
                      <Contrast className="w-4 h-4 text-amber-300" />
                      <span>Chế Độ Tương Phản Cao</span>
                    </div>
                    <p className="text-[11px] text-[#B6A6D8]/80">Nền đen thuần giúp đọc chữ rõ nét, giảm mỏi mắt.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleHighContrast}
                    className={`w-11 h-6 flex shrink-0 items-center rounded-[4px] p-1 transition cursor-pointer border ${
                      isHighContrast ? 'bg-amber-500 border-amber-300/60 justify-end' : 'bg-white/15 border-white/15 justify-start'
                    }`}
                    aria-label={isHighContrast ? 'Tắt tương phản cao' : 'Bật tương phản cao'}
                  >
                    <div className="w-4 h-4 rounded-[2px] bg-white" />
                  </button>
                </div>
              </div>

              {/* Font Manager */}
              <div className="p-4 rounded-[6px] bg-white/[0.03] border border-white/12 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Type className="w-4 h-4 text-theme-accent" />
                    <span>Phông Chữ Hệ Thống</span>
                    <span className="font-mono text-[11px] text-theme-accent font-semibold">· {activeFont.fontName}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetDefaultFont}
                    className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3 text-amber-300" />
                    <span>Mặc định (SVN-Gilroy)</span>
                  </button>
                </div>

                {fontMsg && (
                  <div
                    className={`p-2.5 rounded-[4px] flex items-center gap-2 border ${
                      fontMsg.type === 'success'
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
                        : 'bg-rose-500/15 border-rose-500/35 text-rose-200'
                    }`}
                  >
                    {fontMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                    <span>{fontMsg.text}</span>
                  </div>
                )}

                {/* Preset grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PRESET_FONTS.map((preset) => {
                    const isSelected = activeFont.mode === 'preset' && activeFont.presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectPresetFont(preset)}
                        className={`p-2.5 rounded-[4px] border text-left cursor-pointer transition ${
                          isSelected
                            ? 'bg-theme-accent/18 border-theme-accent/70 text-white'
                            : 'bg-[#0D0420]/50 border-white/12 text-[#E5DBF7] hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 font-bold text-xs">
                          <span className="truncate">{preset.name}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-theme-accent shrink-0" />}
                        </div>
                        <div className="text-[11px] text-[#B6A6D8]/75 truncate mt-1" style={{ fontFamily: preset.fontFamily }}>
                          Đánh giá năng lực số BTI
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Upload Custom Font */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleProcessFontFile(file);
                  }}
                  onClick={() => fontInputRef.current?.click()}
                  className={`border border-dashed rounded-[6px] p-3.5 flex items-center justify-between gap-3 cursor-pointer transition ${
                    isDragOver ? 'border-amber-400 bg-amber-500/10' : 'border-theme-accent/35 bg-[#0D0420]/50 hover:border-theme-accent/70'
                  }`}
                >
                  <input
                    ref={fontInputRef}
                    type="file"
                    accept=".ttf,.otf,.woff,.woff2"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleProcessFontFile(f);
                    }}
                  />
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FolderUp className="w-5 h-5 text-theme-accent shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">
                        {isUploadingFont ? 'Đang nạp phông chữ...' : 'Tải lên font riêng (.ttf, .otf, .woff, .woff2)'}
                      </div>
                      <div className="text-[11px] text-[#B6A6D8]/75 truncate">
                        Lưu cục bộ trên trình duyệt và áp dụng cả khi in A4
                      </div>
                    </div>
                  </div>
                  <span className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] text-[11px] font-semibold shrink-0">
                    Chọn tệp
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CONNECTIONS (GEMINI API KEY & FIREBASE RTDB) */}
          {activeTab === 'CONNECTIONS' && (
            <div className="space-y-4">
              {/* Gemini API Key Section */}
              <div className="p-4 rounded-[6px] bg-white/[0.03] border border-white/12 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Sparkles className="w-4 h-4 text-theme-accent" />
                    <span>Gemini AI API Key</span>
                    <span className="text-[#B6A6D8] font-mono text-[11px]">
                      · {keyStatus === 'valid' || serverMasked ? `Đã cấu hình ${serverMasked ? `(${serverMasked})` : ''}` : 'Chưa cấu hình'}
                    </span>
                  </div>
                  {(keyStatus === 'valid' || serverMasked) && (
                    <button
                      type="button"
                      onClick={handleClearGemini}
                      className="text-rose-300 hover:text-rose-200 text-[11px] font-semibold cursor-pointer"
                    >
                      Xóa key cục bộ
                    </button>
                  )}
                </div>

                {geminiMsg && (
                  <div
                    className={`p-2.5 rounded-[4px] flex items-center gap-2 border ${
                      geminiMsg.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                    }`}
                  >
                    {geminiMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                    <span>{geminiMsg.text}</span>
                  </div>
                )}

                <form onSubmit={handleSaveGemini} className="space-y-2.5">
                  <div className="relative">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={geminiKey}
                      onChange={(e) => setGeminiKey(e.target.value)}
                      placeholder="Nhập Gemini API Key (AIzaSy...)"
                      autoComplete="off"
                      className="w-full fluent-input px-3 py-2 pr-10 text-xs font-mono placeholder-white/30"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#B6A6D8] hover:text-white cursor-pointer"
                      aria-label={showKey ? 'Ẩn API Key' : 'Hiện API Key'}
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="fluent-btn-secondary px-3 py-2 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Lấy key miễn phí</span>
                    </a>
                    <button
                      type="submit"
                      disabled={geminiLoading}
                      className="fluent-btn-primary px-4 py-2 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                    >
                      {geminiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      <span>{geminiLoading ? 'Đang xác thực...' : 'Lưu & Xác thực Key'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Firebase RTDB Section */}
              <div className="p-4 rounded-[6px] bg-white/[0.03] border border-white/12 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Database className="w-4 h-4 text-emerald-400" />
                    <span>Firebase Realtime Database</span>
                    <span className={`text-[11px] font-medium ${isFirebaseConnected ? 'text-emerald-300' : 'text-[#B6A6D8]'}`}>
                      · {isFirebaseConnected ? 'Đã kết nối Cloud' : 'Chế độ Cục bộ (Offline)'}
                    </span>
                  </div>
                  {isFirebaseConnected && (
                    <button
                      type="button"
                      onClick={handleDisconnectFirebase}
                      className="text-rose-300 hover:text-rose-200 text-[11px] font-semibold cursor-pointer"
                    >
                      Ngắt kết nối
                    </button>
                  )}
                </div>

                {fbMsg && (
                  <div
                    className={`p-2.5 rounded-[4px] flex items-center gap-2 border ${
                      fbMsg.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                    }`}
                  >
                    {fbMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                    <span>{fbMsg.text}</span>
                  </div>
                )}

                <form onSubmit={handleSaveFirebase} className="space-y-2.5">
                  <input
                    type="text"
                    placeholder="Firebase Database URL (https://...-default-rtdb.firebasedatabase.app)"
                    value={fbUrl}
                    onChange={(e) => setFbUrl(e.target.value)}
                    className="w-full fluent-input px-3 py-2 text-xs font-mono placeholder-white/30"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="API Key (Tùy chọn)"
                      value={fbApiKey}
                      onChange={(e) => setFbApiKey(e.target.value)}
                      className="w-full fluent-input px-3 py-2 text-xs font-mono placeholder-white/30"
                    />
                    <input
                      type="text"
                      placeholder="Project ID (Tùy chọn)"
                      value={fbProjectId}
                      onChange={(e) => setFbProjectId(e.target.value)}
                      className="w-full fluent-input px-3 py-2 text-xs font-mono placeholder-white/30"
                    />
                  </div>
                  <button
                    type="submit"
                    className="fluent-btn-primary px-4 py-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Lưu & Kết nối Firebase</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 3: BATTERY SAVER */}
          {activeTab === 'BATTERY' && (
            <div className="space-y-3.5">
              {batteryState.supported && (
                <div className="p-3.5 rounded-[6px] bg-white/[0.03] border border-white/12 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {batteryState.charging ? (
                      <BatteryCharging className="w-6 h-6 text-emerald-400" />
                    ) : batteryPercent <= 20 ? (
                      <BatteryWarning className="w-6 h-6 text-rose-400" />
                    ) : batteryPercent <= 60 ? (
                      <BatteryMedium className="w-6 h-6 text-amber-300" />
                    ) : (
                      <BatteryFull className="w-6 h-6 text-emerald-400" />
                    )}
                    <div>
                      <div className="text-[11px] text-[#B6A6D8]">Pin thiết bị</div>
                      <div className="text-base font-bold font-mono tabular-nums text-white">
                        {batteryPercent}%{' '}
                        <span className="text-xs font-sans font-normal text-[#B6A6D8]">
                          ({batteryState.charging ? 'Đang sạc' : 'Dùng pin'})
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="w-24 h-2 bg-white/10 rounded-[2px] overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        batteryState.charging || batteryPercent > 50
                          ? 'bg-emerald-400'
                          : batteryPercent <= 20
                            ? 'bg-rose-500'
                            : 'bg-amber-400'
                      }`}
                      style={{ width: `${Math.max(8, batteryPercent)}%` }}
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  vibrateSuccess();
                  toggleBatterySaver();
                }}
                className={`w-full p-4 rounded-[6px] border transition flex items-center justify-between text-left cursor-pointer ${
                  isBatterySaver ? 'bg-emerald-950/45 border-emerald-400' : 'bg-white/[0.03] border-white/12 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-[4px] flex items-center justify-center ${
                      isBatterySaver ? 'bg-emerald-400 text-black' : 'bg-white/10 text-white'
                    }`}
                  >
                    <Power className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-white">
                      {isBatterySaver ? 'Chế độ tiết kiệm pin: Đang bật' : 'Bật chế độ tiết kiệm pin'}
                    </div>
                    <p className="text-[11px] text-[#B6A6D8]">
                      Giảm hiệu ứng blur, chuyển động GPU và tối ưu nền tối OLED.
                    </p>
                  </div>
                </div>
                <div
                  className={`w-11 h-6 rounded-[4px] transition p-0.5 flex items-center shrink-0 ${
                    isBatterySaver ? 'bg-emerald-400 justify-end' : 'bg-white/20 justify-start'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-[2px] ${isBatterySaver ? 'bg-black' : 'bg-white'}`} />
                </div>
              </button>

              <div className="p-3.5 rounded-[6px] bg-white/[0.03] border border-white/12 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-semibold text-white">Tự động bật khi pin dưới 20%</div>
                    <div className="text-[11px] text-[#B6A6D8]">Tự kích hoạt khi thiết bị chạm ngưỡng pin yếu</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    vibrateTap();
                    const next = !autoEnableBattery;
                    setAutoEnableBattery(next);
                    setAutoBatterySaverEnabled(next);
                  }}
                  className={`w-10 h-6 rounded-[4px] p-0.5 flex items-center shrink-0 cursor-pointer ${
                    autoEnableBattery ? 'bg-emerald-400 justify-end' : 'bg-white/20 justify-start'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-[2px] ${autoEnableBattery ? 'bg-black' : 'bg-white'}`} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] text-[#E5DBF7]/80">
                <div className="p-2.5 rounded-[4px] bg-white/[0.03] border border-white/10 flex items-center gap-2">
                  <Eye className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Nền đen tối ưu OLED</span>
                </div>
                <div className="p-2.5 rounded-[4px] bg-white/[0.03] border border-white/10 flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>Tắt Blur &amp; Glow GPU</span>
                </div>
                <div className="p-2.5 rounded-[4px] bg-white/[0.03] border border-white/10 flex items-center gap-2">
                  <Vibrate className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span>Giảm tải rung Haptic</span>
                </div>
                <div className="p-2.5 rounded-[4px] bg-white/[0.03] border border-white/10 flex items-center gap-2">
                  <Smartphone className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                  <span>Tiết kiệm CPU chờ</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SYSTEM (BACKUP & KEYBOARD SHORTCUTS) */}
          {activeTab === 'SYSTEM' && (
            <div className="space-y-4">
              {/* JSON Backup */}
              <div className="p-4 rounded-[6px] bg-white/[0.03] border border-theme-accent/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Database className="w-4 h-4 text-theme-accent" />
                    <span>Sao Lưu Ngân Hàng Đề</span>
                    <span className="font-mono tabular-nums text-theme-accent text-[11px]">· {questionCount} câu</span>
                  </div>
                  <p className="text-[11px] text-[#B6A6D8]/80">
                    Xuất toàn bộ câu hỏi ra tệp JSON lưu trữ cục bộ an toàn.
                  </p>
                  {backupStatus.status === 'success' && backupStatus.message && (
                    <div className="text-[11px] text-emerald-300 pt-1">{backupStatus.message}</div>
                  )}
                </div>
                <button
                  id="btn-backup-question-bank"
                  type="button"
                  onClick={handleBackupQuestionBank}
                  disabled={backupStatus.status === 'exporting'}
                  className="fluent-btn-primary px-4 py-2 rounded-[4px] text-xs font-bold flex items-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <HardDriveDownload className="w-4 h-4" />
                  <span>Sao lưu (.JSON)</span>
                </button>
              </div>

              {/* Shortcuts Manager */}
              <div className="p-4 rounded-[6px] bg-white/[0.03] border border-white/12 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-white">
                    <Keyboard className="w-4 h-4 text-theme-accent" />
                    <span>Phím Tắt Bàn Phím</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !isShortcutsEnabled;
                        shortcutService.setEnabled(next);
                        soundFx.playClick();
                        showShortcutToast(next ? 'Đã bật phím tắt' : 'Đã tắt phím tắt');
                      }}
                      className={`px-2.5 py-1 rounded-[4px] border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                        isShortcutsEnabled
                          ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                          : 'bg-rose-950/60 text-rose-300 border-rose-500/40'
                      }`}
                    >
                      {isShortcutsEnabled ? 'Đang bật' : 'Đang tắt'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundFx.playWarning();
                        shortcutService.resetToDefaults('BROADCAST_HOST');
                        showShortcutToast('Đã khôi phục phím tắt mặc định.');
                      }}
                      className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3 h-3 text-amber-300" />
                      <span>Mặc định</span>
                    </button>
                  </div>
                </div>

                {shortcutFeedback && (
                  <div className="p-2 rounded-[4px] bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-[11px]">
                    {shortcutFeedback}
                  </div>
                )}

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={shortcutSearch}
                    onChange={(e) => setShortcutSearch(e.target.value)}
                    placeholder="Tìm phím tắt (VD: Ctrl+N, Ctrl+P, Alt+1...)"
                    className="w-full pl-8 pr-7 py-1.5 rounded-[4px] bg-[#0D0420] border border-white/15 text-xs text-white placeholder:text-white/35 focus:border-theme-accent focus:outline-none"
                  />
                  {shortcutSearch && (
                    <button
                      type="button"
                      onClick={() => setShortcutSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[260px] overflow-y-auto custom-scrollbar pr-1">
                  {filteredShortcuts.map((s) => (
                    <div
                      key={s.id}
                      className="p-2.5 rounded-[4px] bg-[#0D0420]/70 border border-white/10 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-white truncate">{s.name}</div>
                        <div className="text-[11px] text-[#B6A6D8]/70 truncate">{s.description}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {s.currentCombos.map((c, idx) => (
                          <kbd
                            key={idx}
                            className="px-1.5 py-0.5 rounded-[3px] bg-white/[0.06] border border-white/15 font-mono text-[11px] text-theme-accent"
                          >
                            {c.label || c.key}
                          </kbd>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.playClick();
                            setEditingShortcut(s);
                            setRecordedCombo(null);
                            setConflictWarning(null);
                          }}
                          className="p-1 rounded-[4px] text-white/45 hover:text-white hover:bg-white/10 cursor-pointer"
                          title={`Đổi phím tắt ${s.name}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </ResponsiveModal>

      {/* Sub-Modal for Key Recording */}
      <ResponsiveModal
        isOpen={Boolean(editingShortcut)}
        onClose={() => {
          setEditingShortcut(null);
          setRecordedCombo(null);
          setConflictWarning(null);
        }}
        maxWidth="sm"
        zIndexClass="z-[10000010]"
        enablePin={false}
        title="Gán Phím Tắt Mới"
        subtitle={editingShortcut?.name}
        icon={<Edit3 className="w-4 h-4 text-theme-accent" />}
        bodyClassName="space-y-3 text-xs font-sans"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <button
              type="button"
              onClick={() => {
                setEditingShortcut(null);
                setRecordedCombo(null);
                setConflictWarning(null);
              }}
              className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-xs font-semibold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!recordedCombo}
              onClick={() => {
                if (!editingShortcut || !recordedCombo) return;
                soundFx.playCorrect();
                shortcutService.updateShortcutCombos(editingShortcut.id, [recordedCombo]);
                showShortcutToast(`Đã gán [${recordedCombo.label}] cho "${editingShortcut.name}".`);
                setEditingShortcut(null);
                setRecordedCombo(null);
                setConflictWarning(null);
              }}
              className="fluent-btn-primary px-3.5 py-1.5 rounded-[4px] text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              Lưu phím mới
            </button>
          </div>
        }
      >
        <div className="p-5 rounded-[4px] border border-dashed border-theme-accent/50 bg-[#190839] text-center space-y-2">
          <p className="text-white/75">Nhấn tổ hợp phím mong muốn trên bàn phím:</p>
          {recordedCombo ? (
            <kbd className="px-3 py-1.5 rounded-[4px] bg-theme-accent text-[#190839] font-mono text-base font-bold inline-block">
              {recordedCombo.label}
            </kbd>
          ) : (
            <div className="text-sm text-theme-accent font-mono">Đang chờ nhấn phím...</div>
          )}
        </div>
        {conflictWarning && (
          <div className="p-2.5 rounded-[4px] bg-rose-950/70 border border-rose-500/45 text-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{conflictWarning}</span>
          </div>
        )}
      </ResponsiveModal>
    </>
  );
};
