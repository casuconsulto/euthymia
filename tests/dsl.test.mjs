// slice 1 dsl tests; feature numbers refer to docs/slice-1.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, print } from '../src/dsl.mjs';
import { resolveClip } from '../src/substrate.mjs';

const SONG = `tempo 120
meter 4/4
grid 16
def groove gen euclidean hits 5 steps 16 seed 1 note 38
scene intro
track drums role instrument port audio
clip kick steps x...x...x...x... note 36 vel 0.9
clip hats gen euclidean hits 7 steps 16 rotate 1 seed 7 note 42
override hats step 0 off
track wash role instrument port visual
clip glow mode accompanying gen prob density 0.4 steps 16 seed 3
scene drop
track drums role instrument port audio
clip snare use groove hits 7
param cutoff track drums points 0:0.2 8:0.8 source xy binding x=cutoff:0..1
launch intro bars 4
launch drop bars 8
`;

test('12 round-trip: canonical text parses and prints identically', () => {
  assert.equal(print(parse(SONG)), SONG);
});

test('12 parsed project resolves generated clips with overrides', () => {
  const p = parse(SONG);
  const hats = p.scenes[0].tracks[0].clips.find((c) => c.name === 'hats');
  const steps = resolveClip(hats);
  assert.equal(steps.length, 16);
  assert.equal(steps[0].on, false); // override delta applied
  assert.equal(hats.provenance.prim, 'euclidean');
});

test('12 visual clip mode survives the text face', () => {
  const p = parse(SONG);
  const glow = p.scenes[0].tracks[1].clips[0];
  assert.equal(glow.mode, 'accompanying');
  assert.equal(p.scenes[0].tracks[1].port, 'visual');
});

test('13 unknown generator is a teaching error naming candidates', () => {
  assert.throws(
    () => parse('scene a\ntrack t role instrument port audio\nclip c gen eucldiean hits 3 steps 8\n'),
    /eucldiean.*euclidean/s,
  );
});

test('13 unknown slot is a teaching error naming the slots', () => {
  assert.throws(
    () => parse('scene a\ntrack t role instrument port audio\nclip c gen euclidean hitts 3 steps 8\n'),
    /hitts.*hits/s,
  );
});

test('14 def/use: abstraction instantiates with slot overrides', () => {
  const p = parse(SONG);
  const snare = p.scenes[1].tracks[0].clips[0];
  const steps = resolveClip(snare);
  assert.equal(steps.filter((s) => s.on).length, 7); // hits overridden 5 -> 7
  assert.equal(snare.provenance.fromDef, 'groove');
});

test('param line records values + provenance, no positions', () => {
  const p = parse(SONG);
  assert.equal(p.params[0].param, 'cutoff');
  assert.equal(p.params[0].provenance.source, 'xy');
  assert.deepEqual(p.params[0].points, [{ at: 0, value: 0.2 }, { at: 8, value: 0.8 }]);
});

test('transforms chain in the program shell', () => {
  const p = parse('scene a\ntrack t role instrument port audio\nclip c gen euclidean hits 3 steps 8 then rotate by 1\n');
  const steps = resolveClip(p.scenes[0].tracks[0].clips[0]);
  assert.deepEqual(steps.map((s, i) => (s.on ? i : -1)).filter((i) => i >= 0), [1, 4, 7]);
  assert.equal(print(p), 'scene a\ntrack t role instrument port audio\nclip c gen euclidean hits 3 steps 8 then rotate by 1\n');
});
