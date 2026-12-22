// euthymia web face (slice 2): thin dom/audio shell over src/faces.mjs
// semantics and the slice-1 substrate. no interface owns data: the
// project is the state, gadgets are projections of it (spec section 8).
import { createProject, addScene, addTrack, addClip, resolveClip, captureTimeline } from '../src/substrate.mjs';
import { makeGeneratedClip, regenerate, freezeClip } from '../src/generate.mjs';
import { print, parse } from '../src/dsl.mjs';
import {
  serializeBox, deserializeBox, encodeShare, decodeShare, fitsUrl, stripSamples,
} from '../src/persist.mjs';
import {
  XY_BINDING, xyToParams, makeXyRecorder, ghostAt,
  toggleStep, dragStep, stepState, launchScene, openingStep,
} from '../src/faces.mjs';
import {
  VOICES, makeCompanion, makePads, velocityFromTouch, makeDrumClip,
  recordHit, hitsAtStep, feedCompanion, applyXyToCompanion, DRUM_XY_BINDING,
} from '../src/drums.mjs';
import {
  SCALES, SCALE_IDS, ROOT_NAMES, makePiano, setScale, keysFor, ringDots,
  transpose, modeShift, toggleTone, keyVelocity, makeNoteClip,
  recordNote, notesAtStep, toggleNoteStep, dragNoteStep,
  keyIndexForMidi, ensurePiano,
} from '../src/piano.mjs';
import {
  VIEWS, nextView, prevView, contextModel, stepTempo,
  makeUndoStack, unifyRecordArm,
} from '../src/shell.mjs';
import {
  PATTERNS, PATTERN_IDS, VISUAL_PARAMS, ensureVisual, setPattern, setMode,
  setVisualParam, toggleCue, dragCue, recordVisualParams, effectiveParams,
  accompanyParams, fossilizeAccompaniment, makeTranslator, guardBrightness,
  audioFeatures, musicalState, visualFrame, frameFeatures,
  VISUAL_XY_BINDING, applyXyToVisual,
} from '../src/visual.mjs';

// --- seed project: two scenes, generated clips, one literal fossil ---
// a fresh box; a saved/shared box replaces it at boot (slice 4)
let project = createProject({ tempo: 112 });
project._ground = { tempo: true, meter: true, grid: true };

project.companion = makeCompanion();
project.piano = makePiano();
function seedDrums(hits) {
  const clip = makeDrumClip('kit');
  for (const [voice, step, vel] of hits) {
    recordHit(clip, { voice, at: step, vel, source: 'seed' });
  }
  return clip;
}
function seedKeys(notes) {
  const clip = makeNoteClip('keys');
  for (const [midi, step, vel, len] of notes) {
    recordNote(clip, { midi, at: step, vel, len, source: 'seed', piano: project.piano });
  }
  return clip;
}
function seedScene(name, pulseGen, bassClip, drumHits, keyNotes) {
  const scene = addScene(project, name);
  addClip(addTrack(scene, { name: 'pulse' }),
    makeGeneratedClip({ name: 'pulse', gen: pulseGen }));
  addClip(addTrack(scene, { name: 'bass' }), bassClip);
  addClip(addTrack(scene, { name: 'drums' }), seedDrums(drumHits));
  addClip(addTrack(scene, { name: 'keys' }), seedKeys(keyNotes));
  return scene;
}
seedScene('alpha',
  { prim: 'euclidean', slots: { hits: 5, steps: 16, note: 48, vel: 0.9 } },
  makeGeneratedClip({ name: 'bass', gen: { prim: 'prob', slots: { density: 0.35, steps: 16, seed: 7, notes: [36, 39, 43, 46], vel: 0.8 } } }),
  [['kick', 0, 1], ['kick', 8, 0.95], ['snare', 4, 0.9], ['snare', 12, 0.9],
   ['hat', 0, 0.5], ['hat', 2, 0.35], ['hat', 4, 0.5], ['hat', 6, 0.35],
   ['hat', 8, 0.5], ['hat', 10, 0.35], ['hat', 12, 0.5], ['openhat', 14, 0.55],
   ['shaker', 7, 0.3], ['shaker', 15, 0.3]],
  [[60, 0, 0.85, 3], [64, 3, 0.7, 2], [67, 6, 0.75, 3], [64, 10, 0.65, 2], [62, 12, 0.7, 3]]);
seedScene('beta',
  { prim: 'euclidean', slots: { hits: 3, steps: 16, rotate: 2, note: 45, vel: 0.9 } },
  { name: 'bass', literal: { note: 33, vel: 0.85 },
    steps: [...'x.....x...x.....'].map((c) => (c === 'x' ? { on: true, note: 33, vel: 0.85 } : { on: false })) },
  [['kick', 0, 1], ['kick', 7, 0.8], ['clap', 4, 0.85], ['clap', 12, 0.85],
   ['tom', 10, 0.7], ['tom', 14, 0.6], ['rim', 3, 0.5], ['rim', 11, 0.5],
   ['hat', 2, 0.4], ['hat', 6, 0.4], ['hat', 10, 0.4], ['hat', 14, 0.4]],
  [[57, 0, 0.85, 4], [60, 4, 0.7, 3], [62, 8, 0.75, 3], [60, 12, 0.65, 3]]);

ensureVisual(project); // alpha authored, beta accompanying: oz's "both"

const state = {
  view: 'grid',
  scene: 'alpha',
  seqTrack: 'pulse',
  dragMode: 'pitch',
  opening: 'wandering',
  drumVoice: 'kick',
  quantize: true,
  recordArm: true, // one arm for every gadget (slice 6)
  xyTarget: 'pulse',
  translatorOn: false, // visual->sound loop: a door, not a draft
  playing: false,
  step: -1,
  bar: 0,
};

const $ = (sel) => document.querySelector(sel);
const sceneOf = (name) => project.scenes.find((s) => s.name === name);
const clipOf = (sceneName, trackName) =>
  sceneOf(sceneName).tracks.find((t) => t.name === trackName).clips[0];

// --- audio: one shared filter is the sounding thing the xy pad bends -
let ctx = null, filter = null, master = null, xyVoice = null, analyser = null;
function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = 0.7;
  const limiter = ctx.createDynamicsCompressor();
  master.connect(limiter); limiter.connect(ctx.destination);
  filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  const start = xyToParams(XY_BINDING, 0.65, 0.3);
  filter.frequency.value = start.cutoff;
  filter.Q.value = start.resonance;
  filter.connect(master);
  // analyser tap for the visual toy: sound driving visuals (oz).
  // a tap, not a link in the chain — visuals never block audio.
  analyser = ctx.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.72;
  master.connect(analyser);
  // xy tone voice: bends under thumb, gain follows touch
  const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 110;
  const gain = ctx.createGain(); gain.gain.value = 0;
  osc.connect(gain); gain.connect(filter); osc.start();
  xyVoice = { osc, gain };
  return ctx;
}

const midiHz = (note) => 440 * 2 ** ((note - 69) / 12);
function playStep(note, vel, when, trackName) {
  const osc = ctx.createOscillator();
  osc.type = trackName === 'bass' ? 'triangle' : 'square';
  osc.frequency.value = midiHz(note);
  const gain = ctx.createGain();
  const peak = 0.22 * vel;
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(peak, when + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.001, when + (trackName === 'bass' ? 0.42 : 0.18));
  osc.connect(gain); gain.connect(filter);
  osc.start(when); osc.stop(when + 0.5);
}

// --- piano voice: one founding voice through the shared filter, so
// the xy pad bends keys like it bends pulse. sustained per finger.
function startKeyVoice(midi, vel, when) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(0.26 * vel, when + 0.012);
  gain.gain.setTargetAtTime(0.15 * vel, when + 0.012, 0.35);
  gain.connect(filter);
  const oscs = [['triangle', 0, 1], ['sawtooth', 4, 0.35]].map(([type, detune, level]) => {
    const osc = ctx.createOscillator();
    osc.type = type; osc.frequency.value = midiHz(midi); osc.detune.value = detune;
    const og = ctx.createGain(); og.gain.value = level;
    osc.connect(og); og.connect(gain); osc.start(when);
    return osc;
  });
  return {
    stop(at = ctx.currentTime) {
      gain.gain.cancelScheduledValues(at);
      gain.gain.setTargetAtTime(0, at, 0.06);
      for (const osc of oscs) osc.stop(at + 0.4);
    },
  };
}
function playNote(midi, vel, when, lenSteps) {
  const voice = startKeyVoice(midi, vel, when);
  voice.stop(when + Math.max(0.08, lenSteps * stepDur()));
  lightQueue.push({ midi, at: when });
}

