import { useEffect, useRef } from 'react';
import L from 'leaflet';
import Page from '@/components/Page';
import { useLang } from '@/i18n';
import { Card, CardContent } from '@/components/ui/card';
import { useStore } from '@/storeContext';
import { coverColour, currentCover } from '@/lib/analysis';
import { demoCentre } from '@/data';

// Leaflet (BSD-2-Clause) used directly. Blocks are drawn as plain polygons.
export default function MapPage() {
  const { t } = useLang();
  const { state } = useStore();
  const mapEl = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = mapEl.current;
    if (!el) return undefined;
    const map = L.map(el, { scrollWheelZoom: true }).setView(demoCentre, 14);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    for (const b of state.blocks) {
      const cover = currentCover(b);
      L.polygon(b.polygon, { color: coverColour(cover), fillOpacity: 0.55 })
        .bindPopup(`${b.name}<br />Cover: ${cover ?? 'no snapshot'}${cover === null ? '' : '%'}<br />Stage: ${b.stage} (demo)`)
        .addTo(map);
    }
    // The page is laid out after this effect runs, so re-measure when the box gets its size.
    const sizeWatch = new ResizeObserver(() => map.invalidateSize());
    sizeWatch.observe(el);
    return () => {
      sizeWatch.disconnect();
      map.remove();
    };
  }, [state.blocks]);

  return (
    <Page title={t('title.map')}>
      <p className="text-sm text-muted-foreground">Block shapes are invented (demo). Colour shows green cover from the newest snapshot.</p>
      <Card>
        <CardContent className="p-2">
          <div ref={mapEl} className="h-[60svh] w-full overflow-hidden rounded-md md:h-[70svh]" />
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">Green 60%+ · light green 50–59% · amber under 50% · grey no snapshot</p>
    </Page>
  );
}
