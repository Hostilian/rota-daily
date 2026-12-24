import BlockMap from '@/components/BlockMap';
import Page from '@/components/Page';
import { Badge } from '@/components/ui/badge';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item';
import { useLang } from '@/i18n';
import { CHANGE_THRESHOLD, coverChange, currentCover, isChanging } from '@/lib/analysis';
import { formatDay } from '@/lib/dates';
import { useStore } from '@/storeContext';

// Green cover from satellite: the map, then each block with its last five images.
export default function Blocks() {
  const { t, locale } = useLang();
  const { state } = useStore();
  return (
    <Page title={t('Blocks from above')} subtitle={t('Newest cloud-free image: {date}', { date: formatDay(state.newestCloudFree, locale) })}>
      <BlockMap />
      <div className="grid gap-3 md:grid-cols-2">
        {state.blocks.map(b => (
          <Item key={b.id} variant="outline" className={isChanging(b) ? 'border-amber-300 bg-amber-50' : ''}>
            <ItemContent>
              <ItemTitle className="text-base">{t(b.name)} <span className="font-normal text-muted-foreground">{b.hectares} ha</span></ItemTitle>
              <ItemDescription>{t('Green cover {pct}%', { pct: currentCover(b)! })}</ItemDescription>
              {isChanging(b) && <Badge variant="outline" className="border-amber-400 text-amber-900">{t('{pts} points since the last image', { pts: coverChange(b)! })}</Badge>}
            </ItemContent>
            <ItemActions className="h-14 items-end gap-1" role="img" aria-label={t('Last five images: {list}', { list: b.cover.map(c => `${c}%`).join(', ') })}>
              {b.cover.map((c, i) => <span key={i} className={`w-4 rounded-t ${i === b.cover.length - 1 ? 'bg-emerald-700' : 'bg-emerald-300'}`} style={{ height: `${c}%` }} />)}
            </ItemActions>
          </Item>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">{t('A block is marked only when it moves {pts} points or more, because smaller moves are within the error of the method. The mark says where the cover changed, not why.', { pts: CHANGE_THRESHOLD })}</p>
    </Page>
  );
}
