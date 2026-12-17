// slice 5: piano gadget (docs/slice-5.md). oz's decisions: all white
// keys, unlabeled, graphical scale selector, stretches/shrinks, root
// indicated, no piano roll. tacitus proposals: ring selector, rotate
// to transpose, tap filled dot to mode-shift, adjacent = next degree.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject, addScene, addTrack, addClip, resolveClip, captureTimeline } from '../src/substrate.mjs';
import {
  SCALES, SCALE_IDS, makePiano, setScale, keysFor, ringDots,
  transpose, modeShift, toggleTone, scaleNameFor,
  keyVelocity, makeNoteClip, recordNote, notesAtStep,
  toggleNoteStep, keyIndexForMidi, ensurePiano,
} from '../src/piano.mjs';
import { parse, print } from '../src/dsl.mjs';
import { serializeBox, deserializeBox } from '../src/persist.mjs';

test('1 scale catalog: modes, pentatonics, blues, whole, diminished, chromatic', () => {
  for (const id of ['ionian', 'dorian', 'phrygian', 'lydian', 'mixolydian',
    'aeolian', 'locrian', 'harmonic-minor', 'melodic-minor',
    'major-pentatonic', 'minor-pentatonic', 'blues',
    'whole-tone', 'diminished', 'chromatic']) {
    assert.ok(SCALE_IDS.includes(id), id);
  }
  assert.deepEqual(SCALES.ionian.tones, [0, 2, 4, 5, 7, 9, 11]);
  assert.equal(SCALES.chromatic.tones.length, 12);
  assert.equal(SCALES['minor-pentatonic'].tones.length, 5);
  for (const s of Object.values(SCALES)) {
    assert.equal(s.tones[0], 0);
    assert.ok(s.tones.every((t) => t >= 0 && t < 12));
  }
});

test('2 keyboard: adjacent key is next degree, width follows scale density', () => {
  const piano = makePiano(); // ionian, root c
  const keys = keysFor(piano);
  assert.equal(keys.length, 15); // two octaves of 7 + root cap
  assert.deepEqual(keys.slice(0, 8).map((k) => k.midi), [60, 62, 64, 65, 67, 69, 71, 72]);
  assert.ok(keys[0].isRoot && keys[7].isRoot && keys[14].isRoot);
  assert.ok(!keys[1].isRoot);
  setScale(piano, 'minor-pentatonic');
  assert.equal(keysFor(piano).length, 11); // wider keys
  setScale(piano, 'chromatic');
  assert.equal(keysFor(piano).length, 25); // narrower keys
  piano.octave = 1;
  assert.equal(keysFor(piano)[0].midi, 72);
});

test('3 ring: root at top, transpose rotates, mode shift re-roots the necklace', () => {
  const piano = makePiano();
  const dots = ringDots(piano);
  assert.equal(dots.length, 12);
  assert.deepEqual(dots.filter((d) => d.filled).map((d) => d.interval),
    [0, 2, 4, 5, 7, 9, 11]);
  assert.ok(dots[0].isRoot);
  transpose(piano, 2); // c -> d, same shape
  assert.equal(piano.root, 2);
  assert.equal(piano.scale, 'ionian');
  assert.equal(keysFor(piano)[0].midi, 62);
  transpose(piano, -2);
  modeShift(piano, 2); // tap the d dot: c ionian necklace, d root = dorian
  assert.equal(piano.root, 2);
  assert.equal(piano.scale, 'dorian');
  assert.deepEqual(piano.tones, SCALES.dorian.tones);
  // same pitch collection as before the shift
  assert.deepEqual(
    piano.tones.map((t) => (t + piano.root) % 12).sort((a, b) => a - b),
    [0, 2, 4, 5, 7, 9, 11]);
  assert.throws(() => modeShift(piano, 1), /not in the scale/);
});

test('3 custom scale by toggling dots; root cannot be toggled away', () => {
  const piano = makePiano();
  toggleTone(piano, 1); // add the flat two
  assert.equal(piano.scale, 'custom');
  assert.ok(piano.tones.includes(1));
  toggleTone(piano, 1); // back to ionian, named again
  assert.equal(piano.scale, 'ionian');
  assert.throws(() => toggleTone(piano, 0), /root/);
  assert.equal(scaleNameFor([0, 2, 4, 5, 7, 9, 11]), 'ionian');
  assert.equal(scaleNameFor([0, 1, 5]), 'custom');
});

test('4 velocity: pressure wins, else front of key hits harder', () => {
  assert.equal(keyVelocity({ pressure: 0.4, y: 0 }), 0.4);
  assert.ok(keyVelocity({ y: 1 }) > keyVelocity({ y: 0 }));
  assert.ok(keyVelocity({ y: 0 }) >= 0.05);
  assert.ok(keyVelocity({ y: 1 }) <= 1);
});

