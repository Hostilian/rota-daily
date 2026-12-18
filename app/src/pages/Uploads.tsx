import { useState } from 'react';
import Page from '@/components/Page';
import { useLang } from '@/i18n';
import PhotoThumb from '@/components/PhotoThumb';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStore } from '@/storeContext';
import { savePhoto } from '@/photos';

const NO_BLOCK = 'none';

export default function Uploads() {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [blockId, setBlockId] = useState(NO_BLOCK);

  const save = async () => {
    if (!file) return;
    const photoId = crypto.randomUUID();
    await savePhoto(photoId, file);
    dispatch({
      type: 'upload/add',
      upload: {
        id: crypto.randomUUID(),
        authorId: me.id,
        blockId: blockId === NO_BLOCK ? null : blockId,
        caption: caption.trim(),
        createdAt: new Date().toISOString(),
        photoId,
      },
    });
    setFile(null);
    setCaption('');
  };

  return (
    <Page title={t('title.uploads')} back>
      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="photo">Photo (demo)</Label>
            <Input id="photo" type="file" accept="image/*" capture="environment" onChange={e => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="caption">Caption</Label>
            <Input id="caption" value={caption} onChange={e => setCaption(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Block</Label>
            <Select value={blockId} onValueChange={setBlockId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_BLOCK}>Whole farm</SelectItem>
                {state.blocks.map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button disabled={!file} onClick={save}>Save upload</Button>
        </CardContent>
      </Card>

      <h2 className="text-base font-semibold">Uploads</h2>
      {state.uploads.length === 0 && <p className="text-sm text-muted-foreground">No uploads yet (demo).</p>}
      {state.uploads.map(u => (
        <Card key={u.id}>
          <CardContent className="flex flex-col gap-3">
            <PhotoThumb photoId={u.photoId} />
            <p className="text-sm">
              <span className="font-medium">{state.people.find(p => p.id === u.authorId)?.name}</span> ·{' '}
              {state.blocks.find(b => b.id === u.blockId)?.name ?? 'Whole farm'} · {new Date(u.createdAt).toLocaleString()}
            </p>
            <p className="text-sm text-muted-foreground">{u.caption || '(no caption)'}</p>
          </CardContent>
        </Card>
      ))}
    </Page>
  );
}
