import React, { useState, useCallback, useEffect } from 'react';
import { 
  Lock, 
  ArrowRight, 
  ArrowLeft, 
  ShieldAlert, 
  KeyRound, 
  Eye, 
  EyeOff, 
  UserPlus, 
  LogIn, 
  LogOut, 
  Search, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Shield, 
  Sparkles, 
  Copy, 
  Check, 
  ShieldCheck, 
  RefreshCw,
  Mail,
  Send,
  ExternalLink,
  Monitor,
  Cpu,
  Zap
} from 'lucide-react';
import { soundFx } from '../services/audioEffects';
import { vibrateTap, vibrateSuccess, vibrateError } from '../utils/hapticUtils';
import { AdminUser, TechnicalRole, TECHNICAL_ROLES } from '../types';
import { CaptchaChallenge } from './CaptchaChallenge';
import { auth } from '../firebase';
import { 
  signInWithPopup, 
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  sendPasswordResetEmail
} from 'firebase/auth';

interface PasswordGateProps {
  isAuthenticated: boolean;
  onAuthenticated: (user?: AdminUser) => void;
  viewName: string;
  isLookupLocked?: boolean;
  onExit?: () => void;
  children: React.ReactNode;
}

type GateTab = 'LOGIN' | 'REGISTER' | 'EMAIL_VERIFY' | 'FORGOT_PASSWORD' | 'CHECK_STATUS' | 'MASTER_KEY';