// --- percussive companion: synthesized primary, sampled discovered --
let noiseBuf = null;
const sampleBuffers = new Map(); // voice -> AudioBuffer; buffers live
// in memory only, name+source serialize (custody: field recorder, later)
function noise() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  return src;
}
function env(peak, decay, when) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(peak, when);
  g.gain.exponentialRampToValueAtTime(0.001, when + Math.max(0.02, decay));
  g.connect(master);
  return g;
}
function toneOsc(type, from, to, peak, decay, when) {
  const osc = ctx.createOscillator(); osc.type = type;
  osc.frequency.setValueAtTime(from, when);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), when + decay * 0.8);
  osc.connect(env(peak, decay, when));
  osc.start(when); osc.stop(when + decay + 0.05);
}
function noiseHit(filterType, freq, q, peak, decay, when) {
  const src = noise();
  const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
  src.connect(f); f.connect(env(peak, decay, when));
  src.start(when); src.stop(when + decay + 0.05);
}
function synthVoice(id, vel, when, p) {
  const d = p.decay, t = p.tone, pit = p.pitch;
  switch (id) {
    case 'kick':
      toneOsc('sine', 160 * pit, 44 * pit, 0.9 * vel, 0.1 + d * 0.45, when);
      noiseHit('highpass', 1200 + t * 3000, 0.7, 0.12 * vel, 0.02, when);
      break;
    case 'snare':
      noiseHit('bandpass', 1400 + t * 1600, 0.8, 0.5 * vel, 0.06 + d * 0.22, when);
      toneOsc('triangle', 195 * pit, 150 * pit, 0.3 * vel, 0.05 + d * 0.1, when);
      break;
    case 'clap':
      for (let i = 0; i < 3; i++) noiseHit('bandpass', 1000 + t * 900, 1.6, 0.4 * vel, 0.05, when + i * 0.012);
      noiseHit('bandpass', 1000 + t * 900, 1.6, 0.35 * vel, 0.08 + d * 0.3, when + 0.036);
      break;
    case 'hat': noiseHit('highpass', 6500 + t * 3500, 0.7, 0.28 * vel, 0.02 + d * 0.07, when); break;
    case 'openhat': noiseHit('highpass', 6500 + t * 3500, 0.7, 0.3 * vel, 0.15 + d * 0.55, when); break;
    case 'tom': toneOsc('sine', 185 * pit, 88 * pit, 0.6 * vel, 0.12 + d * 0.4, when); break;
    case 'rim':
      toneOsc('square', 1720 * pit, 1650 * pit, 0.18 * vel, 0.015 + d * 0.04, when);
      noiseHit('bandpass', 3200 + t * 2000, 2, 0.2 * vel, 0.02, when);
      break;
    case 'shaker': {
      const src = noise();
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 4800 + t * 3000;
      const g = ctx.createGain();
      const dur = 0.05 + d * 0.16;
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(0.3 * vel, when + dur * 0.4);
      g.gain.exponentialRampToValueAtTime(0.001, when + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(when); src.stop(when + dur + 0.05);
      break;
    }
  }
}
function playVoice(id, vel, when) {
  const voice = project.companion.voices[id];
  const p = voice.params;
  if (voice.source === 'sample' && sampleBuffers.has(id)) {
    const buffer = sampleBuffers.get(id);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    src.playbackRate.value = p.pitch;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.value = 800 + p.tone * 12000;
    const start = p.trimStart * buffer.duration;
    const dur = Math.max(0.02, (p.trimEnd - p.trimStart) * buffer.duration);
    src.connect(f); f.connect(env(0.85 * vel, Math.min(dur, 0.05 + p.decay * 1.4), when));
    src.start(when, start, dur + 0.05);
  } else {
    synthVoice(id, vel, when, p);
  }
  lightQueue.push({ voice: id, at: when });
}
// pads are a controller pointed at the companion; the seam is real
const pads = makePads({ target: { trigger: (voice, vel, when) => playVoice(voice, vel, when || ctx.currentTime) } });
const lightQueue = [];

// lookahead scheduler over the active scene; audio priority, tiny cpu
const stepDur = () => 60 / project.tempo / 4;
let nextStepTime = 0, nextStep = 0, schedulerTimer = null;
function schedule() {
  while (nextStepTime < ctx.currentTime + 0.12) {
    const scene = sceneOf(state.scene);
    for (const track of scene.tracks) {
      if (track.port === 'visual') continue; // visuals are seen, not scheduled as notes
      const clip = track.clips[0];
      if (clip.hits) {
        // sequencer drives the companion without pads (the seam)
        for (const hit of hitsAtStep(clip, nextStep)) {
          playVoice(hit.voice, hit.vel,
            nextStepTime + (hit.step - Math.floor(hit.step)) * stepDur());
        }
        continue;
      }
      if (clip.notes) {
        for (const note of notesAtStep(clip, nextStep)) {
          playNote(note.note, note.vel,
            nextStepTime + (note.step - Math.floor(note.step)) * stepDur(), note.len);
        }
        continue;
      }
      const step = resolveClip(clip)[nextStep];
      if (step?.on) playStep(step.note, step.vel ?? 0.9, nextStepTime, track.name);
    }
    if (nextStep === 0) {
      // a bar of the performance precipitates into the fossil
      launchScene(project, state.scene);
      recorder.loopReturn();
      flushRecording();
      state.bar++;
      renderFossil(); renderDsl();
    }
    nextStepTime += stepDur();
    nextStep = (nextStep + 1) % 16;
  }
}
function setPlaying(on) {
  ensureAudio();
  state.playing = on;
  $('#play').textContent = on ? '❚❚' : '▶';
  $('#play').classList.toggle('playing', on);
  $('#play').setAttribute('aria-pressed', String(on));
  renderContext();
  if (on) {
    nextStep = 0; nextStepTime = ctx.currentTime + 0.06;
    schedulerTimer = setInterval(schedule, 25);
  } else {
    clearInterval(schedulerTimer);
    state.step = -1; paintPlayhead();
  }
}
$('#play').addEventListener('click', () => setPlaying(!state.playing));

// playhead + ghost, one rAF; visuals may drop frames, audio may not
function frame() {
  requestAnimationFrame(frame);
  if (state.playing && ctx) {
    const elapsed = ctx.currentTime - (nextStepTime - stepDur() * ((nextStep + 15) % 16 + 1));
    const pos = ((elapsed / stepDur()) % 16 + 16) % 16;
    const step = Math.floor(pos);
    if (step !== state.step) { state.step = step; paintPlayhead(); renderContext(); }
    state.pos = pos;
    $('#bar-readout').textContent = `bar ${state.bar}`;
  }
  if (ctx) {
    while (lightQueue.length && lightQueue[0].at <= ctx.currentTime) {
      const item = lightQueue.shift();
      if (item.midi !== undefined) lightKey(item.midi);
      else lightPad(item.voice);
    }
  }
  if (state.view === 'xy') drawXy();
  if (state.view === 'visual' || state.translatorOn) drawVisual();
}
requestAnimationFrame(frame);

// --- context band + toast + dock (slice 6: designed whole) ---------
let toastTimer = null;
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}
const undoStack = makeUndoStack(24);
let savedOnce = false;
function renderContext() {
  const m = contextModel({
    playing: state.playing, scene: state.scene, step: state.step,
    bar: state.bar, tempo: project.tempo, recordArm: state.recordArm,
    quantize: state.quantize, saved: savedOnce, canUndo: undoStack.canUndo(),
  });
  $('#scene-name').textContent = m.scene;
  $('#tempo-value').textContent = m.tempo;
  const arm = $('#arm');
  arm.setAttribute('aria-pressed', String(state.recordArm));
  arm.setAttribute('aria-label', m.armLabel);
  arm.title = m.armLabel + ' — tap to ' + (state.recordArm ? 'disarm' : 'arm');
  $('#undo').disabled = !m.canUndo;
  const dot = $('#save-dot');
  dot.classList.toggle('saved', savedOnce);
  dot.setAttribute('aria-label', m.saveLabel);
  dot.title = m.saveLabel;
  $('#step-pips').innerHTML = Array.from({ length: 16 }, (_, i) =>
    `<i class="${i % 4 === 0 ? 'beat' : ''} ${i === m.step ? 'now' : ''}"></i>`).join('');
  // one capture grammar: every record/quantize toggle mirrors the arm
  for (const [id, on] of [['#drum-record', state.recordArm],
    ['#piano-record', state.recordArm], ['#visual-record', state.recordArm],
    ['#drum-quantize', state.quantize], ['#piano-quantize', state.quantize],
    ['#visual-quantize', state.quantize]]) {
    const el = $(id);
    if (el) { el.classList.toggle('active', on); el.setAttribute('aria-pressed', String(on)); }
  }
}
$('#tempo-down').addEventListener('click', () => {
  project.tempo = stepTempo(project.tempo, -1); renderContext(); renderDsl();
});
$('#tempo-up').addEventListener('click', () => {
  project.tempo = stepTempo(project.tempo, 1); renderContext(); renderDsl();
});
$('#arm').addEventListener('click', () => {
  state.recordArm = !state.recordArm;
  renderContext();
  toast(state.recordArm ? 'recording armed — touches will be captured' : 'recording off — play freely, nothing captured');
});
$('#undo').addEventListener('click', () => {
  const previous = undoStack.undo();
  if (!previous) return;
  try {
    applyBox(deserializeBox(JSON.parse(previous)));
    toast('undone — previous box state restored');
  } catch { toast('undo could not restore that state'); }
  renderContext();
});

