// slice 3 drum logic: features numbered in docs/slice-3.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  VOICES, makeCompanion, makePads, velocityFromTouch, makeDrumClip,
  recordHit, hitsAtStep, driveCompanionAtStep, feedCompanion,
  setVoiceParam, applyXyToCompanion, DRUM_XY_BINDING,
} from '../src/drums.mjs';
import { createProject, addScene, addTrack, addClip, resolveClip, captureTimeline } from '../src/substrate.mjs';
import { launchScene } from '../src/faces.mjs';
import { print, parse } from '../src/dsl.mjs';

test('1 companion: eight voices, synth primary, per-voice parameter space', () => {
  const c = makeCompanion();
  assert.equal(VOICES.length, 8);
  assert.equal(c.face, 'synth');
  assert.equal(c.sampledRevealed, false);
  for (const v of VOICES) {
    const voice = c.voices[v.id];
    assert.equal(voice.source, 'synth');
    for (const p of ['pitch', 'decay', 'tone']) assert.equal(typeof voice.params[p], 'number');
  }
  setVoiceParam(c, 'kick', 'decay', 0.9);
  assert.equal(c.voices.kick.params.decay, 0.9);
  setVoiceParam(c, 'kick', 'decay', 99); // clamped to declared range
  assert.ok(c.voices.kick.params.decay <= 1);
  assert.throws(() => setVoiceParam(c, 'kazoo', 'decay', 0.5), /unknown voice/);
});

test('2 the seam: pads drive any trigger target; sequencer drives companion without pads', () => {
  const heard = [];
  const fakeSynth = { trigger: (voice, vel) => heard.push([voice, vel]) };
  const pads = makePads({ target: fakeSynth });
  pads.hit('kick', 0.8);
  assert.deepEqual(heard, [['kick', 0.8]]);

  const c = makeCompanion();
  const triggered = [];
  c.onTrigger = (voice, vel) => triggered.push([voice, vel]);
  const clip = makeDrumClip('kit');
  recordHit(clip, { voice: 'kick', at: 0, vel: 1 });
  recordHit(clip, { voice: 'hat', at: 0, vel: 0.5 });
  recordHit(clip, { voice: 'snare', at: 4, vel: 0.9 });
  driveCompanionAtStep(c, clip, 0);
  assert.deepEqual(triggered, [['kick', 1], ['hat', 0.5]]);
  driveCompanionAtStep(c, clip, 1);
  assert.equal(triggered.length, 2); // nothing at step 1
});

test('3 velocity from touch: pressure wins, position fallback, clamped', () => {
  assert.equal(velocityFromTouch({ pressure: 0.7, x: 0, y: 0 }), 0.7);
  const center = velocityFromTouch({ pressure: 0, x: 0.5, y: 0.5 });
  const corner = velocityFromTouch({ pressure: 0, x: 0, y: 0 });
  assert.ok(center > corner);
  assert.ok(corner >= 0.15 && center <= 1);
  assert.equal(velocityFromTouch({ pressure: 2, x: 0.5, y: 0.5 }), 1);
});

test('4 hits record as triggers + provenance, never pad state; quantize toggle', () => {
  const clip = makeDrumClip('kit');
  recordHit(clip, { voice: 'kick', at: 3.7, vel: 0.8, quantize: true });
  recordHit(clip, { voice: 'snare', at: 4.3, vel: 0.9, quantize: false });
  const [kick, snare] = clip.hits;
  assert.equal(kick.step, 4); // snapped to grid
  assert.equal(snare.step, 4.3); // micro-timing kept
  assert.equal(kick.provenance.source, 'drum-pads');
  for (const hit of clip.hits) {
    assert.equal('x' in hit, false);
    assert.equal('y' in hit, false);
    assert.equal('pressure' in hit, false);
  }
  // wraps into the bar
  recordHit(clip, { voice: 'hat', at: 16.2, vel: 0.4, quantize: true });
  assert.equal(clip.hits.find((h) => h.voice === 'hat').step, 0);
  // resolves to steps for minis/sequencer
  const steps = resolveClip(clip);
  assert.equal(steps.length, 16);
  assert.equal(steps[4].on, true);
  assert.equal(steps[1].on, false);
});

