/**
 * ApiKeyConfigModal – Unified Gemini AI & Firebase Config panel
 * Allows users to configure & persist their Gemini API Key and Firebase settings.
 */
import React, { useState, useEffect } from 'react';
import { geminiKeyService, KeyStatus } from '../services/geminiKeyService';
import { syncService } from '../services/syncService';
import { FirebaseConfig } from '../types';
import {
  Sparkles, Database, Key, Eye, EyeOff, CheckCircle2,
  AlertTriangle, ExternalLink, Save, Loader2, Info
} from 'lucide-react';
import { soundFx } from '../services/audioEffects';
import { vibrateSubmit, vibrateSuccess, vibrateError, vibrateTap } from '../utils/hapticUtils';
import { ResponsiveModal } from './ui/ResponsiveModal';

interface ApiKeyConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ActiveTab = 'GEMINI' | 'FIREBASE';

export const ApiKeyConfigModal: React.FC<ApiKeyConfigModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('GEMINI');

  // ── Gemini API Key state ────────────────────────────────────────────────────
  const [geminiKey, setGeminiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [keyStatus, setKeyStatus] = useState<KeyStatus>(() => geminiKeyService.getStatus());
  const [serverMasked, setServerMasked] = useState<string>('');
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiMsg, setGeminiMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // ── Firebase state ─────────────────────────────────────────────────────────
  const existingFirebase = syncService.getFirebaseConfig();
  const [fbUrl, setFbUrl] = useState(existingFirebase?.databaseURL || '');
  const [fbApiKey, setFbApiKey] = useState(existingFirebase?.apiKey || '');
  const [fbProjectId, setFbProjectId] = useState(existingFirebase?.projectId || '');
  const [fbMsg, setFbMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const isFirebaseConnected = syncService.getIsFirebaseConnected();

  // On mount, subscribe to key status & check server
  useEffect(() => {
    const unsub = geminiKeyService.subscribe(setKeyStatus);
    geminiKeyService.checkServerStatus().then(({ hasKey, maskedKey }) => {
      if (hasKey && maskedKey) setServerMasked(maskedKey);
    });
    return unsub;
  }, []);

  // ── Gemini handlers ────────────────────────────────────────────────────────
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
      setGeminiMsg({ type: 'success', text: 'Đã lưu & xác thực Gemini API Key thành công! Tất cả tính năng AI sẵn sàng.' });
      setServerMasked(geminiKey.slice(0, 8) + '...' + geminiKey.slice(-4));
      setGeminiKey('');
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
    setGeminiMsg({ type: 'success', text: 'Đã xoá API Key khỏi thiết bị. (Key trên server .env vẫn còn cho đến khi server khởi động lại)' });
  };

  // ── Firebase handlers ──────────────────────────────────────────────────────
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
      projectId: fbProjectId.trim() || undefined,
    };

    const success = syncService.initializeFirebase(config);
    if (success) {
      vibrateSuccess();
      setFbMsg({ type: 'success', text: 'Đã kết nối Firebase! Cấu hình được lưu và sẽ tự động khôi phục sau khi tải lại trang.' });
    } else {
      vibrateError();
      setFbMsg({ type: 'error', text: 'Không thể kết nối. Kiểm tra lại URL Firebase RTDB.' });
    }
  };

  const handleDisconnectFirebase = () => {
    soundFx.playClick();
    vibrateTap();
    syncService.disconnectFirebase();
    setFbUrl('');
    setFbApiKey('');
    setFbProjectId('');
    setFbMsg({ type: 'success', text: 'Đã ngắt kết nối Firebase.' });
  };

  const geminiStatusBadge = (() => {
    if (keyStatus === 'valid' || serverMasked) {
      return { color: 'text-emerald-300', dot: 'bg-emerald-400', label: 'Đã cấu hình' };
    }
    if (keyStatus === 'invalid') {
      return { color: 'text-rose-300', dot: 'bg-rose-400', label: 'Key không hợp lệ' };
    }
    return { color: 'text-amber-300', dot: 'bg-amber-400', label: 'Chưa cấu hình' };
  })();

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="lg"
      zIndexClass="z-[9999999]"
      title="Cấu hình API Key & Kết nối"
      subtitle="Gemini AI · Firebase RTDB · Lưu trữ bền vững"
      icon={
        <div className="w-9 h-9 rounded-[6px] bg-theme-accent/15 border border-theme-accent/35 flex items-center justify-center text-theme-accent">
          <Key className="w-4 h-4" />
        </div>
      }
      bodyClassName="!p-0 flex flex-col"
    >
      {/* Tabs */}
      <div className="flex border-b border-white/10 bg-white/[0.02] shrink-0">
        {(['GEMINI', 'FIREBASE'] as ActiveTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              vibrateTap();
              setActiveTab(tab);
            }}
            className={`flex-1 py-3 text-xs font-sans font-semibold flex items-center justify-center gap-2 transition border-b-2 cursor-pointer ${
              activeTab === tab
                ? 'border-theme-accent text-theme-accent bg-theme-accent/8'
                : 'border-transparent text-[#B6A6D8] hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            {tab === 'GEMINI' ? <Sparkles className="w-3.5 h-3.5" /> : <Database className="w-3.5 h-3.5" />}
            {tab === 'GEMINI' ? 'Gemini AI API Key' : 'Firebase RTDB'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="overflow-y-auto flex-1 px-4 sm:px-5 py-4 space-y-4">
        {/* ── GEMINI TAB ── */}
        {activeTab === 'GEMINI' && (
          <>
            {/* Status bar */}
            <div className="p-3 rounded-[4px] bg-[#1E093D]/80 border border-white/12 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-[2px] shrink-0 ${geminiStatusBadge.dot}`} />
                <span className={`font-semibold font-sans ${geminiStatusBadge.color}`}>{geminiStatusBadge.label}</span>
                {serverMasked && (
                  <span className="font-mono tabular-nums text-[#B6A6D8] text-[11px]">({serverMasked})</span>
                )}
              </div>
              {(keyStatus === 'valid' || serverMasked) && (
                <button
                  type="button"
                  onClick={handleClearGemini}
                  className="text-rose-300 hover:text-rose-200 font-sans text-[11px] font-semibold cursor-pointer"
                >
                  Xoá key cục bộ
                </button>
              )}
            </div>

            {/* Info box */}
            <div className="flex gap-2.5 p-3 rounded-[4px] bg-sky-500/10 border border-sky-400/25 text-xs text-sky-200 font-sans">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-300" />
              <div className="space-y-1 leading-relaxed">
                <p>
                  Key Gemini AI miễn phí từ <strong>Google AI Studio</strong> và được lưu vào file{' '}
                  <code className="bg-sky-500/20 px-1 py-0.5 rounded-[3px] font-mono text-[11px]">.env</code> trên máy chủ.
                  Key sẽ tồn tại qua các lần khởi động lại server.
                </p>
                <p className="text-sky-300/80 text-[11px]">
                  Lưu ý: Mỗi lần nhập key sẽ được xác thực thật sự với Gemini API trước khi lưu.
                </p>
              </div>
            </div>

            {/* Status message */}
            {geminiMsg && (
              <div
                className={`p-3 rounded-[4px] text-xs font-sans flex items-start gap-2 border ${
                  geminiMsg.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                }`}
              >
                {geminiMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{geminiMsg.text}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSaveGemini} className="space-y-3.5 font-sans">
              <div>
                <label className="block text-xs font-medium text-[#E5DBF7] mb-1.5">
                  Gemini API Key <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={geminiKey}
                    onChange={(e) => setGeminiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    autoComplete="off"
                    className="w-full fluent-input px-3.5 py-2.5 pr-10 text-xs font-mono placeholder-white/30"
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
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 fluent-btn-secondary flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-sans font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Lấy key miễn phí
                </a>
                <button
                  type="submit"
                  disabled={geminiLoading}
                  className="flex-1 fluent-btn-primary px-4 py-2.5 text-xs font-sans font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {geminiLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Đang xác thực...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" /> Lưu & Xác thực
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        )}

        {/* ── FIREBASE TAB ── */}
        {activeTab === 'FIREBASE' && (
          <>
            {/* Status */}
            <div className="p-3 rounded-[4px] bg-[#1E093D]/80 border border-white/12 flex items-center justify-between text-xs font-sans">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-[2px] shrink-0 ${isFirebaseConnected ? 'bg-emerald-400' : 'bg-white/30'}`} />
                <span className="font-medium text-[#E5DBF7]">
                  {isFirebaseConnected
                    ? 'Đã kết nối Firebase RTDB Cloud'
                    : 'Chế độ Cục bộ / Đa Tab (Không cần cài đặt)'}
                </span>
              </div>
              {isFirebaseConnected && (
                <button
                  type="button"
                  onClick={handleDisconnectFirebase}
                  className="text-rose-300 hover:text-rose-200 font-sans text-[11px] font-semibold cursor-pointer"
                >
                  Ngắt kết nối
                </button>
              )}
            </div>

            {/* Status message */}
            {fbMsg && (
              <div
                className={`p-3 rounded-[4px] text-xs font-sans flex items-start gap-2 border ${
                  fbMsg.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                }`}
              >
                {fbMsg.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{fbMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleSaveFirebase} className="space-y-3.5 text-xs font-sans">
              <div>
                <label className="block font-medium text-[#E5DBF7] mb-1">
                  Firebase Database URL <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="https://bti2026-default-rtdb.asia-southeast1.firebasedatabase.app"
                  value={fbUrl}
                  onChange={(e) => setFbUrl(e.target.value)}
                  className="w-full fluent-input px-3.5 py-2.5 text-xs font-mono placeholder-white/30"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#E5DBF7] mb-1">API Key (Tùy chọn)</label>
                  <input
                    type="text"
                    placeholder="AIzaSy..."
                    value={fbApiKey}
                    onChange={(e) => setFbApiKey(e.target.value)}
                    className="w-full fluent-input px-3.5 py-2.5 text-xs font-mono placeholder-white/30"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#E5DBF7] mb-1">Project ID (Tùy chọn)</label>
                  <input
                    type="text"
                    placeholder="beyond-the-internet-2026"
                    value={fbProjectId}
                    onChange={(e) => setFbProjectId(e.target.value)}
                    className="w-full fluent-input px-3.5 py-2.5 text-xs font-mono placeholder-white/30"
                  />
                </div>
              </div>

              <div className="pt-1 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="fluent-btn-secondary px-4 py-2 text-xs font-sans font-semibold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="fluent-btn-primary px-5 py-2 text-xs font-sans font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Lưu & Kết nối
                </button>
              </div>
            </form>

            {/* Firebase Rules hint */}
            <div className="pt-3 border-t border-white/10 text-[11px] text-[#B6A6D8] font-sans">
              <p className="font-semibold text-[#E5DBF7] mb-1.5">Gợi ý Firebase Rules (Phát sóng công khai):</p>
              <pre className="bg-[#0D0420] p-2.5 rounded-[4px] border border-white/10 font-mono text-[10px] text-emerald-300 overflow-x-auto">{`{
  "rules": {
    "game_state": { ".read": true, ".write": true },
    "responses":  { ".read": true, ".write": true },
    "presence":   { ".read": true, ".write": true }
  }
}`}</pre>
            </div>
          </>
        )}
      </div>
    </ResponsiveModal>
  );
};
