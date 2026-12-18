import { usePhotoUrl } from '@/photos';

export default function PhotoThumb({ photoId }: { photoId: string }) {
  const url = usePhotoUrl(photoId);
  return url ? <img src={url} alt="Uploaded photo (demo)" className="h-40 w-full rounded-md object-cover" /> : null;
}
