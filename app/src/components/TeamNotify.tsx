import { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLang } from '@/i18n';
import { useStore } from '@/storeContext';

// Phone notifications for a team: an urgent alert from someone else, or a new task for the person using this phone.
// The phone asks the browser for permission, then tells the team's server where to send. Nothing is sent to a phone
// that has not switched this on.
const KEY = 'rota-push-v1';
type Saved = { code: string };

const supported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

function toKey(base64url: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

// The phone's member key, kept with the team (see store.tsx), so the server knows whose phone this is.
function memberHeader(): Record<string, string> {
  try { const k = (JSON.parse(localStorage.getItem('rota-team-v1') ?? 'null') as { key?: string } | null)?.key; return k ? { 'x-member-key': k } : {}; } catch { return {}; }
}

async function tellServer(code: string, subscription: PushSubscription, personId: string, lang: string, off = false) {
  const r = await fetch(`/api/team/${code}/push`, {
    method: 'POST', headers: { 'content-type': 'application/json', ...memberHeader() },
    body: JSON.stringify({ subscription: subscription.toJSON(), personId, lang, off }),
  });
  if (!r.ok) throw new Error(String(r.status));
}

export default function TeamNotify({ code }: { code: string }) {
  const { t, lang } = useLang();
  const { state } = useStore();
  const [on, setOn] = useState(() => { try { return (JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null)?.code === code; } catch { return false; } });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Whoever is using the phone, and the language, go with the subscription, so a new task reaches the right person.
  useEffect(() => {
    if (!on || !supported()) return;
    void (async () => {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) await tellServer(code, sub, state.me, lang).catch(() => undefined);
    })();
  }, [on, code, state.me, lang]);

  if (!supported()) {
    return <p className="text-sm text-muted-foreground">{t('This browser cannot show notifications. On an iPhone, add the app to the home screen first, then open it from there.')}</p>;
  }

  const switchOn = async () => {
    setBusy(true); setProblem(null);
    try {
      if ((await Notification.requestPermission()) !== 'granted') { setProblem(t('Notifications are blocked for this app. Allow them in the phone’s settings, then try again.')); return; }
      const keyReply = await fetch('/api/push/key', { method: 'POST' });
      if (!keyReply.ok) throw new Error(String(keyReply.status));
      const { publicKey } = await keyReply.json() as { publicKey: string };
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(publicKey) });
      await tellServer(code, sub, state.me, lang);
      localStorage.setItem(KEY, JSON.stringify({ code } satisfies Saved));
      setOn(true);
    } catch {
      setProblem(t('Could not switch on notifications. Check the signal and try again.'));
    } finally { setBusy(false); }
  };

  const switchOff = async () => {
    setBusy(true); setProblem(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) { await tellServer(code, sub, state.me, lang, true).catch(() => undefined); await sub.unsubscribe(); }
    } finally {
      localStorage.removeItem(KEY);
      setOn(false); setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm">{on
        ? t('Notifications are on: this phone hears about urgent alerts from the team and new tasks for the person using it.')
        : t('Switch on notifications to hear about urgent alerts from the team and new tasks for you, even when the app is closed.')}</p>
      <div>
        {on
          ? <Button variant="outline" onClick={switchOff} disabled={busy}><BellOff /> {t('Switch off notifications')}</Button>
          : <Button variant="outline" onClick={switchOn} disabled={busy}><Bell /> {t('Switch on notifications')}</Button>}
      </div>
      {problem && <p className="text-sm text-red-700">{problem}</p>}
    </div>
  );
}
