import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Hourglass } from 'lucide-react';
import Page from '@/components/Page';
import TeamTasks from '@/components/TeamTasks';
import ChamberRound from '@/components/ChamberRound';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Item, ItemActions, ItemContent, ItemDescription, ItemFooter, ItemTitle } from '@/components/ui/item';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLang } from '@/i18n';
import { formatDay, isoToday } from '@/lib/dates';
import { isOpen, isStuck, TERMS, type Term, type Work as WorkItem } from '@/lib/works';
import { useStore } from '@/storeContext';

// Long jobs with a percentage, as in the team's weekly report, and today's tasks per person.
export default function Work() {
  const { t } = useLang();
  const { state } = useStore();
  const [params] = useSearchParams(); // ?tab=tasks opens the tasks tab, e.g. from Today's "Give a task"
  const open = state.works.filter(isOpen);
  const done = state.works.filter(w => !isOpen(w));
  return (
    <Page title={t('Work')}>
      <Tabs defaultValue={params.get('tab') === 'tasks' ? 'tasks' : 'jobs'} className="gap-6">
        <TabsList className="h-11 w-full">
          <TabsTrigger value="jobs" className="flex-1">{t('Long jobs')}</TabsTrigger>
          <TabsTrigger value="tasks" className="flex-1">{t("Today's tasks")}</TabsTrigger>
        </TabsList>
        <TabsContent value="jobs" className="flex flex-col gap-6">
          <p className="text-sm text-muted-foreground">{t('A job stays here from week to week until it is finished, so nobody copies it into the next report.')}</p>
          {TERMS.filter(term => open.some(w => w.term === term)).map(term => (
            <section key={term} className="flex flex-col gap-3">
              <h2 className="font-semibold">{t(term)}</h2>
              {open.filter(w => w.term === term).map(w => <Job key={w.id} work={w} />)}
            </section>
          ))}
          {done.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="font-semibold">{t('Completed')}</h2>
              {done.map(w => <p key={w.id} className="text-sm text-muted-foreground">✓ {t(w.text)}</p>)}
            </section>
          )}
          <NewJob />
        </TabsContent>
        <TabsContent value="tasks" className="flex flex-col gap-4"><TeamTasks /></TabsContent>
      </Tabs>
      <ChamberRound />
    </Page>
  );
}

function Job({ work }: { work: WorkItem }) {
  const { t, locale } = useLang();
  const { dispatch } = useStore();
  const today = isoToday();
  const [pct, setPct] = useState(work.pct);
  const stuck = isStuck(work, today);
  return (
    <Item variant="outline" className={stuck ? 'border-amber-300 bg-amber-50' : ''}>
      <ItemContent>
        <ItemTitle className="text-base">{t(work.text)}</ItemTitle>
        <ItemDescription>{t(work.who)} · {t('last progress {date}', { date: formatDay(work.movedOn, locale) })}</ItemDescription>
      </ItemContent>
      <ItemActions>
        {stuck && <Badge variant="outline" className="border-amber-400 text-amber-900">{t('stuck')}</Badge>}
        <span className="text-xl font-semibold tabular-nums">{pct}%</span>
      </ItemActions>
      <ItemFooter>
        <Slider
          className="py-3 [&_[data-slot=slider-thumb]]:size-6"
          value={[pct]}
          step={5}
          onValueChange={([v]) => setPct(v)}
          onValueCommit={([v]) => dispatch({ type: 'work/progress', id: work.id, pct: v, date: today })}
          aria-label={t('Progress')}
        />
      </ItemFooter>
      {work.waitingFor && (
        <ItemFooter className="flex-wrap text-sm">
          <span className="flex items-center gap-2"><Hourglass className="size-4 shrink-0" /> {t('Waiting for: {what}', { what: t(work.waitingFor) })}</span>
          {work.ownerDecides
            ? <Badge variant="secondary">{t('On the owner’s screen')}</Badge>
            : <Button size="sm" variant="outline" onClick={() => dispatch({ type: 'work/goOn', id: work.id, date: today })}>{t('No longer waiting')}</Button>}
        </ItemFooter>
      )}
    </Item>
  );
}

function NewJob() {
  const { t } = useLang();
  const { dispatch } = useStore();
  const [text, setText] = useState('');
  const [who, setWho] = useState('');
  const [waiting, setWaiting] = useState('');
  const [term, setTerm] = useState<Term>('Short term');
  const add = () => {
    dispatch({
      type: 'work/add',
      work: { id: crypto.randomUUID(), text: text.trim(), term, who: who.trim() || 'Team', pct: 0, movedOn: isoToday(), waitingFor: waiting.trim() || null, ownerDecides: false },
    });
    setText('');
    setWho('');
    setWaiting('');
  };
  return (
    <Card>
      <CardHeader><CardTitle>{t('Add a job')}</CardTitle></CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2"><Label htmlFor="job">{t('Job')}</Label><Input id="job" value={text} onChange={e => setText(e.target.value)} /></div>
        <div className="flex flex-col gap-2"><Label htmlFor="who">{t('Team or contractor')}</Label><Input id="who" placeholder={t('Team')} value={who} onChange={e => setWho(e.target.value)} /></div>
        <div className="flex flex-col gap-2"><Label htmlFor="waiting">{t('Waiting for something?')}</Label><Input id="waiting" value={waiting} onChange={e => setWaiting(e.target.value)} /></div>
        <div className="flex flex-col gap-2">
          <Label>{t('How long will it take?')}</Label>
          <Select value={term} onValueChange={v => setTerm(v as Term)}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>{TERMS.map(x => <SelectItem key={x} value={x}>{t(x)}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Button className="w-fit" disabled={!text.trim()} onClick={add}>{t('Add job')}</Button>
      </CardContent>
    </Card>
  );
}
