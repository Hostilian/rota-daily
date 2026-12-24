// Rule-based turn of a transcript into PROPOSED goals and tasks.
// Nothing is applied here: a person approves each proposal in the app.
import * as chrono from 'chrono-node';
import type { Block, Person, Proposal } from '../types';

// English and Portuguese words for an action (a task) and for a goal.
const ACTION_WORDS = /(?<!\p{L})(check|photo|photograph|send|fix|verify|confirm|inspect|measure|record|upload|clean|repair|verificar|fotografar|enviar|reparar|confirmar|medir|registar|limpar)(?!\p{L})/iu;
const GOAL_WORDS = /(?<!\p{L})(goal|target|aim|objective|meta|objetivo)(?!\p{L})/iu;
// A block or a person is recognised by name, as the team says it.
const mentions = (sentence: string, name: string): boolean => new RegExp(`(?<!\\p{L})${name}(?!\\p{L})`, 'iu').test(sentence);

// Due dates come from chrono-node (MIT, github.com/wanasit/chrono), which reads
// English ("tomorrow", "by Friday", "in 3 days") and Portuguese ("amanhã", "até sexta-feira").
// A sentence with no date is due today.
export function dueFrom(sentence: string, today: string): string {
  const ref = new Date(`${today}T12:00:00`);
  const options = { forwardDate: true };
  const date = chrono.en.parseDate(sentence, ref, options) ?? chrono.pt.parseDate(sentence, ref, options);
  return date ? localIso(date) : today;
}

function localIso(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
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
    const blockId = blocks.find(b => mentions(sentence, b.name))?.id ?? null;
    const ownerId = people.find(p => p.role !== 'owner' && mentions(sentence, p.name))?.id ?? null;
    const isGoal = !ACTION_WORDS.test(sentence) && GOAL_WORDS.test(sentence);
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
