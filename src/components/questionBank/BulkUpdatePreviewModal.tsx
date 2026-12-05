import React from 'react';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { QuestionItem } from '../../types';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap, vibrateSuccess } from '../../utils/hapticUtils';
import { ResponsiveModal } from '../ui/ResponsiveModal';

export interface BulkPreviewItem {
  id: string;
  original: QuestionItem;
  modified: QuestionItem;
}

interface BulkUpdatePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  previewItems: BulkPreviewItem[];
  title: string;
  onConfirm: () => void;
}

export const BulkUpdatePreviewModal: React.FC<BulkUpdatePreviewModalProps> = ({
  isOpen,
  onClose,
  previewItems,
  title,
  onConfirm
}) => {
  const handleConfirm = () => {
    vibrateSuccess();
    soundFx.playCorrect();
    onConfirm();
  };

  const getChangedFields = (original: QuestionItem, modified: QuestionItem) => {
    const changes: { key: string; oldVal: string; newVal: string }[] = [];
    const keysToCheck = [
      'category', 'stage', 'round_format', 'round_name', 'cognitive_level',
      'digital_competency_domain', 'legal_reference', 'approval_status'
    ] as (keyof QuestionItem)[];

    keysToCheck.forEach(key => {
      if (original[key] !== modified[key]) {
        changes.push({
          key: key.toString(),
          oldVal: String(original[key] || 'Trống'),
          newVal: String(modified[key] || 'Trống')
        });
      }
    });

    if (original.id !== modified.id) {
      changes.push({
        key: 'id',
        oldVal: original.id,
        newVal: modified.id
      });
    }

    return changes;
  };

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={() => {
        vibrateTap();
        soundFx.playClick();
        onClose();
      }}
      maxWidth="4xl"
      title={`Xem trước thay đổi: ${title}`}
      subtitle={`Sẽ có ${previewItems.length} câu hỏi được cập nhật`}
      icon={<CheckCircle2 className="w-4 h-4 text-emerald-400" />}
      bodyClassName="space-y-4 font-sans"
      footer={
        <div className="flex items-center justify-end gap-3 w-full">
          <button
            type="button"
            onClick={() => {
              vibrateTap();
              soundFx.playClick();
              onClose();
            }}
            className="fluent-btn-secondary px-4 py-2 rounded-[4px] font-sans text-xs font-semibold cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="fluent-btn-primary px-6 py-2 rounded-[4px] font-sans font-bold text-xs flex items-center gap-2 cursor-pointer shadow-lg"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              Xác nhận cập nhật (<span className="font-mono tabular-nums">{previewItems.length}</span>)
            </span>
          </button>
        </div>
      }
    >
      <div className="grid gap-3">
        {previewItems.map(item => {
          const changes = getChangedFields(item.original, item.modified);
          if (changes.length === 0) return null;

          return (
            <div key={item.id} className="p-3.5 bg-[#0D0420]/70 border border-white/12 rounded-[6px] space-y-2">
              <div className="flex items-center justify-between text-xs font-mono font-bold text-theme-accent">
                <span>{item.original.id}</span>
              </div>
              <div className="text-xs text-[#E2D9F3] line-clamp-2 italic mb-2 font-sans">
                "{item.original.question_text}"
              </div>
              <div className="space-y-1.5">
                {changes.map((change, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-[11px] font-mono bg-black/40 border border-white/8 p-1.5 rounded-[4px]">
                    <span className="text-white/45 w-24 shrink-0">{change.key}:</span>
                    <span className="text-rose-300 line-through truncate max-w-[120px] sm:max-w-[180px]">{change.oldVal}</span>
                    <ArrowRight className="w-3 h-3 text-white/40 shrink-0" />
                    <span className="text-emerald-300 font-bold truncate max-w-[120px] sm:max-w-[180px]">{change.newVal}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </ResponsiveModal>
  );
};

