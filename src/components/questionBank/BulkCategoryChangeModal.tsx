import React, { useState } from 'react';
import { notifyApp } from './QuestionBankToast';
import { 
  FolderEdit, 
  CheckCircle2, 
  Layers, 
  Tag, 
  Sparkles, 
  Scale, 
  ShieldCheck, 
  Target, 
  AlertCircle,
  HelpCircle,
  Hash
} from 'lucide-react';
import { 
  QuestionItem, 
  CompetitionStage, 
  CognitiveLevel, 
  DigitalCompetencyDomainKey, 
  ApprovalStatus,
  QuestionRoundFormat
} from '../../types';
import { 
  DIGITAL_COMPETENCY_DOMAINS, 
  COGNITIVE_LEVELS, 
  COMPETITION_STAGES,
  QUESTION_ROUND_FORMATS,
  BTI_ROUND_GROUPS,
  BtiRoundGroupKey,
  getActiveFormatsForRoundGroup
} from '../../data/digitalCompetencyData';
import { questionBankManager } from '../../services/questionBankManager';
import { BulkUpdatePreviewModal, BulkPreviewItem } from './BulkUpdatePreviewModal';
import { soundFx } from '../../services/audioEffects';
import { vibrateTap, vibrateSuccess } from '../../utils/hapticUtils';
import { ResponsiveModal } from '../ui/ResponsiveModal';

interface BulkCategoryChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedQuestionIds: string[];
  questions: QuestionItem[];
  onSuccess: (updatedCount: number) => void;
}

