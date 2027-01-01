import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoCrews, gaps, needsRegister, peakOnSite, register, registerCsv, repeatedNif, togglePresence, validNif, validNiss, weekOf, type Crews } from './crews.ts';

test('tax and social security numbers are checked with their check digit', () => {
  assert.equal(validNif('999999990'), true);
  assert.equal(validNif('999 999 990'), true);
  assert.equal(validNif('999999991'), false);
  assert.equal(validNif('12345'), false);
  assert.equal(validNif('99999999O'), false); // a letter O is not a zero
  assert.equal(validNiss('00000000009'), true);
  assert.equal(validNiss('00000000008'), false);
  assert.equal(validNiss(''), false);
});

test('an empty field is named as missing, never filled in', () => {
  const w = { id: 'x', crewId: 'c', name: 'Ana', address: '', nif: '', niss: '00000000009', phone: '912345678' };
  assert.deepEqual(gaps(w), ['name', 'address']); // the NIF and NISS are not asked for
});

test('the week runs Monday to Sunday', () => {
  assert.deepEqual([weekOf('2027-06-30')[0], weekOf('2027-06-30')[6]], ['2027-06-28', '2027-07-04']);
  assert.equal(weekOf('2027-07-04')[0], '2027-06-28');
});

test('the register lists everyone on site in the week, with their days and what is missing', () => {
  const c = demoCrews('2027-06-30');
  const week = weekOf('2027-06-30');
  const rows = register(c, week);
  assert.equal(rows.length, 10);
  const diogo = rows.find(r => r.worker.name === 'Diogo Exemplo')!;
  assert.deepEqual(diogo.days, ['2027-06-28', '2027-06-29']);
  assert.deepEqual(rows.find(r => r.worker.name === 'Elsa Exemplo')!.gaps, ['address']);
  assert.equal(peakOnSite(c, week), 12);
  assert.equal(needsRegister(c, week), true);
  assert.equal(repeatedNif(c).size, 0); // the demo's placeholder number is not a repeat
});

test('below 10 on site the register is not required; someone who left is still in that week', () => {
  let c: Crews = { crews: [{ id: 'c', company: 'X', kind: 'agency', work: 'Pruning' }], workers: [], presence: {}, ownStaff: 1 };
  c = { ...c, workers: [{ id: 'a', crewId: 'c', name: 'A B', address: 'x', nif: '999999990', niss: '00000000009', phone: '900000000', left: '2027-06-29' }] };
  c = togglePresence(c, '2027-06-28', 'a', true);
  const week = weekOf('2027-06-30');
  assert.equal(needsRegister(c, week), false);
  assert.equal(register(c, week).length, 1);
  assert.equal(register(togglePresence(c, '2027-06-28', 'a', false), week).length, 0);
});

test('the same real tax number twice is flagged', () => {
  const w = (id: string, nif: string) => ({ id, crewId: 'c', name: 'A B', address: 'x', nif, niss: '00000000009', phone: '900000000' });
  const c: Crews = { crews: [], workers: [w('a', '123456789'), w('b', '123 456 789'), w('c', '999999990'), w('d', '999999990')], presence: {}, ownStaff: 0 };
  assert.equal(validNif('123456789'), true);
  assert.deepEqual([...repeatedNif(c)], ['123456789']);
});

test('the file for the inspector has one line per person and quotes what needs it', () => {
  const week = weekOf('2027-06-30');
  const c = demoCrews('2027-06-30');
  c.workers[0] = { ...c.workers[0], address: 'Rua A; 2' };
  const csv = registerCsv(register(c, week), week, ['Name', 'Address', 'NIF', 'NISS', 'Phone', 'Company', ...week]);
  const lines = csv.trim().split('\r\n');
  assert.equal(lines.length, 11);
  assert.match(lines[1], /^Ana Exemplo;"Rua A; 2";;;900 000 000;"Podas Exemplo, Lda\.";X;X;X;;;;$/); // NIF and NISS left for the payroll
  assert.equal(csv.includes('999999990'), false);
});
