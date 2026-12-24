import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedState } from '../data.ts';
import { dueFrom, proposalsFromTranscript } from './voice.ts';

test('due dates are read in English and Portuguese', () => {
  // 21 Dec 2026 is a Monday
  assert.equal(dueFrom('Check the pump tomorrow', '2026-12-21'), '2026-12-22');
  assert.equal(dueFrom('Finish the spray log by Friday', '2026-12-21'), '2026-12-25');
  assert.equal(dueFrom('Fix the fence in 3 days', '2026-12-21'), '2026-12-24');
  assert.equal(dueFrom('Verificar a bomba amanhã', '2026-12-21'), '2026-12-22');
  assert.equal(dueFrom('Limpar o filtro até sexta-feira', '2026-12-21'), '2026-12-25');
  assert.equal(dueFrom('Check the pump', '2026-12-21'), '2026-12-21');
});

test('transcript sentences become proposals with block, worker and due date', () => {
  const s = seedState();
  const out = proposalsFromTranscript(
    'Check the pump at Ribeira tomorrow. Set a goal to finish the spray log by Friday. Xavier sends photos of the drip line.',
    '2026-12-18',
    s.people,
    s.blocks,
    () => Math.random().toString(36).slice(2),
  );
  assert.equal(out.length, 3);
  assert.equal(out[0].kind, 'task');
  assert.equal(out[0].blockId, 'B-02');
  assert.equal(out[0].due, '2026-12-19');
  assert.equal(out[1].kind, 'goal');
  assert.equal(out[1].due, '2026-12-18');
  assert.equal(out[2].ownerId, 'wb');
  assert.ok(out.every(p => p.status === 'pending'));
});

test('Portuguese sentences become a task and a goal', () => {
  const s = seedState();
  const out = proposalsFromTranscript('Verificar a bomba na Ribeira amanhã. A meta é terminar o registo até sexta-feira.', '2026-12-21', s.people, s.blocks, () => 'x');
  assert.equal(out[0].kind, 'task');
  assert.equal(out[0].blockId, 'B-02');
  assert.equal(out[0].due, '2026-12-22');
  assert.equal(out[1].kind, 'goal');
  assert.equal(out[1].due, '2026-12-25');
});

test('block and worker names are recognised in Portuguese sentences', () => {
  const s = seedState();
  const out = proposalsFromTranscript('Verificar a bomba na Ribeira amanhã. O Xavier repara a linha no chaparral.', '2026-12-21', s.people, s.blocks, () => 'x');
  assert.equal(out[0].blockId, 'B-02');
  assert.equal(out[1].blockId, 'B-04');
  assert.equal(out[1].ownerId, 'wb');
});
