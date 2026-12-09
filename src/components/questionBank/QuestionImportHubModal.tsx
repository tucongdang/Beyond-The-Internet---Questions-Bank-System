import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  Sparkles, 
  Camera, 
  HardDrive, 
  ArrowDownToLine, 
  LogIn, 
  LogOut, 
  ExternalLink, 
  CheckCircle2, 
  FolderCheck, 
  FileText, 
  Image as ImageIcon,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { ResponsiveModal } from '../ui/ResponsiveModal';
import { BulkQuestionImportModal } from './BulkQuestionImportModal';
import { BulkQuestionGeneratorModal } from './BulkQuestionGeneratorModal';
import { GeminiCameraDocumentScannerModal } from './GeminiCameraDocumentScannerModal';
import { googlePickerService } from '../../services/googlePickerService';
import { questionBankManager } from '../../services/questionBankManager';
import { PickedDriveFile, QuestionItem } from '../../types';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap, vibrateSuccess } from '../../utils/hapticUtils';
import { notifyApp } from './QuestionBankToast';

export type ImportHubTab = 'EXCEL_TEXT' | 'AI_GENERATOR' | 'SCANNER' | 'DRIVE';

export interface QuestionImportHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: ImportHubTab;
  initialDriveFile?: PickedDriveFile | null;
  onImportSuccess?: (count: number) => void;
}

