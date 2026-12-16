// face logic for the first gadgets (slice 2): pure functions the dom/
// audio shell in web/app.mjs stays thin over, so the semantics oz locked
// are node-testable. xy: record parameter values + provenance, never pad
// positions; write/touch/latch defaulting to touch; ghost shows current
// values inverted through the binding snapshot (spec section 10).
import { recordParam, resolveClip, sampleSignal, makeSignal } from './substrate.mjs';
import { overrideStep } from './generate.mjs';

// founding binding (tacitus proposal): x bends brightness, y bends bite
export const XY_BINDING = {
  x: { param: 'cutoff', min: 200, max: 8000, curve: 'log' },
  y: { param: 'resonance', min: 0.5, max: 20, curve: 'lin' },
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));

function axisValue(axis, t) {
  t = clamp01(t);
  if (axis.curve === 'log') return axis.min * (axis.max / axis.min) ** t;
  return axis.min + (axis.max - axis.min) * t;
}

function axisT(axis, value) {
  if (axis.curve === 'log') return Math.log(value / axis.min) / Math.log(axis.max / axis.min);
  return (value - axis.min) / (axis.max - axis.min);
}

export function xyToParams(binding, x, y) {
  return {
    [binding.x.param]: axisValue(binding.x, x),
    [binding.y.param]: axisValue(binding.y, y),
  };
}

export function paramsToXy(binding, params) {
  return {
    x: clamp01(axisT(binding.x, params[binding.x.param])),
    y: clamp01(axisT(binding.y, params[binding.y.param])),
  };
}

// gesture -> parameter points. positions exist only inside this closure
// long enough to become values; what lands in the project is values +
// provenance (source + binding snapshot), per oz's recording semantics.
export function makeXyRecorder(project, { track, binding = XY_BINDING, mode = 'touch' } = {}) {
  let held = false;
  let latched = false;
  let writing = false;
  const points = { [binding.x.param]: [], [binding.y.param]: [] };

  const active = () =>
    mode === 'touch' ? held : mode === 'latch' ? latched : writing;

  const write = (x, y, at) => {
    const params = xyToParams(binding, x, y);
    for (const param of Object.keys(points)) {
      const list = points[param];
      const point = { at, value: params[param] };
      const existing = list.findIndex((p) => p.at === at);
      if (existing >= 0) list[existing] = point;
      else list.push(point);
    }
  };

  return {
    mode,
    binding,
    get pending() { return Object.values(points).reduce((n, l) => n + l.length, 0); },
    setMode(next) { mode = next; this.mode = next; held = latched = writing = false; },
    down(x, y, at) {
      held = true;
      if (mode === 'latch') latched = true;
      if (mode === 'write') writing = true;
      write(x, y, at);
    },
    move(x, y, at) { if (active()) write(x, y, at); },
    up() { held = false; }, // touch springs back; latch/write keep going
    loopReturn() { latched = false; },
    flush() {
      const records = [];
      for (const [param, list] of Object.entries(points)) {
        if (!list.length) continue;
        records.push(recordParam(project, {
          track, param,
          points: [...list].sort((a, b) => a.at - b.at),
          source: 'xy-pad',
          binding: structuredClone(binding),
        }));
        list.length = 0;
      }
      return records;
    },
  };
}

// ghost: current recorded values at a loop position, inverted through
// the binding snapshot stored with the recording (not today's binding)
export function ghostAt(project, track, at) {
  const records = project.params.filter(
    (r) => r.track === track && r.provenance.source === 'xy-pad' && r.provenance.binding?.x?.param);
  if (!records.length) return null;
  const binding = records[records.length - 1].provenance.binding;
  const params = {};
  for (const axis of ['x', 'y']) {
    const record = [...records].reverse().find((r) => r.param === binding[axis].param);
    if (!record) return null;
    params[binding[axis].param] = sampleSignal(makeSignal(record.points), at);
  }
  return paramsToXy(binding, params);
}

// --- sequencer editing: touch edits the extension -------------------
const DEFAULT_STEP = { note: 36, vel: 0.9 };

function editStep(clip, index, delta) {
  if (clip.gen) return overrideStep(clip, index, delta);
  clip.steps[index] = { ...clip.steps[index], ...delta };
  if (!clip.steps[index].on) clip.steps[index] = { on: false };
  return clip;
}

export function toggleStep(clip, index) {
  const current = resolveClip(clip)[index] ?? { on: false };
  return editStep(clip, index, current.on
    ? { on: false }
    : { on: true, note: current.note ?? DEFAULT_STEP.note, vel: current.vel ?? DEFAULT_STEP.vel });
}

export function dragStep(clip, index, mode, amount) {
  const current = resolveClip(clip)[index];
  if (!current?.on) return clip;
  if (mode === 'pitch') {
    return editStep(clip, index, { on: true, note: Math.min(127, Math.max(0, (current.note ?? 36) + Math.round(amount))) });
  }
  if (mode === 'velocity') {
    return editStep(clip, index, { on: true, vel: Math.min(1, Math.max(0.05, (current.vel ?? 0.9) + amount)) });
  }
  throw new Error(`unknown drag mode "${mode}" (modes: pitch, velocity)`);
}

export function stepState(clip, index) {
  const step = resolveClip(clip)[index] ?? { on: false };
  return {
    on: !!step.on,
    note: step.note ?? null,
    vel: step.vel ?? null,
    generated: !!clip.gen,
    overridden: !!(clip.overrides && index in clip.overrides),
    provenance: clip.gen ? clip.provenance : null,
  };
}

// --- scene launch: capture is a byproduct, never homework -----------
export function launchScene(project, sceneName, bars = 1) {
  if (!project.scenes.some((s) => s.name === sceneName)) {
    throw new Error(`launch of unknown scene "${sceneName}"`);
  }
  // consecutive launches of the same scene merge into one fossil segment
  const last = project.launches[project.launches.length - 1];
  if (last && last.scene === sceneName) last.bars += bars;
  else project.launches.push({ scene: sceneName, bars });
  return project.launches;
}

// --- opening: story is invitation, never lock (oz) ------------------
export const OPENING = ['wandering', 'box', 'lid', 'xy-awake', 'ticking', 'grid'];

export function openingStep(state, action) {
  if (action === 'skip') return 'grid'; // dump the box out, from anywhere
  const i = OPENING.indexOf(state);
  if (i < 0) throw new Error(`unknown opening state "${state}"`);
  return OPENING[Math.min(i + 1, OPENING.length - 1)];
}
