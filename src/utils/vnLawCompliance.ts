/**
 * VN LAW COMPLIANCE & CYBERSECURITY MODERATION UTILITIES
 * Based on Vietnamese Legal Framework standards:
 * - Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 & Nghị định 356/2025/NĐ-CP (hiệu lực 01/01/2026, thay thế NĐ 13/2023/NĐ-CP)
 * - Luật An ninh mạng số 116/2025/QH15 & Nghị định 333/2026/NĐ-CP (kế thừa, hợp nhất Luật ANM 2018 & Luật ATTTM 2015)
 * - Luật Trí tuệ nhân tạo số 134/2025/QH15 (Điều 11) & Nghị định 142/2026/NĐ-CP (Điều 18 - Minh bạch & gắn nhãn AI)
 * - Luật Trẻ em 2016 & Điều 24 Luật 91/2025/QH15 (Bảo vệ dữ liệu trẻ em trên môi trường mạng)
 */

export interface ComplianceCheckResult {
  isSafe: boolean;
  severity: 'SAFE' | 'WARNING' | 'BLOCKED';
  category?: 'PROFANITY' | 'HATE_SPEECH_CYBER_SECURITY' | 'CHEATING_CONTEST' | 'PERSONAL_DATA_LEAK';
  reasonVi?: string;
  sanitizedText: string;
  flaggedTerms: string[];
}

export function removeVietnameseAccents(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

export function normalizeAntiEvasionText(raw: string): string {
  if (!raw) return '';
  let text = raw.toLowerCase();
  text = text
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/8/g, 'b')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's');

  return removeVietnameseAccents(text);
}

const CYBER_SECURITY_HATE_KEYWORDS: string[] = [
  'chong pha nha nuoc',
  'lat do chinh quyen',
  'khung bo',
  'phan dong',
  'kich dong bao luc',
  'danh bom',
  'giet nguoi',
  'buon ban vu khi',
  'chat doc da cam',
  'ma tuy',
  'khieu dam'
];

const PROFANITY_KEYWORDS: string[] = [
  'dm', 'dcm', 'dmm', 'clm', 'clgt', 'cc', 'vcl', 'vl', 'vkl', 'vlon',
  'djt', 'dit', 'du me', 'dume', 'dit me', 'dit con me', 'djt me',
  'me kiep', 'oc cho', 'suc vat', 'cho de', 'mat day',
  'fuck', 'bitch', 'bastard', 'shit', 'asshole', 'cunt'
];

const CONTEST_CHEATING_KEYWORDS: string[] = [
  'dap an cau',
  'cho xin dap an',
  'dap an la gi',
  'leak de',
  'lo de thi',
  'hack diem',
  'gian lan diem'
];

// Detect Vietnamese phone numbers (10 digits starting with 03/05/07/08/09) or 12-digit CCCD
const VN_PHONE_REGEX = /(?:\+84|0)(?:3|5|7|8|9)\d{8}\b/g;
const VN_CCCD_REGEX = /\b0\d{11}\b/g;

