// euthymia web face (slice 2): thin dom/audio shell over src/faces.mjs
// semantics and the slice-1 substrate. no interface owns data: the
// project is the state, gadgets are projections of it (spec section 8).
import { createProject, addScene, addTrack, addClip, resolveClip, captureTimeline } from '../src/substrate.mjs';
import { makeGeneratedClip, regenerate, freezeClip } from '../src/generate.mjs';
import { print } from '../src/dsl.mjs';
import {
  XY_BINDING, xyToParams, makeXyRecorder, ghostAt,
  toggleStep, dragStep, stepState, launchScene, openingStep,
} from '../src/faces.mjs';
import {
  VOICES, makeCompanion, makePads, velocityFromTouch, makeDrumClip,
  recordHit, hitsAtStep, feedCompanion, applyXyToCompanion, DRUM_XY_BINDING,
} from '../src/drums.mjs';

// --- seed project: two scenes, generated clips, one literal fossil ---
const project = createProject({ tempo: 112 });
project._ground = { tempo: true, meter: true, grid: true };

project.companion = makeCompanion();
function seedDrums(hits) {
  const clip = makeDrumClip('kit');
  for (const [voice, step, vel] of hits) {
    recordHit(clip, { voice, at: step, vel, source: 'seed' });
  }
  return clip;
}
function seedScene(name, pulseGen, bassClip, drumHits) {
  const scene = addScene(project, name);
  addClip(addTrack(scene, { name: 'pulse' }),
    makeGeneratedClip({ name: 'pulse', gen: pulseGen }));
  addClip(addTrack(scene, { name: 'bass' }), bassClip);
  addClip(addTrack(scene, { name: 'drums' }), seedDrums(drumHits));
  return scene;
}
seedScene('alpha',
  { prim: 'euclidean', slots: { hits: 5, steps: 16, note: 48, vel: 0.9 } },
  makeGeneratedClip({ name: 'bass', gen: { prim: 'prob', slots: { density: 0.35, steps: 16, seed: 7, notes: [36, 39, 43, 46], vel: 0.8 } } }),
  [['kick', 0, 1], ['kick', 8, 0.95], ['snare', 4, 0.9], ['snare', 12, 0.9],
   ['hat', 0, 0.5], ['hat', 2, 0.35], ['hat', 4, 0.5], ['hat', 6, 0.35],
   ['hat', 8, 0.5], ['hat', 10, 0.35], ['hat', 12, 0.5], ['openhat', 14, 0.55],
   ['shaker', 7, 0.3], ['shaker', 15, 0.3]]);
seedScene('beta',
  { prim: 'euclidean', slots: { hits: 3, steps: 16, rotate: 2, note: 45, vel: 0.9 } },
  { name: 'bass', literal: { note: 33, vel: 0.85 },
    steps: [...'x.....x...x.....'].map((c) => (c === 'x' ? { on: true, note: 33, vel: 0.85 } : { on: false })) },
  [['kick', 0, 1], ['kick', 7, 0.8], ['clap', 4, 0.85], ['clap', 12, 0.85],
   ['tom', 10, 0.7], ['tom', 14, 0.6], ['rim', 3, 0.5], ['rim', 11, 0.5],
   ['hat', 2, 0.4], ['hat', 6, 0.4], ['hat', 10, 0.4], ['hat', 14, 0.4]]);

const state = {
  view: 'grid',
  scene: 'alpha',
  seqTrack: 'pulse',
  dragMode: 'pitch',
  opening: 'wandering',
  drumVoice: 'kick',
  quantize: true,
  drumRecord: true,
  xyTarget: 'pulse',
  playing: false,
  step: -1,
  bar: 0,
};

const $ = (sel) => document.querySelector(sel);
const sceneOf = (name) => project.scenes.find((s) => s.name === name);
const clipOf = (sceneName, trackName) =>
  sceneOf(sceneName).tracks.find((t) => t.name === trackName).clips[0];

// --- audio: one shared filter is the sounding thing the xy pad bends -
let ctx = null, filter = null, master = null, xyVoice = null;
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
      const clip = track.clips[0];
      if (clip.hits) {
        // sequencer drives the companion without pads (the seam)
        for (const hit of hitsAtStep(clip, nextStep)) {
          playVoice(hit.voice, hit.vel,
            nextStepTime + (hit.step - Math.floor(hit.step)) * stepDur());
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
    if (step !== state.step) { state.step = step; paintPlayhead(); }
    state.pos = pos;
    $('#bar-readout').textContent = `bar ${state.bar}`;
  }
  if (ctx) {
    while (lightQueue.length && lightQueue[0].at <= ctx.currentTime) {
      lightPad(lightQueue.shift().voice);
    }
  }
  if (state.view === 'xy') drawXy();
}
requestAnimationFrame(frame);