test('5 notes record as pitches + provenance, never key coordinates', () => {
  const clip = makeNoteClip('keys');
  const piano = makePiano();
  const note = recordNote(clip, { midi: 64, at: 3.4, vel: 0.8, len: 2, piano });
  assert.equal(note.step, 3); // quantized
  assert.equal(note.note, 64);
  assert.equal(note.provenance.source, 'piano');
  assert.equal(note.provenance.scale, 'ionian');
  assert.ok(!('x' in note) && !('y' in note) && !('key' in note));
  const loose = recordNote(clip, { midi: 67, at: 6.37, vel: 0.7, quantize: false, piano });
  assert.equal(loose.step, 6.37); // micro-timing kept
  assert.equal(notesAtStep(clip, 3).length, 1);
  assert.equal(notesAtStep(clip, 6).length, 1);
  // same pitch re-recorded on the same step replaces, not stacks
  recordNote(clip, { midi: 64, at: 3.1, vel: 0.5, piano });
  assert.equal(clip.notes.filter((n) => n.note === 64).length, 1);
  // playback lights the key the pitch lands on
  assert.equal(keyIndexForMidi(piano, 64), 2);
  assert.equal(keyIndexForMidi(piano, 61), null); // not in scale
});

test('6 note clips project to steps, fossilize, edit in the sequencer', () => {
  const project = createProject({ tempo: 112 });
  const scene = addScene(project, 'alpha');
  const clip = makeNoteClip('keys');
  recordNote(clip, { midi: 60, at: 0, vel: 0.9 });
  recordNote(clip, { midi: 67, at: 4, vel: 0.7 });
  addClip(addTrack(scene, { name: 'keys' }), clip);
  const steps = resolveClip(clip);
  assert.equal(steps.length, 16);
  assert.ok(steps[0].on && steps[0].note === 60);
  assert.ok(steps[4].on && steps[4].note === 67);
  project.launches.push({ scene: 'alpha', bars: 1 });
  const fossil = captureTimeline(project);
  assert.deepEqual(fossil.events.map((e) => e.note), [60, 67]);
  // sequencer tap toggles a note at the given pitch
  toggleNoteStep(clip, 8, 62);
  assert.equal(notesAtStep(clip, 8)[0].note, 62);
  toggleNoteStep(clip, 8, 62);
  assert.equal(notesAtStep(clip, 8).length, 0);
});

test('7 scale/root/notes persist; pre-piano boxes gain the gadget', () => {
  const project = createProject({ tempo: 112 });
  const scene = addScene(project, 'alpha');
  ensurePiano(project);
  setScale(project.piano, 'blues');
  transpose(project.piano, 9);
  const clip = scene.tracks.find((t) => t.name === 'keys').clips[0];
  recordNote(clip, { midi: 69, at: 0, vel: 0.9, piano: project.piano });
  const back = deserializeBox(JSON.parse(JSON.stringify(serializeBox(project, {}, {}))));
  assert.equal(back.project.piano.scale, 'blues');
  assert.equal(back.project.piano.root, 9);
  assert.equal(back.project.scenes[0].tracks[0].clips[0].notes[0].note, 69);
  // a slice-4 box: no piano, no keys track — gains both, empty
  const old = createProject({ tempo: 100 });
  const oldScene = addScene(old, 'alpha');
  addClip(addTrack(oldScene, { name: 'pulse' }),
    { name: 'pulse', steps: [{ on: true, note: 48, vel: 0.9 }], literal: { note: 48, vel: 0.9 } });
  const migrated = deserializeBox(JSON.parse(JSON.stringify(serializeBox(old, {}, {}))));
  assert.equal(migrated.project.piano.scale, 'ionian');
  const keys = migrated.project.scenes[0].tracks.find((t) => t.name === 'keys');
  assert.ok(keys);
  assert.deepEqual(keys.clips[0].notes, []);
});

test('8 dsl: piano + note lines round-trip', () => {
  const text = `tempo 112
piano scale dorian root 2 octave 0 tones 0,2,3,5,7,9,10
scene alpha
track keys role instrument port audio
clip keys notes
note 62 step 0 vel 0.9 len 2 source piano scale dorian root 2
note 69 step 4.5 vel 0.7 len 1 source piano scale dorian root 2
launch alpha bars 1
`;
  const project = parse(text);
  assert.equal(project.piano.scale, 'dorian');
  assert.equal(project.piano.root, 2);
  assert.equal(project.scenes[0].tracks[0].clips[0].notes.length, 2);
  assert.equal(print(project), text);
  assert.throws(() => parse('piano scale ionan root 0\n'), /ionan.*ionian/s);
});
