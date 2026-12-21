import { useSyncExternalStore } from 'react';

// Two languages only: English (default) and Portuguese (Portugal).
export type Lang = 'en' | 'pt';

const KEY = 'rota-daily-lang';

const dictionary = {
  en: {
    'nav.daily': 'Daily',
    'nav.farm': 'Farm',
    'nav.today': 'Today',
    'nav.checklist': 'Checklist',
    'nav.reports': 'Reports & goals',
    'nav.voice': 'Voice notes',
    'nav.map': 'Farm map',
    'nav.satellite': 'Satellite review',
    'nav.zones': 'Zone ranking (demo)',
    'title.zones': 'Weekly zone ranking',
    'nav.farms': 'Farm registry',
    'nav.uploads': 'Photos & uploads',
    'nav.language': 'Language',
    'nav.phenology': 'Phenology',
    'title.phenology': 'Phenology',
    'title.checklist': 'Daily checklist',
    'title.reports': 'Reports and goals',
    'title.map': 'Farm map',
    'title.satellite': 'Satellite review',
    'title.farms': 'Farm registry',
    'title.uploads': 'Photos and uploads',
    'title.voice': 'Voice notes',
    'today.title': 'Today',
    'demo.badge': 'DEMO · fake data',
  },
  pt: {
    'nav.daily': 'Diário',
    'nav.farm': 'Exploração',
    'nav.today': 'Hoje',
    'nav.checklist': 'Lista de tarefas',
    'nav.reports': 'Relatórios e metas',
    'nav.voice': 'Notas de voz',
    'nav.map': 'Mapa da exploração',
    'nav.satellite': 'Revisão por satélite',
    'nav.zones': 'Ranking de zonas (demo)',
    'title.zones': 'Ranking semanal de zonas',
    'nav.farms': 'Registo de parcelas',
    'nav.uploads': 'Fotos e envios',
    'nav.language': 'Idioma',
    'nav.phenology': 'Fenologia',
    'title.phenology': 'Fenologia',
    'title.checklist': 'Lista diária',
    'title.reports': 'Relatórios e metas',
    'title.map': 'Mapa da exploração',
    'title.satellite': 'Revisão por satélite',
    'title.farms': 'Registo de parcelas',
    'title.uploads': 'Fotos e envios',
    'title.voice': 'Notas de voz',
    'today.title': 'Hoje',
    'demo.badge': 'DEMO · dados fictícios',
  },
} as const;

export type Key = keyof typeof dictionary.en;

const listeners = new Set<() => void>();

function readLang(): Lang {
  const stored = localStorage.getItem(KEY);
  return stored === 'pt' ? 'pt' : 'en';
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
  return { lang, t: (key: Key): string => dictionary[lang][key] };
}
