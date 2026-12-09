import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Zap,
  Scale,
  Activity,
  Copy,
  Check,
  Layers,
  Volume2,
  BookOpen,
  Cpu,
  FileSpreadsheet,
  ArrowRight,
  CheckCircle2
} from 'lucide-react';
import { autopilotAuthoringService, AutopilotAuthoringResult } from '../../services/autopilotAuthoringService';
import { DIGITAL_COMPETENCY_DOMAINS, COGNITIVE_LEVELS } from '../../data/digitalCompetencyData';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap, vibrateSuccess } from '../../utils/hapticUtils';

interface AutopilotAuthoringPageProps {
  initialPrompt?: string | null;
  onConsumeInitialPrompt?: () => void;
  onSuccessAdded?: (count: number) => void;
  onShowToast?: (title: string, message: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
  onNavigateToQuestions?: () => void;
}

export const AutopilotAuthoringPage: React.FC<AutopilotAuthoringPageProps> = ({
  initialPrompt,
  onConsumeInitialPrompt,
  onSuccessAdded,
  onShowToast,
  onNavigateToQuestions
}) => {
  const [prompt, setPrompt] = useState<string>(
    'Tình huống nhân viên nhận email giả mạo ngân hàng yêu cầu cung cấp OTP, đối chiếu với quy định tại Nghị định 13/2023/NĐ-CP'
  );
  const [domainKey, setDomainKey] = useState<string>('AUTO');
  const [cognitiveLevel, setCognitiveLevel] = useState<string>('AUTO');
  const [difficulty, setDifficulty] = useState<'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT'>('MEDIUM');
  const [includeVariants, setIncludeVariants] = useState<boolean>(true);

  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<AutopilotAuthoringResult | null>(null);
  const [activeResultTab, setActiveResultTab] = useState<
    'QUESTION' | 'LEGAL' | 'PSYCHOMETRICS' | 'VARIANTS' | 'FORMATS' | 'VOICE'
  >('QUESTION');
  const [copied, setCopied] = useState<boolean>(false);
  const [savedSummary, setSavedSummary] = useState<{ mainId: string; totalCount: number } | null>(null);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      setPrompt(initialPrompt);
      onConsumeInitialPrompt?.();
    }
  }, [initialPrompt, onConsumeInitialPrompt]);

  const presets = [
    {
      label: 'Bảo vệ dữ liệu cá nhân NĐ 13/2023',
      text: 'Tình huống doanh nghiệp thu thập dữ liệu sinh trắc học khách hàng mà chưa có sự đồng ý rõ ràng theo Nghị định 13/2023/NĐ-CP'
    },
    {
      label: 'Nhận diện Deepfake AI',
      text: 'Kỹ thuật nhận biết cuộc gọi video Deepfake mạo danh lãnh đạo chuyển tiền và các biện pháp xác minh an toàn'
    },
    {
      label: 'Tấn công Phishing & 2FA',
      text: 'Kịch bản tấn công Phishing qua tin nhắn SMS Brandname giả mạo cổng dịch vụ công trực tuyến và cách xử lý sự cố'
    },
    {
      label: 'Liêm chính học thuật GenAI',
      text: 'Quy tắc trích dẫn nguồn và liêm chính học thuật khi sử dụng ChatGPT/Claude để hỗ trợ nghiên cứu khoa học theo TT 02/2025'
    },
    {
      label: 'Văn hóa mạng Netiquette',
      text: 'Trách nhiệm công dân số và quy tắc ứng xử văn minh trên mạng xã hội, phòng chống bạo lực mạng Cyberbullying'
    }
  ];

  const handleRunAutoPilot = async () => {
    if (!prompt.trim()) {
      onShowToast?.('Chưa nhập thông tin', 'Vui lòng nhập chủ đề hoặc chọn một gợi ý mẫu.', 'warning');
      return;
    }

    setLoading(true);
    setSavedSummary(null);
    vibrateTap();
    soundFx.playClick();

    try {
      const res = await autopilotAuthoringService.generateFullSuite({
        prompt,
        domainKey: domainKey === 'AUTO' ? undefined : domainKey,
        cognitiveLevel: cognitiveLevel === 'AUTO' ? undefined : cognitiveLevel,
        difficulty,
        generateVariants: includeVariants
      });

      setResult(res);
      setActiveResultTab('QUESTION');
      vibrateSuccess();
      soundFx.playSuccess();
      onShowToast?.(
        'Hoàn tất soạn thảo trọn gói',
        'Đã sinh câu hỏi, thẩm định pháp lý, đo lường IRT và tạo biến thể thành công.',
        'success'
      );
    } catch (err: any) {
      console.error('Autopilot authoring error:', err);
      onShowToast?.('Lỗi soạn thảo', err.message || 'Không thể hoàn tất soạn thảo toàn diện.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToBank = (withVariants = false) => {
    if (!result) return;
    vibrateTap();
    vibrateSuccess();
    soundFx.playSuccess();

    const { mainId, variantCount } = autopilotAuthoringService.saveQuestionFromSuite(result, withVariants);
    const totalCount = 1 + variantCount;
    setSavedSummary({ mainId, totalCount });

    onShowToast?.(
      'Đã lưu vào Ngân hàng đề',
      `Đã thêm ${totalCount} câu hỏi (${mainId}${variantCount > 0 ? ` + ${variantCount} biến thể` : ''}) vào ngân hàng đề thi.`,
      'success'
    );

    if (onSuccessAdded) {
      onSuccessAdded(totalCount);
    }
  };

  const handleCopyMarkdown = () => {
    if (!result) return;
    vibrateTap();
    soundFx.playClick();

    const mq = result.mainQuestion;
    const text = `### [BTI 2026] ${mq.question_text}
A. ${mq.options.A}
B. ${mq.options.B}
C. ${mq.options.C}
D. ${mq.options.D}

Đáp án đúng: ${mq.correct_key}
Lời giải: ${mq.explanation}
Pháp lý: ${mq.legal_reference}
Miền: ${mq.digital_competency_domain} (${mq.digital_sub_competency}) | Bậc: ${mq.cognitive_level}
Tags: #${mq.tags.join(' #')}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    onShowToast?.('Đã sao chép', 'Nội dung câu hỏi đã được lưu vào clipboard.', 'info');
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Configuration Workspace Card */}
      <section className="fluent-card p-4 sm:p-5 rounded-[6px] bg-[#120529]/90 border border-white/10 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[4px] bg-amber-400/15 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white font-sans">
                Bảng Điều Khiển AutoPilot Soạn Đề Trọn Gói
              </h2>
              <p className="text-xs text-[#B6A6D8]/80 font-sans">
                Tự động sinh câu hỏi, phân tích phương án nhiễu, đối soát TT 02/2025 &amp; NĐ 13/2023, dự báo IRT 3PL và 3 biến thể.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#E2DBEC] font-sans cursor-pointer select-none shrink-0 px-2.5 py-1.5 rounded-[4px] bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] transition">
            <input
              type="checkbox"
              checked={includeVariants}
              onChange={(e) => {
                vibrateTap();
                setIncludeVariants(e.target.checked);
              }}
              className="accent-[#F7CAC9] w-3.5 h-3.5 cursor-pointer"
            />
            <span>Tạo kèm 3 biến thể song song</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#E2DBEC] mb-1.5 font-sans">
            Chủ đề, tình huống hoặc yêu cầu câu hỏi
          </label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            placeholder="Ví dụ: Tình huống nhân viên công sở chia sẻ file danh sách khách hàng lên Google Drive công khai, vi phạm điều khoản nào trong Nghị định 13/2023/NĐ-CP..."
            className="fluent-textarea w-full p-3 text-xs sm:text-[13px] text-white resize-y font-sans"
          />
        </div>

        {/* Presets */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-[#B6A6D8]/80 font-sans mr-1">Gợi ý nhanh:</span>
          {presets.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                setPrompt(p.text);
              }}
              className="px-2.5 py-1 rounded-[4px] bg-[#190839] hover:bg-[#241148] text-[#F5EFF9] border border-white/12 hover:border-[#F7CAC9]/40 text-xs font-medium transition cursor-pointer font-sans whitespace-nowrap shrink-0"
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Options Bar */}
        <div className="pt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-sans">
          <div>
            <label className="block text-xs font-medium text-[#B6A6D8] mb-1">Miền Năng Lực Số</label>
            <select
              value={domainKey}
              onChange={(e) => setDomainKey(e.target.value)}
              className="w-full p-2 rounded-[4px] bg-[#0D0420] border border-white/15 text-xs text-white focus:outline-none focus:border-theme-accent"
            >
              <option value="AUTO" className="bg-[#190839]">Tự động nhận diện</option>
              <option value="MIEN_1" className="bg-[#190839]">Miền I: Khai thác dữ liệu</option>
              <option value="MIEN_2" className="bg-[#190839]">Miền II: Giao tiếp số</option>
              <option value="MIEN_3" className="bg-[#190839]">Miền III: Sáng tạo nội dung</option>
              <option value="MIEN_4" className="bg-[#190839]">Miền IV: An toàn số</option>
              <option value="MIEN_5" className="bg-[#190839]">Miền V: Giải quyết vấn đề</option>
              <option value="MIEN_6" className="bg-[#190839]">Miền VI: Trí tuệ nhân tạo (AI)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#B6A6D8] mb-1">Bậc Nhận Thức</label>
            <select
              value={cognitiveLevel}
              onChange={(e) => setCognitiveLevel(e.target.value)}
              className="w-full p-2 rounded-[4px] bg-[#0D0420] border border-white/15 text-xs text-white focus:outline-none focus:border-theme-accent"
            >
              <option value="AUTO" className="bg-[#190839]">Tự động phân tầng</option>
              <option value="NHAN_BIET" className="bg-[#190839]">Nhận biết (Bậc 1-2)</option>
              <option value="THONG_HIEU" className="bg-[#190839]">Thông hiểu (Bậc 3-4)</option>
              <option value="VAN_DUNG" className="bg-[#190839]">Vận dụng (Bậc 5-6)</option>
              <option value="VAN_DUNG_CAO" className="bg-[#190839]">Vận dụng cao (Bậc 7-8)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#B6A6D8] mb-1">Độ Khó Khảo Thí</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as any)}
              className="w-full p-2 rounded-[4px] bg-[#0D0420] border border-white/15 text-xs text-white focus:outline-none focus:border-theme-accent"
            >
              <option value="EASY" className="bg-[#190839]">Dễ (Chuẩn Nhận biết)</option>
              <option value="MEDIUM" className="bg-[#190839]">Trung bình (Chuẩn BTI)</option>
              <option value="HARD" className="bg-[#190839]">Khó (Phân loại cao)</option>
              <option value="EXPERT" className="bg-[#190839]">Chuyên sâu (Chung kết)</option>
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <button
              type="button"
              disabled={loading}
              onClick={handleRunAutoPilot}
              className="w-full py-2 px-4 fluent-btn-primary font-bold font-sans text-xs rounded-[4px] flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Zap className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Đang xử lý trọn gói...' : 'Sinh Trọn Gói 1-Click'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Loading State */}
      {loading && (
        <div className="p-10 rounded-[6px] bg-[#120529]/90 border border-amber-400/35 flex flex-col items-center justify-center gap-3 text-center">
          <Cpu className="w-9 h-9 text-amber-300 animate-spin" style={{ animationDuration: '3s' }} />
          <div className="font-bold text-white text-sm font-sans">
            AutoPilot AI đang thực hiện trọn gói quy trình soạn thảo...
          </div>
          <div className="text-xs text-[#B6A6D8]/85 max-w-lg font-sans leading-relaxed">
            1. Soạn thảo câu hỏi &amp; phân tích nhiễu · 2. Ánh xạ TT 02/2025 · 3. Đối soát NĐ 13/2023 · 4. Đo lường IRT 3PL · 5. Sinh biến thể · 6. Chuyển đổi Đúng/Sai &amp; Tự luận.
          </div>
        </div>
      )}

      {/* Initial Empty Guide before first generation */}
      {!result && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-sans">
          <div className="p-4 rounded-[6px] bg-[#160A2A]/80 border border-white/10 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-white">
              <BookOpen className="w-4 h-4 text-[#F7CAC9]" />
              <span>Câu hỏi &amp; Phương án nhiễu</span>
            </div>
            <p className="text-[#B6A6D8]/80 leading-relaxed">
              Sinh câu hỏi trắc nghiệm chuẩn khảo thí kèm phân tích bẫy tâm lý cho từng phương án gây nhiễu A, B, C, D.
            </p>
          </div>

          <div className="p-4 rounded-[6px] bg-[#160A2A]/80 border border-white/10 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Scale className="w-4 h-4 text-amber-300" />
              <span>Thẩm định pháp lý &amp; IRT 3PL</span>
            </div>
            <p className="text-[#B6A6D8]/80 leading-relaxed">
              Tự động trích dẫn điều khoản TT 02/2025/TT-BGDĐT, NĐ 13/2023/NĐ-CP và ước lượng tham số độ khó/độ phân biệt.
            </p>
          </div>

          <div className="p-4 rounded-[6px] bg-[#160A2A]/80 border border-white/10 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Layers className="w-4 h-4 text-sky-300" />
              <span>Đa định dạng &amp; Biến thể dự phòng</span>
            </div>
            <p className="text-[#B6A6D8]/80 leading-relaxed">
              Tạo 3 mã biến thể song song, bản Đúng/Sai 4 ý (Bộ GD&amp;ĐT), Tự luận ngắn và kịch bản đọc cho MC.
            </p>
          </div>
        </div>
      )}

      {/* Results Workspace */}
      {result && !loading && (
        <div className="space-y-4 animate-fadeIn">
          {/* Action & Save Bar */}
          <div className="p-3.5 sm:p-4 rounded-[6px] bg-[#160A2A] border border-white/12 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-sans">
              <span className="font-semibold text-white">Gói câu hỏi hoàn chỉnh đã sẵn sàng</span>
              {savedSummary && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    Đã lưu <span className="font-mono tabular-nums">{savedSummary.totalCount}</span> câu ({savedSummary.mainId})
                  </span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Đã sao chép' : 'Sao chép đề thi'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSaveToBank(false)}
                className="fluent-btn-secondary px-3.5 py-1.5 rounded-[4px] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Thêm Câu Gốc
              </button>

              <button
                type="button"
                onClick={() => handleSaveToBank(true)}
                className="fluent-btn-primary px-4 py-1.5 rounded-[4px] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Lưu Trọn Gói (Gốc + {result.variants?.length || 0} Biến Thể)</span>
              </button>

              {savedSummary && onNavigateToQuestions && (
                <button
                  type="button"
                  onClick={() => {
                    vibrateTap();
                    soundFx.playClick();
                    onNavigateToQuestions();
                  }}
                  className="fluent-btn-secondary px-3 py-1.5 rounded-[4px] text-xs font-semibold text-[#F7CAC9] border-[#F7CAC9]/35 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Mở Kho Câu Hỏi</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Tab Navigation for Generated Package */}
          <div className="p-4 sm:p-5 rounded-[6px] bg-[#120529]/90 border border-white/10 space-y-4">
            <div className="flex items-center gap-1.5 border-b border-white/10 pb-2.5 overflow-x-auto text-xs font-sans">
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveResultTab('QUESTION');
                }}
                className={`px-3 py-1.5 rounded-[4px] font-semibold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeResultTab === 'QUESTION'
                    ? 'bg-theme-accent text-[#190839]'
                    : 'text-[#B6A6D8] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Câu Gốc &amp; Phương Án Nhiễu</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveResultTab('LEGAL');
                }}
                className={`px-3 py-1.5 rounded-[4px] font-semibold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeResultTab === 'LEGAL'
                    ? 'bg-theme-accent text-[#190839]'
                    : 'text-[#B6A6D8] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Đối Soát Pháp Lý (NĐ 13 &amp; TT 02)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveResultTab('PSYCHOMETRICS');
                }}
                className={`px-3 py-1.5 rounded-[4px] font-semibold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeResultTab === 'PSYCHOMETRICS'
                    ? 'bg-theme-accent text-[#190839]'
                    : 'text-[#B6A6D8] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Đo Lường IRT 3PL</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveResultTab('VARIANTS');
                }}
                className={`px-3 py-1.5 rounded-[4px] font-semibold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeResultTab === 'VARIANTS'
                    ? 'bg-theme-accent text-[#190839]'
                    : 'text-[#B6A6D8] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  Biến Thể Song Song (<span className="font-mono tabular-nums">{result.variants?.length || 0}</span>)
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveResultTab('FORMATS');
                }}
                className={`px-3 py-1.5 rounded-[4px] font-semibold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeResultTab === 'FORMATS'
                    ? 'bg-theme-accent text-[#190839]'
                    : 'text-[#B6A6D8] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Đúng/Sai 4 Ý &amp; Tự Luận</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveResultTab('VOICE');
                }}
                className={`px-3 py-1.5 rounded-[4px] font-semibold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeResultTab === 'VOICE'
                    ? 'bg-theme-accent text-[#190839]'
                    : 'text-[#B6A6D8] hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Kịch Bản MC Audio</span>
              </button>
            </div>

            {/* TAB 1: MAIN QUESTION & DISTRACTORS */}
            {activeResultTab === 'QUESTION' && (
              <div className="space-y-4 font-sans">
                <div className="flex items-center gap-2 flex-wrap text-xs text-[#B6A6D8]">
                  <span className="text-sky-300 font-semibold">
                    {DIGITAL_COMPETENCY_DOMAINS[result.mainQuestion.digital_competency_domain]?.code} —{' '}
                    {DIGITAL_COMPETENCY_DOMAINS[result.mainQuestion.digital_competency_domain]?.name}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">
                    {result.mainQuestion.digital_sub_competency}:{' '}
                    <span className="font-sans">{result.mainQuestion.sub_competency_name || 'Năng lực số'}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-300 font-semibold">
                    {COGNITIVE_LEVELS[result.mainQuestion.cognitive_level]?.name || result.mainQuestion.cognitive_level}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-amber-300">
                    {result.mainQuestion.time_limit}s · {result.mainQuestion.points} điểm
                  </span>
                </div>

                {/* Question Text */}
                <div className="p-4 rounded-[6px] bg-[#160A2A] border border-white/12 text-sm sm:text-[15px] font-semibold text-white leading-relaxed">
                  {result.mainQuestion.question_text}
                </div>

                {/* Options with Distractor Analysis */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {Object.entries(result.mainQuestion.options).map(([key, optText]) => {
                    const isCorrect = key === result.mainQuestion.correct_key;
                    const distractorReason = result.mainQuestion.distractor_analysis?.[key];
                    return (
                      <div
                        key={key}
                        className={`p-3.5 rounded-[6px] border transition ${
                          isCorrect
                            ? 'bg-emerald-950/35 border-emerald-500/50 text-white'
                            : 'bg-[#160A2A] border-white/12 text-[#E2DBEC]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div className="flex items-start gap-2.5">
                            <span
                              className={`w-6 h-6 rounded-[4px] flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                                isCorrect ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-[#B6A6D8]'
                              }`}
                            >
                              {key}
                            </span>
                            <span className="font-medium text-xs sm:text-[13px] leading-relaxed">{optText}</span>
                          </div>
                          {isCorrect && (
                            <span className="px-2 py-0.5 rounded-[4px] bg-emerald-500 text-slate-950 font-bold text-[10.5px] shrink-0">
                              Đúng
                            </span>
                          )}
                        </div>

                        {distractorReason && (
                          <div className="text-[11.5px] text-amber-300/90 pt-2 mt-1.5 border-t border-white/10 leading-relaxed">
                            <strong className="font-semibold">Phân tích nhiễu:</strong> {distractorReason}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation & Legal */}
                <div className="p-4 rounded-[6px] bg-[#160A2A] border border-white/12 text-xs space-y-2">
                  <div className="font-bold text-theme-accent flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4" />
                    <span>Lời giải chi tiết &amp; Căn cứ chuẩn</span>
                  </div>
                  <div className="text-[#E2DBEC] leading-relaxed">{result.mainQuestion.explanation}</div>
                  <div className="text-amber-300 text-xs pt-1">
                    <strong>Căn cứ pháp lý:</strong> {result.mainQuestion.legal_reference}
                  </div>
                </div>

                {/* Tags */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-xs text-[#B6A6D8]">Thẻ tri thức:</span>
                  {result.mainQuestion.tags.map((t, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-[4px] bg-white/[0.04] text-[#E5DBF7] font-mono text-[11px] border border-white/10"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 2: LEGAL AUDIT */}
            {activeResultTab === 'LEGAL' && (
              <div className="p-4 rounded-[6px] bg-[#160A2A] border border-white/12 space-y-3.5 font-sans">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-bold text-white text-sm flex items-center gap-2">
                    <Scale className="w-4 h-4 text-amber-400" />
                    <span>Kết Quả Thẩm Định Pháp Lý Chuyên Sâu</span>
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-[4px] bg-emerald-500/15 text-emerald-300 text-xs font-semibold border border-emerald-500/35">
                    {result.legalAudit.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-[4px] bg-[#0D0420] border border-white/10 space-y-1">
                    <span className="font-semibold text-amber-300">Văn bản quy phạm áp dụng</span>
                    <p className="text-[#E2DBEC] font-mono">{result.legalAudit.referencedDecree}</p>
                  </div>

                  <div className="p-3 rounded-[4px] bg-[#0D0420] border border-white/10 space-y-1">
                    <span className="font-semibold text-amber-300">Điều khoản liên đới</span>
                    <p className="text-[#E2DBEC] font-mono">{result.legalAudit.relevantArticles.join(', ')}</p>
                  </div>
                </div>

                <div className="p-3 rounded-[4px] bg-[#0D0420] border border-white/10 text-xs space-y-1">
                  <span className="font-semibold text-theme-accent">Nhận xét tính chuẩn xác &amp; phòng ngừa lỗi thời</span>
                  <p className="text-[#E2DBEC] leading-relaxed">{result.legalAudit.legalNotes}</p>
                </div>
              </div>
            )}

            {/* TAB 3: PSYCHOMETRICS & IRT 3PL */}
            {activeResultTab === 'PSYCHOMETRICS' && (
              <div className="p-4 rounded-[6px] bg-[#160A2A] border border-white/12 space-y-3.5 font-sans">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-bold text-white text-sm flex items-center gap-2">
                    <Activity className="w-4 h-4 text-sky-400" />
                    <span>Dự Báo Tâm Lý Học Khảo Thí (IRT 3PL)</span>
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-[4px] bg-sky-500/15 text-sky-300 text-xs font-semibold border border-sky-400/30">
                    Đánh giá: {result.psychometricEstimate.qualityRating}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                  <div className="p-3.5 rounded-[4px] bg-[#0D0420] border border-white/10 space-y-1">
                    <div className="text-xs text-[#B6A6D8]">Độ khó (tham số b)</div>
                    <div className="text-xl font-bold text-sky-300 font-mono tabular-nums">
                      {result.psychometricEstimate.difficultyB > 0
                        ? `+${result.psychometricEstimate.difficultyB}`
                        : result.psychometricEstimate.difficultyB}
                    </div>
                    <div className="text-[11px] text-[#B6A6D8]/70">Thang chuẩn -3 đến +3</div>
                  </div>

                  <div className="p-3.5 rounded-[4px] bg-[#0D0420] border border-white/10 space-y-1">
                    <div className="text-xs text-[#B6A6D8]">Độ phân biệt (tham số a)</div>
                    <div className="text-xl font-bold text-emerald-300 font-mono tabular-nums">
                      {result.psychometricEstimate.discriminationA}
                    </div>
                    <div className="text-[11px] text-[#B6A6D8]/70">&gt; 1.5: Phân hóa tốt</div>
                  </div>

                  <div className="p-3.5 rounded-[4px] bg-[#0D0420] border border-white/10 space-y-1">
                    <div className="text-xs text-[#B6A6D8]">Tỷ lệ vượt qua dự kiến</div>
                    <div className="text-xl font-bold text-amber-300 font-mono tabular-nums">
                      {result.psychometricEstimate.expectedPassRate}
                    </div>
                    <div className="text-[11px] text-[#B6A6D8]/70 font-mono tabular-nums">
                      Đoán mò c: {result.psychometricEstimate.guessingC}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: PARALLEL VARIANTS */}
            {activeResultTab === 'VARIANTS' && (
              <div className="space-y-3 font-sans">
                <div className="text-xs text-[#B6A6D8]">
                  Các mã đề biến thể song song cùng đo lường một chuẩn năng lực:
                </div>
                {(!result.variants || result.variants.length === 0) ? (
                  <div className="p-6 rounded-[6px] bg-[#160A2A] border border-dashed border-white/15 text-center text-xs text-[#B6A6D8]">
                    Chưa tạo biến thể cho lượt sinh này. Hãy bật tùy chọn &ldquo;Tạo kèm 3 biến thể song song&rdquo; và chạy lại.
                  </div>
                ) : (
                  result.variants.map((v, idx) => (
                    <div key={idx} className="p-4 rounded-[6px] bg-[#160A2A] border border-white/12 space-y-2.5">
                      <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                        <span>{v.title || `Biến thể ${idx + 1}`}</span>
                        <span className="text-emerald-400 font-mono">Đáp án: {v.correct_key}</span>
                      </div>
                      <div className="text-xs sm:text-[13px] text-[#E2DBEC] leading-relaxed">{v.question_text}</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                        {Object.entries(v.options).map(([k, text]) => (
                          <div
                            key={k}
                            className={`p-2.5 rounded-[4px] border ${
                              k === v.correct_key
                                ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200 font-semibold'
                                : 'bg-[#0D0420] border-white/10 text-[#E2DBEC]'
                            }`}
                          >
                            <span className="font-mono font-bold mr-1">{k}.</span>
                            <span>{text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 5: ALTERNATIVE FORMATS */}
            {activeResultTab === 'FORMATS' && (
              <div className="space-y-3 text-xs font-sans">
                {result.alternativeFormats?.trueFalse4 && (
                  <div className="p-4 rounded-[6px] bg-[#160A2A] border border-white/12 space-y-2.5">
                    <span className="font-bold text-theme-accent">1. Định dạng Đúng/Sai 4 ý (Bộ GD&amp;ĐT)</span>
                    <p className="text-[#E2DBEC] leading-relaxed">{result.alternativeFormats.trueFalse4.question_text}</p>
                    <div className="space-y-1.5 text-xs">
                      {Object.entries(result.alternativeFormats.trueFalse4.options).map(([k, text]) => (
                        <div key={k} className="p-2.5 rounded-[4px] bg-[#0D0420] border border-white/10 text-[#E2DBEC]">
                          <strong className="font-mono">Ý {k}:</strong> {text}
                        </div>
                      ))}
                    </div>
                    <div className="text-emerald-300 font-mono font-bold text-xs">
                      Đáp án chuẩn: {result.alternativeFormats.trueFalse4.correct_key}
                    </div>
                  </div>
                )}

                {result.alternativeFormats?.shortAnswer && (
                  <div className="p-4 rounded-[6px] bg-[#160A2A] border border-white/12 space-y-2">
                    <span className="font-bold text-theme-accent">2. Định dạng Tự luận ngắn</span>
                    <p className="text-[#E2DBEC] leading-relaxed">{result.alternativeFormats.shortAnswer.question_text}</p>
                    <div className="text-emerald-300 font-mono font-bold">
                      Từ khóa đáp án: {result.alternativeFormats.shortAnswer.correct_key}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 6: AUDIO MC SCRIPT */}
            {activeResultTab === 'VOICE' && (
              <div className="p-4 rounded-[6px] bg-[#160A2A] border border-white/12 space-y-3 text-xs font-sans">
                <div className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-amber-400" />
                  <span>Kịch Bản MC &amp; Giọng Đọc AI Trực Tiếp</span>
                </div>
                <div className="p-3.5 rounded-[4px] bg-[#0D0420] border border-white/10 text-[#E2DBEC] leading-relaxed italic">
                  &ldquo;{result.audioMCGuide?.mcSpeechScript}&rdquo;
                </div>
                <div className="text-[#B6A6D8] text-xs">
                  Nhịp độ khuyến nghị:{' '}
                  <span className="font-mono text-white">{result.audioMCGuide?.voicePacing}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
