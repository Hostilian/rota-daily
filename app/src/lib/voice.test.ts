import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ptDictionary } from '../i18nDict.ts';
import { seedState } from '../data.ts';
import type { State } from '../types.ts';
import { withLog } from './log.ts';
import { demoDevices, demoHullSplit, demoRecipes, demoWater } from './reportTemplates.ts';
import { joinSpeech, linesFromTranscript, missing } from './voice.ts';
import { saveActions } from './voiceSave.ts';
import { weeklySections } from './weeklyReport.ts';

const TODAY = '2027-06-30'; // a Wednesday
const as = (me: string): State => ({ ...seedState(), me });
const counter = () => { let n = 0; return () => `n${n++}`; };
const hear = (state: State, said: string) => linesFromTranscript(said, state, demoWater.systems, TODAY, counter());
// kind, text, person, block, day: the parts a person sees on the card
const seen = (me: string, said: string) => hear(as(me), said).map(l => [l.fact?.type ?? l.kind, l.text, l.personId, l.blockId, l.due.slice(5)].join(' | '));
const save = (state: State, said: string) =>
  saveActions(hear(state, said), state, demoWater.systems, { today: TODAY, now: `${TODAY}T14:31:00.000Z`, newId: counter() }).reduce(withLog, state);

test('a coordinator who speaks without full stops gets one task per person, with the day', () => {
  assert.deepEqual(seen('coord', 'Afonso cleans the filters at Cerro tomorrow and Xavier checks the drip line at Chaparral by Friday'), [
    'task | Clean the filters | wa | B-01 | 07-01', 'task | Check the drip line | wb | B-04 | 07-02']);
  assert.deepEqual(seen('coord', 'o Afonso limpa os filtros no Cerro amanhã e o Xavier corta a erva no Moinho até sexta-feira'), [
    'task | Limpar os filtros | wa | B-01 | 07-01', 'task | Cortar a erva | wb | B-03 | 07-02']);
  assert.deepEqual(seen('coord', 'tell Xavier to check oil and water on Tractor 1 tomorrow Afonso needs to clean the filters'), [
    'task | Check oil and water on Tractor 1 | wb |  | 07-01', 'task | Clean the filters | wa |  | 06-30']);
  assert.deepEqual(seen('coord', 'Afonso and Xavier clean the filters'), ['task | Clean the filters | wa |  | 06-30', 'task | Clean the filters | wb |  | 06-30']);
});

test('a task without a name asks who does it, and "I" is the speaker', () => {
  const state = as('coord');
  assert.equal(missing(hear(state, 'clean the filters')[0], state), 'person');
  assert.deepEqual(seen('coord', 'I will call the pump company'), ['task | Call the pump company | coord |  | 06-30']);
  assert.deepEqual(seen('owner', 'ask Benedita for the fence quote by Friday'), ['task | Get the fence quote | coord |  | 07-02']);
  assert.deepEqual(seen('owner', 'pedir à Benedita o orçamento da vedação até sexta-feira'), ['task | Obter o orçamento da vedação | coord |  | 07-02']);
});

test('a worker report is sorted into finished work, a fault, a need and a note', () => {
  assert.deepEqual(seen('wa', 'I cleaned the filters at Ribeira and the fertilizer valve at Moinho is broken. We need two valves. It is very hot today'), [
    'done | Clean the filters | wa | B-02 | 06-30', 'repair | The fertilizer valve is broken | wa | B-03 | 06-30', 'need | We need two valves | wa |  | 06-30', 'note | It is very hot today | wa |  | 06-30']);
  assert.deepEqual(seen('wa', 'limpei os filtros na Ribeira e a válvula no Moinho está avariada precisamos de duas válvulas').slice(0, 1), ['done | Limpar os filtros | wa | B-02 | 06-30']);
  assert.deepEqual(seen('wa', 'I did not clean the filters'), ['note | I did not clean the filters | wa |  | 06-30']);
  assert.deepEqual(seen('wa', 'urgente fuga de água no Cerro'), ['urgent | Urgente fuga de água no Cerro | wa | B-01 | 06-30']);
});

