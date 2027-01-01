import { useState } from 'react';
import Page from '@/components/Page';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLang } from '@/i18n';
import { formatDay } from '@/lib/dates';
import { firstReached, phenologyStages, SPLIT_MOMENT_TEXT, splitMoment, weeksInFlowerTogether, type BloomStage } from '@/lib/bloom';
import { demoBloom, demoHullSplit, demoStageReminders } from '@/lib/reportTemplates';
import { farm } from '@/farm';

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
  const [name, setName] = useState(demoBloom.blocks[0]?.block ?? '');
  const block = demoBloom.blocks.find(b => b.block === name);
  if (!block) return (
    <Page title={t('Bloom and hull split')}>
      <p className="text-lg font-semibold">{t('No bloom or hull split records for the farm yet.')}</p>
    </Page>
  );
  const together = weeksInFlowerTogether(block, demoBloom.weekStarts);

  return (
    <Page farmData={Boolean(farm?.bloom)} title={t('Bloom and hull split')}>
      {farm?.bloom && <p className="text-sm text-muted-foreground">{t('Season {season} from the farm’s bloom record ({file}), the newest season with visits. This season’s visits are not in the app yet.', { season: farm.bloom.season, file: farm.bloom.file })}</p>}
      {demoHullSplit.length > 0 && <HullSplitCard />}
      <Tabs value={name} onValueChange={setName}>
        <TabsList className="h-11 w-full">
          {demoBloom.blocks.map(b => <TabsTrigger key={b.block} value={b.block} className="flex-1">{t(b.block)}</TabsTrigger>)}
        </TabsList>
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle>{t('Bloom 2027, week by week')}</CardTitle>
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
          {block.rows.length > 1 && (
            <p className="text-sm">
              {together.length
                ? t('All varieties were in flower together in the weeks from {weeks}.', { weeks: together.map(w => formatDay(w, locale)).join(', ') })
                : t('By this table, the varieties were never in flower together.')}
            </p>
          )}
          <div className="flex flex-col gap-2">
            <h2 className="font-semibold">{t('Moments not to miss')}</h2>
            <p className="text-sm text-muted-foreground">{t('Each reminder opens on the day the block reaches the stage. The team and its agronomist write the list.')}</p>
            {demoStageReminders.map(r => {
              const day = firstReached(block, r.stage, demoBloom.weekStarts);
              return (
                <div key={r.stage} className="flex items-center gap-3 text-sm">
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-md font-semibold ${STAGE_TONE[r.stage]}`}>{r.stage}</span>
                  <span className="flex-1">{t(r.text)}</span>
                  <span className="shrink-0 text-muted-foreground">{day ? formatDay(day, locale) : t('not yet')}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </Page>
  );
}

// The next stage of this demo day: a weekly round per block, from the first split hull to the day harvest can start.
function HullSplitCard() {
  const { t, locale } = useLang();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Now: hull split')}</CardTitle>
        <CardDescription>{t('Share of split nuts in each weekly round. 1% is the moment to talk about treatment, 100% means harvest can start.')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col divide-y">
        {demoHullSplit.map(h => {
          const moment = splitMoment(h);
          return (
            <div key={h.block} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="shrink-0 font-medium">{t(h.block)}</span>
                <span className="text-right text-xs tabular-nums text-muted-foreground sm:text-sm">{h.rounds.map(r => `${formatDay(r.date, locale)} ${r.splitPct}%`).join(' · ')}</span>
              </div>
              {moment && <p className="text-sm font-medium text-amber-900">{t(SPLIT_MOMENT_TEXT[moment])}</p>}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
