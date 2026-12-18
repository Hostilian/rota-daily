import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

// Every page shows the demo label so no fake value can be mistaken for a live one.
export default function Page({ title, back, children }: { title: string; back?: boolean; children: ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background/95 px-4 py-3 backdrop-blur">
        {back && (
          <Button variant="ghost" size="icon" asChild>
            <Link to="/today" aria-label="Back to Today">
              <ArrowLeft />
            </Link>
          </Button>
        )}
        <h1 className="text-lg font-semibold">{title}</h1>
        <Badge variant="outline" className="ml-auto">DEMO · fake data</Badge>
      </header>
      <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4">{children}</div>
    </>
  );
}
