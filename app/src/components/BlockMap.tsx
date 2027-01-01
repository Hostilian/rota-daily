import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { translate, useLang } from '@/i18n';
import { useStore } from '@/storeContext';
import { coverColour, currentCover } from '@/lib/analysis';

// Leaflet (BSD-2-Clause) used directly. Blocks are drawn as plain polygons, each named on the map.
export default function BlockMap({ focus = null }: { focus?: string | null }) {
  const { t, lang } = useLang();
  const { state } = useStore();
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const el = mapEl.current;
    if (!el) return undefined;
    const map = L.map(el, { scrollWheelZoom: true });
    mapRef.current = map;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    for (const b of state.blocks) {
      const cover = currentCover(b);
      const name = translate(lang, b.name);
      L.polygon(b.polygon, { color: coverColour(cover), fillOpacity: 0.55 })
        .bindTooltip(`${name} · ${cover === null ? translate(lang, 'no snapshot') : `${cover}%`}`, { permanent: true, direction: 'center' })
        .addTo(map);
    }
    // The page is laid out after this effect runs, so show all blocks once the box has its size.
    const sizeWatch = new ResizeObserver(() => map.invalidateSize().fitBounds(L.latLngBounds(state.blocks.flatMap(b => b.polygon)), { padding: [16, 16] }));
    sizeWatch.observe(el);
    return () => {
      sizeWatch.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [state.blocks, lang]);

  useEffect(() => {
    const block = state.blocks.find(b => b.id === focus);
    if (block && mapRef.current) mapRef.current.flyToBounds(L.latLngBounds(block.polygon), { padding: [40, 40], duration: 0.6 });
  }, [focus, state.blocks]);

  return (
    <div>
      <div ref={mapEl} className="isolate h-72 w-full overflow-hidden rounded-xl border md:h-96" />
      <p className="mt-2 text-xs text-muted-foreground">{t('Green 60%+ · light green 50–59% · amber under 50%')}</p>
    </div>
  );
}
