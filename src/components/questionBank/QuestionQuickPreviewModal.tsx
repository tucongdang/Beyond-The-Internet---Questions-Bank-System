import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Clock,
  CheckCircle2,
  XCircle,
  Info,
  BookOpen,
  Scale,
  RefreshCw,
  Eye,
  Key,
  Send,
  Layers,
  FileText,
  ShieldCheck,
  Shuffle,
  Activity,
  Radio,
  Stamp
} from 'lucide-react';
import { QuestionItem } from '../../types';
import { soundFx } from '../../services/audioEffects';
import {
  vibrateTap,
  vibrateSelection,
  vibrateSubmit,
  vibrateCorrect,
  vibrateWrong,
  vibrateCountdownCritical
} from '../../utils/hapticUtils';
import { confetti } from '../../utils/confetti';
import { DIGITAL_COMPETENCY_DOMAINS } from '../../data/digitalCompetencyData';
import { DifficultyBadgeAndMeter } from './DifficultyBadgeAndMeter';
import { QuestionHistoryPdfReportModal } from './QuestionHistoryPdfReportModal';

export interface QuestionQuickPreviewPanelProps {
  isActive: boolean;
  onClose?: () => void;
  question: QuestionItem | null;
  onEdit?: (question: QuestionItem) => void;
  onQuickReview?: (question: QuestionItem) => void;
  onOpenVariantsTab?: () => void;
  onOpenIrtAudit?: () => void;
  onOpenTierApproval?: () => void;
}

