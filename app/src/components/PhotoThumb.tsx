import { usePhotoUrl } from '../photos';

export default function PhotoThumb({ photoId }: { photoId: string }) {
  const url = usePhotoUrl(photoId);
  return url ? <img src={url} alt="Uploaded photo (demo)" className="thumb" /> : null;
}
