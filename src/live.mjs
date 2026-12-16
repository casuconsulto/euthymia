// live-coding: ranking second (oz, spec section 9). the program layer as
// performance instrument: edits are queued against the transport and land
// on the next bar boundary, never mid-bar. no ui here; slice 1 proves the
// timing contract, faces come later.
import { makeClock } from './substrate.mjs';

export function makeTransport({ bpm = 120, beatsPerBar = 4 } = {}) {
  const clock = makeClock({ bpm, beatsPerBar });
  const listeners = [];
  return {
    clock,
    bar: 0,
    onBarBoundary(fn) { listeners.push(fn); },
    advance(seconds) {
      const from = this.bar;
      this.bar += clock.secondsToBars(seconds);
      // fire once per integer boundary crossed, in order
      for (let b = Math.floor(from) + 1; b <= Math.floor(this.bar); b++) {
        for (const fn of listeners) fn(b);
      }
      return this.bar;
    },
  };
}

export function makeLiveSession(project) {
  const transport = makeTransport({ bpm: project.tempo, beatsPerBar: project.beatsPerBar });
  const queue = [];
  const appliedEdits = [];
  transport.onBarBoundary((bar) => {
    while (queue.length) {
      const edit = queue.shift();
      edit.apply(project);
      appliedEdits.push({ label: edit.label, bar });
    }
  });
  return {
    project,
    transport,
    appliedEdits,
    queueEdit(label, apply) {
      queue.push({ label, apply });
    },
    get pendingEdits() { return queue.length; },
  };
}
