import { useState } from 'react';
import Page from '@/components/Page';
import { useLang } from '@/i18n';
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
import { isoToday } from '@/lib/dates';
import type { Task } from '@/types';

const NO_BLOCK = 'none';

export default function Checklist() {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const isCoordinator = me.role !== 'worker';
  const workers = state.people.filter(p => p.role === 'worker');
  const [viewId, setViewId] = useState(state.me);
  const [text, setText] = useState('');
  const [blockId, setBlockId] = useState(NO_BLOCK);
  const [ownerId, setOwnerId] = useState(workers[0].id);
  const today = isoToday();
  const shown = state.tasks.filter(t => t.ownerId === viewId && t.date === today);
  const done = shown.filter(t => t.done).length;

  const delegate = () => {
    if (!text.trim()) return;
    const task: Task = {
      id: crypto.randomUUID(),
      text: text.trim(),
      ownerId,
      blockId: blockId === NO_BLOCK ? null : blockId,
      date: today,
      done: false,
      photoIds: [],
    };
    dispatch({ type: 'task/add', task });
    setViewId(ownerId);
    setText('');
  };

  const attach = async (taskId: string, file: File | undefined) => {
    if (!file) return;
    const photoId = crypto.randomUUID();
    await savePhoto(photoId, file);
    dispatch({ type: 'task/photo', id: taskId, photoId });
  };

  return (
    <Page title={t('title.checklist')}>
      <Tabs value={viewId} onValueChange={setViewId}>
        <TabsList className="w-full">
          {state.people.filter(p => p.role !== 'owner').map(p => (
            <TabsTrigger key={p.id} value={p.id} className="flex-1">{p.name.replace(' (demo)', '')}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <p className="text-sm text-muted-foreground">{today} · {done} of {shown.length} done</p>

      {shown.length === 0 && <p className="text-sm text-muted-foreground">No tasks today (demo).</p>}
      {shown.map(t => (
        <Card key={t.id}>
          <CardContent className="flex flex-col gap-3">
            <label className="flex items-start gap-3">
              <Checkbox checked={t.done} onCheckedChange={() => dispatch({ type: 'task/toggle', id: t.id })} className="mt-1" />
              <span className="flex flex-col">
                <span className={t.done ? 'text-muted-foreground line-through' : 'font-medium'}>{t.text}</span>
                <span className="text-sm text-muted-foreground">
                  {t.blockId ? state.blocks.find(b => b.id === t.blockId)?.name : 'Whole farm'}
                </span>
              </span>
            </label>
            {t.photoIds.map(id => <PhotoThumb key={id} photoId={id} />)}
            <Button variant="outline" size="sm" className="w-fit" asChild>
              <label className="cursor-pointer">
                Add photo
                <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={e => attach(t.id, e.target.files?.[0])} />
              </label>
            </Button>
          </CardContent>
        </Card>
      ))}

      {isCoordinator && (
        <Card>
          <CardContent className="flex flex-col gap-4">
            <p className="font-medium">Delegate a task (demo)</p>
            <div className="flex flex-col gap-2">
              <Label htmlFor="task-text">Task</Label>
              <Input id="task-text" value={text} onChange={e => setText(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Person</Label>
              <Select value={ownerId} onValueChange={setOwnerId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {workers.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>Block</Label>
              <Select value={blockId} onValueChange={setBlockId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_BLOCK}>Whole farm</SelectItem>
                  {state.blocks.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={delegate}>Add task</Button>
          </CardContent>
        </Card>
      )}
    </Page>
  );
}
