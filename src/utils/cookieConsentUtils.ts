/**
 * European Union (GDPR & ePrivacy Directive) + VN Law 91/2025/QH15 Cookie & LocalStorage Consent Utility
 */

export type CookieCategory = 'necessary' | 'preferences' | 'analytics' | 'marketing';

export interface CookieConsentState {
  necessary: true;
  preferences: boolean;
  analytics: boolean;
  marketing: boolean;
  timestamp: string;
  version: string;
  source: 'accept_all' | 'reject_non_essential' | 'customized';
}

export interface CookieItemDetail {
  name: string;
  category: CookieCategory;
  type: 'LocalStorage' | 'SessionStorage' | 'IndexedDB' | 'Cookie';
  provider: string;
  purposeVi: string;
  purposeEn: string;
  durationVi: string;
  durationEn: string;
  descriptionVi: string;
  descriptionEn: string;
}

export const GDPR_COOKIE_CONSENT_KEY = 'bti_cookie_consent_gdpr_v1';
export const GDPR_COOKIE_VERSION = '1.0-gdpr-pdpd-2026';

export const COOKIE_INVENTORY: CookieItemDetail[] = [
  // 1. Strictly Necessary
  {
    name: 'BTI2026_ADMIN_AUTH / TOKEN',
    category: 'necessary',
    type: 'SessionStorage',
    provider: 'BTI 2026 Auth Gate',
    purposeVi: 'Duy trì phiên đăng nhập và phân quyền Biên soạn viên / Kiểm duyệt viên / Quản trị viên NHCH',
    purposeEn: 'Maintains authenticated Question Bank Editor, Reviewer, and Admin session',
    durationVi: 'Phiên làm việc (hoặc đến khi đăng xuất)',
    durationEn: 'Session (or until logout)',
    descriptionVi: 'Bắt buộc để bảo vệ kho đề thi và phân quyền phê duyệt đa cấp.',
    descriptionEn: 'Required to protect exam items and enforce multi-tier approval RBAC.'
  },
  {
    name: 'bti_qb_drafts',
    category: 'necessary',
    type: 'LocalStorage',
    provider: 'BTI Question Draft Engine',
    purposeVi: 'Lưu trữ tạm thời (mã hóa) bản nháp câu hỏi đang biên soạn để chống mất dữ liệu khi rớt mạng',
    purposeEn: 'Stores encrypted question authoring drafts to prevent data loss on network drop',
    durationVi: 'Đến khi câu hỏi được lưu chính thức hoặc xóa nháp',
    durationEn: 'Until question is published or draft is discarded',
    descriptionVi: 'Thiết yếu cho quy trình soạn thảo NHCH Offline-First.',
    descriptionEn: 'Essential for Offline-First Question Bank authoring.'
  },
  {
    name: 'bti_pdpd_first_visit_consent_v1',
    category: 'necessary',
    type: 'LocalStorage',
    provider: 'BTI 2026 Legal Engine',
    purposeVi: 'Lưu bằng chứng pháp lý về việc người dùng đã đồng ý Điều khoản & Chính sách dữ liệu',
    purposeEn: 'Stores timestamped legal audit record of user accepting Terms and Data Policy',
    durationVi: '12 tháng',
    durationEn: '12 months',
    descriptionVi: 'Bắt buộc theo Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 & Nghị định 356/2025/NĐ-CP.',
    descriptionEn: 'Mandatory under Personal Data Protection Law 91/2025/QH15 & EU GDPR proof of consent.'
  },
  {
    name: GDPR_COOKIE_CONSENT_KEY,
    category: 'necessary',
    type: 'LocalStorage',
    provider: 'BTI 2026 Privacy Engine',
    purposeVi: 'Lưu trữ tùy chọn đồng thuận cookie theo chuẩn Châu Âu (GDPR & ePrivacy)',
    purposeEn: 'Stores European GDPR & ePrivacy cookie preference selections',
    durationVi: '12 tháng',
    durationEn: '12 months',
    descriptionVi: 'Bắt buộc để hệ thống ghi nhớ và thực thi đúng lựa chọn cookie của bạn.',
    descriptionEn: 'Required to remember and enforce your cookie choices on subsequent visits.'
  },

  // 2. Preferences & Functionality
  {
    name: 'bti_qb_sidebar_collapsed / bti_qb_focus_mode',
    category: 'preferences',
    type: 'LocalStorage',
    provider: 'BTI Workspace Shell',
    purposeVi: 'Ghi nhớ trạng thái thu gọn thanh điều hướng bên trái và chế độ Tập trung (Focus Mode)',
    purposeEn: 'Remembers collapsible sidebar state and distraction-free Focus Mode preference',
    durationVi: 'Vĩnh viễn cho đến khi thay đổi',
    durationEn: 'Persistent until modified',
    descriptionVi: 'Cá nhân hóa không gian làm việc của người soạn câu hỏi.',
    descriptionEn: 'Personalizes Question Bank workspace layout.'
  },
  {
    name: 'bti_local_language / bti_app_font_family',
    category: 'preferences',
    type: 'LocalStorage',
    provider: 'BTI Localization & Typography',
    purposeVi: 'Lưu lựa chọn ngôn ngữ giao diện (VI/EN) và phông chữ hiển thị',
    purposeEn: 'Saves interface display language and custom typography selection',
    durationVi: 'Vĩnh viễn cho đến khi thay đổi',
    durationEn: 'Persistent until modified',
    descriptionVi: 'Tránh phải thiết lập lại giao diện mỗi lần truy cập.',
    descriptionEn: 'Preserves UI language and font settings across sessions.'
  },
  {
    name: 'bti_trans_*',
    category: 'preferences',
    type: 'LocalStorage',
    provider: 'BTI AI Translation Cache',
    purposeVi: 'Lưu bộ nhớ đệm các bản dịch câu hỏi đa ngôn ngữ (11 ngôn ngữ) để tra cứu 0ms',
    purposeEn: 'Caches AI-translated question variants (11 languages) for instant 0ms lookup',
    durationVi: 'Vĩnh viễn cho đến khi xóa cache',
    durationEn: 'Persistent until cache cleared',
    descriptionVi: 'Giảm tiêu thụ token AI khi biên soạn bộ đề song ngữ.',
    descriptionEn: 'Reduces redundant AI translation API calls during bilingual authoring.'
  },
  {
    name: 'bti_battery_saver_mode',
    category: 'preferences',
    type: 'LocalStorage',
    provider: 'BTI Energy Manager',
    purposeVi: 'Lưu cấu hình chế độ tiết kiệm pin, tắt hiệu ứng blur và hoạt ảnh nặng',
    purposeEn: 'Saves battery saver mode, disabling heavy backdrop blurs and animations',
    durationVi: 'Vĩnh viễn cho đến khi thay đổi',
    durationEn: 'Persistent until modified',
    descriptionVi: 'Tối ưu hiệu năng cho laptop và máy tính bảng khi soạn đề dài.',
    descriptionEn: 'Optimizes performance on battery-powered devices.'
  },

  // 3. Analytics & Performance
  {
    name: 'bti_network_latency_ms',
    category: 'analytics',
    type: 'SessionStorage',
    provider: 'BTI Cloud Sync Telemetry',
    purposeVi: 'Đo lường độ trễ đồng bộ giữa trình duyệt và cụm Cloud Firestore',
    purposeEn: 'Measures sync round-trip latency between client and Cloud Firestore',
    durationVi: 'Phiên duyệt web',
    durationEn: 'Session',
    descriptionVi: 'Hỗ trợ phát hiện sớm nghẽn mạng khi đồng bộ kho câu hỏi lớn.',
    descriptionEn: 'Detects sync bottlenecks when managing large question banks.'
  },

  // 4. Marketing & Public Media
  {
    name: 'bti_social_campaign_ref',
    category: 'marketing',
    type: 'SessionStorage',
    provider: 'BTI Community Media',
    purposeVi: 'Ghi nhận nguồn giới thiệu chiến dịch truyền thông giải đấu (nếu có)',
    purposeEn: 'Tracks tournament public media campaign referral sources (if any)',
    durationVi: 'Phiên duyệt web',
    durationEn: 'Session',
    descriptionVi: 'Đánh giá mức độ lan tỏa của sự kiện học thuật.',
    descriptionEn: 'Evaluates academic event reach.'
  }
];

