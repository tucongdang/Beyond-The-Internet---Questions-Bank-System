import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Radio
} from 'lucide-react';
import { QuestionItem } from '../../types';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap } from '../../utils/hapticUtils';
import { ResponsiveModal } from '../ui/ResponsiveModal';

interface AiVoiceReaderModalProps {
  isOpen: boolean;
  question: QuestionItem | null;
  onClose: () => void;
}

export const AiVoiceReaderModal: React.FC<AiVoiceReaderModalProps> = ({
  isOpen,
  question,
  onClose
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1.0);
  const [pitch, setPitch] = useState<number>(1.0);
  const [readingSection] = useState<'QUESTION' | 'OPTIONS' | 'EXPLANATION' | 'ALL'>('ALL');

  const synthRef = useRef<SpeechSynthesis | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }
  }, []);

  useEffect(() => {
    if (!isOpen && synthRef.current) {
      synthRef.current.cancel();
      setIsPlaying(false);
    }
  }, [isOpen]);

  const getFullRecitationText = () => {
    if (!question) return '';
    let text = `Câu hỏi khảo thí BTI 2026. ${question.question_text}. `;
    if (readingSection === 'ALL' || readingSection === 'OPTIONS') {
      text += `Phương án A: ${question.options?.A || ''}. `;
      text += `Phương án B: ${question.options?.B || ''}. `;
      text += `Phương án C: ${question.options?.C || ''}. `;
      text += `Phương án D: ${question.options?.D || ''}. `;
    }
    if (readingSection === 'ALL' || readingSection === 'EXPLANATION') {
      text += `Đáp án chính xác là ${question.correct_key}. Giải thích: ${question.explanation || ''}. `;
      if (question.legal_reference) {
        text += `Căn cứ theo ${question.legal_reference}.`;
      }
    }
    return text;
  };

  const handlePlayVoice = () => {
    if (!synthRef.current || !question) return;

    vibrateTap();
    soundFx.playClick();

    if (isPlaying) {
      synthRef.current.cancel();
      setIsPlaying(false);
      return;
    }

    synthRef.current.cancel();

    const textToSpeak = getFullRecitationText();
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = 'vi-VN';
    utterance.rate = speed;
    utterance.pitch = pitch;

    // Look for Vietnamese voice
    const voices = synthRef.current.getVoices();
    const viVoice = voices.find(v => v.lang.includes('vi') || v.lang.includes('VN'));
    if (viVoice) {
      utterance.voice = viVoice;
    }

    utterance.onstart = () => setIsPlaying(true);
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);

    utteranceRef.current = utterance;
    synthRef.current.speak(utterance);
  };

  const handleStopVoice = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
    }
    setIsPlaying(false);
    vibrateTap();
  };

  const handleCloseModal = () => {
    handleStopVoice();
    onClose();
  };

  return (
    <ResponsiveModal
      isOpen={isOpen && Boolean(question)}
      onClose={handleCloseModal}
      maxWidth="lg"
      zIndexClass="z-[90]"
      icon={
        <div className="w-8 h-8 rounded-[4px] bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300">
          <Radio className="w-4 h-4" />
        </div>
      }
      title="Giọng Đọc Đề Thi AI"
      subtitle="Phát âm thanh trực tiếp câu hỏi, phương án và giải thích"
      bodyClassName="space-y-4 text-xs font-sans"
    >
      {question && (
        <>
          {/* Audio Wave Visualizer */}
          <div className="p-4 rounded-[6px] bg-[#0D0420] border border-white/12 flex flex-col items-center justify-center gap-3">
            <div className="flex items-center gap-1.5 h-10">
              {[40, 75, 90, 50, 85, 100, 60, 45, 95, 70, 80, 60, 30].map((h, i) => (
                <div
                  key={i}
                  className={`w-1.5 bg-cyan-400 rounded-[2px] transition-all duration-150 ${
                    isPlaying ? 'opacity-100' : 'opacity-30'
                  }`}
                  style={{ height: isPlaying ? `${h}%` : '20%' }}
                />
              ))}
            </div>
            <div className="text-[11px] font-sans text-cyan-300 font-semibold">
              {isPlaying ? 'Đang đọc đề thi trực tiếp...' : 'Sẵn sàng phát âm thanh'}
            </div>
          </div>

          {/* Question Snippet */}
          <div className="p-3 rounded-[6px] bg-[#160A2A] border border-white/12 text-white/90 leading-relaxed text-xs">
            <strong className="text-theme-accent font-semibold">Nội dung đọc:</strong> {question.question_text}
          </div>

          {/* Controls: Speed & Pitch */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <div className="flex justify-between text-[#B6A6D8]">
                <span>Tốc độ đọc</span>
                <span className="text-cyan-300 font-mono tabular-nums font-bold">{speed}x</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.5}
                step={0.1}
                value={speed}
                onChange={e => setSpeed(parseFloat(e.target.value))}
                className="w-full accent-theme-accent cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[#B6A6D8]">
                <span>Cao độ giọng</span>
                <span className="text-cyan-300 font-mono tabular-nums font-bold">{pitch.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1.3}
                step={0.1}
                value={pitch}
                onChange={e => setPitch(parseFloat(e.target.value))}
                className="w-full accent-theme-accent cursor-pointer"
              />
            </div>
          </div>

          {/* Play / Stop Button */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePlayVoice}
              className={`flex-1 py-2.5 px-4 rounded-[4px] font-sans font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer ${
                isPlaying
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  : 'fluent-btn-primary'
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  <span>Tạm Dừng Giọng Đọc</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Phát Giọng Đọc MC (Việt Nam)</span>
                </>
              )}
            </button>

            {isPlaying && (
              <button
                type="button"
                onClick={handleStopVoice}
                className="px-3 py-2.5 rounded-[4px] bg-rose-600/25 hover:bg-rose-600 border border-rose-500/40 text-rose-200 hover:text-white transition cursor-pointer"
                title="Dừng hẳn"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </>
      )}
    </ResponsiveModal>
  );
};