// --- views ------------------------------------------------------------
function setView(view) {
  state.view = view;
  document.querySelectorAll('.tab').forEach((t) =>
    t.classList.toggle('active', t.dataset.view === view));
  document.querySelectorAll('.view').forEach((v) =>
    v.classList.toggle('active', v.id === `view-${view}`));
  if (view === 'xy') sizeXyCanvas();
  renderAll();
}
document.querySelectorAll('.tab').forEach((t) =>
  t.addEventListener('click', () => { ensureAudio(); setView(t.dataset.view); }));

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
  $('#seq-track').innerHTML = sceneOf(state.scene).tracks.filter((t) => !t.clips[0].hits).map((t) =>
    `<button data-track="${t.name}" class="${t.name === state.seqTrack ? 'active' : ''}">${t.name}</button>`).join('');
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
    : 'literal steps';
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
    if (state.dragMode === 'pitch') {
      const units = Math.round(dy / 14);
      if (units !== lastUnits) { dragStep(clip, index, 'pitch', units - lastUnits); lastUnits = units; renderSeq(); renderDsl(); }
    } else {
      const units = dy / 160;
      if (Math.abs(units - lastUnits) > 0.02) { dragStep(clip, index, 'velocity', units - lastUnits); lastUnits = units; renderSeq(); renderDsl(); }
    }
  });
  el.addEventListener('pointerup', () => {
    if (startY != null && moved < 8) {
      toggleStep(clipOf(state.scene, state.seqTrack), index);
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
    document.querySelectorAll('#seq-drag button').forEach((x) =>
      x.classList.toggle('active', x === b));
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
const recorder = makeXyRecorder(project, { track: 'pulse' });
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
  const params = xyToParams(XY_BINDING, x, y);
  const t = ctx.currentTime;
  filter.frequency.setTargetAtTime(params.cutoff, t, 0.03);
  filter.Q.setTargetAtTime(params.resonance, t, 0.03);
  xyVoice.osc.frequency.setTargetAtTime(55 * 2 ** (x * 2), t, 0.03);
  xyVoice.gain.gain.setTargetAtTime(0.12, t, 0.05);
  $('#xy-hint').style.display = 'none';
}
function recordAt(x, y, phase) {
  if (!state.playing || state.xyTarget !== 'pulse') return;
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
    document.querySelectorAll('#xy-target button').forEach((x) =>
      x.classList.toggle('active', x === b));
    $('#xy-note').textContent = state.xyTarget === 'drums'
      ? 'x tone · y decay (companion)' : 'x cutoff · y resonance';
  }));
document.querySelectorAll('#xy-mode button').forEach((b) =>
  b.addEventListener('click', () => {
    recorder.setMode(b.dataset.mode);
    document.querySelectorAll('#xy-mode button').forEach((x) =>
      x.classList.toggle('active', x === b));
  }));

function drawXy() {
  const g = canvas.getContext('2d');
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
    if (state.playing && state.drumRecord) {
      // record the trigger + provenance, never the pad state
      recordHit(clipOf(state.scene, 'drums'),
        { voice, at: state.pos ?? 0, vel, quantize: state.quantize });
      renderScenes(); renderDsl();
    }
    $('#drum-voice').textContent = voice +
      (project.companion.voices[voice].source === 'sample' ? ' ◐' : '');
  });
}
$('#drum-quantize').addEventListener('click', (e) => {
  state.quantize = !state.quantize;
  e.currentTarget.classList.toggle('active', state.quantize);
});
$('#drum-record').addEventListener('click', (e) => {
  state.drumRecord = !state.drumRecord;
  e.currentTarget.classList.toggle('active', state.drumRecord);
});
$('#drum-clear').addEventListener('click', () => {
  clipOf(state.scene, 'drums').hits = [];
  renderScenes(); renderDsl();
});
$('#drum-compartment').addEventListener('click', () => { ensureAudio(); setView('drums'); });

// feed the companion: effort reveals the sampled face (tacitus gloss).
// capture is minimal here; custody belongs to the field recorder.
async function adoptSample(arrayBuffer, name, source) {
  ensureAudio();
  const buffer = await ctx.decodeAudioData(arrayBuffer);
  sampleBuffers.set(state.drumVoice, buffer);
  const revealed = !project.companion.sampledRevealed;
  feedCompanion(project.companion,
    { voice: state.drumVoice, name, source });
  $('#feed-note').textContent = revealed
    ? `the companion was listening. ${state.drumVoice} is yours now.`
    : `${state.drumVoice} ← ${name}`;
  renderPads(); renderDsl();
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

// --- dsl view: representation of what is visually present -------------
function renderDsl() { $('#dsl-text').textContent = print(project); }
function renderAll() { renderScenes(); renderSeq(); renderPads(); renderFossil(); renderDsl(); }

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

paintOpening();
renderAll();

// verification handle: state is inspectable, nothing here owns data
window.__euthymia = { project, state, pads, sampleBuffers, adoptSample, get audioState() { return ctx?.state ?? 'none'; } };
