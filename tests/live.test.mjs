// slice 1 live-coding tests; feature numbers refer to docs/slice-1.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeTransport, makeLiveSession } from '../src/live.mjs';
import { parse } from '../src/dsl.mjs';

test('16 transport advances in bars at tempo', () => {
  const t = makeTransport({ bpm: 120, beatsPerBar: 4 });
  t.advance(2); // 2 seconds at 120bpm 4/4 = 1 bar
  assert.equal(t.bar, 1);
  t.advance(1);
  assert.equal(t.bar, 1.5);
});

test('16 queued edits apply at the next bar boundary, never mid-bar', () => {
  const project = parse('tempo 120\nscene a\ntrack t role instrument port audio\nclip c gen euclidean hits 3 steps 8\n');
  const session = makeLiveSession(project);
  session.transport.advance(1); // half a bar in
  session.queueEdit('hits 3 -> 5', (p) => {
    p.scenes[0].tracks[0].clips[0].gen.slots.hits = 5;
  });
  session.transport.advance(0.5); // still inside bar 0
  assert.equal(project.scenes[0].tracks[0].clips[0].gen.slots.hits, 3);
  session.transport.advance(0.6); // crosses into bar 1
  assert.equal(project.scenes[0].tracks[0].clips[0].gen.slots.hits, 5);
  assert.deepEqual(session.appliedEdits, [{ label: 'hits 3 -> 5', bar: 1 }]);
});

test('16 edit queued exactly on a boundary waits for the next one', () => {
  const project = parse('tempo 120\nscene a\n');
  const session = makeLiveSession(project);
  session.queueEdit('x', () => {});
  session.transport.advance(1.9);
  assert.equal(session.appliedEdits.length, 0);
  session.transport.advance(0.2);
  assert.equal(session.appliedEdits[0].bar, 1);
});
