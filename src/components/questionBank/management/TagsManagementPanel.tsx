import React, { useState, useMemo } from 'react';
import { Tag, Plus, Trash2, Edit3, X, Check, Search, Palette } from 'lucide-react';
import { questionBankManager } from '../../../services/questionBankManager';
import { vibrateTap, vibrateSuccess, vibrateError } from '../../../utils/hapticUtils';
import { soundFx } from '../../../services/audioEffects';
import { TAG_COLOR_SCHEMES, getTagColorScheme, setTagColor } from '../../../utils/tagColorUtils';
import { notifyApp } from '../QuestionBankToast';

interface TagsManagementPanelProps {
  tags: string[];
  onUpdated?: () => void;
}

export const TagsManagementPanel: React.FC<TagsManagementPanelProps> = ({
  tags,
  onUpdated
}) => {
  const [newTag, setNewTag] = useState('');
  const [newTagColor, setNewTagColor] = useState('purple');
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeColorMenuTag, setActiveColorMenuTag] = useState<string | null>(null);
  const [confirmDeleteTag, setConfirmDeleteTag] = useState<string | null>(null);
  const [, setColorVersion] = useState(0);

  const tagUsageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    questionBankManager.getQuestions().forEach((q) => {
      (q.tags || []).forEach((t) => {
        const clean = t.trim();
        if (clean) counts[clean] = (counts[clean] || 0) + 1;
      });
    });
    return counts;
  }, [tags]);

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTag = newTag.trim();
    if (!cleanTag) return;

    if (tags.includes(cleanTag)) {
      vibrateError();
      soundFx.playError();
      notifyApp('Trùng tên nhãn', 'Nhãn này đã tồn tại trong danh sách.', 'warning');
      return;
    }

    vibrateSuccess();
    soundFx.playCorrect();
    questionBankManager.addCustomTag(cleanTag);
    setTagColor(cleanTag, newTagColor);
    setNewTag('');
    onUpdated?.();
  };

  const handleStartEdit = (tag: string) => {
    vibrateTap();
    setEditingTag(tag);
    setEditValue(tag);
  };

  const handleSaveEdit = () => {
    const cleanValue = editValue.trim();
    if (!cleanValue || cleanValue === editingTag) {
      setEditingTag(null);
      return;
    }

    if (tags.includes(cleanValue)) {
      vibrateError();
      soundFx.playError();
      notifyApp('Trùng tên nhãn', 'Tên nhãn này đã tồn tại.', 'warning');
      return;
    }

    vibrateSuccess();
    soundFx.playCorrect();
    questionBankManager.updateCustomTag(editingTag!, cleanValue);
    setEditingTag(null);
    onUpdated?.();
  };

  const handleConfirmDelete = () => {
    if (!confirmDeleteTag) return;
    vibrateTap();
    soundFx.playClick();
    questionBankManager.deleteCustomTag(confirmDeleteTag);
    setConfirmDeleteTag(null);
    onUpdated?.();
  };

  const handleSelectColorForTag = (tag: string, colorId: string) => {
    vibrateTap();
    soundFx.playClick();
    setTagColor(tag, colorId);
    setActiveColorMenuTag(null);
    setColorVersion((v) => v + 1);
  };

  const filteredTags = tags.filter((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="space-y-5 font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Create Tag Form (5 cols) */}
        <form
          onSubmit={handleAddTag}
          className="lg:col-span-5 bg-[#190839] p-5 rounded-[6px] border border-white/12 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Plus className="w-4 h-4 text-theme-accent" />
              <span>Tạo thẻ / nhãn lọc mới</span>
            </div>
            <span className="font-mono tabular-nums text-xs text-[#B6A6D8]">
              {tags.length} thẻ
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#E5DBF7] block">
              Tên thẻ / thư mục nhãn
            </label>
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="VD: #deepfake, #nd13_2023, #bao_mat..."
              className="w-full fluent-input px-3 py-2 text-xs"
              maxLength={40}
            />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-[#E5DBF7] block">Màu sắc nhận diện</span>
            <div className="flex items-center gap-2 flex-wrap">
              {Object.values(TAG_COLOR_SCHEMES).map((scheme) => (
                <button
                  key={scheme.id}
                  type="button"
                  onClick={() => setNewTagColor(scheme.id)}
                  className={`w-6 h-6 rounded-[4px] border transition cursor-pointer flex items-center justify-center ${
                    newTagColor === scheme.id
                      ? 'ring-2 ring-white scale-105 border-white'
                      : 'opacity-75 hover:opacity-100 border-black/40'
                  }`}
                  style={{ backgroundColor: scheme.hex }}
                  title={scheme.name}
                >
                  {newTagColor === scheme.id && <Check className="w-3.5 h-3.5 text-slate-950 stroke-[3]" />}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!newTag.trim()}
            className="w-full fluent-btn-primary px-4 py-2 rounded-[4px] font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tạo thẻ mới</span>
          </button>
        </form>

        {/* Right: Search & Tag Directory (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#B6A6D8]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm nhãn theo tên..."
                className="w-full fluent-input pl-9 pr-8 py-2 text-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#B6A6D8] hover:text-white cursor-pointer"
                  aria-label="Xóa tìm kiếm"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="text-xs text-[#B6A6D8] whitespace-nowrap shrink-0">
              Hiển thị <strong className="font-mono tabular-nums text-white">{filteredTags.length}</strong> /{' '}
              <span className="font-mono tabular-nums">{tags.length}</span> nhãn
            </div>
          </div>

          {confirmDeleteTag && (
            <div className="p-3.5 rounded-[4px] bg-rose-950/60 border border-rose-400/40 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-rose-200">
                Xóa nhãn <strong>"{confirmDeleteTag}"</strong> khỏi mọi câu hỏi?
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteTag(null)}
                  className="fluent-btn-secondary px-3 py-1 text-xs cursor-pointer whitespace-nowrap"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-3 py-1 rounded-[4px] bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs cursor-pointer whitespace-nowrap"
                >
                  Xóa nhãn
                </button>
              </div>
            </div>
          )}

          <div className="bg-[#190839] border border-white/12 rounded-[6px] overflow-hidden">
            {filteredTags.length === 0 ? (
              <div className="p-8 text-center text-[#B6A6D8] text-xs space-y-1.5">
                <Tag className="w-7 h-7 text-theme-accent/60 mx-auto" />
                <p>Không tìm thấy nhãn nào phù hợp.</p>
              </div>
            ) : (
              <div className="divide-y divide-white/8">
                {filteredTags.map((tag) => {
                  const scheme = getTagColorScheme(tag);
                  const isColorMenuOpen = activeColorMenuTag === tag;
                  const usage = tagUsageCounts[tag] || 0;

                  return (
                    <div key={tag} className="flex flex-col p-3.5 hover:bg-white/[0.03] transition group">
                      <div className="flex items-center justify-between gap-3">
                        {editingTag === tag ? (
                          <div className="flex items-center gap-2 flex-1 mr-2">
                            <input
                              type="text"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="flex-1 fluent-input px-2.5 py-1.5 text-xs"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveEdit();
                                if (e.key === 'Escape') setEditingTag(null);
                              }}
                            />
                            <button
                              type="button"
                              onClick={handleSaveEdit}
                              className="p-1.5 text-emerald-300 hover:bg-emerald-500/20 rounded-[4px] transition cursor-pointer"
                              title="Lưu"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTag(null)}
                              className="p-1.5 text-[#B6A6D8] hover:text-white hover:bg-white/10 rounded-[4px] transition cursor-pointer"
                              title="Hủy"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-3 h-3 rounded-[3px] shrink-0 ring-1 ring-white/20"
                                style={{ backgroundColor: scheme.hex }}
                              />
                              <span className={`px-2.5 py-0.5 rounded-[4px] text-xs font-semibold border truncate ${scheme.badgeStyle}`}>
                                {tag}
                              </span>
                              <span className="text-[11px] font-mono tabular-nums text-[#B6A6D8]/75 shrink-0">
                                {usage} câu
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => setActiveColorMenuTag(isColorMenuOpen ? null : tag)}
                                className="p-1.5 text-[#B6A6D8] hover:text-amber-300 hover:bg-amber-500/15 rounded-[4px] transition cursor-pointer"
                                title="Đổi màu thẻ"
                              >
                                <Palette className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStartEdit(tag)}
                                className="p-1.5 text-[#B6A6D8] hover:text-sky-300 hover:bg-sky-500/15 rounded-[4px] transition cursor-pointer"
                                title="Đổi tên nhãn"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteTag(tag)}
                                className="p-1.5 text-[#B6A6D8] hover:text-rose-300 hover:bg-rose-500/15 rounded-[4px] transition cursor-pointer"
                                title="Xóa nhãn"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                      {isColorMenuOpen && (
                        <div className="mt-2.5 p-2.5 bg-[#0D0420] rounded-[4px] border border-white/12 flex items-center gap-2 flex-wrap animate-fadeIn">
                          <span className="text-[11px] text-[#B6A6D8]">Chọn màu:</span>
                          <div className="flex items-center gap-1.5">
                            {Object.values(TAG_COLOR_SCHEMES).map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => handleSelectColorForTag(tag, c.id)}
                                className="w-4 h-4 rounded-[3px] border border-black/40 hover:scale-125 transition cursor-pointer"
                                style={{ backgroundColor: c.hex }}
                                title={c.name}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
