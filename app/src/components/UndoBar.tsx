import { useEffect } from 'react';
import { Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLang } from '@/i18n';
import { lineText } from '@/lib/weeklyReport';
import { useStore } from '@/storeContext';

const SHOWN_MS = 10_000;

// Says what the last tap saved, with a way back.
export default function UndoBar() {
  const { t } = useLang();
  const { state, canUndo, dispatch } = useStore();
  useEffect(() => {
    if (!canUndo) return;
    const timer = setTimeout(() => dispatch({ type: 'undo/forget' }), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [state, canUndo, dispatch]);
  if (!canUndo) return null;
  return (
    <div role="status" className="fixed inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl bg-neutral-900 p-2 pl-4 text-sm text-white shadow-lg md:bottom-6 print:hidden">
      <span className="line-clamp-2">{lineText(state.log[0].line, t)}</span>
      <Button variant="secondary" className="h-11 shrink-0" onClick={() => dispatch({ type: 'undo' })}><Undo2 /> {t('Undo')}</Button>
    </div>
  );
}
