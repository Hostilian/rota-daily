import { useState } from 'react';
import { AlertTriangle, Check, Clock, MapPin, User } from 'lucide-react';
import BlockMap from '@/components/BlockMap';
import Page from '@/components/Page';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useLang } from '@/i18n';
import { formatDay, isoToday } from '@/lib/dates';
import { lineText, taskLine } from '@/lib/weeklyReport';
import { useStore } from '@/storeContext';
import type { Task } from '@/types';

// A simple page for a seasonal crew: today's block on the map, the job, who leads and when it starts, a big button
// for each row finished and quick buttons to report a problem. Portuguese and English, like the rest of the app.
const PROBLEMS = [
  { text: 'Someone is hurt', urgent: true },
  { text: 'A tool or ladder is broken', urgent: false },
  { text: 'Trees or drip lines damaged', urgent: false },
  { text: 'We are missing material', urgent: false },
];

export default function CrewDay() {
  const { t, locale } = useLang();
  const { state } = useStore();
  const today = isoToday();
  const all = state.tasks.filter(x => x.ownerId === state.me && x.date === today && !x.dropped);
  // Crew jobs (with a start time or a lead) when there are any; otherwise all of today's tasks. Open ones first.
  const crew = all.filter(x => x.start || x.leadId);
  const mine = (crew.length ? crew : all).slice().sort((a, b) => Number(a.done) - Number(b.done));
  return (
    <Page title={t('Crew day')}>
      <p className="text-muted-foreground">{formatDay(today, locale, true)}</p>
      {mine.length === 0 && <p className="text-lg">{t('No work given to you for today. Ask your crew lead.')}</p>}
      {mine.map(task => <Job key={task.id} task={task} />)}
    </Page>
  );
}

function Job({ task }: { task: Task }) {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const block = state.blocks.find(b => b.id === task.blockId);
  const lead = state.people.find(p => p.id === task.leadId);
  const [note, setNote] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [problem, setProblem] = useState(false);
  const report = (text: string, urgent: boolean) => {
    const at = new Date().toISOString();
    const where = block ? ` · ${t(block.name)}` : '';
    dispatch({ type: 'alert/add', alert: { id: crypto.randomUUID(), level: urgent ? 'urgent' : 'info', text: `${t(text)}${where}${note.trim() ? ` · ${note.trim()}` : ''}`, authorId: state.me, createdAt: at, acknowledged: false } });
    setNote('');
    setSent(t('Sent to the coordinator.'));
    setProblem(false);
  };
  if (task.done) return (
    <Card>
      <CardContent className="flex items-center justify-between gap-3">
        <p className="text-lg text-muted-foreground line-through">{lineText(taskLine(task), t)}</p>
        <Button variant="outline" className="h-11 shrink-0" onClick={() => dispatch({ type: 'task/toggle', id: task.id, done: false })}>{t('Not finished after all')}</Button>
      </CardContent>
    </Card>
  );
  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <p className={`text-2xl font-semibold ${task.done ? 'text-muted-foreground line-through' : ''}`}>{lineText(taskLine(task), t)}</p>
        <div className="flex flex-col gap-1 text-lg">
          <span className="flex items-center gap-2"><MapPin className="size-5" /> {block ? t(block.name) : t('Whole farm')}</span>
          <span className="flex items-center gap-2"><Clock className="size-5" /> {task.start ? t('Start at {time}', { time: task.start }) : t('Start time not given')}</span>
          <span className="flex items-center gap-2"><User className="size-5" /> {lead ? t('Crew lead: {name}', { name: t(lead.name) }) : t('Crew lead not given')}</span>
        </div>
        {block && <div className="h-64 overflow-hidden rounded-lg border"><BlockMap focus={block.id} /></div>}
        <div className="flex flex-col gap-2">
          <Button className="h-20 text-xl" disabled={task.done} onClick={() => dispatch({ type: 'task/row', id: task.id })}>{t('Row done')}</Button>
          <p className="text-center text-lg" aria-live="polite">{t('Rows done: {n}', { n: task.rows ?? 0 })}</p>
          <Button variant="outline" className="h-14 text-lg" onClick={() => dispatch({ type: 'task/toggle', id: task.id, done: !task.done })}>
            <Check className="size-5" /> {t('The whole job is finished')}
          </Button>
        </div>
        <div className="flex flex-col gap-2 border-t pt-4">
          <Button variant="outline" className="h-14 text-lg" aria-expanded={problem} onClick={() => setProblem(!problem)}><AlertTriangle className="size-5" /> {t('Report a problem')}</Button>
          {problem && <>
          <Input value={note} onChange={e => setNote(e.target.value)} placeholder={t('A few words, if you like')} aria-label={t('A few words, if you like')} />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PROBLEMS.map(p => (
              <Button key={p.text} variant={p.urgent ? 'destructive' : 'outline'} className="h-14 text-base whitespace-normal" onClick={() => report(p.text, p.urgent)}>{t(p.text)}</Button>
            ))}
          </div>
          </>}
          {sent && <p className="text-emerald-800" aria-live="polite">{sent}</p>}
        </div>
      </CardContent>
    </Card>
  );
}
