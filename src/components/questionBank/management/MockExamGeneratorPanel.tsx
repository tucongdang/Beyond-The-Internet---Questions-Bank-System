import React, { useState, useMemo } from 'react';
import { notifyApp } from '../QuestionBankToast';
import {
  Sparkles,
  Printer,
  FileSpreadsheet,
  Clock,
  RefreshCw,
  Sliders,
  Target,
  PlayCircle,
  Eye,
  EyeOff,
  RotateCcw,
  BookOpen,
  Check,
  SlidersHorizontal,
  Flame
} from 'lucide-react';
import {
  QuestionItem,
  CompetitionStage,
  DigitalCompetencyDomainKey,
  GeneratedExam
} from '../../../types';
import {
  COMPETITION_STAGES,
  DIGITAL_COMPETENCY_DOMAINS
} from '../../../data/digitalCompetencyData';
import { questionBankManager } from '../../../services/questionBankManager';
import {
  MOCK_QUIZ_PRESETS,
  MockQuizPresetKey,
  AiGeneratedMockQuiz,
  generateBalancedMockQuizWithAI,
  generateBalancedMockQuizHeuristic,
  findAlternativeQuestions
} from '../../../services/aiQuizGeneratorService';
import { excelService } from '../../../services/excelService';
import { soundFx } from '../../../services/audioEffects';
import { vibrateTap, vibrateSuccess, vibrateWarning } from '../../../utils/hapticUtils';

interface MockExamGeneratorPanelProps {
  onExamCreated?: (exam: GeneratedExam) => void;
}

