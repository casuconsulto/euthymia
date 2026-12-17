// piano gadget (slice 5). oz's decisions: no piano-roll gadget; a
// morphing keyboard that adjusts which keys are present to snap to
// scales; no black keys, all white keys, keys unlabeled; the scale
// selector shows graphical representations of which of the 12 tones
// are available, never names or numbers; the piano stretches or
// shrinks to accommodate the scale; the root note is indicated.
// tacitus proposals built on, labeled: twelve-dot ring selector
// (root at top, filled = available, scale as constellation, modes
// as rotations), drag ring to transpose, tap a filled dot to
// mode-shift, toggle dots for a custom scale, adjacent key = next
// scale degree, key width signals density, root as landmark notch.
// names live on the back panel / dsl / aria only. notes record as
// pitches + provenance, never key coordinates (spec section 10).

// founding scale set: a scale is its tone set (intervals from root).
// names are back-panel vocabulary; the front panel shows the ring.
export const SCALES = {
  ionian: { tones: [0, 2, 4, 5, 7, 9, 11] },
  dorian: { tones: [0, 2, 3, 5, 7, 9, 10] },
  phrygian: { tones: [0, 1, 3, 5, 7, 8, 10] },
  lydian: { tones: [0, 2, 4, 6, 7, 9, 11] },
  mixolydian: { tones: [0, 2, 4, 5, 7, 9, 10] },
  aeolian: { tones: [0, 2, 3, 5, 7, 8, 10] },
  locrian: { tones: [0, 1, 3, 5, 6, 8, 10] },
  'harmonic-minor': { tones: [0, 2, 3, 5, 7, 8, 11] },
  'melodic-minor': { tones: [0, 2, 3, 5, 7, 9, 11] },
  'major-pentatonic': { tones: [0, 2, 4, 7, 9] },
  'minor-pentatonic': { tones: [0, 3, 5, 7, 10] },
  blues: { tones: [0, 3, 5, 6, 7, 10] },
  'whole-tone': { tones: [0, 2, 4, 6, 8, 10] },
  diminished: { tones: [0, 1, 3, 4, 6, 7, 9, 10] },
  chromatic: { tones: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
};
export const SCALE_IDS = Object.keys(SCALES);
// back-panel root names (pitch classes); front panel never shows them
export const ROOT_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];

const mod12 = (n) => ((n % 12) + 12) % 12;

export function scaleNameFor(tones) {
  const key = [...tones].sort((a, b) => a - b).join(',');
  for (const [id, scale] of Object.entries(SCALES)) {
    if (scale.tones.join(',') === key) return id;
  }
  return 'custom';
}

// the gadget state: plain data on the project, so persistence, share
// links, and the dsl face all carry it without special casing.
export function makePiano({ scale = 'ionian', root = 0, octave = 0, tones } = {}) {
  if (!SCALES[scale] && scale !== 'custom') {
    throw new Error(`unknown scale "${scale}" (scales: ${SCALE_IDS.join(', ')})`);
  }
  return {
    kind: 'piano',
    scale,
    root: mod12(root),
    octave: Math.min(2, Math.max(-2, octave)),
    tones: tones ? [...tones].sort((a, b) => a - b) : [...SCALES[scale].tones],
  };
}

export function setScale(piano, scale) {
  if (!SCALES[scale]) {
    throw new Error(`unknown scale "${scale}" (scales: ${SCALE_IDS.join(', ')})`);
  }
  piano.scale = scale;
  piano.tones = [...SCALES[scale].tones];
  return piano;
}

// two octaves of scale degrees plus the root cap. adjacent key is
// the next degree (tacitus proposal), so shapes transpose within
// the scale and key width itself signals density: 11 wide keys for
// pentatonic, 25 narrow for chromatic. the stretch is the display.
export function keysFor(piano) {
  const base = 60 + piano.root + piano.octave * 12;
  const count = piano.tones.length * 2 + 1;
  return Array.from({ length: count }, (_, i) => {
    const degree = i % piano.tones.length;
    const oct = Math.floor(i / piano.tones.length);
    return {
      index: i,
      degree,
      midi: base + oct * 12 + piano.tones[degree],
      isRoot: degree === 0,
    };
  });
}

export function keyIndexForMidi(piano, midi) {
  const key = keysFor(piano).find((k) => k.midi === midi);
  return key ? key.index : null;
}

// the ring: twelve dots, root at top, filled = available tone.
// interval is semitones from the root; pitchClass is absolute.
export function ringDots(piano) {
  return Array.from({ length: 12 }, (_, interval) => ({
    interval,
    pitchClass: mod12(piano.root + interval),
    filled: piano.tones.includes(interval),
    isRoot: interval === 0,
  }));
}

