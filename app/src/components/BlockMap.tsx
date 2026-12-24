import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { translate, useLang } from '@/i18n';
import { useStore } from '@/storeContext';
import { coverColour, currentCover } from '@/lib/analysis';

// Leaflet (BSD-2-Clause) used directly. Blocks are drawn as plain polygons.
export default function BlockMap() {
  const { t, lang } = useLang();
  const { state } = useStore();
  const mapEl = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mapEl.current;
    if (!el) return undefined;
    const map = L.map(el, { scrollWheelZoom: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    for (const b of state.blocks) {
      const cover = currentCover(b);
      L.polygon(b.polygon, { color: coverColour(cover), fillOpacity: 0.55 })
        .bindPopup(`${translate(lang, b.name)}<br />${translate(lang, 'Cover: {cover}', { cover: cover === null ? translate(lang, 'no snapshot') : `${cover}%` })}`)
        .addTo(map);
    }
    // The page is laid out after this effect runs, so show all blocks once the box has its size.
    const sizeWatch = new ResizeObserver(() => map.invalidateSize().fitBounds(L.latLngBounds(state.blocks.flatMap(b => b.polygon)), { padding: [16, 16] }));
    sizeWatch.observe(el);
    return () => {
      sizeWatch.disconnect();
      map.remove();
    };
  }, [state.blocks, lang]);

  return (
    <div>
      <div ref={mapEl} className="isolate h-72 w-full overflow-hidden rounded-xl border md:h-96" />
      <p className="mt-2 text-xs text-muted-foreground">{t('Block shapes are invented. Green 60%+ · light green 50–59% · amber under 50%')}</p>
    </div>
  );
}
