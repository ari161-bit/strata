import { test } from 'node:test';
import assert from 'node:assert/strict';
import { match, rank } from '../src/fuzzy.js';

test('empty query matches everything with zero score', () => {
  assert.deepEqual(match('', 'Anything'), { score: 0, indices: [] });
  assert.deepEqual(match('   ', 'Anything'), { score: 0, indices: [] });
});

test('non-subsequences return null', () => {
  assert.equal(match('xyz', 'Open settings'), null);
  assert.equal(match('settingsx', 'Open settings'), null);
  assert.equal(match('toolong', 'tool'), null);
});

test('matching is case-insensitive', () => {
  assert.ok(match('OPEN', 'open file'));
  assert.ok(match('open', 'OPEN FILE'));
});

test('indices point at the matched characters', () => {
  const r = match('of', 'Open File');
  assert.deepEqual(r.indices, [0, 5]);
});

test('prefers word starts over mid-word letters', () => {
  // "gs" should hit G(it) S(tatus), not the "gs" inside "settings".
  const r = match('gs', 'Git Status of settings');
  assert.deepEqual(r.indices, [0, 4]);
});

test('prefers consecutive runs', () => {
  const r = match('the', 'Toggle theme');
  assert.deepEqual(r.indices, [7, 8, 9]);
});

test('camelCase humps count as word starts', () => {
  const r = match('gb', 'getBoundingRect');
  assert.deepEqual(r.indices, [0, 3]);
});

test('exact and prefix matches outrank scattered ones', () => {
  const exact = match('theme', 'Theme').score;
  const prefix = match('theme', 'Theme settings').score;
  const scattered = match('theme', 'The Home Menu').score;
  assert.ok(exact > prefix, 'exact > prefix');
  assert.ok(prefix > scattered, 'prefix > scattered');
});

test('rank orders by score and keeps input order on ties', () => {
  const items = [
    { title: 'Change theme' },
    { title: 'Copy install command' },
    { title: 'Toggle theme', keywords: ['dark', 'light'] },
    { title: 'Theme' },
  ];
  const out = rank('theme', items, (x) => x).map((r) => r.item.title);
  assert.equal(out[0], 'Theme');
  assert.deepEqual(out.slice(1), ['Change theme', 'Toggle theme']);
});

test('rank falls back to keywords without highlighting', () => {
  const items = [{ title: 'Toggle appearance', keywords: ['dark mode'] }];
  const [hit] = rank('dark', items, (x) => x);
  assert.ok(hit);
  assert.deepEqual(hit.indices, []);
});

test('rank respects the limit', () => {
  const items = Array.from({ length: 200 }, (_, i) => ({ title: `Item ${i}` }));
  assert.equal(rank('item', items, (x) => x, 10).length, 10);
});

test('stays fast on long strings', () => {
  const text = 'a'.repeat(2000) + 'needle';
  const t0 = performance.now();
  for (let i = 0; i < 50; i++) match('aaaaneedle', text);
  const ms = performance.now() - t0;
  assert.ok(ms < 1000, `took ${ms.toFixed(1)}ms`);
  assert.ok(match('needle', text));
});
