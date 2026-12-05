import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  BookOpen,
  Compass,
  RotateCw,
  Sparkles,
  Copy,
  Check,
  Download,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap, vibrateSuccess, vibrateError } from '../../utils/hapticUtils';

interface StepItem {
  type: string;
  name?: string;
  summary?: string;
  arguments?: any;
  result?: any;
  content?: Array<{ type: string; text?: string }>;
}

export const DeepResearchStudioTab: React.FC = () => {
  const [topic, setTopic] = useState('');
  const [details, setDetails] = useState('');
  const [depth, setDepth] = useState<'fast' | 'max'>('fast');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const [steps, setSteps] = useState<StepItem[]>([]);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const pollTimerRef = useRef<any>(null);

  const sampleTopics = [
    {
      title: 'Đối sánh Thông tư 02/2025/TT-BGDĐT với Ma trận BTI 2026',
      desc: 'Phân tích cơ sở pháp lý và định hướng 6 miền năng lực số sinh viên',
      topic:
        'Nghiên cứu cơ sở pháp lý Thông tư 02/2025/TT-BGDĐT về chuẩn năng lực số của sinh viên các cơ sở đào tạo đại học',
      details:
        'Đối sánh 6 miền năng lực số của Thông tư 02/2025/TT-BGDĐT với khung năng lực số DigComp 2.2 của Châu Âu và khung UNESCO. Đề xuất ma trận câu hỏi khảo thí thực chiến cho cuộc thi BTI 2026.',
    },
    {
      title: 'Đánh giá Năng lực AI & Trí tuệ Nhân tạo Sinh viên',
      desc: 'Khảo cứu chuẩn đánh giá AI Literacy, Prompt Engineering & Đạo đức AI',
      topic:
        'Khung năng lực sử dụng Trí tuệ nhân tạo (AI Literacy) cho sinh viên Việt Nam trong bối cảnh GenAI',
      details:
        'Nghiên cứu các tiêu chí đánh giá kỹ năng tạo prompt, tư duy phản biện khi kiểm chứng output của AI, an toàn dữ liệu cá nhân và bản quyền trí tuệ.',
    },
    {
      title: 'Chuẩn an toàn số & An ninh mạng trong Khảo thí',
      desc: 'Dẫn xuất quy chuẩn bảo mật tài khoản, xác thực đa yếu tố & phòng chống lừa đảo mạng',
      topic:
        'Chuẩn an toàn thông tin cá nhân và phòng chống tấn công phi kỹ thuật (Social Engineering) cho thế hệ số',
      details:
        'Tổng hợp các tình huống khảo thí thực tiễn về nhận diện lừa đảo Deepfake, bảo mật mật khẩu OTP/Passkey, kiểm soát quyền ứng dụng trên thiết bị di động.',
    },
  ];

  const startResearch = async (overrideTopic?: string, overrideDetails?: string) => {
    const t = overrideTopic || topic;
    const d = overrideDetails || details;
    if (!t.trim() || loading) return;

    vibrateTap();
    soundFx.playClick();
    setLoading(true);
    setReport(null);
    setSteps([]);
    setStatusMsg('Đang khởi chạy Agent Deep Research Pro...');

    try {
      const res = await fetch('/api/ai/deep-research/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: t.trim(),
          prompt: d.trim() || t.trim(),
          depth,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Lỗi khởi chạy Deep Research.');
      }

      setStatusMsg('Agent Deep Research đang thu thập dẫn chứng và phân tích văn bản pháp quy...');

      if (pollTimerRef.current) clearInterval(pollTimerRef.current);

      let attempts = 0;
      pollTimerRef.current = setInterval(async () => {
        attempts++;
        try {
          const pollRes = await fetch(`/api/ai/deep-research/status/${data.researchId}`);
          const pollData = await pollRes.json();

          if (pollData.success) {
            if (pollData.steps && Array.isArray(pollData.steps)) {
              setSteps(pollData.steps);
            }
            if (pollData.status === 'completed') {
              clearInterval(pollTimerRef.current);
              setReport(pollData.report);
              setLoading(false);
              setStatusMsg('Khảo cứu hoàn tất.');
              soundFx.playPacingChime('complete');
              vibrateSuccess();
            } else if (pollData.status === 'failed' || pollData.status === 'cancelled') {
              clearInterval(pollTimerRef.current);
              setLoading(false);
              setStatusMsg('Tác vụ nghiên cứu gặp sự cố.');
              setReport(pollData.error || 'Không thể hoàn tất nghiên cứu.');
              soundFx.playError();
              vibrateError();
            } else {
              setStatusMsg(
                `Đang tiến hành nghiên cứu giai đoạn ${Math.min(4, Math.floor(attempts / 2) + 1)}/4 (Đối sánh dữ liệu)...`
              );
            }
          }
        } catch (e) {
          console.warn('Poll research status note:', e);
        }

        if (attempts > 30) {
          clearInterval(pollTimerRef.current);
          if (loading) {
            try {
              setStatusMsg('Đang tổng hợp báo cáo trực tiếp...');
              const syncRes = await fetch('/api/ai/deep-research/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ topic: t.trim(), prompt: d.trim() || t.trim() }),
              });
              const syncData = await syncRes.json();
              setReport(syncData.report || 'Đã tạo báo cáo nghiên cứu.');
              setSteps(syncData.steps || []);
              soundFx.playPacingChime('complete');
            } catch {
              // Ignore
            } finally {
              setLoading(false);
            }
          }
        }
      }, 5000);
    } catch (err: any) {
      console.error(err);
      soundFx.playError();
      vibrateError();
      setReport(`Lỗi: ${err?.message || 'Không thể kết nối với Agent Deep Research.'}`);
      setLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  const handleCopy = () => {
    if (!report) return;
    navigator.clipboard.writeText(report);
    setCopied(true);
    vibrateSuccess();
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!report) return;
    const blob = new Blob([report], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `BTI2026_Deep_Research_${Date.now()}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    vibrateSuccess();
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row gap-3 overflow-hidden h-full text-[#F5EFF9] font-sans">
      {/* Left Column: Form & Presets */}
      <div className="w-full md:w-5/12 flex flex-col gap-3 shrink-0 h-full overflow-y-auto custom-scrollbar pr-1 bg-[#120529]/85 rounded-[6px] border border-white/12 p-3.5">
        {/* Banner */}
        <div className="p-3 rounded-[4px] bg-[#190839]/85 border border-white/12 space-y-1.5">
          <div className="flex items-center gap-2 text-[#F7CAC9] font-sans text-xs font-bold">
            <Compass className="w-4 h-4 text-[#F7CAC9]" />
            <span>Deep Research Pro · Khảo cứu đa bước</span>
          </div>
          <p className="text-[11px] text-[#B6A6D8]/90 leading-relaxed font-sans">
            Tìm kiếm dẫn chứng thực tiễn, tra cứu văn bản pháp quy giáo dục (Thông tư 02/2025/TT-BGDĐT) và xây dựng hồ sơ đối sánh học thuật.
          </p>
        </div>

        {/* Depth Selector */}
        <div className="flex items-center justify-between p-2.5 rounded-[4px] bg-[#0D0420]/60 border border-white/10 text-xs font-sans">
          <span className="text-[#E5DBF7] font-medium">Mức độ nghiên cứu</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setDepth('fast');
                vibrateTap();
              }}
              className={`px-2.5 py-1 rounded-[4px] text-xs font-semibold transition cursor-pointer ${
                depth === 'fast'
                  ? 'fluent-btn-primary font-bold'
                  : 'text-[#B6A6D8] hover:text-white'
              }`}
            >
              Nhanh
            </button>
            <button
              type="button"
              onClick={() => {
                setDepth('max');
                vibrateTap();
              }}
              className={`px-2.5 py-1 rounded-[4px] text-xs font-semibold transition cursor-pointer ${
                depth === 'max'
                  ? 'fluent-btn-primary font-bold'
                  : 'text-[#B6A6D8] hover:text-white'
              }`}
            >
              Chuyên sâu
            </button>
          </div>
        </div>

        {/* Presets */}
        <div className="space-y-1.5">
          <label className="text-xs font-sans font-semibold text-[#E5DBF7] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#F7CAC9]" />
            <span>Chủ đề khảo cứu năng lực số chuẩn</span>
          </label>
          <div className="space-y-1.5">
            {sampleTopics.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setTopic(item.topic);
                  setDetails(item.details);
                  startResearch(item.topic, item.details);
                }}
                disabled={loading}
                className="w-full text-left p-2.5 rounded-[4px] bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 hover:border-[#F7CAC9]/40 transition group cursor-pointer"
              >
                <div className="text-xs font-semibold text-white group-hover:text-[#F7CAC9] transition flex items-center justify-between font-sans">
                  <span>{item.title}</span>
                  <Zap className="w-3 h-3 text-[#F7CAC9] opacity-0 group-hover:opacity-100 transition" />
                </div>
                <div className="text-[11px] text-[#B6A6D8]/75 line-clamp-1 mt-0.5 font-sans">
                  {item.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Inputs */}
        <div className="space-y-2.5">
          <div>
            <label className="text-xs font-sans font-semibold text-[#E5DBF7] mb-1 block">
              Chủ đề nghiên cứu / Câu hỏi trọng tâm
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="VD: Đối sánh Thông tư 02/2025/TT-BGDĐT với chuẩn DigComp 2.2..."
              disabled={loading}
              className="fluent-input w-full p-2.5 rounded-[4px] text-xs font-sans text-white"
            />
          </div>

          <div>
            <label className="text-xs font-sans font-semibold text-[#E5DBF7] mb-1 block">
              Yêu cầu cụ thể &amp; Định hướng đối sánh
            </label>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Nhập các yêu cầu cụ thể (VD: dẫn nguồn số liệu, gợi ý dạng bài tập thực hành, lập ma trận khảo thí 6 miền)..."
              disabled={loading}
              rows={3}
              className="fluent-input w-full p-2.5 rounded-[4px] text-xs font-sans text-white resize-none placeholder:text-white/35"
            />
          </div>
        </div>

        {/* Action Button */}
        <button
          type="button"
          onClick={() => startResearch()}
          disabled={loading || !topic.trim()}
          className="fluent-btn-primary w-full py-2.5 px-4 rounded-[4px] disabled:opacity-50 text-xs font-bold font-sans transition flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading ? (
            <>
              <RotateCw className="w-4 h-4 animate-spin" />
              <span>Đang tiến hành nghiên cứu đa bước...</span>
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              <span>Khởi chạy Agent Deep Research</span>
            </>
          )}
        </button>
      </div>

      {/* Right Column: Dossier Report & Findings */}
      <div className="w-full md:w-7/12 flex flex-col h-full bg-[#120529]/85 border border-white/12 rounded-[6px] overflow-hidden">
        {/* Top Action Bar */}
        <div className="px-3.5 py-2.5 bg-[#190839]/80 border-b border-white/10 flex items-center justify-between text-xs font-sans">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#F7CAC9]" />
            <span className="font-bold text-white text-xs">
              Báo cáo nghiên cứu &amp; Đối sánh học thuật
            </span>
            {steps.length > 0 && (
              <span className="font-mono tabular-nums text-[11px] text-[#B6A6D8]/75">
                ({steps.length} bước)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {report && (
              <>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="fluent-btn-secondary px-2.5 py-1 rounded-[4px] flex items-center gap-1 text-xs cursor-pointer"
                  title="Sao chép toàn bộ báo cáo"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="px-2.5 py-1 rounded-[4px] bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/35 transition flex items-center gap-1 text-xs font-semibold cursor-pointer"
                  title="Tải tệp Markdown (.md)"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải .md</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Main Body */}
        <div className="flex-1 p-3.5 overflow-y-auto custom-scrollbar font-sans text-xs leading-relaxed text-[#F5EFF9]">
          {loading && (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-center text-[#B6A6D8] py-12">
              <RotateCw className="w-8 h-8 text-[#F7CAC9] animate-spin" />
              <div className="space-y-1">
                <div className="text-white font-bold text-sm">
                  Agent Deep Research đang khảo cứu
                </div>
                <div className="text-xs text-[#B6A6D8]/80">
                  {statusMsg || 'Đang quét tài liệu pháp lý và học thuật...'}
                </div>
              </div>
            </div>
          )}

          {!loading && !report && (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-center text-[#B6A6D8]/60 py-12">
              <BookOpen className="w-8 h-8 text-white/20" />
              <p className="text-xs">
                Chưa có hồ sơ nghiên cứu. Chọn một chủ đề khảo cứu bên trái để kích hoạt Agent Deep Research.
              </p>
            </div>
          )}

          {!loading && report && (
            <div className="space-y-3">
              <div className="p-3 rounded-[4px] bg-emerald-950/30 border border-emerald-500/30 text-emerald-200 text-xs flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Hồ sơ nghiên cứu chuẩn hóa BTI 2026</span>
                </span>
                <span className="font-mono text-[11px] text-[#B6A6D8]/70">
                  Deep Research Pro
                </span>
              </div>

              <div className="whitespace-pre-wrap leading-relaxed select-text p-3.5 bg-[#0D0420]/75 border border-white/10 rounded-[4px] font-sans text-xs text-[#F5EFF9]">
                {report}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
