// visual toy (slice 7), last founding gadget. oz's decisions: some
// toys specifically visual, producing visuals; audio-reactive and
// programmatic; sound driving visuals driving sound possible;
// visuals sequencable; visuals BOTH equal compositional material
// (clips in the scene grid, launched with scenes, captured to the
// timeline) and performance accompaniment generated from the music
// ("both", 2026-12-13); performative toys recordable, recording not
// the intent (spec sections 6-8).
// tacitus proposals built on, labeled: authored/accompanying as a
// property of the clip, accompanying fossilizable into authored;
// four founding patterns, shape-distinct so identity never rides on
// color alone (oz is protanomalous); a 16-step cue lane as the
// visual sequencer; frame plan as pure data (bounded ops, seeded)
// that the canvas face executes; translator reading computed frame
// features, damped and limited both ways — brightness/strobe
// limiting for brains, gain limiting for ears (spec section 8).
// capture law holds: gestures record parameter results + provenance,
// never coordinates.
import { resolveClip } from './substrate.mjs';

const clamp01 = (v) => Math.min(1, Math.max(0, Number(v) || 0));

// founding patterns: names are back-panel/dsl vocabulary; the front
// panel shows the glyph. shape is what the frame plan draws — ring,
// cross, petal, triangle — distinct without color.
export const PATTERNS = {
  rings: { shape: 'ring', glyph: '○' },
  lattice: { shape: 'cross', glyph: '▦' },
  bloom: { shape: 'petal', glyph: '✿' },
  shards: { shape: 'triangle', glyph: '△' },
};
export const PATTERN_IDS = Object.keys(PATTERNS);
export const VISUAL_MODES = ['authored', 'accompanying'];
export const VISUAL_PARAMS = ['density', 'spin', 'spread', 'react'];

// safety by construction: luminance cap + slew. full black-to-cap
// takes over half a second, so no flash train can form (wcag flash
// territory is >3 flashes/sec; this cannot reach one).
export const BRIGHTNESS_CAP = 0.8;
export const MAX_BRIGHTNESS_SLEW = 1.4; // luminance units per second
export const MAX_OPS = 220; // frame-plan budget; phone perf guard

function teaching(kind, name, candidates) {
  return new Error(`unknown ${kind} "${name}" (${kind}s: ${candidates.join(', ')})`);
}

// the clip: plain data on a visual-port track, so persistence, share
// links, the dsl face, and the fossil all carry it without special
// casing — equal compositional material, not a screensaver (oz).
export function makeVisualClip(name, {
  mode = 'authored', pattern = 'rings', seed = 1, params = {}, steps = 16,
} = {}) {
  if (!VISUAL_MODES.includes(mode)) throw teaching('visual mode', mode, VISUAL_MODES);
  if (!PATTERNS[pattern]) throw teaching('pattern', pattern, PATTERN_IDS);
  const base = { density: 0.55, spin: 0.35, spread: 0.5, react: mode === 'accompanying' ? 1 : 0.3 };
  for (const [k, v] of Object.entries(params)) {
    if (!VISUAL_PARAMS.includes(k)) throw teaching('visual param', k, VISUAL_PARAMS);
    base[k] = clamp01(v);
  }
  return {
    name, kind: 'visual', mode, length: steps,
    visual: { pattern, seed: Math.trunc(seed) || 1, params: base },
    cues: [], paramPoints: [],
  };
}

export function setVisualParam(clip, param, value) {
  if (!VISUAL_PARAMS.includes(param)) throw teaching('visual param', param, VISUAL_PARAMS);
  clip.visual.params[param] = clamp01(value);
  return clip;
}

export function setPattern(clip, pattern) {
  if (!PATTERNS[pattern]) throw teaching('pattern', pattern, PATTERN_IDS);
  clip.visual.pattern = pattern;
  return clip;
}

export function setMode(clip, mode) {
  if (!VISUAL_MODES.includes(mode)) throw teaching('visual mode', mode, VISUAL_MODES);
  clip.mode = mode;
  return clip;
}

// --- cue lane: visuals sequencable (oz). a cue is sequenced
// intensity at a step, with provenance, like a drum trigger. ------
export function recordCue(clip, { step, value = 0.85, source = 'cue-lane' }) {
  const length = clip.length ?? 16;
  const at = ((Math.round(step) % length) + length) % length;
  const cue = { step: at, value: Math.min(1, Math.max(0.05, value)), provenance: { source } };
  const existing = clip.cues.findIndex((c) => c.step === at);
  if (existing >= 0) clip.cues[existing] = cue;
  else clip.cues.push(cue);
  clip.cues.sort((a, b) => a.step - b.step);
  return cue;
}

