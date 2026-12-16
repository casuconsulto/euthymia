// disposable proof harness (tacitus's mitigation for substrate-first):
// renders a generated pattern to a wav and prints scheduled events, so the
// substrate can be heard before any gadget face exists. not a gadget.
// delete when real faces land. usage: node tools/proof.mjs [out.wav]
import { writeFileSync } from 'node:fs';
import { parse, captureTimeline, makeClock } from '../src/index.mjs';

const SONG = `tempo 120
meter 4/4
grid 16
scene intro
track drums role instrument port audio
clip kick steps x...x...x...x... note 36 vel 0.9
clip hats gen euclidean hits 7 steps 16 rotate 1 seed 7 note 42 vel 0.5
clip bass gen prob density 0.4 steps 16 seed 3 notes 36,39,43 vel 0.7
launch intro bars 4
`;

const project = parse(SONG);
const timeline = captureTimeline(project);
const clock = makeClock({ bpm: project.tempo, beatsPerBar: project.beatsPerBar, stepsPerBar: project.grid });

console.log(`proof: ${timeline.bars} bars, ${timeline.events.length} events`);
for (const e of timeline.events.slice(0, 16)) {
  console.log(`  bar ${e.bar} step ${String(e.step).padStart(2)} ${e.track}/${e.clip} note ${e.note} vel ${e.vel}`);
}
if (timeline.events.length > 16) console.log(`  ... ${timeline.events.length - 16} more`);

// render: sine blips with exponential decay, one voice per event
const sampleRate = 44100;
const seconds = clock.barsToSeconds(timeline.bars);
const samples = new Float32Array(Math.ceil(seconds * sampleRate));
for (const e of timeline.events) {
  const start = Math.floor((clock.barsToSeconds(e.bar) + clock.stepToSeconds(e.step)) * sampleRate);
  const freq = 440 * 2 ** ((e.note - 69) / 12);
  const length = Math.floor(sampleRate * 0.18);
  for (let i = 0; i < length && start + i < samples.length; i++) {
    samples[start + i] += Math.sin((2 * Math.PI * freq * i) / sampleRate) * Math.exp(-i / (sampleRate * 0.05)) * e.vel * 0.3;
  }
}

const out = process.argv[2] ?? 'proof.wav';
const data = Buffer.alloc(44 + samples.length * 2);
data.write('RIFF', 0); data.writeUInt32LE(36 + samples.length * 2, 4); data.write('WAVE', 8);
data.write('fmt ', 12); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
data.writeUInt32LE(sampleRate, 24); data.writeUInt32LE(sampleRate * 2, 28);
data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
data.write('data', 36); data.writeUInt32LE(samples.length * 2, 40);
samples.forEach((s, i) => data.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(s * 32767))), 44 + i * 2));
writeFileSync(out, data);
console.log(`proof: wrote ${out} (${seconds}s, ${sampleRate}hz mono)`);
