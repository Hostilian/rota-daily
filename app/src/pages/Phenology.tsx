import { useState } from 'react';
import Page from '@/components/Page';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLang } from '@/i18n';
import { formatDay } from '@/lib/dates';
import { demoBloom, phenologyStages, type BloomStage } from '@/lib/reportTemplates';

// One green, light to dark, because the stages are an ordered scale. The letter is always printed.
const STAGE_TONE: Record<BloomStage, string> = {
  A: 'bg-emerald-50 text-emerald-950',
  B: 'bg-emerald-100 text-emerald-950',
  C: 'bg-emerald-200 text-emerald-950',
  D: 'bg-emerald-300 text-emerald-950',
  E: 'bg-emerald-400 text-emerald-950',
  F: 'bg-emerald-700 text-white',
  G: 'bg-emerald-800 text-white',
  H: 'bg-emerald-950 text-white',
};

// Bloom week by week, one strip per variety, as in the weekly phenology report's summary table.
export default function Phenology() {
  const { t, locale } = useLang();
  const [name, setName] = useState(demoBloom.blocks[0].block);
  const block = demoBloom.blocks.find(b => b.block === name)!;

  return (
    <Page title={t('Phenology')} subtitle={t('Bloom 2027, week by week')}>
      <Tabs value={name} onValueChange={setName}>
        <TabsList className="h-11 w-full">
          {demoBloom.blocks.map(b => <TabsTrigger key={b.block} value={b.block} className="flex-1">{t(b.block)}</TabsTrigger>)}
        </TabsList>
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle>{t(block.block)}</CardTitle>
          <CardDescription>
            {t('Big letter: the most common stage. Below it: the most behind to the most advanced trees, then open flowers. Team scale {first} to {last}.', { first: phenologyStages[0], last: phenologyStages[phenologyStages.length - 1] })}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {block.rows.map(row => (
            <div key={row.variety} className="flex flex-col gap-2">
              <p className="font-medium">{t(row.variety)}</p>
              <div className="grid grid-cols-6 gap-0.5 text-center tabular-nums sm:gap-1">
                {row.weeks.map((week, i) => (
                  <div key={demoBloom.weekStarts[i]} className="flex min-w-0 flex-col gap-1">
                    <span className="truncate text-[11px] text-muted-foreground">{formatDay(demoBloom.weekStarts[i], locale)}</span>
                    {week ? (
                      <div className={`flex h-20 flex-col items-center justify-center rounded-md ${STAGE_TONE[week.dominant]}`}>
                        <span className="text-xl font-semibold leading-tight">{week.dominant}</span>
                        <span className="text-[11px]">{week.behind}–{week.advanced}</span>
                        <span className="h-4 text-[11px]">{week.flowerPct === null ? '' : `${week.flowerPct}%`}</span>
                      </div>
                    ) : (
                      <div className="flex h-20 items-center justify-center rounded-md border border-dashed text-[11px] text-muted-foreground">{t('no data')}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <p className="border-l-2 border-emerald-300 pl-3 text-sm">{t(block.note)}</p>
        </CardContent>
      </Card>
    </Page>
  );
}
