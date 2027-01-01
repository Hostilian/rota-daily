import { useState } from 'react';
import { hasChosen } from '@/components/WhoIsUsing';
import { isRealClock } from '@/lib/dates';
import { Link } from 'react-router';
import { Mic, Volume2 } from 'lucide-react';
import Page from '@/components/Page';
import {
  CheckFirstCard, CoverCard, DecisionsCard, EveningCard, GoalsCard, InboxCard, LatestReportCard, MyTasksCard, SprayTodayCard, TeamCard, TodayLogCard, UrgentCard, WaterCard,
} from '@/components/TodayCards';
import FieldFlags from '@/components/FieldFlags';
import FrostHeatCards from '@/components/FrostHeatCards';
import OwnerNumbers from '@/components/OwnerNumbers';
import WhyCard from '@/components/WhyCard';
import { useLang } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useStore } from '@/storeContext';
import { checkFirst } from '@/lib/checkFirst';
import { formatDay, isoToday } from '@/lib/dates';
import { leftFromEarlier } from '@/lib/days';
import WeekView from '@/components/WeekView';
import IpmaWeather from '@/components/IpmaWeather';
import { farm } from '@/farm';
import { demoDevices, demoHullSplit, demoRecipes, demoWater } from '@/lib/reportTemplates';
import { gapKey, isUnexplained, lastWeek } from '@/lib/water';
import { lineText } from '@/lib/weeklyReport';
import { isOpen } from '@/lib/works';
import type { Alert } from '@/types';

// One day, three views: a worker sees tasks, the coordinator sees the team, the owner sees the week.
export default function Today() {
  const { t, locale } = useLang();
  const { state, dispatch, sharing } = useStore();
  // Once the phone has said who uses it (or joined a team), Today shows that person's day only; the menu can change it.
  const showTabs = !sharing.code && !hasChosen();
  const [speaking, setSpeaking] = useState(false);
  const me = state.people.find(p => p.id === state.me)!;
  const today = isoToday();
  const items = checkFirst(state, demoWater.systems, demoDevices, demoHullSplit, demoRecipes, today);
  const askedMe = demoWater.systems.filter(s => isUnexplained(s, state.gapAnswers) && state.gapAsked[gapKey(s, lastWeek(s))] === me.id);
  const decisions = state.works.filter(w => isOpen(w) && w.ownerDecides).length;
  const openUrgent = state.alerts.filter(a => a.level === 'urgent' && !a.acknowledged);
  // A window for each new urgent alert, once on this phone; nobody needs one for their own alert. It stays listed
  // under Urgent alerts until someone answers it.
  const [seen, setSeen] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('rota-alerts-seen') ?? '[]') as string[]; } catch { return []; } });
  const popup = openUrgent.find(a => a.authorId !== me.id && !seen.includes(a.id));
  const later = (id: string) => { const next = [...seen, id].slice(-200); setSeen(next); localStorage.setItem('rota-alerts-seen', JSON.stringify(next)); };
  const todays = state.tasks.filter(task => task.date === today);
  const mineOpen = todays.filter(task => task.ownerId === me.id && !task.done).length + leftFromEarlier(state.tasks, me.id, today).length;
  const teamDone = todays.filter(task => task.done).length;

  const headline = {
    worker: t('Tasks left today: {count}', { count: mineOpen }),
    coordinator: t('{count} places to check first', { count: items.length }),
    owner: t('Waiting for your answer: {count}', { count: decisions }),
  }[me.role];
  const detail = {
    worker: t('Tick them off here, or speak a note to the coordinator.'),
    coordinator: t('Team: {done} of {total} tasks done · urgent alerts open: {urgent}', { done: teamDone, total: todays.length, urgent: openUrgent.length }),
    owner: t('{places} places to check · team: {done} of {total} tasks done today', { places: items.length, done: teamDone, total: todays.length }),
  }[me.role];

  const answerAlert = (alert: Alert, ownerId: string | null) => {
    const blockId = state.blocks.find(b => alert.text.includes(b.name))?.id ?? null;
    const task = ownerId && { id: `alert-${alert.id}`, text: alert.text, ownerId, blockId, date: today, done: false, photoIds: [] };
    dispatch({ type: 'alert/ack', id: alert.id, task: task || null });
  };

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
    <Page title={t('Today')} subtitle={isRealClock() ? formatDay(today, locale, true) : t('Example day: {date}', { date: formatDay(today, locale, true) })}>
      {showTabs && (
        <Tabs value={state.me} onValueChange={id => dispatch({ type: 'me/set', id })}>
          <TabsList className="h-11 w-full" aria-label={t('See the day as')}>
            {roleTabs.map(r => <TabsTrigger key={r.id} value={r.id} className="flex-1">{t(r.name)}</TabsTrigger>)}
          </TabsList>
        </Tabs>
      )}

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

      {farm && <p className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm">{t('Blocks from above shows your own orchards and lab results, Water the latest water report, and Spray your 2026 spray sheets and store count. Tasks, alerts and the other screens still show example data until the team starts using the app.')}</p>}
      {me.role === 'worker' && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-6">
            <MyTasksCard />
            {askedMe.map(s => <WhyCard key={s.id} system={s} />)}
            <SprayTodayCard />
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
            <MyTasksCard />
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
      {me.role === 'owner' && <OwnerNumbers />}
      {me.role === 'owner' && <TodayLogCard />}

      <IpmaWeather />
      <WeekView />

      {/* The tested alarms and field checks are research the app is built on, not today's forecast: one tap away. */}
      <details className="group rounded-xl border bg-card">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 py-3 font-medium">
          <span>{t('Alarms the app is built on, and how they were tested')}</span>
          <span className="text-sm font-normal text-muted-foreground group-open:hidden">{t('Show')}</span>
        </summary>
        <div className="flex flex-col gap-6 border-t p-4">
          <p className="text-sm text-muted-foreground">{t('These cards use example days to show what each alarm says and how well it did in tests. They are not today’s forecast: that is the IPMA card above.')}</p>
          <FrostHeatCards />
          <FieldFlags />
        </div>
      </details>

      <Dialog open={me.role === 'coordinator' && popup !== undefined}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{t('Urgent alert')}</DialogTitle>
            <DialogDescription>{popup && t(popup.text)}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" className="h-11" onClick={() => later(popup!.id)}>{t('Later')}</Button>
            <Button variant="outline" className="h-11" onClick={() => answerAlert(popup!, null)}>{t('Acknowledge')}</Button>
            {state.people.filter(p => p.role === 'worker').map(p => <Button key={p.id} className="h-11" onClick={() => answerAlert(popup!, p.id)}>{t('Give to {name}', { name: t(p.name) })}</Button>)}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
  );
}
