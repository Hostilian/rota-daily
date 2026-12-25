import { useState } from 'react';
import { FlaskConical } from 'lucide-react';
import Page from '@/components/Page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLang } from '@/i18n';
import { demoNow, formatDay, isoToday } from '@/lib/dates';
import { demoLabReports } from '@/lib/reportTemplates';
import { DEPTHS, isUnsent, level, RESULTS, SAMPLE_STAGES, total, truckloads, type Level, type Reading, type Sample, type Value } from '@/lib/samples';
import { daysBetween } from '@/lib/works';
import { useStore } from '@/storeContext';

// Soil and leaf samples from the walk to the decision. Results come first, because somebody has to act on them.
export default function Samples() {
  const { t } = useLang();
  const { state } = useStore();
  const byStage = [...state.samples].sort((a, b) => b.stage - a.stage);
  return (
    <Page title={t('Soil and leaf samples')}>
      <p className="text-sm text-muted-foreground">{t('The number on the bag stays with its field all the way to the result, so nobody has to match two lists.')}</p>
      <div className="gap-4 lg:columns-2">
        {byStage.map(s => <SampleCard key={s.id} sample={s} />)}
      </div>
    </Page>
  );
}

const NEXT_STEP = [{ label: 'The bags are filled' }, { label: 'Sent to the lab' }, { label: 'The lab has them' }, { label: 'The results arrived' }];

function SampleCard({ sample }: { sample: Sample }) {
  const { t, locale } = useLang();
  const { dispatch } = useStore();
  const today = isoToday();
  const waiting = isUnsent(sample, today);
  const days = daysBetween(sample.movedOn, today);
  const done = sample.stage === RESULTS;
  return (
    <Card className={`mb-4 break-inside-avoid ${waiting ? 'border-amber-300 bg-amber-50' : ''}`}>
      <CardHeader>
        <CardTitle>{t(sample.place)}: {t(sample.kind)}</CardTitle>
        <CardDescription>
          {sample.stage === 0
            ? t('Points to walk to: {points}. Bags to fill: {bags}', { points: sample.points, bags: sample.bags.length })
            : t('Bag {numbers} · since {date}', { numbers: sample.bags.join(', '), date: formatDay(sample.movedOn, locale) })}
        </CardDescription>
        {!done && sample.stage > 0 && <CardAction><Badge variant="outline" className={waiting ? 'border-amber-400 text-amber-900' : ''}>{t('{days} days', { days })}</Badge></CardAction>}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ol className="grid grid-cols-5 gap-1.5" aria-label={t('Steps of the sample')}>
          {SAMPLE_STAGES.map((s, i) => <li key={s} className={`h-2 rounded-full ${i <= sample.stage ? 'bg-emerald-700' : 'bg-neutral-200'}`}><span className="sr-only">{t(s)}</span></li>)}
        </ol>
        {sample.stage === 0 && <BagLabels sample={sample} />}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium">{t(SAMPLE_STAGES[sample.stage])}</span>
          {!done && <Button variant="outline" className="h-11 bg-white" onClick={() => dispatch({ type: 'sample/next', id: sample.id, date: today })}>{t(NEXT_STEP[sample.stage].label)}</Button>}
        </div>
        {done && <Results sample={sample} readings={demoLabReports[sample.id]} />}
        {done && (sample.decision === null ? <Decide sample={sample} /> : <p className="font-medium">✓ {t(sample.decision)}</p>)}
      </CardContent>
    </Card>
  );
}

function BagLabels({ sample }: { sample: Sample }) {
  const { t, locale } = useLang();
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">{t('Write this on the bag:')}</p>
      {sample.bags.map((n, i) => (
        <div key={n} className="flex items-center gap-4 rounded-lg border-2 border-dashed border-neutral-400 bg-white px-4 py-2">
          <span className="text-3xl font-semibold tabular-nums">{n}</span>
          <span className="text-sm">{t(sample.place)} · {t(DEPTHS[sample.kind][i] ?? sample.kind)}<br />{demoNow().toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        </div>
      ))}
    </div>
  );
}