export const QuestionImportHubModal: React.FC<QuestionImportHubModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'EXCEL_TEXT',
  initialDriveFile = null,
  onImportSuccess
}) => {
  const [activeTab, setActiveTab] = useState<ImportHubTab>(initialTab);
  const [driveFileForExcel, setDriveFileForExcel] = useState<PickedDriveFile | null>(initialDriveFile);

  // Google Drive state
  const [googleUser, setGoogleUser] = useState(googlePickerService.getCurrentUser());
  const [isGoogleAuth, setIsGoogleAuth] = useState(googlePickerService.isAuthenticated());
  const [isDrivePickerLoading, setIsDrivePickerLoading] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setDriveFileForExcel(initialDriveFile);
      setGoogleUser(googlePickerService.getCurrentUser());
      setIsGoogleAuth(googlePickerService.isAuthenticated());
      setDriveError(null);
    }
  }, [isOpen, initialTab, initialDriveFile]);

  if (!isOpen) return null;

  const handleSuccess = (count: number) => {
    if (onImportSuccess) {
      onImportSuccess(count);
    }
  };

  const handleGeneratedQuestionsAdded = (questions: QuestionItem[]) => {
    if (questions && questions.length > 0) {
      questionBankManager.batchImport(questions);
      notifyApp(
        'Đã lưu câu hỏi thành công',
        `Đã thêm ${questions.length} câu hỏi mới sinh từ Agent Antigravity vào ngân hàng.`,
        'success'
      );
      if (onImportSuccess) {
        onImportSuccess(questions.length);
      }
    }
  };

  const handleGoogleSignIn = async () => {
    vibrateTap();
    soundFx.playClick();
    setIsDrivePickerLoading(true);
    setDriveError(null);
    try {
      await googlePickerService.authenticate(true);
      setIsGoogleAuth(true);
      setGoogleUser(googlePickerService.getCurrentUser());
      notifyApp('Đã kết nối Google', 'Đăng nhập Google Account thành công.', 'success');
    } catch (err: any) {
      setDriveError(err?.message || 'Không thể đăng nhập Google Account');
    } finally {
      setIsDrivePickerLoading(false);
    }
  };

  const handleGoogleSignOut = async () => {
    vibrateTap();
    soundFx.playClick();
    await googlePickerService.signOut();
    setIsGoogleAuth(false);
    setGoogleUser(null);
    notifyApp('Đã ngắt kết nối', 'Đăng xuất Google Account.', 'info');
  };

  const handleOpenDrivePicker = async (categoryFilter?: 'SPREADSHEETS' | 'DOCS' | 'PDFS' | 'ALL') => {
    vibrateTap();
    soundFx.playClick();
    setIsDrivePickerLoading(true);
    setDriveError(null);

    try {
      const files = await googlePickerService.openPicker({
        viewId: categoryFilter || 'ALL',
        multiselect: false
      });

      if (files && files.length > 0) {
        const file = files[0];
        vibrateSuccess();
        soundFx.playSuccess();

        // If file is spreadsheet or csv, switch to EXCEL_TEXT tab and preload
        if (
          file.mimeType.includes('spreadsheet') ||
          file.mimeType.includes('excel') ||
          file.mimeType.includes('csv') ||
          file.name.endsWith('.xlsx') ||
          file.name.endsWith('.csv')
        ) {
          setDriveFileForExcel(file);
          setActiveTab('EXCEL_TEXT');
          notifyApp('Đã chọn tệp Google Drive', `Đã nạp tệp "${file.name}" vào trình nhập bảng tính.`, 'info');
        } else {
          // Send to OCR scanner
          setActiveTab('SCANNER');
          notifyApp('Đã chọn tệp Google Drive', `Đã chuyển tệp "${file.name}" vào trình quét tài liệu OCR.`, 'info');
        }
      }
    } catch (err: any) {
      if (err?.message !== 'Người dùng đã hủy chọn tệp') {
        setDriveError(err?.message || 'Lỗi khi mở Google Drive Picker');
      }
    } finally {
      setIsDrivePickerLoading(false);
    }
  };

  const tabs: Array<{ id: ImportHubTab; label: string; icon: React.ReactNode; countLabel?: string; color: string }> = [
    {
      id: 'EXCEL_TEXT',
      label: 'Bảng tính & Văn bản',
      icon: <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />,
      color: 'emerald'
    },
    {
      id: 'AI_GENERATOR',
      label: 'Sinh Hàng Loạt AI',
      icon: <Sparkles className="w-3.5 h-3.5 shrink-0" />,
      color: 'sky'
    },
    {
      id: 'SCANNER',
      label: 'Quét Camera / OCR Ảnh',
      icon: <Camera className="w-3.5 h-3.5 shrink-0" />,
      color: 'amber'
    },
    {
      id: 'DRIVE',
      label: 'Google Drive Cloud',
      icon: <HardDrive className="w-3.5 h-3.5 shrink-0" />,
      color: 'purple'
    }
  ];

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="6xl"
      panelClassName="lg:h-[94vh] max-h-[960px]"
      bodyClassName="!p-0 flex-1 overflow-hidden flex flex-col font-sans"
      title={
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <span className="font-bold text-white text-base">Trung Tâm Nhập Đề Đa Năng</span>
          <span className="text-xs text-[#B6A6D8] font-normal">
            · Excel, AI, OCR &amp; Google Drive
          </span>
        </div>
      }
      subtitle="Hợp nhất 4 công cụ nhập dữ liệu: Bảng tính Excel/CSV, AI sinh hàng loạt Sandbox, Quét ảnh/PDF OCR và Google Drive"
      icon={
        <div className="w-8 h-8 rounded-[4px] bg-theme-accent/20 border border-theme-accent/40 flex items-center justify-center text-theme-accent">
          <ArrowDownToLine className="w-4 h-4" />
        </div>
      }
    >
      {/* 4-Tab Navigation Bar */}
      <div className="px-4 py-2 border-b border-white/10 bg-[#14072B] flex items-center justify-between gap-2 overflow-x-auto custom-scrollbar shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  setActiveTab(tab.id);
                }}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-[4px] text-xs font-sans font-semibold transition cursor-pointer whitespace-nowrap shrink-0 border ${
                  isActive
                    ? 'bg-white/15 text-white border-white/30 shadow-sm'
                    : 'bg-white/5 text-[#B6A6D8] border-white/8 hover:text-white hover:bg-white/10'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Global Quick Google Account Status */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs font-sans shrink-0">
          {isGoogleAuth && googleUser ? (
            <span className="text-emerald-300 text-[11px] font-medium truncate max-w-[180px]">
              Google: {googleUser.email || googleUser.displayName}
            </span>
          ) : (
            <span className="text-[#B6A6D8]/75 text-[11px]">
              Drive chưa liên kết
            </span>
          )}
        </div>
      </div>

      {/* Main Tab Panels */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {activeTab === 'EXCEL_TEXT' && (
          <BulkQuestionImportModal
            isOpen={true}
            isEmbeddedPanel={true}
            onClose={onClose}
            onImportSuccess={handleSuccess}
            initialDriveFile={driveFileForExcel}
          />
        )}

        {activeTab === 'AI_GENERATOR' && (
          <BulkQuestionGeneratorModal
            isOpen={true}
            isEmbeddedPanel={true}
            onClose={onClose}
            onQuestionsAdded={handleGeneratedQuestionsAdded}
          />
        )}

        {activeTab === 'SCANNER' && (
          <GeminiCameraDocumentScannerModal
            isOpen={true}
            isEmbeddedPanel={true}
            onClose={onClose}
            onImportSuccess={handleSuccess}
          />
        )}

        {activeTab === 'DRIVE' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-5 bg-[#0D0420] text-[#F5EFF9] custom-scrollbar">
            {/* Drive Connection Status Card */}
            <div className="p-4 sm:p-5 rounded-[6px] bg-[#160A2A] border border-white/12 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-[6px] bg-purple-500/20 border border-purple-400/35 flex items-center justify-center text-purple-300 shrink-0">
                    <HardDrive className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-sm">Google Drive Workspace Integration</h3>
                    <p className="text-xs text-[#B6A6D8] mt-0.5">
                      Duyệt và đồng bộ trực tiếp tài liệu từ Google Drive của bạn vào hệ thống khảo thí BTI 2026.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isGoogleAuth ? (
                    <button
                      type="button"
                      onClick={handleGoogleSignOut}
                      className="px-3 py-1.5 rounded-[4px] bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Đăng xuất Google</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={isDrivePickerLoading}
                      className="px-4 py-1.5 rounded-[4px] bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-md disabled:opacity-50"
                    >
                      {isDrivePickerLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogIn className="w-3.5 h-3.5" />}
                      <span>Đăng nhập Google Account</span>
                    </button>
                  )}
                </div>
              </div>

              {driveError && (
                <div className="p-3 rounded-[4px] bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{driveError}</span>
                </div>
              )}
            </div>

            {/* Quick Picker Launchers */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-white/90 uppercase tracking-wide">
                Chọn danh mục tệp để mở Picker
              </label>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => handleOpenDrivePicker('SPREADSHEETS')}
                  disabled={isDrivePickerLoading}
                  className="p-4 rounded-[6px] bg-[#190839] hover:bg-[#230c4e] border border-emerald-400/30 hover:border-emerald-400/60 text-left transition space-y-2 group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-[4px] bg-emerald-500/15 flex items-center justify-center text-emerald-300">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-white text-xs group-hover:text-emerald-300 transition">
                      Google Sheets &amp; Excel (.xlsx, .csv)
                    </div>
                    <div className="text-[11px] text-[#B6A6D8] mt-0.5">
                      Tự động tải về và nạp vào Trình bóc tách Bảng tính.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenDrivePicker('DOCS')}
                  disabled={isDrivePickerLoading}
                  className="p-4 rounded-[6px] bg-[#190839] hover:bg-[#230c4e] border border-sky-400/30 hover:border-sky-400/60 text-left transition space-y-2 group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-[4px] bg-sky-500/15 flex items-center justify-center text-sky-300">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-white text-xs group-hover:text-sky-300 transition">
                      Google Docs &amp; Tệp văn bản
                    </div>
                    <div className="text-[11px] text-[#B6A6D8] mt-0.5">
                      Chuyển sang Quét văn bản OCR bằng Gemini AI.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenDrivePicker('PDFS')}
                  disabled={isDrivePickerLoading}
                  className="p-4 rounded-[6px] bg-[#190839] hover:bg-[#230c4e] border border-amber-400/30 hover:border-amber-400/60 text-left transition space-y-2 group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-[4px] bg-amber-500/15 flex items-center justify-center text-amber-300">
                    <Camera className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-white text-xs group-hover:text-amber-300 transition">
                      Tệp PDF &amp; Ảnh Đề Thi
                    </div>
                    <div className="text-[11px] text-[#B6A6D8] mt-0.5">
                      Bóc tách tự động các câu hỏi dạng ảnh hoặc tài liệu scan.
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Instruction Banner */}
            <div className="p-4 rounded-[6px] bg-[#160A2A]/70 border border-white/8 text-xs text-[#B6A6D8] space-y-2 leading-relaxed">
              <div className="flex items-center gap-2 text-white font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Quy trình tích hợp Google Drive BTI 2026:</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-[11.5px] ml-1">
                <li>Khi bạn chọn bảng tính Google Sheets, hệ thống sẽ tự động xuất định dạng phù hợp và chuyển vào Tab 1 để ánh xạ cột.</li>
                <li>Tài liệu dạng Google Docs, PDF hoặc ảnh chụp đề thi sẽ được chuyển qua Tab 3 để xử lý qua mô hình Gemini Flash OCR.</li>
                <li>Mọi tệp đều được xử lý trực tiếp an toàn trên trình duyệt mà không lưu trữ thông tin xác thực lên máy chủ trung gian.</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </ResponsiveModal>
  );
};
