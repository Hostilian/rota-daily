import { useEffect, useState } from 'react';
import { RefreshCw, Satellite } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';
import { formatDay, isoToday } from '@/lib/dates';
import { addReading, GREEN_NDVI, lastClear, type Reading } from '@/lib/s2live';
import { useStore } from '@/storeContext';

// The newest free Sentinel-2 image over each block, checked by the phone itself once a day when this page is open.
// Each block keeps its last readings, so the change since the previous clear image shows. A block under cloud says so.
const KEY = 'rota-s2-live-v1';
const DAY_MS = 24 * 3600 * 1000;
type Saved = { checked: string; newest: string | null; history: Record<string, Reading[]> };

const load = (): Saved | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } };

export default function LiveSatellite() {
  const { t, locale } = useLang();
  const { state } = useStore();
  const [saved, setSaved] = useState<Saved | null>(load);
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle');

  const check = async () => {
    setStatus('loading');
    try {
      // The real day, not the demo's: images exist only up to today.
      const today = isoToday(new Date());
      const { readNewest } = await import('@/lib/s2fetch'); // the image reader loads only when needed
      const { scenes, readings } = await readNewest(state.blocks.map(b => ({ id: b.id, polygon: b.polygon })), today);
      setSaved(prev => {
        const history = { ...(prev?.history ?? {}) };
        for (const [id, rs] of Object.entries(readings)) for (const r of rs) history[id] = addReading(history[id] ?? [], r);
        const next: Saved = { checked: new Date().toISOString(), newest: scenes[0]?.date ?? prev?.newest ?? null, history };
        try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full: still show it */ }
        return next;
      });
      setStatus('idle');
    } catch {
      setStatus('failed');
    }
  };

  useEffect(() => {
    if (navigator.onLine && (!saved || Date.now() - new Date(saved.checked).getTime() > DAY_MS)) void check();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const when = (iso: string) => new Date(iso).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Satellite className="size-5" /> {t('Newest Sentinel-2 image, live')}</CardTitle>
        <CardDescription>
          {t('Free images from the European Sentinel-2 satellites, read over the block outlines on the map. Checked once a day when this page is open.')}
        </CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" onClick={() => void check()} disabled={status === 'loading'} aria-label={t('Check for a new image')}>
            <RefreshCw className={status === 'loading' ? 'animate-spin' : ''} /> {status === 'loading' ? t('Checking…') : t('Check now')}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {status === 'failed' && (
          <p className="text-sm text-amber-800">{saved ? t('The image archive could not be reached. Showing what was read on {time}.', { time: when(saved.checked) }) : t('The image archive could not be reached. Try again with signal.')}</p>
        )}
        {!saved && status === 'loading' && <p className="text-sm text-muted-foreground">{t('Reading the newest image over each block…')}</p>}
        {saved && (
          <>
            <p className="text-sm text-muted-foreground">
              {saved.newest ? t('Newest image {date}. Checked {time}.', { date: formatDay(saved.newest, locale), time: when(saved.checked) }) : t('No image with less than 60% cloud in the last 45 days. Checked {time}.', { time: when(saved.checked) })}
            </p>
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th className="px-2 py-1.5 font-medium">{t('Block')}</th>
                    <th className="px-2 py-1.5 font-medium">{t('Image')}</th>
                    <th className="px-2 py-1.5 font-medium">NDVI</th>
                    <th className="px-2 py-1.5 font-medium">{t('Green cover')}</th>
                    <th className="px-2 py-1.5 font-medium">{t('Since the image before')}</th>
                  </tr>
                </thead>
                <tbody>
                  {state.blocks.map(b => {
                    const history = saved.history[b.id] ?? [];
                    const [now, before] = lastClear(history);
                    const cloudy = history[0] && history[0].green === null && (!now || history[0].date > now.date);
                    const change = now && before && now.green !== null && before.green !== null ? now.green - before.green : null;
                    return (
                      <tr key={b.id} className="border-t">
                        <td className="px-2 py-1.5 whitespace-nowrap">{t(b.name)}</td>
                        <td className="px-2 py-1.5 whitespace-nowrap">{now ? formatDay(now.date, locale) : '–'}{cloudy && <span className="ml-1 text-xs text-muted-foreground">({t('cloud on {date}', { date: formatDay(history[0].date, locale) })})</span>}</td>
                        <td className="px-2 py-1.5">{now?.ndvi != null ? now.ndvi.toFixed(2) : '–'}</td>
                        <td className="px-2 py-1.5">{now?.green != null ? `${now.green}%` : <span className="text-muted-foreground">{t('No clear image yet')}</span>}</td>
                        <td className={`px-2 py-1.5 whitespace-nowrap ${change !== null && change <= -5 ? 'font-medium text-red-700' : ''}`}>
                          {change === null ? '–' : `${change > 0 ? '+' : ''}${change} ${t('points, from {date}', { date: formatDay(before!.date, locale) })}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground">
              {t('Green cover is the share of clear pixels with NDVI of {min} or more; cloud, shadow and haze pixels are left out, and a block less than 60% clear gets no number. Contains modified Copernicus Sentinel data, via Earth Search (Element 84) and the AWS open data registry.', { min: GREEN_NDVI })}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