export function toggleCue(clip, step, value = 0.85) {
  const existing = clip.cues.findIndex((c) => c.step === step);
  if (existing >= 0) clip.cues.splice(existing, 1);
  else recordCue(clip, { step, value });
  return clip;
}

export function dragCue(clip, step, amount) {
  const cue = clip.cues.find((c) => c.step === step);
  if (cue) cue.value = Math.min(1, Math.max(0.05, cue.value + amount));
  return clip;
}

export function cuesAtStep(clip, step) {
  return (clip.cues ?? []).filter((c) => c.step === step);
}

// cue intensity at a loop position: nearest cue behind, decaying
// over two steps, resting floor so authored visuals never fully die
function cueIntensity(clip, pos) {
  const length = clip.length ?? 16;
  let best = 0.18;
  for (const cue of clip.cues ?? []) {
    let behind = pos - cue.step;
    if (behind < 0) behind += length;
    best = Math.max(best, cue.value * Math.exp(-behind / 1.6));
  }
  return clamp01(best);
}

// --- gesture capture: parameter results + provenance, never
// coordinates. points thin by value change so a held bend does not
// flood the fossil. -----------------------------------------------
export function recordVisualParams(clip, { at, params, source = 'visual-touch', binding = null }) {
  const length = clip.length ?? 16;
  const pos = Math.round((((at % length) + length) % length) * 4) / 4;
  const landed = [];
  for (const [param, raw] of Object.entries(params)) {
    if (!VISUAL_PARAMS.includes(param)) throw teaching('visual param', param, VISUAL_PARAMS);
    const value = Math.round(clamp01(raw) * 1000) / 1000;
    const same = clip.paramPoints.filter((p) => p.param === param);
    const near = same.find((p) => Math.abs(p.at - pos) < 0.5);
    if (near && Math.abs(near.value - value) < 0.04) continue; // thin
    if (near) clip.paramPoints.splice(clip.paramPoints.indexOf(near), 1);
    const point = {
      param, at: pos, value,
      provenance: { source, ...(binding ? { binding: structuredClone(binding) } : {}) },
    };
    clip.paramPoints.push(point);
    landed.push(point);
  }
  clip.paramPoints.sort((a, b) => a.at - b.at || a.param.localeCompare(b.param));
  return landed;
}

function recordedValue(clip, param, pos) {
  const points = (clip.paramPoints ?? []).filter((p) => p.param === param);
  if (!points.length) return null;
  const length = clip.length ?? 16;
  const exact = points.find((p) => p.at === pos);
  if (exact) return exact.value;
  // loop-aware interpolation between the bracketing recorded points
  let before = null, after = null;
  for (const p of points) {
    if (p.at <= pos) before = p;
    if (p.at >= pos && !after) after = p;
  }
  if (before && after && before !== after) {
    return before.value + (after.value - before.value) * ((pos - before.at) / (after.at - before.at));
  }
  if (before && !after) {
    const wrap = points[0];
    const span = (wrap.at + length) - before.at;
    return span ? before.value + (wrap.value - before.value) * ((pos - before.at) / span) : before.value;
  }
  if (after && !before) {
    const wrap = points[points.length - 1];
    const span = (after.at + length) - wrap.at;
    return span ? wrap.value + (after.value - wrap.value) * (((pos + length) - wrap.at) / span) : after.value;
  }
  return points[0].value;
}

// --- accompaniment: params generated from the music (oz's "both").
// music = { level, bass, mid, treble, voices, pitch, step } 0..1-ish.
export function accompanyParams(music = {}) {
  const level = clamp01(music.level), bass = clamp01(music.bass);
  const mid = clamp01(music.mid), treble = clamp01(music.treble);
  const voices = Math.min(8, Math.max(0, music.voices ?? 0));
  const pitch = clamp01(music.pitch ?? 0.5);
  const step = ((music.step ?? 0) % 16 + 16) % 16;
  const beat = step % 4 === 0 ? 1 : step % 2 === 0 ? 0.45 : 0.15;
  return {
    density: clamp01(0.18 + level * 0.45 + voices * 0.055),
    spin: clamp01(0.15 + treble * 0.55 + (step / 16) * 0.2),
    spread: clamp01(0.25 + pitch * 0.6),
    react: 1,
    intensity: clamp01(0.15 + bass * 0.55 + beat * 0.3 * (0.4 + level)),
    hue: clamp01(0.55 + mid * 0.3 - bass * 0.15),
  };
}