// --- views ------------------------------------------------------------
function setView(view) {
  state.view = VIEWS.some((v) => v.id === view) ? view : 'grid';
  view = state.view;
  document.querySelectorAll('.dock-btn').forEach((t) => {
    const active = t.dataset.view === view;
    t.classList.toggle('active', active);
    t.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.view').forEach((v) =>
    v.classList.toggle('active', v.id === `view-${view}`));
  if (view === 'xy') sizeXyCanvas();
  if (view === 'visual') sizeVisualCanvas();
  renderAll();
}
// thumb dock: compartments as labeled doors. shelf on the grid
// mirrors it, plus the two not-yet compartments named as shut.
$('#dock').innerHTML = VIEWS.map((v) => `
  <button class="dock-btn" data-view="${v.id}" role="tab" aria-selected="false"
    aria-label="${v.label} compartment">
    <span class="glyph">${v.glyph}</span><span class="door">${v.label}</span>
  </button>`).join('');
document.querySelectorAll('.dock-btn').forEach((t) =>
  t.addEventListener('click', () => { ensureAudio(); setView(t.dataset.view); }));
const SHUT = [
  { glyph: '▣', label: 'recorder · not yet' },
];
$('#compartments').innerHTML =
  VIEWS.filter((v) => v.id !== 'grid').map((v) => `
    <button class="compartment ajar" data-view="${v.id}" aria-label="${v.label} compartment, open">
      <span class="glyph">${v.glyph}</span><span class="door">${v.label}</span>
    </button>`).join('') +
  SHUT.map((v) => `
    <div class="compartment shut" aria-label="${v.label}">
      <span class="glyph">${v.glyph}</span><span class="door">${v.label}</span>
    </div>`).join('');
document.querySelectorAll('.compartment[data-view]').forEach((el) =>
  el.addEventListener('click', () => { ensureAudio(); setView(el.dataset.view); }));
// swipe the context band or dock to move between compartments;
// gadget surfaces keep their own gestures untouched.
for (const el of [$('#chrome'), $('#dock')]) {
  let startX = null;
  el.addEventListener('pointerdown', (e) => { startX = e.clientX; });
  el.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) < 48) return;
    ensureAudio();
    setView(dx < 0 ? nextView(state.view) : prevView(state.view));
  });
}
window.addEventListener('keydown', (e) => {
  if (e.target.matches?.('input, textarea, pre')) return;
  if (e.key === 'ArrowRight') setView(nextView(state.view));
  if (e.key === 'ArrowLeft') setView(prevView(state.view));
});

function renderScenes() {
  $('#scene-name').textContent = state.scene;
  $('#scenes').innerHTML = project.scenes.map((scene) => `
    <button class="scene ${scene.name === state.scene ? 'active' : ''}" data-scene="${scene.name}">
      <span class="name">${scene.name}</span>
      ${scene.tracks.map((track) => `
        <span class="mini ${track.name}">${
          resolveClip(track.clips[0]).map((s) => `<i class="${s.on ? 'on' : ''}"></i>`).join('')
        }</span>`).join('')}
    </button>`).join('');
  document.querySelectorAll('.scene').forEach((el) =>
    el.addEventListener('click', () => {
      ensureAudio();
      state.scene = el.dataset.scene;
      if (!state.playing) { launchScene(project, state.scene); }
      toast(`scene ${state.scene}${state.playing ? ' — lands on the next bar' : ''}`);
      renderAll();
    }));
}

function renderFossil() {
  const el = $('#fossil');
  if (!project.launches.length) {
    el.innerHTML = '<span class="empty">◦ the timeline is listening</span>';
    return;
  }
  const fossil = captureTimeline(project);
  el.innerHTML = fossil.segments.map((s) =>
    `<span class="seg">${s.scene} · ${s.bars}</span>`).join('');
}

// --- sequencer gadget -------------------------------------------------
function renderSeq() {
  const clip = clipOf(state.scene, state.seqTrack);
  if (!sceneOf(state.scene).tracks.some((t) => t.name === state.seqTrack
    && !t.clips[0].hits && t.clips[0].kind !== 'visual')) state.seqTrack = 'pulse';
  $('#seq-track').innerHTML = sceneOf(state.scene).tracks.filter((t) => !t.clips[0].hits && t.clips[0].kind !== 'visual').map((t) =>
    `<button data-track="${t.name}" class="${t.name === state.seqTrack ? 'active' : ''}" aria-pressed="${t.name === state.seqTrack}">${t.name}</button>`).join('');
  document.querySelectorAll('#seq-track button').forEach((b) =>
    b.addEventListener('click', () => { state.seqTrack = b.dataset.track; renderSeq(); }));
  $('#seq-grid').innerHTML = resolveClip(clip).map((step, i) => {
    const st = stepState(clip, i);
    const pitchT = st.note == null ? 0.5 : Math.min(1, Math.max(0, (st.note - 24) / 48));
    return `<button class="step ${st.on ? 'on' : 'off'} ${st.overridden ? 'overridden' : ''} ${i % 4 === 0 ? 'beat' : ''}"
      data-step="${i}" role="gridcell" aria-label="step ${i + 1} ${st.on ? 'on' : 'off'}">
      <span class="fill" style="height:${Math.round((st.vel ?? 0.2) * 76)}%"></span>
      <span class="dot" style="bottom:${Math.round(10 + pitchT * 76)}%"></span>
    </button>`;
  }).join('');
  document.querySelectorAll('.step').forEach((el) => wireStep(el));
  paintPlayhead();
  const prov = $('#seq-prov');
  prov.textContent = clip.gen ? '◆' : '◇';
  prov.classList.toggle('literal', !clip.gen);
  prov.title = clip.gen
    ? `generated: ${clip.provenance.prim} ${JSON.stringify(clip.provenance.slots)}`
    : clip.notes ? 'recorded pitches' : 'literal steps';
  const scrub = $('#seq-scrub');
  scrub.disabled = !clip.gen;
  $('#seq-freeze').disabled = !clip.gen;
  if (clip.gen) {
    scrub.value = clip.gen.prim === 'euclidean'
      ? clip.gen.slots.hits : Math.round((clip.gen.slots.density ?? 0.4) * 15);
  }
}

function wireStep(el) {
  const index = Number(el.dataset.step);
  let startY = null, moved = 0, lastUnits = 0;
  el.addEventListener('pointerdown', (e) => {
    ensureAudio();
    el.setPointerCapture(e.pointerId);
    startY = e.clientY; moved = 0; lastUnits = 0;
  });
  el.addEventListener('pointermove', (e) => {
    if (startY == null) return;
    const dy = startY - e.clientY;
    moved = Math.max(moved, Math.abs(dy));
    const clip = clipOf(state.scene, state.seqTrack);
    const drag = clip.notes ? dragNoteStep : dragStep;
    if (state.dragMode === 'pitch') {
      const units = Math.round(dy / 14);
      if (units !== lastUnits) { drag(clip, index, 'pitch', units - lastUnits); lastUnits = units; renderSeq(); renderDsl(); }
    } else {
      const units = dy / 160;
      if (Math.abs(units - lastUnits) > 0.02) { drag(clip, index, 'velocity', units - lastUnits); lastUnits = units; renderSeq(); renderDsl(); }
    }
  });
  el.addEventListener('pointerup', () => {
    if (startY != null && moved < 8) {
      const clip = clipOf(state.scene, state.seqTrack);
      if (clip.notes) {
        // tap writes a note at the current root; the keys audition it
        toggleNoteStep(clip, index, 60 + project.piano.root + project.piano.octave * 12);
      } else toggleStep(clip, index);
      renderAll();
    }
    startY = null;
  });
}

function paintPlayhead() {
  document.querySelectorAll('.step').forEach((el) =>
    el.classList.toggle('playhead', Number(el.dataset.step) === state.step));
}
document.querySelectorAll('#seq-drag button').forEach((b) =>
  b.addEventListener('click', () => {
    state.dragMode = b.dataset.drag;
    document.querySelectorAll('#seq-drag button').forEach((x) => {
      x.classList.toggle('active', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    });
  }));
$('#seq-scrub').addEventListener('input', (e) => {
  const clip = clipOf(state.scene, state.seqTrack);
  if (!clip.gen) return;
  const v = Number(e.target.value);
  regenerate(clip, clip.gen.prim === 'euclidean' ? { hits: v } : { density: v / 15 });
  renderSeq(); renderScenes(); renderDsl();
});
$('#seq-freeze').addEventListener('click', () => {
  const track = sceneOf(state.scene).tracks.find((t) => t.name === state.seqTrack);
  if (track.clips[0].gen) track.clips[0] = freezeClip(track.clips[0]);
  renderAll();
});

// --- xy pad gadget ------------------------------------------------------
let recorder = makeXyRecorder(project, { track: 'pulse' });
const pad = $('#xy-pad');
const canvas = $('#xy-canvas');
const touches = new Map(); // pointerId -> {x, y} in pad space; display only
let trail = [];

function sizeXyCanvas() {
  const r = pad.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(r.width * devicePixelRatio));
  canvas.height = Math.max(1, Math.round(r.height * devicePixelRatio));
}
window.addEventListener('resize', sizeXyCanvas);

