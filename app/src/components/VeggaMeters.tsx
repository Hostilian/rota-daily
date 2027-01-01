import { useState, type ReactNode } from 'react';
import { Gauge, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';
import { formatDay } from '@/lib/dates';
import { FLOW_GAP_WARN, flowGap, lastDays, lastWatered, summarize, type Channel, type Summary } from '@/lib/vegga';

// Water meters and sectors from the farm's own VEGGA export. VEGGA offers no API to the farm today, so the live feed
// is the portal's Excel export, opened here. The file is read on this phone and only a summary of the last weeks is
// kept here; nothing is uploaded.
const KEY = 'rota-vegga-v1';
type Saved = { loaded: string; file: string; summary: Summary }[];

const load = (): Saved => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Saved; } catch { return []; } };

const LAYOUT_NAME: Record<Summary['layout'], string> = {
  bulk_es: 'Sector history, all controllers',
  sector_es: 'Sector history, one controller',
  sector_pt: 'Sector history, one controller',
  counter_es: 'Water meters',
  flow_es: 'Flow',
  general_es: 'General',
};

// A made-up export for the public demo, in the same layout as the portal's water meter sheet.
function exampleRows(to: string) {
  const rows: (string | number | Date | null)[][] = [['Contadores (exemplo)'], [], ['Desde', 'Hasta', 'Sensor', 'Nombre', 'Volumen', 'Fuga', 'Unidades', 'Media Caudal', 'Unidades Caudal']];
  for (let i = 13; i >= 0; i--) {
    const day = new Date(Date.parse(`${to}T00:00:00Z`) - i * 86400000);
    rows.push([day, day, 1, 'Contador Norte', 310 + ((i * 37) % 60), i < 2 ? 4.5 : 0, 'm3', 42, 'm3/h']);
    rows.push([day, day, 2, 'Contador Sul', i === 3 ? null : 220 + ((i * 23) % 40), 0, 'm3', 30, 'm3/h']);
  }
  return rows;
}

export default function VeggaMeters({ exampleDay }: { exampleDay: string }) {
  const { t } = useLang();
  const [saved, setSaved] = useState<Saved>(load);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const keep = (items: Saved) => {
    setSaved(items);
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { setProblem(t('The phone has no room to keep this file’s summary. It is shown until the page is closed.')); }
  };
  const add = (file: string, summaries: Summary[]) => {
    const now = new Date().toISOString();
    const rest = saved.filter(s => !summaries.some(n => n.layout === s.summary.layout && s.file === file));
    keep([...summaries.map(summary => ({ loaded: now, file, summary })), ...rest]);
  };

  const open = async (f: File) => {
    setBusy(true); setProblem(null);
    try {
      const { default: readExcelFile } = await import('read-excel-file/browser'); // the Excel reader loads only when needed
      const sheets = await readExcelFile(f);
      const name = f.name.replace(/\.xlsx$/i, '');
      const found = sheets.map(s => summarize(s.data as never, name)).filter((s): s is Summary => !!s && s.channels.length > 0);
      if (!found.length) setProblem(t('This file is not a VEGGA sector or water meter export the app knows.'));
      else add(f.name, found);
    } catch {
      setProblem(t('The file could not be read. Export it again from VEGGA as Excel (.xlsx).'));
    } finally { setBusy(false); }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Gauge className="size-5" /> {t('Water meters from VEGGA')}</CardTitle>
        <CardDescription>{t('VEGGA has no live link for the farm yet. Export the sector history or the water meters (“Contadores”) from the VEGGA portal as Excel and open the file here. It is read on this phone and not uploaded.')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" disabled={busy}>
            <label className="cursor-pointer">
              <Upload /> {busy ? t('Reading…') : t('Open a VEGGA export')}
              <input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" disabled={busy} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void open(f); }} />
            </label>
          </Button>
          {!saved.length && exampleDay && <Button variant="ghost" onClick={() => add('example', [summarize(exampleRows(exampleDay), 'Exemplo')!])}>{t('Try with a made-up export')}</Button>}
        </div>
        {problem && <p className="text-sm text-red-700">{problem}</p>}
        {saved.map(s => <FileSummary key={`${s.file}|${s.summary.layout}`} item={s} onForget={() => keep(saved.filter(x => x !== s))} />)}
        {saved.length > 0 && <p className="text-xs text-muted-foreground">{t('Times are as the controllers wrote them; the export does not say its time zone. A day without a value is left empty, not counted as zero.')}</p>}
      </CardContent>
    </Card>
  );
}

function FileSummary({ item, onForget }: { item: Saved[number]; onForget: () => void }) {
    const { t, locale } = useLang();
    const s = item.summary;
    const to = s.to!;
    const meters = s.channels.filter(c => c.kind === 'meter');
    const devices = [...new Set(s.channels.filter(c => c.kind === 'sector').map(c => c.device))];
    const vol = (n: number, unit: string) => `${n.toLocaleString(locale, { maximumFractionDigits: n < 10 ? 1 : 0 })} ${unit}`;
    return (
      <div className="flex flex-col gap-2 rounded-md border p-3">
        <div className="flex flex-wrap items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="font-medium">{item.file === 'example' ? t('Made-up export') : item.file} · {t(LAYOUT_NAME[s.layout])}</p>
            <p className="text-sm text-muted-foreground">
              {t('{from} to {to}, {rows} rows', { from: s.from ? formatDay(s.from, locale) : '–', to: formatDay(to, locale), rows: s.rows.toLocaleString(locale) })}
              {s.skipped > 0 && ` · ${t('Rows without a volume or date, left out: {count}', { count: s.skipped })}`}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onForget} aria-label={t('Forget this file')}><Trash2 /></Button>
        </div>
        {meters.length > 0 && (
          <Table head={[t('Water meter'), t('Last day, {date}', { date: formatDay(to, locale) }), t('Last 7 days'), t('Leak counted, 7 days')]}>
            {meters.map(m => {
              const leak = lastDays(m.leak, to, 7);
              const lastDay = m.volume[to];
              return (
                <tr key={m.key} className="border-t">
                  <td className="px-2 py-1.5">{m.name}</td>
                  <td className="px-2 py-1.5 whitespace-nowrap">{lastDay === undefined ? <span className="text-muted-foreground">{t('No value')}</span> : vol(lastDay, m.unit)}</td>
                  <td className="px-2 py-1.5 whitespace-nowrap">{vol(lastDays(m.volume, to, 7), m.unit)}</td>
                  <td className={`px-2 py-1.5 whitespace-nowrap ${leak > 0 ? 'font-medium text-red-700' : ''}`}>{vol(leak, m.unit)}</td>
                </tr>
              );
            })}
          </Table>
        )}
        {devices.map(dev => <Controller key={dev} name={dev} channels={s.channels.filter(c => c.kind === 'sector' && c.device === dev)} to={to} vol={vol} />)}
      </div>
    );
  }

