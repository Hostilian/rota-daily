import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ptDictionary } from './i18nDict.ts';
import { seedState } from './data.ts';
import { DEMO_ZONES } from './lib/zonesDemo.ts';
import { checkFirst } from './lib/checkFirst.ts';
import { demoBloom, demoProbes, demoWater, demoWeeklyReport, weeklyReportSections } from './lib/reportTemplates.ts';

// Every English text shown on screen needs a Portuguese entry. This test fails when one is missing.
const SOURCE = new URL('.', import.meta.url).pathname;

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

// Literal keys passed to t(), and literal display values of label/text/source and the band tables.
function literalsIn(text: string): string[] {
  const found: string[] = [];
  for (const m of text.matchAll(/\bt\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g)) found.push(m[1] ?? m[2]);
  for (const m of text.matchAll(/\b(?:label|text|source|name|reason):\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g)) found.push(m[1] ?? m[2]);
  for (const m of text.matchAll(/^\s*(?:lower|middle|higher|nodata):\s*'((?:[^'\\]|\\.)*)'/gm)) found.push(m[1]);
  return found.map(unescape);
}

// Demo seed and report templates: their text reaches the screen through t() at render time.
function seedTexts(): string[] {
  const json = JSON.stringify({ seed: seedState(), checks: checkFirst(seedState().blocks, demoWater.systems, demoProbes), demoWater, demoWeeklyReport, weeklyReportSections, demoBloom, zones: DEMO_ZONES });
  return [...json.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(m => m[1]).filter(s => s.includes(' ') || s.includes('(demo)'));
}

test('every English text shown on screen has a Portuguese entry', () => {
  const found = new Set<string>();
  for (const file of sourceFiles(SOURCE)) {
    if (file.endsWith('i18nDict.ts') || file.endsWith('/i18n.ts')) continue;
    for (const key of literalsIn(readFileSync(file, 'utf8'))) found.add(key);
  }
  for (const key of seedTexts()) found.add(unescape(key));
  const missing = [...found].filter(key => /[A-Za-z]/.test(key) && !(key in ptDictionary));
  assert.deepEqual(missing.sort(), []);
});
