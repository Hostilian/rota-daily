import { useState } from 'react';
import { Briefcase, ClipboardList, Shovel } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { setLang, useLang, type Lang } from '@/i18n';
import { cleanCode } from '@/lib/sync';
import { useStore } from '@/storeContext';
import type { Role } from '@/types';

// Asked once, the first time the app opens on a phone that is not in a team: who uses it, so the app shows only that
// person's view. It is only a view: on a team phone the invite decides who the person is, and this never asks.
export const CHOSEN_KEY = 'rota-chosen-v1';
export const hasChosen = () => { try { return !!localStorage.getItem(CHOSEN_KEY); } catch { return true; } };
const hasLang = () => { try { return !!localStorage.getItem('rota-daily-lang'); } catch { return true; } };

const CHOICES: { role: Role; personId: string; title: string; line: string; icon: typeof Briefcase }[] = [
  { role: 'owner', personId: 'owner', title: 'Owner', line: 'See the whole farm and approve costs', icon: Briefcase },
  { role: 'coordinator', personId: 'coord', title: 'Coordinator', line: 'Plan the day and give out tasks', icon: ClipboardList },
  { role: 'worker', personId: 'wa', title: 'Worker', line: 'See my tasks for today', icon: Shovel },
];

export default function WhoIsUsing() {
  const { t } = useLang();
  const { dispatch, sharing } = useStore();
  const opening = /[?&]invite=/.test(location.search); // a QR code or invite link is joining a team
  // First the language (every phone, one tap), then who uses it (phones outside a team, one tap).
  const [langOpen, setLangOpen] = useState(() => !hasLang());
  const [open, setOpen] = useState(() => !sharing.code && !opening && !hasChosen());
  const [ownerCheck, setOwnerCheck] = useState(false);
  const [invite, setInvite] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  if (sharing.code && open) setOpen(false);
  const pick = (l: Lang) => { setLang(l); setLangOpen(false); };

  if (langOpen) return (
    <Dialog open>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-center">Português · English</DialogTitle>
          <DialogDescription className="sr-only">Escolha a língua · Choose the language</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Button className="h-20 text-lg" onClick={() => pick('pt')}>Português</Button>
          <Button className="h-20 text-lg" variant="outline" onClick={() => pick('en')}>English</Button>
        </div>
      </DialogContent>
    </Dialog>
  );

  const choose = (personId: string) => {
    dispatch({ type: 'me/set', id: personId });
    localStorage.setItem(CHOSEN_KEY, personId);
    setOpen(false);
  };
  const join = async () => {
    setJoining(true); setProblem(null);
    const r = await sharing.joinInvite(cleanCode(invite));
    setJoining(false);
    if (r === 'ok') { localStorage.setItem(CHOSEN_KEY, 'team'); setOpen(false); }
    else setProblem(t(r === 'busy' ? 'Too many tries. Wait a minute and try again.' : r === 'offline' ? 'Could not reach the server. Check the signal and try again.' : 'That invite is not known or has run out. Ask for a new one.'));
  };

  // A friendly second tap for the owner's view. It is not a lock: on a team, the invite decides who sees what.
  if (open && ownerCheck) return (
    <Dialog open>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{t('Are you really the farm’s owner?')}</DialogTitle>
          <DialogDescription>{t('The owner’s view shows the costs and approvals.')}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Button className="h-16 text-base" onClick={() => choose('owner')}>{t('Yes, I am')}</Button>
          <Button className="h-16 text-base" variant="outline" onClick={() => setOwnerCheck(false)}>{t('Back')}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
  return (
    <Dialog open={open}>
      <DialogContent showCloseButton={false} className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('Who’s using this phone?')}</DialogTitle>
          <DialogDescription>{t('The app then shows what you need. You can change it later in the menu.')}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          {CHOICES.map(c => (
            <Button key={c.role} variant="outline" className="h-auto min-h-14 justify-start gap-3 py-3 text-left" onClick={() => (c.role === 'owner' ? setOwnerCheck(true) : choose(c.personId))}>
              <c.icon className="size-5 shrink-0" />
              <span className="flex flex-col">
                <span className="font-semibold">{t(c.title)}</span>
                <span className="text-sm font-normal whitespace-normal text-muted-foreground">{t(c.line)}</span>
              </span>
            </Button>
          ))}
        </div>
        <div className="flex flex-col gap-2 border-t pt-4">
          <Label htmlFor="first-invite">{t('Joining your farm’s team? Type the 4-letter invite')}</Label>
          <div className="flex gap-2">
            <Input id="first-invite" value={invite} onChange={e => setInvite(e.target.value)} placeholder="ABCD" autoCapitalize="characters" autoComplete="off" className="font-mono text-lg tracking-widest" onKeyDown={e => { if (e.key === 'Enter' && invite.trim()) void join(); }} />
            <Button variant="outline" onClick={() => void join()} disabled={!invite.trim() || joining}>{joining ? t('Joining…') : t('Join')}</Button>
          </div>
          <p className="text-sm text-muted-foreground">{t('Starting a new team is in the menu, under “Share with the team”.')}</p>
          {problem && <p className="text-sm text-red-700">{problem}</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
