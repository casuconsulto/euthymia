// slice 2 face logic: features numbered in docs/slice-2.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  XY_BINDING, xyToParams, paramsToXy, makeXyRecorder, ghostAt,
  toggleStep, dragStep, stepState, launchScene, openingStep, OPENING,
} from '../src/faces.mjs';
import { createProject, addScene, addTrack, addClip, resolveClip, captureTimeline } from '../src/substrate.mjs';
import { makeGeneratedClip, regenerate } from '../src/generate.mjs';
import { print, parse } from '../src/dsl.mjs';

test('1 xy binding maps pad to params and inverts for the ghost', () => {
  const p = xyToParams(XY_BINDING, 0, 0);
  assert.equal(p.cutoff, XY_BINDING.x.min);
  assert.equal(p.resonance, XY_BINDING.y.min);
  const q = xyToParams(XY_BINDING, 1, 1);
  assert.equal(q.cutoff, XY_BINDING.x.max);
  const mid = xyToParams(XY_BINDING, 0.5, 0.25);
  const back = paramsToXy(XY_BINDING, mid);
  assert.ok(Math.abs(back.x - 0.5) < 1e-9 && Math.abs(back.y - 0.25) < 1e-9);
  // clamped outside the pad
  assert.deepEqual(xyToParams(XY_BINDING, 2, -1), xyToParams(XY_BINDING, 1, 0));
});

test('2 touch mode records parameter values + provenance, never positions', () => {
  const project = createProject();
  const rec = makeXyRecorder(project, { track: 'pulse' }); // default touch
  assert.equal(rec.mode, 'touch');
  rec.down(0.2, 0.8, 0);
  rec.move(0.6, 0.4, 4);
  rec.up(8);
  rec.move(0.9, 0.9, 10); // released: touch springs back, nothing records
  const records = rec.flush();
  assert.equal(records.length, 2); // cutoff + resonance
  for (const r of records) {
    assert.equal(r.provenance.source, 'xy-pad');
    assert.deepEqual(r.provenance.binding, XY_BINDING);
    for (const point of r.points) {
      assert.equal('x' in point, false);
      assert.equal('y' in point, false);
      assert.equal(typeof point.value, 'number');
    }
  }
  assert.equal(project.params.length, 2);
  assert.equal(rec.pending, 0); // flushed; empty flush must not erase fossils
});

test('2 latch keeps recording after release until the loop returns; write replaces', () => {
  const project = createProject();
  const rec = makeXyRecorder(project, { track: 'pulse', mode: 'latch' });
  rec.down(0.1, 0.1, 0);
  rec.up(2);
  rec.move(0.5, 0.5, 6); // latched: still writing
  rec.loopReturn();
  rec.move(0.9, 0.9, 9); // loop returned: latch released
  const [cutoff] = rec.flush();
  assert.deepEqual(cutoff.points.map((p) => p.at), [0, 6]);

  const p2 = createProject();
  const w = makeXyRecorder(p2, { track: 'pulse', mode: 'write' });
  w.down(0.3, 0.3, 4);
  w.up(6);
  w.move(0.7, 0.7, 8); // write: replaces from playhead even unheld
  const [wc] = w.flush();
  assert.deepEqual(wc.points.map((p) => p.at), [4, 8]);
});

test('3 ghost inverts recorded values through the binding snapshot', () => {
  const project = createProject();
  const rec = makeXyRecorder(project, { track: 'pulse' });
  rec.down(0.25, 0.75, 0);
  rec.move(0.75, 0.25, 8);
  rec.up(8);
  rec.flush();
  const ghost = ghostAt(project, 'pulse', 4); // halfway, interpolated in value space
  assert.ok(Math.abs(ghost.x - 0.6) < 0.02); // log curve: value midpoint sits right of pad midpoint
  assert.ok(Math.abs(ghost.y - 0.5) < 0.05);
  assert.equal(ghostAt(createProject(), 'pulse', 0), null);
});

function genClip() {
  return makeGeneratedClip({
    name: 'pulse',
    gen: { prim: 'euclidean', slots: { hits: 3, steps: 16, note: 36, vel: 0.9 } },
  });
}

