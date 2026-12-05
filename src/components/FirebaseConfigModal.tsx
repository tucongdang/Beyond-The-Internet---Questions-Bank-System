import React, { useState } from 'react';
import { FirebaseConfig } from '../types';
import { syncService } from '../services/syncService';
import { Database, CheckCircle2, AlertTriangle, Save } from 'lucide-react';
import { soundFx } from '../services/audioEffects';
import { vibrateSubmit, vibrateSuccess, vibrateError, vibrateTap } from '../utils/hapticUtils';
import { ResponsiveModal } from './ui/ResponsiveModal';

interface FirebaseConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  isConnected: boolean;
}

export const FirebaseConfigModal: React.FC<FirebaseConfigModalProps> = ({
  isOpen,
  onClose,
  isConnected,
}) => {
  const existingConfig = syncService.getFirebaseConfig();
  const [databaseURL, setDatabaseURL] = useState(existingConfig?.databaseURL || '');
  const [apiKey, setApiKey] = useState(existingConfig?.apiKey || '');
  const [projectId, setProjectId] = useState(existingConfig?.projectId || '');
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!databaseURL.trim()) {
      vibrateError();
      setStatusMsg({ type: 'error', text: 'Vui lòng nhập Firebase Database URL (https://...firebaseio.com)' });
      return;
    }

    soundFx.playClick();
    vibrateSubmit();
    const config: FirebaseConfig = {
      databaseURL: databaseURL.trim(),
      apiKey: apiKey.trim() || undefined,
      projectId: projectId.trim() || undefined,
    };

    const success = syncService.initializeFirebase(config);
    if (success) {
      vibrateSuccess();
      setStatusMsg({ type: 'success', text: 'Đã kết nối thành công tới Firebase Realtime Database!' });
      setTimeout(() => {
        onClose();
      }, 1000);
    } else {
      vibrateError();
      setStatusMsg({ type: 'error', text: 'Không thể kết nối. Vui lòng kiểm tra lại URL định dạng Firebase RTDB.' });
    }
  };

  const handleDisconnect = () => {
    soundFx.playClick();
    vibrateTap();
    syncService.disconnectFirebase();
    setDatabaseURL('');
    setApiKey('');
    setProjectId('');
    setStatusMsg({ type: 'success', text: 'Đã ngắt kết nối Firebase. Đang dùng chế độ Đồng bộ Realtime Cục bộ / Đa tab.' });
  };

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="lg"
      zIndexClass="z-[9999999]"
      title="Cấu hình Firebase Realtime Database"
      subtitle="Node Cluster Sync · Sân khấu & Đa thiết bị"
      icon={
        <div className="w-9 h-9 rounded-[6px] bg-sky-500/15 text-sky-300 flex items-center justify-center border border-sky-400/35">
          <Database className="w-4 h-4" />
        </div>
      }
      bodyClassName="space-y-4 font-sans"
    >
      {/* Current status bar */}
      <div className="p-3 rounded-[4px] bg-[#1E093D]/80 border border-white/12 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-[2px] shrink-0 ${
              isConnected ? 'bg-emerald-400' : 'bg-white/30'
            }`}
          />
          <span className="font-medium text-[#E5DBF7]">
            {isConnected
              ? 'Đã kết nối trực tiếp Firebase RTDB Cloud'
              : 'Chế độ Cục bộ & Broadcast Sync Đa Tab (Không cần cài đặt)'}
          </span>
        </div>
        {isConnected && (
          <button
            type="button"
            onClick={handleDisconnect}
            className="text-rose-300 hover:text-rose-200 font-sans text-xs font-semibold cursor-pointer"
          >
            Ngắt kết nối
          </button>
        )}
      </div>

      {statusMsg && (
        <div
          className={`p-3 rounded-[4px] text-xs flex items-center gap-2 border ${
            statusMsg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-3.5 text-xs">
        <div>
          <label
            htmlFor="input-firebase-url"
            className="block font-medium text-[#E5DBF7] mb-1"
          >
            Firebase Database URL <span className="text-rose-400">*</span>
          </label>
          <input
            id="input-firebase-url"
            type="text"
            placeholder="https://bti2026-default-rtdb.asia-southeast1.firebasedatabase.app"
            value={databaseURL}
            onChange={(e) => setDatabaseURL(e.target.value)}
            className="w-full fluent-input px-3.5 py-2.5 text-xs font-mono placeholder-white/30"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="input-firebase-apikey"
              className="block font-medium text-[#E5DBF7] mb-1"
            >
              API Key (Tùy chọn)
            </label>
            <input
              id="input-firebase-apikey"
              type="text"
              placeholder="AIzaSy..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full fluent-input px-3.5 py-2.5 text-xs font-mono placeholder-white/30"
            />
          </div>
          <div>
            <label
              htmlFor="input-firebase-projectid"
              className="block font-medium text-[#E5DBF7] mb-1"
            >
              Project ID (Tùy chọn)
            </label>
            <input
              id="input-firebase-projectid"
              type="text"
              placeholder="beyond-the-internet-2026"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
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
            id="btn-save-firebase-config"
            type="submit"
            className="fluent-btn-primary px-5 py-2 text-xs font-sans font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" /> Lưu &amp; Kết nối
          </button>
        </div>
      </form>

      <div className="pt-3 border-t border-white/10 text-[11px] text-[#B6A6D8]">
        <p className="font-semibold text-[#E5DBF7] mb-1.5">
          Gợi ý bảo mật Firebase Rules (Công khai đọc/ghi trong giờ phát sóng):
        </p>
        <pre className="bg-[#0D0420] p-2.5 rounded-[4px] border border-white/10 font-mono text-[10px] text-emerald-300 overflow-x-auto">
{`{
  "rules": {
    "game_state": { ".read": true, ".write": true },
    "responses": { ".read": true, ".write": true },
    "presence": { ".read": true, ".write": true }
  }
}`}
        </pre>
      </div>
    </ResponsiveModal>
  );
};
