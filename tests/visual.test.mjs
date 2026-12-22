// slice 7: visual toy logic — clip model, cue lane, gesture capture,
// accompany mapping, fossilize, translator math, brightness guard,
// audio features, musical state, frame plan. pure, node-tested.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PATTERNS, PATTERN_IDS, VISUAL_MODES, VISUAL_PARAMS,
  makeVisualClip, setVisualParam, recordCue, toggleCue, dragCue,
  recordVisualParams, effectiveParams, accompanyParams,
  fossilizeAccompaniment, makeTranslator, guardBrightness,
  audioFeatures, musicalState, visualFrame, frameFeatures,
  ensureVisual, VISUAL_XY_BINDING, applyXyToVisual, MAX_OPS,
  BRIGHTNESS_CAP, MAX_BRIGHTNESS_SLEW,
} from '../src/visual.mjs';
import { createProject, addScene, addTrack, addClip, resolveClip, captureTimeline } from '../src/substrate.mjs';
import { parse, print } from '../src/dsl.mjs';
import { serializeBox, deserializeBox, encodeShare, decodeShare } from '../src/persist.mjs';

test('pattern catalog: four shape-distinct patterns, teaching errors', () => {
  assert.deepEqual(PATTERN_IDS, ['rings', 'lattice', 'bloom', 'shards']);
  const shapes = PATTERN_IDS.map((id) => PATTERNS[id].shape);
  assert.equal(new Set(shapes).size, 4, 'identity by shape, never color alone');
  for (const id of PATTERN_IDS) assert.ok(PATTERNS[id].glyph, 'front panel speaks glyphs');
  assert.deepEqual(VISUAL_MODES, ['authored', 'accompanying']);
  assert.throws(() => makeVisualClip('x', { pattern: 'spiral' }), /unknown pattern "spiral".*rings/);
  assert.throws(() => makeVisualClip('x', { mode: 'auto' }), /unknown visual mode "auto"/);
  const clip = makeVisualClip('glow');
  assert.throws(() => setVisualParam(clip, 'hue', 0.5), /unknown visual param "hue"/);
});

test('clip model: defaults, clamping, seed kept', () => {
  const clip = makeVisualClip('glow', { mode: 'accompanying', pattern: 'bloom', seed: 42,
    params: { density: 2, spin: -1, spread: 0.25, react: 0.8 } });
  assert.equal(clip.kind, 'visual');
  assert.equal(clip.mode, 'accompanying');
  assert.equal(clip.visual.pattern, 'bloom');
  assert.equal(clip.visual.seed, 42);
  assert.equal(clip.visual.params.density, 1);
  assert.equal(clip.visual.params.spin, 0);
  assert.equal(clip.visual.params.spread, 0.25);
  assert.deepEqual(clip.cues, []);
  assert.deepEqual(clip.paramPoints, []);
  setVisualParam(clip, 'density', 0.3);
  assert.equal(clip.visual.params.density, 0.3);
  for (const p of VISUAL_PARAMS) assert.ok(p in clip.visual.params);
});

test('cues: record/toggle/drag, provenance, sorted, wraps', () => {
  const clip = makeVisualClip('glow');
  recordCue(clip, { step: 8, value: 0.7, source: 'cue-lane' });
  recordCue(clip, { step: 0, value: 1, source: 'cue-lane' });
  recordCue(clip, { step: 16, value: 0.4, source: 'seed' }); // wraps to 0, replaces
  assert.deepEqual(clip.cues.map((c) => c.step), [0, 8]);
  assert.equal(clip.cues[0].value, 0.4);
  assert.equal(clip.cues[0].provenance.source, 'seed');
  toggleCue(clip, 4);
  assert.ok(clip.cues.some((c) => c.step === 4 && c.value > 0));
  toggleCue(clip, 4);
  assert.ok(!clip.cues.some((c) => c.step === 4));
  dragCue(clip, 8, -0.9);
  assert.equal(clip.cues.find((c) => c.step === 8).value, 0.05); // floor, still a cue
});

test('gesture capture: param results + provenance, never coordinates', () => {
  const clip = makeVisualClip('glow');
  recordVisualParams(clip, { at: 2, params: { density: 0.6, spin: 0.3 }, source: 'visual-touch' });
  recordVisualParams(clip, { at: 2.1, params: { density: 0.61, spin: 0.31 }, source: 'visual-touch' });
  recordVisualParams(clip, { at: 6, params: { density: 0.9, spin: 0.8 }, source: 'visual-touch' });
  const density = clip.paramPoints.filter((p) => p.param === 'density');
  assert.equal(density.length, 2, 'near-identical points thin out');
  assert.equal(density[0].value, 0.6);
  assert.equal(density[0].provenance.source, 'visual-touch');
  const json = JSON.stringify(clip);
  assert.ok(!/"x"|"y"|clientX|pointer/.test(json), 'no coordinates land in the score');
  assert.throws(() => recordVisualParams(clip, { at: 1, params: { x: 0.5 } }), /unknown visual param/);
});

