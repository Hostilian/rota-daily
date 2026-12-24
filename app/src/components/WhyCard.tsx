import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLang } from '@/i18n';
import { isoToday } from '@/lib/dates';
import { GAP_REASONS, gapKey, gapPct, lastWeek, type WaterSystem } from '@/lib/water';
import { useStore } from '@/storeContext';

// Asks the person who was there why a system got more or less water than planned.
// Too little water needs a second tap: will the missing water be made up?
export default function WhyCard({ system }: { system: WaterSystem }) {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const [reason, setReason] = useState<string | null>(null);
  const gap = gapPct(lastWeek(system));
  const answer = (why: string, makeUp: boolean | null) =>
    dispatch({ type: 'gap/answer', key: gapKey(system, lastWeek(system)), answer: { reason: why, makeUp, authorId: state.me, date: isoToday() } });
  const button = (text: string, onClick: () => void) => (
    <Button key={text} variant="outline" className="h-auto min-h-11 max-w-full whitespace-normal border-amber-300 bg-white text-left" onClick={onClick}>{t(text)}</Button>
  );
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-5">
      <div className="flex gap-3">
        <HelpCircle className="mt-0.5 size-5 shrink-0 text-amber-800" />
        <div>
          <p className="font-semibold">
            {reason
              ? t('Will the missing water be made up?')
              : t(gap < 0 ? '{name} got {pct}% less water than planned last week. Do you know why?' : '{name} got {pct}% more water than planned last week. Do you know why?', { name: t(system.name), pct: Math.abs(gap) })}
          </p>
          <p className="text-sm text-amber-950/70">{reason ? t(reason) : t('Your answer goes straight into the water report.')}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {reason
          ? [button('Yes', () => answer(reason, true)), button('No', () => answer(reason, false))]
          : GAP_REASONS.map(r => button(r, () => (gap < 0 ? setReason(r) : answer(r, null))))}
      </div>
    </section>
  );
}
