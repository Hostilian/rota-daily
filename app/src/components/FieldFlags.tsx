import { ScanSearch, Sprout } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';

// Research results from rota-unica-rd (satellite weak spots, PR 1042, 1047, 1048). The block and flags are example data, not a farm map.
export default function FieldFlags() {
  const { t } = useLang();
  const soilFlags = [
    { name: t('Lime needed (pH below 6)'), score: t('AUC 0.91 (1 is perfect). Passes.') },
    { name: t('Heavy clay (over 35%)'), score: t('AUC 0.81. Passes.') },
    { name: t('Low carbon (under 10 g/kg)'), score: t('AUC 0.82. Passes.') },
    { name: t('Low potassium (under 80 mg/kg)'), score: t('AUC 0.83. Passes.') },
    { name: t('Low phosphorus (under 7 mg/kg)'), score: t('AUC 0.81. Passes, close to the line.') },
  ];
  return (
    <section className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg"><ScanSearch className="size-5 text-sky-700" /> {t('New weak spots this summer')}</CardTitle>
          <CardDescription>{t('Example from demo block 3, from the free satellite image')}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="font-medium">{t('Walk the flagged squares first. Look for the cause on foot.')}</p>
          <div className="rounded-lg bg-sky-50 p-4 text-sm text-sky-950">
            <h3 className="mb-1 font-semibold">{t('Tested')}</h3>
            <p>{t('Caught 62% of new weak spots in California orchards with satellite, against 25% without (73 orchards). Caught 53% in Alentejo (91 orchards), against 19% without. Caught 66% in vineyards, against 25% without (93 fields, tracks masked).')}</p>
          </div>
          <p className="text-sm text-muted-foreground">{t('It shows where to look, not why. Dead trees, thin soil, a blocked pipe and disease look alike.')}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg"><Sprout className="size-5 text-emerald-700" /> {t('Soil flags from satellite and climate')}</CardTitle>
          <CardDescription>{t('Example flags for demo block 3, not a soil test')}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ul className="flex flex-col divide-y">
            {soilFlags.map(f => (
              <li key={f.name} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                <span className="font-medium">{f.name}</span>
                <span className="text-sm text-muted-foreground">{f.score}</span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">{t('Use these to choose where to sample first. A lab test decides. Tested on public EU soil samples (LUCAS 2018). The phosphorus and potassium cut-offs assume Spanish loamy-soil guidance.')}</p>
        </CardContent>
      </Card>
    </section>
  );
}