test('effective params: authored base + recorded points + cue intensity', () => {
  const clip = makeVisualClip('glow', { params: { density: 0.4, spin: 0.2, spread: 0.5, react: 0 } });
  recordCue(clip, { step: 0, value: 1 });
  recordCue(clip, { step: 8, value: 0.2 });
  recordVisualParams(clip, { at: 0, params: { density: 0.2 }, source: 'visual-touch' });
  recordVisualParams(clip, { at: 8, params: { density: 0.8 }, source: 'visual-touch' });
  const at0 = effectiveParams(clip, { pos: 0 });
  const at4 = effectiveParams(clip, { pos: 4 });
  const at8 = effectiveParams(clip, { pos: 8 });
  assert.ok(Math.abs(at0.density - 0.2) < 1e-9);
  assert.ok(Math.abs(at4.density - 0.5) < 1e-9, 'recorded curve interpolates');
  assert.ok(Math.abs(at8.density - 0.8) < 1e-9);
  assert.ok(at0.intensity > at8.intensity, 'cue lane sequences intensity');
  assert.ok(at4.intensity < at0.intensity && at4.intensity > 0, 'cue decays between steps');
});

test('accompanying derives from music and ignores authored cues', () => {
  const clip = makeVisualClip('glow', { mode: 'accompanying', params: { density: 0.1, react: 1 } });
  recordCue(clip, { step: 0, value: 1 });
  const quiet = effectiveParams(clip, { pos: 0, music: { level: 0, bass: 0, mid: 0, treble: 0, voices: 0, pitch: 0.5, step: 0 } });
  const loud = effectiveParams(clip, { pos: 0, music: { level: 0.9, bass: 0.9, mid: 0.7, treble: 0.8, voices: 4, pitch: 0.8, step: 0 } });
  assert.ok(loud.density > quiet.density + 0.3, 'louder music, denser visual');
  assert.ok(loud.intensity > quiet.intensity);
  assert.ok(quiet.intensity < 0.5, 'cue does not drive accompanying mode');
  for (const p of [...VISUAL_PARAMS, 'intensity']) {
    assert.ok(loud[p] >= 0 && loud[p] <= 1, `${p} bounded`);
  }
});

test('accompany mapping: step, voices, pitch each move something', () => {
  const base = { level: 0.5, bass: 0.5, mid: 0.5, treble: 0.5, voices: 2, pitch: 0.5, step: 0 };
  const a = accompanyParams(base);
  assert.notDeepEqual(accompanyParams({ ...base, step: 4 }), a);
  assert.ok(accompanyParams({ ...base, voices: 6 }).density > a.density);
  assert.ok(accompanyParams({ ...base, pitch: 0.95 }).spread !== a.spread);
  assert.ok(accompanyParams({ ...base, bass: 1 }).intensity > accompanyParams({ ...base, bass: 0 }).intensity);
});

test('fossilize: accompaniment samples become authored cues', () => {
  const clip = makeVisualClip('glow', { mode: 'accompanying', pattern: 'shards', seed: 9 });
  const samples = Array.from({ length: 16 }, (_, step) => ({ step, intensity: step % 4 === 0 ? 0.9 : 0.2 }));
  const fossil = fossilizeAccompaniment(clip, samples);
  assert.equal(fossil.mode, 'authored');
  assert.equal(fossil.visual.pattern, 'shards');
  assert.equal(fossil.cues.length, 16);
  assert.equal(fossil.cues[0].provenance.source, 'accompanying-fossil');
  assert.equal(clip.mode, 'accompanying', 'original untouched until applied');
  assert.deepEqual(clip.cues, []);
});

test('translator: damped, slew-limited, bounded under adversarial swings', () => {
  const tr = makeTranslator({ amount: 1 });
  let out = tr.update({ brightness: 0, motion: 0, centroid: 0.5 }, 1 / 60);
  const first = out.cutoff;
  out = tr.update({ brightness: 1, motion: 1, centroid: 1 }, 1 / 60);
  assert.ok(out.cutoff > first, 'brighter visual opens the filter');
  assert.ok(out.cutoff < first * 1.6, 'one frame cannot jump the cutoff (damping+slew)');
  for (let i = 0; i < 600; i++) {
    out = tr.update({ brightness: i % 2, motion: (i + 1) % 2, centroid: i % 2 }, 1 / 60);
    assert.ok(out.cutoff >= 120 && out.cutoff <= 9000, 'cutoff bounded');
    assert.ok(out.resonance >= 0.5 && out.resonance <= 14, 'resonance bounded');
    assert.ok(Number.isFinite(out.cutoff) && Number.isFinite(out.resonance));
  }
  const off = makeTranslator({ amount: 0 });
  const neutral = off.update({ brightness: 1, motion: 1, centroid: 1 }, 1 / 60);
  assert.ok(Math.abs(neutral.cutoffMul - 1) < 0.05, 'amount 0 is transparent');
});

