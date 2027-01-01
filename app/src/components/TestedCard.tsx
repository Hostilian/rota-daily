import type { LucideIcon } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';

// One research result turned into a farm action: what to do, how it was tested, and where it stops.
export default function TestedCard({ icon: Icon, title, about, action, tested, limit }: { icon: LucideIcon; title: string; about: string; action: string; tested: string; limit: string }) {
  const { t } = useLang();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg"><Icon className="size-5 text-sky-700" /> {title}</CardTitle>
        <CardDescription>{about}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="font-medium">{action}</p>
        <div className="rounded-lg bg-sky-50 p-4 text-sm text-sky-950">
          <h3 className="mb-1 font-semibold">{t('Tested')}</h3>
          <p>{tested}</p>
        </div>
        <p className="text-sm text-muted-foreground">{limit}</p>
      </CardContent>
    </Card>
  );
}
