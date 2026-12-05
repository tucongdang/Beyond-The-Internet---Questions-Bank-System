import React, { useState, useMemo } from 'react';
import {
  Target,
  CheckCircle2,
  PlusCircle,
  Info,
  Search,
  ExternalLink
} from 'lucide-react';
import { QuestionItem, DigitalCompetencyDomainKey, CognitiveLevel } from '../../types';
import { DIGITAL_COMPETENCY_DOMAINS } from '../../data/digitalCompetencyData';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap } from '../../utils/hapticUtils';
import { ResponsiveModal } from '../ui/ResponsiveModal';

interface BtiCompetencyMatrixQuickPopupProps {
  isOpen: boolean;
  onClose: () => void;
  questions: QuestionItem[];
  onOpenAddQuestionForSlot?: (domainKey: DigitalCompetencyDomainKey, level: CognitiveLevel, subCode?: string) => void;
  onFilterQuestions?: (domain: string, level: string) => void;
  onNavigateToFullMatrix?: () => void;
}

export const BtiCompetencyMatrixQuickPopup: React.FC<BtiCompetencyMatrixQuickPopupProps> = ({
  isOpen,
  onClose,
  questions,
  onOpenAddQuestionForSlot,
  onFilterQuestions,
  onNavigateToFullMatrix
}) => {
  const [activeTab, setActiveTab] = useState<'GRID' | 'GAPS' | '24_SUB'>('GRID');
  const [targetPerCell, setTargetPerCell] = useState<number>(3);

  const domainKeys: DigitalCompetencyDomainKey[] = ['MIEN_1', 'MIEN_2', 'MIEN_3', 'MIEN_4', 'MIEN_5', 'MIEN_6'];
  const cognitiveLevels: CognitiveLevel[] = ['NHAN_BIET', 'THONG_HIEU', 'VAN_DUNG', 'VAN_DUNG_CAO'];

  const levelLabels: Record<CognitiveLevel, string> = {
    NHAN_BIET: 'Nhận Biết (B1-B2)',
    THONG_HIEU: 'Thông Hiểu (B3-B4)',
    VAN_DUNG: 'Vận Dụng (B5-B6)',
    VAN_DUNG_CAO: 'Vận Dụng Cao (B7-B8)'
  };

  const levelShorts: Record<CognitiveLevel, string> = {
    NHAN_BIET: 'NB',
    THONG_HIEU: 'TH',
    VAN_DUNG: 'VD',
    VAN_DUNG_CAO: 'VDC'
  };

  // Calculate Grid Stats
  const matrixStats = useMemo(() => {
    const grid: Record<DigitalCompetencyDomainKey, Record<CognitiveLevel, number>> = {
      MIEN_1: { NHAN_BIET: 0, THONG_HIEU: 0, VAN_DUNG: 0, VAN_DUNG_CAO: 0 },
      MIEN_2: { NHAN_BIET: 0, THONG_HIEU: 0, VAN_DUNG: 0, VAN_DUNG_CAO: 0 },
      MIEN_3: { NHAN_BIET: 0, THONG_HIEU: 0, VAN_DUNG: 0, VAN_DUNG_CAO: 0 },
      MIEN_4: { NHAN_BIET: 0, THONG_HIEU: 0, VAN_DUNG: 0, VAN_DUNG_CAO: 0 },
      MIEN_5: { NHAN_BIET: 0, THONG_HIEU: 0, VAN_DUNG: 0, VAN_DUNG_CAO: 0 },
      MIEN_6: { NHAN_BIET: 0, THONG_HIEU: 0, VAN_DUNG: 0, VAN_DUNG_CAO: 0 },
    };

    questions.forEach(q => {
      const d = q.digital_competency_domain || 'MIEN_1';
      const l = q.cognitive_level || 'THONG_HIEU';
      if (grid[d] && grid[d][l] !== undefined) {
        grid[d][l]++;
      }
    });

    let emptyCount = 0;
    let metTargetCount = 0;
    const gapsList: Array<{
      domainKey: DigitalCompetencyDomainKey;
      domainCode: string;
      domainName: string;
      level: CognitiveLevel;
      count: number;
      needed: number;
    }> = [];

    domainKeys.forEach(dKey => {
      const dom = DIGITAL_COMPETENCY_DOMAINS[dKey];
      cognitiveLevels.forEach(lvl => {
        const cnt = grid[dKey][lvl];
        if (cnt === 0) emptyCount++;
        if (cnt >= targetPerCell) {
          metTargetCount++;
        } else {
          gapsList.push({
            domainKey: dKey,
            domainCode: dom.code,
            domainName: dom.name,
            level: lvl,
            count: cnt,
            needed: targetPerCell - cnt
          });
        }
      });
    });

    const totalCells = 24;
    const coverage = Math.round(((totalCells - emptyCount) / totalCells) * 100);

    return { grid, emptyCount, metTargetCount, gapsList, coverage };
  }, [questions, targetPerCell]);

  // Handle Quick Create Question for specific cell
  const handleQuickCreate = (dKey: DigitalCompetencyDomainKey, lvl: CognitiveLevel, subCode?: string) => {
    vibrateTap();
    soundFx.playClick();
    if (onOpenAddQuestionForSlot) {
      onOpenAddQuestionForSlot(dKey, lvl, subCode);
    }
    onClose();
  };

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="4xl"
      zIndexClass="z-[90]"
      panelClassName="sm:h-[90vh]"
      icon={
        <div className="p-2 bg-theme-accent/15 border border-theme-accent/30 rounded-[4px] text-theme-accent">
          <Target className="w-5 h-5" />
        </div>
      }
      title={
        <span className="flex items-center gap-2 flex-wrap">
          <span>Tra Cứu Nhanh Ma Trận BTI 2026</span>
          <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-[4px] bg-amber-500/15 text-amber-300 border border-amber-400/30 font-mono">
            TT 02/2025
          </span>
        </span>
      }
      subtitle="Tóm tắt độ phủ 6 Miền × 4 Mức độ nhận thức — tra cứu vùng thiếu sót khi soạn đề"
      bodyClassName="space-y-4 flex flex-col overflow-hidden text-xs font-sans"
      footer={
        <div className="flex items-center justify-between gap-3 font-sans">
          {onNavigateToFullMatrix ? (
            <button
              type="button"
              onClick={() => {
                vibrateTap();
                soundFx.playClick();
                onNavigateToFullMatrix();
                onClose();
              }}
              className="text-theme-accent hover:text-white text-xs font-semibold flex items-center gap-1.5 underline underline-offset-2 transition cursor-pointer"
            >
              <span>Xem Bảng Ma Trận Đầy Đủ</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          ) : <div />}

          <button
            type="button"
            onClick={onClose}
            className="fluent-btn-secondary px-4 py-1.5 text-xs cursor-pointer"
          >
            Đóng Tra Cứu
          </button>
        </div>
      }
    >
      {/* Top KPI Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#160A2A] p-3 rounded-[6px] border border-white/12 text-xs shrink-0">
        <div>
          <span className="text-[#B6A6D8] text-[11px] block">Tổng số câu hỏi</span>
          <strong className="text-amber-300 font-bold text-sm font-mono tabular-nums">
            {questions.length} câu
          </strong>
        </div>
        <div>
          <span className="text-[#B6A6D8] text-[11px] block">Độ phủ ma trận</span>
          <strong className="text-emerald-300 font-bold text-sm font-mono tabular-nums">
            {matrixStats.coverage}%
          </strong>
        </div>
        <div>
          <span className="text-[#B6A6D8] text-[11px] block">Số ô đạt chỉ tiêu</span>
          <strong className="text-sky-300 font-bold text-sm font-mono tabular-nums">
            {matrixStats.metTargetCount} / 24 ô
          </strong>
        </div>
        <div>
          <span className="text-[#B6A6D8] text-[11px] block">Vùng trắng (0 câu)</span>
          <strong className="text-rose-400 font-bold text-sm font-mono tabular-nums">
            {matrixStats.emptyCount} ô
          </strong>
        </div>
      </div>

      {/* Tab & Threshold Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0 border-b border-white/10 pb-2.5">
        <div className="flex items-center gap-1 bg-[#160A2A] p-1 rounded-[4px] border border-white/12 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('GRID')}
            className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold transition cursor-pointer ${
              activeTab === 'GRID' ? 'bg-theme-accent text-[#190839]' : 'text-[#B6A6D8] hover:text-white'
            }`}
          >
            Ma Trận 6×4 Heatmap
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('GAPS')}
            className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'GAPS' ? 'bg-theme-accent text-[#190839]' : 'text-[#B6A6D8] hover:text-white'
            }`}
          >
            <span>Vùng Cần Bổ Sung</span>
            <span className="font-mono tabular-nums text-[11px] opacity-85">
              · {matrixStats.gapsList.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#B6A6D8]">Chỉ tiêu</span>
          <select
            value={targetPerCell}
            onChange={(e) => setTargetPerCell(Number(e.target.value))}
            className="bg-[#0D0420] text-amber-200 border border-white/15 rounded-[4px] px-2.5 py-1 font-semibold focus:outline-none focus:border-theme-accent text-xs"
          >
            <option value={1} className="bg-[#190839]">≥ 1 câu/ô</option>
            <option value={2} className="bg-[#190839]">≥ 2 câu/ô</option>
            <option value={3} className="bg-[#190839]">≥ 3 câu/ô</option>
            <option value={5} className="bg-[#190839]">≥ 5 câu/ô</option>
          </select>
        </div>
      </div>

      {/* Tab Content Area */}
      <div className="overflow-y-auto flex-1 pr-1 space-y-3 text-xs custom-scrollbar min-h-[220px]">
        {activeTab === 'GRID' && (
          <div className="space-y-2.5">
            <div className="overflow-x-auto border border-white/12 rounded-[6px] bg-[#160A2A]">
              <table className="w-full text-center border-collapse">
                <thead>
                  <tr className="bg-[#190839] text-[#B6A6D8] border-b border-white/12 text-[11px]">
                    <th className="p-2.5 text-left w-2/5 font-semibold">Miền Năng Lực</th>
                    {cognitiveLevels.map(lvl => (
                      <th key={lvl} className="p-2.5 w-1/8 font-mono">{levelShorts[lvl]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {domainKeys.map(dKey => {
                    const dom = DIGITAL_COMPETENCY_DOMAINS[dKey];
                    const row = matrixStats.grid[dKey];
                    return (
                      <tr key={dKey} className="border-b border-white/10 last:border-b-0 hover:bg-white/[0.03] transition">
                        <td className="p-2.5 text-left font-sans text-slate-200">
                          <span className="font-bold font-mono text-amber-300 mr-1.5">{dom.code}</span>
                          <span className="text-xs truncate block sm:inline">{dom.name}</span>
                        </td>
                        {cognitiveLevels.map(lvl => {
                          const cnt = row[lvl];
                          const isZero = cnt === 0;
                          const isTargetMet = cnt >= targetPerCell;

                          return (
                            <td key={lvl} className="p-1.5">
                              <button
                                type="button"
                                onClick={() => handleQuickCreate(dKey, lvl)}
                                className={`w-full py-1.5 px-1 rounded-[4px] font-mono tabular-nums font-bold text-xs transition flex items-center justify-center gap-1 cursor-pointer group ${
                                  isZero
                                    ? 'bg-rose-950/60 border border-rose-500/45 text-rose-300 hover:bg-rose-900/60'
                                    : isTargetMet
                                    ? 'bg-emerald-950/50 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/60'
                                    : 'bg-amber-950/50 border border-amber-500/40 text-amber-300 hover:bg-amber-900/60'
                                }`}
                                title={`Bấm để tạo ngay câu hỏi cho ${dom.name} - ${levelLabels[lvl]}`}
                              >
                                <span>{cnt}</span>
                                <PlusCircle className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-white" />
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-[#B6A6D8] bg-[#160A2A] p-2.5 rounded-[4px] border border-white/10">
              <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Bấm trực tiếp vào ô số câu để mở trình soạn câu hỏi mới cho Miền và Mức độ tương ứng.</span>
            </div>
          </div>
        )}

        {activeTab === 'GAPS' && (
          <div className="space-y-2">
            {matrixStats.gapsList.length === 0 ? (
              <div className="p-6 text-center bg-emerald-950/25 border border-emerald-500/35 rounded-[6px] text-emerald-200 space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <p className="font-bold text-sm">
                  Tất cả 24 ô ma trận đã đạt chỉ tiêu (<span className="font-mono tabular-nums">{targetPerCell}</span> câu/ô).
                </p>
                <p className="text-xs text-[#B6A6D8]">Kho câu hỏi đã phủ kín Khung Năng Lực BTI 2026.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {matrixStats.gapsList.map((gap, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-[#160A2A] border border-rose-500/30 rounded-[6px] flex flex-wrap items-center justify-between gap-3 hover:border-rose-400/55 transition"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 bg-rose-500/15 border border-rose-400/35 rounded-[4px] text-rose-300 font-mono font-bold text-[10px]">
                          {gap.domainCode}
                        </span>
                        <strong className="text-amber-300 font-sans text-xs">{gap.domainName}</strong>
                      </div>
                      <p className="text-[11px] text-[#B6A6D8]">
                        Mức độ: <span className="text-sky-300 font-semibold">{levelLabels[gap.level]}</span>
                        <span className="mx-1.5">·</span>
                        Hiện có: <span className="text-rose-400 font-mono tabular-nums font-bold">{gap.count}</span> câu (cần thêm{' '}
                        <span className="text-amber-300 font-mono tabular-nums font-bold">+{gap.needed}</span>)
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {gap.count > 0 && onFilterQuestions && (
                        <button
                          type="button"
                          onClick={() => {
                            vibrateTap();
                            soundFx.playClick();
                            onFilterQuestions(gap.domainKey, gap.level);
                            onClose();
                          }}
                          className="fluent-btn-secondary px-2.5 py-1.5 text-xs flex items-center gap-1 cursor-pointer"
                          title={`Lọc ${gap.count} câu hỏi hiện có trong ô này`}
                        >
                          <Search className="w-3.5 h-3.5" />
                          <span>Lọc (<span className="font-mono tabular-nums">{gap.count}</span>)</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleQuickCreate(gap.domainKey, gap.level)}
                        className="fluent-btn-primary px-3 py-1.5 text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Soạn Đề Ngay</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </ResponsiveModal>
  );
};
