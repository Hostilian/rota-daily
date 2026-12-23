import { useSyncExternalStore } from 'react';
import { ptDictionary } from './i18nDict';

// Two languages only: English (default) and Portuguese (Portugal).
// The English text is the key. Text the user types is never translated.
export type Lang = 'en' | 'pt';
export type Vars = Record<string, string | number>;

const KEY = 'rota-daily-lang';

export function translate(lang: Lang, english: string, vars: Vars = {}): string {
  const base = lang === 'pt' ? ptDictionary[english] ?? english : english;
  return base.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name]));
}

const listeners = new Set<() => void>();

function readLang(): Lang {
  return localStorage.getItem(KEY) === 'pt' ? 'pt' : 'en';
}

export function setLang(lang: Lang) {
  localStorage.setItem(KEY, lang);
  listeners.forEach(l => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Each page subscribes, so a language switch re-renders every screen.
export function useLang() {
  const lang = useSyncExternalStore(subscribe, readLang, () => 'en' as Lang);
  return {
    lang,
    t: (english: string, vars?: Vars): string => translate(lang, english, vars),
    locale: lang === 'pt' ? 'pt-PT' : 'en-GB',
  };
}
