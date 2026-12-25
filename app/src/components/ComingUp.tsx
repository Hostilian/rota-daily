import { useLang } from '@/i18n';
import { formatDay, isoToday } from '@/lib/dates';
import { lineText, taskLine } from '@/lib/weeklyReport';
import { useStore } from '@/storeContext';

// Tasks given for a later day, so they are on the list from the moment they are given.
export default function ComingUp({ personId }: { personId: string }) {
  const { t, locale } = useLang();
  const { state } = useStore();
  const later = state.tasks.filter(x => x.ownerId === personId && x.date > isoToday()).sort((a, b) => a.date.localeCompare(b.date));
  if (later.length === 0) return null;
  return (
    <div className="mt-2 flex flex-col gap-2 border-t pt-3">
      <p className="text-sm font-medium">{t('Coming up')}</p>
      {later.map(x => (
        <p key={x.id} className="flex justify-between gap-3 text-sm">
          <span>{lineText(taskLine(x), t)}{x.blockId ? `, ${state.blocks.find(b => b.id === x.blockId)!.name}` : ''}</span>
          <span className="shrink-0 text-muted-foreground">{formatDay(x.date, locale)}</span>
        </p>
      ))}
    </div>
  );
}
