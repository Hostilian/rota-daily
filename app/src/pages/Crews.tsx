import { useEffect, useMemo, useState, type ComponentProps } from 'react';
import { ChevronLeft, ChevronRight, Download, Printer, UserPlus } from 'lucide-react';
import Page from '@/components/Page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLang } from '@/i18n';
import { isoDayOffset, isoToday, formatDay } from '@/lib/dates';
import { useStore } from '@/storeContext';
import {
  demoCrews, GAP_NAMES, needsRegister, onlyDigits, peakOnSite, register, registerCsv, stillHere, THRESHOLD, togglePresence, weekOf,
  type Crews as CrewData, type Worker,
} from '@/lib/crews';

// Seasonal crews and the weekly register (Lei 13/2023, art. 26.º). Names, addresses and phones stay on this phone:
// they are not shared with the team or sent to the app's server. Tax and social security numbers are not taken at all.
const KEY = 'rota-crews-v1';

function load(): CrewData {
  try {
    const s = localStorage.getItem(KEY);
    // Any tax or social security number saved by an earlier version is dropped.
    if (s) { const c = JSON.parse(s) as CrewData; return { ...c, workers: c.workers.map(w => ({ ...w, nif: '', niss: '' })) }; }
  } catch { /* a broken copy starts again from the example */ }
  return demoCrews(isoToday());
}

export default function Crews() {
  const { t } = useLang();
  const { sharing } = useStore();
  const [data, setData] = useState<CrewData>(load);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(data)); }, [data]);
  const today = isoToday();

  if (sharing.role === 'worker') {
    return <Page title={t('Crews and weekly register')}><p className="text-sm">{t('The crews and their register are kept by the coordinator and the owner.')}</p></Page>;
  }
  return (
    <Page title={t('Crews and weekly register')}>
      <p className="print:hidden rounded-md border border-sky-200 bg-sky-50 p-3 text-sm text-sky-950">
        {t('Names, addresses and phones are kept on this phone only, not shared with the team or sent to the app’s server. The app does not take tax or social security numbers: fill those in from the payroll or the contractor’s list on the printed register.')}
      </p>
      <OnSite data={data} setData={setData} day={today} />
      <NewPerson data={data} setData={setData} />
      <Register data={data} setData={setData} today={today} />
    </Page>
  );
}

type Props = { data: CrewData; setData: (f: (c: CrewData) => CrewData) => void };

