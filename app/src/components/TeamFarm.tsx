import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { farm } from '@/farm';
import { useLang } from '@/i18n';
import { phones as listPhones, removePhone, uploadFarm, type Phone } from '@/lib/farmSync';
import { useStore } from '@/storeContext';

// In the team window, for the owner and the coordinator: the farm's own data and the phones in the team.
export default function TeamFarm() {
  const { t, locale } = useLang();
  const { state, sharing } = useStore();
  const owner = sharing.role === 'owner';
  const [note, setNote] = useState<string | null>(null);
  const [list, setList] = useState<Phone[] | null>(null);
  const load = () => { void listPhones().then(setList); };
  useEffect(load, [sharing.code]);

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
        : t('No farm data yet. The app shows example data until the owner loads the farm file.')}</p>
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
      {note && <p className="text-sm text-amber-800">{note}</p>}
      {list && (
        <div className="flex flex-col gap-2 border-t pt-3">
          <p className="font-medium">{t('Phones in the team: {count}', { count: list.length })}</p>
          {list.map(p => (
            <div key={p.phone} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>{name(p.personId)}{p.thisPhone ? ` · ${t('this phone')}` : ''}{p.joined ? ` · ${t('joined {date}', { date: new Date(p.joined).toLocaleDateString(locale) })}` : ''}</span>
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
