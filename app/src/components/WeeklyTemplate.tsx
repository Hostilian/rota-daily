import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { demoNow } from '@/lib/dates';
import { useLang, type Vars } from '@/i18n';
import { useStore } from '@/storeContext';
import { demoWeeklyReport, weeklyReportSections } from '@/lib/reportTemplates';

// Demo text that fills the form the first time, one line per item. Section titles stay English: they are the stored keys.
function demoFormText(t: (english: string, vars?: Vars) => string): Record<string, string> {
  const r = demoWeeklyReport;
  return {
    'Week and dates': `${t(r.week)} · ${t(r.dates)}`,
    'Planned for next week': r.planned.map(line => t(line)).join('\n'),
    'Started (% done)': r.started.map(s => `${t(s.term)}: ${t(s.task)} (${s.pct}%)`).join('\n'),
    'Completed': r.completed.map(line => t(line)).join('\n'),
    'Items needed': r.needed.map(line => t(line)).join('\n'),
    'Main concerns': r.concerns.map(line => t(line)).join('\n'),
    'Absences and events': r.absences.map(line => t(line)).join('\n'),
  };
}

// The weekly report the team fills in. Coordinators and workers send it to the owner (stored on this device in the demo).
export default function WeeklyTemplate() {
  const { t } = useLang();
  const { state, dispatch } = useStore();
  const me = state.people.find(p => p.id === state.me)!;
  const [text, setText] = useState<Record<string, string>>(() => demoFormText(t));
  const visible = me.role === 'owner' ? state.weeklyReports : state.weeklyReports.filter(w => w.authorId === me.id);

  const send = () => {
    dispatch({
      type: 'report/send',
      report: { id: crypto.randomUUID(), authorId: me.id, week: text['Week and dates'] ?? '', sections: text, sentAt: demoNow().toISOString() },
    });
  };

  return (
    <>
      {me.role !== 'owner' && (
        <Card>
          <CardHeader>
            <CardTitle>{t('Weekly report form')}</CardTitle>
            <CardDescription>{t('The sections the team sends every week. Edit and send it to the owner. Values are invented.')}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {weeklyReportSections.map(section => (
              <div key={section.title} className="flex flex-col gap-1">
                <Label htmlFor={`wr-${section.title}`}>{t(section.title)}</Label>
                <span className="text-xs text-muted-foreground">{t(section.detail)}</span>
                <Textarea
                  id={`wr-${section.title}`}
                  rows={section.title === 'Week and dates' ? 1 : 3}
                  value={text[section.title] ?? ''}
                  onChange={e => setText({ ...text, [section.title]: e.target.value })}
                />
              </div>
            ))}
            <Button onClick={send}>{t('Send to the owner')}</Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{me.role === 'owner' ? t('Weekly reports received') : t('My sent reports')}</CardTitle>
          <CardDescription>{visible.length === 0 ? t('None yet.') : t('{count} report(s)', { count: visible.length })}</CardDescription>
        </CardHeader>
        {visible.length > 0 && (
          <CardContent className="flex flex-col gap-3">
            {visible.map(w => (
              <details key={w.id} className="rounded-md border p-3">
                <summary className="cursor-pointer text-sm font-medium">
                  {t(state.people.find(p => p.id === w.authorId)!.name)} · {t(w.week)}{' '}
                  <Badge variant="outline" className="ml-1">{t('sent {time}', { time: w.sentAt.slice(0, 16).replace('T', ' ') })}</Badge>
                </summary>
                <div className="mt-2 flex flex-col gap-2">
                  {weeklyReportSections.map(section => (
                    <div key={section.title}>
                      <p className="text-xs font-semibold">{t(section.title)}</p>
                      <p className="whitespace-pre-wrap text-sm">{w.sections[section.title] ? t(w.sections[section.title]) : '—'}</p>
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
