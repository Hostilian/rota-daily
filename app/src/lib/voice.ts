// Turns what somebody said into lines for the farm's lists: a task, a finished task, a fault, a fuel fill, a reason for the water…
// Plain word rules in English and Portuguese, not AI. Nothing is saved here: the person sees every line first and can correct it.
import * as chrono from 'chrono-node';
import { ptDictionary } from '../i18nDict.ts';
import type { State } from '../types';
import { isoToday } from './dates.ts';
import { isMeterPossible } from './machines.ts';
import { lineText, taskLine, type Line } from './weeklyReport.ts';
import { isOpen } from './works.ts';
import { afterEu, verbForm, type VerbForm } from './verbs.ts';
import { GAP_REASONS, gapPct, isUnexplained, lastWeek, type WaterSystem } from './water.ts';

// Lines made of words. The person can switch between these when the app guessed wrong.
export const TEXT_KINDS = ['task', 'done', 'repair', 'need', 'urgent', 'goal', 'note'] as const;
export type TextKind = (typeof TEXT_KINDS)[number];

// Lines with a number or a fixed answer, each for one list.
export type Fact =
  | { type: 'fill'; machineId: string; litres: number; hours: number }
  | { type: 'delivery'; productId: string; amount: number }
  | { type: 'water'; systemId: string; reason: string; less: boolean; makeUp: boolean | null }
  | { type: 'work'; workId: string; pct: number }
  | { type: 'sample'; sampleId: string };

export type SpokenLine = {
  id: string;
  text: string;
  kind: TextKind | 'fact';
  fact: Fact | null;
  personId: string | null; // who does it, or who did it
  blockId: string | null;
  machineId: string | null;
  due: string;
};

