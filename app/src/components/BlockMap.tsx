import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { translate, useLang } from '@/i18n';
import { useStore } from '@/storeContext';
import { coverColour, currentCover } from '@/lib/analysis';
import type { LatLng } from '@/types';

// Leaflet (BSD-2-Clause) used directly. Blocks are drawn as plain polygons, each named on the map.
export type Shape = { id: string; name: string; polygon: LatLng[]; cover: number | null };

// Shapes default to the example blocks; a private build passes the farm's own orchard outlines.
export default function BlockMap({ focus = null, shapes }: { focus?: string | null; shapes?: Shape[] }) {
  const { t, lang } = useLang();
  const { state } = useStore();
  const blocks: Shape[] = useMemo(() => shapes ?? state.blocks.map(b => ({ id: b.id, name: b.name, polygon: b.polygon, cover: currentCover(b) })), [shapes, state.blocks]);
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const el = mapEl.current;
    if (!el || !blocks.length) return undefined;
    const map = L.map(el, { scrollWheelZoom: true });
    mapRef.current = map;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    for (const b of blocks) {
      const cover = b.cover;
      const name = shapes ? b.name : translate(lang, b.name);
      L.polygon(b.polygon, { color: shapes ? '#047857' : coverColour(cover), fillOpacity: shapes ? 0.25 : 0.55 })
        // Farm outlines spread over several farms, so their names show on hover or tap instead of all at once.
        .bindTooltip(shapes ? name : `${name} · ${cover === null ? translate(lang, 'no snapshot') : `${cover}%`}`, { permanent: !shapes, direction: 'center' })
        .addTo(map);
    }
    // Set a view at once, so a tap on a block can fly there even before layout; fit again once the box has its size.
    const all = L.latLngBounds(blocks.flatMap(b => b.polygon));
    map.fitBounds(all, { padding: [16, 16] });
    const sizeWatch = new ResizeObserver(() => map.invalidateSize().fitBounds(all, { padding: [16, 16] }));
    sizeWatch.observe(el);
    return () => {
      sizeWatch.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [blocks, lang, shapes]);

  useEffect(() => {
    const block = blocks.find(b => b.id === focus);
    if (block && mapRef.current) mapRef.current.flyToBounds(L.latLngBounds(block.polygon), { padding: [40, 40], duration: 0.6 });
  }, [focus, blocks]);

  if (!blocks.length) return <p className="text-sm text-muted-foreground">{t('No orchards on the map yet. The owner loads the farm file.')}</p>;
  return (
    <div>
      <div ref={mapEl} className="isolate h-72 w-full overflow-hidden rounded-xl border md:h-96" />
      {!shapes && <p className="mt-2 text-xs text-muted-foreground">{t('Green 60%+ · light green 50–59% · amber under 50%')}</p>}
    </div>
  );
}