function padPoint(e) {
  const r = pad.getBoundingClientRect();
  return {
    x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
    y: Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height)),
  };
}
function bendTo(x, y) {
  ensureAudio();
  if (state.xyTarget === 'drums') {
    // pad binds to companion parameters, sample params included
    applyXyToCompanion(project.companion, xyToParams(DRUM_XY_BINDING, x, y));
    renderDsl();
  }
  if (state.xyTarget === 'visual') {
    // pad binds to the visual clip: x density, y spin (slice 7)
    applyXyToVisual(clipOf(state.scene, 'visual'), xyToParams(VISUAL_XY_BINDING, x, y));
    renderVisual(); renderDsl();
  }
  const params = xyToParams(XY_BINDING, x, y);
  const t = ctx.currentTime;
  filter.frequency.setTargetAtTime(params.cutoff, t, 0.03);
  filter.Q.setTargetAtTime(params.resonance, t, 0.03);
  xyVoice.osc.frequency.setTargetAtTime(55 * 2 ** (x * 2), t, 0.03);
  xyVoice.gain.gain.setTargetAtTime(0.12, t, 0.05);
  $('#xy-hint').style.display = 'none';
}
function recordAt(x, y, phase) {
  if (!state.playing || !state.recordArm || state.xyTarget !== 'pulse') return;
  const at = Math.round((state.pos ?? 0) * 4) / 4;
  recorder[phase](x, y, at);
}
function flushRecording() {
  if (!recorder.pending) return; // no new gesture: the fossil stands
  // a fresh gesture replaces the previous xy fossil for the track
  project.params = project.params.filter(
    (r) => !(r.track === 'pulse' && r.provenance.source === 'xy-pad'));
  recorder.flush();
}

pad.addEventListener('pointerdown', (e) => {
  pad.setPointerCapture(e.pointerId);
  const p = padPoint(e);
  touches.set(e.pointerId, p);
  bendTo(p.x, p.y);
  recordAt(p.x, p.y, 'down');
});
pad.addEventListener('pointermove', (e) => {
  if (!touches.has(e.pointerId)) return;
  const p = padPoint(e);
  touches.set(e.pointerId, p);
  bendTo(p.x, p.y); // last finger wins the bend; all fingers show
  recordAt(p.x, p.y, 'move');
});
const releasePad = (e) => {
  touches.delete(e.pointerId);
  if (!touches.size && xyVoice) {
    xyVoice.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    recorder.up();
    if (!state.playing) flushRecording(), renderDsl();
  }
};
pad.addEventListener('pointerup', releasePad);
pad.addEventListener('pointercancel', releasePad);
document.querySelectorAll('#xy-target button').forEach((b) =>
  b.addEventListener('click', () => {
    state.xyTarget = b.dataset.target;
    document.querySelectorAll('#xy-target button').forEach((x) => {
      x.classList.toggle('active', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    });
    $('#xy-note').textContent = state.xyTarget === 'drums'
      ? 'x tone · y decay (companion)'
      : state.xyTarget === 'visual' ? 'x density · y spin (visual)'
      : 'x cutoff · y resonance';
  }));
document.querySelectorAll('#xy-mode button').forEach((b) =>
  b.addEventListener('click', () => {
    recorder.setMode(b.dataset.mode);
    document.querySelectorAll('#xy-mode button').forEach((x) => {
      x.classList.toggle('active', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    });
  }));

function drawXy() {
  const g = canvas.getContext?.('2d');
  if (!g) return;
  const w = canvas.width, h = canvas.height;
  if (!w) return;
  g.clearRect(0, 0, w, h);
  g.strokeStyle = '#2f4a2055'; g.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    g.beginPath(); g.moveTo((w / 4) * i, 0); g.lineTo((w / 4) * i, h); g.stroke();
    g.beginPath(); g.moveTo(0, (h / 4) * i); g.lineTo(w, (h / 4) * i); g.stroke();
  }
  // ghost: recorded values replaying on the pad (oz's isomorphism)
  const ghost = state.playing ? ghostAt(project, 'pulse', state.pos ?? 0) : null;
  if (ghost) {
    trail.push(ghost); if (trail.length > 40) trail.shift();
    g.strokeStyle = '#ff7ad966'; g.lineWidth = 2; g.beginPath();
    trail.forEach((p, i) => {
      const px = p.x * w, py = (1 - p.y) * h;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    });
    g.stroke();
    g.fillStyle = '#ff7ad9';
    g.beginPath(); g.arc(ghost.x * w, (1 - ghost.y) * h, 7 * devicePixelRatio, 0, 7); g.fill();
  } else trail = [];
  for (const p of touches.values()) {
    g.fillStyle = '#9fe870';
    g.beginPath(); g.arc(p.x * w, (1 - p.y) * h, 16 * devicePixelRatio, 0, 7); g.fill();
    g.strokeStyle = '#c8ffb0'; g.lineWidth = 2;
    g.beginPath(); g.arc(p.x * w, (1 - p.y) * h, 26 * devicePixelRatio, 0, 7); g.stroke();
  }
}

// --- drum pads + companion face ---------------------------------------
function renderPads() {
  $('#pads').innerHTML = VOICES.map((v) => {
    const voice = project.companion.voices[v.id];
    return `<button class="pad ${voice.source === 'sample' ? 'sampled' : ''}"
      data-voice="${v.id}" role="gridcell"
      aria-label="${v.id} pad${voice.source === 'sample' ? ', sampled' : ''}">
      <span>${v.shape}</span><span class="vel"><i></i></span></button>`;
  }).join('');
  document.querySelectorAll('.pad').forEach((el) => wirePad(el));
  $('#drum-voice').textContent = state.drumVoice +
    (project.companion.voices[state.drumVoice].source === 'sample' ? ' ◐' : '');
}
function lightPad(voice) {
  const el = document.querySelector(`.pad[data-voice="${voice}"]`);
  if (!el) return;
  el.classList.add('lit');
  setTimeout(() => el.classList.remove('lit'), 130);
}
function wirePad(el) {
  const voice = el.dataset.voice;
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    ensureAudio();
    const r = el.getBoundingClientRect();
    const vel = velocityFromTouch({
      pressure: e.pressure,
      x: (e.clientX - r.left) / r.width,
      y: (e.clientY - r.top) / r.height,
    });
    state.drumVoice = voice;
    pads.hit(voice, vel); // controller -> companion, pre-wired seam
    el.querySelector('.vel i').style.width = `${Math.round(vel * 100)}%`;
    if (state.playing && state.recordArm) {
      // record the trigger + provenance, never the pad state
      recordHit(clipOf(state.scene, 'drums'),
        { voice, at: state.pos ?? 0, vel, quantize: state.quantize });
      renderScenes(); renderDsl();
    }
    $('#drum-voice').textContent = voice +
      (project.companion.voices[voice].source === 'sample' ? ' ◐' : '');
  });
}
const toggleQuantize = () => {
  state.quantize = !state.quantize;
  renderContext();
  toast(state.quantize ? 'quantize on — hits snap to steps' : 'quantize off — micro-timing kept');
};
const toggleArm = () => $('#arm').click();
$('#drum-quantize').addEventListener('click', toggleQuantize);
$('#drum-record').addEventListener('click', toggleArm);
$('#drum-clear').addEventListener('click', () => {
  clipOf(state.scene, 'drums').hits = [];
  toast('drum hits cleared — undo in the top band');
  renderScenes(); renderDsl();
});

