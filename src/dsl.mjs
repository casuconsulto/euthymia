// dsl core: isomorphic score layer + programmatic shell (oz, spec section 9).
// one statement per line. the generator/transform vocabulary is not
// hand-copied here: it comes from the bacchus-nauer declaration tables in
// generated/euthymia/tables.mjs, so declaration, cheat sheet, editor
// services, and this parser cannot drift apart silently.
import { TABLES } from '../generated/euthymia/tables.mjs';
import { suggest } from '../vendor/bacchus-driver.mjs';
import { createProject, addScene, addTrack, addClip, recordParam } from './substrate.mjs';
import { makeGeneratedClip, overrideStep } from './generate.mjs';
import { makeCompanion, makeDrumClip, recordHit, feedCompanion, setVoiceParam, VOICE_IDS } from './drums.mjs';
import { makePiano, makeNoteClip, recordNote, SCALE_IDS } from './piano.mjs';
import {
  makeVisualClip, recordCue, recordVisualParams, PATTERN_IDS, VISUAL_PARAMS,
} from './visual.mjs';

const primByName = new Map(TABLES.prims.map((p) => [p.name, p]));
export const GENERATOR_NAMES = ['euclidean', 'prob'];
export const TRANSFORM_NAMES = ['rotate', 'invert', 'thin'];

function teachingError(kind, name, candidates) {
  const hint = suggest(name, candidates);
  return new Error(
    `unknown ${kind} "${name}"${hint ? ` — did you mean "${hint}"?` : ''} (${kind}s: ${candidates.join(', ')})`,
  );
}

// parse slot pairs against the declaration: unknown slots and bad types
// are teaching errors naming what the declaration actually offers
function parseSlots(primName, tokens) {
  const prim = primByName.get(primName);
  const slotDefs = new Map(prim.slots.map((s) => [s.name, s]));
  const slots = {};
  for (let i = 0; i < tokens.length; i += 2) {
    const name = tokens[i];
    const def = slotDefs.get(name);
    if (!def) throw teachingError('slot', name, [...slotDefs.keys()]);
    const raw = tokens[i + 1];
    if (raw === undefined) throw new Error(`slot "${name}" of ${primName} needs a value`);
    if (def.type === 'int' || def.type === 'float') {
      const value = Number(raw);
      if (Number.isNaN(value)) throw new Error(`slot "${name}" of ${primName} wants a ${def.type}, got "${raw}"`);
      slots[name] = def.type === 'int' ? Math.trunc(value) : value;
    } else if (name === 'notes') {
      slots.notes = raw.split(',').map(Number);
    } else {
      slots[name] = raw;
    }
  }
  return slots;
}

function printSlots(slots) {
  return Object.entries(slots)
    .map(([k, v]) => `${k} ${Array.isArray(v) ? v.join(',') : v}`)
    .join(' ');
}

function parseGen(tokens) {
  // gen <prim> <slot> <value>... [then <transform> <slot> <value>...]...
  const segments = [[]];
  for (const token of tokens) {
    if (token === 'then') segments.push([]);
    else segments[segments.length - 1].push(token);
  }
  const [head, ...rest] = segments;
  const prim = head[0];
  if (!GENERATOR_NAMES.includes(prim)) throw teachingError('generator', prim, GENERATOR_NAMES);
  const gen = { prim, slots: parseSlots(prim, head.slice(1)) };
  if (rest.length) {
    gen.transforms = rest.map((segment) => {
      const tPrim = segment[0];
      if (!TRANSFORM_NAMES.includes(tPrim)) throw teachingError('transform', tPrim, TRANSFORM_NAMES);
      return { prim: tPrim, slots: parseSlots(tPrim, segment.slice(1)) };
    });
  }
  return gen;
}

function printGen(gen) {
  let out = `gen ${gen.prim}${Object.keys(gen.slots).length ? ' ' + printSlots(gen.slots) : ''}`;
  for (const t of gen.transforms ?? []) {
    out += ` then ${t.prim}${Object.keys(t.slots).length ? ' ' + printSlots(t.slots) : ''}`;
  }
  return out;
}

