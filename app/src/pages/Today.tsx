import { useState } from 'react';
import { Link } from 'react-router';
import { Mic, Volume2 } from 'lucide-react';
import Page from '@/components/Page';
import {
  CheckFirstCard, CoverCard, DecisionsCard, EveningCard, GoalsCard, InboxCard, LatestReportCard, MyTasksCard, SprayTodayCard, TeamCard, TodayLogCard, UrgentCard, WaterCard,
} from '@/components/TodayCards';
import OwnerNumbers from '@/components/OwnerNumbers';
import WhyCard from '@/components/WhyCard';
import { useLang } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useStore } from '@/storeContext';
import { checkFirst } from '@/lib/checkFirst';
import { formatDay, isoToday } from '@/lib/dates';
import { demoDevices, demoHullSplit, demoRecipes, demoWater } from '@/lib/reportTemplates';
import { gapKey, isUnexplained, lastWeek } from '@/lib/water';
import { lineText } from '@/lib/weeklyReport';
import { isOpen } from '@/lib/works';

// One day, three views: a worker sees tasks, the coordinator sees the team, the owner sees the week.
export default function Today() {
  const { t, locale } = useLang();
  const { state, dispatch } = useStore();
  const [speaking, setSpeaking] = useState(false);
  const me = state.people.find(p => p.id === state.me)!;
  const today = isoToday();
  const items = checkFirst(state, demoWater.systems, demoDevices, demoHullSplit, demoRecipes, today);
  const askedMe = demoWater.systems.filter(s => isUnexplained(s, state.gapAnswers) && state.gapAsked[gapKey(s, lastWeek(s))] === me.id);
  const decisions = state.works.filter(w => isOpen(w) && w.ownerDecides).length;
  const openUrgent = state.alerts.filter(a => a.level === 'urgent' && !a.acknowledged);
  const todays = state.tasks.filter(task => task.date === today);
  const mineOpen = todays.filter(task => task.ownerId === me.id && !task.done).length;
  const teamDone = todays.filter(task => task.done).length;

  const headline = {
    worker: t('Tasks left today: {count}', { count: mineOpen }),
    coordinator: t('{count} places to check first', { count: items.length }),
    owner: t('Waiting for your answer: {count}', { count: decisions }),
  }[me.role];
  const detail = {
    worker: t('Tick them off here, or speak a note to the coordinator.'),
    coordinator: t('Team: {done} of {total} tasks done · {urgent} urgent alert(s) open', { done: teamDone, total: todays.length, urgent: openUrgent.length }),
    owner: t('{places} places to check · team: {done} of {total} tasks done today', { places: items.length, done: teamDone, total: todays.length }),
  }[me.role];

  const readAloud = () => {
    const spoken = [headline, ...items.map(i => `${t(i.place)}: ${lineText({ key: i.reason, vars: i.vars }, t)}`), t('Example data')].join('. ');
    const u = new SpeechSynthesisUtterance(spoken);
    u.lang = locale;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(u);
  };

  const roleTabs = [
    { id: 'owner', name: 'Owner' },
    { id: me.role === 'worker' ? me.id : 'wa', name: 'Worker' },
    { id: 'coord', name: 'Coordinator' },
  ];

  return (
    <Page title={t('Today')} subtitle={formatDay(today, locale, true)}>
      <Tabs value={state.me} onValueChange={id => dispatch({ type: 'me/set', id })}>
        <TabsList className="h-11 w-full" aria-label={t('See the day as')}>
          {roleTabs.map(r => <TabsTrigger key={r.id} value={r.id} className="flex-1">{t(r.name)}</TabsTrigger>)}
        </TabsList>
      </Tabs>

      <section className="flex flex-col gap-4 rounded-2xl bg-emerald-800 p-5 text-white md:flex-row md:items-end md:justify-between md:p-7">
        <div>
          <p className="text-sm text-emerald-100">Quinta do Exemplo · 92 ha</p>
          <p className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">{headline}</p>
          <p className="mt-2 text-sm text-emerald-50">{detail}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" asChild><Link to="/voice"><Mic /> {t('Speak')}</Link></Button>
          {me.role === 'coordinator' && <Button variant="secondary" asChild><Link to="/reports">{t('See the weekly report')}</Link></Button>}
          {'speechSynthesis' in window && (
            <Button variant="outline" className="border-emerald-300/50 bg-transparent text-white hover:bg-emerald-700 hover:text-white" onClick={readAloud} disabled={speaking}>
              <Volume2 /> {speaking ? t('Reading…') : t('Read summary')}
            </Button>
          )}
        </div>
      </section>

      {me.role === 'owner' && <OwnerNumbers />}
      {me.role === 'owner' && <TodayLogCard />}
      {me.role === 'worker' && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-6">
            {askedMe.map(s => <WhyCard key={s.id} system={s} />)}
            <SprayTodayCard />
            <MyTasksCard />
          </div>
          <UrgentCard />
        </div>
      )}
      {me.role === 'coordinator' && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-6">
            <InboxCard />
            <CheckFirstCard items={items} />
          </div>
          <div className="flex flex-col gap-6">
            <TeamCard />
            <EveningCard />
            <UrgentCard />
          </div>
        </div>
      )}
      {me.role === 'owner' && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <DecisionsCard />
          <LatestReportCard />
          <WaterCard />
          <GoalsCard />
          <CoverCard />
        </div>
      )}

      <Dialog open={me.role === 'coordinator' && openUrgent.length > 0}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('Urgent alert')}</DialogTitle>
            <DialogDescription>{openUrgent[0] ? t(openUrgent[0].text) : ''}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => openUrgent[0] && dispatch({ type: 'alert/ack', id: openUrgent[0].id })}>{t('Acknowledge')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
  );
}