// feed the companion: effort reveals the sampled face (tacitus gloss).
// capture is minimal here; custody belongs to the field recorder.
async function adoptSample(arrayBuffer, name, source) {
  ensureAudio();
  const buffer = await ctx.decodeAudioData(arrayBuffer);
  sampleBuffers.set(state.drumVoice, buffer);
  samplesData.set(state.drumVoice, { name, source, wav: wavBase64(buffer) });
  const revealed = !project.companion.sampledRevealed;
  feedCompanion(project.companion,
    { voice: state.drumVoice, name, source });
  $('#feed-note').textContent = revealed
    ? `the companion was listening. ${state.drumVoice} is yours now.`
    : `${state.drumVoice} ← ${name}`;
  renderPads(); renderDsl();
  saveBox();
  pads.hit(state.drumVoice, 0.9);
}
let activeRecorder = null;
async function toggleRecord(button, getStream, source, name) {
  ensureAudio();
  if (activeRecorder) { activeRecorder.stop(); return; }
  let stream;
  try { stream = await getStream(); }
  catch { $('#feed-note').textContent = 'no ears available. the synth face remains.'; return; }
  const chunks = [];
  const rec = new MediaRecorder(stream);
  activeRecorder = rec;
  button.classList.add('recording');
  button.textContent = '■ stop';
  rec.addEventListener('dataavailable', (e) => chunks.push(e.data));
  rec.addEventListener('stop', async () => {
    activeRecorder = null;
    button.classList.remove('recording');
    button.textContent = source;
    stream.getTracks?.().forEach((t) => t.stop());
    try {
      const blob = new Blob(chunks, { type: rec.mimeType });
      await adoptSample(await blob.arrayBuffer(), name, source);
    } catch { $('#feed-note').textContent = 'that take would not decode. try again.'; }
  });
  rec.start();
  $('#feed-note').textContent = source === 'mic'
    ? 'make a sound worth keeping…' : 'the box is listening to itself…';
}
$('#feed-mic').addEventListener('click', (e) =>
  toggleRecord(e.currentTarget,
    () => navigator.mediaDevices.getUserMedia({ audio: true }),
    'mic', `mic-${Date.now() % 100000}`));
$('#feed-resample').addEventListener('click', (e) =>
  toggleRecord(e.currentTarget, async () => {
    const dest = ctx.createMediaStreamDestination();
    master.connect(dest);
    return dest.stream;
  }, 'resample', `box-${Date.now() % 100000}`));
async function adoptFile(file) {
  if (!file) return;
  try {
    await adoptSample(await file.arrayBuffer(),
      file.name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9-]+/gi, '-').toLowerCase(), 'file');
  } catch { $('#feed-note').textContent = 'that file would not decode as audio.'; }
}
$('#feed-file').addEventListener('change', (e) => adoptFile(e.target.files[0]));
const padsEl = $('#pads');
padsEl.addEventListener('dragover', (e) => { e.preventDefault(); padsEl.classList.add('dragover'); });
padsEl.addEventListener('dragleave', () => padsEl.classList.remove('dragover'));
padsEl.addEventListener('drop', (e) => {
  e.preventDefault(); padsEl.classList.remove('dragover');
  adoptFile(e.dataTransfer.files[0]);
});

// --- piano gadget: all white keys, graphical scales (slice 5) -------
// front panel: constellations and teeth. names on the back panel.
const dotPos = (interval, radius) => {
  const angle = (interval / 12) * Math.PI * 2 - Math.PI / 2; // root at top
  return [50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius];
};
function renderPiano() {
  const piano = project.piano;
  $('#ring').innerHTML = ringDots(piano).map((d) => {
    const [x, y] = dotPos(d.interval, 40);
    return `<button class="ring-dot ${d.filled ? 'filled' : ''} ${d.isRoot ? 'root' : ''}"
      data-interval="${d.interval}" style="left:${x}%;top:${y}%"
      aria-label="tone ${ROOT_NAMES[d.pitchClass]}${d.isRoot ? ', root' : d.filled ? ', in scale' : ', not in scale'}"></button>`;
  }).join('');
  $('#scale-strip').innerHTML = SCALE_IDS.map((id) => `
    <button class="mini-ring ${piano.scale === id ? 'active' : ''}" data-scale="${id}"
      aria-label="scale ${id}" title="${id}">${
      Array.from({ length: 12 }, (_, interval) => {
        const [x, y] = dotPos(interval, 38);
        const filled = SCALES[id].tones.includes(interval);
        return `<i class="${interval === 0 ? 'root' : filled ? 'filled' : ''}"
          style="left:${x}%;top:${y}%"></i>`;
      }).join('')
    }</button>`).join('');
  document.querySelectorAll('.mini-ring').forEach((el) =>
    el.addEventListener('click', () => {
      ensureAudio();
      setScale(project.piano, el.dataset.scale);
      renderPiano(); renderDsl();
    }));
  renderKeys();
  $('#piano-name').textContent =
    `${piano.scale} · root ${ROOT_NAMES[piano.root]} · octave ${piano.octave > 0 ? '+' : ''}${piano.octave}`;
}
const activeKeys = new Map(); // pointerId -> { index, midi, voice, recorded, startStep }
function renderKeys() {
  const pressed = new Set([...activeKeys.values()].map((a) => a.index));
  $('#keys').innerHTML = keysFor(project.piano).map((k) => `
    <button class="key ${k.isRoot ? 'root' : ''} ${pressed.has(k.index) ? 'pressed' : ''}"
      data-index="${k.index}" data-midi="${k.midi}"
      aria-label="key ${ROOT_NAMES[k.midi % 12]}${Math.floor(k.midi / 12) - 1}${k.isRoot ? ', root' : ''}">
      ${k.isRoot ? '<span class="notch"></span>' : ''}
    </button>`).join('');
}
function lightKey(midi) {
  const index = keyIndexForMidi(project.piano, midi);
  if (index === null) return; // pitch not present under current scale
  const el = document.querySelector(`.key[data-index="${index}"]`);
  if (!el) return;
  el.classList.add('lit');
  setTimeout(() => el.classList.remove('lit'), 160);
}
function keyOn(pointerId, index, vel) {
  const key = keysFor(project.piano)[index];
  if (!key) return;
  ensureAudio();
  const voice = startKeyVoice(key.midi, vel, ctx.currentTime);
  let recorded = null;
  if (state.playing && state.recordArm) {
    // record the pitch + provenance, never the key coordinate
    recorded = recordNote(clipOf(state.scene, 'keys'), {
      midi: key.midi, at: state.pos ?? 0, vel, len: 2,
      quantize: state.quantize, piano: project.piano,
    });
    renderScenes(); renderDsl();
  }
  activeKeys.set(pointerId, { index, midi: key.midi, voice, recorded, startPos: state.pos ?? 0 });
  renderKeys();
}
function keyOff(pointerId) {
  const active = activeKeys.get(pointerId);
  if (!active) return;
  active.voice.stop();
  if (active.recorded && state.playing) {
    // held length becomes the note's length, in steps
    let held = (state.pos ?? 0) - active.startPos;
    if (held < 0) held += 16;
    active.recorded.len = Math.min(16, Math.max(0.5, Math.round(held * 2) / 2 || 0.5));
    renderDsl();
  }
  activeKeys.delete(pointerId);
  renderKeys();
}
const keysEl = $('#keys');
function keyAtPoint(e) {
  const r = keysEl.getBoundingClientRect();
  const count = keysFor(project.piano).length;
  const index = Math.floor(((e.clientX - r.left) / r.width) * count);
  return {
    index: Math.min(count - 1, Math.max(0, index)),
    y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
  };
}
keysEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  keysEl.setPointerCapture(e.pointerId);
  const { index, y } = keyAtPoint(e);
  keyOn(e.pointerId, index, keyVelocity({ pressure: e.pressure, y }));
});
keysEl.addEventListener('pointermove', (e) => {
  const active = activeKeys.get(e.pointerId);
  if (!active) return;
  const { index, y } = keyAtPoint(e);
  if (index !== active.index) { // glissando: slide to the next tooth
    keyOff(e.pointerId);
    keyOn(e.pointerId, index, keyVelocity({ pressure: e.pressure, y }));
  }
});
keysEl.addEventListener('pointerup', (e) => keyOff(e.pointerId));
keysEl.addEventListener('pointercancel', (e) => keyOff(e.pointerId));