export function parse(text) {
  const project = createProject();
  let scene = null;
  let track = null;
  const clipsByName = new Map();
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const tokens = line.split(/\s+/);
    const [keyword, ...rest] = tokens;
    switch (keyword) {
      case 'tempo': project.tempo = Number(rest[0]); (project._ground ??= {}).tempo = true; break;
      case 'meter': {
        const [beats, unit] = rest[0].split('/').map(Number);
        project.beatsPerBar = beats; project.beatUnit = unit; (project._ground ??= {}).meter = true;
        break;
      }
      case 'grid': project.grid = Number(rest[0]); (project._ground ??= {}).grid = true; break;
      case 'def': {
        const [name, ...body] = rest;
        if (body[0] !== 'gen') throw new Error(`def ${name}: only generator definitions in slice 1`);
        project.defs[name] = parseGen(body.slice(1));
        break;
      }
      case 'voice': {
        // voice <id> pitch <n> decay <n> tone <n> source synth
        // voice <id> ... source sample sample <name> from <mic|resample|file>
        // (buffers do not serialize; name + source do — custody is the
        // field recorder's job, later slice)
        project.companion ??= makeCompanion();
        const id = rest[0];
        if (!VOICE_IDS.includes(id)) throw teachingError('voice', id, VOICE_IDS);
        const pairs = {};
        for (let i = 1; i < rest.length; i += 2) pairs[rest[i]] = rest[i + 1];
        for (const param of ['pitch', 'decay', 'tone', 'trimStart', 'trimEnd']) {
          if (pairs[param] !== undefined) setVoiceParam(project.companion, id, param, Number(pairs[param]));
        }
        if (pairs.source === 'sample') {
          feedCompanion(project.companion, { voice: id, name: pairs.sample, source: pairs.from });
        }
        break;
      }
      case 'piano': {
        // piano scale <name> root <pc> octave <n> tones <csv> — exact
        // names live here and on the back panel, never the front (oz)
        const pairs = {};
        for (let i = 0; i < rest.length; i += 2) pairs[rest[i]] = rest[i + 1];
        if (pairs.scale !== 'custom' && !SCALE_IDS.includes(pairs.scale)) {
          throw teachingError('scale', pairs.scale, [...SCALE_IDS, 'custom']);
        }
        project.piano = makePiano({
          scale: pairs.scale,
          root: Number(pairs.root ?? 0),
          octave: Number(pairs.octave ?? 0),
          tones: pairs.tones ? pairs.tones.split(',').map(Number) : undefined,
        });
        break;
      }
      case 'scene': scene = addScene(project, rest[0]); track = null; break;
      case 'track': {
        if (!scene) throw new Error('track outside a scene');
        const pairs = {};
        for (let i = 1; i < rest.length; i += 2) pairs[rest[i]] = rest[i + 1];
        track = addTrack(scene, { name: rest[0], role: pairs.role, port: pairs.port });
        break;
      }
      case 'clip': {
        if (!track) throw new Error('clip outside a track');
        const name = rest[0];
        let body = rest.slice(1);
        let mode;
        if (body[0] === 'mode') { mode = body[1]; body = body.slice(2); }
        let clip;
        if (body[0] === 'steps') {
          const pattern = body[1];
          const pairs = {};
          for (let i = 2; i < body.length; i += 2) pairs[body[i]] = body[i + 1];
          const note = pairs.note !== undefined ? Number(pairs.note) : 36;
          const vel = pairs.vel !== undefined ? Number(pairs.vel) : 0.9;
          clip = {
            name, ...(mode ? { mode } : {}),
            steps: [...pattern].map((ch) => (ch === 'x' ? { on: true, note, vel } : { on: false })),
            literal: { note, vel },
          };
        } else if (body[0] === 'drums') {
          clip = makeDrumClip(name);
          if (mode) clip.mode = mode;
        } else if (body[0] === 'notes') {
          clip = makeNoteClip(name);
          if (mode) clip.mode = mode;
        } else if (body[0] === 'visual') {
          // clip <name> mode <authored|accompanying> visual pattern <p>
          // seed <n> density <f> spin <f> spread <f> react <f> — exact
          // names here and on the back panel, shapes on the front (oz)
          const pairs = {};
          for (let i = 1; i < body.length; i += 2) pairs[body[i]] = body[i + 1];
          if (!PATTERN_IDS.includes(pairs.pattern)) {
            throw teachingError('pattern', pairs.pattern, PATTERN_IDS);
          }
          const params = {};
          for (const param of VISUAL_PARAMS) {
            if (pairs[param] !== undefined) params[param] = Number(pairs[param]);
          }
          clip = makeVisualClip(name, {
            mode: mode ?? 'authored', pattern: pairs.pattern,
            seed: Number(pairs.seed ?? 1), params,
          });
        } else if (body[0] === 'gen') {
          clip = makeGeneratedClip({ name, mode, gen: parseGen(body.slice(1)) });
        } else if (body[0] === 'use') {
          const defName = body[1];
          const def = project.defs[defName];
          if (!def) throw teachingError('definition', defName, Object.keys(project.defs));
          const gen = structuredClone(def);
          Object.assign(gen.slots, parseSlots(gen.prim, body.slice(2)));
          clip = makeGeneratedClip({ name, mode, gen, provenance: { fromDef: defName } });
          clip.use = { def: defName, overrides: parseSlots(gen.prim, body.slice(2)) };
        } else {
          throw new Error(`clip ${name}: expected steps, drums, notes, visual, gen, or use`);
        }
        addClip(track, clip);
        clipsByName.set(name, clip);
        break;
      }
      case 'hit': {
        // hit <voice> step <n> vel <n> source <src> — into the most
        // recent drum clip; triggers + provenance, never pad state
        const clip = [...clipsByName.values()].reverse().find((c) => c.hits);
        if (!clip) throw new Error('hit outside a drum clip');
        const pairs = {};
        for (let i = 1; i < rest.length; i += 2) pairs[rest[i]] = rest[i + 1];
        recordHit(clip, {
          voice: rest[0], at: Number(pairs.step), vel: Number(pairs.vel ?? 0.9),
          quantize: false, source: pairs.source ?? 'drum-pads',
        });
        break;
      }
      case 'note': {
        // note <midi> step <n> vel <n> len <n> source <src> [scale <name> root <pc>]
        // into the most recent note clip; pitches + provenance, never
        // key coordinates
        const clip = [...clipsByName.values()].reverse().find((c) => c.notes);
        if (!clip) throw new Error('note outside a note clip');
        const pairs = {};
        for (let i = 1; i < rest.length; i += 2) pairs[rest[i]] = rest[i + 1];
        recordNote(clip, {
          midi: Number(rest[0]), at: Number(pairs.step),
          vel: Number(pairs.vel ?? 0.9), len: Number(pairs.len ?? 2),
          quantize: false, source: pairs.source ?? 'piano',
          piano: pairs.scale ? { scale: pairs.scale, root: Number(pairs.root ?? 0) } : null,
        });
        break;
      }
      case 'cue': {
        // cue <step> <value> source <src> — into the most recent
        // visual clip; sequenced intensity + provenance (slice 7)
        const clip = [...clipsByName.values()].reverse().find((c) => c.kind === 'visual');
        if (!clip) throw new Error('cue outside a visual clip');
        const pairs = {};
        for (let i = 2; i < rest.length; i += 2) pairs[rest[i]] = rest[i + 1];
        recordCue(clip, {
          step: Number(rest[0]), value: Number(rest[1] ?? 0.85),
          source: pairs.source ?? 'cue-lane',
        });
        break;
      }
      case 'vparam': {
        // vparam <param> points <at:value>... source <src> — recorded
        // gesture results on the most recent visual clip; parameter
        // values + provenance, never coordinates (capture law)
        const clip = [...clipsByName.values()].reverse().find((c) => c.kind === 'visual');
        if (!clip) throw new Error('vparam outside a visual clip');
        const param = rest[0];
        if (!VISUAL_PARAMS.includes(param)) throw teachingError('visual param', param, VISUAL_PARAMS);
        let source = 'visual-touch';
        for (let i = 2; i < rest.length; i++) {
          if (rest[i] === 'source') source = rest[++i];
          else if (rest[i].includes(':')) {
            const [at, value] = rest[i].split(':').map(Number);
            // bypass thinning: canonical text states every point
            clip.paramPoints.push({ param, at, value, provenance: { source } });
          }
        }
        clip.paramPoints.sort((a, b) => a.at - b.at || a.param.localeCompare(b.param));
        // source may follow points; restate provenance from the line
        for (const point of clip.paramPoints) {
          if (point.param === param) point.provenance.source = source;
        }
        break;
      }
      case 'override': {
        const [clipName, , index, state, ...tail] = rest;
        const clip = clipsByName.get(clipName);
        if (!clip?.gen) throw new Error(`override targets unknown generated clip "${clipName}"`);
        const delta = { on: state === 'on' };
        for (let i = 0; i < tail.length; i += 2) delta[tail[i]] = Number(tail[i + 1]);
        overrideStep(clip, Number(index), delta);
        break;
      }
      case 'param': {
        // param <name> track <track> points <at:value>... source <src> [binding x=<param>:<lo>..<hi>]
        const param = rest[0];
        const trackName = rest[2];
        const points = [];
        let source = 'unknown';
        let binding;
        const tailTokens = rest.slice(4);
        for (let i = 0; i < tailTokens.length; i++) {
          const token = tailTokens[i];
          if (token === 'source') source = tailTokens[++i];
          else if (token === 'binding') {
            // binding x=<param>:<lo>..<hi>[:<curve>] [y=...] — the snapshot
            // shape faces.mjs records; the slice-1 single-axis form with a
            // bare range still parses for old canonical text
            binding = {};
            let spec = tailTokens[++i];
            while (spec && /^[xy]=/.test(spec)) {
              const m = spec.match(/^([xy])=([^:]+):([\d.]+)\.\.([\d.]+)(?::(\w+))?$/);
              if (!m) throw new Error(`binding "${spec}" wants x=<param>:<lo>..<hi>`);
              binding[m[1]] = m[5]
                ? { param: m[2], min: Number(m[3]), max: Number(m[4]), curve: m[5] }
                : m[2];
              if (!m[5]) binding.range = [Number(m[3]), Number(m[4])];
              spec = tailTokens[++i];
            }
            i--; // stepped past the binding; outer loop re-reads it
          } else if (token.includes(':')) {
            const [at, value] = token.split(':').map(Number);
            points.push({ at, value });
          }
        }
        recordParam(project, { track: trackName, param, points, source, binding });
        break;
      }
      case 'launch': {
        const pairs = {};
        for (let i = 1; i < rest.length; i += 2) pairs[rest[i]] = rest[i + 1];
        project.launches.push({ scene: rest[0], bars: Number(pairs.bars ?? 1) });
        break;
      }
      default:
        throw teachingError('keyword', keyword, TABLES.keywords.map((k) => k.name));
    }
  }
  return project;
}

