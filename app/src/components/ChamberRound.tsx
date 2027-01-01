import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useLang } from '@/i18n';
import { farmLevel, needsAllValves, PAST_MILD_BAR, ROUND_VALVES, toBar, VALVES } from '@/lib/chamber';
import { useStore } from '@/storeContext';

// Pressure chamber day: read 3 of the 7 valves for the farm's level. Past mild stress the card asks for all 7.
// Sending puts the readings in the coordinator's inbox; it raises no alert.
export default function ChamberRound() {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const [valves, setValves] = useState<string[]>(() => Array(VALVES).fill(''));
  const [sent, setSent] = useState(false);
  const bars = valves.map(toBar);
  const firstThree = bars.slice(0, ROUND_VALVES).filter((b): b is number => b !== null);
  const all = needsAllValves(firstThree);
  const shown = all ? VALVES : ROUND_VALVES;
  const read = bars.slice(0, shown).map((b, i) => ({ valve: i + 1, bar: b })).filter((r): r is { valve: number; bar: number } => r.bar !== null);
  const level = farmLevel(read.map(r => r.bar));
  const ready = read.length === shown;
  const send = () => {
    const at = new Date().toISOString();
    const list = read.map(r => `${r.valve}: ${r.bar}`).join(', ');
    dispatch({ type: 'inbox/add', message: { id: crypto.randomUUID(), authorId: state.me, createdAt: at, read: false, lines: [
      { id: crypto.randomUUID(), kind: 'note', blockId: null, personId: null, line: { key: 'Pressure chamber, {count} valves (bar): {list}. Farm level {level} bar.', vars: { count: read.length, list, level: level ?? '' } } },
    ] } });
    setSent(true);
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Pressure chamber day')}</CardTitle>
        <CardDescription>{t('Read valves 1, 2 and 3. Three valves give the farm’s level; if one is past mild stress, the card asks for all 7.')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
          {valves.slice(0, shown).map((v, i) => (
            <label key={i} className="flex flex-col gap-1 text-sm">
              {t('Valve {n}', { n: i + 1 })}
              <Input type="text" inputMode="decimal" className="h-11" value={v} placeholder="bar" onChange={e => { setSent(false); setValves(vs => vs.map((x, j) => (j === i ? e.target.value : x))); }} />
            </label>
          ))}
        </div>
        {all && <p className="rounded-lg border border-amber-400 bg-amber-50 p-3 font-medium text-amber-950">{t('Past mild stress ({bar} bar or lower). Read all 7 valves today: 3 were only tested on mild stress.', { bar: PAST_MILD_BAR })}</p>}
        {level !== null && <p className="text-2xl font-semibold tabular-nums">{t('Farm level {level} bar', { level })} <span className="text-base font-normal text-muted-foreground">{t('from {count} valves', { count: read.length })}</span></p>}
        <Button className="h-12 self-start" disabled={!ready || sent} onClick={send}>{sent ? t('Sent to the coordinator') : t('Send the readings')}</Button>
        <p className="text-sm text-muted-foreground">{t('Tested on the farm’s 2021 almond readings: any 3 of the 7 valves matched the other 4 within 0.78 bar (r 0.89, 19 days). 2022 was weaker (5 days, 1.18 bar). It gives the farm’s level, not which valve or pipe is blocked.')}</p>
      </CardContent>
    </Card>
  );
}
