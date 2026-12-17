// slice 4: persistence + shareable box state (docs/slice-4.md)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, addScene, addTrack, addClip, recordParam } from '../src/substrate.mjs';
import { makeGeneratedClip, overrideStep } from '../src/generate.mjs';
import { makeCompanion, makeDrumClip, recordHit, feedCompanion } from '../src/drums.mjs';
import {
  BOX_VERSION, serializeBox, deserializeBox, encodeShare, decodeShare,
  shareSize, URL_BUDGET, stripSamples,
} from '../src/persist.mjs';

function fixture() {
  const project = createProject({ tempo: 112 });
  project._ground = { tempo: true, meter: true, grid: true };
  project.companion = makeCompanion();
  feedCompanion(project.companion, { voice: 'snare', name: 'mic-1', source: 'mic' });
  const scene = addScene(project, 'alpha');
  const pulse = makeGeneratedClip({ name: 'pulse', gen: { prim: 'euclidean', slots: { hits: 5, steps: 16, note: 48, vel: 0.9 } } });
  overrideStep(pulse, 1, { on: true, note: 50, vel: 0.7 });
  addClip(addTrack(scene, { name: 'pulse' }), pulse);
  const drums = makeDrumClip('kit');
  recordHit(drums, { voice: 'kick', at: 0, vel: 1 });
  recordHit(drums, { voice: 'snare', at: 4.5, vel: 0.8, quantize: false });
  addClip(addTrack(scene, { name: 'drums' }), drums);
  recordParam(project, {
    track: 'pulse', param: 'cutoff',
    points: [{ at: 0, value: 800 }, { at: 4, value: 2400 }],
    source: 'xy-pad',
    binding: { x: { param: 'cutoff', min: 80, max: 12000, curve: 'log' }, y: { param: 'resonance', min: 0.5, max: 18, curve: 'lin' } },
  });
  project.launches.push({ scene: 'alpha', bars: 3 });
  const ui = { scene: 'alpha', view: 'drums', opening: 'grid', quantize: false, xyTarget: 'drums' };
  const samples = { snare: { name: 'mic-1', source: 'mic', wav: 'UklGRg==' } };
  return { project, ui, samples };
}

test('1 envelope round-trip keeps musical content, drops history/functions', () => {
  const { project, ui, samples } = fixture();
  const box = serializeBox(project, ui, samples);
  assert.equal(box.kind, 'euthymia-box');
  assert.equal(box.version, BOX_VERSION);
  const json = JSON.stringify(box);
  assert.ok(!json.includes('_history'));
  const back = deserializeBox(JSON.parse(json));
  assert.equal(back.project.tempo, 112);
  assert.equal(back.project.scenes[0].tracks[0].clips[0].gen.slots.hits, 5);
  assert.equal(back.project.scenes[0].tracks[0].clips[0].overrides[1].note, 50);
  assert.equal(back.project.scenes[0].tracks[1].clips[0].hits.length, 2);
  assert.equal(back.project.params[0].provenance.source, 'xy-pad');
  assert.equal(back.project.launches[0].bars, 3);
  assert.equal(back.project.companion.sampledRevealed, true);
  assert.equal(back.project.companion.voices.snare.source, 'sample');
  assert.equal(back.ui.opening, 'grid');
  assert.equal(back.samples.snare.wav, 'UklGRg==');
  // companion comes back trigger-speaking, not a plain corpse
  let heard = null;
  back.project.companion.onTrigger = (v) => { heard = v; };
  back.project.companion.trigger('kick', 0.9);
  assert.equal(heard, 'kick');
});

test('2 v0 bare project migrates; corrupt/future payloads teach, not crash', () => {
  const { project } = fixture();
  const bare = JSON.parse(JSON.stringify(serializeBox(project, {}, {}).project));
  const migrated = deserializeBox(bare);
  assert.equal(migrated.version, BOX_VERSION);
  assert.equal(migrated.project.tempo, 112);
  assert.throws(() => deserializeBox({ kind: 'euthymia-box', version: 99, project: {} }),
    /version 99.*newer/);
  assert.throws(() => deserializeBox({ kind: 'nope' }), /not an euthymia box/);
  assert.throws(() => deserializeBox(null), /not an euthymia box/);
  assert.throws(() => deserializeBox({ kind: 'euthymia-box', version: 1, project: { scenes: 'x' } }),
    /scenes/);
});

test('3 samples strip for links, named not silent', () => {
  const { project, ui, samples } = fixture();
  const box = serializeBox(project, ui, samples);
  const { box: stripped, dropped } = stripSamples(box);
  assert.deepEqual(dropped, ['snare']);
  assert.deepEqual(stripped.samples, {});
  assert.equal(box.samples.snare.wav, 'UklGRg=='); // original untouched
});

test('4 share link encode/decode round-trip + size honesty', async () => {
  const { project, ui, samples } = fixture();
  const box = serializeBox(project, ui, samples);
  const encoded = await encodeShare(box);
  assert.match(encoded, /^v1[zp]\.[A-Za-z0-9_-]+$/);
  assert.ok(!encoded.includes('UklGRg')); // buffers never ride in links
  const back = await decodeShare(encoded);
  assert.equal(back.project.tempo, 112);
  assert.equal(back.project.companion.voices.snare.sample.name, 'mic-1');
  assert.deepEqual(back.samples, {});
  assert.equal(shareSize(encoded), encoded.length);
  assert.ok(URL_BUDGET > 1000);
  await assert.rejects(() => decodeShare('v9.abc'), /share link/);
  await assert.rejects(() => decodeShare('garbage'), /share link/);
});
