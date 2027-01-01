import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useLang } from '@/i18n';
import { isPrivateBuild } from '@/farm';

// Every page shows the demo label so no fake value can be mistaken for a live one.
// In a private build, a page that shows the farm's own data says so; every other page keeps the example label.
export default function Page({ title, subtitle, back, farmData, children }: { title: string; subtitle?: string; back?: boolean; farmData?: boolean; children: ReactNode }) {
  const { t } = useLang();
  return (
    <>
      <header className="print:hidden sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-1 h-5" />
        {back && (
          <Button variant="ghost" size="icon" asChild className="size-8">
            <Link to="/today" aria-label={t('Back to Today')}>
              <ArrowLeft />
            </Link>
          </Button>
        )}
        <div className="flex min-w-0 flex-col leading-tight">
          <h1 className={`text-base font-semibold ${subtitle ? 'truncate' : 'line-clamp-2'}`}>{title}</h1>
          {subtitle && <span className="truncate text-xs text-muted-foreground">{subtitle}</span>}
        </div>
        {farmData && isPrivateBuild
          ? <Badge variant="outline" className="ml-auto shrink-0 border-emerald-600/50 text-emerald-800">{t('Farm data, private')}</Badge>
          : !isPrivateBuild && <Badge variant="outline" className="ml-auto shrink-0 border-amber-500/50 text-amber-700">{t('Example data')}</Badge>}
      </header>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 pb-28 md:p-6">{children}</div>
    </>
  );
}