test('brightness guard: cap + slew, no strobe by construction', () => {
  assert.ok(BRIGHTNESS_CAP <= 0.85);
  let b = 0;
  for (let i = 0; i < 120; i++) {
    const next = guardBrightness(b, i % 2 ? 1 : 0, 1 / 60);
    assert.ok(next <= BRIGHTNESS_CAP && next >= 0);
    assert.ok(Math.abs(next - b) <= MAX_BRIGHTNESS_SLEW / 60 + 1e-9,
      'per-frame luminance change is slew-limited');
    b = next;
  }
  // full black-to-cap takes at least half a second: no flash train
  assert.ok(BRIGHTNESS_CAP / MAX_BRIGHTNESS_SLEW >= 0.5);
});

test('audio features: bins to bands/centroid, silence is zeros', () => {
  const silence = audioFeatures(new Uint8Array(128));
  assert.deepEqual([silence.level, silence.bass, silence.treble], [0, 0, 0]);
  const low = new Uint8Array(128); low.fill(255, 0, 8);
  const high = new Uint8Array(128); high.fill(255, 96, 128);
  assert.ok(audioFeatures(low).bass > audioFeatures(low).treble);
  assert.ok(audioFeatures(high).treble > audioFeatures(high).bass);
  assert.ok(audioFeatures(high).centroid > audioFeatures(low).centroid);
  assert.ok(audioFeatures(low).level > 0 && audioFeatures(low).level <= 1);
});

test('musical state: voices, pitch, step read from the scene itself', () => {
  const p = createProject();
  const scene = addScene(p, 'alpha');
  addClip(addTrack(scene, { name: 'pulse' }),
    { name: 'pulse', steps: [{ on: true, note: 72, vel: 0.9 }, ...Array.from({ length: 15 }, () => ({ on: false }))] });
  addClip(addTrack(scene, { name: 'keys' }),
    { name: 'keys', kind: 'notes', length: 16, notes: [{ note: 60, step: 0, vel: 0.8, len: 2, provenance: { source: 'seed' } }] });
  const glow = makeVisualClip('glow', { mode: 'accompanying' });
  addClip(addTrack(scene, { name: 'visual', role: 'translator', port: 'visual' }), glow);
  const at0 = musicalState(scene, 0);
  assert.equal(at0.voices, 2, 'visual track does not count itself');
  assert.ok(at0.level > 0);
  assert.ok(at0.pitch > 0.4 && at0.pitch < 0.9);
  const at4 = musicalState(scene, 4);
  assert.equal(at4.voices, 0);
  assert.equal(at4.step, 4);
});

test('frame plan: deterministic, capped, shape-distinct, bounded', () => {
  const params = { density: 0.6, spin: 0.4, spread: 0.5, react: 0.5, intensity: 0.8 };
  const a = visualFrame({ pattern: 'rings', seed: 7, params, pos: 2.5, time: 1.2, width: 390, height: 500 });
  const b = visualFrame({ pattern: 'rings', seed: 7, params, pos: 2.5, time: 1.2, width: 390, height: 500 });
  assert.deepEqual(a.ops, b.ops, 'same seed, same frame');
  assert.ok(a.ops.length > 8 && a.ops.length <= MAX_OPS);
  assert.ok(a.brightness <= BRIGHTNESS_CAP);
  for (const op of a.ops) {
    assert.ok(op.alpha >= 0 && op.alpha <= 0.9);
    assert.ok(Number.isFinite(op.x) && Number.isFinite(op.y) && op.r > 0);
  }
  const shapes = PATTERN_IDS.map((pattern) =>
    visualFrame({ pattern, seed: 7, params, pos: 0, time: 0, width: 390, height: 500 }).ops[0].shape);
  assert.equal(new Set(shapes).size, 4);
  const sparse = visualFrame({ pattern: 'lattice', seed: 1, params: { ...params, density: 0.05 }, pos: 0, time: 0, width: 390, height: 500 });
  const dense = visualFrame({ pattern: 'lattice', seed: 1, params: { ...params, density: 1 }, pos: 0, time: 0, width: 390, height: 500 });
  assert.ok(dense.ops.length > sparse.ops.length, 'density scales the field');
  assert.ok(dense.ops.length <= MAX_OPS, 'even max density respects the op budget');
  const next = visualFrame({ pattern: 'rings', seed: 7, params, pos: 2.53, time: 1.216, width: 390, height: 500 });
  assert.ok(frameFeatures(next, a).motion < 0.7, 'motion does not saturate frame-to-frame');
  const feats = frameFeatures(a);
  for (const k of ['brightness', 'motion', 'centroid']) assert.ok(feats[k] >= 0 && feats[k] <= 1);
});

