import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { demoWeeklyReport, weeklyReportSections } from '@/lib/reportTemplates';

// Shows the weekly report sections the team fills in, filled with demo values.
export default function WeeklyTemplate() {
  const r = demoWeeklyReport;
  const content: Record<string, React.ReactNode> = {
    'Week and dates': `${r.week} · ${r.dates}`,
    'Planned for next week': <List items={r.planned} />,
    'Started (% done)': (
      <div className="flex flex-col gap-2">
        {r.started.map(s => (
          <div key={s.task} className="flex flex-col gap-1">
            <span className="text-sm">{s.term}: {s.task} <Badge variant="outline" className="ml-1">{s.pct}%</Badge></span>
            <Progress value={s.pct} />
          </div>
        ))}
      </div>
    ),
    'Completed': <List items={r.completed} />,
    'Items needed': <List items={r.needed} />,
    'Main concerns': <List items={r.concerns} />,
    'Absences and events': <List items={r.absences} />,
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Weekly report form (demo)</CardTitle>
        <CardDescription>The sections the team sends every week. Values are invented.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {weeklyReportSections.map(section => (
          <div key={section.title} className="flex flex-col gap-1 border-b pb-3 last:border-0 last:pb-0">
            <span className="text-sm font-semibold">{section.title}</span>
            <span className="text-xs text-muted-foreground">{section.detail}</span>
            <div className="mt-1 text-sm">{content[section.title]}</div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function List({ items }: { items: readonly string[] }) {
  return (
    <ul className="list-disc pl-5">
      {items.map(item => <li key={item}>{item}</li>)}
    </ul>
  );
}
