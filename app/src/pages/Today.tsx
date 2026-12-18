import { useState } from 'react';
import { Link } from 'react-router';
import { AlertTriangle, CheckSquare, Image, Satellite, Warehouse } from 'lucide-react';
import Page from '@/components/Page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStore } from '@/storeContext';
import { currentCover, coverChange, isChanging } from '@/lib/analysis';
import type { Alert } from '@/types';

export default function Today() {
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const canAck = me.role !== 'worker';
  const [draft, setDraft] = useState('');
  const openUrgent = state.alerts.filter(a => a.level === 'urgent' && !a.acknowledged);
  const changing = state.blocks.filter(isChanging);
  const myOpenTasks = state.tasks.filter(t => t.ownerId === me.id && !t.done);

  const raise = () => {
    const text = draft.trim();
    if (!text) return;
    const alert: Alert = { id: crypto.randomUUID(), level: 'urgent', text, authorId: me.id, createdAt: new Date().toISOString(), acknowledged: false };
    dispatch({ type: 'alert/add', alert });
    setDraft('');
  };

  return (
    <Page title="Today">
      <Card>
        <CardContent className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">Signed in as (demo)</span>
          <Select value={state.me} onValueChange={id => dispatch({ type: 'me/set', id })}>
            <SelectTrigger className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {state.people.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Satellite className="size-4" /> Satellite (demo)</CardTitle>
          <CardDescription>Newest cloud-free image: {state.newestCloudFree}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm">
          <p className="text-muted-foreground">Blocks changing since the last snapshot</p>
          {changing.length === 0 && <p>None</p>}
          {changing.map(b => (
            <div key={b.id} className="flex items-center justify-between">
              <span>{b.name}: cover {currentCover(b)}%</span>
              <Badge variant="secondary">{coverChange(b)! > 0 ? '+' : ''}{coverChange(b)} pts</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><AlertTriangle className="size-4" /> Urgent alerts</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {openUrgent.length === 0 && <p className="text-sm text-muted-foreground">No open urgent alerts (demo).</p>}
          {openUrgent.map(a => (
            <div key={a.id} className="flex flex-col gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3">
              <Badge variant="destructive" className="w-fit">urgent</Badge>
              <p className="text-sm">{a.text}</p>
              {canAck && (
                <Button size="sm" variant="outline" className="w-fit" onClick={() => dispatch({ type: 'alert/ack', id: a.id })}>
                  Acknowledge
                </Button>
              )}
            </div>
          ))}
          <Input placeholder="Write an urgent note (demo)" value={draft} onChange={e => setDraft(e.target.value)} />
          <Button variant="destructive" onClick={raise}>Send urgent alert</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><CheckSquare className="size-4" /> My checklist today</CardTitle>
          <CardDescription>{myOpenTasks.length} task(s) still open (demo).</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full"><Link to="/checklist">Open checklist</Link></Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Button variant="outline" asChild><Link to="/satellite"><Satellite /> Satellite review</Link></Button>
        <Button variant="outline" asChild><Link to="/farms"><Warehouse /> Farm registry</Link></Button>
        <Button variant="outline" asChild><Link to="/uploads"><Image /> Photos and uploads</Link></Button>
      </div>

      <Dialog open={canAck && openUrgent.length > 0}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Urgent alert</DialogTitle>
            <DialogDescription>{openUrgent[0]?.text ?? ''}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => openUrgent[0] && dispatch({ type: 'alert/ack', id: openUrgent[0].id })}>Acknowledge</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
  );
}
