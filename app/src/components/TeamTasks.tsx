import { useState } from 'react';
import { useLang } from '@/i18n';
import ComingUp from '@/components/ComingUp';
import PhotoThumb from '@/components/PhotoThumb';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useStore } from '@/storeContext';
import { savePhoto } from '@/photos';
import { formatDay, isoDayOffset, isoToday } from '@/lib/dates';
import { lineText, taskLine } from '@/lib/weeklyReport';
import type { Task } from '@/types';

const NO_BLOCK = 'none';
const NO_LEAD = 'none';

// Today's tasks for one person at a time. The coordinator can give a new one.
export default function TeamTasks() {
  const { t, locale } = useLang();
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const isCoordinator = me.role !== 'worker';
  const workers = state.people.filter(p => p.role === 'worker');
  const [viewId, setViewId] = useState(me.role === 'owner' ? workers[0].id : state.me);
  const [text, setText] = useState('');
  const [blockId, setBlockId] = useState(NO_BLOCK);
  const [ownerId, setOwnerId] = useState(workers[0].id);
  const today = isoToday();
  const [day, setDay] = useState(today);
  const [start, setStart] = useState('');
  const [leadId, setLeadId] = useState(NO_LEAD);
  const [given, setGiven] = useState<string | null>(null);
  const shown = state.tasks.filter(task => task.ownerId === viewId && task.date === today);
  const done = shown.filter(task => task.done).length;

  const delegate = () => {
    const task: Task = {
      id: crypto.randomUUID(),
      text: text.trim(),
      ownerId,
      blockId: blockId === NO_BLOCK ? null : blockId,
      date: day < today ? today : day,
      done: false,
      photoIds: [],
      ...(start ? { start } : {}),
      ...(leadId !== NO_LEAD ? { leadId } : {}),
    };
    dispatch({ type: 'task/add', task });
    setViewId(ownerId);
    setText('');
    setGiven(task.date === today ? null : t('Given for {date}. It is under “Coming up” until then.', { date: formatDay(task.date, locale, true) }));
  };

  const attach = async (taskId: string, file: File | undefined) => {
    if (!file) return;
    const photoId = crypto.randomUUID();
    await savePhoto(photoId, file);
    dispatch({ type: 'task/photo', id: taskId, photoId });
  };

  return (
    <>
      <Tabs value={viewId} onValueChange={setViewId}>
        <TabsList className="w-full">
          {state.people.filter(p => p.role !== 'owner').map(p => (
            <TabsTrigger key={p.id} value={p.id} className="flex-1">{t(p.name)}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <p className="text-sm text-muted-foreground">{formatDay(today, locale, true)} · {t('{done} of {total} done', { done, total: shown.length })}</p>

      {shown.length === 0 && <p className="text-sm text-muted-foreground">{t('No tasks today.')}</p>}
      {shown.map(task => (
        <Card key={task.id}>
          <CardContent className="flex flex-col gap-3">
            <label className="flex items-start gap-3">
              <Checkbox checked={task.done} onCheckedChange={() => dispatch({ type: 'task/toggle', id: task.id })} className="mt-1" />
              <span className="flex flex-col">
                <span className={task.done ? 'text-muted-foreground line-through' : 'font-medium'}>{lineText(taskLine(task), t)}</span>
                <span className="text-sm text-muted-foreground">
                  {task.blockId ? t(state.blocks.find(b => b.id === task.blockId)!.name) : t('Whole farm')}
                </span>
              </span>
            </label>
            {task.photoIds.map(id => <PhotoThumb key={id} photoId={id} />)}
            <Button variant="outline" size="sm" className="w-fit" asChild>
              <label className="cursor-pointer">
                {t('Add photo')}
                <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={e => attach(task.id, e.target.files?.[0])} />
              </label>
            </Button>
          </CardContent>
        </Card>
      ))}

      <ComingUp personId={viewId} />

      {isCoordinator && (
        <Card>
          <CardContent className="flex flex-col gap-4">
            <p className="font-medium">{t('Give a task')}</p>
            <div className="flex flex-col gap-2">
              <Label htmlFor="task-text">{t('Task')}</Label>
              <Input id="task-text" value={text} onChange={e => setText(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>{t('Person')}</Label>
              <Select value={ownerId} onValueChange={setOwnerId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {workers.map(p => <SelectItem key={p.id} value={p.id}>{t(p.name)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>{t('Block')}</Label>
              <Select value={blockId} onValueChange={setBlockId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_BLOCK}>{t('Whole farm')}</SelectItem>
                  {state.blocks.map(b => <SelectItem key={b.id} value={b.id}>{t(b.name)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="task-day">{t('Day')}</Label>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant={day === today ? 'default' : 'outline'} size="sm" className="h-11" onClick={() => setDay(today)}>{t('Today')}</Button>
                <Button type="button" variant={day === isoDayOffset(today, 1) ? 'default' : 'outline'} size="sm" className="h-11" onClick={() => setDay(isoDayOffset(today, 1))}>{t('Tomorrow')}</Button>
                <Input id="task-day" type="date" className="h-11 w-44" min={today} value={day} onChange={e => e.target.value && setDay(e.target.value)} />
              </div>
            </div>
            <div className="flex flex-wrap gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="task-start">{t('Start at (for a crew)')}</Label>
                <Input id="task-start" type="time" className="h-11 w-36" value={start} onChange={e => setStart(e.target.value)} />
              </div>
              <div className="flex min-w-44 flex-col gap-2">
                <Label>{t('Crew lead')}</Label>
                <Select value={leadId} onValueChange={setLeadId}>
                  <SelectTrigger aria-label={t('Crew lead')}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_LEAD}>{t('No crew lead')}</SelectItem>
                    {state.people.map(p => <SelectItem key={p.id} value={p.id}>{t(p.name)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button disabled={!text.trim()} onClick={delegate}>{t('Add task')}</Button>
            {given && <p className="text-sm text-emerald-800">{given}</p>}
          </CardContent>
        </Card>
      )}
    </>
  );
}
