import { useEffect, useState } from 'react';
import { CloudSun, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';
import { formatDay, isRealClock } from '@/lib/dates';
import { frostNights, IPMA_PLACE, IPMA_URLS, parseForecast, parseTypes, parseWarnings, WARNING_NAMES, type IpmaWeather as Weather } from '@/lib/ipma';

// The real forecast and official warnings, fetched live from IPMA. The last good answer is kept on the phone, so with no
// signal the card says how old it is instead of going blank. It never fills a gap with a made-up value.
const KEY = 'rota-ipma-v1';
type Saved = { at: string; weather: Weather };

const load = (): Saved | null => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; }
};

async function fetchWeather(): Promise<Weather> {
  const get = (u: string) => fetch(u, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(`IPMA ${r.status}`); return r.json(); });
  const [forecast, warnings, types] = await Promise.all([get(IPMA_URLS.forecast), get(IPMA_URLS.warnings), get(IPMA_URLS.types).catch(() => null)]);
  return { ...parseForecast(forecast), warnings: parseWarnings(warnings), types: types ? parseTypes(types) : {} };
}

const LEVEL_NAME = { yellow: 'Yellow warning', orange: 'Orange warning', red: 'Red warning' };

const LEVEL = {
  yellow: 'border-amber-400 bg-amber-50 text-amber-900',
  orange: 'border-orange-400 bg-orange-50 text-orange-900',
  red: 'border-red-400 bg-red-50 text-red-900',
};

export default function IpmaWeather() {
  const { t, lang, locale } = useLang();
  const [saved, setSaved] = useState<Saved | null>(load);
  const [state, setState] = useState<'loading' | 'ok' | 'failed'>('loading');

  const refresh = () => {
    setState('loading');
    fetchWeather()
      .then(weather => {
        const next = { at: new Date().toISOString(), weather };
        try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full: still show it */ }
        setSaved(next);
        setState('ok');
      })
      .catch(() => setState('failed'));
  };
  useEffect(refresh, []);

  const w = saved?.weather;
  const time = (iso: string) => new Date(iso).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const deg = (n: number | null) => (n === null ? '–' : `${Math.round(n)}°`);
  const frost = w ? frostNights(w.days) : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><CloudSun className="size-5" /> {t('Weather from IPMA, live')}</CardTitle>
        <CardDescription>
          {isRealClock() ? t('{place} district forecast, today in real time.', { place: IPMA_PLACE.name }) : t('{place} district forecast, today in real time, not the example day.', { place: IPMA_PLACE.name })}{' '}
          {w?.issued && t('Issued {time}.', { time: time(w.issued) })}
        </CardDescription>
        <CardAction>
          <Button variant="ghost" size="icon" onClick={refresh} disabled={state === 'loading'} aria-label={t('Check again')}>
            <RefreshCw className={state === 'loading' ? 'animate-spin' : ''} />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {state === 'failed' && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            {saved ? t('IPMA could not be reached. Showing the forecast saved {time}.', { time: time(saved.at) }) : t('IPMA could not be reached, and no forecast is saved on this phone yet.')}
          </p>
        )}
        {!w && state === 'loading' && <p className="text-sm text-muted-foreground">{t('Asking IPMA…')}</p>}
        {w && (
          <>
            {w.warnings.length === 0
              ? <p className="text-sm">✓ {t('No IPMA warning for the {place} district.', { place: IPMA_PLACE.name })}</p>
              : (
                <div className="flex flex-col gap-2">
                  {w.warnings.map(a => (
                    <div key={a.type + a.start} className={`rounded-lg border p-3 text-sm ${LEVEL[a.level]}`}>
                      <p className="font-medium">{t(WARNING_NAMES[a.type] ?? a.type)} · {t(LEVEL_NAME[a.level])}</p>
                      <p>{t('From {start} to {end}', { start: time(a.start), end: time(a.end) })}</p>
                      {a.text && <p className="mt-1">{a.text}</p>}
                    </div>
                  ))}
                </div>
              )}
            {frost.length > 0 && (
              <p className="rounded-lg border border-sky-300 bg-sky-50 p-3 text-sm text-sky-900">
                {t('Cold nights ahead: {days}. The town minimum is at or below {c} °C, and low blocks can be colder.', { days: frost.map(d => `${formatDay(d.date, locale)} ${deg(d.min)}`).join(', '), c: 2 })}
              </p>
            )}
            <div className="grid grid-cols-5 gap-2 text-center text-sm">
              {w.days.slice(0, 5).map(d => (
                <div key={d.date} className="rounded-lg border p-2">
                  <p className="font-medium">{new Date(`${d.date}T00:00:00Z`).toLocaleDateString(locale, { weekday: 'short', timeZone: 'UTC' })}</p>
                  <p className="tabular-nums">{deg(d.max)} <span className="text-muted-foreground">{deg(d.min)}</span></p>
                  <p className="text-xs text-muted-foreground">{d.rainPct === null ? '–' : t('rain {pct}%', { pct: Math.round(d.rainPct) })}</p>
                  <p className="mt-1 line-clamp-2 text-xs">{w.types[d.typeId]?.[lang] ?? ''}</p>
                </div>
              ))}
            </div>
          </>
        )}
        <p className="text-xs text-muted-foreground">
          {t('Source: IPMA, Instituto Português do Mar e da Atmosfera.')}{' '}
          {state === 'ok' && <Badge variant="outline">{t('live')}</Badge>}
        </p>
      </CardContent>
    </Card>
  );
}
