// Rule-based turn of a transcript into PROPOSED goals and tasks.
// Nothing is applied here: a person approves each proposal in the app.
import * as chrono from 'chrono-node';
import type { Block, Person, Proposal } from '../types';

// English and Portuguese words for an action (a task) and for a goal.
const ACTION_WORDS = /(?<!\p{L})(check|photo|photograph|send|fix|verify|confirm|inspect|measure|record|upload|clean|repair|verificar|fotografar|enviar|reparar|confirmar|medir|registar|limpar)(?!\p{L})/iu;
const GOAL_WORDS = /(?<!\p{L})(goal|target|aim|objective|meta|objetivo)(?!\p{L})/iu;
// "Block 02", "bloco 2", "Worker B", "Trabalhador B".
const BLOCK = /(?<!\p{L})(?:block|bloco)\s*(\d{1,2})(?!\d)/iu;
const WORKER = /(?<!\p{L})(?:worker|trabalhador)\s*([AB])(?!\p{L})/iu;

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
    const block = BLOCK.exec(sentence);
    const blockId = block ? blocks.find(b => b.id === `B-${block[1].padStart(2, '0')}`)?.id ?? null : null;
    const worker = WORKER.exec(sentence);
    const ownerId = worker ? people.find(p => p.name === `Worker ${worker[1].toUpperCase()}`)?.id ?? null : null;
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