// drag the ring: root moves, constellation shape kept.
export function transpose(piano, semitones) {
  piano.root = mod12(piano.root + semitones);
  return piano;
}

// tap a filled dot: it becomes root, the necklace rotates. same
// pitch collection, new center — ionian re-rooted on its second
// degree is dorian, and the catalog name follows if one exists.
export function modeShift(piano, interval) {
  if (!piano.tones.includes(interval)) {
    throw new Error(`tone ${interval} is not in the scale — tap a filled dot to re-root`);
  }
  piano.root = mod12(piano.root + interval);
  piano.tones = piano.tones.map((t) => mod12(t - interval)).sort((a, b) => a - b);
  piano.scale = scaleNameFor(piano.tones);
  return piano;
}

// tap an empty dot / long-press a filled one: custom scale by hand,
// field-guide discovery spirit. the root stays; a keyboard with no
// root landmark is just a row of teeth.
export function toggleTone(piano, interval) {
  if (interval === 0) throw new Error('the root tone cannot be toggled away — it is the landmark');
  piano.tones = piano.tones.includes(interval)
    ? piano.tones.filter((t) => t !== interval)
    : [...piano.tones, interval].sort((a, b) => a - b);
  piano.scale = scaleNameFor(piano.tones);
  return piano;
}

// velocity from touch: pressure when hardware reports it, else
// where on the key (y 0 at the back, 1 at the front edge — front
// hits harder, like a real key's leverage). position never records.
export function keyVelocity({ pressure = 0, y = 0.5 } = {}) {
  if (pressure > 0) return Math.min(1, Math.max(0.05, pressure));
  return Math.min(1, Math.max(0.05, 0.35 + Math.min(1, Math.max(0, y)) * 0.65));
}

// --- note clips: pitches are the score, like drum triggers ---------
export function makeNoteClip(name, { steps = 16 } = {}) {
  return { name, kind: 'notes', steps: undefined, length: steps, notes: [] };
}

export function recordNote(clip, {
  midi, at, vel = 0.9, len = 2, quantize = true, source = 'piano', piano = null,
}) {
  const length = clip.length ?? 16;
  let step = ((at % length) + length) % length;
  step = quantize ? Math.round(step) % length : Math.round(step * 100) / 100;
  const note = {
    note: Math.min(127, Math.max(0, Math.round(midi))),
    step,
    vel: Math.min(1, Math.max(0.05, vel)),
    len: Math.max(0.25, len),
    provenance: {
      source,
      ...(piano ? { scale: piano.scale, root: piano.root } : {}),
    },
  };
  const existing = clip.notes.findIndex((n) => n.note === note.note && n.step === note.step);
  if (existing >= 0) clip.notes[existing] = note;
  else clip.notes.push(note);
  clip.notes.sort((a, b) => a.step - b.step || a.note - b.note);
  return note;
}

export function notesAtStep(clip, step) {
  return (clip.notes ?? []).filter((n) => Math.floor(n.step) === step);
}

// sequencer grid editing of a note clip: tap toggles a note at the
// given pitch (the shell passes the current root), provenance says
// the sequencer wrote it, not the keys.
export function toggleNoteStep(clip, index, midi) {
  const existing = clip.notes.findIndex((n) => Math.floor(n.step) === index);
  if (existing >= 0) clip.notes.splice(existing, 1);
  else recordNote(clip, { midi, at: index, vel: 0.85, source: 'sequencer' });
  return clip;
}

export function dragNoteStep(clip, index, mode, amount) {
  const note = clip.notes.find((n) => Math.floor(n.step) === index);
  if (!note) return clip;
  if (mode === 'pitch') note.note = Math.min(127, Math.max(0, note.note + Math.round(amount)));
  else if (mode === 'velocity') note.vel = Math.min(1, Math.max(0.05, note.vel + amount));
  else throw new Error(`unknown drag mode "${mode}" (modes: pitch, velocity)`);
  return clip;
}

// a pre-piano box gains the gadget on load: default scale state and
// an empty keys track per scene. existing keys tracks are kept.
export function ensurePiano(project) {
  project.piano ??= makePiano();
  if (!project.piano.tones?.length) project.piano = makePiano(project.piano);
  for (const scene of project.scenes ?? []) {
    if (!scene.tracks.some((t) => t.clips[0]?.notes)) {
      scene.tracks.push({
        name: 'keys', role: 'instrument', port: 'audio',
        clips: [makeNoteClip('keys')],
      });
    }
  }
  return project;
}