// effective params at a loop position. authored: base + recorded
// gesture curve + cue intensity, audio reactivity scaled by react.
// accompanying: the music writes the params; cues stand down.
export function effectiveParams(clip, { pos = 0, music = null } = {}) {
  const length = clip.length ?? 16;
  const at = ((pos % length) + length) % length;
  if (clip.mode === 'accompanying') {
    const acc = accompanyParams(music ?? {});
    // authored base still tints: pattern/seed/params are the
    // instrument, the music is the player
    const base = clip.visual.params;
    return {
      density: clamp01(acc.density * (0.5 + base.density)),
      spin: clamp01(acc.spin * (0.5 + base.spin)),
      spread: clamp01((acc.spread + base.spread) / 2),
      react: 1,
      intensity: acc.intensity,
      hue: acc.hue,
    };
  }
  const out = { ...clip.visual.params, hue: 0.62 };
  for (const param of VISUAL_PARAMS) {
    const recorded = recordedValue(clip, param, at);
    if (recorded !== null) out[param] = recorded;
  }
  out.intensity = cueIntensity(clip, at);
  if (music && out.react > 0) {
    const acc = accompanyParams(music);
    const r = out.react;
    out.intensity = clamp01(out.intensity * (1 - r * 0.5) + acc.intensity * r * 0.7);
    out.density = clamp01(out.density * (1 - r * 0.35) + acc.density * r * 0.35);
    out.hue = clamp01(out.hue * (1 - r) + acc.hue * r);
  }
  return out;
}

// fossilize accompaniment into an authored clip (tacitus gloss on
// oz's "both"): sampled intensity becomes cues, provenance named.
export function fossilizeAccompaniment(clip, samples) {
  const fossil = structuredClone(clip);
  fossil.mode = 'authored';
  fossil.cues = [];
  for (const { step, intensity } of samples) {
    recordCue(fossil, { step, value: clamp01(intensity), source: 'accompanying-fossil' });
  }
  fossil.provenance = { source: 'accompanying-fossil', fromMode: clip.mode };
  return fossil;
}

// --- analyser features (pure): frequency bins -> bands + centroid.
export function audioFeatures(bins) {
  if (!bins?.length) return { level: 0, bass: 0, mid: 0, treble: 0, centroid: 0.5 };
  const n = bins.length;
  const band = (lo, hi) => {
    let sum = 0, count = 0;
    for (let i = Math.floor(lo * n); i < Math.min(n, Math.ceil(hi * n)); i++) {
      sum += bins[i] / 255; count++;
    }
    return count ? clamp01(sum / count * 1.6) : 0;
  };
  let weighted = 0, total = 0;
  for (let i = 0; i < n; i++) { weighted += (i / n) * bins[i]; total += bins[i]; }
  const bass = band(0, 0.08), mid = band(0.08, 0.4), treble = band(0.4, 1);
  return {
    level: clamp01((bass + mid + treble) / 2.2),
    bass, mid, treble,
    centroid: total ? clamp01(weighted / total) : 0.5,
  };
}

// musical state from the scene itself: accompaniment reads the
// score, not only the speakers — works in silence, before audio
// permission, and in tests. the visual track never counts itself.
export function musicalState(scene, step) {
  const at = ((step % 16) + 16) % 16;
  let voices = 0, level = 0, pitchSum = 0, pitchCount = 0;
  for (const track of scene?.tracks ?? []) {
    if (track.port === 'visual') continue;
    const clip = track.clips[0];
    if (!clip) continue;
    const resolved = resolveClip(clip)[at];
    if (resolved?.on) {
      voices++;
      level += resolved.vel ?? 0.8;
      if (resolved.note != null) { pitchSum += resolved.note; pitchCount++; }
    }
  }
  const pitch = pitchCount ? clamp01((pitchSum / pitchCount - 24) / 60) : 0.5;
  const energy = clamp01(level / 2.4);
  return {
    level: energy,
    bass: clamp01(energy * (1.15 - pitch * 0.5)),
    mid: clamp01(energy * 0.8),
    treble: clamp01(energy * (0.35 + pitch * 0.65)),
    voices, pitch, step: at,
  };
}

