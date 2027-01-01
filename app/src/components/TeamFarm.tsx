import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { farm } from '@/farm';
import { useLang } from '@/i18n';
import { phones as listPhones, removePhone, teamLink, uploadFarm, type Phone } from '@/lib/farmSync';
import { useStore } from '@/storeContext';

// In the team window, for the owner and the coordinator: the farm's own data and the phones in the team.
export default function TeamFarm() {
  const { t, locale } = useLang();
  const { state, sharing } = useStore();
  const owner = sharing.role === 'owner';
  const [note, setNote] = useState<string | null>(null);
  const [list, setList] = useState<Phone[] | null>(null);
  const [link, setLink] = useState<{ on: boolean; url: string | null } | null>(null);
  const [copied, setCopied] = useState(false);
  const load = () => { void listPhones().then(setList); };
  useEffect(load, [sharing.code]);
  useEffect(() => { if (owner) void teamLink('status').then(setLink); }, [owner, sharing.code]);
  const linkDo = async (what: 'new' | 'off') => { setCopied(false); const r = await teamLink(what); if (r) setLink(r); else setNote(t('Could not reach the server. Check the signal and try again.')); };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    let parsed: unknown;
    try { parsed = JSON.parse(await file.text()); } catch { setNote(t('That file is not a farm file.')); return; }
    setNote(t('Loading…'));
    const r = await uploadFarm(parsed);
    setNote(r === 'ok' ? null : r === 'bad' ? t('That file is not a farm file.') : r === 'offline' ? t('Could not reach the server. Check the signal and try again.') : t('Only the owner loads the farm data.'));
  };
  const name = (id: string) => t(state.people.find(p => p.id === id)?.name ?? id);

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3">
      <p className="font-medium">{t('Farm data')}</p>
      <p className="text-sm">{farm
        ? t('The team has the farm’s own data: {count} orchards, from {source}. Only this team’s phones can open it.', { count: farm.orchards.length, source: farm.source })
        : t('No farm data yet. The owner loads the farm file here.')}</p>
      {owner && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <label className="cursor-pointer">
              {farm ? t('Load a newer farm file') : t('Load the farm file')}
              <input type="file" accept=".json,application/json" className="sr-only" onChange={e => void pick(e.target.files?.[0])} />
            </label>
          </Button>
          {farm && <Button variant="ghost" onClick={() => { if (window.confirm(t('Remove the farm data from every phone in the team?'))) void uploadFarm(null); }}>{t('Remove the farm data')}</Button>}
        </div>
      )}
      {owner && link && (
        <div className="flex flex-col gap-2 border-t pt-3">
          <p className="font-medium">{t('Team link')}</p>
          <p className="text-sm text-muted-foreground">{t('One link to send in a message. Whoever opens it answers who they are and joins; it works until you replace it or turn it off. Send it only to people of the farm.')}</p>
          {link.on && link.url && <p className="rounded bg-muted p-2 font-mono text-xs break-all select-all">{link.url}</p>}
          {link.on && !link.url && <p className="text-sm">{t('The link is on, but it was made on another phone. Make a new one to copy it here.')}</p>}
          <div className="flex flex-wrap gap-2">
            {link.on && link.url && <Button variant="outline" onClick={async () => { await navigator.clipboard.writeText(link.url!); setCopied(true); }}>{copied ? t('Copied') : t('Copy the link')}</Button>}
            <Button variant="outline" onClick={() => { if (!link.on || window.confirm(t('Make a new link? The old one stops working; phones already in stay in.'))) void linkDo('new'); }}>{link.on ? t('Replace the link') : t('Make the team link')}</Button>
            {link.on && <Button variant="ghost" onClick={() => { if (window.confirm(t('Turn the team link off? Phones already in stay in.'))) void linkDo('off'); }}>{t('Turn the link off')}</Button>}
          </div>
        </div>
      )}
      {note && <p className="text-sm text-amber-800">{note}</p>}
      {list && (
        <div className="flex flex-col gap-2 border-t pt-3">
          <p className="font-medium">{t('Phones in the team: {count}', { count: list.length })}</p>
          {list.map(p => (
            <div key={p.phone} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>{p.viaLink ? `${t(p.role === 'owner' ? 'Owner' : p.role === 'coordinator' ? 'Coordinator' : 'Worker')} · ${t('joined with the team link')}` : name(p.personId)}{p.thisPhone ? ` · ${t('this phone')}` : ''}{p.joined ? ` · ${t('joined {date}', { date: new Date(p.joined).toLocaleDateString(locale) })}` : ''}</span>
              {owner && !p.thisPhone && (
                <Button size="sm" variant="outline" onClick={async () => {
                  if (!window.confirm(t('Take this phone out of the team? It can no longer open the team or the farm data.'))) return;
                  if (await removePhone(p.phone)) load(); else setNote(t('Could not reach the server. Check the signal and try again.'));
                }}>{t('Take out')}</Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