test('ensureVisual: pre-visual box gains both modes, idempotent', () => {
  const p = createProject();
  addScene(p, 'alpha'); addScene(p, 'beta');
  ensureVisual(p);
  const modes = p.scenes.map((s) => s.tracks.find((t) => t.port === 'visual').clips[0].mode);
  assert.deepEqual(modes, ['authored', 'accompanying'], "oz's both, visible in the founding box");
  const authored = p.scenes[0].tracks.find((t) => t.port === 'visual').clips[0];
  assert.ok(authored.cues.length >= 4, 'authored clip arrives sequenced, not blank');
  ensureVisual(p);
  assert.equal(p.scenes[0].tracks.filter((t) => t.port === 'visual').length, 1);
});

test('xy binding: x density, y spin, applied as values', () => {
  assert.equal(VISUAL_XY_BINDING.x.param, 'density');
  assert.equal(VISUAL_XY_BINDING.y.param, 'spin');
  const clip = makeVisualClip('glow');
  applyXyToVisual(clip, { density: 0.75, spin: 0.25 });
  assert.equal(clip.visual.params.density, 0.75);
  assert.equal(clip.visual.params.spin, 0.25);
});

test('substrate: cue projection + fossil names pattern and mode', () => {
  const p = createProject();
  const scene = addScene(p, 'alpha');
  const clip = makeVisualClip('glow', { pattern: 'bloom' });
  recordCue(clip, { step: 0, value: 1 });
  recordCue(clip, { step: 8, value: 0.5 });
  addClip(addTrack(scene, { name: 'visual', role: 'translator', port: 'visual' }), clip);
  const steps = resolveClip(clip);
  assert.equal(steps.length, 16);
  assert.equal(steps[0].on, true);
  assert.equal(steps[1].on, false);
  p.launches.push({ scene: 'alpha', bars: 2 });
  const fossil = captureTimeline(p);
  const visualEvents = fossil.events.filter((e) => e.port === 'visual');
  assert.equal(visualEvents.length, 4, 'two cues, two bars');
  assert.equal(visualEvents[0].pattern, 'bloom');
  assert.equal(visualEvents[0].mode, 'authored');
  assert.equal(visualEvents[0].vel, 1);
});

test('dsl round-trip: visual clip, cues, vparams, both modes', () => {
  const text = `tempo 112
scene alpha
track visual role translator port visual
clip glow mode authored visual pattern rings seed 7 density 0.6 spin 0.4 spread 0.5 react 0.3
cue 0 1 source seed
cue 8 0.5 source cue-lane
vparam density points 0:0.2 8:0.8 source visual-touch
scene beta
track visual role translator port visual
clip wash mode accompanying visual pattern shards seed 3 density 0.5 spin 0.5 spread 0.5 react 1
launch alpha bars 2
`;
  const project = parse(text);
  const glow = project.scenes[0].tracks[0].clips[0];
  assert.equal(glow.kind, 'visual');
  assert.equal(glow.visual.pattern, 'rings');
  assert.equal(glow.cues.length, 2);
  assert.equal(glow.paramPoints.length, 2);
  assert.equal(print(project), text, 'canonical text round-trips byte-identical');
  assert.throws(() => parse('scene a\ntrack visual role translator port visual\nclip g mode authored visual pattern spiral seed 1 density 0.5 spin 0.5 spread 0.5 react 0.5\n'),
    /unknown pattern "spiral"/);
});

test('envelope + share carry visual; old box gains the gadget', async () => {
  const p = createProject();
  addScene(p, 'alpha'); addScene(p, 'beta');
  ensureVisual(p);
  const box = deserializeBox(JSON.parse(JSON.stringify(serializeBox(p, {}, {}))));
  assert.equal(box.project.scenes[1].tracks.find((t) => t.port === 'visual').clips[0].mode, 'accompanying');
  const shared = await decodeShare(await encodeShare(serializeBox(p, {}, {})));
  assert.equal(shared.project.scenes[0].tracks.find((t) => t.port === 'visual').clips[0].cues.length >= 4, true);
  const old = deserializeBox({ kind: 'euthymia-box', version: 1,
    project: { tempo: 112, scenes: [{ name: 'alpha', tracks: [] }] }, ui: {}, samples: {} });
  assert.ok(old.project.scenes[0].tracks.some((t) => t.port === 'visual'),
    'pre-visual box gains the compartment on load');
});