export const MockExamGeneratorPanel: React.FC<MockExamGeneratorPanelProps> = ({
  onExamCreated
}) => {
  const [selectedPreset, setSelectedPreset] = useState<MockQuizPresetKey>('STANDARD_BGD_28');
  const [examTitle, setExamTitle] = useState<string>('');
  const [totalQuestions, setTotalQuestions] = useState<number>(28);
  const [timeMinutes, setTimeMinutes] = useState<number>(45);
  const [stage, setStage] = useState<CompetitionStage>('VONG_LOAI');
  const [onlyApproved, setOnlyApproved] = useState<boolean>(true);

  const [distNhanBiet, setDistNhanBiet] = useState<number>(40);
  const [distThongHieu, setDistThongHieu] = useState<number>(30);
  const [distVanDung, setDistVanDung] = useState<number>(20);
  const [distVanDungCao, setDistVanDungCao] = useState<number>(10);

  const [selectedDomains, setSelectedDomains] = useState<DigitalCompetencyDomainKey[]>([
    'MIEN_1', 'MIEN_2', 'MIEN_3', 'MIEN_4', 'MIEN_5', 'MIEN_6'
  ]);

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [progressMsg, setProgressMsg] = useState<string>('');
  const [progressPct, setProgressPct] = useState<number>(0);
  const [generatedQuiz, setGeneratedQuiz] = useState<AiGeneratedMockQuiz | null>(null);
  const [showAnswerKeys, setShowAnswerKeys] = useState<boolean>(false);
  const [swappingQuestionIndex, setSwappingQuestionIndex] = useState<number | null>(null);

  const [isTestModeActive, setIsTestModeActive] = useState<boolean>(false);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [isTestSubmitted, setIsTestSubmitted] = useState<boolean>(false);
  const [, setTestTimeLeft] = useState<number>(0);

  const totalPercentage = distNhanBiet + distThongHieu + distVanDung + distVanDungCao;

  const bankStats = useMemo(() => {
    const all = questionBankManager.getQuestions();
    const approved = all.filter((q) => q.approval_status === 'APPROVED');
    return {
      total: all.length,
      approved: approved.length,
      nhanBiet: all.filter((q) => q.cognitive_level === 'NHAN_BIET').length,
      thongHieu: all.filter((q) => q.cognitive_level === 'THONG_HIEU').length,
      vanDung: all.filter((q) => q.cognitive_level === 'VAN_DUNG').length,
      vanDungCao: all.filter((q) => q.cognitive_level === 'VAN_DUNG_CAO').length
    };
  }, []);

  const handleSelectPreset = (key: MockQuizPresetKey) => {
    vibrateTap();
    soundFx.playClick();
    setSelectedPreset(key);

    const preset = MOCK_QUIZ_PRESETS[key];
    setTotalQuestions(preset.defaultQuestionsCount);
    setTimeMinutes(preset.defaultTimeMinutes);
    setStage(preset.defaultStage);
    setDistNhanBiet(preset.difficultyDistribution.NHAN_BIET);
    setDistThongHieu(preset.difficultyDistribution.THONG_HIEU);
    setDistVanDung(preset.difficultyDistribution.VAN_DUNG);
    setDistVanDungCao(preset.difficultyDistribution.VAN_DUNG_CAO);
    setSelectedDomains(preset.recommendedDomains);
  };

  const toggleDomain = (key: DigitalCompetencyDomainKey) => {
    vibrateTap();
    setSelectedDomains((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleGenerateAiQuiz = async () => {
    vibrateTap();
    soundFx.playClick();

    if (totalPercentage !== 100) {
      soundFx.playWarning();
      vibrateWarning();
      notifyApp('Tỷ lệ độ khó chưa hợp lệ', `Tổng tỷ lệ độ khó phải bằng 100% (hiện tại là ${totalPercentage}%).`, 'warning');
      return;
    }

    setIsGenerating(true);
    setProgressPct(15);
    setProgressMsg('Đang thu thập và phân tích ma trận câu hỏi trong ngân hàng đề...');

    try {
      const quiz = await generateBalancedMockQuizWithAI({
        presetKey: selectedPreset,
        customTitle: examTitle.trim() || undefined,
        targetCount: totalQuestions,
        timeMinutes,
        stage,
        distribution: {
          NHAN_BIET: distNhanBiet,
          THONG_HIEU: distThongHieu,
          VAN_DUNG: distVanDung,
          VAN_DUNG_CAO: distVanDungCao
        },
        selectedDomains,
        onlyApproved,
        onProgress: (msg, pct) => {
          setProgressMsg(msg);
          setProgressPct(pct);
        }
      });

      setGeneratedQuiz(quiz);
      setIsTestModeActive(false);
      soundFx.playCorrect();
      vibrateSuccess();

      if (onExamCreated) {
        const matrixSummary = {
          byLevel: {
            NHAN_BIET: quiz.distributionSummary.nhanBietCount,
            THONG_HIEU: quiz.distributionSummary.thongHieuCount,
            VAN_DUNG: quiz.distributionSummary.vanDungCount,
            VAN_DUNG_CAO: quiz.distributionSummary.vanDungCaoCount
          },
          byDomain: {
            MIEN_1: quiz.questions.filter((q) => q.digital_competency_domain === 'MIEN_1').length,
            MIEN_2: quiz.questions.filter((q) => q.digital_competency_domain === 'MIEN_2').length,
            MIEN_3: quiz.questions.filter((q) => q.digital_competency_domain === 'MIEN_3').length,
            MIEN_4: quiz.questions.filter((q) => q.digital_competency_domain === 'MIEN_4').length,
            MIEN_5: quiz.questions.filter((q) => q.digital_competency_domain === 'MIEN_5').length,
            MIEN_6: quiz.questions.filter((q) => q.digital_competency_domain === 'MIEN_6').length
          }
        };

        onExamCreated({
          id: quiz.code,
          code: quiz.code,
          title: quiz.title,
          stage: quiz.stage,
          totalQuestions: quiz.totalQuestions,
          totalScore: quiz.questions.length * 10,
          timeAllowedMinutes: quiz.timeMinutes,
          questions: quiz.questions,
          createdAt: quiz.createdAt,
          createdBy: 'AI Exam Generator',
          matrixSummary
        });
      }
    } catch (err: any) {
      console.error('Failed to generate AI quiz:', err);
      const fallbackQuiz = generateBalancedMockQuizHeuristic({
        presetKey: selectedPreset,
        customTitle: examTitle.trim() || undefined,
        targetCount: totalQuestions,
        timeMinutes,
        stage,
        distribution: {
          NHAN_BIET: distNhanBiet,
          THONG_HIEU: distThongHieu,
          VAN_DUNG: distVanDung,
          VAN_DUNG_CAO: distVanDungCao
        },
        selectedDomains,
        onlyApproved
      });
      setGeneratedQuiz(fallbackQuiz);
      setIsTestModeActive(false);
      soundFx.playCorrect();
      vibrateSuccess();
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSwapQuestion = (index: number, replacement: QuestionItem) => {
    if (!generatedQuiz) return;
    vibrateTap();
    soundFx.playClick();

    const updated = [...generatedQuiz.questions];
    updated[index] = replacement;

    setGeneratedQuiz({
      ...generatedQuiz,
      questions: updated
    });
    setSwappingQuestionIndex(null);
    soundFx.playCorrect();
    vibrateSuccess();
  };

  const handleExportExcel = () => {
    if (!generatedQuiz) return;
    vibrateTap();
    soundFx.playClick();
    excelService.exportQuestionsToExcel(generatedQuiz.questions, generatedQuiz.stage);
  };

  const handlePrint = () => {
    vibrateTap();
    soundFx.playClick();
    window.print();
  };

  const handleStartTestSimulator = () => {
    if (!generatedQuiz) return;
    vibrateTap();
    soundFx.playSuccess();
    setIsTestModeActive(true);
    setUserAnswers({});
    setIsTestSubmitted(false);
    setTestTimeLeft(generatedQuiz.timeMinutes * 60);
  };

  const testResults = useMemo(() => {
    if (!generatedQuiz || !isTestSubmitted) return null;
    let correct = 0;
    generatedQuiz.questions.forEach((q) => {
      const uAns = userAnswers[q.id];
      if (uAns && q.correct_key && uAns.trim().toUpperCase() === q.correct_key.trim().toUpperCase()) {
        correct++;
      }
    });
    const pct = Math.round((correct / generatedQuiz.questions.length) * 100);
    return {
      correct,
      total: generatedQuiz.questions.length,
      percentage: pct,
      passed: pct >= 60
    };
  }, [generatedQuiz, isTestSubmitted, userAnswers]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start font-sans">
      {/* LEFT PANEL: Presets & Matrix Configuration (5 cols) */}
      <div className="xl:col-span-5 space-y-4">
        <div className="p-4 rounded-[6px] bg-[#190839] border border-white/12 space-y-3">
          <div className="flex items-center justify-between text-xs border-b border-white/10 pb-2">
            <span className="text-amber-300 font-bold flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5" />
              <span>1. Chọn khung đề chuẩn</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {Object.values(MOCK_QUIZ_PRESETS).map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => handleSelectPreset(preset.key)}
                className={`p-3 rounded-[4px] border text-left transition cursor-pointer flex flex-col justify-between ${
                  selectedPreset === preset.key
                    ? 'bg-theme-accent/15 border-theme-accent'
                    : 'bg-[#0D0420]/70 hover:bg-[#230E48] border-white/10 text-[#E5DBF7]'
                }`}
              >
                <div>
                  <div className={`font-bold text-xs mb-1 ${selectedPreset === preset.key ? 'text-white' : 'text-[#F5EFF9]'}`}>
                    {preset.name}
                  </div>
                  <p className="text-[11px] text-[#B6A6D8] line-clamp-2 leading-tight">
                    {preset.description}
                  </p>
                </div>

                <div className="mt-2 flex items-center justify-between text-[10.5px] pt-1.5 border-t border-white/10">
                  <span className="text-amber-300 font-semibold font-mono tabular-nums">
                    {preset.defaultQuestionsCount} câu · {preset.defaultTimeMinutes}p
                  </span>
                  <span className="text-emerald-300 font-medium">{preset.badge}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 rounded-[6px] bg-[#190839] border border-white/12 space-y-3">
          <div className="text-xs font-bold text-white flex items-center gap-1.5 border-b border-white/10 pb-2">
            <Sliders className="w-3.5 h-3.5 text-theme-accent" />
            <span>2. Thông số cơ bản</span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div>
              <label className="text-[11px] text-[#B6A6D8] block mb-1">Tiêu đề đề thi thử</label>
              <input
                type="text"
                placeholder={`Đề Thi Thử BTI 2026 (${totalQuestions} câu)...`}
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                className="w-full fluent-input px-3 py-1.5 text-xs placeholder-white/30"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-[#B6A6D8] block mb-1">Số câu hỏi</label>
                <input
                  type="number"
                  min="5"
                  max="100"
                  value={totalQuestions}
                  onChange={(e) => setTotalQuestions(Math.max(5, Math.min(100, Number(e.target.value))))}
                  className="w-full fluent-input px-3 py-1.5 text-xs font-mono tabular-nums font-bold text-center"
                />
              </div>

              <div>
                <label className="text-[11px] text-[#B6A6D8] block mb-1">Thời gian (phút)</label>
                <input
                  type="number"
                  min="5"
                  max="180"
                  value={timeMinutes}
                  onChange={(e) => setTimeMinutes(Math.max(5, Math.min(180, Number(e.target.value))))}
                  className="w-full fluent-input px-3 py-1.5 text-xs font-mono tabular-nums font-bold text-center"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] text-[#B6A6D8] block mb-1">Giai đoạn thi đấu</label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as CompetitionStage)}
                className="w-full fluent-input px-3 py-1.5 text-xs cursor-pointer"
              >
                {Object.entries(COMPETITION_STAGES).map(([k, v]) => (
                  <option key={k} value={k} className="bg-[#190839]">
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 pt-1 cursor-pointer text-[11.5px] text-[#E5DBF7]">
              <input
                type="checkbox"
                checked={onlyApproved}
                onChange={(e) => setOnlyApproved(e.target.checked)}
                className="accent-theme-accent rounded-[3px] cursor-pointer"
              />
              <span>Chỉ lấy câu hỏi đã được thẩm định (Approved)</span>
            </label>
          </div>
        </div>

        <div className="p-4 rounded-[6px] bg-[#190839] border border-white/12 space-y-3">
          <div className="flex items-center justify-between text-xs border-b border-white/10 pb-2">
            <span className="font-bold text-white flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300" />
              <span>3. Tỷ lệ độ khó (tổng = 100%)</span>
            </span>
            <span
              className={`font-bold font-mono tabular-nums px-2 py-0.5 rounded-[3px] text-[11px] border ${
                totalPercentage === 100
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                  : 'bg-rose-500/15 text-rose-300 border-rose-400/35'
              }`}
            >
              {totalPercentage}%
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-sky-300 font-semibold">1. Nhận biết (Bậc 1-2)</span>
                <strong className="text-white font-mono tabular-nums">
                  {distNhanBiet}% ({Math.round((totalQuestions * distNhanBiet) / 100)} câu)
                </strong>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={distNhanBiet}
                onChange={(e) => setDistNhanBiet(Number(e.target.value))}
                className="w-full h-1.5 bg-[#0D0420] rounded-[4px] appearance-none cursor-pointer accent-sky-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-emerald-300 font-semibold">2. Thông hiểu (Bậc 3-4)</span>
                <strong className="text-white font-mono tabular-nums">
                  {distThongHieu}% ({Math.round((totalQuestions * distThongHieu) / 100)} câu)
                </strong>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={distThongHieu}
                onChange={(e) => setDistThongHieu(Number(e.target.value))}
                className="w-full h-1.5 bg-[#0D0420] rounded-[4px] appearance-none cursor-pointer accent-emerald-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-amber-300 font-semibold">3. Vận dụng (Bậc 5-6)</span>
                <strong className="text-white font-mono tabular-nums">
                  {distVanDung}% ({Math.round((totalQuestions * distVanDung) / 100)} câu)
                </strong>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={distVanDung}
                onChange={(e) => setDistVanDung(Number(e.target.value))}
                className="w-full h-1.5 bg-[#0D0420] rounded-[4px] appearance-none cursor-pointer accent-amber-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-rose-300 font-semibold">4. Vận dụng cao (Bậc 7-8)</span>
                <strong className="text-white font-mono tabular-nums">
                  {distVanDungCao}% ({Math.max(1, Math.round((totalQuestions * distVanDungCao) / 100))} câu)
                </strong>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={distVanDungCao}
                onChange={(e) => setDistVanDungCao(Number(e.target.value))}
                className="w-full h-1.5 bg-[#0D0420] rounded-[4px] appearance-none cursor-pointer accent-rose-400"
              />
            </div>
          </div>
        </div>

        <div className="p-4 rounded-[6px] bg-[#190839] border border-white/12 space-y-2.5">
          <div className="flex items-center justify-between text-xs border-b border-white/10 pb-2">
            <span className="font-bold text-white flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
              <span>4. Miền năng lực số (TT 02/2025)</span>
            </span>
            <span className="text-[11px] font-mono tabular-nums text-[#B6A6D8]">
              {selectedDomains.length}/6
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-xs">
            {(['MIEN_1', 'MIEN_2', 'MIEN_3', 'MIEN_4', 'MIEN_5', 'MIEN_6'] as DigitalCompetencyDomainKey[]).map((dKey, idx) => {
              const dom = DIGITAL_COMPETENCY_DOMAINS[dKey];
              const isChecked = selectedDomains.includes(dKey);
              return (
                <button
                  key={dKey}
                  type="button"
                  onClick={() => toggleDomain(dKey)}
                  className={`p-2 rounded-[4px] text-left transition flex items-center justify-between border cursor-pointer ${
                    isChecked
                      ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35'
                      : 'bg-[#0D0420]/70 text-[#B6A6D8] border-white/10 opacity-65 hover:opacity-100'
                  }`}
                >
                  <span className="font-semibold text-[11px] truncate">
                    M{idx + 1}: {dom?.name}
                  </span>
                  {isChecked && <Check className="w-3 h-3 text-emerald-300 shrink-0 ml-1" />}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={handleGenerateAiQuiz}
          disabled={isGenerating || totalPercentage !== 100}
          className="w-full fluent-btn-primary py-3 text-xs font-bold rounded-[4px] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Đang khởi tạo đề thi cân bằng AI...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>
                AI tự động tạo đề thi thử (<span className="font-mono tabular-nums">{totalQuestions}</span> câu)
              </span>
            </>
          )}
        </button>

        {isGenerating && (
          <div className="space-y-1.5 animate-fadeIn">
            <div className="flex justify-between text-[11px] text-amber-200">
              <span>{progressMsg}</span>
              <span className="font-mono tabular-nums">{progressPct}%</span>
            </div>
            <div className="w-full h-1.5 bg-[#0D0420] rounded-[2px] overflow-hidden border border-white/10">
              <div
                className="h-full bg-theme-accent transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* RIGHT PANEL: Generated Mock Quiz View & Interactive Test (7 cols) */}
      <div className="xl:col-span-7 space-y-4">
        {generatedQuiz ? (
          <div className="space-y-4">
            <div className="p-4 rounded-[6px] bg-[#190839] border border-theme-accent/35 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-bold text-white">{generatedQuiz.title}</h4>
                    <span className="px-2 py-0.5 rounded-[3px] text-[10px] font-mono tabular-nums font-bold bg-white/[0.08] text-theme-accent border border-white/15">
                      {generatedQuiz.code}
                    </span>
                  </div>
                  <p className="text-xs text-[#B6A6D8] mt-0.5">{generatedQuiz.subtitle}</p>
                </div>

                <div className="sm:text-right shrink-0">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-amber-500/15 text-amber-200 border border-amber-400/35 font-semibold text-xs">
                    <Flame className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      Độ khó: <span className="font-mono tabular-nums">{generatedQuiz.difficultyIndex}/10</span>
                    </span>
                  </div>
                  <span className="text-[10.5px] text-[#B6A6D8] block mt-0.5">
                    {generatedQuiz.difficultyLabel}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-[4px] bg-[#0D0420]/70 border border-white/10 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 text-theme-accent font-semibold text-[11px]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Phân tích sư phạm &amp; cơ cấu cân bằng của AI</span>
                </div>
                <p className="text-[#E5DBF7] leading-relaxed text-xs">
                  {generatedQuiz.pedagogicalRationale}
                </p>
                {generatedQuiz.timePacingTip && (
                  <div className="text-[11px] text-emerald-300 flex items-center gap-1.5 pt-1.5 border-t border-white/8">
                    <Clock className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>
                      <strong>Chiến thuật thời gian:</strong> {generatedQuiz.timePacingTip}
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs pt-1">
                <div className="p-2.5 rounded-[4px] bg-[#0D0420]/70 border border-sky-400/25">
                  <span className="text-[10.5px] text-sky-300 block">Nhận biết</span>
                  <strong className="text-sm font-mono tabular-nums text-white">
                    {generatedQuiz.distributionSummary.nhanBietCount} câu
                  </strong>
                </div>

                <div className="p-2.5 rounded-[4px] bg-[#0D0420]/70 border border-emerald-400/25">
                  <span className="text-[10.5px] text-emerald-300 block">Thông hiểu</span>
                  <strong className="text-sm font-mono tabular-nums text-white">
                    {generatedQuiz.distributionSummary.thongHieuCount} câu
                  </strong>
                </div>

                <div className="p-2.5 rounded-[4px] bg-[#0D0420]/70 border border-amber-400/25">
                  <span className="text-[10.5px] text-amber-300 block">Vận dụng</span>
                  <strong className="text-sm font-mono tabular-nums text-white">
                    {generatedQuiz.distributionSummary.vanDungCount} câu
                  </strong>
                </div>

                <div className="p-2.5 rounded-[4px] bg-[#0D0420]/70 border border-rose-400/25">
                  <span className="text-[10.5px] text-rose-300 block">Vận dụng cao</span>
                  <strong className="text-sm font-mono tabular-nums text-white">
                    {generatedQuiz.distributionSummary.vanDungCaoCount} câu
                  </strong>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAnswerKeys(!showAnswerKeys)}
                    className="fluent-btn-secondary px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {showAnswerKeys ? (
                      <EyeOff className="w-3.5 h-3.5 text-amber-300" />
                    ) : (
                      <Eye className="w-3.5 h-3.5 text-emerald-300" />
                    )}
                    <span>{showAnswerKeys ? 'Ẩn đáp án' : 'Hiện đáp án & lời giải'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleStartTestSimulator}
                    className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-[#091812] rounded-[4px] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                  >
                    <PlayCircle className="w-4 h-4" />
                    <span>Thi thử ngay</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className="fluent-btn-secondary px-2.5 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    title="Xuất tệp Excel"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Excel</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="fluent-btn-secondary px-2.5 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    title="In đề thi ra giấy A4 hoặc PDF"
                  >
                    <Printer className="w-3.5 h-3.5 text-sky-400" />
                    <span>In A4</span>
                  </button>
                </div>
              </div>
            </div>

            {isTestModeActive ? (
              <div className="p-4 rounded-[6px] bg-[#190839] border border-emerald-400/40 space-y-4 animate-fadeIn">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <PlayCircle className="w-5 h-5 text-emerald-400" />
                    <h4 className="text-sm font-bold text-white">Phòng thi thử trực tuyến</h4>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="text-xs text-amber-200 font-semibold font-mono tabular-nums bg-[#0D0420] px-2.5 py-1 rounded-[4px] border border-amber-400/30">
                      {Object.keys(userAnswers).length}/{generatedQuiz.questions.length} câu
                    </span>

                    <button
                      type="button"
                      onClick={() => setIsTestModeActive(false)}
                      className="fluent-btn-secondary px-2.5 py-1 text-xs cursor-pointer whitespace-nowrap"
                    >
                      Thoát chế độ thi
                    </button>
                  </div>
                </div>

                {isTestSubmitted && testResults && (
                  <div
                    className={`p-4 rounded-[6px] border text-center space-y-1.5 ${
                      testResults.passed
                        ? 'bg-emerald-950/60 border-emerald-400/50 text-emerald-100'
                        : 'bg-rose-950/60 border-rose-400/50 text-rose-100'
                    }`}
                  >
                    <h3 className="text-base font-bold">
                      {testResults.passed
                        ? 'Chúc mừng! Bạn đã hoàn thành tốt bài thi thử!'
                        : 'Bạn chưa đạt điểm chuẩn! Hãy tiếp tục ôn luyện!'}
                    </h3>
                    <p className="text-sm font-mono tabular-nums">
                      Kết quả: <strong>{testResults.correct}</strong> / {testResults.total} câu đúng ({testResults.percentage}%)
                    </p>
                  </div>
                )}

                <div className="space-y-3">
                  {generatedQuiz.questions.map((q, idx) => (
                    <div key={q.id} className="p-3.5 rounded-[4px] bg-[#0D0420]/70 border border-white/10 space-y-2">
                      <div className="flex items-center justify-between text-xs text-[#E5DBF7]">
                        <span className="font-bold font-mono tabular-nums">Câu {idx + 1}</span>
                        <span className="text-[10.5px] font-mono text-theme-accent">{q.cognitive_level}</span>
                      </div>
                      <p className="text-xs font-medium text-white leading-relaxed">{q.question_text}</p>

                      {q.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {Object.entries(q.options).map(([k, v]) => {
                            const isSelected = userAnswers[q.id] === k;
                            const isCorrect = q.correct_key === k;
                            return (
                              <button
                                key={k}
                                type="button"
                                disabled={isTestSubmitted}
                                onClick={() => {
                                  vibrateTap();
                                  soundFx.playClick();
                                  setUserAnswers((prev) => ({ ...prev, [q.id]: k }));
                                }}
                                className={`p-2 rounded-[4px] text-left text-xs transition cursor-pointer border ${
                                  isTestSubmitted && isCorrect
                                    ? 'bg-emerald-600/35 text-emerald-100 border-emerald-400 font-bold'
                                    : isTestSubmitted && isSelected && !isCorrect
                                      ? 'bg-rose-600/35 text-rose-100 border-rose-400 line-through'
                                      : isSelected
                                        ? 'bg-theme-accent/20 text-white border-theme-accent font-semibold'
                                        : 'bg-[#190839] text-[#E5DBF7] border-white/10 hover:border-white/30'
                                }`}
                              >
                                <strong className="text-theme-accent font-mono mr-1.5">{k}.</strong>
                                <span>{v}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {!isTestSubmitted && (
                  <button
                    type="button"
                    onClick={() => {
                      vibrateSuccess();
                      soundFx.playCorrect();
                      setIsTestSubmitted(true);
                    }}
                    className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-[#091812] font-bold text-xs rounded-[4px] cursor-pointer transition"
                  >
                    Nộp bài &amp; xem kết quả chấm điểm
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-[#E5DBF7] px-0.5">
                  <span>
                    Danh sách <span className="font-mono tabular-nums">{generatedQuiz.questions.length}</span> câu hỏi trong đề
                  </span>
                  <span className="text-[11px] font-normal text-[#B6A6D8]">
                    Thứ tự làm bài đã được AI tối ưu hóa
                  </span>
                </div>

                {generatedQuiz.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-[6px] bg-[#190839] border border-white/12 space-y-2.5 hover:border-white/25 transition"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="w-5 h-5 rounded-[4px] bg-theme-accent text-[#190839] flex items-center justify-center font-bold font-mono tabular-nums text-[11px]">
                          {idx + 1}
                        </span>
                        <span className="text-[#E5DBF7] font-medium">
                          {q.cognitive_level || 'THONG_HIEU'}
                          {' · '}
                          <span className="font-mono tabular-nums text-[#B6A6D8]">ID: {q.id}</span>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSwappingQuestionIndex(swappingQuestionIndex === idx ? null : idx)}
                        className="px-2.5 py-1 bg-white/[0.05] hover:bg-white/[0.12] text-[#E5DBF7] rounded-[4px] text-[11px] font-medium flex items-center gap-1 transition cursor-pointer border border-white/12 whitespace-nowrap"
                      >
                        <RotateCcw className="w-3 h-3 text-amber-300" />
                        <span>Đổi câu khác</span>
                      </button>
                    </div>

                    <p className="text-xs font-semibold text-white leading-relaxed">{q.question_text}</p>

                    {q.options && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                        {Object.entries(q.options).map(([k, v]) => (
                          <div
                            key={k}
                            className={`p-2 rounded-[4px] text-[11.5px] border ${
                              showAnswerKeys && q.correct_key === k
                                ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200 font-bold'
                                : 'bg-[#0D0420]/60 border-white/8 text-[#E5DBF7]'
                            }`}
                          >
                            <strong className="text-theme-accent font-mono mr-1.5">{k}.</strong>
                            <span>{v}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {showAnswerKeys && (
                      <div className="p-2.5 rounded-[4px] bg-emerald-950/35 border border-emerald-400/30 text-xs text-emerald-200 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 font-semibold text-[11px] text-emerald-300">
                          <span>
                            Đáp án: <strong className="font-mono">{q.correct_key}</strong>
                          </span>
                          {q.legal_reference && <span>· Căn cứ: {q.legal_reference}</span>}
                        </div>
                        {q.explanation && (
                          <p className="text-[11px] text-emerald-100/90 leading-relaxed">{q.explanation}</p>
                        )}
                      </div>
                    )}

                    {swappingQuestionIndex === idx && (
                      <div className="p-3 rounded-[4px] bg-[#0D0420] border border-amber-400/35 space-y-2 animate-fadeIn">
                        <div className="flex items-center justify-between text-xs text-amber-300 font-semibold">
                          <span>Chọn câu hỏi thay thế từ ngân hàng đề</span>
                          <button
                            type="button"
                            onClick={() => setSwappingQuestionIndex(null)}
                            className="text-[#B6A6D8] hover:text-white cursor-pointer"
                          >
                            Đóng
                          </button>
                        </div>

                        {(() => {
                          const excluded = new Set(generatedQuiz.questions.map((item) => item.id));
                          const alternatives = findAlternativeQuestions(q, excluded);
                          if (alternatives.length === 0) {
                            return (
                              <p className="text-xs text-[#B6A6D8] italic">
                                Không còn câu hỏi thay thế nào khác cùng mức độ nhận thức trong ngân hàng đề.
                              </p>
                            );
                          }
                          return (
                            <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar">
                              {alternatives.map((alt) => (
                                <button
                                  key={alt.id}
                                  type="button"
                                  onClick={() => handleSwapQuestion(idx, alt)}
                                  className="w-full text-left p-2 rounded-[4px] bg-[#190839] hover:bg-emerald-950/50 border border-white/10 hover:border-emerald-400/50 transition cursor-pointer text-xs flex items-center justify-between gap-2"
                                >
                                  <p className="line-clamp-1 text-[#E5DBF7]">{alt.question_text}</p>
                                  <span className="px-2 py-0.5 rounded-[3px] bg-emerald-500/20 text-emerald-300 text-[10.5px] font-semibold shrink-0">
                                    Chọn thay
                                  </span>
                                </button>
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="p-10 rounded-[6px] bg-[#190839] border border-white/12 flex flex-col items-center justify-center text-center space-y-5 min-h-[420px]">
            <div className="w-14 h-14 rounded-[6px] bg-theme-accent/15 border border-theme-accent/35 flex items-center justify-center text-theme-accent">
              <Sparkles className="w-7 h-7" />
            </div>

            <div className="max-w-md space-y-1.5">
              <h4 className="text-base font-bold text-white">
                Sẵn sàng tạo đề thi thử cân bằng tự động
              </h4>
              <p className="text-xs text-[#B6A6D8] leading-relaxed">
                Chọn khung đề mong muốn ở cột bên trái hoặc tùy chỉnh tỷ lệ 4 mức độ nhận thức. Mô hình Gemini sẽ tự động chọn lọc danh sách câu hỏi tối ưu nhất.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 w-full max-w-sm text-left text-xs">
              <div className="p-3 rounded-[4px] bg-[#0D0420]/70 border border-white/12 space-y-0.5">
                <span className="text-[11px] text-[#B6A6D8] block">Tổng câu trong kho</span>
                <strong className="text-base font-bold font-mono tabular-nums text-theme-accent">
                  {bankStats.total} câu
                </strong>
              </div>

              <div className="p-3 rounded-[4px] bg-[#0D0420]/70 border border-white/12 space-y-0.5">
                <span className="text-[11px] text-[#B6A6D8] block">Đã qua thẩm định</span>
                <strong className="text-base font-bold font-mono tabular-nums text-emerald-300">
                  {bankStats.approved} câu
                </strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