function OnSite({ data, setData, day }: Props & { day: string }) {
  const { t, locale } = useLang();
  const here = new Set(data.presence[day] ?? []);
  return (
    <section className="print:hidden flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold">{t('On site today, {date}', { date: formatDay(day, locale, true) })}</h2>
        <p className="text-sm text-muted-foreground">{t('Tick who came. The weekly register follows from these ticks.')}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {data.crews.map(crew => {
          const people = data.workers.filter(w => w.crewId === crew.id && stillHere(w, day));
          const count = people.filter(w => here.has(w.id)).length;
          return (
            <Card key={crew.id}>
              <CardHeader>
                <CardTitle>{crew.company}</CardTitle>
                <CardDescription>{t(crew.kind === 'agency' ? 'Temporary work agency' : 'Contracted service')} · {t(crew.work)} · {t('{here} of {all} here', { here: count, all: people.length })}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-1">
                {people.map(w => (
                  <div key={w.id} className="flex min-h-11 items-center gap-3">
                    <Checkbox id={`here-${w.id}`} checked={here.has(w.id)} onCheckedChange={v => setData(c => togglePresence(c, day, w.id, v === true))} />
                    <Label htmlFor={`here-${w.id}`} className="flex-1 font-normal">{w.name}</Label>
                    <Button variant="ghost" size="sm" className="text-xs font-normal text-muted-foreground" onClick={() => {
                      if (window.confirm(t('{name} has left the crew? They stay in the register for the days they were here.', { name: w.name }))) setData(c => ({ ...c, workers: c.workers.map(x => x.id === w.id ? { ...x, left: isoDayOffset(day, 1) } : x) }));
                    }}>{t('Mark as left')}</Button>
                  </div>
                ))}
                {!people.length && <p className="text-sm text-muted-foreground">{t('Nobody in this crew now.')}</p>}
                {people.length > 0 && (
                  <Button variant="outline" className="mt-2 self-start" onClick={() => setData(c => people.reduce((acc, w) => togglePresence(acc, day, w.id, true), c))}>
                    {t('The whole crew is here')}
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

const EMPTY = { name: '', address: '', phone: '', crewId: '', company: '' };

function NewPerson({ data, setData }: Props) {
  const { t } = useLang();
  const [f, setF] = useState({ ...EMPTY, crewId: data.crews[0]?.id ?? 'new' });
  const field = (k: keyof typeof EMPTY, label: string, extra: Partial<ComponentProps<typeof Input>> = {}) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`np-${k}`}>{t(label)}</Label>
      <Input id={`np-${k}`} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} {...extra} />
    </div>
  );
  const add = () => {
    setData(c => {
      let crews = c.crews;
      let crewId = f.crewId;
      if (crewId === 'new') {
        crewId = `c${Date.now()}`;
        crews = [...crews, { id: crewId, company: f.company.trim() || t('New crew'), kind: 'contractor', work: 'Pruning' }];
      }
      const w: Worker = { id: `w${Date.now()}`, crewId, name: f.name.trim(), address: f.address.trim(), nif: '', niss: '', phone: f.phone.trim() };
      return { ...c, crews, workers: [...c.workers, w] };
    });
    setF({ ...EMPTY, crewId: f.crewId });
  };
  return (
    <Card className="print:hidden">
      <CardHeader>
        <CardTitle>{t('Someone new in a crew')}</CardTitle>
        <CardDescription>{t('A field left empty is shown as missing in the register, so it can be asked for the next day.')}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="np-crew">{t('Crew')}</Label>
          <select id="np-crew" className="h-9 rounded-md border bg-background px-3 text-sm" value={f.crewId} onChange={e => setF({ ...f, crewId: e.target.value })}>
            {data.crews.map(c => <option key={c.id} value={c.id}>{c.company}</option>)}
            <option value="new">{t('A new company…')}</option>
          </select>
        </div>
        {f.crewId === 'new' ? field('company', 'Company name') : <div />}
        {field('name', 'Full name', { autoComplete: 'off' })}
        {field('address', 'Address', { autoComplete: 'off' })}
        {field('phone', 'Phone', { inputMode: 'tel', autoComplete: 'off' })}
        <div className="flex items-end"><Button onClick={add} disabled={!f.name.trim()}><UserPlus /> {t('Add to the crew')}</Button></div>
      </CardContent>
    </Card>
  );
}

function Register({ data, setData, today }: Props & { today: string }) {
  const { t, locale } = useLang();
  const [anchor, setAnchor] = useState(today);
  const week = weekOf(anchor);
  const rows = useMemo(() => register(data, week), [data, week.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const peak = peakOnSite(data, week);
  const required = needsRegister(data, week);
  const incomplete = rows.filter(r => r.gaps.length).length;
  const head = [t('Full name'), t('Address'), 'NIF', 'NISS', t('Phone'), t('Company'), ...week.map(d => formatDay(d, locale))];

  const download = () => {
    const blob = new Blob(['\uFEFF' + registerCsv(rows, week, head)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `registo-semanal-${week[0]}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">{t('Weekly register, {from} to {to}', { from: formatDay(week[0], locale), to: formatDay(week[6], locale) })}</h2>
        <div className="print:hidden ml-auto flex gap-1">
          <Button variant="outline" size="icon" aria-label={t('Week before')} onClick={() => setAnchor(isoDayOffset(week[0], -7))}><ChevronLeft /></Button>
          <Button variant="outline" size="icon" aria-label={t('Week after')} onClick={() => setAnchor(isoDayOffset(week[0], 7))} disabled={week[6] >= today}><ChevronRight /></Button>
        </div>
      </div>
      <p className="text-sm">
        {required
          ? t('Up to {count} people on site on one day this week, so the law asks for this register (10 or more workers, Lei 13/2023, art. 26.º). Show it to the ACT at once when asked.', { count: peak })
          : t('At most {count} people on site on one day this week. The register is required from {threshold}; keeping it anyway does no harm.', { count: peak, threshold: THRESHOLD })}
      </p>
      <div className="print:hidden flex flex-wrap items-center gap-2 text-sm">
        <Label htmlFor="own-staff">{t('The farm’s own workers on site')}</Label>
        <Input id="own-staff" className="w-20" inputMode="numeric" value={String(data.ownStaff)} onChange={e => setData(c => ({ ...c, ownStaff: Number(onlyDigits(e.target.value)) || 0 }))} />
      </div>
      {incomplete > 0 && <p className="text-sm text-amber-800">{t('{count} people have something missing or not checking out, marked below.', { count: incomplete })}</p>}
      <div className="max-w-full overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>{head.map(h => <th key={h} className="px-2 py-1.5 font-medium whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(r => {
              const bad = new Set(r.gaps);
              const cell = (gap: keyof typeof GAP_NAMES, v: string) => (
                <td className={`px-2 py-1.5 whitespace-nowrap ${bad.has(gap) ? 'bg-amber-50 text-amber-900' : ''}`}>{v || <Badge variant="outline" className="border-amber-500/60 text-amber-800">{t('Missing')}</Badge>}{v && bad.has(gap) && <span className="ml-1 text-xs">({t('check')})</span>}</td>
              );
              return (
                <tr key={r.worker.id} className="border-t">
                  {cell('name', r.worker.name)}
                  {cell('address', r.worker.address)}
                  <td className="px-2 py-1.5 text-xs whitespace-nowrap text-muted-foreground">{t('from payroll')}</td>
                  <td className="px-2 py-1.5 text-xs whitespace-nowrap text-muted-foreground">{t('from payroll')}</td>
                  {cell('phone', r.worker.phone)}
                  <td className="px-2 py-1.5 whitespace-nowrap">{r.crew?.company}</td>
                  {week.map(d => <td key={d} className="px-2 py-1.5 text-center">{r.days.includes(d) ? '✓' : ''}</td>)}
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={head.length} className="px-2 py-3 text-muted-foreground">{t('Nobody from a crew was ticked on site this week.')}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="print:hidden flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => window.print()}><Printer /> {t('Print')}</Button>
        <Button variant="outline" onClick={download} disabled={!rows.length}><Download /> {t('Download for the inspector (CSV)')}</Button>
      </div>
    </section>
  );
}
