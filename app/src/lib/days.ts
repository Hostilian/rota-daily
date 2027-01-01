// Pure functions: tasks across days. A task not ticked on its day stays on the list until it is done.
import type { State, Task } from '../types';
import { isoDayOffset } from './dates.ts';

// Open tasks from earlier days, oldest first. personId null means the whole team.
export function leftFromEarlier(tasks: Task[], personId: string | null, today: string): Task[] {
  return tasks
    .filter(task => !task.done && !task.dropped && task.date < today && (personId === null || task.ownerId === personId))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Monday to Sunday of the week that holds the day.
export function weekOf(day: string): string[] {
  const weekday = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday 0
  const monday = isoDayOffset(day, -weekday);
  return Array.from({ length: 7 }, (_, i) => isoDayOffset(monday, i));
}

export type DaySummary = { day: string; total: number; done: number; notes: number; sprays: number };

// What the team recorded on one day: tasks given and ticked, evening updates, sprays finished.
export function daySummary(state: Pick<State, 'tasks' | 'eveningUpdates' | 'sprayUses'>, day: string): DaySummary {
  const tasks = state.tasks.filter(task => task.date === day);
  return {
    day,
    total: tasks.length,
    done: tasks.filter(task => task.done).length,
    notes: state.eveningUpdates.filter(e => e.date === day).length,
    sprays: state.sprayUses.filter(u => u.date === day).length,
  };
}

export const isEmptyDay = (s: DaySummary): boolean => s.total === 0 && s.notes === 0 && s.sprays === 0;
