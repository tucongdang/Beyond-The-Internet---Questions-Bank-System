import React, { useState, useRef } from 'react';
import {
  Upload,
  Globe,
  Database,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
  FileUp,
  Sparkles,
  FileText
} from 'lucide-react';
import { ResponsiveModal } from '../ui/ResponsiveModal';
import {
  legalDatabaseService,
  BatchIngestItemStatus
} from '../../services/legalDatabaseService';
import { questionBankManager } from '../../services/questionBankManager';
import { LegalDocument } from '../../types';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap, vibrateSuccess, vibrateError } from '../../utils/hapticUtils';
import { notifyApp } from './QuestionBankToast';

interface LegalContinuousIngestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDocumentsUpdated: (docs: LegalDocument[]) => void;
}

type IngestTab = 'BATCH' | 'URL_TEXT' | 'BACKUP';

export const LegalContinuousIngestModal: React.FC<LegalContinuousIngestModalProps> = ({
  isOpen,
  onClose,
  onDocumentsUpdated
}) => {
  const [activeTab, setActiveTab] = useState<IngestTab>('BATCH');
  const [isDragging, setIsDragging] = useState(false);
  const [autoCheckValidity, setAutoCheckValidity] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [batchStatuses, setBatchStatuses] = useState<BatchIngestItemStatus[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bundleInputRef = useRef<HTMLInputElement>(null);

  // URL / Paste state
  const [sourceUrl, setSourceUrl] = useState('');
  const [rawText, setRawText] = useState('');
  const [titleHint, setTitleHint] = useState('');

  const refreshFromDb = async () => {
    const docs = await legalDatabaseService.syncFromServer();
    if (docs) {
      questionBankManager.setDocuments(docs);
      onDocumentsUpdated(docs);
    } else {
      const idbDocs = await legalDatabaseService.getAllFromIndexedDB();
      if (idbDocs.length > 0) {
        questionBankManager.setDocuments(idbDocs);
        onDocumentsUpdated(idbDocs);
      }
    }
  };

  const handleFilesSelected = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return;
    const fileList = Array.from(files);
    vibrateTap();
    soundFx.playClick();
    setIsProcessing(true);

    try {
      const { results } = await legalDatabaseService.ingestFilesBatch(fileList, {
        uploadedBy: questionBankManager.getCurrentUser().name,
        autoCheckValidity,
        onProgress: setBatchStatuses
      });
      await refreshFromDb();
      if (results.length > 0) {
        soundFx.playCorrect();
        vibrateSuccess();
        notifyApp('Nạp Kho Luật thành công', `Đã xử lý ${results.length}/${fileList.length} văn bản vào Database 3 tầng.`, 'success');
      }
    } catch (err: any) {
      soundFx.playError();
      vibrateError();
      notifyApp('Lỗi nạp hàng loạt', err?.message || 'Không thể hoàn tất quá trình nạp.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleIngestUrlOrText = async () => {
    if (!sourceUrl.trim() && !rawText.trim()) {
      notifyApp('Thiếu dữ liệu', 'Vui lòng nhập URL văn bản luật hoặc dán nội dung văn bản.', 'warning');
      return;
    }
    vibrateTap();
    soundFx.playClick();
    setIsProcessing(true);
    try {
      const { document, isUpdate } = await legalDatabaseService.ingestFromUrlOrText({
        url: sourceUrl.trim() || undefined,
        rawText: rawText.trim() || undefined,
        titleHint: titleHint.trim() || undefined,
        uploadedBy: questionBankManager.getCurrentUser().name,
        autoCheckValidity
      });
      await refreshFromDb();
      soundFx.playCorrect();
      vibrateSuccess();
      notifyApp(
        isUpdate ? `Đã cập nhật v${document.version}` : 'Đã nạp văn bản mới',
        `${document.documentNumber} - ${document.title}`,
        'success'
      );
      setSourceUrl('');
      setRawText('');
      setTitleHint('');
    } catch (err: any) {
      soundFx.playError();
      vibrateError();
      notifyApp('Lỗi nạp từ URL / Văn bản', err?.message || 'Không thể phân tích văn bản.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImportBundle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessing(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const docs = Array.isArray(parsed) ? parsed : parsed?.documents;
      if (!Array.isArray(docs)) throw new Error('Định dạng file JSON không hợp lệ.');

      const res = await legalDatabaseService.importBundle(docs);
      questionBankManager.setDocuments(res.documents);
      onDocumentsUpdated(res.documents);
      soundFx.playCorrect();
      vibrateSuccess();
      notifyApp('Khôi phục Kho Luật thành công', `Thêm mới: ${res.inserted}, Cập nhật: ${res.updated}`, 'success');
    } catch (err: any) {
      soundFx.playError();
      notifyApp('Lỗi nhập gói Backup', err?.message || 'File backup không hợp lệ.', 'error');
    } finally {
      setIsProcessing(false);
      e.target.value = '';
    }
  };

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="4xl"
      zIndexClass="z-[110]"
      title="Trung Tâm Nạp Liên Tục & Quản Lý Database Luật"
      subtitle="Hybrid 3-Tier Vault (Server Files + IndexedDB Offline + Cloud Sync)"
      icon={
        <div className="w-8 h-8 rounded-[3px] bg-[#F7CAC9]/15 border border-[#F7CAC9]/35 flex items-center justify-center text-[#F7CAC9]">
          <Database className="w-4 h-4" />
        </div>
      }
    >
      <div className="space-y-4">
        {/* Mode Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
          {[
            { id: 'BATCH', label: 'Nạp Hàng Loạt (Kéo Thả)', icon: Upload },
            { id: 'URL_TEXT', label: 'Nạp Từ URL / Dán Văn Bản', icon: Globe },
            { id: 'BACKUP', label: 'Sao Lưu & Khôi Phục (.json)', icon: Database }
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveTab(t.id as IngestTab);
                }}
                className={`px-3 py-1.5 rounded-[3px] text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                  active
                    ? 'bg-[#F7CAC9]/20 border-[#F7CAC9]/50 text-white'
                    : 'bg-white/5 border-white/10 text-[#B6A6D8] hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}

          <label className="ml-auto inline-flex items-center gap-2 text-xs text-white/85 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoCheckValidity}
              onChange={(e) => setAutoCheckValidity(e.target.checked)}
              className="rounded-[2px] border-white/30 bg-black/40 text-[#F7CAC9]"
            />
            <span>Tự động tra cứu hiệu lực &amp; sửa đổi (AI Search)</span>
          </label>
        </div>

        {/* Tab 1: Batch Drag & Drop */}
        {activeTab === 'BATCH' && (
          <div className="space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFilesSelected(e.dataTransfer.files);
              }}
              onClick={() => !isProcessing && fileInputRef.current?.click()}
              className={`p-6 rounded-[4px] border-2 border-dashed transition text-center cursor-pointer space-y-2 ${
                isDragging
                  ? 'border-[#F7CAC9] bg-[#F7CAC9]/10'
                  : 'border-white/20 bg-white/[0.03] hover:border-[#F7CAC9]/50 hover:bg-white/[0.05]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.txt,.json,.csv,.doc,.docx"
                className="hidden"
                onChange={(e) => handleFilesSelected(e.target.files)}
              />
              <div className="w-10 h-10 mx-auto rounded-[4px] bg-[#F7CAC9]/15 border border-[#F7CAC9]/30 flex items-center justify-center text-[#F7CAC9]">
                {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileUp className="w-5 h-5" />}
              </div>
              <div className="text-sm font-bold text-white">
                {isProcessing ? 'Đang nạp và phân tích hàng loạt...' : 'Kéo thả nhiều tệp văn bản luật vào đây hoặc bấm để chọn'}
              </div>
              <p className="text-xs text-[#B6A6D8]">
                Hỗ trợ PDF, TXT, JSON, DOCX. Nếu trùng Số hiệu văn bản, hệ thống tự động nâng phiên bản (v2, v3...) và lưu lịch sử sửa đổi.
              </p>
            </div>

            {batchStatuses.length > 0 && (
              <div className="fluent-acrylic-subpanel p-3 rounded-[4px] border border-white/10 space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
                <div className="text-[11px] font-mono font-bold text-[#F7CAC9] uppercase tracking-wider">
                  Hàng đợi xử lý ({batchStatuses.filter((s) => s.status === 'DONE').length}/{batchStatuses.length})
                </div>
                {batchStatuses.map((item, idx) => (
                  <div
                    key={`${item.fileName}-${idx}`}
                    className="flex items-center justify-between gap-2 p-2 rounded-[3px] bg-black/30 border border-white/10 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-[#F7CAC9] shrink-0" />
                      <span className="font-semibold text-white truncate">{item.fileName}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 font-mono text-[11px]">
                      {item.status === 'DONE' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                      {item.status === 'ERROR' && <AlertCircle className="w-3.5 h-3.5 text-rose-400" />}
                      {item.status !== 'DONE' && item.status !== 'ERROR' && item.status !== 'PENDING' && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F7CAC9]" />
                      )}
                      <span className={item.status === 'ERROR' ? 'text-rose-300' : item.status === 'DONE' ? 'text-emerald-300' : 'text-[#B6A6D8]'}>
                        {item.message}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: URL / Paste */}
        {activeTab === 'URL_TEXT' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono text-[#B6A6D8] mb-1">URL Văn bản pháp luật (tùy chọn)</label>
                <input
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://vbpl.vn/... hoặc https://thuvienphapluat.vn/..."
                  className="w-full px-3 py-2 rounded-[3px] bg-[#0D0420] border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-[#B6A6D8] mb-1">Tiêu đề gợi ý (tùy chọn)</label>
                <input
                  type="text"
                  value={titleHint}
                  onChange={(e) => setTitleHint(e.target.value)}
                  placeholder="VD: Nghị định 356/2025/NĐ-CP..."
                  className="w-full px-3 py-2 rounded-[3px] bg-[#0D0420] border border-white/15 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-[#B6A6D8] mb-1">
                Hoặc dán trực tiếp nội dung văn bản luật
              </label>
              <textarea
                rows={6}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Dán toàn văn hoặc các điều khoản trọng tâm vào đây..."
                className="w-full px-3 py-2 rounded-[3px] bg-[#0D0420] border border-white/15 text-xs text-white"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleIngestUrlOrText}
                className="px-4 py-2 rounded-[3px] bg-[#F7CAC9] hover:bg-[#FCEEEC] text-[#190839] font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{isProcessing ? 'Đang nạp & bóc tách AI...' : 'Nạp & Cập Nhật Vào Database'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 3: Backup & Restore */}
        {activeTab === 'BACKUP' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="fluent-acrylic-subpanel p-4 rounded-[4px] border border-white/10 space-y-2.5">
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <Download className="w-4 h-4 text-[#F7CAC9]" />
                <span>Xuất toàn bộ Kho Luật (.json)</span>
              </div>
              <p className="text-xs text-[#B6A6D8]">
                Tải xuống toàn bộ văn bản, điều khoản, lịch sử phiên bản và trạng thái hiệu lực từ Server Vault.
              </p>
              <a
                href="/api/legal-docs/export-bundle"
                download
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[3px] bg-white/10 hover:bg-white/15 text-white border border-white/20 text-xs font-semibold transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải gói Backup JSON</span>
              </a>
            </div>

            <div className="fluent-acrylic-subpanel p-4 rounded-[4px] border border-white/10 space-y-2.5">
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-400" />
                <span>Nhập &amp; Gộp gói Backup (.json)</span>
              </div>
              <p className="text-xs text-[#B6A6D8]">
                Nạp lại kho văn bản từ file JSON; tự động gộp thông minh theo Số hiệu văn bản không gây trùng lặp.
              </p>
              <input
                ref={bundleInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleImportBundle}
              />
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => bundleInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[3px] bg-emerald-600/25 hover:bg-emerald-600/35 text-emerald-200 border border-emerald-500/40 text-xs font-semibold transition cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Chọn file Backup JSON</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </ResponsiveModal>
  );
};
