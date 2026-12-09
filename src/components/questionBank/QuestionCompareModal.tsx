import React from 'react';
import { Scale, AlertTriangle, Image as ImageIcon, Volume2, Video, KeyRound } from 'lucide-react';
import { QuestionItem } from '../../types';
import { ResponsiveModal } from '../ui/ResponsiveModal';

interface QuestionCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  questions: [QuestionItem, QuestionItem];
}

const INTERNAL_KEYS = new Set([
  'kdTurn', 'obstacleImage', 'riskQuestion', 'riskAnswer',
  'clue1', 'ans1', 'clue2', 'ans2', 'clue3', 'ans3', 'clue4', 'ans4',
  'centerText', 'centerAnswer', '_raw'
]);

const APPROVAL_LABEL_MAP: Record<string, string> = {
  APPROVED: 'Đã duyệt',
  PENDING_REVIEW: 'Chờ duyệt',
  DRAFT: 'Bản nháp',
  NEEDS_REVISION: 'Cần chỉnh sửa',
  REJECTED: 'Từ chối'
};

export const QuestionCompareModal: React.FC<QuestionCompareModalProps> = ({
  isOpen,
  onClose,
  questions
}) => {
  if (!isOpen || !questions || questions.length !== 2 || !questions[0] || !questions[1]) {
    return null;
  }

  const [q1, q2] = questions;

  const renderMediaInfo = (q: QuestionItem) => {
    if (!q.media_type || q.media_type === 'NONE') return null;
    return (
      <div className="flex items-center gap-1.5 text-xs text-sky-300 bg-sky-950/40 px-2 py-1 rounded-[4px] border border-sky-500/30 w-max mt-2 font-sans">
        {q.media_type === 'IMAGE' && <ImageIcon className="w-3.5 h-3.5 shrink-0" />}
        {q.media_type === 'VIDEO' && <Video className="w-3.5 h-3.5 shrink-0" />}
        {q.media_type === 'AUDIO' && <Volume2 className="w-3.5 h-3.5 shrink-0" />}
        <span className="truncate max-w-[180px]" title={q.media_url}>
          {q.media_url || 'Đã đính kèm media'}
        </span>
      </div>
    );
  };

  const renderOptions = (q: QuestionItem) => {
    const isVcnv =
      q.round_group === 'VCNV' ||
      q.round_type === 'VCNV' ||
      q.round_format?.includes('VCNV') ||
      Boolean(q.options && ('clue1' in q.options || 'obstacleImage' in q.options));
    const imgUrl =
      q.options?.obstacleImage ||
      q.obstacle_info?.obstacleImage ||
      (q.media_type === 'IMAGE' ? q.media_url : '') ||
      (q as any).image_url;

    if (isVcnv) {
      return (
        <div className="space-y-1.5 mt-2">
          {imgUrl && (
            <img
              src={imgUrl}
              alt="VCNV"
              className="w-full h-24 object-cover rounded-[4px] border border-cyan-500/40"
            />
          )}
          <div className="flex items-center gap-1.5 text-xs text-amber-300 font-sans font-semibold">
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span>Từ khóa:</span>
            <span className="font-mono font-bold">{q.correct_key || 'DEEPFAKE'}</span>
          </div>
          {q.options?.clue1 && (
            <div className="text-[11px] text-[#B6A6D8] font-sans">
              4 Hàng ngang &amp; Ô Mạo hiểm
            </div>
          )}
        </div>
      );
    }

    const validOptions = Object.entries(q.options || {}).filter(
      ([k, v]) => !INTERNAL_KEYS.has(k) && v !== '' && v !== undefined && v !== null
    );

    if (validOptions.length === 0) {
      if (q.round_type === 'SHORT_ANSWER') {
        return (
          <div className="text-xs text-[#B6A6D8] italic font-sans">
            (Câu hỏi điền khuyết / trả lời ngắn)
          </div>
        );
      }
      return null;
    }

    return (
      <div className="grid grid-cols-1 gap-1.5 mt-2">
        {imgUrl && (
          <img
            src={imgUrl}
            alt="Media"
            className="w-full h-24 object-cover rounded-[4px] border border-white/15 mb-1"
          />
        )}
        {validOptions.map(([key, val]) => {
          const isCorrect = q.correct_key?.toUpperCase().includes(key.toUpperCase());
          return (
            <div
              key={key}
              className={`p-2 rounded-[4px] border text-xs flex items-start gap-2 font-sans ${
                isCorrect
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                  : 'bg-white/[0.04] border-white/10 text-[#E5DBF7]'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-[3px] font-mono font-bold flex items-center justify-center shrink-0 text-[10px] ${
                  isCorrect ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-[#E5DBF7]'
                }`}
              >
                {key}
              </span>
              <span className="leading-snug">{String(val)}</span>
            </div>
          );
        })}
      </div>
    );
  };

  const calculateSimilarity = (str1: string, str2: string) => {
    if (!str1 || !str2) return 0;
    const tokenize = (s: string) =>
      s
        .toLowerCase()
        .replace(/[.,/#!$%^&*;:{}=-_~()""'']/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 2);
    const set1 = new Set(tokenize(str1));
    const set2 = new Set(tokenize(str2));
    if (set1.size === 0 && set2.size === 0) return 100;
    if (set1.size === 0 || set2.size === 0) return 0;

    let intersection = 0;
    for (const word of set1) {
      if (set2.has(word)) intersection++;
    }
    const union = set1.size + set2.size - intersection;
    return Math.round((intersection / union) * 100);
  };

  const simScore = calculateSimilarity(q1.question_text, q2.question_text);

  const renderQuestionColumn = (q: QuestionItem, indexLabel: string) => {
    const statusKey = q.approval_status || 'PENDING_REVIEW';
    const isApproved = statusKey === 'APPROVED';

    return (
      <div className="fluent-question-box flex flex-col rounded-[6px] overflow-hidden border border-white/12 bg-[#190839]/75">
        <div className="px-4 py-2.5 border-b border-white/10 bg-white/[0.03] flex justify-between items-center gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-sans font-semibold text-[#B6A6D8]">{indexLabel}</span>
            <span className="text-white/25">·</span>
            <span className="font-mono tabular-nums text-xs font-bold text-[#F7CAC9] truncate">
              {q.id}
            </span>
          </div>
          <span
            className={`text-[11px] font-sans font-semibold whitespace-nowrap shrink-0 ${
              isApproved ? 'text-emerald-300' : 'text-amber-300'
            }`}
          >
            {APPROVAL_LABEL_MAP[statusKey] || statusKey}
          </span>
        </div>

        <div className="p-4 flex-1 flex flex-col">
          <div className="flex items-center gap-1.5 mb-2.5 flex-wrap text-[11px] font-sans text-[#B6A6D8]">
            <span className="font-semibold text-theme-accent">{q.round_name || 'BTI 2026'}</span>
            {q.cognitive_level && (
              <>
                <span className="text-white/25">·</span>
                <span className="text-[#E5DBF7]">{q.cognitive_level}</span>
              </>
            )}
            {q.category && (
              <>
                <span className="text-white/25">·</span>
                <span className="truncate max-w-[200px]">{q.category}</span>
              </>
            )}
          </div>

          <h4 className="text-sm text-white font-sans font-semibold leading-relaxed mb-3">
            {q.question_text}
          </h4>

          {renderMediaInfo(q)}
          {renderOptions(q)}

          <div className="mt-auto pt-4">
            <div className="p-3 fluent-box-nested rounded-[4px] border border-white/10 bg-[#0D0420]/60">
              <div className="text-[10.5px] text-[#B6A6D8] mb-0.5 font-sans font-semibold uppercase tracking-wider">
                Đáp án đúng
              </div>
              <div className="text-xs font-bold text-emerald-400 font-mono">
                {q.correct_key || '—'}
              </div>
              <div className="text-[10.5px] text-[#B6A6D8] mt-2.5 mb-0.5 font-sans font-semibold uppercase tracking-wider">
                Giải thích
              </div>
              <div
                className="text-xs text-[#E5DBF7] font-sans leading-relaxed line-clamp-3"
                title={q.explanation}
              >
                {q.explanation || 'Không có giải thích'}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      title="So sánh nội dung câu hỏi"
      subtitle="Đối chiếu trực tiếp 2 câu hỏi để phát hiện trùng lặp"
      icon={
        <div className="w-9 h-9 rounded-[6px] bg-theme-accent/15 border border-theme-accent/35 flex items-center justify-center">
          <Scale className="w-4 h-4 text-[#F7CAC9]" />
        </div>
      }
      maxWidth="5xl"
      zIndexClass="z-[9999999]"
      bodyClassName="space-y-4 font-sans custom-scrollbar"
      footer={
        <div className="w-full flex items-center justify-between gap-3">
          <span className="text-xs font-sans text-[#B6A6D8]">
            Độ tương đồng từ vựng:{' '}
            <strong
              className={`font-mono tabular-nums ${
                simScore > 50 ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {simScore}%
            </strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="fluent-btn-primary px-5 py-1.5 text-xs font-sans font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            Đóng bảng so sánh
          </button>
        </div>
      }
    >
      {simScore > 50 && (
        <div className="p-3.5 rounded-[6px] bg-amber-950/35 border border-amber-500/40 flex items-center gap-3 text-left">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="space-y-0.5">
            <h3 className="text-xs sm:text-sm font-bold text-amber-300 font-sans">
              Nội dung có độ tương đồng cao
            </h3>
            <p className="text-xs text-amber-200/90 font-sans">
              2 câu hỏi này có <strong className="font-mono tabular-nums">{simScore}%</strong> từ vựng giống nhau. Hãy kiểm tra kỹ xem có phải câu bị lặp không.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {renderQuestionColumn(q1, 'Câu 1')}
        {renderQuestionColumn(q2, 'Câu 2')}
      </div>
    </ResponsiveModal>
  );
};
