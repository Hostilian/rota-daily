import { useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Circle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLang } from '@/i18n';
import { formatDay, isoDayOffset, isoToday } from '@/lib/dates';
import { daySummary, isEmptyDay, weekOf } from '@/lib/days';
import { lineText, taskLine } from '@/lib/weeklyReport';
import { useStore } from '@/storeContext';

// The week at a glance: pick a day to see what was given, done and left open. The cards below stay on today.
export default function WeekView() {
  const { t, locale } = useLang();
  const { state } = useStore();
  const today = isoToday();
  const [day, setDay] = useState(today);
  const week = weekOf(day);
  const days = week.map(d => daySummary(state, d));
  const total = days.reduce((n, d) => n + d.total, 0);
  const done = days.reduce((n, d) => n + d.done, 0);
  const picked = days.find(d => d.day === day)!;
  const tasks = state.tasks.filter(task => task.date === day);
  const notes = state.eveningUpdates.filter(e => e.date === day);
  const sprays = state.sprayUses.filter(u => u.date === day);
  const weekday = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString(locale, { weekday: 'short', timeZone: 'UTC' });
  const name = (id: string) => t(state.people.find(p => p.id === id)?.name ?? id);
  const block = (id: string | null) => (id ? t(state.blocks.find(b => b.id === id)!.name) : t('Whole farm'));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><CalendarDays className="size-4" /> {t('This week')}</CardTitle>
        <CardDescription>{t('{from} to {to} · {done} of {total} tasks done', { from: formatDay(week[0], locale), to: formatDay(week[6], locale), done, total })}</CardDescription>
        <CardAction className="flex gap-1">
          <Button variant="ghost" size="icon" className="size-10" aria-label={t('Day before')} onClick={() => setDay(isoDayOffset(day, -1))}><ChevronLeft /></Button>
          <Button variant="ghost" size="icon" className="size-10" aria-label={t('Day after')} onClick={() => setDay(isoDayOffset(day, 1))}><ChevronRight /></Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-7 gap-1" role="tablist" aria-label={t('Days of the week')}>
          {days.map(d => {
            const open = d.day < today && d.done < d.total;
            return (
              <button
                key={d.day}
                role="tab"
                aria-selected={d.day === day}
                onClick={() => setDay(d.day)}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-lg border text-xs transition-colors ${d.day === day ? 'border-emerald-700 bg-emerald-700 text-white' : open ? 'border-amber-300 bg-amber-50' : 'hover:bg-muted'}`}
              >
                <span className="capitalize">{weekday(d.day)}</span>
                <span className="text-base font-semibold tabular-nums">{Number(d.day.slice(8))}</span>
                <span className={`tabular-nums ${d.day === day ? 'text-emerald-50' : 'text-muted-foreground'}`}>{d.total ? `${d.done}/${d.total}` : '·'}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <p className="font-medium capitalize">{formatDay(day, locale, true)}</p>
            {day !== today && <Button variant="outline" size="sm" onClick={() => setDay(today)}>{t('Back to today')}</Button>}
          </div>
          {day === today && <p className="text-sm text-muted-foreground">{t('Today. The cards below are for today.')}</p>}
          {isEmptyDay(picked) && <p className="text-sm text-muted-foreground">{day < today ? t('Nothing was recorded on this day.') : t('Nothing planned for this day yet.')}</p>}
          {day !== today && tasks.length > 0 && (
            <ul className="flex flex-col divide-y">
              {tasks.map(task => (
                <li key={task.id} className="flex items-start gap-3 py-2 text-sm">
                  {task.done ? <Check className="mt-0.5 size-4 shrink-0 text-emerald-700" /> : task.dropped ? <X className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> : <Circle className="mt-0.5 size-4 shrink-0 text-amber-600" />}
                  <span className="flex min-w-0 flex-col">
                    <span className={task.done ? 'text-muted-foreground' : 'font-medium'}>{lineText(taskLine(task), t)}</span>
                    <span className="text-xs text-muted-foreground">
                      {name(task.ownerId)} · {block(task.blockId)}
                      {task.dropped && <span> · {t('dropped: {reason}', { reason: task.dropped.reason })}</span>}
                      {!task.done && !task.dropped && day < today && <span className="text-amber-800"> · {t('not done, still on the list')}</span>}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {day !== today && notes.map(e => <p key={e.id} className="text-sm"><span className="font-medium">{t('Evening update')}</span> · {name(e.authorId)}: {t(e.text)}</p>)}
          {day !== today && sprays.map(u => <p key={u.code} className="text-sm"><span className="font-medium">{t('Spray finished')}</span> · {u.code}</p>)}
        </div>
      </CardContent>
    </Card>
  );
}
