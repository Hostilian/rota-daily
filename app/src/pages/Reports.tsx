import { useState } from 'react';
import { Check, Copy, Printer, Send } from 'lucide-react';
import Page from '@/components/Page';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { translate, useLang, type Lang } from '@/i18n';
import { demoNow, formatDay, isoDayOffset, isoToday } from '@/lib/dates';
import { demoDevices, demoHullSplit, demoRecipes, demoWater } from '@/lib/reportTemplates';
import { farm } from '@/farm';
import { lineText, reportText, weeklySections, type Section, type Translate } from '@/lib/weeklyReport';
import { useStore } from '@/storeContext';
import type { Goal } from '@/types';

// The report writes itself from what the team recorded. The owner reads the ones that were sent.
export default function Reports() {
  const { t } = useLang();
  const { state } = useStore();
  const isOwner = state.people.find(p => p.id === state.me)!.role === 'owner';
  return (
    <Page title={t('Report')}>
      <Tabs defaultValue="weekly" className="gap-6">
        <TabsList className="h-11 w-full print:hidden">
          <TabsTrigger value="weekly" className="flex-1">{t('Weekly report')}</TabsTrigger>
          <TabsTrigger value="monday" className="flex-1">{t('Monday goals')}</TabsTrigger>
        </TabsList>
        <TabsContent value="weekly" className="flex flex-col gap-6">
          {!isOwner && <ThisWeek />}
          <SentReports />
        </TabsContent>
        <TabsContent value="monday" className="flex flex-col gap-4"><MondayGoals /></TabsContent>
      </Tabs>
    </Page>
  );
}

function ReportBody({ sections, t }: { sections: Section[]; t: Translate }) {
  return (
    <div className="flex flex-col gap-5">
      {sections.map(s => (
        <section key={s.title} className="break-inside-avoid">
          <h2 className="font-semibold">{t(s.title)}</h2>
          {s.lines.length === 0
            ? <p className="text-sm text-muted-foreground">{t('Nothing this week')}</p>
            : <ul className="mt-1 list-disc pl-5 text-sm leading-relaxed">{s.lines.map((line, i) => <li key={i}>{lineText(line, t)}</li>)}</ul>}
        </section>
      ))}
    </div>
  );
}

function ThisWeek() {
  const { t, lang } = useLang();
  const { state, dispatch } = useStore();
  const [reportLang, setReportLang] = useState<Lang>(lang);
  const [copied, setCopied] = useState(false);
  const isCoordinator = state.people.find(p => p.id === state.me)!.role === 'coordinator';
  const today = isoToday();
  const from = isoDayOffset(today, -6);
  const inReport: Translate = (english, vars) => translate(reportLang, english, vars);
  const locale = reportLang === 'pt' ? 'pt-PT' : 'en-GB';
  const sections = weeklySections(state, demoWater.systems, demoDevices, demoHullSplit, demoRecipes, from, today);
  const heading = inReport(farm ? 'Weekly report, {from} to {to}' : 'Weekly report (example data), {from} to {to}', { from: formatDay(from, locale), to: formatDay(today, locale) });
  const sent = state.weeklyReports.some(r => r.to === today);

  const copy = async () => {
    await navigator.clipboard.writeText(reportText(heading, sections, inReport));
    setCopied(true);
  };
  const send = () =>
    dispatch({ type: 'report/send', report: { id: crypto.randomUUID(), authorId: state.me, from, to: today, sections, sentAt: demoNow().toISOString() } });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="leading-snug">{heading}</CardTitle>
        <CardDescription className="print:hidden">{t('Written from the water meters, the jobs, the tasks and the evening updates. Nobody types it again.')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Tabs value={reportLang} onValueChange={v => { setReportLang(v as Lang); setCopied(false); }}>
            <TabsList className="h-11" aria-label={t('Language of the report')}>
              <TabsTrigger value="en" className="px-4">English</TabsTrigger>
              <TabsTrigger value="pt" className="px-4">Português</TabsTrigger>
            </TabsList>
          </Tabs>
          {isCoordinator && <Button className="h-11" disabled={sent} onClick={send}>{sent ? <Check /> : <Send />} {t(sent ? 'Sent to the owner' : 'Send to the owner')}</Button>}
          <Button className="h-11" variant="outline" onClick={copy}>{copied ? <Check /> : <Copy />} {t(copied ? 'Copied' : 'Copy')}</Button>
          <Button className="h-11" variant="outline" onClick={() => window.print()}><Printer /> {t('Print')}</Button>
        </div>
        <ReportBody sections={sections} t={inReport} />
        <p className="text-sm text-muted-foreground print:hidden">{t('Words that a person typed stay in the language they were written in.')}</p>
      </CardContent>
    </Card>
  );
}

