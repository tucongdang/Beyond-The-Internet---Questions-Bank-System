import React from 'react';
import { Trash2, AlertTriangle } from 'lucide-react';
import { QuestionItem } from '../../types';
import { ResponsiveModal } from '../ui/ResponsiveModal';

interface BulkDeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  selectedQuestions: QuestionItem[];
}

export const BulkDeleteConfirmModal: React.FC<BulkDeleteConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  selectedQuestions
}) => {
  const count = selectedQuestions.length;

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="lg"
      zIndexClass="z-[10000000]"
      title="Xác nhận xóa hàng loạt"
      subtitle={`Thao tác xóa ${count} câu hỏi khỏi ngân hàng đề`}
      icon={
        <div className="w-9 h-9 rounded-[6px] bg-rose-500/15 text-rose-300 border border-rose-400/35 flex items-center justify-center">
          <Trash2 className="w-4 h-4" />
        </div>
      }
      footer={
        <div className="flex items-center justify-end gap-2.5 text-xs font-sans">
          <button
            type="button"
            onClick={onClose}
            className="fluent-btn-secondary px-4 py-2 rounded-[4px] font-semibold cursor-pointer"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-5 py-2 rounded-[4px] bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1.5 cursor-pointer transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              Xác nhận xóa <span className="font-mono tabular-nums">{count}</span> câu
            </span>
          </button>
        </div>
      }
      bodyClassName="space-y-4 text-xs font-sans custom-scrollbar"
    >
      <div className="p-3.5 rounded-[4px] bg-rose-950/35 border border-rose-400/30 text-rose-200 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-[12.5px] text-rose-100">
            Bạn có chắc chắn muốn xóa vĩnh viễn <span className="font-mono tabular-nums">{count}</span> câu hỏi đã chọn?
          </p>
          <p className="text-[11.5px] leading-relaxed text-rose-200/85">
            Hành động này sẽ loại bỏ hoàn toàn các câu hỏi được đánh dấu khỏi bộ nhớ hệ thống và không thể hoàn tác.
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="text-[11px] text-[#B6A6D8] font-semibold">
          Danh sách câu hỏi sắp bị xóa (<span className="font-mono tabular-nums">{count}</span>):
        </div>
        <div className="max-h-44 overflow-y-auto divide-y divide-white/8 border border-white/12 rounded-[4px] bg-[#190839] p-2 space-y-1 custom-scrollbar">
          {selectedQuestions.slice(0, 10).map((q) => (
            <div key={q.id} className="py-1.5 text-[11.5px] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 truncate">
                <span className="font-mono tabular-nums font-bold text-rose-300 shrink-0">#{q.id}</span>
                <span className="text-[#E5DBF7] truncate">{q.question_text}</span>
              </div>
              <span className="text-[10.5px] text-[#B6A6D8] shrink-0">
                {q.round_name || q.stage}
              </span>
            </div>
          ))}
          {selectedQuestions.length > 10 && (
            <div className="text-[11px] text-[#B6A6D8] italic pt-1 text-center">
              ... và <span className="font-mono tabular-nums">{selectedQuestions.length - 10}</span> câu hỏi khác
            </div>
          )}
        </div>
      </div>
    </ResponsiveModal>
  );
};
