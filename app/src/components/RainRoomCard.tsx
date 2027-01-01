import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLang } from '@/i18n';
import { formatDay, isoToday } from '@/lib/dates';
import { RAIN_ROOM_MM, suggest, type SoilReading } from '@/lib/rainRoom';
import { RAIN_ROOM_YEARS } from '@/lib/rainRoomTable';

const KEY = 'rota-soil-reading-v1';
const saved = (): SoilReading | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } };

// A suggestion beside the plan, never an alarm: this week's water from the ten-year average need and this week's soil reading,
// leaving 10 mm empty for rain. No number without a reading from this week, or on shallow soil.
export default function RainRoomCard() {
  const { t, locale } = useLang();
  const today = isoToday();
  const [reading, setReading] = useState(saved);
  const [typed, setTyped] = useState('');
  const [shallow, setShallow] = useState(reading?.shallow ?? false);
  const s = suggest(today, reading);
  const save = () => {
    const r = { shortMm: Number(typed.replace(',', '.')), on: today, shallow };
    localStorage.setItem(KEY, JSON.stringify(r)); setReading(r); setTyped('');
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Suggestion: this week’s water, leaving room for rain')}</CardTitle>
        <CardDescription>{t('The ten-year average need for this week, plus what the soil is short of, less {mm} mm kept empty for rain. Beside the plan, not in place of it.', { mm: RAIN_ROOM_MM })}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {s.kind === 'out-of-season' && <p className="font-medium">{t('The rule covers 1 April to 29 September. Nothing to suggest today.')}</p>}
        {s.kind === 'shallow' && <p className="font-medium">{t('Not safe on shallow soil, so no number. Water to the plan.')}</p>}
        {s.kind === 'water' && (
          <div>
            <p className="text-3xl font-semibold tabular-nums">{t('{mm} mm this week', { mm: s.mm })} <span className="text-lg font-normal text-muted-foreground">{t('{m3} m³/ha', { m3: s.m3PerHa })}</span></p>
            <p className="text-sm text-muted-foreground">{t('Average need {avg} mm + soil short {short} mm − {room} mm for rain. Soil read on {date}.', { avg: s.averageMm, short: s.shortMm, room: RAIN_ROOM_MM, date: formatDay(reading!.on, locale) })}</p>
          </div>
        )}
        {s.kind !== 'out-of-season' && (
          <div className="flex flex-col gap-2">
            {s.kind === 'no-reading' && <p className="font-medium">{t('Needs this week’s soil reading first.')}</p>}
            <Label htmlFor="soil-short">{t('What the soil is short of now, in mm (from the probe or the soil check)')}</Label>
            <div className="flex flex-wrap items-center gap-2">
              <Input id="soil-short" type="number" inputMode="decimal" min={0} className="h-11 w-28" value={typed} onChange={e => setTyped(e.target.value)} />
              <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={shallow} onChange={e => setShallow(e.target.checked)} /> {t('Shallow soil (holds about 20 mm)')}</label>
              <Button className="h-11" variant="outline" disabled={typed.trim() === '' || Number(typed.replace(',', '.')) < 0} onClick={save}>{t('Save the reading')}</Button>
            </div>
          </div>
        )}
        <ul className="list-disc pl-5 text-sm text-muted-foreground">
          <li>{t('A simulation only: 8 Beja seasons, 7 passed. It used 9% less water (about 950 m³/ha a season) and lost 69% less.')}</li>
          <li>{t('Not yet checked against what the farm gave each week in 2025.')}</li>
          <li>{t('The soil reading must be right to about 10 mm. Wrong by 20 mm, the saving is gone.')}</li>
          <li>{t('Not safe on shallow soil. Assumes full tree cover. Weather: NASA POWER for Beja, {years}.', { years: RAIN_ROOM_YEARS })}</li>
        </ul>
      </CardContent>
    </Card>
  );
}