export function print(project) {
  const lines = [];
  // ground lines print when the source stated them (canonical songs do)
  if (project._ground?.tempo) lines.push(`tempo ${project.tempo}`);
  if (project._ground?.meter) lines.push(`meter ${project.beatsPerBar}/${project.beatUnit}`);
  if (project._ground?.grid) lines.push(`grid ${project.grid}`);
  for (const [name, gen] of Object.entries(project.defs)) {
    lines.push(`def ${name} ${printGen(gen)}`);
  }
  if (project.companion) {
    for (const id of VOICE_IDS) {
      const v = project.companion.voices[id];
      const p = v.params;
      let line = `voice ${id} pitch ${p.pitch} decay ${p.decay} tone ${p.tone}`;
      if (p.trimStart) line += ` trimStart ${p.trimStart}`;
      if (p.trimEnd !== 1) line += ` trimEnd ${p.trimEnd}`;
      line += v.source === 'sample'
        ? ` source sample sample ${v.sample.name} from ${v.sample.source}`
        : ' source synth';
      lines.push(line);
    }
  }
  if (project.piano) {
    const p = project.piano;
    lines.push(`piano scale ${p.scale} root ${p.root} octave ${p.octave} tones ${p.tones.join(',')}`);
  }
  for (const scene of project.scenes) {
    lines.push(`scene ${scene.name}`);
    for (const track of scene.tracks) {
      lines.push(`track ${track.name} role ${track.role} port ${track.port}`);
      for (const clip of track.clips) {
        const mode = clip.mode ? `mode ${clip.mode} ` : '';
        if (clip.use) {
          const over = printSlots(clip.use.overrides);
          lines.push(`clip ${clip.name} ${mode}use ${clip.use.def}${over ? ' ' + over : ''}`);
        } else if (clip.gen) {
          lines.push(`clip ${clip.name} ${mode}${printGen(clip.gen)}`);
        } else if (clip.hits) {
          lines.push(`clip ${clip.name} ${mode}drums`);
          for (const hit of clip.hits) {
            lines.push(`hit ${hit.voice} step ${hit.step} vel ${hit.vel} source ${hit.provenance.source}`);
          }
        } else if (clip.kind === 'visual') {
          const v = clip.visual;
          lines.push(`clip ${clip.name} mode ${clip.mode} visual pattern ${v.pattern} seed ${v.seed} density ${v.params.density} spin ${v.params.spin} spread ${v.params.spread} react ${v.params.react}`);
          for (const cue of clip.cues ?? []) {
            lines.push(`cue ${cue.step} ${cue.value} source ${cue.provenance.source}`);
          }
          for (const param of VISUAL_PARAMS) {
            const points = (clip.paramPoints ?? []).filter((pt) => pt.param === param);
            if (!points.length) continue;
            lines.push(`vparam ${param} points ${points.map((pt) => `${pt.at}:${pt.value}`).join(' ')} source ${points[0].provenance.source}`);
          }
        } else if (clip.notes) {
          lines.push(`clip ${clip.name} ${mode}notes`);
          for (const note of clip.notes) {
            let line = `note ${note.note} step ${note.step} vel ${note.vel} len ${note.len} source ${note.provenance.source}`;
            if (note.provenance.scale) line += ` scale ${note.provenance.scale} root ${note.provenance.root}`;
            lines.push(line);
          }
        } else {
          const pattern = clip.steps.map((s) => (s.on ? 'x' : '.')).join('');
          const { note = 36, vel = 0.9 } = clip.literal ?? {};
          lines.push(`clip ${clip.name} ${mode}steps ${pattern} note ${note} vel ${vel}`);
        }
        for (const [index, delta] of Object.entries(clip.overrides ?? {})) {
          const tail = Object.entries(delta)
            .filter(([k]) => k !== 'on')
            .map(([k, v]) => ` ${k} ${v}`)
            .join('');
          lines.push(`override ${clip.name} step ${index} ${delta.on ? 'on' : 'off'}${tail}`);
        }
      }
    }
  }
  for (const record of project.params) {
    const points = record.points.map((p) => `${p.at}:${p.value}`).join(' ');
    let line = `param ${record.param} track ${record.track} points ${points} source ${record.provenance.source}`;
    const binding = record.provenance.binding;
    if (binding) {
      const parts = [];
      for (const axis of ['x', 'y']) {
        const a = binding[axis];
        if (!a) continue;
        parts.push(typeof a === 'object'
          ? `${axis}=${a.param}:${a.min}..${a.max}:${a.curve}`
          : `${axis}=${a}:${binding.range[0]}..${binding.range[1]}`);
      }
      if (parts.length) line += ` binding ${parts.join(' ')}`;
    }
    lines.push(line);
  }
  for (const launch of project.launches) {
    lines.push(`launch ${launch.scene} bars ${launch.bars}`);
  }
  return lines.join('\n') + '\n';
}
