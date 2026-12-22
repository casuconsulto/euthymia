// substrate: signals, graph, project model, reversibility, capture.
// extraction list is tacitus's proposal (spec section 8), built under oz's
// slice-1 authorization; oz's binding decisions: scene grid first with
// timeline capture, parameter values + provenance never positions, visual
// clips as material and accompaniment (port types audio/control/visual).
import { resolveGenerated } from './generate.mjs';

// --- layered clock: musical / grid / micro time, quantum explicit ---
export function makeClock({ bpm = 120, beatsPerBar = 4, stepsPerBar = 16 } = {}) {
  const secondsPerBar = (60 / bpm) * beatsPerBar;
  return {
    bpm, beatsPerBar, stepsPerBar, quantum: stepsPerBar,
    barsToSeconds: (bars) => bars * secondsPerBar,
    secondsToBars: (s) => s / secondsPerBar,
    barsToSteps: (bars) => bars * stepsPerBar,
    stepsToBars: (steps) => steps / stepsPerBar,
    stepToSeconds: (step) => (step / stepsPerBar) * secondsPerBar,
    secondsToSamples: (s, sampleRate) => Math.round(s * sampleRate),
  };
}

// --- signals: one primitive; events vs curves is interpretation ---
export function makeSignal(points) {
  return { points: [...points].sort((a, b) => a.at - b.at) };
}

export function sampleSignal(signal, at) {
  const pts = signal.points;
  if (!pts.length) return 0;
  if (at <= pts[0].at) return pts[0].value;
  if (at >= pts[pts.length - 1].at) return pts[pts.length - 1].value;
  for (let i = 1; i < pts.length; i++) {
    if (at <= pts[i].at) {
      const a = pts[i - 1], b = pts[i];
      return a.value + ((b.value - a.value) * (at - a.at)) / (b.at - a.at);
    }
  }
  return pts[pts.length - 1].value;
}

export function eventsFromSignal(signal, { threshold = 0.5 } = {}) {
  const events = [];
  const pts = signal.points;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (a.value < threshold && b.value >= threshold) {
      const at = a.at + ((threshold - a.value) / (b.value - a.value)) * (b.at - a.at);
      events.push({ at, value: threshold, direction: 'up' });
    }
  }
  return events;
}

// --- graph: role not type, typed ports, feedback needs delay ---
export const PORT_TYPES = ['audio', 'control', 'visual'];
export const ROLES = ['instrument', 'effect', 'controller', 'recorder', 'translator'];

export function makeGraph() {
  return { nodes: new Map(), connections: [] };
}

export function addNode(graph, { id, role, ports = {} }) {
  if (!ROLES.includes(role)) throw new Error(`unknown role "${role}" (roles: ${ROLES.join(', ')})`);
  for (const port of [...(ports.in ?? []), ...(ports.out ?? [])]) {
    if (!PORT_TYPES.includes(port.type)) throw new Error(`unknown port type "${port.type}"`);
  }
  const node = { id, role, ports: { in: ports.in ?? [], out: ports.out ?? [] } };
  graph.nodes.set(id, node);
  return node;
}

function portOf(graph, address, direction) {
  const [id, name] = address.split('.');
  const node = graph.nodes.get(id);
  if (!node) throw new Error(`unknown node "${id}"`);
  const port = node.ports[direction].find((p) => p.name === name);
  if (!port) throw new Error(`node "${id}" has no ${direction} port "${name}"`);
  return { node, port };
}

function reaches(graph, fromId, toId, seen = new Set()) {
  if (fromId === toId) return true;
  if (seen.has(fromId)) return false;
  seen.add(fromId);
  return graph.connections
    .filter((c) => c.from.startsWith(`${fromId}.`))
    .some((c) => reaches(graph, c.to.split('.')[0], toId, seen));
}

export function connect(graph, from, to, { delay = 0 } = {}) {
  const src = portOf(graph, from, 'out');
  const dst = portOf(graph, to, 'in');
  if (src.port.type !== dst.port.type) {
    throw new Error(`port type mismatch: ${from} is ${src.port.type}, ${to} is ${dst.port.type}`);
  }
  // sound -> visuals -> sound is wanted (oz), but a cycle without delay
  // is a scream; delay + damping are the guardrail (tacitus proposal)
  if (!delay && reaches(graph, dst.node.id, src.node.id)) {
    throw new Error(`feedback loop ${from} -> ${to} requires an explicit delay`);
  }
  const connection = { from, to, delay };
  graph.connections.push(connection);
  return connection;
}

// --- project model: scenes -> tracks -> clips ---
export function createProject({ tempo = 120, beatsPerBar = 4, beatUnit = 4, grid = 16 } = {}) {
  return {
    tempo, beatsPerBar, beatUnit, grid,
    scenes: [], defs: {}, params: [], launches: [], definitions: {},
    _history: { undo: [], redo: [] },
  };
}

export function addScene(project, name) {
  const scene = { name, tracks: [] };
  project.scenes.push(scene);
  return scene;
}

export function addTrack(scene, { name, role = 'instrument', port = 'audio' }) {
  const track = { name, role, port, clips: [] };
  scene.tracks.push(track);
  return track;
}

export function addClip(track, clip) {
  track.clips.push(clip);
  return clip;
}

