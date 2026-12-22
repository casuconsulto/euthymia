// persistence + shareable box state (slice 4). oz's decisions: the box
// remembers; state local-only by default, no server, no accounts,
// shared links carry state in the url fragment only. tacitus proposal
// built on: a song is handing someone a box — export is the box,
// import opens a copy, fork before clobber. pure logic here; storage
// (indexeddb/localstorage) is the web shell's thin job.
import { makeCompanion } from './drums.mjs';
import { ensurePiano } from './piano.mjs';
import { ensureVisual } from './visual.mjs';

export const BOX_VERSION = 1;
// honest url budget: beyond this many fragment chars some browsers/
// messengers mangle links; the shell says so and offers the file.
export const URL_BUDGET = 8000;

const plain = (value) => JSON.parse(JSON.stringify(value));

// envelope: everything musical + ui + sample custody. history and
// functions (companion.trigger/onTrigger) do not serialize.
export function serializeBox(project, ui = {}, samples = {}) {
  const { _history, companion, ...rest } = project;
  const box = {
    kind: 'euthymia-box',
    version: BOX_VERSION,
    savedAt: new Date().toISOString(),
    project: plain(rest),
    ui: plain(ui),
    samples: plain(samples),
  };
  if (companion) {
    const { onTrigger, trigger, ...companionPlain } = companion;
    box.project.companion = plain(companionPlain);
  }
  return box;
}

function validateProject(project) {
  if (!project || typeof project !== 'object') {
    throw new Error('not an euthymia box: no project inside');
  }
  if (!Array.isArray(project.scenes)) {
    throw new Error('not an euthymia box: project.scenes is not a list');
  }
  for (const scene of project.scenes) {
    if (!scene.name || !Array.isArray(scene.tracks)) {
      throw new Error('not an euthymia box: a scene is missing its name or tracks');
    }
  }
  project.tempo ??= 120;
  project.beatsPerBar ??= 4;
  project.beatUnit ??= 4;
  project.grid ??= 16;
  project.defs ??= {};
  project.params ??= [];
  project.launches ??= [];
  project.definitions ??= {};
  return project;
}

// deserialize + migrate. v0 was a bare project with no envelope.
// corrupt or future payloads throw teaching errors; the shell keeps
// last-good and says what happened — teach, don't crash.
export function deserializeBox(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('not an euthymia box: empty payload');
  }
  let box = payload;
  if (box.kind === undefined && Array.isArray(box.scenes)) {
    box = { kind: 'euthymia-box', version: BOX_VERSION, project: box, ui: {}, samples: {} };
  }
  if (box.kind !== 'euthymia-box') {
    throw new Error(`not an euthymia box: kind is "${box.kind ?? 'missing'}"`);
  }
  if (box.version > BOX_VERSION) {
    throw new Error(
      `this box is version ${box.version}, newer than this euthymia understands (${BOX_VERSION}) — update before opening it`);
  }
  const project = validateProject(plain(box.project));
  project._history = { undo: [], redo: [] };
  if (project.companion) {
    // revive the source gadget: plain data back into a trigger speaker
    const saved = project.companion;
    const companion = makeCompanion();
    companion.face = saved.face ?? 'synth';
    companion.sampledRevealed = saved.sampledRevealed ?? false;
    for (const [id, voice] of Object.entries(saved.voices ?? {})) {
      if (companion.voices[id]) companion.voices[id] = { ...companion.voices[id], ...voice };
    }
    project.companion = companion;
  }
  // a pre-piano box gains the gadget (slice 5): default scale state,
  // empty keys track per scene; existing piano state rides as data
  ensurePiano(project);
  // a pre-visual box gains the last founding gadget (slice 7)
  ensureVisual(project);
  return {
    kind: 'euthymia-box',
    version: BOX_VERSION,
    savedAt: box.savedAt ?? null,
    project,
    ui: box.ui ?? {},
    samples: box.samples ?? {},
  };
}

// sample buffers ride in files, not links. stripping names what was
// dropped so the shell can say so — never silent loss.
export function stripSamples(box) {
  const dropped = Object.keys(box.samples ?? {}).filter((v) => box.samples[v]?.wav);
  return { box: { ...box, samples: {} }, dropped };
}

// --- share link: fragment only, deflate when offered, base64url ----
const b64url = (bytes) => {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64url = (text) => {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
};

async function pipe(bytes, transform) {
  const stream = new Blob([bytes]).stream().pipeThrough(transform);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function encodeShare(box) {
  const { box: stripped } = stripSamples(box);
  const json = new TextEncoder().encode(JSON.stringify(stripped));
  if (typeof CompressionStream !== 'undefined') {
    const deflated = await pipe(json, new CompressionStream('deflate-raw'));
    return `v1z.${b64url(deflated)}`;
  }
  return `v1p.${b64url(json)}`;
}

export async function decodeShare(encoded) {
  const match = /^v1([zp])\.([A-Za-z0-9_-]+)$/.exec(encoded ?? '');
  if (!match) {
    throw new Error('that share link is not an euthymia box link (want #box=v1z.… or #box=v1p.…)');
  }
  let bytes;
  try {
    bytes = unb64url(match[2]);
    if (match[1] === 'z') {
      bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    }
    return deserializeBox(JSON.parse(new TextDecoder().decode(bytes)));
  } catch (err) {
    if (/euthymia box|newer/.test(err.message)) throw err;
    throw new Error(`that share link would not open: ${err.message}`);
  }
}

export const shareSize = (encoded) => encoded.length;
export const fitsUrl = (encoded) => encoded.length <= URL_BUDGET;
