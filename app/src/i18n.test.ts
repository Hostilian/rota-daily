import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ptDictionary } from './i18nDict.ts';
import { seedState } from './data.ts';
import { SPLIT_MOMENT_TEXT } from './lib/bloom.ts';
import { checkFirst } from './lib/checkFirst.ts';
import { demoBloom, demoDevices, demoHullSplit, demoLabReports, demoRecipes, demoStageReminders, demoWater } from './lib/reportTemplates.ts';
import { REPAIR_STAGES } from './lib/machines.ts';
import { DEPTHS, SAMPLE_STAGES } from './lib/samples.ts';
import { GAP_REASONS, MAKE_UP_TEXT } from './lib/water.ts';
import { weeklySections } from './lib/weeklyReport.ts';
import { TERMS } from './lib/works.ts';

// Every English text shown on screen needs a Portuguese entry. This test fails when one is missing.
const SOURCE = fileURLToPath(new URL('.', import.meta.url));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'ui' ? [] : sourceFiles(path);
    return /\.tsx?$/.test(name) && !name.endsWith('.test.ts') ? [path] : [];
  });
}

function unescape(s: string): string {
  return s.replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\u2019/g, '\u2019');
}

// Literal keys passed to t(), both sides of t(x ? 'a' : 'b'), and literal display values.
function literalsIn(text: string): string[] {
  const found: string[] = [];
  for (const m of text.matchAll(/\bt\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g)) found.push(m[1] ?? m[2]);
  for (const m of text.matchAll(/\b(?:label|text|source|name|reason|title|key):\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g)) found.push(m[1] ?? m[2]);
  for (const m of text.matchAll(/\bt\([^'"()\n]*\? '((?:[^'\\]|\\.)*)' : '((?:[^'\\]|\\.)*)'/g)) found.push(m[1], m[2]);
  return found.map(unescape);
}

// Demo seed and report templates: their text reaches the screen through t() at render time.
function seedTexts(): string[] {
  const seed = seedState();
  const checks = checkFirst(seed, demoWater.systems, demoDevices, demoHullSplit, demoRecipes, '2027-06-30');
  const report = weeklySections(seed, demoWater.systems, demoDevices, demoHullSplit, demoRecipes, '2027-06-24', '2027-06-30');
  const json = JSON.stringify({ seed, checks, report, demoWater, demoBloom, demoDevices, demoStageReminders, demoRecipes, demoLabReports, DEPTHS, SAMPLE_STAGES, REPAIR_STAGES, GAP_REASONS, MAKE_UP_TEXT, SPLIT_MOMENT_TEXT, TERMS });
  return [...json.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(m => m[1]).filter(s => s.includes(' ') || s.includes('(demo)'));
}

test('every English text shown on screen has a Portuguese entry', () => {
  const found = new Set<string>();
  for (const file of sourceFiles(SOURCE)) {
    if (file.endsWith('i18nDict.ts') || file.endsWith('/i18n.ts')) continue;
    for (const key of literalsIn(readFileSync(file, 'utf8'))) found.add(key);
  }
  for (const key of seedTexts()) found.add(unescape(key));
  const seed = seedState();
  const proper = new Set([...seed.people, ...seed.blocks].map(x => x.name)); // names stay the same in both languages
  const missing = [...found].filter(key => !proper.has(key) && /[A-Za-z]/.test(key) && !(key in ptDictionary));
  assert.deepEqual(missing.sort(), []);
});

test('no Portuguese entry is left over from a removed screen', () => {
  const code = sourceFiles(SOURCE).filter(file => !file.endsWith('i18nDict.ts')).map(file => unescape(readFileSync(file, 'utf8'))).join('\n');
  assert.deepEqual(Object.keys(ptDictionary).filter(key => !code.includes(key)).sort(), []);
});
