import { QuestionItem, QuestionTranslation } from '../types';
import { geminiKeyService } from './geminiKeyService';

export interface SupportedLanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  flag: string;
}

export const SUPPORTED_TRANSLATION_LANGUAGES: SupportedLanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', flag: '🇬🇧' },
  { code: 'zh', label: 'Chinese', nativeLabel: '中文', flag: '🇨🇳' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語', flag: '🇯🇵' },
  { code: 'ko', label: 'Korean', nativeLabel: '한국어', flag: '🇰🇷' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', flag: '🇫🇷' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', flag: '🇪🇸' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch', flag: '🇩🇪' },
  { code: 'th', label: 'Thai', nativeLabel: 'ไทย', flag: '🇹🇭' },
  { code: 'lo', label: 'Lao', nativeLabel: 'ພາສາລາວ', flag: '🇱🇦' },
  { code: 'km', label: 'Khmer', nativeLabel: 'ភាសាខ្មែរ', flag: '🇰🇭' },
  { code: 'ru', label: 'Russian', nativeLabel: 'Русский', flag: '🇷🇺' }
];

const memoryCache = new Map<string, QuestionTranslation>();

function getAuthHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    ...geminiKeyService.getAuthHeaders()
  };
}

function getCacheKey(questionId: string, lang: string): string {
  return `bti_trans_${questionId}_${lang}`;
}

export const translationService = {
  getCachedTranslation(questionId: string, targetLang: string): QuestionTranslation | null {
    if (!questionId || !targetLang || targetLang === 'vi') return null;

    const key = getCacheKey(questionId, targetLang);
    if (memoryCache.has(key)) {
      return memoryCache.get(key)!;
    }

    try {
      const stored = localStorage.getItem(key);
      if (stored) {
        const parsed = JSON.parse(stored) as QuestionTranslation;
        memoryCache.set(key, parsed);
        return parsed;
      }
    } catch {}

    return null;
  },

  setCachedTranslation(questionId: string, targetLang: string, translation: QuestionTranslation): void {
    if (!questionId || !targetLang || targetLang === 'vi') return;

    const key = getCacheKey(questionId, targetLang);
    memoryCache.set(key, translation);
    try {
      localStorage.setItem(key, JSON.stringify(translation));
    } catch {}
  },

  async translateQuestion(
    question: Pick<QuestionItem, 'id' | 'question_text' | 'options' | 'explanation'>,
    targetLang: string
  ): Promise<QuestionTranslation> {
    if (!targetLang || targetLang === 'vi') {
      return {
        question_text: question.question_text,
        options: question.options,
        explanation: question.explanation
      };
    }

    const cached = this.getCachedTranslation(question.id, targetLang);
    if (cached) {
      return cached;
    }

    const resp = await fetch('/api/translate-question', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        question_text: question.question_text,
        options: question.options,
        explanation: question.explanation || '',
        target_lang: targetLang
      })
    });

    if (!resp.ok) {
      const errJson = await resp.json().catch(() => ({}));
      throw new Error(errJson.error || `HTTP ${resp.status}: Dịch thất bại.`);
    }

    const data = await resp.json();
    const translation: QuestionTranslation = data.translation || {
      question_text: question.question_text,
      options: question.options,
      explanation: question.explanation
    };

    this.setCachedTranslation(question.id, targetLang, translation);
    return translation;
  }
};
