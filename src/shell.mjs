// slice 6: shell logic for the designed-whole interface. pure:
// navigation order, context model, tempo, undo ring, record-arm
// unification. the dom shell (web/app.mjs) projects this; no
// interface owns data, and now no gadget owns capture state either.

// compartments in box order: home first, inscription last. the dock
// labels doors; front panels still speak in shapes.
export const VIEWS = [
  { id: 'grid', glyph: '◦', label: 'grid' },
  { id: 'xy', glyph: '◎', label: 'xy' },
  { id: 'seq', glyph: '▦', label: 'seq' },
  { id: 'drums', glyph: '◍', label: 'drums' },
  { id: 'piano', glyph: '♩', label: 'piano' },
  { id: 'visual', glyph: '◐', label: 'visual' },
  { id: 'dsl', glyph: '{ }', label: 'dsl' },
];
const indexOf = (view) => VIEWS.findIndex((v) => v.id === view);
export function nextView(view) {
  const i = indexOf(view);
  return i < 0 ? 'grid' : VIEWS[(i + 1) % VIEWS.length].id;
}
export function prevView(view) {
  const i = indexOf(view);
  return i < 0 ? 'grid' : VIEWS[(i - 1 + VIEWS.length) % VIEWS.length].id;
}

// one derivation for everything capture-relevant, readable at a
// glance from any gadget (the audit's worst finding was this state
// scattered per compartment).
export function contextModel({
  playing = false, scene = '', step = -1, bar = 0, tempo = 112,
  recordArm = false, quantize = true, saved = false, canUndo = false,
} = {}) {
  return {
    playing, scene, step, bar, tempo: clampTempo(tempo), canUndo,
    armLabel: recordArm ? 'recording armed' : 'recording off',
    quantizeLabel: quantize ? 'quantize on' : 'quantize off',
    saveLabel: saved ? 'saved on this device' : 'not saved yet',
  };
}

export const TEMPO_MIN = 60;
export const TEMPO_MAX = 180;
export function clampTempo(tempo) {
  return Math.min(TEMPO_MAX, Math.max(TEMPO_MIN, Math.round(tempo) || TEMPO_MIN));
}
export function stepTempo(tempo, delta) {
  return clampTempo(clampTempo(tempo) + delta);
}

// snapshot ring for shell undo: settled states, not gestures.
// push dedupes, undo/redo walk, a new push truncates the redo tail.
export function makeUndoStack(limit = 24) {
  let stack = [];
  let cursor = -1;
  return {
    push(state) {
      if (stack[cursor] === state) return false;
      stack = stack.slice(0, cursor + 1);
      stack.push(state);
      if (stack.length > limit) stack.shift();
      cursor = stack.length - 1;
      return true;
    },
    undo() {
      if (cursor <= 0) return null;
      cursor -= 1;
      return stack[cursor];
    },
    redo() {
      if (cursor >= stack.length - 1) return null;
      cursor += 1;
      return stack[cursor];
    },
    canUndo: () => cursor > 0,
    canRedo: () => cursor < stack.length - 1,
    current: () => stack[cursor] ?? null,
  };
}

// slices 3/5 kept separate drum/piano record flags; slice 6 has one
// arm. an explicit off anywhere wins — never silently re-arm.
export function unifyRecordArm(ui = {}) {
  if (typeof ui.recordArm === 'boolean') return ui.recordArm;
  if (ui.drumRecord === false || ui.pianoRecord === false) return false;
  return true;
}
