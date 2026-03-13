import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from '../data/en/translation.json';
import ta from '../data/ta/translation.json';
import ko from '../data/ko/translation.json';
import ja from '../data/ja/translation.json';
import zh from '../data/zh/translation.json';
import hi from '../data/hi/translation.json';
import la from '../data/la/translation.json';
import de from '../data/de/translation.json';
import es from '../data/es/translation.json';
import it from '../data/it/translation.json';
import th from '../data/th/translation.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ta: { translation: ta },
      ko: { translation: ko },
      ja: { translation: ja },
      zh: { translation: zh },
      hi: { translation: hi },
      la: { translation: la },
      de: { translation: de },
      es: { translation: es },
      it: { translation: it },
      th: { translation: th }
    },
    supportedLngs: ['en', 'ta', 'ko', 'ja', 'zh', 'hi', 'la', 'de', 'es', 'it', 'th'],
    nonExplicitSupportedLngs: true,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    },
    detection: {
      order: ['localStorage', 'navigator', 'htmlTag'],
      caches: ['localStorage']
    }
  });

export default i18n;