export function resolveClip(clip) {
  if (clip.gen) return resolveGenerated(clip);
  if (clip.hits) {
    // drum clip: hits are the score; steps are a projection for minis
    // and the sequencer (a step is on if any voice triggers there)
    const steps = Array.from({ length: clip.length ?? 16 }, () => ({ on: false }));
    for (const hit of clip.hits) {
      const i = Math.floor(hit.step) % steps.length;
      steps[i] = { on: true, note: hit.note ?? steps[i].note ?? 36, vel: Math.max(steps[i].vel ?? 0, hit.vel) };
    }
    return steps;
  }
  if (clip.kind === 'visual') {
    // visual clip (slice 7): cues are the score; steps are a
    // projection for scene minis (cue intensity names the step).
    // accompanying clips project their resting pulse: every beat.
    const steps = Array.from({ length: clip.length ?? 16 }, () => ({ on: false }));
    if (clip.mode === 'accompanying') {
      for (let i = 0; i < steps.length; i += 4) steps[i] = { on: true, vel: 0.7 };
    }
    for (const cue of clip.cues ?? []) {
      steps[cue.step % steps.length] = { on: true, vel: cue.value };
    }
    return steps;
  }
  if (clip.notes) {
    // note clip (piano, slice 5): pitches are the score; steps are a
    // projection (loudest note at the step names the step)
    const steps = Array.from({ length: clip.length ?? 16 }, () => ({ on: false }));
    for (const note of clip.notes) {
      const i = Math.floor(note.step) % steps.length;
      if (!steps[i].on || note.vel > steps[i].vel) {
        steps[i] = { on: true, note: note.note, vel: note.vel };
      }
    }
    return steps;
  }
  return clip.steps ?? [];
}

// --- reversibility: transaction log over project state ---
const snapshot = (project) => {
  const { _history, ...rest } = project;
  return structuredClone(rest);
};

export function transact(project, label, mutator) {
  project._history.undo.push({ label, state: snapshot(project) });
  project._history.redo.length = 0;
  mutator(project);
  return project;
}

function restore(project, state) {
  const history = project._history;
  for (const key of Object.keys(project)) delete project[key];
  Object.assign(project, structuredClone(state), { _history: history });
}

export function undo(project) {
  const entry = project._history.undo.pop();
  if (!entry) return null;
  project._history.redo.push({ label: entry.label, state: snapshot(project) });
  restore(project, entry.state);
  return entry.label;
}

export function redo(project) {
  const entry = project._history.redo.pop();
  if (!entry) return null;
  project._history.undo.push({ label: entry.label, state: snapshot(project) });
  restore(project, entry.state);
  return entry.label;
}

// --- parameter recording: values + provenance, never positions (oz) ---
export function recordParam(project, { track, param, points, source, binding }) {
  for (const point of points) {
    if ('x' in point || 'y' in point) {
      throw new Error('parameter recording stores values, not controller positions');
    }
    if (typeof point.value !== 'number') throw new Error('parameter point needs a numeric value');
  }
  const record = {
    track, param,
    points: points.map(({ at, value }) => ({ at, value })),
    provenance: { source, ...(binding ? { binding: structuredClone(binding) } : {}) },
  };
  project.params.push(record);
  return record;
}

// --- timeline capture: launches precipitate into a fossil arrangement ---
export function captureTimeline(project) {
  const segments = [];
  const events = [];
  let startBar = 0;
  for (const launch of project.launches) {
    const scene = project.scenes.find((s) => s.name === launch.scene);
    if (!scene) throw new Error(`launch of unknown scene "${launch.scene}"`);
    segments.push({ scene: launch.scene, startBar, bars: launch.bars });
    for (let bar = 0; bar < launch.bars; bar++) {
      for (const track of scene.tracks) {
        for (const clip of track.clips) {
          if (clip.hits) {
            // drum hits fossilize as themselves, voice named (slice 3)
            for (const hit of clip.hits) {
              events.push({
                bar: startBar + bar, step: hit.step,
                scene: scene.name, track: track.name, clip: clip.name,
                port: track.port, voice: hit.voice, vel: hit.vel,
              });
            }
            continue;
          }
          if (clip.kind === 'visual') {
            // visual cues fossilize as themselves, pattern + mode
            // named (slice 7): equal compositional material (oz)
            for (const cue of clip.cues ?? []) {
              events.push({
                bar: startBar + bar, step: cue.step,
                scene: scene.name, track: track.name, clip: clip.name,
                port: track.port, vel: cue.value,
                pattern: clip.visual?.pattern, mode: clip.mode,
              });
            }
            if (clip.mode === 'accompanying' && !(clip.cues ?? []).length) {
              events.push({
                bar: startBar + bar, step: 0,
                scene: scene.name, track: track.name, clip: clip.name,
                port: track.port, vel: 0.7,
                pattern: clip.visual?.pattern, mode: clip.mode,
              });
            }
            continue;
          }
          if (clip.notes) {
            // piano notes fossilize as themselves, pitch named (slice 5)
            for (const note of clip.notes) {
              events.push({
                bar: startBar + bar, step: note.step,
                scene: scene.name, track: track.name, clip: clip.name,
                port: track.port, note: note.note, vel: note.vel, len: note.len,
              });
            }
            continue;
          }
          resolveClip(clip).forEach((s, stepIndex) => {
            if (!s.on) return;
            events.push({
              bar: startBar + bar, step: stepIndex,
              scene: scene.name, track: track.name, clip: clip.name,
              port: track.port, note: s.note, vel: s.vel,
            });
          });
        }
      }
    }
    startBar += launch.bars;
  }
  events.sort((a, b) => a.bar - b.bar || a.step - b.step);
  return { segments, events, bars: startBar };
}

// --- definitions: reference vs embed ---
export function referenceDefinition(project, name, version) {
  project.definitions[name] = { kind: 'reference', name, version };
  return project.definitions[name];
}

export function embedDefinition(project, name, source) {
  project.definitions[name] = { kind: 'embed', name, source };
  return project.definitions[name];
}

export function resolveDefinition(project, name) {
  const def = project.definitions[name];
  if (!def) throw new Error(`unknown definition "${name}"`);
  return def;
}
