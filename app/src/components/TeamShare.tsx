import { useMemo, useState } from 'react';
import { Copy, RefreshCw, UserPlus, Users } from 'lucide-react';
import { renderSVG } from 'uqr';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { seedState } from '@/data';
import { useLang } from '@/i18n';
import { isLead, mayInvite } from '@/lib/roles';
import { cleanCode, isCode, showCode } from '@/lib/sync';
import { INVITE_LENGTH } from '@/lib/teamCode';
import { useStore } from '@/storeContext';
import type { Role } from '@/types';
import TeamNotify from './TeamNotify';
import TeamFarm from './TeamFarm';

const ROLE_NAME: Record<Role, string> = { owner: 'Owner', coordinator: 'Coordinator', worker: 'Worker' };
const NEW = '__new';
const EXAMPLE_TASKS = new Set(seedState().tasks.map(x => x.id));

// Sharing between phones. The phone that starts a team is the person chosen on it; the owner or coordinator then adds
// each person with a QR code or a 4-letter invite, and that phone becomes that person for good.
export default function TeamShare() {
  const { t, locale } = useLang();
  const { state, dispatch, sharing } = useStore();
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [invite, setInvite] = useState<{ code: string; expires: string; name: string } | null>(null);
  const [inviting, setInviting] = useState(false);
  const [joining, setJoining] = useState(false);
  const [who, setWho] = useState<string>('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<Role>('worker');
  const time = (iso: string) => new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  const me = state.people.find(p => p.id === (sharing.person ?? state.me));
  const oldTeam = !!sharing.code && !sharing.role; // started before phones had their own key
  const link = invite ? `${location.origin}${location.pathname}?invite=${invite.code}`
    : oldTeam ? `${location.origin}${location.pathname}?team=${sharing.code}` : '';
  // The QR code holds a link with the invite, so scanning it joins without typing anything.
  const qr = useMemo(() => (link ? renderSVG(link, { border: 1, pixelSize: 4 }) : ''), [link]);
  const invitable = sharing.role ? state.people.filter(p => p.id !== sharing.person && mayInvite(sharing.role!, p.role)) : [];

  const status = {
    off: '',
    syncing: t('Syncing…'),
    ok: sharing.lastOk ? t('Up to date at {time}', { time: time(sharing.lastOk) }) : t('Up to date'),
    offline: t('No signal. Changes stay on this phone and go when it is back.'),
    failed: t('The server did not answer. Changes stay on this phone and the app tries again.'),
    gone: t('The server does not know this phone in this team. Ask the owner or coordinator for a new invite.'),
  }[sharing.status];

  const start = async () => {
    setStarting(true);
    setProblem(null);
    try { await sharing.create(); } catch { setProblem(t('Could not start a team. Check the signal and try again.')); }
    setStarting(false);
  };
  const join = async () => {
    setProblem(null);
    const c = cleanCode(typed.includes('team=') ? typed.split('team=')[1] : typed.includes('invite=') ? typed.split('invite=')[1] : typed);
    if (isCode(c)) { sharing.join(c); return; }
    if (c.length !== INVITE_LENGTH) { setProblem(t('Type the 4-letter invite from a phone already in the team.')); return; }
    setJoining(true);
    const r = await sharing.joinInvite(c);
    if (r === 'busy') setProblem(t('Too many tries. Wait a minute and try again.'));
    else if (r === 'unknown') setProblem(t('That invite is not known or has run out. Ask for a new one.'));
    else if (r === 'offline') setProblem(t('Could not reach the server. Check the signal and try again.'));
    setJoining(false);
  };
  // Someone new is added to the team's people first, then invited as that person.
  const makeInvite = async () => {
    setProblem(null);
    let person = state.people.find(p => p.id === who);
    if (who === NEW) {
      if (!newName.trim()) { setProblem(t('Write the new person’s name.')); return; }
      person = { id: `p-${crypto.randomUUID().slice(0, 8)}`, name: newName.trim(), role: newRole };
      dispatch({ type: 'person/add', person });
    }
    if (!person) { setProblem(t('Choose who the invite is for.')); return; }
    setInviting(true);
    try {
      const j = await sharing.invite({ personId: person.id, role: person.role });
      setInvite({ ...j, name: person.name });
      setNewName('');
    } catch { setProblem(t('Could not make an invite. Check the signal and try again.')); }
    setInviting(false);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the link is on screen to copy by hand */ }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="justify-start group-data-[collapsible=icon]:hidden">
          <Users /> {sharing.code ? t('Team {code}', { code: showCode(sharing.code).slice(0, 4) + '…' }) : t('Share with the team')}
          {sharing.code && sharing.pending > 0 && <span className="ml-auto rounded bg-amber-100 px-1.5 text-xs text-amber-900">{sharing.pending}</span>}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('Share with the team')}</DialogTitle>
          <DialogDescription>
            {t('Every phone in the team sees the same tasks, ticks, notes and sprays, within two minutes, or at once when the app is opened. Without signal a phone keeps its changes and sends them later.')}
          </DialogDescription>
        </DialogHeader>
        {sharing.code ? (
          <div className="flex flex-col gap-4">
            {sharing.role && me && (
              <p className="text-sm">{t('This phone is {name} ({role}).', { name: t(me.name), role: t(ROLE_NAME[sharing.role]) })}</p>
            )}
            {sharing.role && isLead(sharing.role) && (
              <div className="flex flex-col gap-2 rounded-lg border p-3">
                <p className="text-sm font-medium">{t('Add someone to the team')}</p>
                <Select value={who} onValueChange={v => { setWho(v); setInvite(null); }}>
                  <SelectTrigger className="w-full" aria-label={t('Who is the invite for?')}><SelectValue placeholder={t('Who is the invite for?')} /></SelectTrigger>
                  <SelectContent>
                    {invitable.map(p => <SelectItem key={p.id} value={p.id}>{t(p.name)} · {t(ROLE_NAME[p.role])}</SelectItem>)}
                    <SelectItem value={NEW}>{t('Someone new…')}</SelectItem>
                  </SelectContent>
                </Select>
                {who === NEW && (
                  <div className="flex gap-2">
                    <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder={t('Name')} aria-label={t('Name')} maxLength={60} />
                    <Select value={newRole} onValueChange={v => setNewRole(v as Role)}>
                      <SelectTrigger className="w-40" aria-label={t('Role')}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {(['worker', 'coordinator', 'owner'] as Role[]).filter(r => mayInvite(sharing.role!, r)).map(r => <SelectItem key={r} value={r}>{t(ROLE_NAME[r])}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {!invite && <Button className="self-start" onClick={() => void makeInvite()} disabled={inviting || !who}><UserPlus /> {inviting ? t('Making…') : t('Make an invite')}</Button>}
                {invite && (
                  <div className="flex flex-col gap-2">
                    <p className="text-sm">{t('For {name}: scan this with the phone camera, or type the invite in “Join”.', { name: t(invite.name) })}</p>
                    <div className="self-start rounded-md border bg-white p-2 [&_svg]:size-44" aria-label={t('QR code to join the team')} dangerouslySetInnerHTML={{ __html: qr }} />
                    <p><span className="font-mono text-3xl font-semibold tracking-widest">{invite.code}</span> <span className="text-sm text-muted-foreground">{t('(works once, until {time})', { time: time(invite.expires) })}</span></p>
                    <div className="flex gap-2">
                      <Input readOnly value={link} onFocus={e => e.currentTarget.select()} aria-label={t('Or send them this link')} />
                      <Button variant="outline" onClick={copy}><Copy /> {copied ? t('Copied') : t('Copy')}</Button>
                    </div>
                    <Button variant="ghost" className="self-start" onClick={() => { setInvite(null); setWho(''); }}>{t('Add someone else')}</Button>
                  </div>
                )}
              </div>
            )}
            {sharing.role && isLead(sharing.role) && <TeamFarm />}
            {sharing.role === 'owner' && state.tasks.some(x => EXAMPLE_TASKS.has(x.id)) && (
              <div className="flex flex-col gap-2 rounded-lg border p-3">
                <p className="text-sm">{t('The team still has the example tasks, alerts, jobs and reports. Clear them to start with your own. Blocks, products and machines stay until you change them.')}</p>
                <Button variant="outline" className="self-start" onClick={() => { if (window.confirm(t('Clear the example tasks, alerts, jobs and reports for the whole team?'))) dispatch({ type: 'team/fresh' }); }}>{t('Clear the example lists')}</Button>
              </div>
            )}
            {oldTeam && (
              <div className="flex flex-col gap-2">
                <p className="text-sm">{t('This team was started before each phone had its own key, so anyone with its link can act as anyone. Start a new team to tie each phone to its person.')}</p>
                <div className="self-start rounded-md border bg-white p-2 [&_svg]:size-44" aria-label={t('QR code to join the team')} dangerouslySetInnerHTML={{ __html: qr }} />
              </div>
            )}
            <p className={`text-sm ${sharing.status === 'failed' || sharing.status === 'gone' ? 'text-red-700' : sharing.status === 'offline' ? 'text-amber-800' : ''}`}>
              {status}{sharing.pending > 0 && ` ${t('{count} changes still to send.', { count: sharing.pending })}`}
            </p>
            {sharing.refused > 0 && <p className="text-sm text-amber-800">{t('Changes this phone’s person may not make were not kept: {count}.', { count: sharing.refused })}</p>}
            <TeamNotify code={sharing.code} />
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void sharing.syncNow()} disabled={sharing.status === 'syncing'}><RefreshCw /> {t('Sync now')}</Button>
              <Button variant="ghost" onClick={sharing.leave}>{t('Stop sharing on this phone')}</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-sm">{t('Starting a team makes this phone {name} ({role}). Choose who you are first, under “Who’s using this phone”.', { name: me ? t(me.name) : '', role: me ? t(ROLE_NAME[me.role]) : '' })}</p>
            <Button onClick={start} disabled={starting}>{starting ? t('Starting…') : t('Start a team')}</Button>
            <div className="flex flex-col gap-2">
              <Label htmlFor="team-code">{t('Or join with the 4-letter invite from a phone in the team')}</Label>
              <div className="flex gap-2">
                <Input id="team-code" value={typed} onChange={e => setTyped(e.target.value)} placeholder="ABCD" autoCapitalize="characters" autoComplete="off" className="font-mono text-lg tracking-widest" onKeyDown={e => { if (e.key === 'Enter' && typed.trim()) void join(); }} />
                <Button variant="outline" onClick={() => void join()} disabled={!typed.trim() || joining}>{joining ? t('Joining…') : t('Join')}</Button>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">{t('A new team starts from the example data. The team’s changes are kept on the app’s server, and only phones with an invite can read them.')}</p>
          </div>
        )}
        {problem && <p className="text-sm text-red-700">{problem}</p>}
      </DialogContent>
    </Dialog>
  );
}