const TONE: Record<Level, string> = { low: 'text-red-800', high: 'text-red-800', 'not clear': 'text-amber-900', normal: 'text-muted-foreground' };

function Results({ sample, readings }: { sample: Sample; readings: Reading[] }) {
  const { t, locale } = useLang();
  const show = (v: Value) => `${v.below ? '< ' : ''}${v.value.toLocaleString(locale)}`;
  return (
    <div className="flex flex-col gap-2">
      <table className="w-full text-sm tabular-nums">
        {sample.bags.length > 1 && (
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-2 font-medium">{t('Depth')}</th>
              {DEPTHS[sample.kind].map(d => <th key={d} className="py-2 pl-2 text-right font-medium">{t(d)}</th>)}
            </tr>
          </thead>
        )}
        <tbody>
          {readings.map(r => (
            <tr key={r.name} className="border-b align-top last:border-0">
              <td className="py-2">
                <span className="font-medium">{t(r.name)}</span> <span className="text-muted-foreground">{r.unit}</span>
                <br /><span className="text-xs text-muted-foreground">{t('normal {low} to {high}', { low: r.low.toLocaleString(locale), high: r.high.toLocaleString(locale) })}</span>
              </td>
              {r.values.map((v, i) => {
                const l = level(r, v);
                return <td key={sample.bags[i]} className="py-2 pl-2 text-right"><span className="font-semibold">{show(v)}</span><br /><span className={`text-xs ${TONE[l]} ${l === 'normal' ? '' : 'font-semibold'}`}>{t(l)}</span></td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-muted-foreground">{t('Low, normal and high follow the range on this lab report. Labs use different ranges.')}</p>
    </div>
  );
}

// The app never suggests a product or a dose. It only does the sum once the agronomist has decided.
function Decide({ sample }: { sample: Sample }) {
  const { t, locale } = useLang();
  const { state, dispatch } = useStore();
  const [product, setProduct] = useState('');
  const [perHa, setPerHa] = useState('');
  const { hectares } = state.blocks.find(b => b.name === sample.place)!;
  const unit = sample.kind === 'Soil' ? 't' : 'kg';
  const amount = total(Number(perHa), hectares);
  const sum = sample.kind === 'Soil'
    ? t('{total} t, {trucks} truckloads', { total: amount.toLocaleString(locale), trucks: truckloads(amount) })
    : `${amount.toLocaleString(locale)} kg`;
  const valid = product.trim() !== '' && Number(perHa) > 0;
  const makeJob = () => {
    const decision = `${product.trim()}, ${sample.place}: ${amount} ${unit}`; // the same in both languages
    dispatch({
      type: 'sample/decide', id: sample.id, decision,
      work: { id: crypto.randomUUID(), text: decision, term: 'Medium term', who: 'Team', pct: 0, movedOn: isoToday(), waitingFor: null, ownerDecides: false },
    });
  };
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-muted p-4">
      <p className="flex items-center gap-2 font-medium"><FlaskConical className="size-4" /> {t('What did the agronomist decide?')}</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5"><Label htmlFor={`p-${sample.id}`}>{t('Product')}</Label><Input id={`p-${sample.id}`} className="h-11 bg-white" value={product} onChange={e => setProduct(e.target.value)} /></div>
        <div className="flex flex-col gap-1.5"><Label htmlFor={`d-${sample.id}`}>{t('{unit} per hectare', { unit })}</Label><Input id={`d-${sample.id}`} type="number" inputMode="decimal" min={0} className="h-11 bg-white" value={perHa} onChange={e => setPerHa(e.target.value)} /></div>
      </div>
      {Number(perHa) > 0 && <p className="text-lg font-semibold">{hectares} ha: {sum}</p>}
      <div className="flex flex-wrap gap-2">
        <Button className="h-11" disabled={!valid} onClick={makeJob}>{t('Make it a job')}</Button>
        <Button variant="outline" className="h-11 bg-white" onClick={() => dispatch({ type: 'sample/decide', id: sample.id, decision: 'Nothing to do', work: null })}>{t('Nothing to do')}</Button>
      </div>
    </div>
  );
}
