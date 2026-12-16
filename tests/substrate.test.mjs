// slice 1 substrate tests; feature numbers refer to docs/slice-1.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  makeClock, makeSignal, sampleSignal, eventsFromSignal,
  makeGraph, addNode, connect,
  createProject, addScene, addTrack, addClip,
  transact, undo, redo,
  recordParam, captureTimeline, resolveClip,
  referenceDefinition, embedDefinition, resolveDefinition,
} from '../src/substrate.mjs';

test('1 layered clock converts musical/grid/micro both ways', () => {
  const c = makeClock({ bpm: 120, beatsPerBar: 4, stepsPerBar: 16 });
  assert.equal(c.barsToSeconds(1), 2);
  assert.equal(c.secondsToBars(2), 1);
  assert.equal(c.stepsToBars(16), 1);
  assert.equal(c.barsToSteps(0.5), 8);
  assert.equal(c.stepToSeconds(4), 0.5);
  assert.equal(c.quantum, 16);
  assert.equal(c.secondsToSamples(1, 48000), 48000);
});

test('2 signals: events vs curves is interpretation, not type', () => {
  const s = makeSignal([{ at: 0, value: 0 }, { at: 1, value: 1 }, { at: 2, value: 0 }]);
  assert.equal(sampleSignal(s, 0.5), 0.5); // curve reading interpolates
  const ev = eventsFromSignal(s, { threshold: 0.5 });
  assert.equal(ev.length, 1); // event reading: one crossing up
  assert.ok(ev[0].at > 0 && ev[0].at < 1);
});

test('3 graph: typed ports, role not type, feedback needs delay', () => {
  const g = makeGraph();
  addNode(g, { id: 'synth', role: 'instrument', ports: { out: [{ name: 'audio', type: 'audio' }] } });
  addNode(g, { id: 'wash', role: 'translator', ports: {
    in: [{ name: 'audio', type: 'audio' }], out: [{ name: 'visual', type: 'visual' }] } });
  addNode(g, { id: 'ears', role: 'effect', ports: { in: [{ name: 'visual', type: 'visual' }] } });
  connect(g, 'synth.audio', 'wash.audio');
  connect(g, 'wash.visual', 'ears.visual');
  assert.throws(() => connect(g, 'synth.audio', 'ears.visual'), /port type/);
  // sound -> visuals -> sound feedback must declare delay
  addNode(g, { id: 'sonify', role: 'translator', ports: {
    in: [{ name: 'visual', type: 'visual' }], out: [{ name: 'audio', type: 'audio' }] } });
  connect(g, 'wash.visual', 'sonify.visual');
  assert.throws(() => connect(g, 'sonify.audio', 'wash.audio'), /feedback.*delay/);
  connect(g, 'sonify.audio', 'wash.audio', { delay: 1 });
});

test('4 project model: scenes, tracks, visual clip modes', () => {
  const p = createProject();
  const scene = addScene(p, 'intro');
  const track = addTrack(scene, { name: 'wash', role: 'instrument', port: 'visual' });
  const clip = addClip(track, { name: 'glow', mode: 'accompanying', steps: [{ on: true }] });
  assert.equal(clip.mode, 'accompanying');
  assert.equal(p.scenes[0].tracks[0].port, 'visual');
});

test('5 reversibility: transactions undo and redo', () => {
  const p = createProject();
  transact(p, 'add scene', () => addScene(p, 'intro'));
  assert.equal(p.scenes.length, 1);
  assert.equal(undo(p), 'add scene');
  assert.equal(p.scenes.length, 0);
  assert.equal(redo(p), 'add scene');
  assert.equal(p.scenes.length, 1);
});

test('6 parameter recording: values + provenance, never positions', () => {
  const p = createProject();
  recordParam(p, {
    track: 'drums', param: 'cutoff',
    points: [{ at: 0, value: 0.2 }, { at: 8, value: 0.8 }],
    source: 'xy', binding: { x: 'cutoff', range: [0, 1], curve: 'linear' },
  });
  assert.equal(p.params[0].provenance.source, 'xy');
  assert.equal(p.params[0].provenance.binding.x, 'cutoff');
  assert.throws(() => recordParam(p, {
    track: 'drums', param: 'cutoff', points: [{ at: 0, x: 0.5, y: 0.5 }], source: 'xy',
  }), /position/);
});

test('7 timeline capture: launches precipitate into segments + events', () => {
  const p = createProject();
  const scene = addScene(p, 'intro');
  const track = addTrack(scene, { name: 'drums', role: 'instrument', port: 'audio' });
  addClip(track, { name: 'kick', steps: [
    { on: true, note: 36, vel: 0.9 }, { on: false }, { on: false }, { on: false },
    { on: true, note: 36, vel: 0.9 }, { on: false }, { on: false }, { on: false },
    { on: true, note: 36, vel: 0.9 }, { on: false }, { on: false }, { on: false },
    { on: true, note: 36, vel: 0.9 }, { on: false }, { on: false }, { on: false },
  ] });
  p.launches.push({ scene: 'intro', bars: 2 }, { scene: 'intro', bars: 1 });
  const tl = captureTimeline(p);
  assert.equal(tl.segments.length, 2);
  assert.equal(tl.segments[1].startBar, 2);
  assert.equal(tl.events.length, 12); // 4 hits/bar * 3 bars
  assert.equal(tl.events[0].note, 36);
  assert.equal(tl.events[4].bar, 1);
});

test('8 definitions: reference pins version, embed carries source', () => {
  const p = createProject();
  referenceDefinition(p, 'stock-synth', '1.2.0');
  embedDefinition(p, 'my-synth', 'import("stdfaust.lib"); process = os.osc(440);');
  assert.deepEqual(resolveDefinition(p, 'stock-synth'), { kind: 'reference', name: 'stock-synth', version: '1.2.0' });
  assert.equal(resolveDefinition(p, 'my-synth').kind, 'embed');
  assert.throws(() => resolveDefinition(p, 'nope'), /unknown definition/);
});

test('resolveClip returns literal steps unchanged', () => {
  const steps = [{ on: true, note: 60 }, { on: false }];
  assert.deepEqual(resolveClip({ name: 'x', steps }), steps);
});
