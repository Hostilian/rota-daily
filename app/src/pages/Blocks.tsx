import { useState } from 'react';
import { Link } from 'react-router';
import { Footprints, TreeDeciduous } from 'lucide-react';
import TestedCard from '@/components/TestedCard';
import BlockMap from '@/components/BlockMap';
import FarmOrchards from '@/components/FarmOrchards';
import { farm } from '@/farm';
import Page from '@/components/Page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item';
import { useLang } from '@/i18n';
import { CHANGE_THRESHOLD, coverChange, currentCover, isChanging } from '@/lib/analysis';
import { formatDay, isoToday } from '@/lib/dates';
import { useStore } from '@/storeContext';

// Green cover from satellite: what changed, the map, then each block with its last five images.
export default function Blocks() {
  if (farm) return <FarmBlocks />;
  return <ExampleBlocks />;
}

function FarmBlocks() {
  const { t } = useLang();
  return <Page title={t('Blocks from above')} farmData><FarmOrchards farm={farm!} /></Page>;
}

function ExampleBlocks() {
  const { t, locale } = useLang();
  const { state, dispatch } = useStore();
  const [focus, setFocus] = useState<string | null>(null);
  const today = isoToday();
  const changed = state.blocks.filter(isChanging);
  const blocks = [...changed, ...state.blocks.filter(b => !isChanging(b))];
  const worker = state.people.find(p => p.role === 'worker')!;
  const walkId = (id: string) => `walk-${id}-${today}`;

  const giveWalk = (blockId: string, name: string) => dispatch({
    type: 'task/add',
    task: { id: walkId(blockId), text: 'Walk {block} and look for the cause on foot', vars: { block: name }, ownerId: worker.id, blockId, date: today, done: false, photoIds: [] },
  });

  return (
    <Page title={t('Blocks from above')} subtitle={state.newestCloudFree ? t('Newest cloud-free image: {date}', { date: formatDay(state.newestCloudFree, locale) }) : undefined}>
      {state.snapshotDates.length > 0 && <section className={`rounded-xl border p-4 ${changed.length ? 'border-amber-300 bg-amber-50' : 'bg-muted/40'}`}>
        <p className="font-semibold">
          {changed.length === 0
            ? t('No block changed since the last image.')
            : t('Changed since the last image: {list}', { list: changed.map(b => t(b.name)).join(', ') })}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{t('A block is marked only when it moves {pts} points or more, because smaller moves are within the error of the method. The mark says where the cover changed, not why.', { pts: CHANGE_THRESHOLD })}</p>
      </section>}

      <BlockMap focus={focus} />

      <div className="grid gap-3 md:grid-cols-2">
        {blocks.map(b => {
          const flagged = isChanging(b);
          const given = state.tasks.some(task => task.id === walkId(b.id));
          return (
            <Item key={b.id} variant="outline" className={`cursor-pointer ${flagged ? 'border-amber-300 bg-amber-50' : ''} ${focus === b.id ? 'ring-2 ring-emerald-700' : ''}`} onClick={() => setFocus(b.id)}>
              <ItemContent>
                <ItemTitle className="text-base">{t(b.name)} <span className="font-normal text-muted-foreground">{b.hectares} ha</span></ItemTitle>
                <ItemDescription>{currentCover(b) == null ? t('no snapshot') : t('Green cover {pct}%', { pct: currentCover(b)! })}</ItemDescription>
                {flagged && <Badge variant="outline" className="border-amber-400 text-amber-900">{t('{pts} points since the last image', { pts: coverChange(b)! })}</Badge>}
                {flagged && (
                  <Button size="sm" className="mt-2 w-fit" disabled={given} onClick={e => { e.stopPropagation(); giveWalk(b.id, b.name); }}>
                    <Footprints /> {given ? t('Walk given to {name}', { name: t(worker.name) }) : t('Give a walk to {name}', { name: t(worker.name) })}
                  </Button>
                )}
              </ItemContent>
              <ItemActions className="flex-col items-end gap-1" role="img" aria-label={t('Last five images: {list}', { list: b.cover.map((c, i) => `${formatDay(state.snapshotDates[i], locale)} ${c}%`).join(', ') })}>
                <div className="flex h-14 items-end gap-1">
                  {b.cover.map((c, i) => <span key={i} title={`${formatDay(state.snapshotDates[i], locale)}: ${c}%`} className={`w-5 rounded-t ${i === b.cover.length - 1 ? (flagged ? 'bg-amber-500' : 'bg-emerald-700') : 'bg-emerald-300'}`} style={{ height: `${c}%` }} />)}
                </div>
                <div className="flex gap-1 text-[10px] tabular-nums text-muted-foreground">
                  {state.snapshotDates.map(d => <span key={d} className="w-5 text-center leading-tight">{Number(d.slice(8))}</span>)}
                </div>
              </ItemActions>
            </Item>
          );
        })}
      </div>
      {/* rota-unica-rd research/sharper-walk-list-2027-01-01 and walk-list results (pass, California only). */}
      <TestedCard
        icon={TreeDeciduous}
        title={t('Walk list for new tree gaps')}
        about={t('The 2% of each block most likely to have lost trees, from the free satellite image')}
        action={t('Walk these squares first when counting dead or missing trees.')}
        tested={t('In 1,659 California nut orchards, walking 2% of the ground found 93% and 84% of large new gaps (200 m² or more), against 48% and 31% without satellite. For all new gaps: 69%, against 6%.')}
        limit={t('California only. Not proven in Portugal: 53 of 55 “cleared” calls from the 2025 aerial photos were wrong, mostly leafless trees in winter, and a fresh test found no clearings to check against.')}
      />
      <p className="text-xs text-muted-foreground">{t('Bars: the last five cloud-free images, day of the month below each. Tap a block to find it on the map.')}</p>
      <Link to="/satellite" className="flex min-h-11 items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 font-medium">
        <span>{t('What the satellite shows, and how it was tested')}</span>
        <span aria-hidden>→</span>
      </Link>
    </Page>
  );
}
