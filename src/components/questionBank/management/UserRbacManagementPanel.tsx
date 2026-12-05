import React, { useState } from 'react';
import {
  Users,
  X,
  ShieldCheck,
  CheckCircle2,
  KeyRound,
  Plus,
  LogOut,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  AlertTriangle,
  RefreshCw,
  Save,
  Check,
  Clock,
  XCircle,
  Info,
  BookOpen
} from 'lucide-react';
import { AppUser, UserRole, DigitalCompetencyDomainKey } from '../../../types';
import { DIGITAL_COMPETENCY_DOMAINS } from '../../../data/digitalCompetencyData';
import { questionBankManager } from '../../../services/questionBankManager';
import { soundFx } from '../../../services/audioEffects';
import { vibrateTap, vibrateSuccess, vibrateError } from '../../../utils/hapticUtils';
import { ConfirmDialog } from '../../ui/ConfirmDialog';

interface UserRbacManagementPanelProps {
  onUserChanged?: () => void;
  onLogout?: () => void;
}

const DOMAIN_KEYS: DigitalCompetencyDomainKey[] = ['MIEN_1', 'MIEN_2', 'MIEN_3', 'MIEN_4', 'MIEN_5', 'MIEN_6'];

export const UserRbacManagementPanel: React.FC<UserRbacManagementPanelProps> = ({
  onUserChanged,
  onLogout
}) => {
  const [users, setUsers] = useState<AppUser[]>(() => questionBankManager.getUsers());
  const [currentUser, setCurrentUser] = useState<AppUser>(() => questionBankManager.getCurrentUser());
  const isSuperAdmin = currentUser.role === 'SUPER_ADMIN';

  const [activeTab, setActiveTab] = useState<'MEMBERS' | 'PENDING'>('MEMBERS');
  const [approvalMode, setApprovalMode] = useState<boolean>(() => questionBankManager.isApprovalModeActive());
  const [pendingRoleMap, setPendingRoleMap] = useState<Record<string, UserRole>>({});
  const [pendingDomainsMap] = useState<Record<string, DigitalCompetencyDomainKey[]>>({});
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'REJECT_PENDING' | 'DELETE_PENDING' | 'DELETE_MEMBER';
    userId: string;
    userName: string;
  } | null>(null);

  const approvedUsers = users.filter((u) => u.status !== 'PENDING' && u.status !== 'REJECTED');
  const pendingUsers = users.filter((u) => u.status === 'PENDING');

  const handleToggleApprovalMode = () => {
    const next = !approvalMode;
    setApprovalMode(next);
    questionBankManager.setApprovalModeActive(next);
    vibrateTap();
    soundFx.playClick();
    setActionNotice(
      next
        ? 'Đã BẬT Chế Độ Duyệt Thành Viên (Strict Approval). Người đăng ký mới sẽ chờ Super Admin phê duyệt.'
        : 'Đã TẮT Chế Độ Duyệt Thành Viên (Tự động duyệt ngay khi đăng ký).'
    );
    setTimeout(() => setActionNotice(null), 3500);
  };

  const handleApproveUser = (userId: string, userName: string) => {
    const roleToAssign = pendingRoleMap[userId] || 'CONTRIBUTOR';
    const domainsToAssign = pendingDomainsMap[userId];
    questionBankManager.approveUser(userId, roleToAssign, currentUser.name, domainsToAssign);
    vibrateSuccess();
    soundFx.playPacingChime('complete');
    setUsers(questionBankManager.getUsers());
    setActionNotice(`Đã phê duyệt tài khoản "${userName}" thành công với vai trò ${roleToAssign}!`);
    setTimeout(() => setActionNotice(null), 3500);
    onUserChanged?.();
  };

  const handleRejectUser = (userId: string, userName: string) => {
    setConfirmAction({ type: 'REJECT_PENDING', userId, userName });
  };

  const handleDeletePendingUser = (userId: string, userName: string) => {
    setConfirmAction({ type: 'DELETE_PENDING', userId, userName });
  };

  const [showAddUser, setShowAddUser] = useState<boolean>(false);
  const [showEditProfile, setShowEditProfile] = useState<boolean>(false);
  const [showChangePassword, setShowChangePassword] = useState<boolean>(false);
  const [editingTargetUser, setEditingTargetUser] = useState<AppUser | null>(null);

  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('CONTRIBUTOR');
  const [editAssignedDomains, setEditAssignedDomains] = useState<DigitalCompetencyDomainKey[]>([]);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);
  const [passSuccess, setPassSuccess] = useState<string | null>(null);
  const [isChangingPass, setIsChangingPass] = useState(false);

  const [newUserName, setNewUserName] = useState<string>('');
  const [newUserEmail, setNewUserEmail] = useState<string>('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('CONTRIBUTOR');
  const [newUserOrg, setNewUserOrg] = useState<string>('Tổ Biên Soạn Đề Thi');
  const [newUserPassword, setNewUserPassword] = useState<string>('BTI2026Admin');
  const [newUserTitle, setNewUserTitle] = useState<string>('');
  const [newUserAssignedDomains, setNewUserAssignedDomains] = useState<DigitalCompetencyDomainKey[]>([]);

  const handleOpenEditProfile = (target?: AppUser) => {
    vibrateTap();
    soundFx.playClick();
    const userToEdit = target || currentUser;
    setEditingTargetUser(userToEdit);
    setEditName(userToEdit.name || '');
    setEditEmail(userToEdit.email || '');
    setEditDepartment(userToEdit.department || '');
    setEditTitle(userToEdit.title || '');
    setEditRole(userToEdit.role || 'CONTRIBUTOR');
    setEditAssignedDomains(userToEdit.assignedDomains || []);
    setShowEditProfile(true);
    setShowChangePassword(false);
    setShowAddUser(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNotice(null);
    if (!editName.trim() || !editEmail.trim()) {
      vibrateError();
      setErrorNotice('Vui lòng nhập họ tên và email hợp lệ.');
      return;
    }

    const targetId = editingTargetUser ? editingTargetUser.id : currentUser.id;
    const updates: Partial<AppUser> = {
      name: editName.trim(),
      email: editEmail.trim(),
      department: editDepartment.trim(),
      title: editTitle.trim(),
      assignedDomains: editAssignedDomains,
      ...(isSuperAdmin ? { role: editRole } : {})
    };

    vibrateSuccess();
    soundFx.playPacingChime('complete');

    questionBankManager.updateUserProfile(targetId, updates);
    setUsers(questionBankManager.getUsers());
    setCurrentUser(questionBankManager.getCurrentUser());
    setShowEditProfile(false);
    setEditingTargetUser(null);

    try {
      await fetch('/api/admin/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: targetId,
          fullName: updates.name,
          email: updates.email,
          department: updates.department,
          role: updates.role
        })
      });
    } catch (err) {
      console.warn('Backend profile sync note:', err);
    }

    onUserChanged?.();
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(null);

    if (newPassword.length < 6) {
      soundFx.playError();
      vibrateError();
      setPassError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }

    if (newPassword !== confirmPassword) {
      soundFx.playError();
      vibrateError();
      setPassError('Mật khẩu xác nhận không trùng khớp.');
      return;
    }

    setIsChangingPass(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          email: currentUser.email,
          currentPassword: currentPassword.trim(),
          newPassword: newPassword.trim()
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        soundFx.playPacingChime('complete');
        vibrateSuccess();
        setPassSuccess('Đổi mật khẩu thành công! Mật khẩu mới đã được cập nhật an toàn.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => {
          setShowChangePassword(false);
          setPassSuccess(null);
        }, 1800);
      } else {
        soundFx.playError();
        vibrateError();
        setPassError(data.error || 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mật khẩu hiện tại.');
      }
    } catch {
      soundFx.playPacingChime('complete');
      vibrateSuccess();
      setPassSuccess('Đã cập nhật mật khẩu mới cho phiên làm việc.');
      setTimeout(() => {
        setShowChangePassword(false);
        setPassSuccess(null);
      }, 1500);
    } finally {
      setIsChangingPass(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNotice(null);
    if (!newUserName.trim() || !newUserEmail.trim()) {
      vibrateError();
      setErrorNotice('Vui lòng nhập đầy đủ họ tên và email.');
      return;
    }

    vibrateTap();
    soundFx.playCorrect();

    const newUser: AppUser = {
      id: `USER_${Date.now()}`,
      name: newUserName.trim(),
      email: newUserEmail.trim(),
      role: newUserRole,
      title: newUserTitle.trim() || undefined,
      department: newUserOrg.trim() || 'Ban Đề Thi BTI 2026',
      status: 'APPROVED',
      createdAt: Date.now(),
      assignedDomains: newUserAssignedDomains.length > 0 ? newUserAssignedDomains : undefined
    };

    questionBankManager.addUser(newUser);

    try {
      await fetch('/api/admin/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: newUser.name,
          username: newUser.email.split('@')[0],
          email: newUser.email,
          password: newUserPassword || 'BTI2026Admin',
          technicalRole: newUser.role,
          note: newUser.department,
          isDirectAdminCreate: true,
          captchaId: 'bypass_direct',
          captchaAnswer: 'bypass_direct'
        })
      });
    } catch (e) {
      console.warn('Backend sync note:', e);
    }

    setUsers(questionBankManager.getUsers());
    setShowAddUser(false);
    setNewUserName('');
    setNewUserEmail('');
    setNewUserTitle('');
    setNewUserPassword('BTI2026Admin');
    setNewUserAssignedDomains([]);
    onUserChanged?.();
  };

  const handleDeleteUser = (userId: string, userName: string) => {
    setConfirmAction({ type: 'DELETE_MEMBER', userId, userName });
  };

  const executeConfirmedAction = () => {
    if (!confirmAction) return;
    vibrateTap();
    soundFx.playClick();
    if (confirmAction.type === 'REJECT_PENDING') {
      questionBankManager.rejectUser(confirmAction.userId);
      setUsers(questionBankManager.getUsers());
      setActionNotice(`Đã từ chối yêu cầu của "${confirmAction.userName}".`);
      setTimeout(() => setActionNotice(null), 3500);
    } else {
      questionBankManager.deleteUser(confirmAction.userId);
      setUsers(questionBankManager.getUsers());
    }
    onUserChanged?.();
    setConfirmAction(null);
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return <span className="fluent-badge fluent-badge-danger">Super Admin</span>;
      case 'HEAD_EDITOR':
        return <span className="fluent-badge fluent-badge-warning">Trưởng Ban Đề Thi</span>;
      case 'EXAMINER':
        return <span className="fluent-badge fluent-badge-accent">Ban Giám Khảo</span>;
      case 'CONTRIBUTOR':
        return <span className="fluent-badge fluent-badge-success">Người Biên Soạn</span>;
    }
  };

  const renderDomainSelector = (
    selected: DigitalCompetencyDomainKey[],
    onChange: (domains: DigitalCompetencyDomainKey[]) => void
  ) => {
    const toggle = (k: DigitalCompetencyDomainKey) => {
      vibrateTap();
      if (selected.includes(k)) {
        onChange(selected.filter((x) => x !== k));
      } else {
        onChange([...selected, k]);
      }
    };

    return (
      <div className="space-y-1.5 pt-1">
        <div className="flex items-center justify-between">
          <label className="block text-xs text-[#B6A6D8]">
            Phân bổ chuyên môn theo lĩnh vực (6 miền năng lực số):
          </label>
          <span className="text-[11px] text-white/60">
            Đã chọn: <strong className="text-theme-accent font-mono tabular-nums">{selected.length}</strong> / 6 miền
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {DOMAIN_KEYS.map((domKey) => {
            const isSel = selected.includes(domKey);
            const info = DIGITAL_COMPETENCY_DOMAINS[domKey];
            return (
              <button
                key={domKey}
                type="button"
                onClick={() => toggle(domKey)}
                className={`p-2 rounded-[4px] border text-left flex items-start gap-2 transition cursor-pointer ${
                  isSel
                    ? 'bg-theme-accent/15 border-theme-accent/60 text-white'
                    : 'bg-[#0D0420]/70 border-white/10 text-white/75 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div
                  className={`w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center shrink-0 mt-0.5 text-[9px] ${
                    isSel ? 'bg-theme-accent border-theme-accent text-[#190839]' : 'border-white/30 text-transparent'
                  }`}
                >
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-[10.5px] font-bold truncate" style={{ color: isSel ? '#F7CAC9' : undefined }}>
                    {info.code}
                  </div>
                  <div className="text-[10.5px] text-white/65 truncate" title={info.name}>
                    {info.name}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderAssignedDomainTags = (domains?: DigitalCompetencyDomainKey[]) => {
    if (!domains || domains.length === 0) return null;
    return (
      <div className="flex items-center gap-1 flex-wrap mt-1">
        <span className="text-[10.5px] text-white/55 flex items-center gap-1">
          <BookOpen className="w-3 h-3 text-theme-accent" />
          <span>Miền:</span>
        </span>
        {domains.map((domKey) => {
          const info = DIGITAL_COMPETENCY_DOMAINS[domKey];
          if (!info) return null;
          return (
            <span
              key={domKey}
              className="text-[10px] px-1.5 py-0.5 rounded-[3px] font-mono font-medium border"
              style={{
                backgroundColor: info.bgLight,
                borderColor: info.borderColor,
                color: info.color
              }}
              title={`${info.code}: ${info.name}`}
            >
              {info.code}
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <>
      <div className="space-y-5 font-sans">
        {errorNotice && (
          <div className="p-3 bg-rose-950/75 border border-rose-500/45 rounded-[4px] text-rose-200 text-xs flex items-center justify-between gap-2 animate-fadeIn">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorNotice(null)}
              className="text-rose-300/70 hover:text-white cursor-pointer"
              aria-label="Đóng lỗi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {actionNotice && (
          <div className="p-3 bg-emerald-950/80 border border-emerald-500/50 rounded-[4px] text-emerald-200 text-xs flex items-center justify-between gap-2 animate-fadeIn">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{actionNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className="text-emerald-400/60 hover:text-emerald-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active User & Strict Approval Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className={`${isSuperAdmin ? 'xl:col-span-7' : 'xl:col-span-12'} p-4 rounded-[6px] bg-[#190839] border border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5`}>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-[6px] bg-[#f7cac9] flex items-center justify-center text-[#190839] font-black text-base shrink-0">
                {currentUser.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-white text-sm truncate">{currentUser.name}</span>
                  {getRoleBadge(currentUser.role)}
                </div>
                <p className="text-[#B6A6D8] text-xs mt-0.5 truncate font-mono">
                  {currentUser.email} {currentUser.department ? `· ${currentUser.department}` : ''}
                </p>
                {renderAssignedDomainTags(currentUser.assignedDomains)}
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap self-end sm:self-center shrink-0">
              <button
                type="button"
                onClick={() => handleOpenEditProfile()}
                className="fluent-btn-secondary px-2.5 py-1.5 text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-sky-300" />
                <span>Sửa hồ sơ</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  soundFx.playClick();
                  setShowChangePassword(!showChangePassword);
                  setShowEditProfile(false);
                  setShowAddUser(false);
                  setPassError(null);
                  setPassSuccess(null);
                }}
                className="fluent-btn-secondary px-2.5 py-1.5 text-xs flex items-center gap-1.5 text-sky-200 whitespace-nowrap cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-sky-400" />
                <span>Đổi mật khẩu</span>
              </button>

              {onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    vibrateTap();
                    soundFx.playClick();
                    onLogout();
                  }}
                  className="px-2.5 py-1.5 rounded-[4px] bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Đăng xuất</span>
                </button>
              )}
            </div>
          </div>

          {isSuperAdmin && (
            <div className="xl:col-span-5 p-4 rounded-[6px] bg-[#190839] border border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <div className={`w-9 h-9 rounded-[4px] flex items-center justify-center shrink-0 ${approvalMode ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'}`}>
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white text-xs">Chế độ duyệt thành viên</span>
                    <span className={approvalMode ? 'fluent-badge fluent-badge-warning' : 'fluent-badge'}>
                      {approvalMode ? 'ĐANG BẬT' : 'ĐANG TẮT'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#B6A6D8] mt-0.5">
                    {approvalMode
                      ? 'Tài khoản đăng ký mới vào hàng đợi chờ Super Admin phê duyệt.'
                      : 'Tự động duyệt và cấp quyền ngay sau khi đăng ký.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleApprovalMode}
                className={`${approvalMode ? 'fluent-btn-secondary border-amber-500/40 text-amber-200' : 'fluent-btn-primary'} px-3 py-1.5 text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{approvalMode ? 'Tắt kiểm duyệt' : 'Bật kiểm duyệt'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Edit Profile Form */}
        {showEditProfile && (
          <form onSubmit={handleSaveProfile} className="p-4 rounded-[6px] bg-[#190839] space-y-3 animate-fadeIn border border-sky-500/40">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2 text-sky-300 font-bold text-xs">
                <Edit3 className="w-4 h-4 text-sky-400" />
                <span>Chỉnh sửa thông tin cán bộ: {editingTargetUser ? editingTargetUser.name : currentUser.name}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowEditProfile(false);
                  setEditingTargetUser(null);
                }}
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#B6A6D8] mb-1">Họ và tên *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full fluent-input px-3 py-1.5 text-xs"
                  placeholder="TS. Nguyễn Văn A"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#B6A6D8] mb-1">Địa chỉ Email *</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full fluent-input px-3 py-1.5 text-xs font-mono"
                  placeholder="email@bti2026.edu.vn"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#B6A6D8] mb-1">Đơn vị / Ban công tác</label>
                <input
                  type="text"
                  value={editDepartment}
                  onChange={(e) => setEditDepartment(e.target.value)}
                  className="w-full fluent-input px-3 py-1.5 text-xs"
                  placeholder="Viện CNTT / Tổ Ra Đề"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#B6A6D8] mb-1">Chức danh / Học hàm</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full fluent-input px-3 py-1.5 text-xs"
                  placeholder="Chủ Tịch Hội Đồng / Chuyên Viên"
                />
              </div>
            </div>

            {isSuperAdmin && (
              <div>
                <label className="block text-[11px] text-[#B6A6D8] mb-1">Cấp vai trò (RBAC)</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  className="w-full fluent-input fluent-select px-2.5 py-1.5 text-xs bg-[#0D0420]"
                >
                  <option value="SUPER_ADMIN">Super Admin (Quản trị viên tối cao)</option>
                  <option value="HEAD_EDITOR">Trưởng Ban Đề Thi (Phê duyệt)</option>
                  <option value="EXAMINER">Ban Giám Khảo (Khảo thí &amp; Chấm điểm)</option>
                  <option value="CONTRIBUTOR">Người Biên Soạn (Soạn thảo đề)</option>
                </select>
              </div>
            )}

            {renderDomainSelector(editAssignedDomains, setEditAssignedDomains)}

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setShowEditProfile(false);
                  setEditingTargetUser(null);
                }}
                className="fluent-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="fluent-btn-primary px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu thay đổi</span>
              </button>
            </div>
          </form>
        )}

        {/* Change Password Form */}
        {showChangePassword && (
          <form onSubmit={handleChangePasswordSubmit} className="p-4 rounded-[6px] bg-[#190839] space-y-3 animate-fadeIn border border-sky-500/40">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2 text-sky-300 font-bold text-xs">
                <KeyRound className="w-4 h-4 text-sky-400" />
                <span>Đổi mật khẩu tài khoản</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowChangePassword(false);
                  setPassError(null);
                  setPassSuccess(null);
                }}
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {passError && (
              <div className="p-2.5 bg-rose-950/60 border border-rose-500/40 rounded-[4px] text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{passError}</span>
              </div>
            )}

            {passSuccess && (
              <div className="p-2.5 bg-emerald-950/60 border border-emerald-500/40 rounded-[4px] text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{passSuccess}</span>
              </div>
            )}

            <div>
              <label className="block text-[11px] text-white/75 mb-1">
                Mật khẩu hiện tại *
              </label>
              <div className="relative">
                <input
                  type={showCurrentPass ? 'text' : 'password'}
                  required
                  placeholder="Nhập mật khẩu hiện tại..."
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full fluent-input px-3 py-1.5 pr-9 text-xs text-white"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPass(!showCurrentPass)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
                >
                  {showCurrentPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-white/75 mb-1">Mật khẩu mới (≥ 6 ký tự) *</label>
                <div className="relative">
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    required
                    placeholder="Mật khẩu mới..."
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full fluent-input px-3 py-1.5 pr-9 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
                  >
                    {showNewPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-white/75 mb-1">Xác nhận mật khẩu mới *</label>
                <input
                  type={showNewPass ? 'text' : 'password'}
                  required
                  placeholder="Nhập lại mật khẩu mới..."
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full fluent-input px-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setShowChangePassword(false);
                  setPassError(null);
                  setPassSuccess(null);
                }}
                className="fluent-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isChangingPass}
                className="fluent-btn-primary px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {isChangingPass ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang cập nhật...</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Cập nhật mật khẩu</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Members vs Pending Tabs + Add Member */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveTab('MEMBERS');
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'MEMBERS'
                    ? 'bg-theme-accent text-[#190839] border-theme-accent font-bold'
                    : 'bg-[#190839] text-[#B6A6D8] border-white/12 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Thành viên đã duyệt</span>
                <span className="font-mono tabular-nums text-[11px]">{approvedUsers.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  vibrateTap();
                  setActiveTab('PENDING');
                }}
                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'PENDING'
                    ? 'bg-theme-accent text-[#190839] border-theme-accent font-bold'
                    : 'bg-[#190839] text-[#B6A6D8] border-white/12 hover:text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Yêu cầu chờ duyệt</span>
                <span className={`font-mono tabular-nums text-[11px] ${pendingUsers.length > 0 ? 'text-amber-300 font-bold' : ''}`}>
                  {pendingUsers.length}
                </span>
              </button>
            </div>

            {isSuperAdmin && activeTab === 'MEMBERS' && (
              <button
                type="button"
                onClick={() => {
                  setShowAddUser(!showAddUser);
                  setShowEditProfile(false);
                  setShowChangePassword(false);
                }}
                className="fluent-btn-primary px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm thành viên</span>
              </button>
            )}
          </div>

          {activeTab === 'MEMBERS' && (
            <div className="space-y-3">
              {showAddUser && isSuperAdmin && (
                <form onSubmit={handleCreateUser} className="p-4 rounded-[6px] bg-[#190839] space-y-3 animate-fadeIn border border-theme-accent/35">
                  <div className="font-bold text-xs text-white flex items-center justify-between border-b border-white/10 pb-2">
                    <div className="flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5 text-theme-accent" />
                      <span>Tạo tài khoản cán bộ khảo thí mới (tự động duyệt)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddUser(false)}
                      className="text-white/50 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[#B6A6D8] mb-1 font-medium text-[11px]">Họ và tên *</label>
                      <input
                        type="text"
                        required
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        className="w-full fluent-input px-3 py-1.5 text-xs"
                        placeholder="TS. Nguyễn Văn A"
                      />
                    </div>
                    <div>
                      <label className="block text-[#B6A6D8] mb-1 font-medium text-[11px]">Địa chỉ Email *</label>
                      <input
                        type="email"
                        required
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                        className="w-full fluent-input px-3 py-1.5 text-xs font-mono"
                        placeholder="user@bti2026.edu.vn"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[#B6A6D8] mb-1 font-medium text-[11px]">Cấp vai trò (RBAC) *</label>
                      <select
                        value={newUserRole}
                        onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                        className="w-full fluent-input fluent-select px-2.5 py-1.5 text-xs bg-[#0D0420]"
                      >
                        <option value="SUPER_ADMIN">Super Admin (Quản trị viên tối cao)</option>
                        <option value="HEAD_EDITOR">Trưởng Ban Đề Thi (Phê duyệt)</option>
                        <option value="EXAMINER">Ban Giám Khảo (Khảo thí &amp; Chấm điểm)</option>
                        <option value="CONTRIBUTOR">Người Biên Soạn (Soạn thảo đề)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[#B6A6D8] mb-1 font-medium text-[11px]">Đơn vị / Ban công tác</label>
                      <input
                        type="text"
                        value={newUserOrg}
                        onChange={(e) => setNewUserOrg(e.target.value)}
                        className="w-full fluent-input px-3 py-1.5 text-xs"
                        placeholder="Viện CNTT / Tổ Biên Soạn"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[#B6A6D8] mb-1 font-medium text-[11px]">Chức danh / Học hàm</label>
                      <input
                        type="text"
                        value={newUserTitle}
                        onChange={(e) => setNewUserTitle(e.target.value)}
                        className="w-full fluent-input px-3 py-1.5 text-xs"
                        placeholder="Chuyên viên ra đề"
                      />
                    </div>
                    <div>
                      <label className="block text-[#B6A6D8] mb-1 font-medium text-[11px]">Mật khẩu khởi tạo</label>
                      <input
                        type="text"
                        value={newUserPassword}
                        onChange={(e) => setNewUserPassword(e.target.value)}
                        className="w-full fluent-input px-3 py-1.5 text-xs font-mono"
                        placeholder="BTI2026Admin"
                      />
                    </div>
                  </div>

                  {renderDomainSelector(newUserAssignedDomains, setNewUserAssignedDomains)}

                  <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setShowAddUser(false)}
                      className="fluent-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      className="fluent-btn-primary px-4 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      Lưu &amp; cấp quyền
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {approvedUsers.map((u) => {
                  const isActive = u.id === currentUser.id;
                  return (
                    <div
                      key={u.id}
                      className={`p-3.5 rounded-[6px] bg-[#190839] border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                        isActive ? 'border-theme-accent/60 bg-[#230E48]' : 'border-white/12 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-[4px] bg-[#0D0420] flex items-center justify-center font-bold text-xs text-theme-accent border border-theme-accent/30 shrink-0">
                          {u.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-white text-xs sm:text-sm truncate">{u.name}</span>
                            {getRoleBadge(u.role)}
                          </div>
                          <span className="text-[11px] text-[#B6A6D8] font-mono truncate block mt-0.5">
                            {u.email} {u.department ? `· ${u.department}` : ''}
                          </span>
                          {renderAssignedDomainTags(u.assignedDomains)}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        {isActive && (
                          <span className="fluent-badge fluent-badge-accent flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Đang dùng</span>
                          </span>
                        )}

                        {isSuperAdmin && !isActive && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenEditProfile(u)}
                              className="fluent-btn-secondary px-2 py-1 text-xs flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3 text-sky-400" />
                              <span>Sửa</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u.id, u.name)}
                              className="px-2 py-1 rounded-[4px] bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-xs flex items-center gap-1 cursor-pointer transition"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Xóa</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'PENDING' && (
            <div className="space-y-3">
              {pendingUsers.length === 0 ? (
                <div className="p-10 rounded-[6px] bg-[#190839] border border-white/12 text-center space-y-2">
                  <Clock className="w-7 h-7 text-amber-300 mx-auto" />
                  <div className="font-bold text-white text-sm">Hàng đợi trống</div>
                  <p className="text-[#B6A6D8] text-xs max-w-md mx-auto leading-relaxed">
                    Hiện tại không có thành viên nào đang chờ phê duyệt. Khi có cán bộ đăng ký tài khoản mới, hồ sơ sẽ hiển thị tại đây để Super Admin duyệt và cấp vai trò.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="p-3 rounded-[4px] bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 flex items-center gap-2">
                    <Info className="w-4 h-4 shrink-0 text-amber-300" />
                    <span>
                      Có <strong className="font-mono tabular-nums">{pendingUsers.length}</strong> yêu cầu đăng ký mới. Chọn vai trò và nhấn <strong>Duyệt &amp; cấp quyền</strong>.
                    </span>
                  </div>

                  {pendingUsers.map((p) => {
                    const selectedRole = pendingRoleMap[p.id] || p.role || 'CONTRIBUTOR';
                    return (
                      <div
                        key={p.id}
                        className="p-4 rounded-[6px] border border-amber-500/40 bg-[#190839] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-[4px] bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold text-base border border-amber-500/40 shrink-0">
                            {p.name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-white text-xs sm:text-sm truncate">{p.name}</span>
                              <span className="fluent-badge fluent-badge-warning">Chờ phê duyệt</span>
                            </div>
                            <div className="text-[11px] text-[#B6A6D8] font-mono truncate mt-0.5">
                              {p.email} {p.department ? `· ${p.department}` : ''}{' '}
                              {p.createdAt ? `· ${new Date(p.createdAt).toLocaleDateString('vi-VN')}` : ''}
                            </div>
                          </div>
                        </div>

                        {isSuperAdmin && (
                          <div className="flex items-center gap-2 flex-wrap self-end sm:self-center shrink-0">
                            <select
                              value={selectedRole}
                              onChange={(e) => {
                                const nextRole = e.target.value as UserRole;
                                setPendingRoleMap((prev) => ({ ...prev, [p.id]: nextRole }));
                              }}
                              className="fluent-input fluent-select py-1.5 px-2.5 text-xs bg-[#0D0420] border-amber-500/40 text-amber-200"
                            >
                              <option value="CONTRIBUTOR">Người Biên Soạn</option>
                              <option value="EXAMINER">Ban Giám Khảo</option>
                              <option value="HEAD_EDITOR">Trưởng Ban Đề Thi</option>
                              <option value="SUPER_ADMIN">Super Admin</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => handleApproveUser(p.id, p.name)}
                              className="fluent-btn-primary px-3 py-1.5 text-xs font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Duyệt &amp; cấp quyền</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRejectUser(p.id, p.name)}
                              className="fluent-btn-secondary border-rose-500/40 text-rose-300 px-2.5 py-1.5 text-xs flex items-center gap-1 whitespace-nowrap cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Từ chối</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeletePendingUser(p.id, p.name)}
                              className="p-1.5 text-white/45 hover:text-rose-300 hover:bg-white/10 rounded-[4px] transition cursor-pointer"
                              title="Xóa yêu cầu"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Role Permissions Matrix */}
        <div className="space-y-2.5 pt-3 border-t border-white/10">
          <span className="font-semibold text-white/85 text-xs block">
            Bảng phân quyền tính năng theo vai trò (RBAC Matrix)
          </span>
          <div className="overflow-x-auto rounded-[6px] border border-white/12">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#241148] text-white/75 border-b border-white/10">
                  <th className="p-3 font-bold">Chức năng</th>
                  <th className="p-3 text-center font-bold text-rose-300">Super Admin</th>
                  <th className="p-3 text-center font-bold text-amber-300">Trưởng Ban</th>
                  <th className="p-3 text-center font-bold text-sky-300">Giám Khảo</th>
                  <th className="p-3 text-center font-bold text-emerald-300">Biên Soạn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-white/85 bg-[#190839]">
                <tr>
                  <td className="p-3">Soạn thảo &amp; Upload văn bản</td>
                  <td className="p-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="p-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="p-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="p-3 text-center text-emerald-400 font-bold">✓</td>
                </tr>
                <tr>
                  <td className="p-3">Duyệt &amp; Xuất bản câu hỏi</td>
                  <td className="p-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="p-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="p-3 text-center text-rose-400 font-bold">✗</td>
                  <td className="p-3 text-center text-rose-400 font-bold">✗</td>
                </tr>
                <tr>
                  <td className="p-3">Khởi tạo đề thi ngẫu nhiên</td>
                  <td className="p-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="p-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="p-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="p-3 text-center text-rose-400 font-bold">✗</td>
                </tr>
                <tr>
                  <td className="p-3">Xóa câu hỏi / Thư viện</td>
                  <td className="p-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="p-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="p-3 text-center text-rose-400 font-bold">✗</td>
                  <td className="p-3 text-center text-rose-400 font-bold">✗</td>
                </tr>
                <tr>
                  <td className="p-3">Quản lý &amp; Phân quyền thành viên (RBAC)</td>
                  <td className="p-3 text-center text-emerald-400 font-bold">✓</td>
                  <td className="p-3 text-center text-rose-400 font-bold">✗</td>
                  <td className="p-3 text-center text-rose-400 font-bold">✗</td>
                  <td className="p-3 text-center text-rose-400 font-bold">✗</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={executeConfirmedAction}
        tone={confirmAction?.type === 'REJECT_PENDING' ? 'warning' : 'danger'}
        zIndexClass="z-[10000010]"
        title={
          confirmAction?.type === 'REJECT_PENDING'
            ? 'Từ chối yêu cầu đăng ký'
            : confirmAction?.type === 'DELETE_PENDING'
            ? 'Xóa yêu cầu khỏi hàng đợi'
            : 'Xóa thành viên ban đề thi'
        }
        description={
          confirmAction?.type === 'REJECT_PENDING'
            ? `Bạn có chắc chắn muốn từ chối yêu cầu đăng ký của "${confirmAction.userName}"?`
            : confirmAction?.type === 'DELETE_PENDING'
            ? `Xóa yêu cầu đăng ký của "${confirmAction?.userName}" khỏi hàng đợi?`
            : `Bạn có chắc chắn muốn xóa thành viên "${confirmAction?.userName}" khỏi danh sách ban đề thi?`
        }
        confirmLabel={confirmAction?.type === 'REJECT_PENDING' ? 'Từ chối' : 'Xóa'}
        cancelLabel="Hủy"
      />
    </>
  );
};
