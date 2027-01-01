import { useMemo, useState } from 'react';
import { Copy, RefreshCw, UserPlus, Users } from 'lucide-react';
import { renderSVG } from 'uqr';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLang } from '@/i18n';
import { cleanCode, isCode, showCode } from '@/lib/sync';
import { INVITE_LENGTH } from '@/lib/teamCode';
import { useStore } from '@/storeContext';
import TeamNotify from './TeamNotify';

// Sharing between phones: start a team, join one with its code or link, see how the last sync went, or leave.
export default function TeamShare() {
  const { t, locale } = useLang();
  const { sharing } = useStore();
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [invite, setInvite] = useState<{ code: string; expires: string } | null>(null);
  const [inviting, setInviting] = useState(false);
  const [joining, setJoining] = useState(false);
  const link = sharing.code ? `${location.origin}${location.pathname}?team=${sharing.code}` : '';
  // The QR code holds the link with the long team code, so scanning it joins without typing anything.
  const qr = useMemo(() => (link ? renderSVG(link, { border: 1, pixelSize: 4 }) : ''), [link]);
  const time = (iso: string) => new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

  const status = {
    off: '',
    syncing: t('Syncing…'),
    ok: sharing.lastOk ? t('Up to date at {time}', { time: time(sharing.lastOk) }) : t('Up to date'),
    offline: t('No signal. Changes stay on this phone and go when it is back.'),
    failed: t('The server did not answer. Changes stay on this phone and the app tries again.'),
    gone: t('The server does not know this team code. Check the code or start a new team.'),
  }[sharing.status];

  const start = async () => {
    setStarting(true);
    setProblem(null);
    try { await sharing.create(); } catch { setProblem(t('Could not start a team. Check the signal and try again.')); }
    setStarting(false);
  };
  // A short invite is swapped on the server for the team code; the long code or the link also work.
  const join = async () => {
    setProblem(null);
    const c = cleanCode(typed.includes('team=') ? typed.split('team=')[1] : typed);
    if (isCode(c)) { sharing.join(c); return; }
    if (c.length !== INVITE_LENGTH) { setProblem(t('Type the 4-letter invite from a phone already in the team.')); return; }
    setJoining(true);
    try {
      const r = await fetch(`/api/invite/${c}`, { method: 'POST' });
      if (r.status === 429) setProblem(t('Too many tries. Wait a minute and try again.'));
      else if (!r.ok) setProblem(t('That invite is not known or has run out. Ask for a new one.'));
      else sharing.join((await r.json() as { code: string }).code);
    } catch { setProblem(t('Could not reach the server. Check the signal and try again.')); }
    setJoining(false);
  };
  const makeInvite = async () => {
    if (!sharing.code) return;
    setInviting(true); setProblem(null);
    try {
      const r = await fetch(`/api/team/${sharing.code}/invite`, { method: 'POST' });
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json() as { invite: string; expires: string };
      setInvite({ code: j.invite, expires: j.expires });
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('Share with the team')}</DialogTitle>
          <DialogDescription>
            {t('Every phone in the team sees the same tasks, ticks, notes and sprays, within two minutes, or at once when the app is opened. Without signal a phone keeps its changes and sends them later.')}
          </DialogDescription>
        </DialogHeader>
        {sharing.code ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">{t('Add someone: they scan this with their phone camera')}</p>
              <div className="self-start rounded-md border bg-white p-2 [&_svg]:size-44" aria-label={t('QR code to join the team')} dangerouslySetInnerHTML={{ __html: qr }} />
              {invite ? (
                <p className="text-sm">{t('Or they type this invite in “Join”:')} <span className="ml-1 font-mono text-2xl font-semibold tracking-widest">{invite.code}</span> <span className="text-muted-foreground">{t('(works once, until {time})', { time: time(invite.expires) })}</span></p>
              ) : (
                <Button variant="outline" className="self-start" onClick={makeInvite} disabled={inviting}><UserPlus /> {t('Make a 4-letter invite instead')}</Button>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="team-link">{t('Or send them this link')}</Label>
              <div className="flex gap-2">
                <Input id="team-link" readOnly value={link} onFocus={e => e.currentTarget.select()} />
                <Button variant="outline" onClick={copy}><Copy /> {copied ? t('Copied') : t('Copy')}</Button>
              </div>
            </div>
            <p className={`text-sm ${sharing.status === 'failed' || sharing.status === 'gone' ? 'text-red-700' : sharing.status === 'offline' ? 'text-amber-800' : ''}`}>
              {status}{sharing.pending > 0 && ` ${t('{count} changes still to send.', { count: sharing.pending })}`}
            </p>
            <p className="text-sm text-muted-foreground">{t('Anyone with the link or QR code can see and change the team’s lists, so keep them within the team. Team code: {code}', { code: showCode(sharing.code) })}</p>
            <TeamNotify code={sharing.code} />
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void sharing.syncNow()} disabled={sharing.status === 'syncing'}><RefreshCw /> {t('Sync now')}</Button>
              <Button variant="ghost" onClick={sharing.leave}>{t('Stop sharing on this phone')}</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <Button onClick={start} disabled={starting}>{starting ? t('Starting…') : t('Start a team')}</Button>
            <div className="flex flex-col gap-2">
              <Label htmlFor="team-code">{t('Or join with the 4-letter invite from a phone in the team')}</Label>
              <div className="flex gap-2">
                <Input id="team-code" value={typed} onChange={e => setTyped(e.target.value)} placeholder="ABCD" autoCapitalize="characters" autoComplete="off" className="font-mono text-lg tracking-widest" onKeyDown={e => { if (e.key === 'Enter' && typed.trim()) void join(); }} />
                <Button variant="outline" onClick={() => void join()} disabled={!typed.trim() || joining}>{joining ? t('Joining…') : t('Join')}</Button>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">{t('A new team starts from the example data. The team’s changes are kept on the app’s server, and anyone with the code can see them.')}</p>
          </div>
        )}
        {problem && <p className="text-sm text-red-700">{problem}</p>}
      </DialogContent>
    </Dialog>
  );
}
