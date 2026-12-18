// Photo blobs live in IndexedDB, not in the JSON state, so the state stays small.
import { get, set } from 'idb-keyval';
import { useEffect, useState } from 'react';

export const savePhoto = (id: string, blob: Blob) => set(`photo:${id}`, blob);
const loadPhoto = (id: string) => get<Blob>(`photo:${id}`);

export function usePhotoUrl(photoId: string | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!photoId) return;
    let objectUrl: string | null = null;
    let cancelled = false;
    loadPhoto(photoId).then(blob => {
      if (!blob) throw new Error(`Photo ${photoId} is missing from local storage`);
      if (cancelled) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoId]);
  return url;
}
