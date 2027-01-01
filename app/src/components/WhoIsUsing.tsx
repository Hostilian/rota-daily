import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { setLang, useLang, type Lang } from '@/i18n';
import { cleanCode } from '@/lib/sync';
import { useStore } from '@/storeContext';
import { clearPendingLink, pendingLink } from '@/lib/teamLink';
import type { Role } from '@/types';

// The first screens: the language (every phone, one tap), then, on a phone that is not in a team, a way in. There is no
// example farm to look at: a person joins with the invite the owner or coordinator makes (which sets who they are), or the
// farm's owner starts the team.
export const CHOSEN_KEY = 'rota-chosen-v1';
const hasLang = () => { try { return !!localStorage.getItem('rota-daily-lang'); } catch { return true; } };

export function LanguageChoice() {
  const [open, setOpen] = useState(() => !hasLang());
  const pick = (l: Lang) => { setLang(l); setOpen(false); };
  if (!open) return null;
  return (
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
}

export default function JoinScreen() {
  const { t } = useLang();
  const { sharing } = useStore();
  const opening = /[?&]invite=/.test(location.search); // a QR code or invite link is joining right now
  const [invite, setInvite] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ownerCheck, setOwnerCheck] = useState(false);
  const [link] = useState(pendingLink);
  const [step, setStep] = useState<'owner' | 'sure' | 'who'>('owner');

  const join = async () => {
    setBusy(true); setProblem(null);
    const r = await sharing.joinInvite(cleanCode(invite));
    setBusy(false);
    if (r === 'ok') localStorage.setItem(CHOSEN_KEY, 'team');
    else setProblem(t(r === 'busy' ? 'Too many tries. Wait a minute and try again.' : r === 'offline' ? 'Could not reach the server. Check the signal and try again.' : 'That invite is not known or has run out. Ask for a new one.'));
  };
  const start = async () => {
    setBusy(true); setProblem(null);
    try { await sharing.create({ personId: 'owner', role: 'owner' }); localStorage.setItem(CHOSEN_KEY, 'team'); }
    catch { setProblem(t('Could not start a team. Check the signal and try again.')); setOwnerCheck(false); }
    setBusy(false);
  };

  const viaLink = async (role: Role) => {
    if (!link) return;
    setBusy(true); setProblem(null);
    const r = await sharing.joinLink(link.code, link.secret, role);
    setBusy(false);
    if (r === 'ok') { clearPendingLink(); localStorage.setItem(CHOSEN_KEY, 'team'); return; }
    if (r === 'unknown') clearPendingLink();
    setProblem(t(r === 'busy' ? 'Too many tries. Wait a minute and try again.' : r === 'offline' ? 'Could not reach the server. Check the signal and try again.' : 'This link has been replaced or turned off. Ask the owner for the new one.'));
  };

  // The team link: two taps to come in as the owner, or say who else you are.
  if (link && !problem) return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <LanguageChoice />
      <h1 className="text-3xl font-semibold tracking-tight">Rota Única</h1>
      {step === 'who' ? (
        <section className="flex flex-col gap-3">
          <p className="text-xl font-semibold">{t('Then who are you?')}</p>
          <Button className="h-14 text-lg" variant="outline" disabled={busy} onClick={() => void viaLink('coordinator')}>{t('Coordinator')}</Button>
          <Button className="h-14 text-lg" variant="outline" disabled={busy} onClick={() => void viaLink('worker')}>{t('Worker')}</Button>
          <Button variant="ghost" className="self-start" onClick={() => setStep('owner')}>{t('Back')}</Button>
        </section>
      ) : (
        <section className="flex flex-col gap-3">
          <p className="text-xl font-semibold">{step === 'owner' ? t('Are you the farm’s owner?') : t('Are you sure you’re the owner?')}</p>
          <div className="grid grid-cols-2 gap-3">
            <Button className="h-16 text-lg" disabled={busy} onClick={() => (step === 'owner' ? setStep('sure') : void viaLink('owner'))}>{busy ? t('Joining…') : t('Yes')}</Button>
            <Button className="h-16 text-lg" variant="outline" disabled={busy} onClick={() => setStep('who')}>{t('No')}</Button>
          </div>
        </section>
      )}
    </main>
  );

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 p-6">
      <LanguageChoice />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Rota Única</h1>
        <p className="mt-2 text-muted-foreground">{t('The farm’s day, for its own team. Only phones invited by the owner or the coordinator can open it.')}</p>
      </div>
      {opening ? <p className="text-lg font-semibold">{t('Joining your team…')}</p> : (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold">{t('Join your team')}</h2>
            <p className="text-sm text-muted-foreground">{t('Scan the QR code with this phone’s camera, or type the 4-letter invite.')}</p>
            <Label htmlFor="first-invite" className="sr-only">{t('Invite')}</Label>
            <div className="flex gap-2">
              <Input id="first-invite" value={invite} onChange={e => setInvite(e.target.value)} placeholder="ABCD" autoCapitalize="characters" autoComplete="off" className="h-12 font-mono text-lg tracking-widest" onKeyDown={e => { if (e.key === 'Enter' && invite.trim()) void join(); }} />
              <Button className="h-12" onClick={() => void join()} disabled={!invite.trim() || busy}>{busy ? t('Joining…') : t('Join')}</Button>
            </div>
          </section>
          <section className="flex flex-col gap-3 border-t pt-6">
            <h2 className="font-semibold">{t('Starting the app for your farm?')}</h2>
            {!ownerCheck
              ? <Button variant="outline" className="h-12 self-start" onClick={() => setOwnerCheck(true)}>{t('Start a team as the owner')}</Button>
              : (
                <div className="flex flex-col gap-3 rounded-xl border p-4">
                  <p className="font-medium">{t('Are you really the farm’s owner?')}</p>
                  <p className="text-sm text-muted-foreground">{t('The owner loads the farm file and invites everyone else.')}</p>
                  <div className="grid grid-cols-2 gap-3">
                    <Button className="h-12" onClick={() => void start()} disabled={busy}>{busy ? t('Starting…') : t('Yes, I am')}</Button>
                    <Button className="h-12" variant="outline" onClick={() => setOwnerCheck(false)}>{t('Back')}</Button>
                  </div>
                </div>
              )}
          </section>
        </>
      )}
      {problem && <p className="text-sm text-red-700">{problem}</p>}
    </main>
  );
}