// Lower case, no accents, no apostrophes: "Não está" and "doesn't" become "nao esta" and "doesnt".
const norm = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '');
const words = (s: string): string[] => norm(s).match(/[\p{L}\d]+(?:-\p{L}+)*/gu) ?? [];
const both = (english: string): string[] => [english, ptDictionary[english as keyof typeof ptDictionary] ?? english];
// A line as it reads in English and in Portuguese.
const inBoth = (line: Line): string[] => [{}, ptDictionary as Record<string, string>].map(dict =>
  lineText(line, (key, vars = {}) => (dict[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => String(vars[name]))));
const says = (sentence: string, name: string): boolean => ` ${words(sentence).join(' ')} `.includes(` ${words(name).join(' ')} `);
const saysEither = (sentence: string, english: string): boolean => both(english).some(name => says(sentence, name));

const FAULT = /\b(broken|leaks?|leaking|burst|stopped|blocked|jammed|stuck|trips|flat (tyre|tire)|losing|broke|(not|doesnt|wont|isnt) (reaching|work|working|close|open|start)|partid[oa]s?|partiu|avariad[oa]s?|avaria|avariou|fuga|parou|parad[oa]|roto|furad[oa]|a perder|a pingar|pres[oa]|nao (pega|chega|funciona|fecha|abre|liga|trabalha|arranca|esta a (trabalhar|funcionar))|rebentou|rebentad[oa]|entupid[oa]s?|encravad[oa]|estragad[oa]s?)\b/;
const NEED = /\b(needs?|missing|(run|ran|running|were|are|am|im) (all )?(out of|low on)|precis\w+|faltam?|falta|(estamos|estou|ficamos|fiquei) sem|nao ha|no more|nao temos|acabou|acabaram)\b/;
const BUY = /^(buy|order|comprar|encomendar)\b/;
const URGENT = /\b(urgent|emergency|danger|urgente|emergencia|perigo)\b/;
const GOAL = /\b(goal|target|aim|objective|meta|objetivo)\b/;
const DONE = /\b(done|finished|feit[oa]s?|terminad[oa]s?|pront[oa]s?|(is|are) (now |already )?(clean|fixed|ready)|(esta|estao) (ja |agora )?(limp|cortad|arranjad|reparad)[oa]s?)\b/;
const JUST_DID = /\bacab(ei|amos) de\b|^i put\b/;
const QUESTION = /^(when|why|what|who|how|where|quando|quem|como|onde|qual|quero saber|i want to know)\b/;
const GREETING = /^(?:(?:good (?:morning|afternoon|evening)|hello|hi|bom dia|boa tarde|boa noite|olá),?\s+)+/i;
const NOT = /\b(not|dont|didnt|couldnt|cannot|cant|havent|hasnt|nao)\b/;
const TO_BE = /\b(must|has to|have to|needs? to|tem de|tem que|deve) (be|estar|ser|ficar)\b/; // "the fence must be ready on Friday"
const DO_NOT = /^(do not|dont|nao) /;
const WANT = /^(?:i want|i would like|i'd like|quero|queria|gostava)\s+/i;
const STATEMENT = /\b(is|are|was|were|has|had|esta|estao|estava|tem|teve|arrived|chegou|chegaram)\b/;
const MAKE_UP = /\b(make (it )?up|made up|compensar|recuperar)\b/; // the second half of an answer about water, not a line of its own
const SKIP = new Set(['i', 'ive', 'we', 'weve', 'have', 'has', 'already', 'just', 'the', 'eu', 'nos', 'ja', 'o', 'a', 'me']);

// The verb a sentence starts with, after "I have already…".
const leadingVerb = (core: string): VerbForm | undefined => {
  const eu = norm(core).match(/^eu (\p{L}+o)\b/u);
  return eu ? afterEu(eu[1]) : verbForm(words(core).find(w => !SKIP.has(w)) ?? '');
};

// true for "check" and "verificar", false for "checks" and "verifica", undefined without a verb or when it is past
const bareVerb = (sentence: string, who: string | undefined): boolean | undefined => {
  const { core } = peel(sentence, who);
  const lead = leadingVerb(core);
  return lead && !lead.past ? words(core).find(w => !SKIP.has(w)) === norm(lead.base) : undefined;
};

const person = (sentence: string, people: State['people']) => people.find(p => p.role !== 'owner' && says(sentence, p.name));

const MODAL = "don't forget to|remember to|not forget to|you need to|you have to|you must|can you|could you|needs to|need to|has to|have to|must|should|will|to|não te esqueças de|tem de|tem que|têm de|têm que|precisa de|precisam de|deve|devem|vai|vão|pode|podes|para|que|de|ir";
const TELL = 'make sure|tell|let|deixa|ask|get|have|remind|want|need|can|could|diz|digam|dizer|pede|pedir|lembra|lembrar';
const SOMEONE = 'someone|somebody|alguém';

// Takes off what is around the job: "I want Afonso to…", "can Xavier…", "diz à Benedita para…". told: it was said to a person, so it is a job.
function peel(sentence: string, who: string | undefined): { core: string; told: boolean } {
  const name = who ? `${who}|${SOMEONE}` : SOMEONE;
  const want = WANT.test(sentence);
  let core = sentence.replace(WANT, '').replace(new RegExp(`^(?:i|we) (?=need (?:${name}) to )|^precis(?:o|amos) que `, 'i'), '').replace(/^que\s+/i, '');
  const wrapped = core.replace(new RegExp(`^(?:${TELL}) (?:(?:o|a|à|ao) )?(?:${name})\\s+`, 'iu'), '');
  const told = want || wrapped !== core;
  core = wrapped.replace(new RegExp(`^(?:(?:o|a) )?(?:${name}),?\\s+`, 'iu'), '');
  const named = core !== wrapped;
  core = core.replace(/^acab(?:ei|ámos|amos) de /i, '').replace(/^(?:i|we|nós) (?:have |already |just |já )*/i, '').replace(/^(?:eu )?já /i, '').replace(/^(?:he|she|they|ele|ela|eles|elas) /i, '');
  const modal = new RegExp(`^(?:${MODAL}|preciso de|precisamos de|tenho de|temos de|vou|vamos)\\s+(?=\\p{L}+)`, 'iu');
  const direct = core.replace(modal, '').replace(modal, ''); // twice: "que tem de ir buscar"
  return { core: direct, told: told || (named && direct !== core) };
}

// A phone writes no full stops, so one long sentence is cut at "and" or before the next person's name, but only where both sides can stand alone.
export function sentencesOf(transcript: string, people: State['people']): string[] {
  const names = people.map(p => p.name).join('|');
  const startsWith = new RegExp(`^(?:(?:o|a) )?(?:${names})\\s`, 'i');
  const alone = (s: string) => {
    const { core, told } = peel(s, person(s, people)?.name);
    const n = norm(s);
    return words(s).length > 1 && !MAKE_UP.test(n) && ((told && words(core).length > 1) || Boolean(leadingVerb(core)) || [JUST_DID, FAULT, NEED, STATEMENT].some(r => r.test(n)));
  };
  const cut = new RegExp(`(,?\\s+(?:and then|and also|and|then|but|also|e depois|e também|e|depois|mas|também)\\s+|,\\s+|(?<!\\s(?:o|a|and|e|need|que))\\s+(?=(?:(?:o|a) )?(?:${names})\\s))`, 'giu');
  const litres = (s: string) => LITRES.test(norm(s));
  const hours = (s: string) => HOURS.test(norm(s));
  return transcript.split(/(?<!\d)\.|\.(?!\d)|[!?\n;]+/).map(s => s.replace(/,?\s*\b(please|por favor)\b/gi, '').trim().replace(GREETING, '')).filter(Boolean).flatMap(whole => {
    const [day, sentence] = dayFirst(whole); // "Tomorrow Afonso… and Xavier…" is tomorrow for both
    const parts = sentence.split(cut);
    const out = [parts[0]];
    for (let i = 1; i < parts.length; i += 2) {
      const last = out[out.length - 1];
      const next = parts[i + 1];
      const oneFill = litres(last) && !hours(last) && hours(next) && !litres(next);
      const twoNames = [last, next].every(s => startsWith.test(s) && words(s).length > 1); // "Afonso pump at Ribeira Xavier mowing"
      if (((alone(last) && alone(next)) || twoNames) && !oneFill) {
        // "Benedita check the price and call me" is both for Benedita. "Xavier checks the pump and call the company" changes form, so the app asks who calls.
        const form = bareVerb(next, undefined);
        const sameForm = form !== undefined && form === bareVerb(last, person(last, people)?.name);
        const goesOn = /then|depois/i.test(parts[i]) || (startsWith.test(last) && !/^(i|we|eu|nós)\s/i.test(next) && sameForm);
        const sameWho = goesOn && !person(next, people) ? person(last, people)?.name : undefined;
        out.push([sameWho, next].filter(Boolean).join(' '));
      }
      else out[out.length - 1] = last + parts[i] + next;
    }
    return out.flatMap(s => twoPeople(s, names)).map(s => (day && !dateIn(s, REF_DAY) ? `${s} ${day}` : s));
  });
}

// ["on Monday", "Xavier repairs the fence"]: the day moves to the end, where the rest of the rules expect it.
function dayFirst(sentence: string): [string, string] {
  const phrase = dateIn(sentence, REF_DAY)?.phrase;
  const m = phrase && sentence.match(new RegExp(`^((?:(?:on|by|na|no|até) )?${escape(phrase)}(?: morning| afternoon| de manhã| à tarde)?),?\\s+(.+)$`, 'iu'));
  return m ? [m[1], m[2]] : ['', sentence];
}

// "Afonso and Xavier clean the filters" is one line for each of them.
function twoPeople(sentence: string, names: string): string[] {
  const m = sentence.match(new RegExp(`^(?:o |a )?(${names}) (?:and|e) (?:o |a )?(${names}) (.+)$`, 'i'));
  return m ? [`${m[1]} ${m[3]}`, `${m[2]} ${m[3]}`] : [sentence];
}

// Dates come from chrono-node (MIT, github.com/wanasit/chrono), in English ("by Friday") and Portuguese ("até sexta-feira").
// It counts only when a day was really said: "1650 hours", "a second quote" and "this morning" name no other day.
const DAYS_AHEAD = /\b(?:daqui a|dentro de) (\d+) dias?\b/i;
const ORDINAL = /(?<!\p{L})(a|uma) (segunda|terça|quarta|quinta|sexta)(?![-\p{L}])/giu; // "a segunda válvula" is the second valve, not Monday
function dateIn(sentence: string, today: string): { iso: string; phrase: string } | null {
  const ref = new Date(`${today}T12:00:00`);
  const ahead = sentence.match(DAYS_AHEAD);
  if (ahead) return { iso: localIso(new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + Number(ahead[1]))), phrase: ahead[0] };
  const plain = sentence.replace(ORDINAL, m => '_'.repeat(m.length));
  const found = [...chrono.en.parse(plain, ref, { forwardDate: true }), ...chrono.pt.parse(plain, ref, { forwardDate: true })]
    .find(r => /\p{L}{3}/u.test(r.text) && !r.start.isCertain('second') && (r.start.isCertain('day') || r.start.isCertain('weekday')));
  return found ? { iso: localIso(found.start.date()), phrase: found.text } : null;
}

function localIso(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const REF_DAY = '2027-01-01'; // any day: used only to see whether a sentence names one
const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// "Tell Xavier to clean the filters at Cerro by Friday" is "Clean the filters" on the list: the person, the place and the day have their own spot.
function shortText(sentence: string, who: string | undefined, place: string | undefined, phrase: string | undefined): string {
  let s = sentence;
  if (phrase) s = s.replace(new RegExp(`\\s*(?:(?:by|on|until|before|até|antes de|na|no|em)\\s+)?${escape(phrase)}`, 'iu'), '').trim();
  if (place) s = s.replace(new RegExp(`\\s+(?:at|in|on|from|near|no|na|em|do|da)\\s+${place}(?!\\p{L})`, 'iu'), '');
  if (who) s = s.replace(new RegExp(`^ask ${who} for `, 'i'), 'get ').replace(new RegExp(`^(?:pedir|pede|peça) (?:a|à|ao) ${who} (?=(?:o|a|os|as|um|uma) )`, 'i'), 'obter ');
  s = peel(s, who).core.replace(/^me (\p{L}+r)(?!\p{L})/iu, '$1-me');
  const eu = s.match(/^eu (\p{L}+)/iu);
  const first = eu ? eu[1] : s.split(' ')[0];
  const form = eu ? afterEu(norm(first)) : verbForm(norm(first));
  const rest = s.slice((eu ? eu[0] : first).length);
  return capital(form ? form.base + rest : s);
}

const LITRES = /(\d[\d.,]*) ?(litres?|liters?|litros?|l)\b/;
const HOURS = /(\d[\d.,]*) ?(hours?|horas?|h)\b/;
const METER = /\b(?:meter|conta-horas|contador)\D*(\d[\d.,]*)/;
// "4,200" and "4.200" are four thousand two hundred; "7,5" is seven and a half.
const number = (s: string): number => Number(s.replace(/[.,](?=\d{3}(?!\d))/g, '').replace(',', '.').replace(/\.$/, ''));

const SAMPLE_STEP = [/a^/, /\b(collected|picked up|filled|recolhi|recolheu|recolhid[oa]s|chei[oa]s)\b/, /\b(sent|enviei|enviou|enviad[oa]s?|seguiram)\b/, /\b(lab (has|have|got|received)|laboratorio (recebeu|tem|ja tem))\b/, /\b(results?|resultados?)\b/];

const REASON_WORDS: Record<(typeof GAP_REASONS)[number], RegExp> = {
  'Leak or broken pipe': /\b(leaks?|leaking|pipe|burst|fuga|cano|tubo|rotura)\b/,
  'Pump or generator stopped': /\b(pump|generator|bomba|gerador)\b/,
  'Mistake when setting the timer': /\b(timer|mistake|programador|engano|erro)\b/,
  'Changed on purpose': /\b(on purpose|decided|de proposito|decidimos|decidi)\b/,
  'The water supply was off': /\b(supply|abastecimento|sem agua na rede)\b/,
  'The meter or the plan is wrong': /\b(meter|contador|plan is wrong|plano esta errado)\b/,
};

function factIn(sentence: string, state: State, systems: WaterSystem[]): Fact | null {
  const s = norm(sentence).replace(/\b(tractor|trator) (one|um)\b/, '$1 1').replace(/\b(tractor|trator) (two|dois)\b/, '$1 2');
  const [litres, hours] = [s.match(LITRES), s.match(HOURS) ?? s.match(METER)];
  const machine = state.machines.find(m => saysEither(s, m.name));
  if (machine && litres && hours) return { type: 'fill', machineId: machine.id, litres: number(litres[1]), hours: number(hours[1]) };

  const product = state.products.find(p => saysEither(s, p.name));
  const amount = s.match(/\d[\d.,]*/);
  if (product && amount && /\b(arrived|delivered|received|came|chegou|chegaram|entregaram|entregue|recebi|recebemos)\b/.test(s)) return { type: 'delivery', productId: product.id, amount: number(amount[0]) };

  const block = state.blocks.find(b => says(s, b.name));
  if (/\b(samples?|amostras?)\b/.test(s) || (/\bfolhas\b/.test(s) && SAMPLE_STEP[1].test(s))) {
    const fits = state.samples.filter(x =>
      SAMPLE_STEP[x.stage + 1]?.test(s) && (!block || x.place === block.name)
      && !(x.kind === 'Soil' && /\b(leaf|leaves|folhas?)\b/.test(s)) && !(x.kind === 'Leaves' && /\b(soil|solo)\b/.test(s)));
    if (fits.length === 1) return { type: 'sample', sampleId: fits[0].id };
  }

  const pct = s.match(/(\d+) ?(%|percent|por cento)/);
  if (pct && Number(pct[1]) <= 100) {
    const work = best(state.works.filter(isOpen), w => both(w.text), sentence);
    if (work) return { type: 'work', workId: work.id, pct: Number(pct[1]) };
  }

  const system = systems.find(x => says(s, x.name) && isUnexplained(x, state.gapAnswers));
  const reason = GAP_REASONS.find(r => REASON_WORDS[r].test(s.replace(/\bwater meter\b/, 'meter')));
  if (system && reason && /\b(water|irrigat\w*|agua|rega)\b/.test(s) && /\b(because|since|less|more|low|porque|por causa|menos|mais)\b/.test(s)) {
    const less = gapPct(lastWeek(system)) < 0;
    const later = MAKE_UP.test(s);
    return { type: 'water', systemId: system.id, reason, less, makeUp: less && later ? !NOT.test(s) : null };
  }
  return null;
}

// The listed job that shares most words with what was said: at least half of its words, one of them not the verb.
function best<T>(jobs: T[], texts: (job: T) => string[], sentence: string): T | undefined {
  const token = (w: string) => (verbForm(w) ? `v${verbForm(w)!.verb}` : w.slice(0, 5));
  const tokens = (s: string) => [...new Set(words(s).filter(w => w.length > 3 || verbForm(w)).map(token))];
  const said = new Set(tokens(sentence));
  const score = (job: T) => Math.max(...texts(job).map(s => {
    const shared = tokens(s).filter(w => said.has(w));
    return shared.some(w => !/^v\d/.test(w)) ? shared.length / tokens(s).length : 0;
  }));
  const top = [...jobs].sort((a, b) => score(b) - score(a))[0];
  return top && score(top) >= 0.5 ? top : undefined;
}

// The open task of this person that a "done" line ticks off, if there is one.
export const taskDone = (state: State, line: SpokenLine): State['tasks'][number] | undefined =>
  best(state.tasks.filter(x => !x.done && x.ownerId === line.personId && (!line.blockId || !x.blockId || x.blockId === line.blockId)), x => inBoth(taskLine(x)), line.text);

function kindOf(sentence: string, people: State['people'], isWorker: boolean): TextKind {
  const who = person(sentence, people);
  const { core, told } = peel(sentence, who?.name);
  const [s, job] = [norm(sentence), norm(core)];
  const lead = leadingVerb(core);
  if (URGENT.test(s)) return 'urgent';
  if (GOAL.test(s) && !isWorker) return 'goal';
  if (QUESTION.test(s)) return 'note';
  if (JUST_DID.test(s)) return 'done';
  if (isWorker && (BUY.test(job) || (told && /^(i need|we need|precis)/.test(s)))) return 'need';
  if (!isWorker && TO_BE.test(s)) return 'task';
  if (lead?.past) return NOT.test(s) ? 'note' : 'done';
  if ((told && !NOT.test(job)) || (lead && !NOT.test(job)) || (who && !isWorker && DO_NOT.test(job))) return 'task';
  if (FAULT.test(s)) return 'repair';
  if (NEED.test(s)) return 'need';
  if (DONE.test(s) && !NOT.test(s)) return 'done';
  // "Xavier mowing at Chaparral": a name and a job, without a verb the app knows.
  return who && !isWorker && !STATEMENT.test(s) && new RegExp(`^(o |a )?${norm(who.name)} `).test(s) ? 'task' : 'note';
}

export function linesFromTranscript(transcript: string, state: State, systems: WaterSystem[], today: string, newId: () => string): SpokenLine[] {
  const me = state.people.find(p => p.id === state.me)!;
  const isWorker = me.role === 'worker';
  return sentencesOf(transcript, state.people).map(sentence => {
    const who = person(sentence, state.people);
    const block = state.blocks.find(b => says(sentence, b.name));
    const machine = state.machines.find(m => saysEither(sentence, m.name));
    const date = dateIn(sentence, today);
    const fact = factIn(sentence, state, systems);
    const kind = fact ? 'fact' : kindOf(sentence, state.people, isWorker);
    const self = (/^(i|eu)\b/i.test(sentence) && !WANT.test(sentence)) || kind === 'done' || kind === 'goal' || isWorker;
    const short = kind === 'task' || kind === 'done' || kind === 'repair';
    return {
      id: newId(),
      text: short ? shortText(sentence, who?.name, block?.name, kind === 'repair' ? undefined : date?.phrase) : capital(sentence),
      kind,
      fact,
      personId: who?.id ?? (self ? me.id : null),
      blockId: block?.id ?? null,
      machineId: machine?.id ?? null,
      due: date && date.iso > today ? date.iso : today,
    };
  });
}

// What still has to be answered before a line can be saved.
export type Missing = 'person' | 'makeUp' | 'meter' | 'text';
export function missing(line: SpokenLine, state: State): Missing | null {
  if (line.kind !== 'fact' && !line.text.trim()) return 'text';
  if (line.kind === 'task' && !line.personId) return 'person';
  if (line.fact?.type === 'water' && line.fact.less && line.fact.makeUp === null) return 'makeUp';
  const { fact } = line;
  if (fact?.type === 'fill' && !isMeterPossible(state.machines.find(m => m.id === fact.machineId)!, state.fills, isoToday(), fact.hours)) return 'meter';
  return null;
}

// The browser hands over finished pieces of speech. Some Android phones repeat the piece before with a few words added, so a longer copy replaces it.
export function joinSpeech(pieces: string[]): string {
  const out: string[] = [];
  for (const piece of pieces.map(p => p.trim()).filter(Boolean)) {
    if (out.length && norm(piece).startsWith(norm(out[out.length - 1]))) out[out.length - 1] = piece;
    else out.push(piece);
  }
  return out.map(p => (/[.!?]$/.test(p) ? p : `${p}.`)).join(' ');
}
