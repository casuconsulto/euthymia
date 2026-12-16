// drum pads + percussive companion (slice 3). oz's decisions: pads are
// a controller gadget driving a companion source gadget, pre-wired by
// default with a real seam; companion synthesized primary, sampled face
// discovered through effort; sample parameter space lives in the
// instrument; hits record as triggers + provenance, never pad state
// (the xy recording law generalized, spec section 10). tacitus gloss
// built on, unratified in detail: effort means making — feed it a
// recording of your own and the sampled face reveals itself.

// eight voices; shapes on the front panel, names on the back panel.
// note is the midi-ish identity a hit carries into the score.
export const VOICES = [
  { id: 'kick', shape: '●', note: 36 },
  { id: 'snare', shape: '✳', note: 38 },
  { id: 'clap', shape: '✦', note: 39 },
  { id: 'hat', shape: '◦', note: 42 },
  { id: 'openhat', shape: '◎', note: 46 },
  { id: 'tom', shape: '◍', note: 45 },
  { id: 'rim', shape: '▭', note: 37 },
  { id: 'shaker', shape: '∿', note: 70 },
];
export const VOICE_IDS = VOICES.map((v) => v.id);

// per-voice parameter space; trim only means anything on the sampled
// face, but the space lives in the instrument either way (oz)
export const PARAM_RANGES = {
  pitch: [0.25, 4], decay: [0.02, 1], tone: [0, 1],
  trimStart: [0, 0.95], trimEnd: [0.05, 1],
};
const DEFAULT_PARAMS = { pitch: 1, decay: 0.5, tone: 0.5, trimStart: 0, trimEnd: 1 };

const clamp = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v));

// the companion: a source gadget. anything that speaks triggers can
// drive it (pads by default, sequencer, program layer later).
export function makeCompanion() {
  const voices = {};
  for (const v of VOICES) {
    voices[v.id] = { id: v.id, note: v.note, source: 'synth', params: { ...DEFAULT_PARAMS } };
  }
  return {
    kind: 'percussive-companion',
    face: 'synth', // primary face (oz); sampled is discovered
    sampledRevealed: false,
    voices,
    onTrigger: null, // audio shell hooks here; logic stays pure
    trigger(voice, vel = 0.9, when = 0) {
      if (!this.voices[voice]) throw new Error(`unknown voice "${voice}" (voices: ${VOICE_IDS.join(', ')})`);
      this.onTrigger?.(voice, vel, when, this.voices[voice]);
    },
  };
}

export function setVoiceParam(companion, voice, param, value) {
  const v = companion.voices[voice];
  if (!v) throw new Error(`unknown voice "${voice}" (voices: ${VOICE_IDS.join(', ')})`);
  if (!(param in PARAM_RANGES)) {
    throw new Error(`unknown voice param "${param}" (params: ${Object.keys(PARAM_RANGES).join(', ')})`);
  }
  v.params[param] = clamp(value, PARAM_RANGES[param]);
  return v;
}

// effort reveals the sampled face (tacitus gloss on oz's decision):
// the recording you made becomes that voice; capture/custody belongs
// to the brought field recorder later, manipulation lives here.
export function feedCompanion(companion, { voice, name, source }) {
  const v = companion.voices[voice];
  if (!v) throw new Error(`unknown voice "${voice}" (voices: ${VOICE_IDS.join(', ')})`);
  if (!['mic', 'resample', 'file'].includes(source)) {
    throw new Error(`unknown feed source "${source}" (sources: mic, resample, file)`);
  }
  companion.sampledRevealed = true;
  v.source = 'sample';
  v.sample = { name, source };
  return v;
}

// the pads: a controller. pointed at the companion by default, at
// anything trigger-speaking in principle. the seam is the design.
export function makePads({ target }) {
  if (!target?.trigger) throw new Error('pads need a target that speaks triggers');
  return {
    target,
    hit(voice, vel = 0.9, when = 0) { target.trigger(voice, vel, when); },
  };
}

// velocity from touch: pressure when hardware reports it, otherwise
// where in the pad the finger landed (center hits harder). honest
// fallback, clamped; the position itself is never recorded.
export function velocityFromTouch({ pressure = 0, x = 0.5, y = 0.5 } = {}) {
  if (pressure > 0) return Math.min(1, Math.max(0.05, pressure));
  const dist = Math.hypot(x - 0.5, y - 0.5) / Math.SQRT1_2; // 0 center, 1 corner
  return Math.min(1, Math.max(0.15, 1 - dist * 0.75));
}

// --- drum clips: hits are triggers in the score --------------------
export function makeDrumClip(name, { steps = 16 } = {}) {
  return { name, kind: 'drums', steps: undefined, length: steps, hits: [] };
}

export function recordHit(clip, { voice, at, vel = 0.9, quantize = true, source = 'drum-pads' }) {
  if (!VOICE_IDS.includes(voice)) {
    throw new Error(`unknown voice "${voice}" (voices: ${VOICE_IDS.join(', ')})`);
  }
  const length = clip.length ?? 16;
  let step = ((at % length) + length) % length;
  if (quantize) step = Math.round(step) % length;
  else step = Math.round(step * 100) / 100;
  const hit = {
    voice, step, vel: Math.min(1, Math.max(0.05, vel)),
    provenance: { source },
  };
  clip.hits.push(hit);
  clip.hits.sort((a, b) => a.step - b.step);
  return hit;
}

export function hitsAtStep(clip, step) {
  return (clip.hits ?? []).filter((h) => Math.floor(h.step) === step);
}

// sequencer drives the companion without pads: clip hits at a step
// trigger voices. same trigger language the pads speak.
export function driveCompanionAtStep(companion, clip, step, when = 0) {
  for (const hit of hitsAtStep(clip, step)) companion.trigger(hit.voice, hit.vel, when);
}

// xy pad rebinds to companion parameters (spec section 6: the pad
// binds to instrument parameters, including sample parameters)
export const DRUM_XY_BINDING = {
  x: { param: 'tone', min: 0, max: 1, curve: 'lin' },
  y: { param: 'decay', min: 0.02, max: 1, curve: 'lin' },
};

export function applyXyToCompanion(companion, params) {
  for (const voice of Object.keys(companion.voices)) {
    if (params.tone !== undefined) setVoiceParam(companion, voice, 'tone', params.tone);
    if (params.decay !== undefined) setVoiceParam(companion, voice, 'decay', params.decay);
  }
  return companion;
}