function SentReports() {
  const { t, locale } = useLang();
  const { state } = useStore();
  return (
    <section className="flex flex-col gap-3 print:hidden">
      <h2 className="font-semibold">{t('Reports sent to the owner')}</h2>
      {state.weeklyReports.map((r, i) => (
        <details key={r.id} open={i === 0 && state.me === 'owner'} className="rounded-xl border bg-card p-4">
          <summary className="min-h-6 cursor-pointer font-medium">
            {t('Week {from} to {to}', { from: formatDay(r.from, locale), to: formatDay(r.to, locale) })}
            <span className="font-normal text-muted-foreground"> · {t(state.people.find(p => p.id === r.authorId)!.name)}</span>
          </summary>
          <div className="mt-4"><ReportBody sections={r.sections} t={t} /></div>
        </details>
      ))}
    </section>
  );
}

function MondayGoals() {
  const { t, locale } = useLang();
  const { state, dispatch } = useStore();
  const today = isoToday();
  const [text, setText] = useState('');
  const [due, setDue] = useState(isoDayOffset(today, 7));
  const add = (goalText: string, ownerId: string, source: Goal['source']) =>
    dispatch({ type: 'goal/add', goal: { id: crypto.randomUUID(), text: goalText, ownerId, due, done: false, source } });

  const from = isoDayOffset(today, -6);
  const lines = state.eveningUpdates
    .filter(e => e.date >= from && e.date <= today)
    .flatMap(e => e.text.split('\n').map(line => ({ line: line.trim(), authorId: e.authorId })))
    .filter(({ line }) => line && !state.goals.some(g => g.text === line));

  return (
    <>
      {lines.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{t('From the evening updates')}</CardTitle>
            <CardDescription>{t('Nothing becomes a goal until you add it.')}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {lines.map(({ line, authorId }) => (
              <Item key={line} variant="outline">
                <ItemContent><ItemTitle>{t(line)}</ItemTitle></ItemContent>
                <ItemActions><Button variant="outline" onClick={() => add(line, authorId, 'evening')}>{t('Add as goal')}</Button></ItemActions>
              </Item>
            ))}
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle>{t("This week's goals")}</CardTitle>
          <CardAction className="text-sm tabular-nums text-muted-foreground">{t('{done} of {total} done', { done: state.goals.filter(g => g.done).length, total: state.goals.length })}</CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {state.goals.map(g => (
            <label key={g.id} className="flex cursor-pointer items-center gap-3 rounded-lg py-1">
              <Checkbox checked={g.done} onCheckedChange={() => dispatch({ type: 'goal/toggle', id: g.id })} className="size-6" />
              <ItemContent>
                <ItemTitle className={g.done ? 'text-muted-foreground line-through' : ''}>{t(g.text)}</ItemTitle>
                <ItemDescription>{t(state.people.find(p => p.id === g.ownerId)!.name)} · {t('due {date}', { date: formatDay(g.due, locale) })}</ItemDescription>
              </ItemContent>
            </label>
          ))}
          <form className="mt-3 grid gap-3 border-t pt-4 sm:grid-cols-[1fr_auto_auto] sm:items-end" onSubmit={e => { e.preventDefault(); add(text.trim(), state.me, 'manual'); setText(''); }}>
            <div className="flex flex-col gap-2">
              <Label htmlFor="goal-text">{t('Goal')}</Label>
              <Input id="goal-text" className="h-11" value={text} onChange={e => setText(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="goal-due">{t('Due')}</Label>
              <Input id="goal-due" className="h-11" type="date" required value={due} onChange={e => setDue(e.target.value)} />
            </div>
            <Button type="submit" className="h-11" disabled={!text.trim() || !due}>{t('Add goal')}</Button>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
