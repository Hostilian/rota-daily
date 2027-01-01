import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';
import { isoToday } from '@/lib/dates';
import { demoDevices, demoWater } from '@/lib/reportTemplates';
import { isSilent } from '@/lib/devices';
import { isOffPlan, isUnexplained } from '@/lib/water';
import { isOpen, isStuck } from '@/lib/works';
import { useStore } from '@/storeContext';

// Three numbers for the owner. Layout from the shadcn/ui dashboard-01 block (section-cards).
export default function OwnerNumbers() {
  const { t } = useLang();
  const { state } = useStore();
  const off = demoWater.systems.filter(isOffPlan).length;
  const unexplained = demoWater.systems.filter(s => isUnexplained(s, state.gapAnswers)).length;
  const open = state.works.filter(isOpen);
  const stuck = open.filter(w => isStuck(w, isoToday())).length;
  const reporting = demoDevices.filter(d => !isSilent(d)).length;
  const numbers = [
    demoWater.systems.length > 0 && { title: t('Water systems off plan'), value: `${off} / ${demoWater.systems.length}`, foot: t('Without a known reason: {count}', { count: unexplained }) },
    { title: t('Long jobs stuck'), value: `${stuck} / ${open.length}`, foot: t('No progress for two weeks or more') },
    demoDevices.length > 0 && { title: t('Meters and probes reporting'), value: `${reporting} / ${demoDevices.length}`, foot: t('A silent meter makes the report wrong') },
  ].filter(n => n !== false);
  return (
    <div className="grid gap-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs sm:grid-cols-3">
      {numbers.map(n => (
        <Card key={n.title} className="gap-3 py-5">
          <CardHeader>
            <CardDescription>{n.title}</CardDescription>
            <CardTitle className="text-3xl font-semibold tabular-nums">{n.value}</CardTitle>
          </CardHeader>
          <CardFooter className="text-sm text-muted-foreground">{n.foot}</CardFooter>
        </Card>
      ))}
    </div>
  );
}
