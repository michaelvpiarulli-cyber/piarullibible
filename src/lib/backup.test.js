import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBackup, importBackup, parseBackup } from './backup.js';

function storage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return { getItem: k => values.has(k) ? values.get(k) : null, setItem: (k, v) => values.set(k, v), removeItem: k => values.delete(k), values };
}
const wrap = entries => ({ app: 'piarulli-bible', version: 1, entries });

test('exports only application data and excludes account credentials', () => {
  const backup = createBackup(storage({ 'bible-plan-notes': '{"John 1:1":"A note"}', 'sb-secret-auth-token': 'private', other: 'value' }));
  assert.deepEqual(Object.keys(backup.entries), ['bible-plan-notes']);
  assert.equal(parseBackup(JSON.stringify(backup)).version, 1);
});

test('merges progress, journal entries, and note conflicts without deleting local work', () => {
  const store = storage({ 'bible-plan-progress': '{"d1-t0":true}', 'bible-plan-notes': '{"John 1:1":"Local"}', 'bible-plan-journal': '[{"id":"existing","kind":"prayer","text":"Local prayer"}]' });
  importBackup(store, wrap({ 'bible-plan-progress': '{"d2-t0":true,"d1-t0":false}', 'bible-plan-notes': '{"John 1:1":"Other","John 1:2":"Imported"}', 'bible-plan-journal': '[{"id":"existing","kind":"prayer","text":"Other"},{"id":"new","kind":"thought","text":"New reflection"}]' }));
  assert.deepEqual(JSON.parse(store.getItem('bible-plan-progress')), { 'd1-t0': true, 'd2-t0': true });
  assert.deepEqual(JSON.parse(store.getItem('bible-plan-notes')), { 'John 1:1': 'Local', 'John 1:2': 'Imported' });
  assert.equal(JSON.parse(store.getItem('bible-plan-journal')).length, 2);
  assert.equal(JSON.parse(store.getItem('bible-plan-journal'))[0].text, 'Local prayer');
});

test('keeps existing plan dates, merges missing dates, and preserves local ink', () => {
  const store = storage({ 'bible-plan-start-date': '2026-12-26', 'bible-plan-drawings-v2': '{"Genesis 1":[{"points":[[0.1,0.2,0.5]]}]}' });
  importBackup(store, wrap({ 'bible-plan-start-date': '2026-01-01', 'bible-plan-start-dates': '{"romans":"2026-12-20"}', 'bible-plan-drawings-v2': '{"Genesis 1":[{"points":[[0.3,0.4,0.5]]}],"John 1":[{"points":[]}]}' }));
  assert.equal(store.getItem('bible-plan-start-date'), '2026-12-26');
  assert.equal(JSON.parse(store.getItem('bible-plan-drawings-v2'))['Genesis 1'][0].points[0][0], 0.1);
  assert.ok(JSON.parse(store.getItem('bible-plan-drawings-v2'))['John 1']);
});

test('rejects malformed, foreign, prototype-bearing, and structurally invalid backups before writing', () => {
  for (const text of ['bad json', '{}', JSON.stringify(wrap({ arbitrary: 'bad' })), JSON.stringify(wrap({ 'bible-plan-notes': '[1]' })), JSON.stringify(wrap({ 'bible-plan-journal': '[{"id":"oops","text":42}]' })), '{"app":"piarulli-bible","version":1,"entries":{"__proto__":{}}}']) assert.throws(() => parseBackup(text));
});

test('restores previous data after storage fails partway through an import', () => {
  const store = storage({ 'bible-plan-notes': '{"John 1:1":"Local"}' });
  const set = store.setItem;
  store.setItem = (key, value) => { if (key === 'bible-plan-progress') throw new Error('QuotaExceededError'); set(key, value); };
  assert.throws(() => importBackup(store, wrap({ 'bible-plan-notes': '{"John 1:2":"New"}', 'bible-plan-progress': '{"d2-t0":true}' })), /existing data has been kept/);
  assert.equal(store.getItem('bible-plan-notes'), '{"John 1:1":"Local"}');
  assert.equal(store.getItem('bible-plan-progress'), null);
});