test('4 drum clips launch with scenes and fossilize with voice named', () => {
  const project = createProject();
  const scene = addScene(project, 'alpha');
  const track = addTrack(scene, { name: 'drums' });
  const clip = makeDrumClip('kit');
  recordHit(clip, { voice: 'kick', at: 0, vel: 1 });
  recordHit(clip, { voice: 'snare', at: 4, vel: 0.9 });
  addClip(track, clip);
  launchScene(project, 'alpha', 2);
  const fossil = captureTimeline(project);
  assert.deepEqual(fossil.segments, [{ scene: 'alpha', startBar: 0, bars: 2 }]);
  const voices = fossil.events.map((e) => [e.bar, e.step, e.voice]);
  assert.deepEqual(voices, [[0, 0, 'kick'], [0, 4, 'snare'], [1, 0, 'kick'], [1, 4, 'snare']]);
});

test('5 sampled face is undiscovered until fed a recording of your own', () => {
  const c = makeCompanion();
  assert.equal(c.sampledRevealed, false);
  feedCompanion(c, { voice: 'snare', name: 'bus-stop-clap', source: 'mic' });
  assert.equal(c.sampledRevealed, true);
  assert.equal(c.voices.snare.source, 'sample');
  assert.equal(c.voices.snare.sample.name, 'bus-stop-clap');
  assert.equal(c.voices.snare.sample.source, 'mic');
  // sample parameter space lives in the instrument
  setVoiceParam(c, 'snare', 'trimStart', 0.1);
  setVoiceParam(c, 'snare', 'trimEnd', 0.8);
  assert.equal(c.voices.snare.params.trimStart, 0.1);
  // other voices stay synth until fed
  assert.equal(c.voices.kick.source, 'synth');
});

test('6 xy pad rebinds to companion tone/decay across voices', () => {
  const c = makeCompanion();
  assert.equal(DRUM_XY_BINDING.x.param, 'tone');
  assert.equal(DRUM_XY_BINDING.y.param, 'decay');
  applyXyToCompanion(c, { tone: 0.25, decay: 0.75 });
  for (const v of VOICES) {
    assert.equal(c.voices[v.id].params.tone, 0.25);
    assert.equal(c.voices[v.id].params.decay, 0.75);
  }
});

test('7 dsl prints and parses drum state round-trip', () => {
  const project = createProject({ tempo: 112 });
  project._ground = { tempo: true, meter: true, grid: true };
  const scene = addScene(project, 'alpha');
  const track = addTrack(scene, { name: 'drums' });
  const clip = makeDrumClip('kit');
  recordHit(clip, { voice: 'kick', at: 0, vel: 1 });
  recordHit(clip, { voice: 'hat', at: 2, vel: 0.45 });
  recordHit(clip, { voice: 'snare', at: 4.5, vel: 0.9, quantize: false });
  addClip(track, clip);
  const c = makeCompanion();
  setVoiceParam(c, 'kick', 'decay', 0.8);
  feedCompanion(c, { voice: 'snare', name: 'bus-stop-clap', source: 'mic' });
  project.companion = c;

  const text = print(project);
  assert.match(text, /clip kit drums/);
  assert.match(text, /hit kick step 0 vel 1/);
  assert.match(text, /voice kick .*decay 0\.8/);
  assert.match(text, /voice snare .*source sample sample bus-stop-clap from mic/);

  const reparsed = parse(text);
  assert.equal(print(reparsed), text); // canonical round-trip identity
  const reClip = reparsed.scenes[0].tracks[0].clips[0];
  assert.deepEqual(
    reClip.hits.map((h) => [h.voice, h.step, h.vel]),
    [['kick', 0, 1], ['hat', 2, 0.45], ['snare', 4.5, 0.9]]);
  assert.equal(reparsed.companion.voices.snare.source, 'sample');
  assert.equal(reparsed.companion.sampledRevealed, true);
});
