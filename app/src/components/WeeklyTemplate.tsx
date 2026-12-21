import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useStore } from '@/storeContext';
import { demoWeeklyReport, weeklyReportSections } from '@/lib/reportTemplates';

const r = demoWeeklyReport;
// Demo text that fills the form the first time, one line per item.
const DEMO_TEXT: Record<string, string> = {
  'Week and dates': `${r.week} · ${r.dates}`,
  'Planned for next week': r.planned.join('\n'),
  'Started (% done)': r.started.map(s => `${s.term}: ${s.task} (${s.pct}%)`).join('\n'),
  'Completed': r.completed.join('\n'),
  'Items needed': r.needed.join('\n'),
  'Main concerns': r.concerns.join('\n'),
  'Absences and events': r.absences.join('\n'),
};

// The weekly report the team fills in. Coordinators and workers send it to the owner (stored on this device in the demo).
export default function WeeklyTemplate() {
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const [text, setText] = useState<Record<string, string>>(DEMO_TEXT);
  const visible = me.role === 'owner' ? state.weeklyReports : state.weeklyReports.filter(w => w.authorId === me.id);

  const send = () => {
    dispatch({
      type: 'report/send',
      report: { id: crypto.randomUUID(), authorId: me.id, week: text['Week and dates'] ?? '', sections: text, sentAt: new Date().toISOString() },
    });
  };

  return (
    <>
      {me.role !== 'owner' && (
        <Card>
          <CardHeader>
            <CardTitle>Weekly report form (demo)</CardTitle>
            <CardDescription>The sections the team sends every week. Edit and send it to the owner. Values are invented.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {weeklyReportSections.map(section => (
              <div key={section.title} className="flex flex-col gap-1">
                <Label htmlFor={`wr-${section.title}`}>{section.title}</Label>
                <span className="text-xs text-muted-foreground">{section.detail}</span>
                <Textarea
                  id={`wr-${section.title}`}
                  rows={section.title === 'Week and dates' ? 1 : 3}
                  value={text[section.title] ?? ''}
                  onChange={e => setText({ ...text, [section.title]: e.target.value })}
                />
              </div>
            ))}
            <Button onClick={send}>Send to the owner</Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{me.role === 'owner' ? 'Weekly reports received (demo)' : 'My sent reports (demo)'}</CardTitle>
          <CardDescription>{visible.length === 0 ? 'None yet.' : `${visible.length} report(s)`}</CardDescription>
        </CardHeader>
        {visible.length > 0 && (
          <CardContent className="flex flex-col gap-3">
            {visible.map(w => (
              <details key={w.id} className="rounded-md border p-3">
                <summary className="cursor-pointer text-sm font-medium">
                  {state.people.find(p => p.id === w.authorId)?.name} · {w.week}{' '}
                  <Badge variant="outline" className="ml-1">sent {w.sentAt.slice(0, 16).replace('T', ' ')}</Badge>
                </summary>
                <div className="mt-2 flex flex-col gap-2">
                  {weeklyReportSections.map(section => (
                    <div key={section.title}>
                      <p className="text-xs font-semibold">{section.title}</p>
                      <p className="whitespace-pre-wrap text-sm">{w.sections[section.title] || '—'}</p>
                    </div>
                  ))}
                </div>
              </details>
            ))}
          </CardContent>
        )}
      </Card>
    </>
  );
}
