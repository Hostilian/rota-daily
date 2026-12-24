import { useLang } from '@/i18n';
import { gapPct, WATER_GAP_PCT, type WaterWeek } from '@/lib/water';

// How far one week was from its plan. Words and an arrow carry the meaning, not only the colour.
export default function WaterGap({ week }: { week: WaterWeek }) {
  const { t } = useLang();
  const gap = gapPct(week);
  if (Math.abs(gap) < WATER_GAP_PCT) return <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">✓ {t('on plan')}</span>;
  return (
    <span className="whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
      {gap < 0 ? `▼ ${t('{pct}% under', { pct: -gap })}` : `▲ ${t('{pct}% over', { pct: gap })}`}
    </span>
  );
}