export const PasswordGate: React.FC<PasswordGateProps> = ({
  isAuthenticated,
  onAuthenticated,
  viewName,
  isLookupLocked = false,
  onExit,
  children
}) => {
  const [activeTab, setActiveTab] = useState<GateTab>('LOGIN');

  // Login Form State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginCaptchaId, setLoginCaptchaId] = useState('');
  const [loginCaptchaAnswer, setLoginCaptchaAnswer] = useState('');

  // Register Form State
  const [regFullName, setRegFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regTechnicalRole, setRegTechnicalRole] = useState<TechnicalRole>('CONTRIBUTOR');
  const [regNote, setRegNote] = useState('');
  const [regCaptchaId, setRegCaptchaId] = useState('');
  const [regCaptchaAnswer, setRegCaptchaAnswer] = useState('');

  // Firebase Email Verification State
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState('');
  const [pendingVerifyUsername, setPendingVerifyUsername] = useState('');
  const [cachedAuthPassword, setCachedAuthPassword] = useState('');
  const [isCheckingAdminVerification, setIsCheckingAdminVerification] = useState(false);
  const [isResendingAdminEmail, setIsResendingAdminEmail] = useState(false);
  const [adminResendCooldown, setAdminResendCooldown] = useState(0);

  // Forgot Password State
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCaptchaId, setForgotCaptchaId] = useState('');
  const [forgotCaptchaAnswer, setForgotCaptchaAnswer] = useState('');
  const [forgotCooldown, setForgotCooldown] = useState(0);
  const [isSendingResetEmail, setIsSendingResetEmail] = useState(false);
  const [resetEmailDispatched, setResetEmailDispatched] = useState(false);

  // Cooldown countdown for email resend and password reset
  useEffect(() => {
    if (adminResendCooldown <= 0 && forgotCooldown <= 0) return;
    const timer = setInterval(() => {
      setAdminResendCooldown(prev => Math.max(0, prev - 1));
      setForgotCooldown(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [adminResendCooldown, forgotCooldown]);

  // Stable CAPTCHA Callbacks
  const handleLoginCaptchaChange = useCallback((id: string, val: string) => {
    setLoginCaptchaId(id);
    setLoginCaptchaAnswer(val);
  }, []);

  const handleRegCaptchaChange = useCallback((id: string, val: string) => {
    setRegCaptchaId(id);
    setRegCaptchaAnswer(val);
  }, []);

  const handleForgotCaptchaChange = useCallback((id: string, val: string) => {
    setForgotCaptchaId(id);
    setForgotCaptchaAnswer(val);
  }, []);

  // Status Check State
  const [checkQuery, setCheckQuery] = useState('');
  const [checkResult, setCheckResult] = useState<any | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  // Master Key Emergency State
  const [masterPasscode, setMasterPasscode] = useState('');
  const [showMasterPasscode, setShowMasterPasscode] = useState(false);

  // Keep Me Logged In State
  const [keepLoggedIn, setKeepLoggedIn] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('BTI2026_KEEP_LOGGED_IN') !== 'false';
    }
    return true;
  });

  const saveAdminSession = (token?: string, user?: any) => {
    sessionStorage.setItem('BTI2026_ADMIN_AUTH', 'true');
    if (token) sessionStorage.setItem('BTI2026_ADMIN_TOKEN', token);
    if (user) sessionStorage.setItem('BTI2026_TECH_USER', JSON.stringify(user));

    if (keepLoggedIn) {
      localStorage.setItem('BTI2026_KEEP_LOGGED_IN', 'true');
      localStorage.setItem('BTI2026_ADMIN_AUTH', 'true');
      if (token) localStorage.setItem('BTI2026_ADMIN_TOKEN', token);
      if (user) localStorage.setItem('BTI2026_TECH_USER', JSON.stringify(user));
    } else {
      localStorage.removeItem('BTI2026_KEEP_LOGGED_IN');
      localStorage.removeItem('BTI2026_ADMIN_AUTH');
      localStorage.removeItem('BTI2026_ADMIN_TOKEN');
      localStorage.removeItem('BTI2026_TECH_USER');
    }
  };

  // General Status State
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  if (isAuthenticated) {
    return <>{children}</>;
  }

  // 1. Handle Standard Login (Username + Password + CAPTCHA)
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    if (!loginCaptchaAnswer.trim()) {
      setError('Vui lòng giải bài toán CAPTCHA để xác thực bảo mật.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
          captchaId: loginCaptchaId,
          captchaAnswer: loginCaptchaAnswer.trim()
        })
      });

      const data = await res.json();

      // Check if account is pending approval
      if (!res.ok && data.isPending) {
        soundFx.playError();
        vibrateError();
        setError(data.error || 'Tài khoản của bạn đã được tạo và đang ở trạng thái CHỜ PHÊ DUYỆT từ Super Admin. Bạn có thể theo dõi tiến độ ở mục "Tra cứu".');
        return;
      }

      // Check if technical admin requires email verification
      if (!res.ok && data.requiresEmailVerification) {
        soundFx.playError();
        vibrateError();
        setPendingVerifyEmail(data.email || '');
        setPendingVerifyUsername(data.username || username.trim());
        setCachedAuthPassword(password);
        setActiveTab('EMAIL_VERIFY');
        setError(data.error || 'Tài khoản kỹ thuật của bạn cần xác thực email do Firebase gửi.');
        return;
      }

      if (res.ok && data.success) {
        soundFx.playPacingChime('complete');
        vibrateSuccess();
        saveAdminSession(data.token, data.user);
        onAuthenticated(data.user);
      } else {
        // Auto-sync fallback: if user recently reset password via Firebase email
        let synced = false;
        if (auth && (data.error?.includes('mật khẩu') || res.status === 401)) {
          try {
            let targetEmail = username.includes('@') ? username.trim().toLowerCase() : '';
            if (!targetEmail) {
              const checkRes = await fetch(`/api/admin/check-status/${encodeURIComponent(username.trim())}`);
              const checkData = await checkRes.json();
              if (checkData.exists && checkData.email) {
                targetEmail = checkData.email;
              }
            }
            if (targetEmail) {
              const fbCred = await signInWithEmailAndPassword(auth, targetEmail, password);
              if (fbCred.user) {
                const syncRes = await fetch('/api/admin/sync-password', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    email: targetEmail,
                    username: username.trim(),
                    newPassword: password
                  })
                });
                if (syncRes.ok) {
                  const retryRes = await fetch('/api/admin/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      username: username.trim(),
                      password,
                      captchaId: 'bypass_direct',
                      captchaAnswer: 'bypass_direct'
                    })
                  });
                  const retryData = await retryRes.json();
                  if (retryRes.ok && retryData.success) {
                    synced = true;
                    soundFx.playPacingChime('complete');
                    vibrateSuccess();
                    saveAdminSession(retryData.token, retryData.user);
                    onAuthenticated(retryData.user);
                    return;
                  }
                }
              }
            }
          } catch {
            // Standard incorrect credentials
          }
        }

        if (!synced) {
          soundFx.playError();
          vibrateError();
          setError(data.error || 'Đăng nhập không thành công. Vui lòng thử lại.');
        }
      }
    } catch {
      // Offline / Static GitHub Pages fallback
      const u = username.trim().toLowerCase();
      if (
        (u === 'superadmin' || u === 'admin' || u === 'bti2026') &&
        (password === 'BTI2026Admin' || password === 'admin123' || password === 'admin' || password === 'bti2026')
      ) {
        soundFx.playPacingChime('complete');
        vibrateSuccess();
        const rootUser: AdminUser = {
          id: 'usr_admin',
          username: username.trim(),
          fullName: 'Trưởng Ban Kỹ Thuật (Super Admin)',
          email: 'admin@bti.edu.vn',
          role: 'SUPER_ADMIN',
          status: 'APPROVED',
          technicalRole: 'SUPER_ADMIN'
        };
        saveAdminSession(`token_${Date.now()}`, rootUser);
        onAuthenticated(rootUser);
        return;
      }
      soundFx.playError();
      vibrateError();
      setError('Lỗi kết nối máy chủ xác thực. Nếu đang chạy trên GitHub Pages, vui lòng đăng nhập bằng Master Key: BTI2026Admin hoặc tài khoản: admin / BTI2026Admin');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 2. Handle Google Sign-In for Technical Team
  const handleGoogleAuth = async (isRegisteringMode = false) => {
    soundFx.playClick();
    vibrateTap();
    setIsSubmitting(true);
    setError(null);
    setSuccessMsg(null);

    try {
      if (!auth) {
        throw new Error('Firebase Auth chưa được kích hoạt.');
      }
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const googleUser = result.user;

      let finalUser: AdminUser | null = null;
      try {
        const res = await fetch('/api/admin/google-auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: googleUser.uid,
            email: googleUser.email,
            displayName: googleUser.displayName,
            technicalRole: regTechnicalRole,
            note: regNote,
            isRegistering: isRegisteringMode
          })
        });

        const data = await res.json();
        if (res.ok && data.success) {
          finalUser = data.user;
        } else if (data.status === 'PENDING') {
          soundFx.playClick();
          vibrateSuccess();
          setSuccessMsg(data.message || 'Tài khoản Google đã gửi yêu cầu. Vui lòng đợi Trưởng Ban Kỹ Thuật phê duyệt.');
          return;
        }
      } catch {
        // Fallback for static GitHub Pages hosting
        finalUser = {
          id: googleUser.uid,
          username: googleUser.email ? googleUser.email.split('@')[0] : 'google_admin',
          fullName: googleUser.displayName || 'Quản Trị Viên Google',
          email: googleUser.email || undefined,
          role: 'SUPER_ADMIN',
          status: 'APPROVED',
          technicalRole: regTechnicalRole || 'SUPER_ADMIN'
        };
      }

      if (finalUser) {
        soundFx.playPacingChime('complete');
        vibrateSuccess();
        saveAdminSession(`token_${googleUser.uid}`, finalUser);
        onAuthenticated(finalUser);
        return;
      }
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user' || err?.message?.includes('popup-closed-by-user')) {
        console.info('[Auth Admin] Google sign-in popup was closed by user.');
        return;
      }
      if (err?.code === 'auth/cancelled-popup-request' || err?.message?.includes('cancelled-popup-request')) {
        console.info('[Auth Admin] Google sign-in popup request cancelled.');
        return;
      }
      if (err?.code === 'auth/popup-blocked') {
        soundFx.playError();
        vibrateError();
        setError('Trình duyệt đã chặn cửa sổ đăng nhập Google. Vui lòng cho phép popup và thử lại.');
        return;
      }
      if (err?.code === 'auth/unauthorized-domain') {
        soundFx.playError();
        vibrateError();
        setError(`Tên miền "${typeof window !== 'undefined' ? window.location.hostname : 'hiện tại'}" chưa được thêm vào Authorized Domains trong Firebase Console. Bạn có thể thêm tên miền này vào Firebase Console, hoặc đăng nhập tức thì bằng Master Key bên dưới.`);
        return;
      }
      console.error('Google Auth Error:', err);
      soundFx.playError();
      vibrateError();
      setError(err.message || 'Lỗi khi đăng nhập bằng Google.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3. Handle Registration with Firebase Email Verification
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regFullName.trim() || !regUsername.trim() || !regEmail.trim() || !regPassword) {
      setError('Vui lòng điền đầy đủ các thông tin bắt buộc.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setError('Địa chỉ email không hợp lệ.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Mật khẩu phải có độ dài từ 6 ký tự trở lên.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Mật khẩu xác nhận không trùng khớp.');
      return;
    }
    if (!regCaptchaAnswer.trim()) {
      setError('Vui lòng giải bài toán CAPTCHA để xác thực bảo mật.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccessMsg(null);

    const cleanEmail = regEmail.trim().toLowerCase();
    let fbUserVerified = false;

    try {
      // Create user in Firebase Auth and dispatch genuine verification email
      if (auth) {
        try {
          const cred = await createUserWithEmailAndPassword(auth, cleanEmail, regPassword);
          await sendEmailVerification(cred.user);
          fbUserVerified = cred.user.emailVerified;
        } catch (fbErr: any) {
          console.warn('[Admin Register] Firebase notice:', fbErr?.code || fbErr);
          if (fbErr.code === 'auth/email-already-in-use') {
            try {
              const cred = await signInWithEmailAndPassword(auth, cleanEmail, regPassword);
              await sendEmailVerification(cred.user);
              fbUserVerified = cred.user.emailVerified;
            } catch (signInErr) {
              console.warn('[Admin Register] Firebase sign-in check:', signInErr);
            }
          }
        }
      }

      const res = await fetch('/api/admin/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: regFullName.trim(),
          username: regUsername.trim(),
          email: cleanEmail,
          emailVerified: fbUserVerified,
          password: regPassword,
          technicalRole: regTechnicalRole,
          note: regNote.trim(),
          captchaId: regCaptchaId,
          captchaAnswer: regCaptchaAnswer.trim()
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        soundFx.playPacingChime('complete');
        vibrateSuccess();
        setPendingVerifyEmail(cleanEmail);
        setPendingVerifyUsername(regUsername.trim());
        setCachedAuthPassword(regPassword);
        setAdminResendCooldown(60);
        setUsername(regUsername.trim());
        setRegPassword('');
        setRegConfirmPassword('');
        setActiveTab('EMAIL_VERIFY');
        if (data.isPending) {
          setSuccessMsg('Đăng ký thành công! Hệ thống đang kích hoạt chế độ kiểm duyệt thành viên mới (Strict Approval): Yêu cầu của bạn đã được chuyển vào hàng đợi CHỜ PHÊ DUYỆT từ Super Admin. Vui lòng bấm liên kết kích hoạt email do Firebase gửi.');
        } else {
          setSuccessMsg('Đăng ký thành công! Firebase đã gửi email kích hoạt. Vui lòng bấm vào liên kết trong email (kiểm tra cả mục Thư rác/Spam) để hoàn tất.');
        }
      } else {
        soundFx.playError();
        vibrateError();
        setError(data.error || 'Đăng ký thất bại. Vui lòng kiểm tra lại thông tin.');
      }
    } catch {
      soundFx.playError();
      vibrateError();
      setError('Lỗi kết nối máy chủ đăng ký.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 4. Handle Check Admin Email Verification
  const handleCheckAdminEmailVerification = async () => {
    soundFx.playClick();
    vibrateTap();
    setIsCheckingAdminVerification(true);
    setError(null);
    setSuccessMsg(null);

    try {
      if (auth && auth.currentUser) {
        try {
          await auth.currentUser.reload();
        } catch (reloadErr) {
          console.warn('Firebase user reload note:', reloadErr);
        }
      }

      const isVerified = Boolean(auth && auth.currentUser?.emailVerified);

      if (isVerified) {
        soundFx.playPacingChime('complete');
        vibrateSuccess();

        try {
          await fetch('/api/admin/verify-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              uid: auth?.currentUser?.uid,
              email: pendingVerifyEmail,
              username: pendingVerifyUsername
            })
          });
        } catch (serverErr) {
          console.warn('Server verify-email call note:', serverErr);
        }

        setSuccessMsg('Xác thực email thành công! Hồ sơ kỹ thuật viên của bạn đang ở trạng thái CHỜ PHÊ DUYỆT từ Trưởng Ban Kỹ Thuật.');
        setTimeout(() => {
          setActiveTab('LOGIN');
        }, 1500);
      } else {
        soundFx.playError();
        vibrateError();
        setError('Firebase chưa ghi nhận bạn bấm link xác thực trong email. Vui lòng mở hòm thư (kiểm tra cả mục Thư rác / Spam) để bấm link xác thực!');
      }
    } catch (err: any) {
      console.error('[Admin Email Check] Error:', err);
      soundFx.playError();
      vibrateError();
      setError('Lỗi kiểm tra trạng thái xác thực từ Firebase.');
    } finally {
      setIsCheckingAdminVerification(false);
    }
  };

  // 5. Handle Resend Admin Email Verification
  const handleResendAdminEmailVerification = async () => {
    if (adminResendCooldown > 0) return;
    soundFx.playClick();
    vibrateTap();
    setIsResendingAdminEmail(true);
    setError(null);
    setSuccessMsg(null);

    const targetEmail = pendingVerifyEmail.trim().toLowerCase();

    try {
      let activeUser = auth?.currentUser || null;
      if (auth && (!activeUser || (activeUser.email && activeUser.email.toLowerCase() !== targetEmail))) {
        if (targetEmail && cachedAuthPassword) {
          try {
            const cred = await signInWithEmailAndPassword(auth, targetEmail, cachedAuthPassword);
            activeUser = cred.user;
          } catch (signInErr) {
            console.warn('[Admin Resend Email] Sign-in note:', signInErr);
          }
        }
      }

      if (activeUser) {
        await sendEmailVerification(activeUser);
        setAdminResendCooldown(60);
        soundFx.playPacingChime('complete');
        vibrateSuccess();
        setSuccessMsg(`Đã gửi lại email xác thực tới ${targetEmail}. Vui lòng kiểm tra Hộp thư đến và mục Thư rác (Spam)!`);
      } else {
        soundFx.playError();
        vibrateError();
        setError('Chưa thể gửi lại email xác thực. Vui lòng quay lại màn hình Đăng Nhập hoặc kiểm tra lại thông tin.');
      }
    } catch (err: any) {
      console.error('[Admin Resend Email] Error:', err);
      soundFx.playError();
      vibrateError();
      if (err?.code === 'auth/too-many-requests') {
        setError('Quá nhiều yêu cầu gửi email trong thời gian ngắn. Vui lòng đợi 1 phút trước khi thử lại.');
      } else {
        setError('Lỗi gửi lại email xác thực. Vui lòng thử lại sau ít phút.');
      }
    } finally {
      setIsResendingAdminEmail(false);
    }
  };

  // 6. Handle Send Password Reset Email
  const handleSendAdminPasswordResetEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = forgotEmail.trim().toLowerCase();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setError('Vui lòng nhập địa chỉ Email hợp lệ.');
      soundFx.playError();
      vibrateError();
      return;
    }
    if (!forgotCaptchaAnswer.trim()) {
      setError('Vui lòng giải bài toán CAPTCHA để xác thực bảo mật.');
      soundFx.playError();
      vibrateError();
      return;
    }

    setIsSendingResetEmail(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const serverRes = await fetch('/api/admin/forgot-password/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetEmail,
          captchaId: forgotCaptchaId,
          captchaAnswer: forgotCaptchaAnswer.trim()
        })
      });

      const serverData = await serverRes.json();
      if (!serverRes.ok) {
        soundFx.playError();
        vibrateError();
        setError(serverData.error || 'Không tìm thấy hồ sơ kỹ thuật viên với email này.');
        return;
      }

      if (!auth) {
        throw new Error('Firebase Auth chưa được khởi tạo.');
      }

      await sendPasswordResetEmail(auth, targetEmail);
      soundFx.playPacingChime('complete');
      vibrateSuccess();
      setResetEmailDispatched(true);
      setForgotCooldown(60);
      setSuccessMsg(`Đã gửi email đặt lại mật khẩu an toàn đến ${targetEmail}. Vui lòng kiểm tra Hộp thư đến và mục Thư rác (Spam)!`);
    } catch (err: any) {
      console.error('[Admin Forgot Password] Error:', err);
      soundFx.playError();
      vibrateError();
      setError(err?.message || 'Lỗi gửi email đặt lại mật khẩu từ Firebase.');
    } finally {
      setIsSendingResetEmail(false);
    }
  };

  // 7. Handle Master Key Emergency Login
  const handleMasterLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPasscode = masterPasscode.trim();
    if (!cleanPasscode) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: cleanPasscode })
      });
      const data = await res.json();

      if (res.ok && data.success) {
        soundFx.playPacingChime('complete');
        vibrateSuccess();
        saveAdminSession(data.token, data.user);
        onAuthenticated(data.user);
        return;
      }
    } catch {
      // Fallback for GitHub Pages static hosting
      if (cleanPasscode === 'BTI2026Admin' || cleanPasscode === 'admin123' || cleanPasscode === 'BTI2026@ROOT') {
        const rootUser: AdminUser = {
          id: 'usr_admin',
          username: 'superadmin',
          fullName: 'Trưởng Ban Kỹ Thuật (Root Admin)',
          email: 'admin@bti.edu.vn',
          role: 'SUPER_ADMIN',
          status: 'APPROVED',
          technicalRole: 'SUPER_ADMIN'
        };
        soundFx.playPacingChime('complete');
        vibrateSuccess();
        saveAdminSession(`token_${Date.now()}`, rootUser);
        onAuthenticated(rootUser);
        return;
      }
    }
    soundFx.playError();
    vibrateError();
    setError('Mật mã quản trị khẩn cấp không chính xác (Thử: BTI2026Admin).');
    setIsSubmitting(false);
    return;
  };

  // 8. Handle Status Lookup
  const handleCheckStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLookupLocked) {
      soundFx.playError();
      vibrateError();
      setError('Chức năng tra cứu thông tin hiện đang bị khóa bởi Ban Tổ Chức.');
      return;
    }
    const q = checkQuery.trim();
    if (!q) return;

    setIsChecking(true);
    setCheckResult(null);
    setError(null);

    try {
      const res = await fetch(`/api/admin/check-status/${encodeURIComponent(q)}`);
      const data = await res.json();
      setCheckResult(data);
      if (!data.exists) {
        setError('Không tìm thấy hồ sơ kỹ thuật viên với thông tin này.');
      }
    } catch {
      setError('Lỗi kết nối máy chủ tra cứu.');
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="flex-1 min-h-[calc(100dvh-4rem)] flex items-start sm:items-center justify-center p-3 sm:p-6 bg-transparent select-none overflow-y-auto">
      <div className="fluent-surface p-4 sm:p-6 md:p-8 max-w-md md:max-w-4xl lg:max-w-5xl w-full relative overflow-hidden rounded-[6px] border border-white/12 text-[#F5EFF9]">

        {/* Subtle Top Accent Rule */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#F7CAC9] via-[#E39A96] to-[#B6A6D8] opacity-80 pointer-events-none" />

        {/* Top Full-Width Header Bar */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 relative z-10 gap-3">
          {/* Left: Logo & Portal Title */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[6px] bg-[#F7CAC9]/12 border border-[#F7CAC9]/30 flex items-center justify-center text-[#F7CAC9] shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight leading-tight truncate">
                Cổng Quản Trị &amp; Khảo Thí <span className="text-[#F7CAC9]">BTI 2026</span>
              </h1>
              <p className="text-xs text-[#B6A6D8]/85 truncate mt-0.5">
                {viewName || 'Ngân Hàng Câu Hỏi'} · Ban Chỉ đạo, Ban Đề thi, Ban Giám khảo &amp; Ban Kỹ thuật
              </p>
            </div>
          </div>

          {/* Right: Actions (Home & Exit) */}
          <div className="flex items-center gap-2 shrink-0">
            {onExit && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    vibrateTap();
                    soundFx.playClick();
                    onExit();
                  }}
                  className="px-2.5 py-1.5 rounded-[4px] bg-white/5 hover:bg-white/10 text-white/80 hover:text-white transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold border border-white/10"
                  title="Về Trang Chủ"
                  aria-label="Về Trang Chủ"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Trang chủ</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    vibrateTap();
                    soundFx.playClick();
                    onExit();
                  }}
                  className="px-2.5 py-1.5 rounded-[4px] bg-rose-950/40 hover:bg-rose-900/55 text-rose-200 hover:text-white transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold border border-rose-500/30"
                  title="Thoát đăng nhập"
                  aria-label="Thoát đăng nhập"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Thoát</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Main Responsive Grid: 1 Col on mobile, 12 Cols on desktop */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-start relative z-10 pt-5">

          {/* Left Column: Scope Notice & Capability Overview */}
          <div className="md:col-span-5 flex flex-col justify-between space-y-5 md:border-r md:border-white/10 md:pr-7">
            <div className="space-y-4">
              {/* Scope Notice */}
              <div className="p-3 rounded-[6px] bg-[#0D0420]/50 border border-[#F7CAC9]/20 text-xs text-[#E2DBEC]/90 leading-relaxed flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#F7CAC9] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white font-semibold">Phạm vi xác thực:</strong> Cấp quyền quản trị ngân hàng câu hỏi, kiểm duyệt ma trận đề thi và điều hành hệ thống BTI 2026.
                </span>
              </div>

              {/* Desktop Capability Overview (Single-Elevation Editorial List) */}
              <div className="hidden md:flex flex-col gap-3 pt-1 text-left">
                <div className="text-[11px] uppercase tracking-wider text-[#F7CAC9]/85 font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Quyền hạn &amp; Vai trò Khảo thí</span>
                </div>

                <div className="p-3 rounded-[6px] bg-white/[0.03] border border-white/8 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-[4px] bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0 mt-0.5">
                    <Monitor className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">Quản Lý Ngân Hàng Câu Hỏi</div>
                    <div className="text-[11px] text-[#B6A6D8]/80 leading-relaxed mt-0.5">
                      Soạn thảo, phân loại ma trận 6 miền năng lực số (TT 02/2025/TT-BGDĐT) và lưu trữ kịch bản.
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-[6px] bg-white/[0.03] border border-white/8 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-[4px] bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">Phê Duyệt &amp; Thẩm Định Đề Thi</div>
                    <div className="text-[11px] text-[#B6A6D8]/80 leading-relaxed mt-0.5">
                      Quy trình kiểm duyệt đa cấp, phản biện sư phạm, căn cứ pháp lý và xuất bản bộ đề chuẩn hóa.
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-[6px] bg-white/[0.03] border border-white/8 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-[4px] bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">Bảo Mật Phân Quyền RBAC</div>
                    <div className="text-[11px] text-[#B6A6D8]/80 leading-relaxed mt-0.5">
                      Xác thực Firebase Auth đa tầng, kiểm soát vai trò và phê duyệt hồ sơ cán bộ trực quan.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quiet Desktop Version Footer (Zero pulsing status indicator) */}
            <div className="hidden md:flex items-center justify-between pt-3 border-t border-white/10 text-[11px] text-[#B6A6D8]/65">
              <span>Firebase Auth · RBAC Security</span>
              <span className="font-mono tabular-nums">BTI 2026 v2.0</span>
            </div>
          </div>

          {/* Right Column: Mode Tabs, Dynamic Alerts, Active Forms */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-4 min-h-0">
            <div>
              {/* Mode Navigation Tabs */}
              <div className="grid grid-cols-4 gap-1 p-1 bg-[#0D0420]/60 border border-white/10 rounded-[6px] text-xs font-semibold mb-4">
                <button
                  type="button"
                  onClick={() => {
                    vibrateTap();
                    setActiveTab('LOGIN');
                    setError(null);
                  }}
                  className={`py-2 px-1.5 rounded-[4px] transition flex items-center justify-center gap-1.5 cursor-pointer truncate ${
                    activeTab === 'LOGIN'
                      ? 'bg-[#F7CAC9] text-[#190839] font-bold shadow-sm'
                      : 'text-white/65 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Đăng Nhập</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    vibrateTap();
                    if (pendingVerifyEmail && activeTab !== 'EMAIL_VERIFY') {
                      setActiveTab('EMAIL_VERIFY');
                    } else {
                      setActiveTab('REGISTER');
                    }
                    setError(null);
                  }}
                  className={`py-2 px-1.5 rounded-[4px] transition flex items-center justify-center gap-1.5 cursor-pointer truncate ${
                    activeTab === 'REGISTER' || activeTab === 'EMAIL_VERIFY'
                      ? 'bg-[#F7CAC9] text-[#190839] font-bold shadow-sm'
                      : 'text-white/65 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {activeTab === 'EMAIL_VERIFY' ? (
                    <>
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Xác Thực</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Đăng Ký</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    vibrateTap();
                    setActiveTab('FORGOT_PASSWORD');
                    setError(null);
                    setSuccessMsg(null);
                  }}
                  className={`py-2 px-1.5 rounded-[4px] transition flex items-center justify-center gap-1.5 cursor-pointer truncate ${
                    activeTab === 'FORGOT_PASSWORD'
                      ? 'bg-[#F7CAC9] text-[#190839] font-bold shadow-sm'
                      : 'text-white/65 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Quên MK</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    vibrateTap();
                    setActiveTab('CHECK_STATUS');
                    setError(null);
                  }}
                  className={`py-2 px-1.5 rounded-[4px] transition flex items-center justify-center gap-1.5 cursor-pointer truncate ${
                    activeTab === 'CHECK_STATUS'
                      ? 'bg-[#F7CAC9] text-[#190839] font-bold shadow-sm'
                      : 'text-white/65 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Search className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Tra Cứu</span>
                </button>
              </div>

              {/* Alert Notifications */}
              {error && (
                <div className="flex items-start gap-2.5 text-rose-200 bg-rose-950/45 p-3 rounded-[4px] border border-rose-500/35 text-xs animate-fadeIn mb-4">
                  <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{error}</p>
                </div>
              )}

              {successMsg && (
                <div className="flex items-start gap-2.5 text-emerald-200 bg-emerald-950/45 p-3 rounded-[4px] border border-emerald-500/35 text-xs animate-fadeIn mb-4">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{successMsg}</p>
                </div>
              )}

              {/* Form Body Container */}
              <div className="overflow-y-auto custom-scrollbar pr-1 space-y-4 max-h-[58vh] md:max-h-[64vh]">

                {/* TAB 1: LOGIN */}
                {activeTab === 'LOGIN' && (
                  <form onSubmit={handleLogin} className="space-y-3.5 text-left">
                    <div>
                      <label className="block text-xs font-semibold text-[#E2DBEC] mb-1.5">
                        Tên đăng nhập hoặc Email
                      </label>
                      <input
                        type="text"
                        placeholder="VD: admin hoặc email@bti2026.edu.vn"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="fluent-input w-full text-sm px-3 py-2 rounded-[4px]"
                        required
                        autoFocus
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#E2DBEC] mb-1.5">
                        Mật khẩu
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Nhập mật khẩu..."
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="fluent-input w-full text-sm pl-3 pr-9 py-2 rounded-[4px]"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white transition cursor-pointer"
                          aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* CAPTCHA Challenge */}
                    <CaptchaChallenge
                      value={loginCaptchaAnswer}
                      captchaId={loginCaptchaId}
                      onChange={handleLoginCaptchaChange}
                      disabled={isSubmitting}
                    />

                    {/* Keep Me Logged In Toggle */}
                    <div className="flex items-center justify-between text-xs text-[#E2DBEC]/90 pt-0.5">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={keepLoggedIn}
                          onChange={(e) => setKeepLoggedIn(e.target.checked)}
                          className="w-4 h-4 rounded-[4px] bg-[#0D0420] border-white/30 text-[#F7CAC9] focus:ring-0 focus:ring-offset-0 cursor-pointer accent-[#F7CAC9]"
                        />
                        <span className="font-medium">Duy trì phiên đăng nhập</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="fluent-btn-primary w-full py-2.5 px-4 rounded-[4px] text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <span>{isSubmitting ? 'Đang Xác Thực...' : 'Đăng Nhập Khảo Thí'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {/* Alternative Auth divider */}
                    <div className="relative flex items-center justify-center my-2">
                      <div className="border-t border-white/10 w-full" />
                      <span className="bg-[#190839] px-2.5 text-[11px] text-white/45 uppercase tracking-wide">hoặc</span>
                    </div>

                    {/* Google Login Option */}
                    <button
                      type="button"
                      onClick={() => handleGoogleAuth(false)}
                      disabled={isSubmitting}
                      className="fluent-btn-secondary w-full py-2 px-3 rounded-[4px] text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                        <path fill="#EA4335" d="M12 5c1.54 0 2.9.56 3.96 1.48l2.96-2.96C17.06 1.83 14.7 1 12 1 7.42 1 3.55 3.58 1.63 7.34l3.52 2.73C6.07 7.02 8.79 5 12 5z"/>
                        <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.71 2.88c2.16-1.99 3.41-4.91 3.41-8.7z"/>
                        <path fill="#FBBC05" d="M5.15 14.93c-.24-.73-.38-1.5-.38-2.31s.14-1.58.38-2.31L1.63 7.55C.6 9.61 0 11.97 0 14.48s.6 4.87 1.63 6.93l3.52-2.73z"/>
                        <path fill="#34A853" d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.71-2.88c-1.07.72-2.45 1.16-4.22 1.16-3.21 0-5.93-2.02-6.85-5.07L1.63 16.03C3.55 19.79 7.42 22.37 12 22.37z"/>
                      </svg>
                      <span className="truncate">Đăng nhập bằng Google</span>
                    </button>

                    {/* Quick helper links */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 text-[#B6A6D8]/80">
                      <button
                        type="button"
                        onClick={() => {
                          vibrateTap();
                          setActiveTab('FORGOT_PASSWORD');
                          setError(null);
                          setSuccessMsg(null);
                        }}
                        className="hover:text-[#F7CAC9] transition cursor-pointer"
                      >
                        Quên mật khẩu?
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          vibrateTap();
                          setActiveTab('MASTER_KEY');
                          setError(null);
                        }}
                        className="text-[#F7CAC9]/85 hover:text-[#F7CAC9] transition inline-flex items-center gap-1 cursor-pointer font-medium"
                      >
                        <KeyRound className="w-3.5 h-3.5 shrink-0" />
                        <span>Master Key</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          vibrateTap();
                          setActiveTab('EMAIL_VERIFY');
                          setError(null);
                          setSuccessMsg(null);
                        }}
                        className="hover:text-emerald-300 transition cursor-pointer"
                      >
                        Xác thực email
                      </button>
                    </div>
                  </form>
                )}

                {/* TAB 2: REGISTER */}
                {activeTab === 'REGISTER' && (
                  <form onSubmit={handleRegister} className="space-y-3 text-left">
                    <div>
                      <label className="block text-xs font-semibold text-[#E2DBEC] mb-1">
                        Họ và tên cán bộ khảo thí *
                      </label>
                      <input
                        type="text"
                        placeholder="VD: TS. Nguyễn Văn An"
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        className="fluent-input w-full text-sm px-3 py-2 rounded-[4px]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#E2DBEC] mb-1">
                        Địa chỉ Email (Nhận link xác thực Firebase) *
                      </label>
                      <div className="relative">
                        <input
                          type="email"
                          placeholder="canbo@bti2026.edu.vn"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          className="fluent-input w-full text-sm pl-9 pr-3 py-2 rounded-[4px]"
                          required
                        />
                        <Mail className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#E2DBEC] mb-1">
                          Tên đăng nhập *
                        </label>
                        <input
                          type="text"
                          placeholder="canbo_bti"
                          value={regUsername}
                          onChange={(e) => setRegUsername(e.target.value)}
                          className="fluent-input w-full text-sm px-3 py-2 rounded-[4px]"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#E2DBEC] mb-1">
                          Vai trò chuyên trách *
                        </label>
                        <select
                          value={regTechnicalRole}
                          onChange={(e) => setRegTechnicalRole(e.target.value as TechnicalRole)}
                          className="fluent-select w-full text-sm px-2.5 py-2 rounded-[4px] cursor-pointer"
                        >
                          <option value="CONTRIBUTOR">Người Biên Soạn (Soạn thảo câu hỏi)</option>
                          <option value="EXAMINER">Ban Giám Khảo (Khảo thí &amp; chấm điểm)</option>
                          <option value="HEAD_EDITOR">Trưởng Ban Đề Thi (Thẩm định đề)</option>
                          <option value="SUPER_ADMIN">Super Admin (Quản trị hệ thống)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#E2DBEC] mb-1">
                          Mật khẩu (≥ 6 ký tự) *
                        </label>
                        <input
                          type="password"
                          placeholder="••••••••"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          className="fluent-input w-full text-sm px-3 py-2 rounded-[4px]"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#E2DBEC] mb-1">
                          Xác nhận mật khẩu *
                        </label>
                        <input
                          type="password"
                          placeholder="••••••••"
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          className="fluent-input w-full text-sm px-3 py-2 rounded-[4px]"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#E2DBEC] mb-1">
                        Đơn vị / Cơ quan công tác
                      </label>
                      <input
                        type="text"
                        placeholder="VD: Viện CNTT, Trường THPT Chuyên..."
                        value={regNote}
                        onChange={(e) => setRegNote(e.target.value)}
                        className="fluent-input w-full text-sm px-3 py-2 rounded-[4px]"
                      />
                    </div>

                    <CaptchaChallenge
                      value={regCaptchaAnswer}
                      captchaId={regCaptchaId}
                      onChange={handleRegCaptchaChange}
                      disabled={isSubmitting}
                    />

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-[4px] uppercase text-xs tracking-wider transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{isSubmitting ? 'Đang Gửi Hồ Sơ...' : 'Gửi Yêu Cầu Đăng Ký'}</span>
                      <UserPlus className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleGoogleAuth(true)}
                      disabled={isSubmitting}
                      className="fluent-btn-secondary w-full py-2 px-3 rounded-[4px] text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#F7CAC9] shrink-0" />
                      <span className="truncate">Đăng ký nhanh bằng Google Account</span>
                    </button>
                  </form>
                )}

                {/* TAB 3: CHECK STATUS */}
                {activeTab === 'CHECK_STATUS' && (
                  <div className="space-y-3.5 text-left">
                    <form onSubmit={handleCheckStatus} className="space-y-2">
                      <label className="block text-xs font-semibold text-[#E2DBEC]">
                        Nhập Tên đăng nhập hoặc Email cần tra cứu
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="VD: canbo_bti hoặc email..."
                          value={checkQuery}
                          onChange={(e) => setCheckQuery(e.target.value)}
                          className="fluent-input flex-1 min-w-0 text-sm px-3 py-2 rounded-[4px]"
                          required
                        />
                        <button
                          type="submit"
                          disabled={isChecking}
                          className="fluent-btn-primary px-4 py-2 text-xs rounded-[4px] flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Search className="w-3.5 h-3.5" />
                          <span>Tra cứu</span>
                        </button>
                      </div>
                    </form>

                    {checkResult && checkResult.exists && (
                      <div className="p-3.5 rounded-[6px] bg-white/[0.04] border border-white/12 space-y-2 animate-fadeIn text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white text-sm truncate">{checkResult.fullName}</span>
                          <span
                            className={`px-2 py-0.5 rounded-[4px] text-[11px] font-bold shrink-0 ${
                              checkResult.status === 'PENDING'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/35'
                                : checkResult.status === 'APPROVED'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                                : 'bg-rose-500/20 text-rose-300 border border-rose-500/35'
                            }`}
                          >
                            {checkResult.status === 'PENDING'
                              ? 'Chờ Duyệt'
                              : checkResult.status === 'APPROVED'
                              ? 'Đã Duyệt'
                              : 'Từ Chối'}
                          </span>
                        </div>

                        <div className="text-xs text-[#B6A6D8]/85 space-y-1 pt-2 border-t border-white/10">
                          <p>Vị trí: <strong className="text-white">{TECHNICAL_ROLES[checkResult.technicalRole as TechnicalRole]?.label || checkResult.technicalRole}</strong></p>
                          <p className="tabular-nums">Ngày gửi: {new Date(checkResult.createdAt).toLocaleDateString('vi-VN')}</p>
                          {checkResult.approvedAt && (
                            <p className="text-emerald-300 tabular-nums">Đã duyệt: {new Date(checkResult.approvedAt).toLocaleDateString('vi-VN')} ({checkResult.approvedBy})</p>
                          )}
                        </div>

                        {checkResult.status === 'APPROVED' && (
                          <button
                            type="button"
                            onClick={() => {
                              setUsername(checkResult.username);
                              setActiveTab('LOGIN');
                            }}
                            className="w-full mt-2 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-[4px] text-xs transition cursor-pointer"
                          >
                            Chuyển sang Đăng Nhập ngay
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB: EMAIL VERIFICATION */}
                {activeTab === 'EMAIL_VERIFY' && (
                  <div className="space-y-3.5 text-left">
                    <div className="p-3.5 rounded-[6px] bg-sky-950/35 border border-sky-500/30 text-xs text-sky-100 leading-relaxed space-y-2">
                      <div className="flex items-center gap-2 text-sky-300 font-bold">
                        <Mail className="w-4 h-4 shrink-0" />
                        <span>Xác Thực Email Cán Bộ Khảo Thí (Firebase)</span>
                      </div>
                      <p>
                        Hệ thống xác thực Firebase đã gửi đường link kích hoạt đến hòm thư điện tử của bạn:
                      </p>
                      {pendingVerifyEmail && (
                        <div className="flex items-center justify-between bg-[#0D0420]/70 px-3 py-2 rounded-[4px] border border-sky-500/25 font-mono text-xs text-sky-300 font-semibold">
                          <span className="truncate">{pendingVerifyEmail}</span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(pendingVerifyEmail);
                              setCopiedCode(true);
                              soundFx.playClick();
                              vibrateTap();
                              setTimeout(() => setCopiedCode(false), 2000);
                            }}
                            className="ml-2 px-2 py-1 bg-sky-600/25 hover:bg-sky-600/45 text-sky-200 rounded-[4px] text-[11px] flex items-center gap-1 cursor-pointer transition shrink-0 font-sans"
                          >
                            {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedCode ? 'Đã chép' : 'Sao chép'}</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="p-3 rounded-[6px] bg-amber-950/35 border border-amber-500/30 text-xs text-amber-100/90 leading-relaxed space-y-1">
                      <div className="font-bold text-amber-300 flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>Kiểm tra thư mục Thư rác / Spam</span>
                      </div>
                      <p>
                        Email được gửi từ <strong>noreply@gen-lang-client-0094857112.firebaseapp.com</strong>. Một số dịch vụ (Gmail, Outlook) có thể chuyển thư này vào mục Spam hoặc Quảng cáo.
                      </p>
                    </div>

                    <div className="space-y-2 pt-1">
                      <button
                        type="button"
                        onClick={handleCheckAdminEmailVerification}
                        disabled={isCheckingAdminVerification}
                        className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-[4px] uppercase text-xs tracking-wider transition flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {isCheckingAdminVerification ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Đang Kiểm Tra Firebase...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Tôi Đã Bấm Link Trong Email</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleResendAdminEmailVerification}
                        disabled={isResendingAdminEmail || adminResendCooldown > 0}
                        className="fluent-btn-secondary w-full text-xs py-2 px-3 rounded-[4px] flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span className="tabular-nums">
                          {adminResendCooldown > 0
                            ? `Gửi lại email sau (${adminResendCooldown}s)`
                            : isResendingAdminEmail
                            ? 'Đang gửi lại email...'
                            : 'Gửi lại email xác thực'}
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('REGISTER');
                          setError(null);
                          setSuccessMsg(null);
                        }}
                        className="text-white/65 hover:text-white transition cursor-pointer"
                      >
                        ← Đăng ký lại
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('LOGIN');
                          setError(null);
                          setSuccessMsg(null);
                        }}
                        className="text-[#F7CAC9] hover:underline cursor-pointer"
                      >
                        Về màn hình Đăng Nhập →
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB: FORGOT PASSWORD */}
                {activeTab === 'FORGOT_PASSWORD' && (
                  <div className="space-y-3.5 text-left">
                    <div className="p-3 rounded-[6px] bg-white/[0.04] border border-white/10 text-xs text-[#E2DBEC]/90 leading-relaxed">
                      <strong className="text-white">Khôi phục mật khẩu (Firebase):</strong> Nhập địa chỉ email cán bộ đã đăng ký để nhận liên kết đổi mật khẩu bảo mật.
                    </div>

                    {resetEmailDispatched ? (
                      <div className="space-y-3 animate-fadeIn">
                        <div className="p-3.5 rounded-[6px] bg-emerald-950/35 border border-emerald-500/35 text-xs text-emerald-100 space-y-2">
                          <div className="flex items-center gap-2 text-emerald-300 font-bold">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>Đã Gửi Email Khôi Phục Thành Công</span>
                          </div>
                          <p>
                            Vui lòng mở hòm thư <strong>{forgotEmail}</strong> và bấm vào liên kết để thiết lập mật khẩu mới (kiểm tra cả mục Spam).
                          </p>
                        </div>

                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={handleSendAdminPasswordResetEmail}
                            disabled={isSendingResetEmail || forgotCooldown > 0}
                            className="fluent-btn-secondary w-1/2 text-xs py-2 px-3 rounded-[4px] flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{forgotCooldown > 0 ? `Gửi lại (${forgotCooldown}s)` : 'Gửi lại email'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('LOGIN');
                              setError(null);
                              setSuccessMsg(null);
                            }}
                            className="fluent-btn-primary w-1/2 text-xs py-2 px-3 rounded-[4px] uppercase tracking-wider cursor-pointer"
                          >
                            Đăng Nhập Ngay
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleSendAdminPasswordResetEmail} className="space-y-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#E2DBEC] mb-1">
                            Địa chỉ Email cán bộ đã đăng ký *
                          </label>
                          <div className="relative">
                            <input
                              type="email"
                              placeholder="canbo@bti2026.edu.vn"
                              value={forgotEmail}
                              onChange={(e) => setForgotEmail(e.target.value)}
                              className="fluent-input w-full text-sm pl-9 pr-3 py-2 rounded-[4px]"
                              required
                              autoFocus
                            />
                            <Mail className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>

                        <CaptchaChallenge
                          value={forgotCaptchaAnswer}
                          captchaId={forgotCaptchaId}
                          onChange={handleForgotCaptchaChange}
                          disabled={isSendingResetEmail}
                        />

                        <button
                          type="submit"
                          disabled={isSendingResetEmail}
                          className="fluent-btn-primary w-full py-2.5 px-4 rounded-[4px] uppercase text-xs tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                        >
                          {isSendingResetEmail ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin" />
                              <span>Đang Gửi Email...</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-4 h-4" />
                              <span>Gửi Email Đặt Lại Mật Khẩu</span>
                            </>
                          )}
                        </button>
                      </form>
                    )}

                    <div className="text-center pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('LOGIN');
                          setError(null);
                          setSuccessMsg(null);
                        }}
                        className="text-xs text-[#F7CAC9] hover:underline cursor-pointer"
                      >
                        ← Quay lại Đăng Nhập
                      </button>
                    </div>
                  </div>
                )}

                {/* TAB 4: MASTER KEY EMERGENCY FALLBACK */}
                {activeTab === 'MASTER_KEY' && (
                  <form onSubmit={handleMasterLogin} className="space-y-3.5 text-left">
                    <div className="p-3 bg-rose-950/35 border border-rose-500/30 rounded-[6px] text-xs text-rose-100 leading-relaxed">
                      <strong>Cổng Khẩn Cấp Trưởng Ban Kỹ Thuật:</strong> Sử dụng mật mã Root để mở khóa tức thì quyền Super Admin.
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#E2DBEC] mb-1.5">
                        Mật mã khẩn cấp (Master Passcode)
                      </label>
                      <div className="relative">
                        <input
                          type={showMasterPasscode ? 'text' : 'password'}
                          placeholder="Nhập Master Passcode..."
                          value={masterPasscode}
                          onChange={(e) => setMasterPasscode(e.target.value)}
                          className="fluent-input w-full font-mono text-center tracking-widest text-sm pl-3 pr-9 py-2.5 rounded-[4px]"
                          autoFocus
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowMasterPasscode(!showMasterPasscode)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white transition cursor-pointer"
                        >
                          {showMasterPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-[4px] uppercase text-xs tracking-wider transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{isSubmitting ? 'Đang Mở Khóa...' : 'Mở Khóa Root Khẩn Cấp'}</span>
                      <KeyRound className="w-4 h-4" />
                    </button>

                    <div className="text-center pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveTab('LOGIN')}
                        className="text-xs text-white/60 hover:text-white transition cursor-pointer"
                      >
                        ← Quay lại màn hình đăng nhập thường
                      </button>
                    </div>
                  </form>
                )}

              </div>
            </div>

            {/* Mobile Footer Exit button */}
            {onExit && (
              <div className="md:hidden pt-3 border-t border-white/10 text-center">
                <button
                  type="button"
                  onClick={() => {
                    vibrateTap();
                    soundFx.playClick();
                    onExit();
                  }}
                  className="text-xs text-white/60 hover:text-white flex items-center justify-center gap-1.5 mx-auto transition cursor-pointer py-1.5 px-3 rounded-[4px] hover:bg-white/5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Thoát về Trang Chủ BTI 2026</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
