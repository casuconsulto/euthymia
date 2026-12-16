// generation: the program layer's first job (oz's ranking, spec section 9).
// pure and deterministic: pattern in, pattern out, seeded randomness, no
// side effects. generated material carries provenance; override deltas
// survive regeneration; freeze bakes to literal (tacitus proposals, spec
// section 9, built under oz's slice-1 authorization).

// small deterministic rng (mulberry32); seed is part of provenance
export function rng(seed = 1) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const step = (on, note, vel) => ({ on, ...(on ? { note, vel } : {}) });

// euclidean rhythm: hits spread as evenly as possible (bjorklund via
// the floor-difference formulation, anchored so step 0 is a hit)
export function euclidean({ hits = 3, steps = 16, rotate: rot = 0, seed = 1, note = 36, vel = 0.9 } = {}) {
  const base = Array.from({ length: steps }, (_, i) =>
    step(Math.floor(((i + 1) * hits) / steps) !== Math.floor((i * hits) / steps), note, vel));
  // anchor: rotate so the first hit lands on step 0, then apply rotate
  const first = base.findIndex((s) => s.on);
  const anchored = first > 0 ? rotate(base, { by: -first }) : base;
  return rot ? rotate(anchored, { by: rot }) : anchored;
}

// seeded probability: each step fires with probability density
export function prob({ density = 0.4, steps = 16, seed = 1, notes, note = 36, vel = 0.9 } = {}) {
  const rand = rng(seed);
  const pitches = Array.isArray(notes) && notes.length ? notes : [note];
  let hit = 0;
  return Array.from({ length: steps }, () => {
    const on = rand() < density;
    return step(on, on ? pitches[hit++ % pitches.length] : note, vel);
  });
}

export function rotate(steps, { by = 1 } = {}) {
  const n = steps.length;
  if (!n) return [];
  const k = ((by % n) + n) % n;
  return steps.map((_, i) => ({ ...steps[(i - k + n) % n] }));
}

export function invert(steps, { note = 36, vel = 0.9 } = {}) {
  return steps.map((s) => (s.on ? { on: false } : step(true, s.note ?? note, s.vel ?? vel)));
}

export function thin(steps, { keep = 0.7, seed = 1 } = {}) {
  const rand = rng(seed);
  return steps.map((s) => (s.on && rand() >= keep ? { on: false } : { ...s }));
}

export const GENERATORS = { euclidean, prob };
export const TRANSFORMS = { rotate, invert, thin };

// a generated clip: gen spec + override delta layer + provenance.
// resolveGenerated is the only way steps are read; overrides always win.
export function makeGeneratedClip({ name, gen, mode, provenance: extra } = {}) {
  return {
    name,
    ...(mode ? { mode } : {}),
    gen: structuredClone(gen),
    overrides: {},
    provenance: { prim: gen.prim, slots: { ...gen.slots }, ...(extra ?? {}) },
  };
}

export function resolveGenerated(clip) {
  const generate = GENERATORS[clip.gen.prim];
  if (!generate) throw new Error(`unknown generator "${clip.gen.prim}"`);
  let steps = generate(clip.gen.slots);
  for (const t of clip.gen.transforms ?? []) {
    const transform = TRANSFORMS[t.prim];
    if (!transform) throw new Error(`unknown transform "${t.prim}"`);
    steps = transform(steps, t.slots);
  }
  for (const [index, delta] of Object.entries(clip.overrides ?? {})) {
    steps[Number(index)] = { ...steps[Number(index)], ...delta };
    if (!steps[Number(index)].on) steps[Number(index)] = { on: false };
  }
  return steps;
}

// scrub a generator parameter; the override delta layer is untouched
export function regenerate(clip, slotOverrides = {}) {
  Object.assign(clip.gen.slots, slotOverrides);
  clip.provenance.slots = { ...clip.gen.slots };
  return clip;
}

// touch edits the extension: a delta over generated output
export function overrideStep(clip, index, delta) {
  clip.overrides ??= {};
  clip.overrides[index] = { ...(clip.overrides[index] ?? {}), ...delta };
  return clip;
}

// freeze: bake to literal steps, sever the program link deliberately;
// provenance remembers where the fossil came from
export function freezeClip(clip) {
  const { gen, overrides, ...rest } = clip;
  return {
    ...rest,
    steps: resolveGenerated(clip),
    provenance: { ...clip.provenance, frozenFrom: { prim: gen.prim, slots: { ...gen.slots } } },
  };
}
