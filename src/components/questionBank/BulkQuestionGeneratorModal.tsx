import React, { useState } from 'react';
import { 
  Sparkles, 
  Terminal, 
  Layers, 
  CheckCircle2, 
  AlertCircle, 
  RotateCw, 
  Edit3, 
  Trash2, 
  Scale, 
  Zap
} from 'lucide-react';
import { 
  QuestionItem, 
  CompetitionStage, 
  CognitiveLevel, 
  DigitalCompetencyDomainKey, 
  QuestionRoundFormat 
} from '../../types';
import { 
  DIGITAL_COMPETENCY_DOMAINS, 
  COMPETITION_STAGES
} from '../../data/digitalCompetencyData';
import { questionBankManager } from '../../services/questionBankManager';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap, vibrateSuccess, vibrateError } from '../../utils/hapticUtils';
import { ResponsiveModal } from '../ui/ResponsiveModal';

export interface BulkQuestionGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onQuestionsAdded?: (questions: QuestionItem[]) => void;
  isEmbeddedPanel?: boolean;
}

export const BulkQuestionGeneratorModal: React.FC<BulkQuestionGeneratorModalProps> = ({
  isOpen,
  onClose,
  onQuestionsAdded,
  isEmbeddedPanel = false
}) => {
  // Form Configurations
  const [topic, setTopic] = useState<string>('Bảo mật tài khoản, xác thực 2 lớp (2FA) và phòng chống tấn công lừa đảo trực tuyến');
  const [quantity, setQuantity] = useState<number>(5);
  const [stage, setStage] = useState<CompetitionStage>('BAN_KET_1');
  const [domain, setDomain] = useState<DigitalCompetencyDomainKey>('MIEN_4');
  const [roundFormat] = useState<QuestionRoundFormat>('KHOI_DONG_RIENG');
  const [cognitiveLevel, setCognitiveLevel] = useState<string>('AUTO');
  const [legalReference, setLegalReference] = useState<string>('Khoản 2 Điều 4 Thông tư 02/2025/TT-BGDĐT & Nghị định 13/2023/NĐ-CP');
  const [customRequirements, setCustomRequirements] = useState<string>('Đưa ra các tình huống thực tiễn sinh viên đại học thường gặp.');

  // Execution States
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedQuestions, setGeneratedQuestions] = useState<QuestionItem[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [stepsTimeline, setStepsTimeline] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'QUESTIONS' | 'SANDBOX_STEPS'>('QUESTIONS');
  const [isSavedSuccess, setIsSavedSuccess] = useState<boolean>(false);

  // Editing single item state
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);

  // Quick Presets for BTI 2026
  const BTI_PRESETS = [
    {
      title: 'Miền 4: An toàn & Bảo mật Số',
      domain: 'MIEN_4' as DigitalCompetencyDomainKey,
      topic: 'Nhận diện bẫy lừa đảo mạng xã hội, phòng chống Deepfake và bảo vệ mật khẩu OTP/Passkey',
      legal: 'Nghị định 13/2023/NĐ-CP & Thông tư 02/2025/TT-BGDĐT'
    },
    {
      title: 'Miền 3: Sáng tạo Nội dung & GenAI',
      domain: 'MIEN_3' as DigitalCompetencyDomainKey,
      topic: 'Sử dụng công cụ Trí tuệ Nhân tạo tạo sinh (GenAI) tuân thủ liêm chính học thuật và bản quyền số',
      legal: 'Thông tư 02/2025/TT-BGDĐT & Luật Sở hữu Trí tuệ'
    },
    {
      title: 'Miền 1: Dữ liệu & Thông tin Số',
      domain: 'MIEN_1' as DigitalCompetencyDomainKey,
      topic: 'Kỹ năng tìm kiếm tài liệu học thuật số, nhận diện tin giả (Fake News) và đánh giá độ tin cậy dữ liệu',
      legal: 'Khoản 1 Điều 3 Thông tư 02/2025/TT-BGDĐT'
    },
    {
      title: 'Miền 6: Ứng dụng AI & Công nghệ Mới',
      domain: 'MIEN_6' as DigitalCompetencyDomainKey,
      topic: 'Tư duy Prompt Engineering, ứng dụng AI giải quyết vấn đề thực tiễn và định hướng nghề nghiệp số',
      legal: 'Chuẩn năng lực số Châu Âu DigComp 2.2 & TT 02/2025'
    }
  ];

  const handleApplyPreset = (preset: typeof BTI_PRESETS[0]) => {
    vibrateTap();
    soundFx.playClick();
    setDomain(preset.domain);
    setTopic(preset.topic);
    setLegalReference(preset.legal);
  };

  const handleGenerate = async () => {
    if (!topic.trim() || isGenerating) return;

    vibrateTap();
    soundFx.playClick();
    setIsGenerating(true);
    setErrorMsg(null);
    setGeneratedQuestions([]);
    setSelectedIndices(new Set());
    setStepsTimeline([]);
    setIsSavedSuccess(false);

    try {
      const res = await fetch('/api/ai/antigravity-bulk-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim(),
          quantity,
          domain,
          stage,
          roundFormat,
          cognitiveLevel,
          legalReference: legalReference.trim(),
          customRequirements: customRequirements.trim()
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Lỗi khi sinh câu hỏi hàng loạt bằng Agent Antigravity.');
      }

      const qList: QuestionItem[] = data.questions || [];
      setGeneratedQuestions(qList);
      setStepsTimeline(data.steps || []);
      // Select all by default
      setSelectedIndices(new Set(qList.map((_, i) => i)));
      soundFx.playPacingChime('complete');
      vibrateSuccess();
    } catch (err: any) {
      console.error(err);
      soundFx.playError();
      vibrateError();
      setErrorMsg(err.message || 'Lỗi kết nối máy chủ sinh câu hỏi Agent Antigravity.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleToggleSelectAll = () => {
    vibrateTap();
    if (selectedIndices.size === generatedQuestions.length) {
      setSelectedIndices(new Set());
    } else {
      setSelectedIndices(new Set(generatedQuestions.map((_, i) => i)));
    }
  };

  const handleToggleSelect = (idx: number) => {
    vibrateTap();
    const next = new Set(selectedIndices);
    if (next.has(idx)) {
      next.delete(idx);
    } else {
      next.add(idx);
    }
    setSelectedIndices(next);
  };

  const handleDeleteQuestion = (idx: number) => {
    vibrateTap();
    soundFx.playClick();
    const updated = generatedQuestions.filter((_, i) => i !== idx);
    setGeneratedQuestions(updated);
    const nextSelected = new Set<number>();
    selectedIndices.forEach(i => {
      if (i < idx) nextSelected.add(i);
      else if (i > idx) nextSelected.add(i - 1);
    });
    setSelectedIndices(nextSelected);
  };

  const handleSaveToBank = () => {
    if (selectedIndices.size === 0) return;
    vibrateSuccess();
    soundFx.playPacingChime('complete');

    const toSave = generatedQuestions.filter((_, i) => selectedIndices.has(i));
    toSave.forEach(q => {
      questionBankManager.addQuestion(q);
    });

    setIsSavedSuccess(true);
    if (onQuestionsAdded) {
      onQuestionsAdded(toSave);
    }

    setTimeout(() => {
      onClose();
    }, 1200);
  };

  const handleSaveEditedQuestion = () => {
    if (editingIndex === null || !editingQuestion) return;
    vibrateTap();
    const updated = [...generatedQuestions];
    updated[editingIndex] = editingQuestion;
    setGeneratedQuestions(updated);
    setEditingIndex(null);
    setEditingQuestion(null);
  };

  if (!isOpen && !isEmbeddedPanel) return null;

  const generatorBody = (
    <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden bg-[#0D0420] text-[#F5EFF9] h-full">
      {/* Left Column: Generator Parameters */}
      <div className="w-full md:w-5/12 p-4 border-b md:border-b-0 md:border-r border-white/10 flex flex-col gap-3.5 overflow-y-auto custom-scrollbar shrink-0 bg-[#14072B]/60">
            {/* Presets Row */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-sans font-semibold text-sky-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span>Mẫu Cấu Hình Đề Thi 6 Miền Năng Lực</span>
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {BTI_PRESETS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    disabled={isGenerating}
                    className="text-left p-2 rounded-[4px] bg-[#160A2A] hover:bg-white/[0.06] border border-white/12 hover:border-theme-accent/40 transition text-xs font-sans group cursor-pointer"
                  >
                    <div className="font-semibold text-white text-[11.5px] group-hover:text-theme-accent truncate">
                      {p.title}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Topic Input */}
            <div className="space-y-1">
              <label className="text-[11px] font-sans font-semibold text-[#B6A6D8] block">
                Chủ đề / Yêu cầu trọng tâm <span className="text-rose-400">*</span>
              </label>
              <textarea
                rows={2}
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="Nhập chủ đề khảo thí chi tiết..."
                disabled={isGenerating}
                className="w-full p-2.5 rounded-[4px] bg-[#0D0420] border border-white/15 focus:border-theme-accent text-xs text-white outline-none resize-none font-sans"
              />
            </div>

            {/* Quantity & Domain Selector */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-sans font-semibold text-[#B6A6D8] mb-1 block">
                  Số lượng câu (<span className="font-mono tabular-nums">{quantity}</span> câu)
                </label>
                <select
                  value={quantity}
                  onChange={e => setQuantity(parseInt(e.target.value, 10))}
                  disabled={isGenerating}
                  className="w-full p-2 rounded-[4px] bg-[#0D0420] border border-white/15 focus:border-theme-accent text-xs font-sans text-white outline-none"
                >
                  <option value={3} className="bg-[#190839]">3 câu hỏi</option>
                  <option value={5} className="bg-[#190839]">5 câu hỏi (Chuẩn lượt)</option>
                  <option value={10} className="bg-[#190839]">10 câu hỏi (Bộ đề)</option>
                  <option value={15} className="bg-[#190839]">15 câu hỏi (Vòng Bán Kết)</option>
                  <option value={20} className="bg-[#190839]">20 câu hỏi (Đầy đủ)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-sans font-semibold text-[#B6A6D8] mb-1 block">
                  Miền Năng Lực Số
                </label>
                <select
                  value={domain}
                  onChange={e => setDomain(e.target.value as DigitalCompetencyDomainKey)}
                  disabled={isGenerating}
                  className="w-full p-2 rounded-[4px] bg-[#0D0420] border border-white/15 focus:border-theme-accent text-xs font-sans text-white outline-none"
                >
                  {Object.values(DIGITAL_COMPETENCY_DOMAINS).map(d => (
                    <option key={d.key} value={d.key} className="bg-[#190839]">
                      {d.code}: {d.name.slice(0, 22)}...
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Stage & Round Format */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-sans font-semibold text-[#B6A6D8] mb-1 block">
                  Vòng thi mục tiêu
                </label>
                <select
                  value={stage}
                  onChange={e => setStage(e.target.value as CompetitionStage)}
                  disabled={isGenerating}
                  className="w-full p-2 rounded-[4px] bg-[#0D0420] border border-white/15 focus:border-theme-accent text-xs font-sans text-white outline-none"
                >
                  {Object.entries(COMPETITION_STAGES).map(([k, st]) => (
                    <option key={k} value={k} className="bg-[#190839]">{st.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-sans font-semibold text-[#B6A6D8] mb-1 block">
                  Phân bổ Cấp độ nhận thức
                </label>
                <select
                  value={cognitiveLevel}
                  onChange={e => setCognitiveLevel(e.target.value)}
                  disabled={isGenerating}
                  className="w-full p-2 rounded-[4px] bg-[#0D0420] border border-white/15 focus:border-theme-accent text-xs font-sans text-white outline-none"
                >
                  <option value="AUTO" className="bg-[#190839]">Tự động cân bằng 4 cấp độ</option>
                  <option value="NHAN_BIET" className="bg-[#190839]">Nhận biết (NB)</option>
                  <option value="THONG_HIEU" className="bg-[#190839]">Thông hiểu (TH)</option>
                  <option value="VAN_DUNG" className="bg-[#190839]">Vận dụng (VD)</option>
                  <option value="VAN_DUNG_CAO" className="bg-[#190839]">Vận dụng cao (VDC)</option>
                </select>
              </div>
            </div>

            {/* Legal Reference & Custom notes */}
            <div className="space-y-1">
              <label className="text-[11px] font-sans font-semibold text-[#B6A6D8] block">
                Căn cứ pháp lý tham chiếu
              </label>
              <input
                type="text"
                value={legalReference}
                onChange={e => setLegalReference(e.target.value)}
                placeholder="VD: Thông tư 02/2025/TT-BGDĐT, Nghị định 13/2023/NĐ-CP..."
                disabled={isGenerating}
                className="w-full p-2 rounded-[4px] bg-[#0D0420] border border-white/15 focus:border-theme-accent text-xs font-sans text-white outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-sans font-semibold text-[#B6A6D8] block">
                Yêu cầu bổ sung cho Agent Antigravity
              </label>
              <input
                type="text"
                value={customRequirements}
                onChange={e => setCustomRequirements(e.target.value)}
                placeholder="VD: Kèm code snippet Python ngắn, chú trọng bảo mật..."
                disabled={isGenerating}
                className="w-full p-2 rounded-[4px] bg-[#0D0420] border border-white/15 focus:border-theme-accent text-xs font-sans text-white outline-none"
              />
            </div>

            {/* Submit Action */}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating || !topic.trim()}
              className="w-full py-2.5 px-4 fluent-btn-primary disabled:opacity-50 font-sans font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer mt-auto"
            >
              {isGenerating ? (
                <>
                  <RotateCw className="w-4 h-4 animate-spin" />
                  <span>Agent Antigravity đang sinh &amp; kiểm thử...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Sinh <span className="font-mono tabular-nums">{quantity}</span> Câu Hỏi Hàng Loạt (Sandbox)</span>
                </>
              )}
            </button>
          </div>

          {/* Right Column: Generated Questions Output & Sandbox Inspector */}
          <div className="w-full md:w-7/12 flex flex-col flex-1 min-h-0 bg-[#0D0420] overflow-hidden">
            {/* Top Bar Switcher */}
            <div className="px-4 py-2.5 bg-[#160A2A] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-sans shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('QUESTIONS')}
                  className={`px-3 py-1.5 rounded-[4px] font-semibold text-xs transition flex items-center gap-1.5 cursor-pointer ${
                    activeTab === 'QUESTIONS' ? 'bg-theme-accent text-[#190839]' : 'text-[#B6A6D8] hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Kết Quả Câu Hỏi (<span className="font-mono tabular-nums">{generatedQuestions.length}</span>)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('SANDBOX_STEPS')}
                  className={`px-3 py-1.5 rounded-[4px] font-semibold text-xs transition flex items-center gap-1.5 cursor-pointer ${
                    activeTab === 'SANDBOX_STEPS' ? 'bg-theme-accent text-[#190839]' : 'text-[#B6A6D8] hover:text-white'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Nhật Ký Sandbox (<span className="font-mono tabular-nums">{stepsTimeline.length}</span>)</span>
                </button>
              </div>

              {generatedQuestions.length > 0 && activeTab === 'QUESTIONS' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleSelectAll}
                    className="fluent-btn-secondary px-2.5 py-1 text-[11px] cursor-pointer"
                  >
                    {selectedIndices.size === generatedQuestions.length ? 'Bỏ chọn hết' : 'Chọn tất cả'}
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveToBank}
                    disabled={selectedIndices.size === 0 || isSavedSuccess}
                    className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-[4px] text-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {isSavedSuccess ? 'Đã Lưu Thành Công!' : `Lưu (${selectedIndices.size}) Câu`}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Main Content Area */}
            <div className="flex-1 p-4 overflow-y-auto custom-scrollbar">
              {/* Loading State */}
              {isGenerating && (
                <div className="h-full flex flex-col items-center justify-center gap-3 text-center text-[#B6A6D8] py-16">
                  <RotateCw className="w-9 h-9 text-theme-accent animate-spin" />
                  <div className="space-y-1">
                    <div className="text-white font-bold text-sm">Agent Antigravity đang sinh &amp; kiểm thử Sandbox</div>
                    <div className="text-xs text-[#B6A6D8]/80 max-w-md">
                      Đang khởi tạo container, phân tích mã nguồn và xác minh tính duy nhất của đáp án...
                    </div>
                  </div>
                </div>
              )}

              {/* Error Alert */}
              {errorMsg && (
                <div className="p-3 rounded-[4px] bg-rose-950/40 border border-rose-500/40 text-rose-200 text-xs font-sans flex items-start gap-2 mb-3">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Empty Initial State */}
              {!isGenerating && generatedQuestions.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center gap-2 text-center text-[#B6A6D8]/70 py-16">
                  <Terminal className="w-10 h-10 text-white/20" />
                  <p className="text-xs font-sans max-w-sm">
                    Chưa có câu hỏi nào được sinh ra. Chọn chủ đề bên trái và nhấn nút "Sinh Câu Hỏi Hàng Loạt".
                  </p>
                </div>
              )}

              {/* TAB 1: QUESTIONS LIST */}
              {!isGenerating && activeTab === 'QUESTIONS' && generatedQuestions.length > 0 && (
                <div className="space-y-3">
                  {generatedQuestions.map((q, idx) => {
                    const isSelected = selectedIndices.has(idx);
                    return (
                      <div
                        key={q.id || idx}
                        className={`p-3.5 rounded-[6px] border transition relative ${
                          isSelected
                            ? 'bg-[#160A2A] border-theme-accent/45'
                            : 'bg-white/[0.02] border-white/10 opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelect(idx)}
                              className="w-4 h-4 rounded-[2px] bg-[#0D0420] border-white/20 accent-theme-accent cursor-pointer"
                            />
                            <span className="text-xs font-mono tabular-nums font-bold text-theme-accent">
                              Câu {idx + 1}
                            </span>
                            <span className="text-[10.5px] font-mono px-1.5 py-0.5 rounded-[4px] bg-purple-500/15 text-purple-200 border border-purple-400/25">
                              {q.cognitive_level || 'THONG_HIEU'}
                            </span>
                            <span className="text-[10.5px] font-mono px-1.5 py-0.5 rounded-[4px] bg-emerald-500/15 text-emerald-200 border border-emerald-400/25">
                              {q.digital_competency_domain || domain}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingIndex(idx);
                                setEditingQuestion({ ...q });
                              }}
                              className="p-1.5 rounded-[4px] text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
                              title="Chỉnh sửa câu hỏi"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-amber-300" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuestion(idx)}
                              className="p-1.5 rounded-[4px] text-white/60 hover:text-rose-400 hover:bg-white/10 transition cursor-pointer"
                              title="Xóa câu hỏi này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs font-semibold text-white leading-relaxed mb-2.5">
                          {q.question_text}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mb-2.5">
                          {Object.entries(q.options || {}).map(([key, optText]) => {
                            const isCorrect = q.correct_key === key;
                            return (
                              <div
                                key={key}
                                className={`p-2 rounded-[4px] text-xs flex items-start gap-2 ${
                                  isCorrect
                                    ? 'bg-emerald-950/40 border border-emerald-500/45 text-emerald-200 font-semibold'
                                    : 'bg-[#0D0420] border border-white/10 text-white/80'
                                }`}
                              >
                                <span className={`w-5 h-5 rounded-[4px] flex items-center justify-center font-bold text-[10px] shrink-0 font-mono ${
                                  isCorrect ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-white'
                                }`}>
                                  {key}
                                </span>
                                <span className="leading-snug">{String(optText)}</span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="p-2.5 bg-[#0D0420] rounded-[4px] text-[11px] font-sans space-y-1 border border-white/10">
                          <div className="text-white/80">
                            <strong className="text-emerald-300">Giải thích:</strong> {q.explanation}
                          </div>
                          {q.legal_reference && (
                            <div className="text-amber-300/90 text-[10.5px] flex items-center gap-1.5 pt-1 border-t border-white/10 font-mono">
                              <Scale className="w-3 h-3 text-amber-400 shrink-0" />
                              <span>Căn cứ: {q.legal_reference}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 2: SANDBOX TIMELINE STEPS */}
              {!isGenerating && activeTab === 'SANDBOX_STEPS' && (
                <div className="space-y-2 text-xs">
                  {stepsTimeline.length === 0 ? (
                    <div className="text-[#B6A6D8]/60 text-center py-8 font-sans">Không có bản ghi bước sandbox nào.</div>
                  ) : (
                    stepsTimeline.map((st, i) => (
                      <div key={i} className="p-3 rounded-[4px] bg-[#160A2A] border border-white/12 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-sky-300">
                          <span className="flex items-center gap-1.5 font-sans">
                            <Terminal className="w-3.5 h-3.5 text-sky-400" />
                            <span>
                              Bước <span className="font-mono tabular-nums">{i + 1}</span>: {st.type}
                            </span>
                          </span>
                          {st.name && <span className="text-[10.5px] font-mono text-amber-300">{st.name}</span>}
                        </div>
                        {st.summary && <div className="text-white/80 font-sans">{st.summary}</div>}
                        {st.arguments && (
                          <pre className="text-[10.5px] font-mono p-2 rounded-[4px] bg-[#0D0420] border border-white/10 text-amber-200 overflow-x-auto">
                            {JSON.stringify(st.arguments, null, 2)}
                          </pre>
                        )}
                        {st.result && (
                          <pre className="text-[10.5px] font-mono p-2 rounded-[4px] bg-[#0D0420] border border-emerald-500/20 text-emerald-200 overflow-x-auto">
                            {typeof st.result === 'string' ? st.result : JSON.stringify(st.result, null, 2)}
                          </pre>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
    </div>
  );

  return (
    <>
      {isEmbeddedPanel ? (
        generatorBody
      ) : (
        <ResponsiveModal
          isOpen={isOpen}
          onClose={onClose}
          maxWidth="6xl"
          zIndexClass="z-[90]"
          closeOnBackdrop={!isGenerating}
          closeOnEscape={!isGenerating && !editingQuestion}
          hideCloseButton={isGenerating}
          panelClassName="lg:h-[90vh]"
          icon={
            <div className="w-8 h-8 rounded-[4px] bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-300">
              <Terminal className="w-4 h-4" />
            </div>
          }
          title={
            <span className="flex items-center gap-2 flex-wrap">
              <span>Sinh Câu Hỏi Hàng Loạt · Agent Antigravity</span>
              <span className="text-[10.5px] font-mono bg-sky-500/15 text-sky-300 border border-sky-400/30 px-1.5 py-0.5 rounded-[4px]">
                BTI 2026 Sandbox
              </span>
            </span>
          }
          subtitle="Sinh bộ đề tự động kèm kiểm thử giải thuật và phương án trắc nghiệm trong Remote Sandbox"
          bodyClassName="!p-0 flex-1 overflow-hidden flex flex-col font-sans"
        >
          {generatorBody}
        </ResponsiveModal>
      )}

      {/* Nested Quick Edit Modal */}
      <ResponsiveModal
        isOpen={Boolean(editingQuestion)}
        onClose={() => setEditingQuestion(null)}
        maxWidth="lg"
        zIndexClass="z-[95]"
        title="Chỉnh sửa nhanh câu hỏi"
        footer={
          <div className="flex justify-end gap-2 font-sans">
            <button
              type="button"
              onClick={() => setEditingQuestion(null)}
              className="fluent-btn-secondary px-3.5 py-1.5 text-xs cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSaveEditedQuestion}
              className="fluent-btn-primary px-4 py-1.5 text-xs cursor-pointer"
            >
              Lưu thay đổi
            </button>
          </div>
        }
      >
        {editingQuestion && (
          <div className="space-y-3 text-xs font-sans text-white">
            <div>
              <label className="text-[11px] text-[#B6A6D8] block mb-1">Nội dung câu hỏi</label>
              <textarea
                rows={3}
                value={editingQuestion.question_text}
                onChange={e => setEditingQuestion({ ...editingQuestion, question_text: e.target.value })}
                className="w-full p-2.5 bg-[#0D0420] border border-white/15 rounded-[4px] text-white text-xs outline-none focus:border-theme-accent"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] text-[#B6A6D8] block">4 Phương án &amp; Đáp án đúng</label>
              {['A', 'B', 'C', 'D'].map(key => (
                <div key={key} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingQuestion({ ...editingQuestion, correct_key: key })}
                    className={`w-7 h-7 rounded-[4px] flex items-center justify-center font-mono font-bold text-xs cursor-pointer transition ${
                      editingQuestion.correct_key === key
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {key}
                  </button>
                  <input
                    type="text"
                    value={editingQuestion.options?.[key] || ''}
                    onChange={e => setEditingQuestion({
                      ...editingQuestion,
                      options: { ...editingQuestion.options, [key]: e.target.value }
                    })}
                    className="flex-1 p-2 bg-[#0D0420] border border-white/15 rounded-[4px] text-white text-xs outline-none focus:border-theme-accent"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="text-[11px] text-[#B6A6D8] block mb-1">Giải thích</label>
              <input
                type="text"
                value={editingQuestion.explanation}
                onChange={e => setEditingQuestion({ ...editingQuestion, explanation: e.target.value })}
                className="w-full p-2 bg-[#0D0420] border border-white/15 rounded-[4px] text-white text-xs outline-none focus:border-theme-accent"
              />
            </div>
          </div>
        )}
      </ResponsiveModal>
    </>
  );
};