test('greetings, "but", "I have just…" and a day said first', () => {
  assert.deepEqual(seen('wa', 'bom dia acabei de limpar os filtros na Ribeira mas a bomba está avariada'), [
    'done | Limpar os filtros | wa | B-02 | 06-30', 'repair | A bomba está avariada | wa |  | 06-30']);
  assert.deepEqual(seen('coord', 'tomorrow Afonso checks the pumps and Xavier mows Chaparral'), [
    'task | Check the pumps | wa |  | 07-01', 'task | Mow Chaparral | wb | B-04 | 07-01']);
  assert.deepEqual(seen('coord', 'Afonso you need to clean the filters then check the pump pressure at Ribeira please'), [
    'task | Clean the filters | wa |  | 06-30', 'task | Check the pump pressure | wa | B-02 | 06-30']);
});

test('a day counts only when it was said', () => {
  assert.deepEqual(seen('owner', 'Ask Benedita for a second fence quote by Friday'), ['task | Get a second fence quote | coord |  | 07-02']);
  assert.deepEqual(seen('owner', 'Pedir à Benedita um segundo orçamento da vedação até sexta-feira'), ['task | Obter um segundo orçamento da vedação | coord |  | 07-02']);
  assert.deepEqual(seen('coord', 'Xavier repara a segunda válvula no Moinho'), ['task | Reparar a segunda válvula | wb | B-03 | 06-30']);
  assert.deepEqual(seen('coord', 'Afonso limpa os filtros daqui a 3 dias'), ['task | Limpar os filtros | wa |  | 07-03']);
  assert.deepEqual(seen('coord', 'Afonso limpa os filtros na segunda-feira'), ['task | Limpar os filtros | wa |  | 07-05']);
  assert.deepEqual(seen('coord', 'Afonso checks the pump this morning').map(s => s.slice(-5)), ['06-30']);
});

// The examples on the screen are the first thing a visitor tries, so they must come out right.
test('every example on the voice screen is sorted correctly', () => {
  const kinds = (me: string, said: string) => seen(me, said).map(s => s.split(' | ')).map(([kind, , who, , day]) => `${kind} ${who} ${day}`);
  const page = readFileSync(new URL('../pages/Voice.tsx', import.meta.url), 'utf8');
  const example = (role: string) => page.slice(page.indexOf('const EXAMPLE')).match(new RegExp(`${role}: \\{ text: '([^']+)'`))![1];
  const expected: [string, string, string[]][] = [
    ['worker', 'wa', ['done wa 06-30', 'repair wa 06-30', 'water wa 06-30', 'fill wa 06-30', 'need wa 06-30']],
    ['coordinator', 'coord', ['task wa 07-01', 'task wb 07-02', 'task null 06-30']],
    ['owner', 'owner', ['task coord 07-02', 'note null 06-30']],
  ];
  for (const [role, me, want] of expected)
    for (const text of [example(role), ptDictionary[example(role) as keyof typeof ptDictionary]])
      assert.deepEqual(kinds(me, text).map(k => k.replace('  ', ' null ')), want, text);
});

test('numbers and reasons go to their own list, in both languages', () => {
  const facts = (said: string) => hear(as('wa'), said).map(l => l.fact);
  for (const said of ['Tractor 2 took 80 litres at 1,650 hours', 'o trator dois levou 80 litros às 1650 horas', 'tractor 2 took 80 litres and is at 1650 hours'])
    assert.deepEqual(facts(said), [{ type: 'fill', machineId: 'm2', litres: 80, hours: 1650 }], said);
  assert.deepEqual(facts('Ribeira had less water because the pump stopped and we will make it up'), [{ type: 'water', systemId: 'S2', reason: 'Pump or generator stopped', less: true, makeUp: true }]);
  assert.deepEqual(facts('A Ribeira levou menos água porque a bomba parou'), [{ type: 'water', systemId: 'S2', reason: 'Pump or generator stopped', less: true, makeUp: null }]);
  assert.deepEqual(facts('10 kg of water conditioner arrived'), [{ type: 'delivery', productId: 'pc', amount: 10 }]);
  assert.deepEqual(facts('The leaf samples from Ribeira were sent to the lab'), [{ type: 'sample', sampleId: 's2' }]);
  assert.deepEqual(facts('The drip lines in Cerro are at 60 percent'), [{ type: 'work', workId: 'k2', pct: 60 }]);
});

