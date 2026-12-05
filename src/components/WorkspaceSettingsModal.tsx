import React, { useState, useEffect } from 'react';
import {
  Palette,
  Check,
  Settings,
  Contrast,
  Type,
  ChevronRight,
  Database,
  CheckCircle2,
  HardDriveDownload
} from 'lucide-react';
import { AccentTheme, THEMES, getAccentTheme, setAccentTheme, getWorkspaceHighContrast, setWorkspaceHighContrast } from '../utils/themeManager';
import { getActiveFont, PRESET_FONTS, applyPresetFont, ActiveFontState } from '../utils/fontManager';
import { questionBankManager } from '../services/questionBankManager';
import { INITIAL_QUESTION_BANK } from '../data/questionBank';
import { soundFx } from '../services/audioEffects';
import { vibrateTap, vibrateSuccess } from '../utils/hapticUtils';
import { ResponsiveModal } from './ui/ResponsiveModal';

interface WorkspaceSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenFontModal?: () => void;
}

export const WorkspaceSettingsModal: React.FC<WorkspaceSettingsModalProps> = ({
  isOpen,
  onClose,
  onOpenFontModal
}) => {
  const [accentTheme, setAccentThemeState] = useState<AccentTheme>(getAccentTheme());
  const [isHighContrast, setIsHighContrast] = useState<boolean>(getWorkspaceHighContrast());
  const [activeFont, setActiveFont] = useState<ActiveFontState>(() => getActiveFont());
  const [questionCount, setQuestionCount] = useState<number>(() => {
    try {
      const q = questionBankManager.getQuestions();
      return q && q.length > 0 ? q.length : INITIAL_QUESTION_BANK.length;
    } catch {
      return INITIAL_QUESTION_BANK.length;
    }
  });
  const [backupStatus, setBackupStatus] = useState<{
    status: 'idle' | 'exporting' | 'success';
    message?: string;
  }>({ status: 'idle' });

  useEffect(() => {
    if (!isOpen) return;
    const handleThemeChange = () => setAccentThemeState(getAccentTheme());
    window.addEventListener('themechange', handleThemeChange);

    const handleHcChange = () => setIsHighContrast(getWorkspaceHighContrast());
    window.addEventListener('wshc_change', handleHcChange);

    const handleFontChange = () => setActiveFont(getActiveFont());
    window.addEventListener('fontchange', handleFontChange);

    // Update question count on open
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
    };
  }, [isOpen]);

  const handleSetTheme = (t: AccentTheme) => {
    setAccentThemeState(t);
    setAccentTheme(t);
    soundFx.playClick();
    vibrateTap();
  };

  const handleToggleHighContrast = () => {
    const next = !isHighContrast;
    setWorkspaceHighContrast(next);
    soundFx.playClick();
    vibrateTap();
  };

  const handleBackupQuestionBank = () => {
    try {
      setBackupStatus({ status: 'exporting' });
      soundFx.playClick();
      vibrateTap();

      // Retrieve all questions
      let questions = questionBankManager.getQuestions();
      if (!questions || questions.length === 0) {
        questions = [...INITIAL_QUESTION_BANK];
      }

      // Create backup JSON with formatted indentation
      const jsonString = JSON.stringify(questions, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      
      const now = new Date();
      const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
      const fileName = `BTI2026_NganHangCauHoi_Backup_${dateStr}.json`;

      const downloadAnchor = document.createElement('a');
      downloadAnchor.href = url;
      downloadAnchor.download = fileName;
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      URL.revokeObjectURL(url);

      soundFx.playSuccess();
      vibrateSuccess();

      setBackupStatus({ 
        status: 'success', 
        message: `Đã sao lưu ${questions.length} câu hỏi vào tệp "${fileName}"!` 
      });

      setTimeout(() => {
        setBackupStatus({ status: 'idle' });
      }, 5000);
    } catch (err) {
      setBackupStatus({ 
        status: 'idle' 
      });
      console.error('Lỗi khi sao lưu dữ liệu:', err);
    }
  };

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="md"
      zIndexClass="z-[9999999]"
      title="Cài Đặt Không Gian Làm Việc"
      subtitle="Tùy chỉnh chủ đề, phông chữ & sao lưu dữ liệu"
      icon={
        <div className="w-8 h-8 rounded-[4px] bg-theme-accent/20 text-theme-accent flex items-center justify-center border border-theme-accent/30">
          <Settings className="w-4 h-4" />
        </div>
      }
      bodyClassName="space-y-4 font-sans"
    >
      {/* Theme Color */}
      <div className="p-4 rounded-[4px] bg-white/[0.04] border border-white/12 space-y-3">
        <div className="flex items-center gap-2.5">
          <Palette className="w-4 h-4 text-theme-accent" />
          <h4 className="text-xs font-bold text-white font-sans">
            Màu Chủ Đạo Giao Diện
          </h4>
        </div>
        <p className="text-[11px] text-[#B6A6D8]/80 font-sans">
          Tùy chỉnh màu sắc điểm nhấn của ứng dụng theo sở thích cá nhân. Áp dụng ngay lập tức.
        </p>
        <div className="flex items-center gap-3 pt-1">
          {Object.entries(THEMES).map(([key, themeObj]) => (
            <button
              key={key}
              type="button"
              onClick={() => handleSetTheme(key as AccentTheme)}
              className={`relative w-8 h-8 rounded-[4px] border-2 transition-all cursor-pointer flex items-center justify-center ${
                accentTheme === key
                  ? 'border-white scale-110 shadow-[0_0_10px_rgba(255,255,255,0.3)]'
                  : 'border-transparent hover:scale-105'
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

      {/* System Typography & Custom Font Upload */}
      <div className="p-4 rounded-[4px] bg-white/[0.04] border border-white/12 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Type className="w-4 h-4 text-theme-accent shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-white font-sans">
                Phông Chữ Hệ Thống
              </h4>
              <p className="text-[11px] text-[#B6A6D8]/80 font-sans">
                Áp dụng cho toàn bộ văn bản, đề thi và trang in ấn.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-sans font-semibold text-theme-accent shrink-0">
            {activeFont.fontName}
          </span>
        </div>

        {/* Quick Switch Presets */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {PRESET_FONTS.slice(0, 4).map((p) => {
            const isSelected = activeFont.mode === 'preset' && activeFont.presetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={async () => {
                  vibrateTap();
                  soundFx.playClick();
                  await applyPresetFont(p.id);
                }}
                className={`px-2.5 py-1.5 rounded-[4px] text-[11px] font-sans border transition cursor-pointer ${
                  isSelected
                    ? 'bg-theme-accent text-[#190839] border-theme-accent font-bold'
                    : 'bg-[#0D0420]/50 text-[#E5DBF7] border-white/12 hover:border-white/30 hover:text-white'
                }`}
              >
                {p.name}
              </button>
            );
          })}
        </div>

        {/* Button to open full Font Manager Modal */}
        {onOpenFontModal && (
          <button
            type="button"
            onClick={() => {
              vibrateTap();
              soundFx.playClick();
              onOpenFontModal();
            }}
            className="w-full fluent-btn-secondary mt-2 py-2 px-3 rounded-[4px] text-xs font-sans font-semibold text-white flex items-center justify-between transition cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Type className="w-3.5 h-3.5 text-theme-accent" />
              <span>Tải lên font riêng (.ttf/.otf/.woff) hoặc đổi font</span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-theme-accent" />
          </button>
        )}
      </div>

      {/* High Contrast Mode */}
      <div className="p-4 rounded-[4px] bg-white/[0.04] border border-white/12">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Contrast className="w-4 h-4 text-amber-300 shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-white font-sans">
                Chế Độ Tương Phản Cao
              </h4>
              <p className="text-[11px] text-[#B6A6D8]/80 font-sans">
                Nền đen tối ưu giúp văn bản rõ nét, hỗ trợ thị lực.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleHighContrast}
            className={`w-11 h-6 flex shrink-0 items-center rounded-[4px] p-1 transition duration-200 cursor-pointer border ${
              isHighContrast
                ? 'bg-amber-500 border-amber-300/60 justify-end'
                : 'bg-white/15 border-white/15 justify-start'
            }`}
            title={isHighContrast ? 'Tắt tương phản cao' : 'Bật tương phản cao'}
            aria-label={isHighContrast ? 'Tắt tương phản cao' : 'Bật tương phản cao'}
          >
            <div className="w-4 h-4 rounded-[2px] bg-white shadow-sm" />
          </button>
        </div>
      </div>

      {/* Backup Question Bank */}
      <div className="p-4 rounded-[4px] bg-[#1E093D]/80 border border-theme-accent/25 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[4px] bg-theme-accent/15 border border-theme-accent/35 flex items-center justify-center text-theme-accent shrink-0">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-white font-sans">
                Sao Lưu Ngân Hàng Đề
              </h4>
              <span className="text-xs text-theme-accent font-mono tabular-nums font-semibold">
                · {questionCount} câu
              </span>
            </div>
            <p className="text-[11px] text-[#B6A6D8]/85 font-sans">
              Xuất toàn bộ ngân hàng câu hỏi thành tệp JSON lưu về máy tính.
            </p>
          </div>
        </div>

        {backupStatus.status === 'success' && backupStatus.message && (
          <div className="p-2.5 rounded-[4px] bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 text-xs flex items-center gap-2 animate-fadeIn font-sans">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="leading-tight">{backupStatus.message}</span>
          </div>
        )}

        <div className="pt-1 flex items-center gap-2">
          <button
            id="btn-backup-question-bank"
            type="button"
            onClick={handleBackupQuestionBank}
            disabled={backupStatus.status === 'exporting'}
            className="fluent-btn-primary flex-1 py-2.5 px-4 rounded-[4px] text-xs font-sans font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            title="Tải xuống tệp JSON sao lưu toàn bộ ngân hàng câu hỏi về máy cá nhân"
          >
            <HardDriveDownload className="w-4 h-4" />
            <span>Sao lưu dữ liệu (.JSON)</span>
          </button>
        </div>
      </div>
    </ResponsiveModal>
  );
};
