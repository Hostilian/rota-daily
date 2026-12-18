// Rule-based turn of a transcript into PROPOSED goals and tasks.
// Nothing is applied here: a person approves each proposal in the app.
import type { Block, Person, Proposal } from '../types';

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const ACTION_WORDS = /\b(check|photo|photograph|send|fix|verify|confirm|inspect|measure|record|upload|clean|repair)\b/i;

// The next date on or after `from` (YYYY-MM-DD) that falls on `weekday` (0 = Sunday).
export function nextWeekday(from: string, weekday: number): string {
  const d = new Date(`${from}T00:00:00Z`);
  const delta = (weekday - d.getUTCDay() + 7) % 7;
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export function dueFrom(sentence: string, today: string): string {
  if (/\btomorrow\b/i.test(sentence)) return nextWeekday(today, (new Date(`${today}T00:00:00Z`).getUTCDay() + 1) % 7);
  const named = WEEKDAYS.findIndex(day => new RegExp(`\\b${day}\\b`, 'i').test(sentence));
  return named >= 0 ? nextWeekday(today, named) : today;
}

export function proposalsFromTranscript(
  transcript: string,
  today: string,
  people: Person[],
  blocks: Block[],
  newId: () => string,
): Proposal[] {
  const sentences = transcript.split(/[.!?\n;]+/).map(s => s.trim()).filter(s => s.length > 0);
  return sentences.map(sentence => {
    const block = /block\s*(\d{2})/i.exec(sentence);
    const blockId = block ? blocks.find(b => b.id === `B-${block[1]}`)?.id ?? null : null;
    const worker = /worker\s*([AB])/i.exec(sentence);
    const ownerId = worker ? people.find(p => p.name === `Worker ${worker[1].toUpperCase()} (demo)`)?.id ?? null : null;
    const isGoal = !ACTION_WORDS.test(sentence) && /\b(goal|target|aim|objective)\b/i.test(sentence);
    return {
      id: newId(),
      kind: isGoal ? 'goal' : 'task',
      text: sentence,
      ownerId,
      blockId,
      due: dueFrom(sentence, today),
      status: 'pending',
    };
  });
}