export function getCookieConsent(): CookieConsentState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(GDPR_COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.necessary === true && typeof parsed.preferences === 'boolean') {
      return parsed as CookieConsentState;
    }
  } catch (err) {
    console.warn('Could not read GDPR cookie consent:', err);
  }
  return null;
}

export function setCookieConsent(consent: CookieConsentState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GDPR_COOKIE_CONSENT_KEY, JSON.stringify(consent));
    window.dispatchEvent(new CustomEvent('bti-cookie-consent-changed', { detail: consent }));
  } catch (err) {
    console.warn('Could not save GDPR cookie consent:', err);
  }
}

export function hasUserConfiguredCookieConsent(): boolean {
  return getCookieConsent() !== null;
}

export function isCategoryAllowed(category: CookieCategory): boolean {
  if (category === 'necessary') return true;
  const current = getCookieConsent();
  if (!current) return false;
  return Boolean(current[category]);
}

export function createAcceptAllConsent(): CookieConsentState {
  return {
    necessary: true,
    preferences: true,
    analytics: true,
    marketing: true,
    timestamp: new Date().toISOString(),
    version: GDPR_COOKIE_VERSION,
    source: 'accept_all'
  };
}

export function createRejectNonEssentialConsent(): CookieConsentState {
  return {
    necessary: true,
    preferences: false,
    analytics: false,
    marketing: false,
    timestamp: new Date().toISOString(),
    version: GDPR_COOKIE_VERSION,
    source: 'reject_non_essential'
  };
}

export function resetCookieConsent(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(GDPR_COOKIE_CONSENT_KEY);
    window.dispatchEvent(new CustomEvent('bti-cookie-consent-changed', { detail: null }));
  } catch (err) {
    console.warn('Could not reset cookie consent:', err);
  }
}

export interface StorageUsageReport {
  localStorageBytes: number;
  localStorageKeys: number;
  sessionStorageBytes: number;
  sessionStorageKeys: number;
  totalKB: string;
}

export function estimateStorageUsage(): StorageUsageReport {
  let localBytes = 0;
  let localKeys = 0;
  let sessionBytes = 0;
  let sessionKeys = 0;

  if (typeof window !== 'undefined') {
    try {
      localKeys = localStorage.length;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        const v = localStorage.getItem(k) || '';
        localBytes += (k.length + v.length) * 2;
      }
    } catch {}
    try {
      sessionKeys = sessionStorage.length;
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i) || '';
        const v = sessionStorage.getItem(k) || '';
        sessionBytes += (k.length + v.length) * 2;
      }
    } catch {}
  }

  const totalKB = ((localBytes + sessionBytes) / 1024).toFixed(2);
  return {
    localStorageBytes: localBytes,
    localStorageKeys: localKeys,
    sessionStorageBytes: sessionBytes,
    sessionStorageKeys: sessionKeys,
    totalKB
  };
}