test('a meter reading below the last one cannot be saved', () => {
  const state = as('wa');
  assert.equal(missing(hear(state, 'Tractor 2 took 80 litres at 1600 hours')[0], state), 'meter');
});

test('saving a worker report ticks the task, opens the repair and gives the coordinator one card', () => {
  const next = save(as('wa'), 'I cleaned the filters at Ribeira and a valve at Moinho is broken. We need two valves. Xavier should mow at Cerro');
  assert.equal(next.tasks.find(x => x.id === 't4')!.done, true);
  assert.equal(next.tasks.length, seedState().tasks.length); // the request waits for the coordinator
  assert.deepEqual([next.repairs[0].place, next.repairs[0].text], ['Moinho', 'A valve is broken']);
  assert.deepEqual(next.inbox[0].lines.map(l => l.kind), ['done', 'repair', 'need', 'request']);
  const report = weeklySections(next, demoWater.systems, demoDevices, demoHullSplit, demoRecipes, '2027-06-24', TODAY);
  assert.ok(report.find(s => s.title === 'Items needed')!.lines.some(l => l.key === 'We need two valves'));
  assert.ok(next.log.some(e => e.line.key === 'Done: {task}, {place}' && e.line.vars!.place === 'Ribeira' && e.at > seedState().log[0].at));
});

test('finished work that was not on the list is recorded as done', () => {
  const next = save(as('wb'), 'I painted the gate');
  const added = next.tasks[next.tasks.length - 1];
  assert.deepEqual([added.text, added.ownerId, added.done], ['Paint the gate', 'wb', true]);
});

test('a coordinator hands out a task for tomorrow', () => {
  const next = save(as('coord'), 'Afonso cleans the filters at Cerro tomorrow');
  const task = next.tasks[next.tasks.length - 1];
  assert.deepEqual([task.text, task.ownerId, task.date, task.blockId], ['Clean the filters', 'wa', '2027-07-01', 'B-01']);
});

test('pieces repeated by some Android phones are not said twice', () => {
  assert.equal(joinSpeech(['', 'clean', 'clean the filters', 'mow at Cerro ']), 'clean the filters. mow at Cerro.');
});

test('the ways people wrap a job: wishes, "can", "remind", a day or a place first', () => {
  const kinds = (id: string, said: string) => hear(as(id), said).map(l => [l.kind, l.personId, l.text]);
  assert.deepEqual(kinds('coord', 'I want Afonso to clean the filters and Xavier to mow'), [['task', 'wa', 'Clean the filters'], ['task', 'wb', 'Mow']]);
  assert.deepEqual(kinds('coord', 'preciso que o Xavier arranje a vedação'), [['task', 'wb', 'Arranjar a vedação']]);
  assert.deepEqual(kinds('coord', 'can someone order gloves'), [['task', null, 'Order gloves']]);
  assert.deepEqual(kinds('coord', 'Afonso pump at Ribeira Xavier mowing at Chaparral').map(l => l[1]), ['wa', 'wb']);
  assert.deepEqual(kinds('owner', 'the fence must be ready on Friday').map(l => l.slice(0, 2)), [['task', null]]);
  assert.deepEqual(kinds('owner', 'Benedita check the price and call me').map(l => l[1]), ['coord', 'coord']);
  assert.deepEqual(kinds('coord', 'Xavier checks the drip line and call the pump company').map(l => l[1]), ['wb', null]); // it asks who calls
});

test('faults and needs in everyday words', () => {
  const kind = (said: string) => hear(as('wa'), said).map(l => l.kind);
  for (const said of ['tractor 2 has a flat tyre', "the generator won't start", 'o gerador não pega', 'o corta-relva avariou', 'a mangueira rebentou'])
    assert.deepEqual(kind(said), ['repair'], said);
  for (const said of ['we are running low on gloves', 'we have no more gloves', 'já não temos luvas', 'estamos sem gasóleo'])
    assert.deepEqual(kind(said), ['need'], said);
});