// ring gestures (tacitus proposals): drag rotates = transpose, tap a
// filled dot re-roots (mode shift), tap empty adds a tone, long-press
// filled removes it. the root dot is the landmark; it stays.
const ringEl = $('#ring');
let ringGesture = null;
const ringAngle = (e) => {
  const r = ringEl.getBoundingClientRect();
  return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
};
ringEl.addEventListener('pointerdown', (e) => {
  ensureAudio();
  ringEl.setPointerCapture(e.pointerId);
  const interval = e.target.dataset?.interval !== undefined
    ? Number(e.target.dataset.interval) : null;
  ringGesture = {
    interval, angle: ringAngle(e), acc: 0, moved: false, consumed: false,
    timer: setTimeout(() => {
      if (ringGesture && !ringGesture.moved && interval !== null && interval !== 0
        && project.piano.tones.includes(interval)) {
        toggleTone(project.piano, interval);
        ringGesture.consumed = true;
        renderPiano(); renderDsl();
      }
    }, 500),
  };
});
ringEl.addEventListener('pointermove', (e) => {
  if (!ringGesture) return;
  const angle = ringAngle(e);
  let delta = angle - ringGesture.angle;
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  ringGesture.angle = angle;
  ringGesture.acc += delta;
  const step = Math.PI / 6; // one semitone of rotation
  while (Math.abs(ringGesture.acc) >= step) {
    const dir = Math.sign(ringGesture.acc);
    transpose(project.piano, dir);
    ringGesture.acc -= dir * step;
    ringGesture.moved = true;
    renderPiano(); renderDsl();
  }
});
const ringUp = () => {
  if (!ringGesture) return;
  clearTimeout(ringGesture.timer);
  const { interval, moved, consumed } = ringGesture;
  ringGesture = null;
  if (moved || consumed || interval === null || interval === 0) return;
  if (project.piano.tones.includes(interval)) modeShift(project.piano, interval);
  else toggleTone(project.piano, interval);
  renderPiano(); renderDsl();
};
ringEl.addEventListener('pointerup', ringUp);
ringEl.addEventListener('pointercancel', ringUp);
$('#oct-down').addEventListener('click', () => {
  project.piano.octave = Math.max(-2, project.piano.octave - 1);
  renderPiano(); renderDsl();
});
$('#oct-up').addEventListener('click', () => {
  project.piano.octave = Math.min(2, project.piano.octave + 1);
  renderPiano(); renderDsl();
});
$('#piano-quantize').addEventListener('click', toggleQuantize);
$('#piano-record').addEventListener('click', toggleArm);
$('#piano-clear').addEventListener('click', () => {
  clipOf(state.scene, 'keys').notes = [];
  toast('keys cleared — undo in the top band');
  renderScenes(); renderDsl();
});


// --- visual toy: last founding gadget (slice 7) --------------------
// canvas 2d over webgl (tacitus call): audio has priority, visuals
// drop resolution then frames first. front panel speaks shapes;
// exact names on the back panel. authored clips are sequenced
// material in the scene grid; accompanying clips are generated from
// the music. both (oz).
const visualClip = () => clipOf(state.scene, 'visual');
const visualStage = $('#visual-stage');
const visualCanvas = $('#visual-canvas');
let visualScale = 1; // adaptive resolution: visuals degrade first
let visualFrameCount = 0;
let lastVisualFrame = null;
let lastFeatures = { brightness: 0, motion: 0, centroid: 0.5 };
let lastTranslatorOut = null;
let guardedBg = 0;
let lastDrawAt = 0;
let drawCostEma = 8;
const translator = makeTranslator({ amount: 0.7, baseCutoff: 1400 });
let visualBend = null; // ephemeral gesture override; springs back
const visualTouches = new Map();

function sizeVisualCanvas() {
  const r = visualStage.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  visualCanvas.width = Math.max(1, Math.round(r.width * dpr * visualScale));
  visualCanvas.height = Math.max(1, Math.round(r.height * dpr * visualScale));
}
window.addEventListener('resize', sizeVisualCanvas);

function currentMusic() {
  const scene = sceneOf(state.scene);
  const score = musicalState(scene, state.step >= 0 ? state.step : 0);
  if (analyser && state.playing) {
    const bins = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(bins);
    const heard = audioFeatures(bins);
    // ears + score: analyser for energy, score for voices/pitch/step
    return {
      ...score,
      level: Math.max(heard.level, score.level * 0.6),
      bass: Math.max(heard.bass, score.bass * 0.6),
      mid: Math.max(heard.mid, score.mid * 0.6),
      treble: Math.max(heard.treble, score.treble * 0.6),
    };
  }
  return score;
}

function drawVisual() {
  const now = performance.now();
  const dt = Math.min(0.1, (now - lastDrawAt) / 1000 || 1 / 60);
  // frame dropping before audio ever notices: if drawing got
  // expensive, halve resolution, then skip alternate frames
  if (drawCostEma > 26 && visualScale > 0.4) {
    visualScale = Math.max(0.4, visualScale * 0.7);
    sizeVisualCanvas();
  }
  if (drawCostEma > 40 && visualFrameCount % 2 === 1 && state.view !== 'visual') return;
  lastDrawAt = now;
  const clip = visualClip();
  if (!clip) return;
  const music = currentMusic();
  const params = effectiveParams(clip, { pos: state.pos ?? 0, music });
  if (visualBend) { params.density = visualBend.density; params.spin = visualBend.spin; }
  const w = visualCanvas.width || 390, h = visualCanvas.height || 500;
  const frame = visualFrame({
    pattern: clip.visual.pattern, seed: clip.visual.seed, params,
    pos: state.pos ?? 0, time: now / 1000, width: w, height: h,
  });
  lastFeatures = frameFeatures(frame, lastVisualFrame);
  lastVisualFrame = frame;
  visualFrameCount++;
  // sound -> visuals -> sound: translator reads frame features,
  // damped + limited in src/visual.mjs; off unless oz opens the door
  if (state.translatorOn && ctx && filter) {
    lastTranslatorOut = translator.update(lastFeatures, dt);
    const t = ctx.currentTime;
    filter.frequency.setTargetAtTime(lastTranslatorOut.cutoff, t, 0.05);
    filter.Q.setTargetAtTime(lastTranslatorOut.resonance, t, 0.05);
  }
  const g = visualCanvas.getContext?.('2d');
  if (!g || state.view !== 'visual') return;
  const started = performance.now();
  guardedBg = guardBrightness(guardedBg, frame.brightness * 0.22, dt);
  g.fillStyle = `rgb(${Math.round(8 + guardedBg * 30)},${Math.round(13 + guardedBg * 42)},${Math.round(11 + guardedBg * 34)})`;
  g.fillRect(0, 0, w, h);
  for (const op of frame.ops) {
    const hue = Math.round(op.hue * 360);
    g.strokeStyle = `hsla(${hue},72%,66%,${op.alpha})`;
    g.fillStyle = `hsla(${hue},72%,62%,${op.alpha * 0.55})`;
    g.lineWidth = op.lineWidth;
    g.beginPath();
    if (op.shape === 'ring') {
      g.arc(op.x, op.y, op.r, 0, Math.PI * 2); g.stroke();
    } else if (op.shape === 'cross') {
      const c = Math.cos(op.rot) * op.r, s2 = Math.sin(op.rot) * op.r;
      g.moveTo(op.x - c, op.y - s2); g.lineTo(op.x + c, op.y + s2);
      g.moveTo(op.x + s2, op.y - c); g.lineTo(op.x - s2, op.y + c);
      g.stroke();
    } else if (op.shape === 'petal') {
      g.ellipse(op.x, op.y, op.r, op.r * 0.42, op.rot, 0, Math.PI * 2);
      g.fill(); g.stroke();
    } else { // triangle
      for (let i = 0; i < 3; i++) {
        const a = op.rot + (i / 3) * Math.PI * 2;
        const px = op.x + Math.cos(a) * op.r, py = op.y + Math.sin(a) * op.r;
        i ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.closePath(); g.fill(); g.stroke();
    }
  }
  // touch landmark: ring + dot, shape not color
  for (const p of visualTouches.values()) {
    g.strokeStyle = '#bdeaff'; g.lineWidth = 2;
    g.beginPath(); g.arc(p.x * w, (1 - p.y) * h, 22, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#bdeaff';
    g.beginPath(); g.arc(p.x * w, (1 - p.y) * h, 4, 0, Math.PI * 2); g.fill();
  }
  drawCostEma = drawCostEma * 0.9 + (performance.now() - started) * 0.1;
  // cue lane playhead, cached nodes, class toggle only
  document.querySelectorAll('#cue-lane .cue').forEach((el) =>
    el.classList.toggle('playhead', Number(el.dataset.step) === state.step));
}

function renderVisual() {
  const clip = visualClip();
  if (!clip) return;
  $('#pattern-row').innerHTML = PATTERN_IDS.map((id) => `
    <button class="pattern-btn ${clip.visual.pattern === id ? 'active' : ''}"
      data-pattern="${id}" aria-label="pattern ${id}"
      aria-pressed="${clip.visual.pattern === id}">${PATTERNS[id].glyph}</button>`).join('');
  document.querySelectorAll('.pattern-btn').forEach((el) =>
    el.addEventListener('click', () => {
      ensureAudio();
      setPattern(visualClip(), el.dataset.pattern);
      renderVisual(); renderDsl();
    }));
  const lane = $('#cue-lane');
  lane.classList.toggle('accompanying', clip.mode === 'accompanying');
  lane.innerHTML = Array.from({ length: 16 }, (_, i) => {
    const cue = clip.cues.find((c) => c.step === i);
    return `<button class="cue ${cue ? 'on' : 'off'} ${i % 4 === 0 ? 'beat' : ''}"
      data-step="${i}" role="gridcell"
      aria-label="cue step ${i + 1} ${cue ? `on, intensity ${cue.value}` : 'off'}">
      <span class="fill" style="height:${Math.round((cue?.value ?? 0.1) * 72)}%"></span>
    </button>`;
  }).join('');
  document.querySelectorAll('#cue-lane .cue').forEach((el) => wireCue(el));
  document.querySelectorAll('#visual-mode button').forEach((b) => {
    const active = b.dataset.mode === clip.mode;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  $('#visual-name').textContent =
    `${clip.visual.pattern} · ${clip.mode} · seed ${clip.visual.seed}`;
  $('#visual-fossilize').hidden = clip.mode !== 'accompanying';
  const tr = $('#visual-translator');
  tr.setAttribute('aria-pressed', String(state.translatorOn));
  tr.classList.toggle('active', state.translatorOn);
  for (const param of VISUAL_PARAMS) {
    const slider = $(`#vp-${param}`);
    if (slider && document.activeElement !== slider) slider.value = clip.visual.params[param];
  }
  $('#seed-value').textContent = clip.visual.seed;
}

function wireCue(el) {
  const index = Number(el.dataset.step);
  let startY = null, moved = 0, lastUnits = 0;
  el.addEventListener('pointerdown', (e) => {
    ensureAudio();
    el.setPointerCapture?.(e.pointerId);
    startY = e.clientY; moved = 0; lastUnits = 0;
  });
  el.addEventListener('pointermove', (e) => {
    if (startY == null) return;
    const dy = startY - e.clientY;
    moved = Math.max(moved, Math.abs(dy));
    const units = dy / 140;
    if (Math.abs(units - lastUnits) > 0.03) {
      dragCue(visualClip(), index, units - lastUnits);
      lastUnits = units;
      renderVisual(); renderDsl();
    }
  });
  el.addEventListener('pointerup', () => {
    if (startY != null && moved < 8) {
      toggleCue(visualClip(), index);
      if (visualClip().mode === 'accompanying') {
        toast('cues stand down while accompanying — fossilize to keep this music as cues');
      }
      renderVisual(); renderScenes(); renderDsl();
    }
    startY = null;
  });
}

// touch performance surface: drag bends density/spin. ephemeral by
// default (performative, oz); playing + armed records the parameter
// results + provenance, never the coordinates (capture law).
function visualPoint(e) {
  const r = visualStage.getBoundingClientRect();
  return {
    x: Math.min(1, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width))),
    y: Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / Math.max(1, r.height))),
  };
}
function bendVisual(p) {
  visualBend = { density: p.x, spin: p.y };
  $('#visual-hint').style.display = 'none';
  if (state.playing && state.recordArm) {
    recordVisualParams(visualClip(), {
      at: state.pos ?? 0, params: { ...visualBend },
      source: 'visual-touch', binding: VISUAL_XY_BINDING,
    });
  }
}
visualStage.addEventListener('pointerdown', (e) => {
  ensureAudio();
  visualStage.setPointerCapture?.(e.pointerId);
  const p = visualPoint(e);
  visualTouches.set(e.pointerId, p);
  bendVisual(p);
});
visualStage.addEventListener('pointermove', (e) => {
  if (!visualTouches.has(e.pointerId)) return;
  const p = visualPoint(e);
  visualTouches.set(e.pointerId, p);
  bendVisual(p);
});
const releaseVisual = (e) => {
  visualTouches.delete(e.pointerId);
  if (!visualTouches.size) {
    visualBend = null; // springs back: recording was never the intent
    renderDsl();
  }
};
visualStage.addEventListener('pointerup', releaseVisual);
visualStage.addEventListener('pointercancel', releaseVisual);

