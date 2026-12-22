// slice 6: shell logic — navigation, context model, tempo, undo,
// record-arm unification. pure, node-tested; the dom shell projects it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VIEWS, nextView, prevView, contextModel, clampTempo, stepTempo,
  makeUndoStack, unifyRecordArm,
} from '../src/shell.mjs';

test('compartments have one order; swipe wraps; unknown falls home', () => {
  assert.deepEqual(VIEWS.map((v) => v.id),
    ['grid', 'xy', 'seq', 'drums', 'piano', 'visual', 'dsl']);
  assert.equal(nextView('grid'), 'xy');
  assert.equal(nextView('dsl'), 'grid'); // wraps: the box is round
  assert.equal(prevView('grid'), 'dsl');
  assert.equal(nextView('piano'), 'visual');
  assert.equal(nextView('visual'), 'dsl');
  assert.equal(prevView('piano'), 'drums');
  assert.equal(nextView('nope'), 'grid');
  assert.equal(prevView(undefined), 'grid');
  for (const v of VIEWS) assert.ok(v.label && v.glyph, 'dock needs glyph + label');
});

test('context model derives capture-relevant state in one place', () => {
  const m = contextModel({
    playing: true, scene: 'alpha', step: 5, bar: 3, tempo: 112,
    recordArm: true, quantize: false, saved: true, canUndo: true,
  });
  assert.equal(m.scene, 'alpha');
  assert.equal(m.tempo, 112);
  assert.equal(m.step, 5);
  assert.equal(m.armLabel, 'recording armed');
  assert.equal(m.quantizeLabel, 'quantize off');
  assert.equal(m.saveLabel, 'saved on this device');
  assert.equal(m.canUndo, true);
  const idle = contextModel({ playing: false, scene: 'beta', step: -1, tempo: 90 });
  assert.equal(idle.step, -1);
  assert.equal(idle.armLabel, 'recording off'); // default: not armed silently
  assert.equal(idle.saveLabel, 'not saved yet');
});

test('tempo clamps to a musical range and steps by one', () => {
  assert.equal(clampTempo(112), 112);
  assert.equal(clampTempo(20), 60);
  assert.equal(clampTempo(400), 180);
  assert.equal(clampTempo(112.6), 113);
  assert.equal(stepTempo(112, 1), 113);
  assert.equal(stepTempo(180, 1), 180);
  assert.equal(stepTempo(60, -1), 60);
});

test('undo stack walks, dedupes, truncates redo, enforces limit', () => {
  const u = makeUndoStack(3);
  assert.equal(u.undo(), null);
  u.push('a'); u.push('a'); // dedupe: same settled state twice
  u.push('b'); u.push('c');
  assert.equal(u.canUndo(), true);
  assert.equal(u.undo(), 'b');
  assert.equal(u.undo(), 'a');
  assert.equal(u.undo(), null);
  assert.equal(u.redo(), 'b');
  u.push('d'); // new branch truncates redo
  assert.equal(u.redo(), null);
  assert.equal(u.undo(), 'b');
  const big = makeUndoStack(2);
  big.push('1'); big.push('2'); big.push('3');
  assert.equal(big.undo(), '2');
  assert.equal(big.undo(), null); // '1' fell off the ring
});

test('legacy per-gadget record flags migrate to one arm', () => {
  assert.equal(unifyRecordArm({ drumRecord: true, pianoRecord: true }), true);
  assert.equal(unifyRecordArm({ drumRecord: false, pianoRecord: true }), false);
  assert.equal(unifyRecordArm({ drumRecord: true, pianoRecord: false }), false);
  assert.equal(unifyRecordArm({}), true); // fresh box: armed, as slices 3/5 shipped
  assert.equal(unifyRecordArm({ recordArm: false, drumRecord: true }), false);
});
