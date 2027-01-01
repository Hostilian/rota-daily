import { useState } from 'react';
import { Copy, RefreshCw, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLang } from '@/i18n';
import { showCode } from '@/lib/sync';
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
  const link = sharing.code ? `${location.origin}${location.pathname}?team=${sharing.code}` : '';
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
  const join = () => {
    setProblem(sharing.join(typed) ? null : t('A team code has 12 letters and numbers.'));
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
            {t('Every phone in the team sees the same tasks, ticks, notes and sprays, within a minute, or at once when the app is opened. Without signal a phone keeps its changes and sends them later.')}
          </DialogDescription>
        </DialogHeader>
        {sharing.code ? (
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-sm text-muted-foreground">{t('Team code')}</p>
              <p className="font-mono text-2xl font-semibold tracking-wider">{showCode(sharing.code)}</p>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="team-link">{t('Send this link to the team, or read them the code')}</Label>
              <div className="flex gap-2">
                <Input id="team-link" readOnly value={link} onFocus={e => e.currentTarget.select()} />
                <Button variant="outline" onClick={copy}><Copy /> {copied ? t('Copied') : t('Copy')}</Button>
              </div>
            </div>
            <p className={`text-sm ${sharing.status === 'failed' || sharing.status === 'gone' ? 'text-red-700' : sharing.status === 'offline' ? 'text-amber-800' : ''}`}>
              {status}{sharing.pending > 0 && ` ${t('{count} changes still to send.', { count: sharing.pending })}`}
            </p>
            <p className="text-sm text-muted-foreground">{t('Anyone with the code can see and change the team’s lists, so keep it within the team.')}</p>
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
              <Label htmlFor="team-code">{t('Or join with a code')}</Label>
              <div className="flex gap-2">
                <Input id="team-code" value={typed} onChange={e => setTyped(e.target.value)} placeholder="ABCD-EFGH-JKLM" autoCapitalize="characters" autoComplete="off" />
                <Button variant="outline" onClick={join} disabled={!typed.trim()}>{t('Join')}</Button>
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
