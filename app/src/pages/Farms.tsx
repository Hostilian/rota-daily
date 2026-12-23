import { useState } from 'react';
import Page from '@/components/Page';
import { useLang } from '@/i18n';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStore } from '@/storeContext';
import { currentCover } from '@/lib/analysis';
import type { Block } from '@/types';

export default function Farms() {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const [name, setName] = useState('');
  const [area, setArea] = useState('');
  const [farmId, setFarmId] = useState(state.farms[0].id);

  const add = () => {
    const areaHa = Number(area);
    if (!name.trim() || !(areaHa > 0)) return;
    const block: Block = {
      id: `B-${String(state.blocks.length + 1).padStart(2, '0')}`,
      name: `${name.trim()} (demo)`,
      farmId,
      areaHa,
      stage: 'A',
      cover: [],
      polygon: [[38.5685, -7.9085], [38.5685, -7.9055], [38.5655, -7.9055], [38.5655, -7.9085]],
    };
    dispatch({ type: 'block/add', block });
    setName('');
    setArea('');
  };

  return (
    <Page title={t('Farm registry')} back>
      {state.farms.map(f => (
        <Card key={f.id}>
          <CardHeader>
            <CardTitle>{t(f.name)}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col divide-y">
            {state.blocks.filter(b => b.farmId === f.id).map(b => (
              <div key={b.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{t(b.name)}</p>
                  <p className="text-sm text-muted-foreground">{t('ID {id} · {area} ha · stage {stage} (demo)', { id: b.id, area: b.areaHa, stage: b.stage })}</p>
                </div>
                <Badge variant="secondary">
                  {currentCover(b) === null ? t('no snapshot') : `${currentCover(b)}%`}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardContent className="flex flex-col gap-4">
          <p className="font-medium">{t('Add a block (demo)')}</p>
          <div className="flex flex-col gap-2">
            <Label>{t('Farm')}</Label>
            <Select value={farmId} onValueChange={setFarmId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {state.farms.map(f => <SelectItem key={f.id} value={f.id}>{t(f.name)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="block-name">{t('Block name')}</Label>
            <Input id="block-name" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="block-area">{t('Area (ha)')}</Label>
            <Input id="block-area" type="number" value={area} onChange={e => setArea(e.target.value)} />
          </div>
          <Button onClick={add}>{t('Add block')}</Button>
        </CardContent>
      </Card>
    </Page>
  );
}