function Controller({ name, channels, to, vol }: { name: string; channels: Channel[]; to: string; vol: (n: number, u: string) => string }) {
    const { t, locale } = useLang();
    const week = channels.reduce((a, c) => a + lastDays(c.volume, to, 7), 0);
    const off = channels.filter(c => { const g = flowGap(c); return g !== null && Math.abs(g) > FLOW_GAP_WARN; });
    const unit = channels[0]?.unit ?? 'm³';
    return (
      <details className="rounded-md bg-muted/30 px-2 py-1.5">
        <summary className="cursor-pointer text-sm">
          <span className="font-medium">{name}</span> · {t('{count} sectors', { count: channels.length })} · {t('{volume} in the last 7 days', { volume: vol(week, unit) })}
          {off.length > 0 && <span className="ml-1 text-amber-800">· {t('{count} with flow more than {pct}% off plan', { count: off.length, pct: FLOW_GAP_WARN })}</span>}
        </summary>
        <Table head={[t('Sector'), t('Last watered'), t('Last 7 days'), t('Flow against plan')]}>
          {channels.map(c => {
            const g = flowGap(c), last = lastWatered(c);
            return (
              <tr key={c.key} className="border-t">
                <td className="px-2 py-1.5">{c.name}</td>
                <td className="px-2 py-1.5 whitespace-nowrap">{last ? formatDay(last, locale) : '–'}</td>
                <td className="px-2 py-1.5 whitespace-nowrap">{vol(lastDays(c.volume, to, 7), c.unit)}</td>
                <td className={`px-2 py-1.5 whitespace-nowrap ${g !== null && Math.abs(g) > FLOW_GAP_WARN ? 'font-medium text-amber-800' : ''}`}>{g === null ? '–' : `${g > 0 ? '+' : ''}${g}%`}</td>
              </tr>
            );
          })}
        </Table>
      </details>
    );
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-muted-foreground"><tr>{head.map(h => <th key={h} className="px-2 py-1 font-medium">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
