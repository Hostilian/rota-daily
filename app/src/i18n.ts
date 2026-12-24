import i18next from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import { ptDictionary } from './i18nDict';

// Two languages only: English (default) and Portuguese (Portugal).
// The English text is the key. Text the user types is never translated: i18next returns a missing key unchanged.
export type Lang = 'en' | 'pt';
export type Vars = Record<string, string | number>;

const KEY = 'rota-daily-lang';

void i18next.use(initReactI18next).init({
  lng: localStorage.getItem(KEY) === 'pt' ? 'pt' : 'en',
  fallbackLng: 'en',
  resources: { en: { translation: {} }, pt: { translation: ptDictionary } },
  keySeparator: false,
  nsSeparator: false,
  interpolation: { prefix: '{', suffix: '}', escapeValue: false },
});

document.documentElement.lang = i18next.language;

export function translate(lang: Lang, english: string, vars: Vars = {}): string {
  return i18next.getFixedT(lang)(english, vars);
}

export function setLang(lang: Lang) {
  localStorage.setItem(KEY, lang);
  document.documentElement.lang = lang;
  void i18next.changeLanguage(lang);
}

// Components re-render on a language switch because react-i18next subscribes to it.
export function useLang() {
  const { t, i18n } = useTranslation();
  const lang: Lang = i18n.language === 'pt' ? 'pt' : 'en';
  return {
    lang,
    t: (english: string, vars: Vars = {}): string => t(english, vars),
    locale: lang === 'pt' ? 'pt-PT' : 'en-GB',
  };
}