test('4 tap toggles; generated edits are override deltas surviving regeneration', () => {
  const clip = genClip();
  const before = resolveClip(clip).map((s) => s.on);
  toggleStep(clip, 1); // was off -> on, as a delta
  assert.equal(resolveClip(clip)[1].on, !before[1]);
  assert.ok(clip.overrides[1]);
  regenerate(clip, { hits: 5 }); // scrub generator: delta survives
  assert.equal(resolveClip(clip)[1].on, true);
  toggleStep(clip, 1); // toggle back off
  assert.equal(resolveClip(clip)[1].on, false);

  const literal = { name: 'lit', steps: Array.from({ length: 16 }, () => ({ on: false })) };
  toggleStep(literal, 0);
  assert.equal(literal.steps[0].on, true);
  assert.equal(literal.steps[0].note, 36);
});

test('4 drag adjusts pitch/velocity clamped; step state reports provenance', () => {
  const clip = genClip();
  const onIndex = resolveClip(clip).findIndex((s) => s.on);
  dragStep(clip, onIndex, 'pitch', 5);
  assert.equal(resolveClip(clip)[onIndex].note, 41);
  dragStep(clip, onIndex, 'velocity', 10);
  assert.equal(resolveClip(clip)[onIndex].vel, 1);
  dragStep(clip, onIndex, 'pitch', -100);
  assert.equal(resolveClip(clip)[onIndex].note, 0);
  const state = stepState(clip, onIndex);
  assert.equal(state.generated, true);
  assert.equal(state.overridden, true);
  assert.equal(state.provenance.prim, 'euclidean');
  const lit = { name: 'l', steps: [{ on: true, note: 40, vel: 0.5 }] };
  assert.deepEqual(stepState(lit, 0), { on: true, note: 40, vel: 0.5, generated: false, overridden: false, provenance: null });
});

test('5 launching scenes precipitates a timeline fossil, no homework', () => {
  const project = createProject();
  const a = addScene(project, 'alpha');
  addClip(addTrack(a, { name: 'pulse' }), genClip());
  const b = addScene(project, 'beta');
  addClip(addTrack(b, { name: 'pulse' }), { name: 'lit', steps: [{ on: true, note: 40, vel: 1 }] });
  launchScene(project, 'alpha');
  launchScene(project, 'alpha');
  launchScene(project, 'beta');
  const fossil = captureTimeline(project);
  assert.deepEqual(fossil.segments.map((s) => s.scene), ['alpha', 'beta']);
  assert.equal(fossil.bars, 3);
  assert.ok(fossil.events.length > 0);
  assert.throws(() => launchScene(project, 'nope'), /unknown scene/);
});

test('6 dsl face prints the visible project; touch edits appear in text', () => {
  const project = createProject();
  const scene = addScene(project, 'alpha');
  const clip = genClip();
  addClip(addTrack(scene, { name: 'pulse' }), clip);
  toggleStep(clip, 1);
  const text = print(project);
  assert.match(text, /scene alpha/);
  assert.match(text, /gen euclidean/);
  assert.match(text, /override pulse step 1 on/);
  // xy recordings print with their binding snapshot and parse back
  const rec = makeXyRecorder(project, { track: 'pulse' });
  rec.down(0.5, 0.5, 0);
  rec.up(0);
  rec.flush();
  const withParam = print(project);
  assert.match(withParam, /param cutoff track pulse points 0:[\d.]+ source xy-pad binding x=cutoff:200\.\.8000:log y=resonance:0\.5\.\.20:lin/);
  const reparsed = parse(withParam);
  assert.equal(reparsed.params.length, 2);
  assert.deepEqual(reparsed.params[0].provenance.binding, XY_BINDING);
});

test('7 opening walks wandering -> grid; skip reaches grid from everywhere', () => {
  let s = 'wandering';
  const seen = [s];
  while (s !== 'grid') { s = openingStep(s, 'advance'); seen.push(s); }
  assert.deepEqual(seen, OPENING);
  for (const state of OPENING) assert.equal(openingStep(state, 'skip'), 'grid');
  assert.equal(openingStep('grid', 'advance'), 'grid');
});
