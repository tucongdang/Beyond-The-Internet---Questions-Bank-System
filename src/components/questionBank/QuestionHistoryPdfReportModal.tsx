import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Printer,
  FileText,
  ZoomIn,
  ZoomOut,
  SlidersHorizontal
} from 'lucide-react';
import { QuestionItem, QuestionVersion, QuestionActivityLog } from '../../types';
import { questionBankManager } from '../../services/questionBankManager';
import { DIGITAL_COMPETENCY_DOMAINS, COGNITIVE_LEVELS } from '../../data/digitalCompetencyData';
import { DIFFICULTY_CONFIGS } from './DifficultyBadgeAndMeter';
import { vibrateTap } from '../../utils/hapticUtils';
import { soundFx } from '../../services/audioEffects';
import { ResponsiveModal } from '../ui/ResponsiveModal';

export interface QuestionHistoryPdfReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  question: QuestionItem | null;
}

export const QuestionHistoryPdfReportModal: React.FC<QuestionHistoryPdfReportModalProps> = ({
  isOpen,
  onClose,
  question
}) => {
  const [zoomLevel, setZoomLevel] = useState<number>(95);
  const [includeDiffs, setIncludeDiffs] = useState<boolean>(true);
  const [includeLogs, setIncludeLogs] = useState<boolean>(true);
  const [includeLegal, setIncludeLegal] = useState<boolean>(true);
  const [includeSignOff, setIncludeSignOff] = useState<boolean>(true);
  const [ecoMode, setEcoMode] = useState<boolean>(false);
  const [paperSize, setPaperSize] = useState<'a4' | 'letter'>('a4');
  const [customExaminer] = useState<string>('Hội đồng Chấm & Thẩm định BTI 2026');

  const reportRef = useRef<HTMLDivElement>(null);

  const versions: QuestionVersion[] = useMemo(() => {
    if (!question) return [];
    return questionBankManager.getQuestionVersions(question.id);
  }, [question, question?.versions]);

  const logs: QuestionActivityLog[] = useMemo(() => {
    if (!question) return [];
    return question.activity_logs || [];
  }, [question, question?.activity_logs]);

  const reportDate = useMemo(() => {
    const now = new Date();
    return {
      full: now.toLocaleDateString('vi-VN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      iso: now.toISOString().slice(0, 10),
      time: now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };
  }, []);

  const handlePrint = () => {
    soundFx.playClick();
    vibrateTap();
    window.print();
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault();
        handlePrint();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!question) return null;

  const cognitiveInfo = question.cognitive_level ? COGNITIVE_LEVELS[question.cognitive_level] : null;
  const domainInfo = question.digital_competency_domain ? DIGITAL_COMPETENCY_DOMAINS[question.digital_competency_domain] : null;
  const difficultyConf = DIFFICULTY_CONFIGS[question.cognitive_level || 'THONG_HIEU'];
  const correctOptionLetter = (question.correct_key || '').trim().toUpperCase();

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="6xl"
      zIndexClass="z-[9999999]"
      panelClassName="lg:h-[92vh]"
      title={
        <span className="flex items-center gap-2 flex-wrap">
          <span>Xuất báo cáo lịch sử &amp; thẩm định (PDF)</span>
          <span className="px-2 py-0.5 rounded-[4px] bg-theme-accent text-[#190839] font-mono tabular-nums text-[11px] font-bold">
            {question.id}
          </span>
        </span>
      }
      subtitle="Bản in chuẩn hóa A4 kèm lịch sử phiên bản, nhật ký thay đổi và chữ ký hội đồng"
      icon={
        <div className="w-9 h-9 rounded-[6px] bg-rose-500/15 text-rose-300 border border-rose-400/35 flex items-center justify-center">
          <FileText className="w-4 h-4" />
        </div>
      }
      headerRight={
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1 bg-[#0D0420] p-0.5 rounded-[4px] border border-white/12 text-xs font-mono tabular-nums">
            <button
              type="button"
              onClick={() => setZoomLevel((prev) => Math.max(60, prev - 10))}
              className="p-1 text-[#B6A6D8] hover:text-white rounded-[3px] hover:bg-white/10 cursor-pointer"
              title="Thu nhỏ"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1 text-[11px] text-theme-accent font-bold w-10 text-center">
              {zoomLevel}%
            </span>
            <button
              type="button"
              onClick={() => setZoomLevel((prev) => Math.min(130, prev + 10))}
              className="p-1 text-[#B6A6D8] hover:text-white rounded-[3px] hover:bg-white/10 cursor-pointer"
              title="Phóng to"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            id="btn-print-pdf-report"
            onClick={handlePrint}
            className="px-3.5 py-1.5 rounded-[4px] bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition"
            title="Mở hộp thoại In / Lưu thành tệp PDF (Ctrl+P)"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">In / Lưu PDF</span>
          </button>
        </div>
      }
      bodyClassName="!p-0 flex-1 overflow-y-auto lg:overflow-hidden flex flex-col font-sans"
    >
      {/* MAIN BODY: OPTIONS SIDEBAR + PDF PREVIEW CANVAS */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 lg:overflow-hidden">
        {/* LEFT: SETTINGS PANEL */}
        <div className="w-full md:w-72 bg-[#160A2A] border-b md:border-b-0 md:border-r border-white/10 p-4 space-y-4 md:overflow-y-auto shrink-0 text-xs custom-scrollbar">
          <div>
            <h3 className="text-xs font-bold text-theme-accent flex items-center gap-1.5 pb-2 border-b border-white/10">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Cấu hình xuất báo cáo</span>
            </h3>
          </div>

          <div className="space-y-2">
            <span className="text-[11px] text-[#B6A6D8] font-semibold block">Nội dung đính kèm</span>

            {[
              { label: 'Bảng so sánh phiên bản (Diffs)', checked: includeDiffs, setter: setIncludeDiffs },
              { label: 'Nhật ký thẩm định & hoạt động', checked: includeLogs, setter: setIncludeLogs },
              { label: 'Căn cứ pháp lý & tài liệu số', checked: includeLegal, setter: setIncludeLegal },
              { label: 'Khung chữ ký Hội đồng thẩm định', checked: includeSignOff, setter: setIncludeSignOff },
              { label: 'Tiết kiệm mực (Đen trắng chuẩn)', checked: ecoMode, setter: setEcoMode },
            ].map((item) => (
              <label
                key={item.label}
                className="flex items-center gap-2 p-2.5 rounded-[4px] bg-[#190839] border border-white/10 cursor-pointer hover:border-white/25 transition"
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.setter(e.target.checked)}
                  className="rounded accent-theme-accent cursor-pointer"
                />
                <span className="text-[#E5DBF7]">{item.label}</span>
              </label>
            ))}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-white/10">
            <span className="text-[11px] text-[#B6A6D8] font-semibold block">Khổ giấy</span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setPaperSize('a4')}
                className={`p-1.5 rounded-[4px] border text-center font-semibold cursor-pointer transition ${
                  paperSize === 'a4'
                    ? 'bg-theme-accent text-[#190839] border-theme-accent'
                    : 'bg-[#190839] border-white/12 text-[#B6A6D8] hover:text-white'
                }`}
              >
                Khổ A4
              </button>
              <button
                type="button"
                onClick={() => setPaperSize('letter')}
                className={`p-1.5 rounded-[4px] border text-center font-semibold cursor-pointer transition ${
                  paperSize === 'letter'
                    ? 'bg-theme-accent text-[#190839] border-theme-accent'
                    : 'bg-[#190839] border-white/12 text-[#B6A6D8] hover:text-white'
                }`}
              >
                US Letter
              </button>
            </div>
          </div>

          <div className="p-3 rounded-[4px] bg-[#190839] border border-white/12 space-y-1.5 text-[11px] text-[#E5DBF7]">
            <div className="flex justify-between">
              <span className="text-[#B6A6D8]">Số phiên bản:</span>
              <span className="font-bold font-mono tabular-nums text-white">{versions.length} bản ghi</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#B6A6D8]">Nhật ký thẩm định:</span>
              <span className="font-bold font-mono tabular-nums text-white">{logs.length} sự kiện</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#B6A6D8]">Trạng thái:</span>
              <span className="font-bold text-emerald-300">
                {question.approval_status === 'APPROVED' ? 'Đã phê duyệt' : 'Chờ duyệt'}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT: PDF DOCUMENT PREVIEW CANVAS */}
        <div className="flex-1 bg-[#0D0420] p-4 sm:p-6 overflow-auto flex justify-center items-start custom-scrollbar">
          <div
            id="printable-question-history-report"
            ref={reportRef}
            style={{
              transform: `scale(${zoomLevel / 100})`,
              transformOrigin: 'top center',
              width: paperSize === 'a4' ? '210mm' : '216mm',
              minHeight: paperSize === 'a4' ? '297mm' : '279mm'
            }}
            className={`bg-white text-slate-900 shadow-2xl p-8 sm:p-10 font-sans transition-transform duration-200 border border-slate-300 print:m-0 print:border-none print:shadow-none print:w-full print:p-6 ${
              ecoMode ? 'filter grayscale contrast-125' : ''
            }`}
          >
            {/* DOCUMENT HEADER */}
            <div className="border-b-2 border-slate-800 pb-4 mb-5">
              <div className="flex items-start justify-between gap-4">
                <div className="text-left">
                  <p className="text-[11px] font-bold tracking-wider text-slate-700 uppercase">
                    BỘ GIÁO DỤC VÀ ĐÀO TẠO · HỘI ĐỒNG THẨM ĐỊNH BTI 2026
                  </p>
                  <p className="text-[10px] text-slate-500">
                    HỘI THI ĐÁNH GIÁ NĂNG LỰC SỐ HỌC SINH (BEYOND THE INTERNET)
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums text-[10.5px] text-slate-600">
                  <p className="font-bold text-slate-900">
                    MÃ ĐỀ: <span className="text-red-700 font-black">{question.id}</span>
                  </p>
                  <p>
                    Ngày xuất: {reportDate.iso} {reportDate.time}
                  </p>
                </div>
              </div>

              <div className="text-center mt-4">
                <h1 className="text-xl font-black uppercase tracking-tight text-slate-900">
                  PHIẾU THẨM ĐỊNH VÀ LỊCH SỬ PHIÊN BẢN CÂU HỎI
                </h1>
                <p className="text-xs text-slate-600 font-serif italic mt-0.5">
                  (Question Audit, Pedagogy Validation &amp; Version Evolution Report)
                </p>
              </div>
            </div>

            {/* 1. BASIC QUESTION METADATA MATRIX */}
            <div className="mb-5 bg-slate-50 border border-slate-300 rounded p-3 text-xs">
              <h3 className="font-bold text-slate-900 text-xs uppercase mb-2 pb-1 border-b border-slate-200 flex items-center justify-between">
                <span>1. THÔNG TIN ĐỊNH DANH &amp; PHÂN LOẠI SƯ PHẠM</span>
                <span
                  className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                    question.approval_status === 'APPROVED'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border border-amber-300'
                  }`}
                >
                  {question.approval_status === 'APPROVED' ? '✓ ĐÃ PHÊ DUYỆT PHÁT HÀNH' : '• ĐANG CHỜ RÀ SOÁT / BẢN NHÁP'}
                </span>
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-2 gap-x-4 text-[11.5px]">
                <div>
                  <span className="text-slate-500 block text-[10px]">Phần thi (Round):</span>
                  <span className="font-bold text-slate-800">{question.round_name || 'Vòng thi BTI'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Mức độ nhận thức:</span>
                  <span className="font-bold text-slate-800">
                    {cognitiveInfo
                      ? `${cognitiveInfo.name} (${difficultyConf?.label || 'Bậc'})`
                      : question.cognitive_level || 'Thông hiểu'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Điểm số &amp; Thời gian:</span>
                  <span className="font-bold text-slate-800 font-mono tabular-nums">
                    +{question.points || 10} điểm / {question.time_limit || 15}s
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block text-[10px]">Miền năng lực số (DigComp 2.2):</span>
                  <span className="font-bold text-slate-800">
                    {domainInfo ? `${domainInfo.name}` : question.digital_competency_domain || 'Năng lực số'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Chủ đề &amp; Danh mục:</span>
                  <span className="font-bold text-slate-800">{question.category || 'An toàn & Pháp luật số'}</span>
                </div>
              </div>
            </div>

            {/* 2. CURRENT ACTIVE CONTENT */}
            <div className="mb-5 border border-slate-300 rounded p-3 text-xs bg-white">
              <h3 className="font-bold text-slate-900 text-xs uppercase mb-2 pb-1 border-b border-slate-200">
                2. NỘI DUNG CÂU HỎI HIỆN TẠI (ACTIVE REPOSITORY SNAPSHOT)
              </h3>

              <div className="mb-3">
                <span className="text-[10.5px] font-bold text-slate-600 block mb-1">Đề bài câu hỏi:</span>
                <div className="p-3 bg-slate-50 rounded border border-slate-200 font-medium text-slate-900 leading-relaxed text-[12.5px]">
                  {question.question_text || '(Không có nội dung)'}
                </div>
              </div>

              {question.options && Object.keys(question.options).length > 0 && (
                <div className="mb-3">
                  <span className="text-[10.5px] font-bold text-slate-600 block mb-1">
                    Phương án lựa chọn &amp; Đáp án đúng:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11.5px]">
                    {Object.entries(question.options)
                      .filter(([k]) => ['A', 'B', 'C', 'D'].includes(k.toUpperCase()))
                      .map(([key, val]) => {
                        const isCorrect = key.toUpperCase() === correctOptionLetter;
                        return (
                          <div
                            key={key}
                            className={`p-2 rounded border flex items-start gap-2 ${
                              isCorrect
                                ? 'bg-emerald-50 border-emerald-400 font-bold text-emerald-950'
                                : 'bg-slate-50 border-slate-200 text-slate-700'
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-xs font-mono font-bold ${
                                isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-700'
                              }`}
                            >
                              {key}
                            </span>
                            <span className="flex-1">{String(val)}</span>
                            {isCorrect && (
                              <span className="text-[10px] font-bold text-emerald-700 shrink-0">[ĐÚNG]</span>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 text-[11px]">
                <div>
                  <span className="font-bold text-slate-700 block mb-0.5">Lời giải &amp; Giải thích sư phạm:</span>
                  <p className="text-slate-800 leading-normal bg-slate-50 p-2 rounded border border-slate-200">
                    {question.explanation || '(Chưa có giải thích chi tiết)'}
                  </p>
                </div>
                {includeLegal && (
                  <div>
                    <span className="font-bold text-slate-700 block mb-0.5">Căn cứ pháp lý &amp; Tham chiếu:</span>
                    <p className="text-slate-800 leading-normal bg-slate-50 p-2 rounded border border-slate-200">
                      {question.legal_reference || 'Thông tư 08/2023/TT-BGDĐT, Luật An ninh mạng 2018.'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* 3. VERSION HISTORY AUDIT TABLE */}
            <div className="mb-5 border border-slate-300 rounded p-3 text-xs bg-white">
              <h3 className="font-bold text-slate-900 text-xs uppercase mb-2 pb-1 border-b border-slate-200 flex items-center justify-between">
                <span>3. BẢNG TIẾN TRÌNH LỊCH SỬ PHIÊN BẢN (VERSION AUDIT TRAIL)</span>
                <span className="text-[10px] text-slate-500 font-normal">
                  Tổng cộng: <strong className="font-mono tabular-nums">{versions.length}</strong> phiên bản
                </span>
              </h3>

              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-700">
                    <th className="p-1.5 font-bold">Phiên bản</th>
                    <th className="p-1.5 font-bold">Thời gian</th>
                    <th className="p-1.5 font-bold">Người thực hiện</th>
                    <th className="p-1.5 font-bold">Hành động / Thao tác</th>
                    <th className="p-1.5 font-bold text-right">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {versions.map((ver, idx) => (
                    <tr key={ver.id || idx} className={idx === 0 ? 'bg-purple-50/50 font-bold' : ''}>
                      <td className="p-1.5 font-mono tabular-nums text-purple-900">
                        {ver.versionNumber ? `v${ver.versionNumber.toFixed(1)}` : `v1.${versions.length - idx}`}
                        {idx === 0 && (
                          <span className="ml-1 text-[9px] px-1 bg-purple-200 text-purple-800 rounded font-sans font-normal">
                            Hiện hành
                          </span>
                        )}
                      </td>
                      <td className="p-1.5 font-mono tabular-nums text-slate-600">
                        {new Date(ver.timestamp).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td className="p-1.5 text-slate-800">{ver.modifiedBy || 'Hội đồng BTI'}</td>
                      <td className="p-1.5 text-slate-700">
                        {ver.changeSummary ||
                          (idx === versions.length - 1 ? 'Khởi tạo câu hỏi ban đầu' : 'Cập nhật nội dung & sư phạm')}
                      </td>
                      <td className="p-1.5 text-right">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            (ver.snapshot?.approval_status || question.approval_status) === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {(ver.snapshot?.approval_status || question.approval_status) === 'APPROVED'
                            ? 'Đã duyệt'
                            : 'Chờ duyệt'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 4. DETAILED VERSION DIFFS */}
            {includeDiffs && versions.length > 1 && (
              <div className="mb-5 border border-slate-300 rounded p-3 text-xs bg-white">
                <h3 className="font-bold text-slate-900 text-xs uppercase mb-2 pb-1 border-b border-slate-200">
                  4. CHI TIẾT THAY ĐỔI QUA CÁC PHIÊN BẢN (EVOLUTION DETAILS)
                </h3>

                <div className="space-y-3 text-[11.5px]">
                  {versions.slice(0, 3).map((ver, idx) => (
                    <div key={ver.id || idx} className="p-2.5 rounded bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-800 mb-1 border-b border-slate-200 pb-1">
                        <span>
                          Phiên bản v{ver.versionNumber ? ver.versionNumber.toFixed(1) : `1.${versions.length - idx}`} (
                          {ver.changeSummary || 'Hiệu chỉnh'})
                        </span>
                        <span className="text-slate-500 font-normal">
                          {new Date(ver.timestamp).toLocaleString('vi-VN')} · Bởi {ver.modifiedBy || 'Hệ thống'}
                        </span>
                      </div>
                      <p className="text-slate-700 italic">"{ver.snapshot?.question_text || question.question_text}"</p>
                      {ver.snapshot?.correct_key && (
                        <div className="mt-1 text-[10.5px] text-slate-600">
                          Đáp án ghi nhận: <strong className="font-mono">{ver.snapshot.correct_key}</strong> | Mức độ:{' '}
                          <strong>{ver.snapshot?.cognitive_level || 'Thông hiểu'}</strong>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. ACTIVITY LOGS */}
            {includeLogs && logs.length > 0 && (
              <div className="mb-5 border border-slate-300 rounded p-3 text-xs bg-white">
                <h3 className="font-bold text-slate-900 text-xs uppercase mb-2 pb-1 border-b border-slate-200">
                  5. NHẬT KÝ THẨM ĐỊNH &amp; PHÊ DUYỆT (AUDIT LOGS)
                </h3>

                <ul className="space-y-1.5 text-[11px]">
                  {logs.map((log, idx) => (
                    <li
                      key={log.id || idx}
                      className="flex items-start justify-between gap-2 p-1.5 bg-slate-50 rounded border border-slate-200"
                    >
                      <div>
                        <span className="font-bold text-slate-900 font-mono mr-2">[{log.action || 'HOẠT ĐỘNG'}]</span>
                        <span className="text-slate-700">{log.details || 'Thực hiện thẩm định tiêu chuẩn.'}</span>
                      </div>
                      <span className="text-[10px] font-mono tabular-nums text-slate-500 shrink-0">
                        {new Date(log.timestamp).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 6. OFFICIAL SIGN-OFF CERTIFICATION BOX */}
            {includeSignOff && (
              <div className="mt-8 pt-4 border-t-2 border-slate-800 text-xs">
                <div className="text-right text-[11px] font-serif italic text-slate-600 mb-3">
                  Hà Nội, {reportDate.full}
                </div>
                <div className="grid grid-cols-3 text-center gap-4 text-[11.5px]">
                  <div>
                    <p className="font-bold uppercase text-slate-800">NGƯỜI BIÊN SOẠN</p>
                    <p className="text-[10px] text-slate-500 italic">(Ký và ghi rõ họ tên)</p>
                    <div className="h-16 flex items-end justify-center font-serif text-slate-600 italic">
                      {question.created_by || 'Hội đồng Biên soạn BTI'}
                    </div>
                  </div>

                  <div>
                    <p className="font-bold uppercase text-slate-800">THẨM ĐỊNH SƯ PHẠM</p>
                    <p className="text-[10px] text-slate-500 italic">(Ký và ghi rõ họ tên)</p>
                    <div className="h-16 flex items-end justify-center font-serif text-slate-600 italic">
                      {customExaminer}
                    </div>
                  </div>

                  <div>
                    <p className="font-bold uppercase text-slate-800">TRƯỞNG BAN ĐỀ THI</p>
                    <p className="text-[10px] text-slate-500 italic">(Ký duyệt phát hành)</p>
                    <div className="h-16 flex items-end justify-center font-serif text-slate-600 italic">
                      Ban Chỉ Đạo BTI 2026
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* FOOTER NOTICE */}
            <div className="mt-8 pt-2 border-t border-slate-300 flex justify-between items-center text-[9.5px] text-slate-500 font-mono">
              <span>Hội thi Beyond The Internet (BTI 2026) · Bộ Giáo dục và Đào tạo</span>
              <span>
                Trang 1/1 · Mã kiểm tra: {question.id}-{Date.now().toString().slice(-6)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </ResponsiveModal>
  );
};
