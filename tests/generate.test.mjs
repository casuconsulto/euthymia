// slice 1 generation tests; feature numbers refer to docs/slice-1.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  euclidean, prob, rotate, invert, thin,
  makeGeneratedClip, regenerate, overrideStep, freezeClip, resolveGenerated,
} from '../src/generate.mjs';

const ons = (steps) => steps.map((s, i) => (s.on ? i : -1)).filter((i) => i >= 0);

test('9 euclidean spreads hits as evenly as possible', () => {
  assert.deepEqual(ons(euclidean({ hits: 3, steps: 8 })), [0, 3, 6]);
  assert.deepEqual(ons(euclidean({ hits: 5, steps: 16, rotate: 1 })), [1, 4, 7, 10, 13]);
  assert.equal(euclidean({ hits: 0, steps: 8 }).filter((s) => s.on).length, 0);
});

test('9 seeded probability is deterministic per seed', () => {
  const a = prob({ density: 0.5, steps: 32, seed: 3 });
  const b = prob({ density: 0.5, steps: 32, seed: 3 });
  const c = prob({ density: 0.5, steps: 32, seed: 4 });
  assert.deepEqual(a, b);
  assert.notDeepEqual(ons(a), ons(c));
  assert.equal(prob({ density: 1, steps: 8, seed: 1 }).filter((s) => s.on).length, 8);
  assert.equal(prob({ density: 0, steps: 8, seed: 1 }).filter((s) => s.on).length, 0);
});

test('9 prob notes cycle through the given pitches', () => {
  const steps = prob({ density: 1, steps: 4, seed: 1, notes: [36, 39] });
  assert.deepEqual(steps.map((s) => s.note), [36, 39, 36, 39]);
});

test('10 transforms are pure pattern-in pattern-out', () => {
  const base = euclidean({ hits: 3, steps: 8 });
  assert.deepEqual(ons(rotate(base, { by: 1 })), [1, 4, 7]);
  assert.deepEqual(ons(invert(base, {})), [1, 2, 4, 5, 7]);
  assert.equal(thin(base, { keep: 1, seed: 1 }).filter((s) => s.on).length, 3);
  assert.equal(thin(base, { keep: 0, seed: 1 }).filter((s) => s.on).length, 0);
  assert.deepEqual(ons(base), [0, 3, 6]); // input untouched
});

test('11 generated clip carries provenance; overrides survive regeneration', () => {
  const clip = makeGeneratedClip({
    name: 'hats', gen: { prim: 'euclidean', slots: { hits: 5, steps: 16, seed: 7 } },
  });
  assert.equal(clip.provenance.prim, 'euclidean');
  assert.equal(clip.provenance.slots.seed, 7);
  overrideStep(clip, 0, { on: false });
  overrideStep(clip, 1, { on: true, vel: 0.5 });
  let steps = resolveGenerated(clip);
  assert.equal(steps[0].on, false);
  assert.equal(steps[1].vel, 0.5);
  regenerate(clip, { hits: 7 }); // scrub a generator parameter
  steps = resolveGenerated(clip);
  assert.equal(steps[0].on, false); // delta layer survived
  assert.equal(steps[1].on, true);
  assert.equal(clip.provenance.slots.hits, 7);
});

test('11 freeze bakes literal steps and severs the program link', () => {
  const clip = makeGeneratedClip({
    name: 'hats', gen: { prim: 'euclidean', slots: { hits: 3, steps: 8 } },
  });
  overrideStep(clip, 1, { on: true });
  const frozen = freezeClip(clip);
  assert.equal(frozen.gen, undefined);
  assert.deepEqual(ons(frozen.steps), [0, 1, 3, 6]);
  assert.equal(frozen.provenance.frozenFrom.prim, 'euclidean');
});