// --- brightness guard + translator: the feedback loop's seatbelts.
export function guardBrightness(previous, target, dt) {
  const capped = Math.min(BRIGHTNESS_CAP, Math.max(0, target));
  const maxDelta = MAX_BRIGHTNESS_SLEW * Math.max(0, dt);
  return Math.min(previous + maxDelta, Math.max(previous - maxDelta, capped));
}

// visual -> sound translator (oz: sound driving visuals driving
// sound). brightness opens the shared filter, motion adds bite,
// centroid tilts. one-pole damping + slew limit + hard bounds, so
// the loop can sing but cannot scream. amount 0 is transparent.
export function makeTranslator({ amount = 0.7, baseCutoff = 1400 } = {}) {
  let smoothed = { brightness: 0.3, motion: 0.2, centroid: 0.5 };
  let cutoff = baseCutoff;
  return {
    get amount() { return amount; },
    setAmount(next) { amount = clamp01(next); },
    update(features, dt = 1 / 60) {
      const tau = 0.12; // damping time constant, seconds
      const k = 1 - Math.exp(-Math.max(0, dt) / tau);
      for (const key of ['brightness', 'motion', 'centroid']) {
        smoothed[key] += (clamp01(features[key]) - smoothed[key]) * k;
      }
      const targetMul = 2 ** ((smoothed.brightness - 0.35) * 2.2
        + (smoothed.centroid - 0.5) * 0.8);
      const mul = 1 + (targetMul - 1) * amount;
      const target = Math.min(9000, Math.max(120, baseCutoff * mul));
      // slew: cutoff moves at most ~1.35x per frame at 60fps
      const maxRatio = 1.35 ** (Math.max(0, dt) * 60);
      cutoff = Math.min(cutoff * maxRatio, Math.max(cutoff / maxRatio, target));
      const resonance = Math.min(14, Math.max(0.5,
        1.2 + smoothed.motion * 9 * amount));
      return { cutoff, resonance, cutoffMul: cutoff / baseCutoff, ...smoothed };
    },
  };
}

// --- frame plan: pure draw ops. deterministic per seed (programmatic
// visuals, oz), bounded op count, alpha bounded, brightness capped.
// the canvas face is a dumb executor; resolution/frames drop first.
function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function visualFrame({ pattern, seed = 1, params, pos = 0, time = 0, width = 390, height = 500 }) {
  if (!PATTERNS[pattern]) throw teaching('pattern', pattern, PATTERN_IDS);
  const p = {
    density: clamp01(params?.density ?? 0.5), spin: clamp01(params?.spin ?? 0.3),
    spread: clamp01(params?.spread ?? 0.5), intensity: clamp01(params?.intensity ?? 0.5),
    hue: clamp01(params?.hue ?? 0.62),
  };
  const shape = PATTERNS[pattern].shape;
  const rand = rng(seed * 2654435761 + PATTERN_IDS.indexOf(pattern) * 97);
  const cx = width / 2, cy = height / 2;
  const unit = Math.min(width, height);
  const count = Math.min(MAX_OPS, Math.round(10 + p.density * (MAX_OPS - 10)));
  const rot = time * (0.05 + p.spin * 0.9) + pos * 0.12;
  const pulse = 0.75 + p.intensity * 0.55;
  const ops = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const r1 = rand(), r2 = rand(), r3 = rand();
    let x, y, r, angle;
    if (pattern === 'rings') {
      const ring = 1 + Math.floor(t * (3 + p.density * 7));
      angle = rot * (ring % 2 ? 1 : -0.7) + t * Math.PI * 2 * ring;
      const radius = unit * (0.06 + ring * 0.055 * (0.5 + p.spread)) * pulse;
      x = cx + Math.cos(angle) * radius;
      y = cy + Math.sin(angle) * radius * (height / Math.max(width, height) * 0.6 + 0.4);
      r = unit * (0.012 + r1 * 0.03) * (0.6 + p.intensity);
    } else if (pattern === 'lattice') {
      const cols = Math.max(3, Math.round(Math.sqrt(count * (width / height))));
      const col = i % cols, row = Math.floor(i / cols);
      const rows = Math.ceil(count / cols);
      const sway = Math.sin(time * (0.4 + p.spin * 2) + row * 0.7) * unit * 0.02 * p.spread;
      x = ((col + 0.5) / cols) * width + sway;
      y = ((row + 0.5) / rows) * height;
      angle = rot * 0.5 + r2 * 0.6;
      r = unit * (0.02 + p.intensity * 0.045) * (0.5 + r1 * 0.8);
    } else if (pattern === 'bloom') {
      const petals = 5 + Math.floor(p.spread * 7);
      angle = rot + (i % petals) * (Math.PI * 2 / petals) + r2 * 0.35;
      const radius = unit * (0.05 + t * 0.42 * (0.4 + p.spread)) * pulse;
      x = cx + Math.cos(angle) * radius;
      y = cy + Math.sin(angle) * radius;
      r = unit * (0.03 + r1 * 0.09) * (0.5 + p.intensity * 0.9);
    } else { // shards
      angle = rot * (r3 > 0.5 ? 1 : -1) + r1 * Math.PI * 2;
      const radius = unit * (0.08 + r2 * 0.4 * (0.4 + p.spread)) * pulse;
      x = cx + Math.cos(angle) * radius;
      y = cy + Math.sin(angle) * radius;
      r = unit * (0.015 + r3 * 0.06) * (0.6 + p.intensity);
      angle += time * p.spin * (r3 - 0.5) * 3;
    }
    ops.push({
      shape, x, y, r, rot: angle,
      alpha: Math.min(0.9, (0.24 + p.intensity * 0.58) * (0.45 + r3 * 0.75)),
      hue: clamp01(p.hue + (r1 - 0.5) * 0.18),
      lineWidth: 1 + p.intensity * 2.5,
    });
  }
  const brightness = Math.min(BRIGHTNESS_CAP,
    ops.reduce((sum, op) => sum + op.alpha * (op.r / unit), 0) / Math.max(1, count / 14));
  return { ops, brightness, pattern, shape };
}