export const BulkCategoryChangeModal: React.FC<BulkCategoryChangeModalProps> = ({
  isOpen,
  onClose,
  selectedQuestionIds,
  questions,
  onSuccess
}) => {
  // Enabled toggles
  const [updateCategory, setUpdateCategory] = useState<boolean>(true);
  const [updateRoundGroup, setUpdateRoundGroup] = useState<boolean>(false);
  const [updateStage, setUpdateStage] = useState<boolean>(false);
  const [updateDomain, setUpdateDomain] = useState<boolean>(false);
  const [updateLevel, setUpdateLevel] = useState<boolean>(false);
  const [updateLegal, setUpdateLegal] = useState<boolean>(false);
  const [updateStatus, setUpdateStatus] = useState<boolean>(false);
  const [reindexIdPrefix, setReindexIdPrefix] = useState<boolean>(false);

  // Field values
  const [category, setCategory] = useState<string>('An toàn thông tin & Quyền riêng tư');
  const [selectedRoundGroup, setSelectedRoundGroup] = useState<BtiRoundGroupKey>('KHOI_DONG');
  const [roundFormat, setRoundFormat] = useState<QuestionRoundFormat>('KHOI_DONG_RIENG');
  const [stage, setStage] = useState<CompetitionStage>('BAN_KET_1');
  const [domain, setDomain] = useState<DigitalCompetencyDomainKey>('MIEN_4');
  const [level, setLevel] = useState<CognitiveLevel>('THONG_HIEU');
  const [legalReference, setLegalReference] = useState<string>('Thông tư 02/2025/TT-BGDĐT');
  const [status, setStatus] = useState<ApprovalStatus>('APPROVED');

  // Preview state
  const [isPreviewing, setIsPreviewing] = useState<boolean>(false);
  const [previewItems, setPreviewItems] = useState<BulkPreviewItem[]>([]);
  const [pendingUpdates, setPendingUpdates] = useState<Partial<QuestionItem>>({});
  const [pendingReindex, setPendingReindex] = useState<boolean>(false);

  const count = selectedQuestionIds.length;

  const customCatNames = questionBankManager.getCustomCategories().map(c => c.name);
  const categoryPresets = Array.from(new Set([
    ...customCatNames,
    'Tư duy Logic',
    'Toán học & Thuật toán',
    'Đố vui & Tri thức số',
    'Miền I: Khai thác dữ liệu & thông tin',
    'Miền II: Giao tiếp & Trách nhiệm số',
    'Miền III: Sáng tạo nội dung số',
    'Miền IV: An toàn & Quyền riêng tư',
    'Miền V: Giải quyết vấn đề & Kỹ năng số',
    'Miền VI: Trí tuệ nhân tạo (AI & GenAI)',
    'Luật An ninh mạng 2018',
    'Nghị định 13/2023/NĐ-CP (Bảo vệ dữ liệu cá nhân)',
    'Nghị định 15/2020/NĐ-CP (Xử phạt hành chính viễn thông)',
    'Bộ Quy tắc ứng xử trên mạng xã hội',
    'Phòng chống Deepfake & Lừa đảo trực tuyến'
  ]));

  const legalPresets = [
    'Thông tư 02/2025/TT-BGDĐT',
    'Nghị định 13/2023/NĐ-CP',
    'Nghị định 15/2020/NĐ-CP (sửa đổi NĐ 14/2022/NĐ-CP)',
    'Luật An ninh mạng 2018',
    'Luật Giao dịch điện tử 2023',
    'Luật An toàn thông tin mạng 2015',
    'Khung DigComp 2.2 Châu Âu'
  ];

  const handleRoundGroupChange = (grp: BtiRoundGroupKey) => {
    setSelectedRoundGroup(grp);
    const activeFormats = getActiveFormatsForRoundGroup(grp);
    if (activeFormats.length > 0) {
      setRoundFormat(activeFormats[0].format);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (count === 0) {
      notifyApp('Chưa chọn câu hỏi', 'Chưa có câu hỏi nào được chọn.', 'warning');
      return;
    }

    if (!updateCategory && !updateRoundGroup && !updateStage && !updateDomain && !updateLevel && !updateLegal && !updateStatus && !reindexIdPrefix) {
      notifyApp('Thiếu thông tin cập nhật', 'Vui lòng tích chọn ít nhất 1 thuộc tính để cập nhật hàng loạt.', 'warning');
      return;
    }

    vibrateTap();
    soundFx.playClick();

    const updates: Partial<QuestionItem> = {};

    if (updateCategory) {
      updates.category = category.trim();
    }

    if (updateRoundGroup) {
      updates.round_format = roundFormat;
      const fmtInfo = QUESTION_ROUND_FORMATS[roundFormat];
      if (fmtInfo) {
        updates.round_name = fmtInfo.name;
        updates.round_type = fmtInfo.defaultRoundType;
        if (fmtInfo.defaultTimeLimit) {
          updates.time_limit = fmtInfo.defaultTimeLimit;
        }
        if (fmtInfo.defaultPoints) {
          updates.points = fmtInfo.defaultPoints;
        }
      }
    }

    if (updateStage) {
      updates.stage = stage;
    }

    if (updateDomain) {
      updates.digital_competency_domain = domain;
    }

    if (updateLevel) {
      updates.cognitive_level = level;
    }

    if (updateLegal) {
      updates.legal_reference = legalReference.trim();
    }

    if (updateStatus) {
      updates.approval_status = status;
      if (status === 'APPROVED') {
        updates.approved_by = questionBankManager.getCurrentUser().name;
      }
    }

    // Process updates
    let updatedCount = 0;
    if (reindexIdPrefix && updateRoundGroup) {
      // Reindex prefix according to round group
      const prefixMap: Record<BtiRoundGroupKey, string> = {
        KHOI_DONG: 'KD',
        VCNV: 'VCNV',
        TANG_TOC: 'TT',
        VE_DICH: 'VD',
        VONG_LOAI: 'VL',
        PHU: 'PHU'
      };
      const prefix = prefixMap[selectedRoundGroup] || 'Q';

      const allQuestions = questionBankManager.getQuestions();
      const idSet = new Set(selectedQuestionIds);
      let localCounter = 0;

      // Count existing questions with this prefix not in selected set
      allQuestions.forEach(q => {
        if (!idSet.has(q.id) && q.id.startsWith(prefix + '_')) {
          const numPart = parseInt(q.id.replace(prefix + '_', ''), 10);
          if (!isNaN(numPart) && numPart > localCounter) {
            localCounter = numPart;
          }
        }
      });

      selectedQuestionIds.forEach(id => {
        localCounter++;
        const newId = `${prefix}_${localCounter < 10 ? '0' + localCounter : localCounter}`;
        questionBankManager.updateQuestion(id, {
          ...updates,
          id: newId
        });
        updatedCount++;
      });
    } else {
      updatedCount = questionBankManager.batchUpdate(selectedQuestionIds, updates);
    }

    vibrateSuccess();
    soundFx.playCorrect();
    onSuccess(updatedCount);
    onClose();
  };

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
      zIndexClass="z-[90]"
      icon={
        <div className="p-2 rounded-[4px] bg-theme-accent/15 border border-theme-accent/30 text-theme-accent">
          <FolderEdit className="w-5 h-5" />
        </div>
      }
      title={
        <span className="flex items-center gap-2 flex-wrap">
          <span>Đổi Danh Mục &amp; Phân Loại Hàng Loạt</span>
          <span className="text-[11px] px-2 py-0.5 rounded-[4px] bg-emerald-950/70 text-emerald-300 border border-emerald-500/35 font-mono tabular-nums">
            {count} câu hỏi
          </span>
        </span>
      }
      subtitle={`Chọn các trường cần thay đổi hàng loạt cho ${count} câu hỏi đã đánh dấu.`}
      bodyClassName="!p-0 flex flex-col overflow-hidden"
      footer={
        <div className="flex items-center justify-between gap-3 font-sans">
          <button
            type="button"
            onClick={onClose}
            className="fluent-btn-secondary px-4 py-2 text-xs cursor-pointer"
          >
            Hủy bỏ
          </button>

          <button
            type="submit"
            form="bulk-category-change-form"
            className="fluent-btn-primary px-5 py-2 text-xs flex items-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              Áp dụng cập nhật (<span className="font-mono tabular-nums">{count}</span> câu)
            </span>
          </button>
        </div>
      }
    >
      <form
        id="bulk-category-change-form"
        onSubmit={handleSubmit}
        className="p-5 space-y-4 overflow-y-auto flex-1 text-xs font-sans custom-scrollbar"
      >
        {/* Notice */}
        <div className="p-3 rounded-[4px] bg-amber-950/30 border border-amber-500/30 text-amber-200 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <strong>Lưu ý:</strong> Chỉ những mục được{' '}
            <span className="text-amber-300 font-bold">tích chọn</span> mới được áp dụng đồng thời lên{' '}
            <span className="font-mono tabular-nums font-bold">{count}</span> câu hỏi đã chọn. Các trường còn lại giữ nguyên giá trị ban đầu.
          </div>
        </div>

        {/* 1. Category (Chủ đề / Danh mục) */}
        <div className={`p-3.5 rounded-[6px] border transition ${updateCategory ? 'bg-[#190839] border-theme-accent/40' : 'bg-white/[0.02] border-white/10 opacity-70'}`}>
          <label className="flex items-center gap-2 font-sans font-bold text-slate-100 mb-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={updateCategory}
              onChange={e => setUpdateCategory(e.target.checked)}
              className="w-4 h-4 rounded-[2px] bg-[#160A2A] border-theme-accent/40 text-theme-accent accent-theme-accent cursor-pointer"
            />
            <Tag className="w-3.5 h-3.5 text-theme-accent" />
            <span>1. Tên Danh Mục / Chủ Đề</span>
          </label>

          {updateCategory && (
            <div className="space-y-2 mt-2 pl-6">
              <input
                type="text"
                value={category}
                onChange={e => setCategory(e.target.value)}
                placeholder="Nhập tên chủ đề hoặc chọn từ danh sách bên dưới..."
                className="w-full px-3 py-2 bg-[#0D0420] border border-white/15 rounded-[4px] text-white focus:outline-none focus:border-theme-accent text-xs"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {categoryPresets.slice(0, 6).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCategory(preset)}
                    className={`text-[11px] px-2.5 py-1 rounded-[4px] border transition cursor-pointer ${
                      category === preset
                        ? 'bg-theme-accent text-[#190839] border-theme-accent font-bold'
                        : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border-white/12'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 2. Round Group & Format */}
        <div className={`p-3.5 rounded-[6px] border transition ${updateRoundGroup ? 'bg-[#190839] border-sky-500/40' : 'bg-white/[0.02] border-white/10 opacity-70'}`}>
          <label className="flex items-center gap-2 font-sans font-bold text-slate-100 mb-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={updateRoundGroup}
              onChange={e => setUpdateRoundGroup(e.target.checked)}
              className="w-4 h-4 rounded-[2px] bg-[#160A2A] border-sky-400 text-sky-400 accent-sky-400 cursor-pointer"
            />
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>2. Vòng Thi &amp; Định Dạng Phần Thi</span>
          </label>

          {updateRoundGroup && (
            <div className="space-y-3 mt-2 pl-6">
              <div>
                <label className="block text-[11px] font-sans text-[#B6A6D8] mb-1.5">Chọn Vòng thi BTI 2026:</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {Object.values(BTI_ROUND_GROUPS).map(grp => (
                    <button
                      key={grp.key}
                      type="button"
                      onClick={() => handleRoundGroupChange(grp.key)}
                      className={`px-2.5 py-1.5 rounded-[4px] text-[11px] font-sans font-semibold border text-left transition cursor-pointer ${
                        selectedRoundGroup === grp.key
                          ? 'bg-sky-500/20 text-sky-200 border-sky-400/60'
                          : 'bg-[#0D0420] text-slate-300 border-white/12 hover:bg-white/[0.05]'
                      }`}
                    >
                      {grp.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-sans text-[#B6A6D8] mb-1">Định dạng câu hỏi cụ thể:</label>
                <select
                  value={roundFormat}
                  onChange={e => setRoundFormat(e.target.value as QuestionRoundFormat)}
                  className="w-full px-3 py-2 bg-[#0D0420] border border-white/15 rounded-[4px] text-white focus:outline-none focus:border-sky-400 text-xs"
                >
                  {getActiveFormatsForRoundGroup(selectedRoundGroup).map(fmt => (
                    <option key={fmt.format} value={fmt.format} className="bg-[#190839]">
                      {fmt.name} ({fmt.defaultTimeLimit}s) - {fmt.scoringRule}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-2 text-[11px] text-amber-300 font-sans cursor-pointer select-none bg-amber-950/20 p-2 rounded-[4px] border border-amber-500/30">
                  <input
                    type="checkbox"
                    checked={reindexIdPrefix}
                    onChange={e => setReindexIdPrefix(e.target.checked)}
                    className="w-3.5 h-3.5 rounded-[2px] text-amber-400 accent-amber-400 cursor-pointer"
                  />
                  <Hash className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>
                    Đánh lại tiền tố mã câu theo vòng mới (VD:{' '}
                    <span className="font-mono">KD_01, VCNV_01, TT_01, VD_01</span>...)
                  </span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* 3. Stage & Level */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className={`p-3.5 rounded-[6px] border transition ${updateStage ? 'bg-[#190839] border-purple-500/40' : 'bg-white/[0.02] border-white/10 opacity-70'}`}>
            <label className="flex items-center gap-2 font-sans font-bold text-slate-100 mb-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={updateStage}
                onChange={e => setUpdateStage(e.target.checked)}
                className="w-4 h-4 rounded-[2px] bg-[#160A2A] border-purple-400 text-purple-400 accent-purple-400 cursor-pointer"
              />
              <Target className="w-3.5 h-3.5 text-purple-400" />
              <span>3. Giai Đoạn Thi Đấu</span>
            </label>

            {updateStage && (
              <div className="pl-6 mt-1">
                <select
                  value={stage}
                  onChange={e => setStage(e.target.value as CompetitionStage)}
                  className="w-full px-2.5 py-1.5 bg-[#0D0420] border border-white/15 rounded-[4px] text-white focus:outline-none focus:border-purple-400 text-xs"
                >
                  {Object.values(COMPETITION_STAGES).map(st => (
                    <option key={st.stage} value={st.stage} className="bg-[#190839]">
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className={`p-3.5 rounded-[6px] border transition ${updateLevel ? 'bg-[#190839] border-amber-500/40' : 'bg-white/[0.02] border-white/10 opacity-70'}`}>
            <label className="flex items-center gap-2 font-sans font-bold text-slate-100 mb-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={updateLevel}
                onChange={e => setUpdateLevel(e.target.checked)}
                className="w-4 h-4 rounded-[2px] bg-[#160A2A] border-amber-400 text-amber-400 accent-amber-400 cursor-pointer"
              />
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>4. Mức Độ Nhận Thức</span>
            </label>

            {updateLevel && (
              <div className="pl-6 mt-1">
                <select
                  value={level}
                  onChange={e => setLevel(e.target.value as CognitiveLevel)}
                  className="w-full px-2.5 py-1.5 bg-[#0D0420] border border-white/15 rounded-[4px] text-white focus:outline-none focus:border-amber-400 text-xs"
                >
                  {Object.values(COGNITIVE_LEVELS).map(lvl => (
                    <option key={lvl.level} value={lvl.level} className="bg-[#190839]">
                      {lvl.name} ({lvl.levelsRange})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* 5. Digital Competency Domain */}
        <div className={`p-3.5 rounded-[6px] border transition ${updateDomain ? 'bg-[#190839] border-emerald-500/40' : 'bg-white/[0.02] border-white/10 opacity-70'}`}>
          <label className="flex items-center gap-2 font-sans font-bold text-slate-100 mb-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={updateDomain}
              onChange={e => setUpdateDomain(e.target.checked)}
              className="w-4 h-4 rounded-[2px] bg-[#160A2A] border-emerald-400 text-emerald-400 accent-emerald-400 cursor-pointer"
            />
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>5. Miền Năng Lực Số (Thông tư 02/2025/TT-BGDĐT)</span>
          </label>

          {updateDomain && (
            <div className="pl-6 mt-2 space-y-2">
              <select
                value={domain}
                onChange={e => setDomain(e.target.value as DigitalCompetencyDomainKey)}
                className="w-full px-3 py-2 bg-[#0D0420] border border-white/15 rounded-[4px] text-white focus:outline-none focus:border-emerald-400 text-xs"
              >
                {Object.values(DIGITAL_COMPETENCY_DOMAINS).map(dom => (
                  <option key={dom.key} value={dom.key} className="bg-[#190839]">
                    {dom.code}: {dom.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[#B6A6D8]">
                {DIGITAL_COMPETENCY_DOMAINS[domain]?.description}
              </p>
            </div>
          )}
        </div>

        {/* 6. Legal Reference & Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className={`p-3.5 rounded-[6px] border transition ${updateLegal ? 'bg-[#190839] border-amber-500/40' : 'bg-white/[0.02] border-white/10 opacity-70'}`}>
            <label className="flex items-center gap-2 font-sans font-bold text-slate-100 mb-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={updateLegal}
                onChange={e => setUpdateLegal(e.target.checked)}
                className="w-4 h-4 rounded-[2px] bg-[#160A2A] border-amber-400 text-amber-400 accent-amber-400 cursor-pointer"
              />
              <Scale className="w-3.5 h-3.5 text-amber-400" />
              <span>6. Căn Cứ Pháp Lý</span>
            </label>

            {updateLegal && (
              <div className="pl-6 mt-1 space-y-1.5">
                <input
                  type="text"
                  value={legalReference}
                  onChange={e => setLegalReference(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#0D0420] border border-white/15 rounded-[4px] text-white focus:outline-none focus:border-amber-400 text-xs"
                  placeholder="VD: Nghị định 13/2023/NĐ-CP"
                />
                <div className="flex flex-wrap gap-1">
                  {legalPresets.slice(0, 3).map(lp => (
                    <button
                      key={lp}
                      type="button"
                      onClick={() => setLegalReference(lp)}
                      className="text-[10px] px-2 py-0.5 rounded-[4px] bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/12 cursor-pointer"
                    >
                      {lp}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={`p-3.5 rounded-[6px] border transition ${updateStatus ? 'bg-[#190839] border-emerald-500/40' : 'bg-white/[0.02] border-white/10 opacity-70'}`}>
            <label className="flex items-center gap-2 font-sans font-bold text-slate-100 mb-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={updateStatus}
                onChange={e => setUpdateStatus(e.target.checked)}
                className="w-4 h-4 rounded-[2px] bg-[#160A2A] border-emerald-400 text-emerald-400 accent-emerald-400 cursor-pointer"
              />
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>7. Trạng Thái Duyệt</span>
            </label>

            {updateStatus && (
              <div className="pl-6 mt-1">
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value as ApprovalStatus)}
                  className="w-full px-2.5 py-1.5 bg-[#0D0420] border border-white/15 rounded-[4px] text-white focus:outline-none focus:border-emerald-400 text-xs"
                >
                  <option value="APPROVED" className="bg-[#190839]">Đã Phê Duyệt (APPROVED)</option>
                  <option value="PENDING_REVIEW" className="bg-[#190839]">Chờ Thẩm Định (PENDING_REVIEW)</option>
                  <option value="DRAFT" className="bg-[#190839]">Bản Thảo (DRAFT)</option>
                </select>
              </div>
            )}
          </div>
        </div>
      </form>
    </ResponsiveModal>
  );
};
