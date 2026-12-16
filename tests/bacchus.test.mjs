// bacchus-nauer integration: declaration is the vocabulary, generated
// artifacts are derived, vendored driver provides editor services.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TABLES, DECLARATION_HASH } from '../generated/euthymia/tables.mjs';
import { diagnostics, continuations } from '../vendor/bacchus-driver.mjs';

test('15 generated tables carry the declaration hash (drift tripwire)', () => {
  const hashFile = readFileSync(new URL('../generated/euthymia/declaration.hash', import.meta.url), 'utf8').trim();
  assert.equal(DECLARATION_HASH, hashFile);
  const names = TABLES.prims.map((p) => p.name).sort();
  assert.deepEqual(names, ['euclidean', 'invert', 'prob', 'rotate', 'thin']);
});

test('15 vendored driver diagnostics run over generated tables', () => {
  const result = diagnostics(TABLES, 'clip hats gen euclidean hits 7 steps 16');
  assert.ok(Array.isArray(result) || typeof result === 'object');
});

test('15 vendored driver continuations run over generated tables', () => {
  const text = 'clip hats gen ';
  const result = continuations(TABLES, text, text.length);
  assert.ok(result !== null && result !== undefined);
});