// features the translator reads: computed from the plan, never from
// pixels (no readback stall on a phone; deterministic in tests).
export function frameFeatures(frame, previous = null) {
  const ops = frame.ops;
  if (!ops.length) return { brightness: 0, motion: 0, centroid: 0.5 };
  const centroid = clamp01(ops.reduce((s, op) => s + op.hue, 0) / ops.length);
  let motion = 0.25;
  if (previous?.ops?.length) {
    const n = Math.min(ops.length, previous.ops.length);
    let moved = 0;
    for (let i = 0; i < n; i++) {
      moved += Math.hypot(ops[i].x - previous.ops[i].x, ops[i].y - previous.ops[i].y);
    }
    motion = clamp01((moved / n) / 110);
  }
  return { brightness: clamp01(frame.brightness / BRIGHTNESS_CAP), motion, centroid };
}

// --- xy bindable (cheap, same grammar as pulse/drums) -------------
export const VISUAL_XY_BINDING = {
  x: { param: 'density', min: 0, max: 1, curve: 'lin' },
  y: { param: 'spin', min: 0, max: 1, curve: 'lin' },
};
export function applyXyToVisual(clip, params) {
  if (params.density !== undefined) setVisualParam(clip, 'density', params.density);
  if (params.spin !== undefined) setVisualParam(clip, 'spin', params.spin);
  return clip;
}

// a pre-visual box gains the gadget on load: visual track per scene,
// alpha authored (seeded cues, sequenced from the first open), beta
// accompanying — both modes in the founding box (oz's "both").
export function ensureVisual(project) {
  (project.scenes ?? []).forEach((scene, index) => {
    if (scene.tracks.some((t) => t.clips[0]?.kind === 'visual')) return;
    const authored = index === 0;
    const clip = makeVisualClip('visual', {
      mode: authored ? 'authored' : 'accompanying',
      pattern: authored ? 'rings' : 'bloom',
      seed: authored ? 7 : 3,
    });
    if (authored) {
      for (const [step, value] of [[0, 1], [3, 0.55], [6, 0.8], [8, 0.65], [11, 0.5], [14, 0.75]]) {
        recordCue(clip, { step, value, source: 'seed' });
      }
    }
    scene.tracks.push({ name: 'visual', role: 'translator', port: 'visual', clips: [clip] });
  });
  return project;
}
