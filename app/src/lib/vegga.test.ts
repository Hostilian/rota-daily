import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayOf, findLayout, flowGap, lastDays, lastWatered, summarize } from './vegga.ts';

// Made-up rows in the layouts the farm's exports use (two title lines, then the header).
const d = (s: string) => new Date(`${s}Z`);
const bulk = [
  [null, null, 'Historial de sectores'],
  [],
  ['Desde', 'Hasta', 'Equipo', 'Número de serie', 'Nombre de equipo', 'Tipo de equipo', 'Nombre de la parcela', 'Sector', 'Nombre del sector', 'Tiempo (hh:mm:ss)', 'Volumen (m3)', 'C.Real', 'Unidades caudal', 'C.Previsto', 'Desviación C.(%)'],
  [d('2026-11-10T06:00:00'), d('2026-11-10T08:00:00'), 1, 11, 'SISTEMA EXEMPLO', 'A4000', null, 3, 'Sector 3', '02:00:00', 40, 18, 'm3/h', 20, -10],
  [d('2026-11-11T06:00:00'), d('2026-11-11T08:00:00'), 1, 11, 'SISTEMA EXEMPLO', 'A4000', null, 3, 'Sector 3', '02:00:00', 30, 14, 'm3/h', 20, -30],
  [d('2026-11-11T06:00:00'), d('2026-11-11T07:00:00'), 1, 11, 'SISTEMA EXEMPLO', 'A4000', null, 10, 'Sector 10', '01:00:00', 0, 0, 'm3/h', 0, 0],
  [d('2026-11-11T06:00:00'), null, 1, 11, 'SISTEMA EXEMPLO', 'A4000', null, 4, 'Sector 4', '01:00:00', null, 0, 'm3/h', 0, 0],
  [],
];

test('the layout is found under the title lines, and an unknown sheet is not guessed', () => {
  assert.equal(findLayout(bulk)?.layout, 'bulk_es');
  assert.equal(findLayout([['Fecha', 'Valor']]), null);
  assert.equal(summarize([['a'], ['b']]), null);
});

test('days come from dates, Excel day numbers or text, as the controller wrote them', () => {
  assert.equal(dayOf(d('2026-11-10T23:30:00')), '2026-11-10');
  assert.equal(dayOf(46336), '2026-11-10');
  assert.equal(dayOf('10/11/2026 06:00'), '2026-11-10');
  assert.equal(dayOf(''), null);
});

test('sectors add up per day; a row without volume is counted as skipped, not as zero', () => {
  const s = summarize(bulk, 'x')!;
  assert.equal(s.rows, 4);
  assert.equal(s.skipped, 1);
  assert.deepEqual([s.from, s.to], ['2026-11-10', '2026-11-11']);
  const s3 = s.channels.find(c => c.name === 'Sector 3')!;
  assert.equal(s3.device, 'SISTEMA EXEMPLO');
  assert.equal(lastDays(s3.volume, s.to!, 7), 70);
  assert.equal(lastDays(s3.volume, s.to!, 1), 30);
  assert.equal(flowGap(s3), -20); // 32 m³/h measured against 40 planned
  const s10 = s.channels.find(c => c.name === 'Sector 10')!;
  assert.equal(lastWatered(s10), null);
  assert.equal(flowGap(s10), null); // no planned flow recorded
});

test('water meters keep their own unit and the leak the controller counted', () => {
  const rows = [
    ['Contadores'], [],
    ['Desde', 'Hasta', 'Sensor', 'Nombre', 'Volumen', 'Fuga', 'Unidades', 'Media Caudal', 'Unidades Caudal'],
    [d('2026-11-24T00:00:00'), d('2026-11-25T00:00:00'), 1, 'Contador 1', 12.5, 0, 'm3', 3, 'm3/h'],
    [d('2026-11-25T00:00:00'), d('2026-11-26T00:00:00'), 1, 'Contador 1', 10, 0.4, 'm3', 3, 'm3/h'],
    [d('2026-11-25T00:00:00'), d('2026-11-26T00:00:00'), 2, 'Contador 2', 800, 0, 'L', 1, 'L/h'],
  ];
  const s = summarize(rows, 'Exemplo')!;
  assert.equal(s.layout, 'counter_es');
  const [m1, m2] = s.channels;
  assert.equal(m1.kind, 'meter');
  assert.equal(m1.unit, 'm³');
  assert.equal(m2.unit, 'L');
  assert.equal(lastDays(m1.volume, s.to!, 7), 22.5);
  assert.equal(lastDays(m1.leak, s.to!, 7), 0.4);
});

test('only the last weeks are kept', () => {
  const rows = [['t'], [], ['De', 'Até', 'Dispositivo', 'Nome do dispositivo', 'Setor', 'Nome do setor', 'Tempo (hh:mm:ss)', 'Volume (m³)'],
    [d('2026-01-01T06:00:00'), null, 7, 'Exemplo', 1, 'S1', '01:00:00', 5],
    [d('2026-04-30T06:00:00'), null, 7, 'Exemplo', 1, 'S1', '01:00:00', 6]];
  const s = summarize(rows, '', 60)!;
  assert.deepEqual(Object.keys(s.channels[0].volume), ['2026-04-30']);
  assert.equal(s.from, '2026-01-01'); // the file's own range is still reported
});