document.querySelectorAll('#visual-mode button').forEach((b) =>
  b.addEventListener('click', () => {
    setMode(visualClip(), b.dataset.mode);
    toast(b.dataset.mode === 'accompanying'
      ? 'accompanying — the music writes the visuals'
      : 'authored — cues and params are the score');
    renderVisual(); renderScenes(); renderDsl();
  }));
$('#visual-record').addEventListener('click', toggleArm);
$('#visual-quantize').addEventListener('click', toggleQuantize);
$('#visual-clear').addEventListener('click', () => {
  visualClip().cues = [];
  toast('visual cues cleared — undo in the top band');
  renderVisual(); renderScenes(); renderDsl();
});
$('#visual-translator').addEventListener('click', () => {
  ensureAudio();
  state.translatorOn = !state.translatorOn;
  toast(state.translatorOn
    ? 'visual→sound on — brightness bends the filter, damped and limited'
    : 'visual→sound off');
  renderVisual();
});
$('#visual-fossilize').addEventListener('click', () => {
  const clip = visualClip();
  const scene = sceneOf(state.scene);
  const samples = Array.from({ length: 16 }, (_, step) => ({
    step,
    intensity: accompanyParams(musicalState(scene, step)).intensity,
  }));
  const fossil = fossilizeAccompaniment(clip, samples);
  const track = scene.tracks.find((t) => t.name === 'visual');
  track.clips[0] = fossil;
  toast('accompaniment fossilized — now authored cues you can edit');
  renderVisual(); renderScenes(); renderDsl();
});
for (const param of VISUAL_PARAMS) {
  $(`#vp-${param}`).addEventListener('input', (e) => {
    setVisualParam(visualClip(), param, Number(e.target.value));
    renderDsl();
  });
}
$('#seed-down').addEventListener('click', () => {
  visualClip().visual.seed = Math.max(1, visualClip().visual.seed - 1);
  renderVisual(); renderDsl();
});
$('#seed-up').addEventListener('click', () => {
  visualClip().visual.seed += 1;
  renderVisual(); renderDsl();
});

// --- dsl view: representation of what is visually present -------------
function renderDsl() { $('#dsl-text').textContent = print(project); }
function renderAll() { renderScenes(); renderSeq(); renderPads(); renderPiano(); renderVisual(); renderFossil(); renderDsl(); renderContext(); }

// --- opening: thin first sixty seconds, skip always available --------
const openingLines = {
  wandering: ['you were wandering around one day…', 'your recorder and notepad are with you. they always are.'],
  box: ['…and you found a box full of peculiar gadgets.', ''],
  lid: ['one of them is awake.', ''],
};
function paintOpening() {
  const [line, sub] = openingLines[state.opening] ?? ['', ''];
  $('#opening-line').textContent = line;
  $('#opening-sub').textContent = sub;
  $('#box').classList.toggle('open', state.opening === 'lid');
}
function finishOpening(view) {
  $('#opening').classList.add('gone');
  state.opening = 'grid';
  setView(view);
}
$('#box').addEventListener('click', () => {
  ensureAudio();
  if (state.opening === 'wandering') state.opening = openingStep(state.opening, 'advance');
  else if (state.opening === 'box') state.opening = openingStep(state.opening, 'advance');
  else if (state.opening === 'lid') {
    // xy awake first, sequencer ticking behind it; grid is one tap away
    finishOpening('xy');
    if (!state.playing) setPlaying(true);
    return;
  }
  paintOpening();
});
$('#skip').addEventListener('click', () => {
  ensureAudio();
  state.opening = openingStep(state.opening, 'skip');
  finishOpening('grid');
});

// --- persistence + shareable box state (slice 4) --------------------
// state is local-only: indexeddb on this device, fragment in links.
// a song is handing someone a box (tacitus proposal): export is the
// box, import opens a copy, fork before clobber.
const samplesData = new Map(); // voice -> { name, source, wav }
let lastSavedHash = '';
let saveNote = 'the box remembers, on this device only';
function note(text) {
  saveNote = text;
  const el = $('#save-note'); if (el) el.textContent = text;
  if (/saved|opened|kept|exported|copied|link/.test(text)) toast(text);
}

function wavBase64(buffer) {
  const rate = buffer.sampleRate;
  const frames = Math.min(buffer.length, rate * 10); // custody cap: 10s
  const data = new DataView(new ArrayBuffer(44 + frames * 2));
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) data.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF'); data.setUint32(4, 36 + frames * 2, true);
  writeStr(8, 'WAVEfmt '); data.setUint32(16, 16, true);
  data.setUint16(20, 1, true); data.setUint16(22, 1, true);
  data.setUint32(24, rate, true); data.setUint32(28, rate * 2, true);
  data.setUint16(32, 2, true); data.setUint16(34, 16, true);
  writeStr(36, 'data'); data.setUint32(40, frames * 2, true);
  const chans = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c));
  for (let i = 0; i < frames; i++) {
    let v = 0; for (const ch of chans) v += ch[i] / chans.length;
    data.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 32767, true);
  }
  let binary = '';
  const bytes = new Uint8Array(data.buffer);
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}
const wavBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;

