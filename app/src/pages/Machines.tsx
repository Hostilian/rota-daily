import { useState } from 'react';
import { Fuel, Wrench } from 'lucide-react';
import Page from '@/components/Page';
import FarmMachines from '@/components/FarmMachines';
import { farm } from '@/farm';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLang } from '@/i18n';
import { formatDay, isoToday } from '@/lib/dates';
import { fillUp, hoursLeft, isMeterPossible, isRepairOpen, isServiceLate, isServiceSoon, isUnbooked, REPAIR_STAGES, type Machine, type Repair } from '@/lib/machines';
import { useStore } from '@/storeContext';

// Two lists the team keeps on paper and in several sheets: when each machine needs its service, and which repairs are still open.
export default function Machines() {
  const { t } = useLang();
  const { state } = useStore();
  const open = state.repairs.filter(isRepairOpen);
  const closed = state.repairs.filter(r => !isRepairOpen(r));
  return (
    <Page farmData={Boolean(farm?.machines?.machines.length)} title={t('Machines and repairs')}>
      {farm && <FarmMachines farm={farm} />}
      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t('Open repairs: {count}', { count: open.length })}</h2>
          <p className="text-sm text-muted-foreground">{t('A repair closes only when the invoice is in, so a missing invoice is not forgotten.')}</p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">{open.map(r => <RepairCard key={r.id} repair={r} />)}</div>
        {closed.map(r => <p key={r.id} className="text-sm text-muted-foreground">✓ {t(r.place)}: {t(r.text)}</p>)}
        <NewRepair />
      </section>
      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">{t('Next service')}</h2>
          <p className="text-sm text-muted-foreground">{t('Write the hour meter once, when you fill up. The next service and the fuel use follow from it.')}</p>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">{state.machines.map(m => <MachineCard key={m.id} machine={m} />)}</div>
      </section>
    </Page>
  );
}

const NEXT_STEP = [{ label: 'A company is booked' }, { label: 'It is fixed' }, { label: 'The invoice is in' }];

function RepairCard({ repair }: { repair: Repair }) {
  const { t, locale } = useLang();
  const { dispatch } = useStore();
  const late = isUnbooked(repair, isoToday());
  return (
    <Card className={late ? 'border-amber-300 bg-amber-50' : ''}>
      <CardHeader>
        <CardTitle>{t(repair.place)}: {t(repair.text)}</CardTitle>
        <CardDescription>{t('Reported on {date}', { date: formatDay(repair.reportedOn, locale) })}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ol className="grid grid-cols-4 gap-1.5" aria-label={t('Steps of the repair')}>
          {REPAIR_STAGES.map((s, i) => <li key={s} className={`h-2 rounded-full ${i <= repair.stage ? 'bg-emerald-700' : 'bg-neutral-200'}`}><span className="sr-only">{t(s)}</span></li>)}
        </ol>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium">{t(REPAIR_STAGES[repair.stage])}</span>
          <Button variant="outline" className="h-11 bg-white" onClick={() => dispatch({ type: 'repair/next', id: repair.id })}>{t(NEXT_STEP[repair.stage].label)}</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function NewRepair() {
  const { t } = useLang();
  const { dispatch } = useStore();
  const [text, setText] = useState('');
  const [place, setPlace] = useState('');
  const add = () => {
    dispatch({ type: 'repair/add', repair: { id: crypto.randomUUID(), text: text.trim(), place: place.trim(), reportedOn: isoToday(), stage: 0 } });
    setText('');
    setPlace('');
  };
  return (
    <Card>
      <CardHeader><CardTitle>{t('Report a fault')}</CardTitle></CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2"><Label htmlFor="fault-place">{t('Machine or system')}</Label><Input id="fault-place" className="h-11" value={place} onChange={e => setPlace(e.target.value)} /></div>
        <div className="flex flex-col gap-2"><Label htmlFor="fault">{t('What is wrong?')}</Label><Input id="fault" className="h-11" value={text} onChange={e => setText(e.target.value)} /></div>
        <Button className="w-fit" disabled={!text.trim() || !place.trim()} onClick={add}>{t('Report it')}</Button>
      </CardContent>
    </Card>
  );
}

function MachineCard({ machine }: { machine: Machine }) {
  const { t, locale } = useLang();
  const { state, dispatch } = useStore();
  const [litres, setLitres] = useState('');
  const [hours, setHours] = useState('');
  const left = hoursLeft(machine);
  const late = isServiceLate(machine);
  const fills = state.fills.filter(f => f.machineId === machine.id);
  const possible = isMeterPossible(machine, state.fills, isoToday(), Number(hours));
  const valid = Number(litres) > 0 && possible;
  const save = () => {
    dispatch({
      type: 'machine/fill',
      fill: { id: crypto.randomUUID(), machineId: machine.id, litres: Number(litres), hours: Number(hours), date: isoToday(), perHour: fillUp(machine, Number(litres), Number(hours)) },
    });
    setLitres('');
    setHours('');
  };
  return (
    <Card className={late ? 'border-red-300' : ''}>
      <CardHeader>
        <CardTitle>{t(machine.name)}</CardTitle>
        <CardDescription>{t('Meter: {hours} hours', { hours: machine.hours.toLocaleString(locale) })}</CardDescription>
        <CardAction>
          {late && <Badge variant="outline" className="border-red-300 text-red-800">{t('late')}</Badge>}
          {isServiceSoon(machine) && <Badge variant="outline" className="border-amber-400 text-amber-900">{t('soon')}</Badge>}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-2xl font-semibold tracking-tight">{late ? t('Service is {hours} hours late', { hours: -left }) : t('Service in {hours} hours', { hours: left })}</p>
        <p className="text-sm text-muted-foreground">{t('Last fill {date}: {litres} L, {perHour} L per hour', { date: formatDay(fills[0].date, locale), litres: fills[0].litres, perHour: fills[0].perHour.toLocaleString(locale) })}</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5"><Label htmlFor={`l-${machine.id}`}>{t('Litres')}</Label><Input id={`l-${machine.id}`} type="number" inputMode="decimal" min={0} className="h-11" value={litres} onChange={e => setLitres(e.target.value)} /></div>
          <div className="flex flex-col gap-1.5"><Label htmlFor={`h-${machine.id}`}>{t('Hour meter')}</Label><Input id={`h-${machine.id}`} type="number" inputMode="numeric" min={machine.hours} className="h-11" value={hours} onChange={e => setHours(e.target.value)} /></div>
        </div>
        {hours !== '' && !possible && <p className="text-sm text-red-800">{t('The meter was at {hours} on {date}. Please read it again.', { hours: machine.hours.toLocaleString(locale), date: formatDay(fills[0].date, locale) })}</p>}
        <div className="flex flex-wrap gap-2">
          <Button className="h-11" disabled={!valid} onClick={save}><Fuel /> {t('Save the fill')}</Button>
          {(late || isServiceSoon(machine)) && <Button variant="outline" className="h-11" onClick={() => dispatch({ type: 'machine/serviced', id: machine.id })}><Wrench /> {t('Service done')}</Button>}
        </div>
      </CardContent>
    </Card>
  );
}
