import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frostNights, parseForecast, parseTypes, parseWarnings } from './ipma.ts';

// Shapes copied from IPMA's open data on 1 January 2027; the values are made up for the test.
const forecast = {
  owner: 'IPMA', dataUpdate: '2027-01-01T12:31:02',
  data: [
    { precipitaProb: '0.0', tMin: '1.5', tMax: '12.9', idWeatherType: 3, forecastDate: '2027-01-01' },
    { precipitaProb: '-99.0', tMin: '-99.0', tMax: '14', idWeatherType: 2, forecastDate: '2027-01-02' },
  ],
};

test('forecast days keep missing values empty, not zero', () => {
  const f = parseForecast(forecast);
  assert.equal(f.issued, '2027-01-01T12:31:02');
  assert.deepEqual(f.days[0], { date: '2027-01-01', min: 1.5, max: 12.9, rainPct: 0, typeId: 3 });
  assert.equal(f.days[1].min, null);
  assert.equal(f.days[1].rainPct, null);
});

test('a forecast without data is an error, not an empty week', () => {
  assert.throws(() => parseForecast({ owner: 'IPMA' }));
  assert.throws(() => parseForecast(null));
});

test('only real warnings for the area, sea state left out', () => {
  const w = parseWarnings([
    { idAreaAviso: 'BJA', awarenessTypeName: 'Tempo Frio', awarenessLevelID: 'yellow', startTime: '2027-01-02T00:00:00', endTime: '2027-01-02T09:00:00', text: '' },
    { idAreaAviso: 'BJA', awarenessTypeName: 'Nevoeiro', awarenessLevelID: 'green', startTime: '2027-01-01T00:00:00', endTime: '2027-01-04T00:00:00', text: '' },
    { idAreaAviso: 'BJA', awarenessTypeName: 'Agitação Marítima', awarenessLevelID: 'orange', startTime: '2027-01-01T00:00:00', endTime: '2027-01-02T00:00:00', text: '' },
    { idAreaAviso: 'EVR', awarenessTypeName: 'Vento', awarenessLevelID: 'red', startTime: '2027-01-01T00:00:00', endTime: '2027-01-02T00:00:00', text: '' },
  ]);
  assert.equal(w.length, 1);
  assert.equal(w[0].type, 'Tempo Frio');
  assert.throws(() => parseWarnings({}));
});

test('frost nights and weather names', () => {
  assert.deepEqual(frostNights(parseForecast(forecast).days).map(d => d.date), ['2027-01-01']);
  assert.deepEqual(parseTypes({ data: [{ idWeatherType: 3, descWeatherTypeEN: 'Partly cloudy', descWeatherTypePT: 'Céu pouco nublado' }] })[3], { en: 'Partly cloudy', pt: 'Céu pouco nublado' });
});