const idb = () => new Promise((resolve, reject) => {
  const req = indexedDB.open('euthymia', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('kv');
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
async function kvGet(key) {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const req = db.transaction('kv').objectStore('kv').get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}
async function kvPut(key, value) {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const req = db.transaction('kv', 'readwrite').objectStore('kv').put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

const uiSnapshot = () => ({
  scene: state.scene, view: state.view, opening: state.opening,
  seqTrack: state.seqTrack, dragMode: state.dragMode,
  drumVoice: state.drumVoice, quantize: state.quantize,
  recordArm: state.recordArm, xyTarget: state.xyTarget,
  translatorOn: state.translatorOn,
});
const currentBox = () => serializeBox(project, uiSnapshot(), Object.fromEntries(samplesData));

async function saveBox() {
  const box = currentBox();
  try {
    const previous = await kvGet('box');
    if (previous && JSON.stringify(previous.project) !== JSON.stringify(box.project)) {
      await kvPut('box-backup', previous); // last good survives
    }
    await kvPut('box', box);
    lastSavedHash = hashOf(box);
    savedOnce = true; renderContext();
    note('saved on this device · ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  } catch {
    // quota or no indexeddb: keep state without buffers, say so
    try {
      const { box: stripped, dropped } = stripSamples(box);
      localStorage.setItem('euthymia-box', JSON.stringify(stripped));
      lastSavedHash = hashOf(box);
      note(dropped.length
        ? `saved, but ${dropped.join(', ')} sample${dropped.length > 1 ? 's' : ''} too big for this browser — export the box to keep ${dropped.length > 1 ? 'them' : 'it'}`
        : 'saved on this device (fallback storage)');
    } catch {
      note('this browser would not keep the box — export it to keep it');
    }
  }
}
const hashOf = (box) => JSON.stringify({ p: box.project, u: box.ui, s: Object.keys(box.samples) });
setInterval(() => {
  const box = currentBox();
  if (!undoStack.current()) undoStack.push(JSON.stringify(box)); // baseline: box as found
  if (hashOf(box) !== lastSavedHash) {
    // settled change: feed the undo ring, then autosave (slice 6)
    undoStack.push(JSON.stringify(box));
    renderContext();
    saveBox();
  }
}, 1500);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveBox(); });
window.addEventListener('beforeunload', () => { saveBox(); });

async function loadSaved() {
  try {
    const box = await kvGet('box');
    if (box) return deserializeBox(box);
  } catch (err) {
    note(`your saved box would not open (${err.message}) — last good kept aside`);
    try {
      const backup = await kvGet('box-backup');
      if (backup) return deserializeBox(backup);
    } catch { /* fall through to fresh */ }
  }
  try {
    const raw = localStorage.getItem('euthymia-box');
    if (raw) return deserializeBox(JSON.parse(raw));
  } catch { /* fresh box */ }
  return null;
}

function applyBox(box, { keepOpening = false } = {}) {
  project = box.project;
  project.companion ??= makeCompanion();
  ensurePiano(project); // dsl imports may arrive pre-piano
  ensureVisual(project); // ...or pre-visual
  recorder = makeXyRecorder(project, { track: 'pulse' });
  samplesData.clear(); sampleBuffers.clear();
  for (const [voice, sample] of Object.entries(box.samples ?? {})) {
    if (sample?.wav) samplesData.set(voice, sample);
  }
  const ui = { ...(box.ui ?? {}) };
  ui.recordArm = unifyRecordArm(ui); // slices 3/5 flags -> one arm
  delete ui.drumRecord; delete ui.pianoRecord;
  Object.assign(state, ui);
  if (!sceneOf(state.scene)) state.scene = project.scenes[0]?.name ?? 'alpha';
  if (!keepOpening) state.opening = 'grid';
  decodeSamples();
  undoStack.push(JSON.stringify(currentBox())); // opened box is the new baseline
  lastSavedHash = ''; // autosave adopts it as the saved box
  renderAll();
}
async function decodeSamples() {
  if (!samplesData.size) return;
  const offline = new OfflineAudioContext(1, 44100, 44100);
  for (const [voice, sample] of samplesData) {
    try { sampleBuffers.set(voice, await offline.decodeAudioData(wavBytes(sample.wav))); }
    catch { note(`the ${voice} sample would not decode — synth face stands`); }
  }
  renderPads();
}

function askFork() {
  return new Promise((resolve) => {
    $('#fork').classList.remove('gone');
    $('#fork-open').onclick = () => { $('#fork').classList.add('gone'); resolve(true); };
    $('#fork-keep').onclick = () => { $('#fork').classList.add('gone'); resolve(false); };
  });
}

async function offerBox(box, what) {
  const saved = await loadSaved();
  if (saved && JSON.stringify(saved.project) !== JSON.stringify(box.project)) {
    if (!(await askFork())) { note(`kept your box; ${what} not opened`); return false; }
    await kvPut('box-backup', serializeBox(saved.project, saved.ui, saved.samples)).catch(() => {});
  }
  applyBox(box);
  note(`${what} opened as your box — your previous box is backed up on this device`);
  return true;
}

// share panel
$('#share-link').addEventListener('click', async () => {
  const box = currentBox();
  const { dropped } = stripSamples(box);
  const encoded = await encodeShare(box);
  if (!fitsUrl(encoded)) {
    note(`this box is ${encoded.length} characters — too big for a link. export the box file instead`);
    return;
  }
  const url = `${location.origin}${location.pathname}#box=${encoded}`;
  try { await navigator.clipboard.writeText(url); } catch { location.hash = `box=${encoded}`; }
  note(dropped.length
    ? `link copied — ${dropped.join(', ')} sample${dropped.length > 1 ? 's do' : ' does'} not ride in links; export the file to carry ${dropped.length > 1 ? 'them' : 'it'}`
    : 'link copied — the whole box rides in it, nothing uploaded');
});
$('#export-file').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(currentBox(), null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `euthymia-${state.scene}.box.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  note('box exported — hand it to someone');
});
async function importBoxFile(file) {
  if (!file) return;
  try {
    const box = deserializeBox(JSON.parse(await file.text()));
    await offerBox(box, 'that box');
  } catch (err) { note(`that file would not open: ${err.message}`); }
}
$('#import-file').addEventListener('change', (e) => importBoxFile(e.target.files[0]));
const shareBack = $('#share-back');
shareBack.addEventListener('dragover', (e) => { e.preventDefault(); shareBack.classList.add('dragover'); });
shareBack.addEventListener('dragleave', () => shareBack.classList.remove('dragover'));
shareBack.addEventListener('drop', (e) => {
  e.preventDefault(); shareBack.classList.remove('dragover');
  importBoxFile(e.dataTransfer.files[0]);
});
$('#copy-dsl').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(print(project)); note('dsl copied — the text is the box'); }
  catch { note('clipboard refused; the text above is the box, select it'); }
});
$('#import-dsl').addEventListener('click', async () => {
  let text = '';
  try { text = await navigator.clipboard.readText(); } catch { /* prompt below */ }
  if (!text.trim()) text = prompt('paste dsl text — it becomes the box') ?? '';
  if (!text.trim()) return;
  try {
    const parsed = parse(text);
    parsed.companion ??= makeCompanion();
    await offerBox(
      { project: parsed, ui: uiSnapshot(), samples: Object.fromEntries(samplesData) },
      'that text');
  } catch (err) { note(`that text would not open: ${err.message}`); }
});
$('#wander-again').addEventListener('click', () => {
  state.opening = 'wandering';
  $('#opening').classList.remove('gone');
  paintOpening();
});
$('#start-fresh').addEventListener('click', async () => {
  const saved = await loadSaved();
  if (saved) await kvPut('box-backup', serializeBox(saved.project, saved.ui, saved.samples)).catch(() => {});
  await kvPut('box', null).catch(() => {});
  try { localStorage.removeItem('euthymia-box'); } catch { /* shrug */ }
  location.hash = '';
  location.reload();
});

// boot: shared link first (fork if a saved box exists), then saved,
// then the wandering opening. returning users land in their box.
async function boot() {
  const shared = location.hash.match(/#box=([A-Za-z0-9._-]+)/)?.[1];
  if (shared) {
    try {
      const box = await decodeShare(shared);
      if (await offerBox(box, 'the shared box')) {
        $('#opening').classList.add('gone');
        setView(state.view === 'dsl' ? 'grid' : (state.view ?? 'grid'));
        return;
      }
    } catch (err) { note(err.message); }
  }
  const saved = await loadSaved();
  if (saved) {
    applyBox(saved, { keepOpening: saved.ui?.opening !== 'grid' });
    if (saved.ui?.opening === 'grid') {
      $('#opening').classList.add('gone');
      setView(state.view ?? 'grid');
      note(saveNote);
      return;
    }
  }
  paintOpening();
  renderAll();
}
boot();

// verification handle: state is inspectable, nothing here owns data
window.__euthymia = {
  get project() { return project; }, state, pads, sampleBuffers, samplesData,
  adoptSample, saveBox, currentBox,
  get audioState() { return ctx?.state ?? 'none'; },
  get visualClip() { return visualClip(); },
  visualState: () => ({
    mode: visualClip()?.mode, pattern: visualClip()?.visual.pattern,
    translatorOn: state.translatorOn, frames: visualFrameCount,
    features: lastFeatures, translatorOut: lastTranslatorOut,
    scale: visualScale,
  }),
  drawVisual,
};