export const QuestionQuickPreviewPanel: React.FC<QuestionQuickPreviewPanelProps> = ({
  isActive,
  onClose: _onClose,
  question,
  onEdit: _onEdit,
  onQuickReview,
  onOpenVariantsTab,
  onOpenIrtAudit,
  onOpenTierApproval
}) => {
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showPdfReportModal, setShowPdfReportModal] = useState<boolean>(false);

  // Inline AI Voice Reader state (replaces nested AiVoiceReaderModal)
  const [showVoiceBar, setShowVoiceBar] = useState<boolean>(false);
  const [isVoicePlaying, setIsVoicePlaying] = useState<boolean>(false);
  const [voiceSpeed, setVoiceSpeed] = useState<number>(1.0);
  const [voicePitch, setVoicePitch] = useState<number>(1.0);
  const synthRef = useRef<SpeechSynthesis | null>(null);

  // Inspector panel toggle (default to open on desktop)
  const [showInspector, setShowInspector] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 1024;
    }
    return true;
  });

  // Timer simulation state
  const defaultTimeLimit = question?.time_limit || 15;
  const [customTimeLimit, setCustomTimeLimit] = useState<number>(defaultTimeLimit);
  const [timeLeft, setTimeLeft] = useState<number>(defaultTimeLimit);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isTimeUp, setIsTimeUp] = useState<boolean>(false);

  // Interaction & verification testing state
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [shortAnswerInput, setShortAnswerInput] = useState<string>('');
  const [tfSelections, setTfSelections] = useState<Record<string, 'DUNG' | 'SAI'>>({});
  const [sequenceSelections, setSequenceSelections] = useState<string[]>([]);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [submissionTimestamp, setSubmissionTimestamp] = useState<number | null>(null);

  // Answer reveal state
  const [isRevealed, setIsRevealed] = useState<boolean>(false);

  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }
    return () => {
      synthRef.current?.cancel();
    };
  }, []);

  // Sync state when question changes
  useEffect(() => {
    synthRef.current?.cancel();
    setIsVoicePlaying(false);
    if (!question) return;
    const limit = question.time_limit || 15;
    setCustomTimeLimit(limit);
    setTimeLeft(limit);
    setIsRunning(false);
    setIsTimeUp(false);
    setSelectedOption('');
    setShortAnswerInput('');
    setTfSelections({});
    setSequenceSelections([]);
    setIsSubmitted(false);
    setSubmissionTimestamp(null);
    setIsRevealed(false);
  }, [question, isActive]);

  const handleToggleVoicePlay = () => {
    if (!synthRef.current || !question) return;
    vibrateTap();
    if (soundEnabled) soundFx.playClick();

    if (isVoicePlaying) {
      synthRef.current.cancel();
      setIsVoicePlaying(false);
      return;
    }

    synthRef.current.cancel();
    const parts = [
      `Câu hỏi khảo thí BTI 2026. ${question.question_text}.`,
      question.options?.A ? `Phương án A: ${question.options.A}.` : '',
      question.options?.B ? `Phương án B: ${question.options.B}.` : '',
      question.options?.C ? `Phương án C: ${question.options.C}.` : '',
      question.options?.D ? `Phương án D: ${question.options.D}.` : '',
      question.correct_key ? `Đáp án chính xác là ${question.correct_key}.` : '',
      question.explanation ? `Giải thích: ${question.explanation}.` : ''
    ]
      .filter(Boolean)
      .join(' ');

    const utterance = new SpeechSynthesisUtterance(parts);
    utterance.lang = 'vi-VN';
    utterance.rate = voiceSpeed;
    utterance.pitch = voicePitch;
    const viVoice = synthRef.current
      .getVoices()
      .find((v) => v.lang.includes('vi') || v.lang.includes('VN'));
    if (viVoice) utterance.voice = viVoice;
    utterance.onstart = () => setIsVoicePlaying(true);
    utterance.onend = () => setIsVoicePlaying(false);
    utterance.onerror = () => setIsVoicePlaying(false);
    synthRef.current.speak(utterance);
  };

  const handleStopVoice = () => {
    synthRef.current?.cancel();
    setIsVoicePlaying(false);
    vibrateTap();
  };

  // Handle countdown interval
  useEffect(() => {
    if (!isRunning) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setIsRunning(false);
          setIsTimeUp(true);
          if (soundEnabled) soundFx.playLock();
          vibrateCountdownCritical();
          return 0;
        }

        const next = prev - 1;
        if (soundEnabled) soundFx.playTick(next <= 3);
        if (next <= 3) vibrateCountdownCritical();
        return next;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, soundEnabled]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isActive || !question) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleToggleTimer();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleResetTimer();
      } else if (
        ['1', '2', '3', '4'].includes(e.key) &&
        (question?.round_type === 'MULTIPLE_CHOICE' || !question?.round_type)
      ) {
        const map: Record<string, string> = { '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
        handleSelectOption(map[e.key]);
      } else if (
        ['a', 'b', 'c', 'd'].includes(e.key.toLowerCase()) &&
        (question?.round_type === 'MULTIPLE_CHOICE' || !question?.round_type)
      ) {
        handleSelectOption(e.key.toUpperCase());
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, isRunning, isTimeUp, isSubmitted, isRevealed, question]);

  // Ergonomics reading evaluation
  const totalWords = useMemo(() => {
    if (!question) return 0;
    const qText = question.question_text || '';
    const optText = Object.values(question.options || {}).join(' ');
    const all = `${qText} ${optText}`.trim();
    return all.split(/\s+/).filter(Boolean).length;
  }, [question]);

  const estimatedReadTimeSec = Math.max(2, Math.round(totalWords / 3.3));
  const isTimeTight = customTimeLimit < estimatedReadTimeSec;

  const pointsAtStake =
    question?.points ||
    (question?.round_format === 'VE_DICH_30'
      ? 30
      : question?.round_format === 'VE_DICH_20'
        ? 20
        : question?.round_format === 'TANG_TOC'
          ? 40
          : 10);

  const handleToggleTimer = () => {
    vibrateTap();
    if (soundEnabled) soundFx.playClick();
    if (isTimeUp) {
      handleResetTimer();
      setIsRunning(true);
    } else {
      setIsRunning((prev) => !prev);
    }
  };

  const handleResetTimer = (newLimit?: number) => {
    vibrateTap();
    if (soundEnabled) soundFx.playClick();
    const limit = newLimit !== undefined ? newLimit : customTimeLimit;
    if (newLimit !== undefined) {
      setCustomTimeLimit(limit);
    }
    setTimeLeft(limit);
    setIsRunning(false);
    setIsTimeUp(false);
    setIsSubmitted(false);
    setSubmissionTimestamp(null);
    setIsRevealed(false);
    setSelectedOption('');
    setShortAnswerInput('');
    setTfSelections({});
    setSequenceSelections([]);
  };

  const handleSelectOption = (key: string) => {
    if (isSubmitted || isTimeUp || isRevealed) return;
    vibrateSelection();
    if (soundEnabled) soundFx.playClick();
    setSelectedOption(key);
  };

  const handleSubmitAnswer = () => {
    if (isSubmitted || isTimeUp) return;
    vibrateSubmit();
    if (soundEnabled) soundFx.playClick();
    setIsSubmitted(true);
    setSubmissionTimestamp(customTimeLimit - timeLeft);
  };

  const handleRevealAnswer = () => {
    vibrateTap();
    setIsRevealed(true);

    let isCorrect = false;
    if (question?.round_type === 'MULTIPLE_CHOICE' || !question?.round_type) {
      const correctKey = (question?.correct_key || '').trim().toUpperCase();
      isCorrect = selectedOption.trim().toUpperCase() === correctKey;
    } else if (question?.round_type === 'SHORT_ANSWER' || question?.round_type === 'FILL_IN_BLANK') {
      const correctKey = (question?.correct_key || '').trim().toLowerCase();
      const contestantInput = shortAnswerInput.trim().toLowerCase();
      isCorrect =
        contestantInput.length > 0 && (contestantInput === correctKey || correctKey.includes(contestantInput));
    } else if (question?.round_type === 'TRUE_FALSE_4') {
      const correctKey = question?.correct_key || '';
      let correctMatches = 0;
      ['a', 'b', 'c', 'd'].forEach((letter) => {
        const regex = new RegExp(`${letter}\\s*:\\s*([ĐSđsTFtf])`, 'i');
        const m = correctKey.match(regex);
        if (m) {
          const expected = m[1].toUpperCase() === 'Đ' || m[1].toUpperCase() === 'T' ? 'DUNG' : 'SAI';
          if (tfSelections[letter] === expected) correctMatches++;
        }
      });
      isCorrect = correctMatches === 4;
    }

    if (isCorrect) {
      if (soundEnabled) soundFx.playReveal(true);
      vibrateCorrect();
      confetti({ particleCount: 60, spread: 55, origin: { y: 0.6 } });
    } else {
      if (soundEnabled) soundFx.playReveal(false);
      vibrateWrong();
    }
  };

  const handleToggleTf = (itemKey: string, val: 'DUNG' | 'SAI') => {
    if (isSubmitted || isTimeUp || isRevealed) return;
    vibrateSelection();
    if (soundEnabled) soundFx.playClick();
    setTfSelections((prev) => ({
      ...prev,
      [itemKey]: prev[itemKey] === val ? (undefined as any) : val
    }));
  };

  const handleToggleSequenceItem = (key: string) => {
    if (isSubmitted || isTimeUp || isRevealed) return;
    vibrateSelection();
    if (soundEnabled) soundFx.playClick();
    setSequenceSelections((prev) => {
      if (prev.includes(key)) {
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  };

  const tfCalculatedScore = useMemo(() => {
    if (!question || question.round_type !== 'TRUE_FALSE_4') return null;
    const correctKey = question.correct_key || '';
    let matches = 0;
    ['a', 'b', 'c', 'd'].forEach((letter) => {
      const regex = new RegExp(`${letter}\\s*:\\s*([ĐSđsTFtf])`, 'i');
      const m = correctKey.match(regex);
      if (m) {
        const expected = m[1].toUpperCase() === 'Đ' || m[1].toUpperCase() === 'T' ? 'DUNG' : 'SAI';
        if (tfSelections[letter] === expected) matches++;
      }
    });

    let points = 0;
    if (matches === 1) points = 0.1;
    else if (matches === 2) points = 0.25;
    else if (matches === 3) points = 0.5;
    else if (matches === 4) points = 1.0;

    return { matches, points };
  }, [question, tfSelections]);

  if (!question) return null;

  const correctOptionLetter = (question.correct_key || '').trim().toUpperCase();
  const isVcnv = Boolean(question.round_type === 'VCNV' || 'clue1' in (question.options || {}));

  return (
    <div className="flex-1 overflow-y-auto lg:overflow-hidden flex flex-col font-sans">
      {/* SECONDARY STUDIO ACTION BAR */}
      <div className="px-4 py-2 bg-[#160A2A] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) soundFx.playClick();
              vibrateTap();
            }}
            className={`p-1.5 rounded-[4px] border transition cursor-pointer ${
              soundEnabled
                ? 'bg-theme-accent/15 border-theme-accent/30 text-theme-accent'
                : 'bg-white/[0.04] border-white/10 text-[#B6A6D8]'
            }`}
            title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowInspector((prev) => !prev);
              vibrateTap();
            }}
            className={`px-2.5 py-1.5 rounded-[4px] border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              showInspector
                ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                : 'bg-white/[0.04] border-white/10 text-[#B6A6D8] hover:text-white'
            }`}
            title="Bật/tắt thanh hồ sơ thẩm định & căn cứ pháp lý"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Hồ sơ thẩm định</span>
          </button>

          <button
            type="button"
            onClick={() => {
              vibrateTap();
              soundFx.playClick();
              setShowVoiceBar((prev) => !prev);
            }}
            className={`px-2.5 py-1.5 rounded-[4px] border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0 ${
              showVoiceBar || isVoicePlaying
                ? 'bg-sky-500/15 border-sky-400/40 text-sky-200'
                : 'bg-white/[0.05] hover:bg-white/[0.1] text-sky-200 border-white/12'
            }`}
            title="Phát giọng đọc MC đề thi AI"
          >
            <Radio className="w-3.5 h-3.5 text-sky-300" />
            <span className="hidden sm:inline">Đọc đề AI</span>
          </button>

          {onOpenVariantsTab && (
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                onOpenVariantsTab();
              }}
              className="px-2.5 py-1.5 rounded-[4px] bg-white/[0.05] hover:bg-white/[0.1] text-[#E5DBF7] border border-white/12 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0"
              title="Sinh biến thể mã đề & phân tích phương án nhiễu"
            >
              <Shuffle className="w-3.5 h-3.5 text-theme-accent" />
              <span className="hidden sm:inline">Biến thể</span>
            </button>
          )}

          {onOpenIrtAudit && (
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                onOpenIrtAudit();
              }}
              className="px-2.5 py-1.5 rounded-[4px] bg-white/[0.05] hover:bg-white/[0.1] text-amber-200 border border-white/12 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0"
              title="Phân tích chỉ số P-value, D-index & IRT"
            >
              <Activity className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Khảo thí IRT</span>
            </button>
          )}

          {onOpenTierApproval && (
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                onOpenTierApproval();
              }}
              className="px-2.5 py-1.5 rounded-[4px] bg-white/[0.05] hover:bg-white/[0.1] text-emerald-200 border border-white/12 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0"
              title="Quy trình phản biện & Ký số Hội đồng"
            >
              <Stamp className="w-3.5 h-3.5 text-emerald-300" />
              <span className="hidden sm:inline">Ký số</span>
            </button>
          )}

          <button
            type="button"
            id="btn-quick-preview-export-pdf"
            onClick={() => {
              vibrateTap();
              soundFx.playClick();
              setShowPdfReportModal(true);
            }}
            className="px-2.5 py-1.5 rounded-[4px] bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0"
            title="Xuất báo cáo lịch sử và phiếu thẩm định câu hỏi dạng PDF"
          >
            <FileText className="w-3.5 h-3.5 text-rose-300" />
            <span>PDF</span>
          </button>

          {onQuickReview && (
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                onQuickReview(question);
              }}
              className="px-2.5 py-1.5 rounded-[4px] bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-400/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0"
              title="Review nhanh trạng thái & ghi chú (Lưu Firestore)"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Review nhanh</span>
            </button>
          )}
        </div>
      </div>

      {/* INLINE AI VOICE PLAYER BAR */}
      {showVoiceBar && (
        <div className="px-4 py-2 bg-[#14072B] border-b border-sky-500/25 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleVoicePlay}
              className={`px-3 py-1 rounded-[4px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                isVoicePlaying
                  ? 'bg-amber-400 text-[#190839]'
                  : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
              }`}
            >
              {isVoicePlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" />
                  <span>Tạm dừng MC</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Phát giọng đọc MC (vi-VN)</span>
                </>
              )}
            </button>

            {isVoicePlaying && (
              <button
                type="button"
                onClick={handleStopVoice}
                className="px-2.5 py-1 rounded-[4px] bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/35 text-rose-200 cursor-pointer whitespace-nowrap shrink-0"
              >
                Dừng
              </button>
            )}
          </div>

          <div className="flex items-center gap-4 text-[11px] text-[#B6A6D8]">
            <label className="flex items-center gap-2">
              <span>Tốc độ:</span>
              <input
                type="range"
                min={0.7}
                max={1.5}
                step={0.1}
                value={voiceSpeed}
                onChange={(e) => setVoiceSpeed(parseFloat(e.target.value))}
                className="w-20 accent-sky-400 cursor-pointer"
              />
              <span className="font-mono tabular-nums text-sky-300 font-bold">{voiceSpeed.toFixed(1)}x</span>
            </label>
            <label className="flex items-center gap-2">
              <span>Cao độ:</span>
              <input
                type="range"
                min={0.8}
                max={1.3}
                step={0.1}
                value={voicePitch}
                onChange={(e) => setVoicePitch(parseFloat(e.target.value))}
                className="w-20 accent-sky-400 cursor-pointer"
              />
              <span className="font-mono tabular-nums text-sky-300 font-bold">{voicePitch.toFixed(1)}</span>
            </label>
          </div>
        </div>
      )}

      {/* TIMER & SIMULATION CONTROL BAR */}
      <div className="px-4 py-2.5 bg-[#190839] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleToggleTimer}
            className={`px-3 py-1.5 rounded-[4px] font-semibold flex items-center gap-1.5 transition cursor-pointer text-xs ${
              isRunning
                ? 'bg-amber-400 text-[#190839] hover:bg-amber-300'
                : isTimeUp
                  ? 'bg-rose-600 text-white hover:bg-rose-500'
                  : 'bg-emerald-500 text-[#091812] hover:bg-emerald-400'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Dừng đồng hồ (Space)</span>
              </>
            ) : isTimeUp ? (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Hết giờ (Chạy lại)</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>
                  Bắt đầu đếm (<span className="font-mono tabular-nums">{timeLeft}s</span>)
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleResetTimer()}
            className="fluent-btn-secondary px-2.5 py-1.5 text-xs flex items-center gap-1 cursor-pointer"
            title="Đặt lại đồng hồ về đầu (R)"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset (R)</span>
          </button>

          {/* Quick Timer Presets */}
          <div className="flex items-center gap-1 pl-2 border-l border-white/10 font-mono tabular-nums text-xs">
            <span className="text-[#B6A6D8] font-sans mr-1 hidden sm:inline">Thử thời gian:</span>
            {[5, 10, 15, 20, 30].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => handleResetTimer(sec)}
                className={`px-2 py-0.5 rounded-[3px] transition cursor-pointer ${
                  customTimeLimit === sec
                    ? 'bg-theme-accent text-[#190839] font-bold'
                    : 'bg-white/[0.06] hover:bg-white/[0.12] text-[#B6A6D8]'
                }`}
              >
                {sec}s
              </button>
            ))}
            {question.time_limit && ![5, 10, 15, 20, 30].includes(question.time_limit) && (
              <button
                type="button"
                onClick={() => handleResetTimer(question.time_limit)}
                className={`px-2 py-0.5 rounded-[3px] transition cursor-pointer ${
                  customTimeLimit === question.time_limit
                    ? 'bg-theme-accent text-[#190839] font-bold'
                    : 'bg-white/[0.06] hover:bg-white/[0.12] text-[#B6A6D8]'
                }`}
              >
                Gốc ({question.time_limit}s)
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRevealAnswer}
            disabled={isRevealed}
            className={`px-3 py-1.5 rounded-[4px] font-semibold flex items-center gap-1.5 transition text-xs ${
              isRevealed
                ? 'bg-white/10 text-[#B6A6D8] border border-white/10 cursor-default'
                : 'fluent-btn-primary cursor-pointer'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{isRevealed ? 'Đã công bố đáp án' : 'Chốt & Xem đáp án chuẩn'}</span>
          </button>

          {isRevealed && (
            <button
              type="button"
              onClick={() => {
                handleResetTimer();
                soundFx.playClick();
              }}
              className="fluent-btn-secondary px-2.5 py-1.5 text-amber-300 flex items-center gap-1 text-xs cursor-pointer"
              title="Làm lại từ đầu"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Thử làm lại</span>
            </button>
          )}
        </div>
      </div>

      {/* MAIN BODY AREA: QUESTION PREVIEW + INSPECTOR */}
      <div className="flex-1 lg:overflow-hidden flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-white/10 bg-[#0D0420]/50">
        {/* QUESTION PREVIEW CONTENT */}
        <div className="flex-1 p-4 sm:p-5 space-y-4 lg:overflow-y-auto custom-scrollbar">
          {/* Realtime Timer Progress Header */}
          <div className="p-3.5 rounded-[6px] bg-[#190839] border border-white/12 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-2 py-0.5 rounded-[3px] bg-theme-accent/15 text-theme-accent font-semibold text-xs border border-theme-accent/30 truncate">
                  {question.round_name || 'Vòng thi BTI'}
                </span>
                <span className="text-xs text-[#B6A6D8] font-mono tabular-nums">
                  [{question.id}]
                </span>
              </div>

              <div
                className={`px-3 py-1 rounded-[4px] font-mono tabular-nums text-sm font-bold border flex items-center gap-1.5 transition-all shrink-0 ${
                  timeLeft <= 3
                    ? 'bg-rose-600 text-white border-rose-400'
                    : timeLeft <= 5
                      ? 'bg-amber-400 text-[#190839] border-amber-300'
                      : 'bg-[#0D0420] text-theme-accent border-white/15'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>
                  {timeLeft}s / {customTimeLimit}s
                </span>
              </div>
            </div>

            <div className="w-full h-1.5 bg-[#0D0420] rounded-[2px] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  timeLeft <= 3 ? 'bg-rose-500' : timeLeft <= 5 ? 'bg-amber-400' : 'bg-theme-accent'
                }`}
                style={{ width: `${(timeLeft / customTimeLimit) * 100}%` }}
              />
            </div>
          </div>

          {/* Question Text Box */}
          <div className="p-4 sm:p-5 rounded-[6px] bg-[#190839] border border-white/12 space-y-3">
            <div className="flex items-center justify-between text-xs border-b border-white/10 pb-2">
              <span className="text-theme-accent font-bold">Nội dung câu hỏi</span>
              <span className="text-amber-300 font-bold font-mono tabular-nums">+{pointsAtStake} điểm</span>
            </div>

            <p className="text-base sm:text-lg font-semibold text-white leading-relaxed">
              {question.question_text}
            </p>

            {question.media_type === 'IMAGE' && question.media_url && (
              <div className="mt-3 rounded-[4px] overflow-hidden border border-white/15 max-w-xl mx-auto">
                <img
                  src={question.media_url}
                  alt="Question media"
                  crossOrigin="anonymous"
                  className="w-full max-h-80 object-contain bg-black/50"
                />
              </div>
            )}
          </div>

          {/* INTERACTIVE QUESTION OPTIONS / ANSWERS SECTION */}
          <div className="space-y-3">
            {/* FORMAT 1: MULTIPLE CHOICE */}
            {(question.round_type === 'MULTIPLE_CHOICE' || !question.round_type) && (
              <div className="space-y-2">
                <span className="text-xs text-[#B6A6D8] block">
                  Các phương án trả lời (Nhấp chuột hoặc bấm phím tắt 1-4 / A-D để chọn):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {Object.entries(question.options || {}).map(([key, label]) => {
                    const isSelected = selectedOption === key;
                    const isCorrect = isRevealed && key.toUpperCase() === correctOptionLetter;
                    const isWrongSelection = isRevealed && isSelected && !isCorrect;

                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={isSubmitted || isTimeUp || isRevealed}
                        onClick={() => handleSelectOption(key)}
                        className={`p-3.5 rounded-[6px] border text-left flex items-start gap-3 transition cursor-pointer ${
                          isCorrect
                            ? 'bg-emerald-950/85 border-emerald-400 text-white'
                            : isWrongSelection
                              ? 'bg-rose-950/85 border-rose-400 text-rose-100'
                              : isSelected
                                ? 'bg-theme-accent/20 border-theme-accent text-white'
                                : 'bg-[#190839] hover:bg-[#220B4A] border-white/12 text-[#E5DBF7]'
                        } ${isSubmitted || isTimeUp ? 'cursor-not-allowed opacity-90' : ''}`}
                      >
                        <span
                          className={`w-7 h-7 rounded-[4px] font-mono font-bold text-xs flex items-center justify-center shrink-0 border transition ${
                            isCorrect
                              ? 'bg-emerald-500 text-[#091812] border-emerald-400'
                              : isWrongSelection
                                ? 'bg-rose-600 text-white border-rose-400'
                                : isSelected
                                  ? 'bg-theme-accent text-[#190839] border-theme-accent'
                                  : 'bg-[#0D0420] text-[#E5DBF7] border-white/12'
                          }`}
                        >
                          {key}
                        </span>
                        <div className="flex-1 pt-0.5 min-w-0">
                          <span className="text-sm leading-snug font-medium block">{label}</span>
                        </div>
                        {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />}
                        {isWrongSelection && <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* FORMAT 2: TRUE / FALSE 4-PART */}
            {question.round_type === 'TRUE_FALSE_4' && (
              <div className="space-y-2.5">
                <span className="text-xs text-[#B6A6D8] block">
                  Đánh giá tính Đúng / Sai của từng mệnh đề (Quy chế khảo thí BGDĐT):
                </span>
                <div className="space-y-2">
                  {['a', 'b', 'c', 'd'].map((letter) => {
                    const label = question.options?.[letter] || `Ý ${letter}`;
                    const currentChoice = tfSelections[letter];

                    let expected: 'DUNG' | 'SAI' | null = null;
                    if (isRevealed && question.correct_key) {
                      const match = question.correct_key.match(new RegExp(`${letter}\\s*:\\s*([ĐSđsTFtf])`, 'i'));
                      if (match) {
                        expected = match[1].toUpperCase() === 'Đ' || match[1].toUpperCase() === 'T' ? 'DUNG' : 'SAI';
                      }
                    }

                    return (
                      <div
                        key={letter}
                        className="p-3 rounded-[6px] bg-[#190839] border border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-start gap-2.5 flex-1">
                          <span className="w-6 h-6 rounded-[4px] bg-[#0D0420] border border-white/12 font-mono font-bold text-xs text-theme-accent flex items-center justify-center shrink-0">
                            {letter}
                          </span>
                          <p className="text-[#F5EFF9] text-sm leading-relaxed">{label}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <button
                            type="button"
                            disabled={isSubmitted || isTimeUp || isRevealed}
                            onClick={() => handleToggleTf(letter, 'DUNG')}
                            className={`py-1.5 px-3 rounded-[4px] font-semibold text-xs border transition cursor-pointer ${
                              currentChoice === 'DUNG'
                                ? 'bg-emerald-500 text-[#091812] border-emerald-400'
                                : 'bg-white/[0.05] hover:bg-white/[0.1] text-[#B6A6D8] border-white/12'
                            }`}
                          >
                            Đúng
                          </button>
                          <button
                            type="button"
                            disabled={isSubmitted || isTimeUp || isRevealed}
                            onClick={() => handleToggleTf(letter, 'SAI')}
                            className={`py-1.5 px-3 rounded-[4px] font-semibold text-xs border transition cursor-pointer ${
                              currentChoice === 'SAI'
                                ? 'bg-rose-600 text-white border-rose-400'
                                : 'bg-white/[0.05] hover:bg-white/[0.1] text-[#B6A6D8] border-white/12'
                            }`}
                          >
                            Sai
                          </button>

                          {isRevealed && expected && (
                            <span
                              className={`px-2 py-1 rounded-[4px] text-xs font-semibold ${
                                expected === 'DUNG'
                                  ? 'text-emerald-300 bg-emerald-950/60 border border-emerald-400/30'
                                  : 'text-rose-300 bg-rose-950/60 border border-rose-400/30'
                              }`}
                            >
                              Chuẩn: {expected} {currentChoice === expected ? '✓' : '✗'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* FORMAT 3: SHORT ANSWER */}
            {(question.round_type === 'SHORT_ANSWER' || question.round_type === 'FILL_IN_BLANK') && (
              <div className="p-4 rounded-[6px] bg-[#190839] border border-white/12 space-y-2.5">
                <label className="text-xs text-[#E5DBF7] font-medium block">
                  Nhập câu trả lời ngắn để thử nghiệm đối chiếu đáp án:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    disabled={isSubmitted || isTimeUp || isRevealed}
                    value={shortAnswerInput}
                    onChange={(e) => setShortAnswerInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSubmitAnswer();
                    }}
                    placeholder="Gõ từ khóa câu trả lời..."
                    className="flex-1 fluent-input px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={isSubmitted || isTimeUp || isRevealed || !shortAnswerInput.trim()}
                    onClick={handleSubmitAnswer}
                    className="fluent-btn-primary px-4 py-2 text-xs font-bold disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Xác nhận</span>
                  </button>
                </div>

                {!isRevealed && (
                  <div className="flex items-center gap-3 pt-1 text-xs">
                    <span className="text-[#B6A6D8]">Thử nhanh:</span>
                    <button
                      type="button"
                      onClick={() => setShortAnswerInput(question.correct_key || '')}
                      className="text-emerald-300 underline hover:text-emerald-200 cursor-pointer"
                    >
                      Điền đáp án đúng
                    </button>
                    <button
                      type="button"
                      onClick={() => setShortAnswerInput('Thử sai')}
                      className="text-rose-300 underline hover:text-rose-200 cursor-pointer"
                    >
                      Điền đáp án sai
                    </button>
                  </div>
                )}

                {isRevealed && (
                  <div className="mt-2 p-2.5 rounded-[4px] bg-emerald-950/50 border border-emerald-400/35 text-xs">
                    <span className="text-[#B6A6D8] block text-[10.5px]">Đáp án chính xác:</span>
                    <span className="font-bold text-emerald-300 text-sm">
                      {question.correct_key || '(Chưa có đáp án)'}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* FORMAT 4: SEQUENCING */}
            {question.round_type === 'SEQUENCING' && (
              <div className="space-y-2 p-4 rounded-[6px] bg-[#190839] border border-white/12">
                <span className="text-xs text-[#E5DBF7] font-medium block">
                  Chạm vào các mục theo thứ tự sắp xếp:
                </span>
                <div className="space-y-1.5">
                  {Object.entries(question.options || {}).map(([key, label]) => {
                    const orderIndex = sequenceSelections.indexOf(key);
                    const isChosen = orderIndex !== -1;

                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={isSubmitted || isTimeUp || isRevealed}
                        onClick={() => handleToggleSequenceItem(key)}
                        className={`w-full p-2.5 rounded-[4px] border text-left flex items-center justify-between text-xs transition cursor-pointer ${
                          isChosen
                            ? 'bg-theme-accent/15 border-theme-accent text-white'
                            : 'bg-[#0D0420]/70 hover:bg-[#220B4A] border-white/12 text-[#E5DBF7]'
                        }`}
                      >
                        <span className="font-medium text-xs">
                          <span className="font-mono text-theme-accent mr-1.5">[{key}]</span>
                          {label}
                        </span>
                        {isChosen && (
                          <span className="w-5 h-5 rounded-[4px] bg-theme-accent text-[#190839] font-bold font-mono tabular-nums text-[11px] flex items-center justify-center">
                            {orderIndex + 1}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {sequenceSelections.length > 0 && (
                  <div className="text-xs font-mono text-theme-accent pt-1">
                    Thứ tự đã chọn: {sequenceSelections.join(' → ')}
                  </div>
                )}
              </div>
            )}

            {/* FORMAT 5: VCNV */}
            {isVcnv && (
              <div className="p-4 rounded-[6px] bg-[#190839] border border-amber-400/35 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-4 h-4" />
                    Cấu trúc Vượt Chướng Ngại Vật (BTI 2026)
                  </span>
                  <span className="text-[11px] bg-amber-500/15 px-2 py-0.5 rounded-[3px] border border-amber-400/30">
                    Từ khóa CNV
                  </span>
                </div>

                <div className="p-3 rounded-[4px] bg-[#0D0420]/70 border border-white/10 space-y-2 text-xs">
                  <div className="flex justify-between items-center border-b border-white/10 pb-1.5">
                    <span className="text-[#B6A6D8]">Từ khóa Chướng Ngại Vật:</span>
                    <span className="font-bold font-mono text-amber-300 text-sm">
                      {question.correct_key || 'DEEPFAKE'}
                    </span>
                  </div>

                  {question.options?.clue1 && (
                    <div className="space-y-1 pt-1">
                      <span className="text-[#B6A6D8] block text-[11px]">Các gợi ý hàng ngang:</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        {[1, 2, 3, 4].map((idx) => {
                          const clue = question.options?.[`clue${idx}`];
                          const ans = question.options?.[`ans${idx}`];
                          if (!clue && !ans) return null;
                          return (
                            <div key={idx} className="p-2 rounded-[4px] bg-[#190839] border border-white/10">
                              <span className="text-theme-accent font-semibold block">Hàng {idx}: {clue}</span>
                              <span className="text-emerald-300 font-semibold">Đáp án: {ans}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Submit Test Button */}
            {(question.round_type === 'MULTIPLE_CHOICE' || !question.round_type || question.round_type === 'TRUE_FALSE_4') && (
              <div className="pt-1">
                <button
                  type="button"
                  disabled={isSubmitted || isTimeUp || isRevealed || (!selectedOption && Object.keys(tfSelections).length === 0)}
                  onClick={handleSubmitAnswer}
                  className={`w-full py-2.5 rounded-[4px] font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer ${
                    isSubmitted
                      ? 'bg-emerald-500 text-[#091812]'
                      : 'fluent-btn-primary disabled:opacity-40 disabled:cursor-not-allowed'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {isSubmitted
                      ? `Đã gửi đáp án thử (${submissionTimestamp !== null ? `${submissionTimestamp}s` : ''})`
                      : 'Xác nhận câu trả lời để kiểm tra'}
                  </span>
                </button>
              </div>
            )}

            {/* Revealed Result Banner */}
            {isRevealed && (
              <div className="p-3.5 rounded-[6px] bg-[#190839] border border-theme-accent/40 space-y-1.5 animate-fadeIn">
                <span className="text-[11px] text-theme-accent font-semibold block">
                  Kết quả đối chiếu đáp án
                </span>
                <div className="text-sm font-bold text-white">
                  {question.round_type === 'MULTIPLE_CHOICE' || !question.round_type ? (
                    selectedOption.toUpperCase() === correctOptionLetter ? (
                      <span className="text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> Trả lời chính xác! (+{pointsAtStake} điểm) · Khớp đáp án chuẩn [{correctOptionLetter}]
                      </span>
                    ) : (
                      <span className="text-rose-300 flex items-center gap-1.5">
                        <XCircle className="w-4 h-4" /> Phương án chưa đúng · Đáp án chuẩn: [{correctOptionLetter}]
                      </span>
                    )
                  ) : question.round_type === 'TRUE_FALSE_4' ? (
                    <span className="text-amber-300">
                      Khớp <span className="font-mono tabular-nums">{tfCalculatedScore?.matches}/4</span> ý · Đạt:{' '}
                      <span className="font-mono tabular-nums">{tfCalculatedScore?.points}</span> điểm (Quy chế khảo thí BGDĐT)
                    </span>
                  ) : (
                    <span className="text-emerald-300">Đáp án chuẩn: {question.correct_key}</span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT INSPECTOR PANEL: PEDAGOGICAL AUDIT & REGULATORY METADATA */}
        {showInspector && (
          <div className="w-full lg:w-96 p-4 sm:p-5 bg-[#160A2A] lg:overflow-y-auto space-y-4 shrink-0 text-xs custom-scrollbar">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="font-bold text-xs text-theme-accent flex items-center gap-1.5">
                <Scale className="w-4 h-4" />
                Hồ sơ Thẩm định &amp; Pháp lý
              </span>
              <span className="text-[11px] text-[#B6A6D8]">BTI 2026 Audit</span>
            </div>

            {/* Ergonomics Check */}
            <div className="p-3 rounded-[6px] bg-[#190839] border border-white/12 space-y-2.5">
              <span className="font-semibold text-xs text-amber-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Độ dài &amp; Thời lượng khảo thí
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 rounded-[4px] bg-[#0D0420]/70 border border-white/10">
                  <span className="text-[#B6A6D8] block text-[10.5px]">Tổng số từ</span>
                  <strong className="text-white font-mono tabular-nums text-xs">{totalWords} từ</strong>
                </div>
                <div className="p-2 rounded-[4px] bg-[#0D0420]/70 border border-white/10">
                  <span className="text-[#B6A6D8] block text-[10.5px]">Thời gian đọc</span>
                  <strong className="text-amber-300 font-mono tabular-nums text-xs">~{estimatedReadTimeSec}s</strong>
                </div>
              </div>

              <div
                className={`p-2 rounded-[4px] text-[11px] flex items-center gap-1.5 ${
                  isTimeTight
                    ? 'bg-rose-950/40 border border-rose-400/35 text-rose-200'
                    : 'bg-emerald-950/40 border border-emerald-400/35 text-emerald-200'
                }`}
              >
                {isTimeTight ? (
                  <span>Câu hỏi khá dài, thời gian {customTimeLimit}s có thể hơi gấp.</span>
                ) : (
                  <span>Thời lượng {customTimeLimit}s phù hợp để thí sinh đọc &amp; trả lời.</span>
                )}
              </div>
            </div>

            {/* Official Answer */}
            <div className="p-3 rounded-[6px] bg-[#190839] border border-white/12 space-y-1.5">
              <span className="font-semibold text-xs text-emerald-300 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5" />
                Đáp án chuẩn chính thức
              </span>
              <div className="p-2.5 rounded-[4px] bg-emerald-950/40 border border-emerald-400/35 font-mono font-bold text-emerald-300 text-sm">
                {question.correct_key || '(Chưa xác định đáp án)'}
              </div>
            </div>

            {/* Domain & Cognitive Level */}
            <div className="p-3 rounded-[6px] bg-[#190839] border border-white/12 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-[#B6A6D8]">Mức độ nhận thức:</span>
                <DifficultyBadgeAndMeter
                  level={question.cognitive_level}
                  showMeter={true}
                  showTierRange={true}
                  size="sm"
                />
              </div>
              <div className="flex justify-between items-center gap-2">
                <span className="text-[#B6A6D8]">Miền năng lực số:</span>
                <span
                  className="text-white font-semibold text-right truncate max-w-[170px]"
                  title={question.digital_competency_domain}
                >
                  {question.digital_competency_domain
                    ? DIGITAL_COMPETENCY_DOMAINS[question.digital_competency_domain]?.name || question.digital_competency_domain
                    : 'Năng lực số'}
                </span>
              </div>
              {question.digital_sub_competency && (
                <div className="flex justify-between items-center">
                  <span className="text-[#B6A6D8]">Năng lực thành phần:</span>
                  <span className="text-theme-accent font-mono font-bold">{question.digital_sub_competency}</span>
                </div>
              )}
            </div>

            {/* Legal Reference */}
            {question.legal_reference && (
              <div className="p-3 rounded-[6px] bg-[#190839] border border-sky-400/30 space-y-1.5">
                <span className="font-semibold text-xs text-sky-300 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  Căn cứ pháp lý
                </span>
                <p className="text-[#E5DBF7] leading-relaxed text-xs">{question.legal_reference}</p>
              </div>
            )}

            {/* Detailed Explanation */}
            {question.explanation && (
              <div className="p-3 rounded-[6px] bg-[#190839] border border-white/12 space-y-1.5">
                <span className="font-semibold text-xs text-white flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-theme-accent" />
                  Giải thích chi tiết
                </span>
                <p className="text-[#E5DBF7] leading-relaxed text-xs">{question.explanation}</p>
              </div>
            )}

            {/* Action Button: Export PDF Report */}
            <div className="pt-1">
              <button
                type="button"
                id="btn-inspector-export-pdf"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  setShowPdfReportModal(true);
                }}
                className="w-full p-2.5 rounded-[4px] bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 hover:text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <FileText className="w-4 h-4 text-rose-300" />
                <span>Xuất báo cáo thẩm định &amp; lịch sử (PDF)</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* PDF Export Modal */}
      <QuestionHistoryPdfReportModal
        isOpen={showPdfReportModal}
        onClose={() => setShowPdfReportModal(false)}
        question={question}
      />

      {/* Compact Keyboard Hint Footer */}
      <div className="px-4 py-2.5 border-t border-white/10 bg-[#160A2A] flex flex-wrap items-center justify-between gap-2 text-xs font-sans text-[#B6A6D8] shrink-0">
        <div className="flex items-center gap-2 flex-wrap text-[11px]">
          <span>Phím tắt:</span>
          <span className="bg-white/[0.06] border border-white/10 px-1.5 py-0.5 rounded-[3px] text-[#E5DBF7] font-mono">
            Space: Bật/Dừng timer
          </span>
          <span className="bg-white/[0.06] border border-white/10 px-1.5 py-0.5 rounded-[3px] text-[#E5DBF7] font-mono">
            R: Reset
          </span>
          <span className="bg-white/[0.06] border border-white/10 px-1.5 py-0.5 rounded-[3px] text-[#E5DBF7] font-mono">
            1-4: Chọn A-D
          </span>
        </div>
        <span className="text-[11px] text-[#B6A6D8]">Beyond The Internet 2026</span>
      </div>
    </div>
  );
};