export function checkContentCompliance(
  input: string,
  context: 'CHAT' | 'SHOUT' | 'QA' | 'NAME' | 'QUESTION_BANK' = 'QUESTION_BANK'
): ComplianceCheckResult {
  if (!input || input.trim().length === 0) {
    return {
      isSafe: true,
      severity: 'SAFE',
      sanitizedText: '',
      flaggedTerms: []
    };
  }

  const normalized = normalizeAntiEvasionText(input);
  const cleanTokens = normalized.split(/[^a-z0-9]/).filter(Boolean);
  const condensed = cleanTokens.join('');
  const flaggedTerms: string[] = [];

  // 1. Cyber security & hate speech (Luật ANM 116/2025/QH15)
  for (const kw of CYBER_SECURITY_HATE_KEYWORDS) {
    const kwNorm = normalizeAntiEvasionText(kw);
    const kwCondensed = kwNorm.replace(/[^a-z0-9]/g, '');
    if (normalized.includes(kwNorm) || (kwCondensed.length > 4 && condensed.includes(kwCondensed))) {
      flaggedTerms.push(kw);
      return {
        isSafe: false,
        severity: 'BLOCKED',
        category: 'HATE_SPEECH_CYBER_SECURITY',
        reasonVi: 'Nội dung chứa từ ngữ thuộc danh mục cấm theo Điều 7 Luật An ninh mạng số 116/2025/QH15.',
        sanitizedText: '[Nội dung bị chặn theo quy chuẩn an toàn không gian mạng]',
        flaggedTerms
      };
    }
  }

  // 2. Personal Data Leak check for Question Bank authoring (Luật BVDLCN 91/2025/QH15)
  if (context === 'QUESTION_BANK') {
    const phoneMatches = input.match(VN_PHONE_REGEX);
    const cccdMatches = input.match(VN_CCCD_REGEX);
    if (phoneMatches || cccdMatches) {
      const leaks = [...(phoneMatches || []), ...(cccdMatches || [])];
      return {
        isSafe: false,
        severity: 'WARNING',
        category: 'PERSONAL_DATA_LEAK',
        reasonVi: 'Phát hiện chuỗi giống Số điện thoại hoặc Số CCCD thực trong nội dung câu hỏi. Khuyến nghị ẩn danh theo Luật BVDLCN 91/2025/QH15.',
        sanitizedText: input.replace(VN_PHONE_REGEX, '[SĐT_ẨN_DANH]').replace(VN_CCCD_REGEX, '[CCCD_ẨN_DANH]'),
        flaggedTerms: leaks
      };
    }
  }

  // 3. Profanity check
  let sanitized = input;
  let hasProfanity = false;
  for (const kw of PROFANITY_KEYWORDS) {
    const regexPattern = `\\b${kw.split('').map(c => `[${c}]`).join('[\\s._-]*')}\\b`;
    const regex = new RegExp(regexPattern, 'gi');
    const isDirectMatch = cleanTokens.includes(kw) || (kw.length >= 3 && condensed.includes(kw));
    if (regex.test(input) || isDirectMatch) {
      hasProfanity = true;
      flaggedTerms.push(kw);
      sanitized = sanitized.replace(regex, '***');
    }
  }

  if (hasProfanity) {
    return {
      isSafe: false,
      severity: context === 'NAME' || context === 'SHOUT' ? 'BLOCKED' : 'WARNING',
      category: 'PROFANITY',
      reasonVi: 'Phát hiện ngôn từ chưa chuẩn mực học đường (NĐ 333/2026/NĐ-CP).',
      sanitizedText: sanitized,
      flaggedTerms
    };
  }

  // 4. Contest cheating keywords (for live chat/QA)
  if (context === 'CHAT') {
    for (const kw of CONTEST_CHEATING_KEYWORDS) {
      if (normalized.includes(kw)) {
        flaggedTerms.push(kw);
        return {
          isSafe: false,
          severity: 'BLOCKED',
          category: 'CHEATING_CONTEST',
          reasonVi: 'Nội dung vi phạm quy chế bảo mật đề thi BTI 2026.',
          sanitizedText: input,
          flaggedTerms
        };
      }
    }
  }

  return {
    isSafe: true,
    severity: 'SAFE',
    sanitizedText: input,
    flaggedTerms: []
  };
}

export const PDPD_CONSENT_VERSION = '2.0-pdpd-2026';
export const PDPD_LAW_REFERENCE = 'Luật BVDLCN 91/2025/QH15, NĐ 356/2025/NĐ-CP & Luật ANM 116/2025/QH15';
export const AI_LAW_REFERENCE = 'Luật Trí tuệ nhân tạo 134/2025/QH15 (Điều 11) & NĐ 142/2026/NĐ-CP';
