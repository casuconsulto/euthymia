# slice 3: drum pads + percussive companion

chosen by oz 2026-12-16 ~01:22 cst over persistence/shareable state.
the ajar compartment opens: drum pads (controller gadget) driving the
percussive companion (source gadget), pre-wired by default, seam real
and discoverable.

attribution note: oz's binding decisions — a specific drum toy, pads
driving a companion that makes percussive sounds; companion both
synthesized and sampled, synthesized primary, sampled discovered
through effort; sampler proper is the brought field recorder (later
slice), sample manipulation/parameter space lives in the instrument;
record the effect, never controller state (pads record triggers, the
xy law generalized). tacitus gloss built on, unratified in detail:
effort means making — feed the companion a recording of your own
(mic, resampled box output, or a dropped file) and the sampled face
reveals itself. tacitus proposals: eight voices, velocity from
pressure with position fallback, quantize toggle defaulting on,
xy pad rebindable to companion tone/decay.

## feature list (tdd intake, captured before code)

drum logic (`src/drums.mjs`, pure, node-tested; dom/audio shell thin):

1. voices + companion: eight percussive voices (kick, snare, clap,
   hat, open hat, tom, rim, shaker), each with a parameter space
   (pitch, decay, tone) and a source face (synth primary). companion
   is a source gadget: it can be triggered by anything that speaks
   triggers, and its parameters are settable per voice.
2. the seam: pads are a controller — `makePads({ target })` triggers
   whatever target it is pointed at (companion by default; any
   trigger-speaking thing in principle). the sequencer can drive the
   companion without pads (clip hits at a step trigger voices).
   pre-wired is a default, not a weld.
3. velocity from touch: pressure when the hardware reports it,
   position-in-pad fallback (center hits harder), honest clamp.
4. recording: pad hits record into a drum clip as triggers
   {step, voice, vel} + provenance (source drum-pads); no pad
   coordinates, no pointer state — the xy law. quantize toggle snaps
   to the step grid when on, keeps micro-timing (fractional step)
   when off. drum clips resolve to steps for scene minis/sequencer,
   launch with scenes, and precipitate into the timeline fossil with
   voice named on each event.
5. sampled face through effort: feeding the companion a recording
   (name + source: mic / resample / file) reveals the sampled face
   and assigns the sample to a voice; before that the face is not
   merely unused, it is undiscovered. sample parameter space lives
   in the companion (trim start/end, pitch, decay, tone); capture is
   minimal — the recorder gadget owns custody later.
6. xy rebind: the xy pad can bind to companion parameters (x tone,
   y decay across voices) — the pad binds to instrument parameters,
   including sample parameters (spec section 6).
7. dsl face: drum state prints and parses round-trip — companion
   voice params/source, drum clip hits with provenance. vocabulary
   grows in the bacchus declaration (keywords + voice catalog),
   generated artifacts regenerated, drift check green.

web face (`index.html` + `web/`):

8. drum view: 2x4 pads, big touch targets, multitouch, pads light on
   hit and on playback, velocity from touch, quantize + record
   toggles on the back-panel row, shapes over labels on pads (exact
   voice names on the back panel). compartment in the scene grid is
   open now and leads here.
9. companion synth: web audio percussive voices (pitch-swept kick/tom,
   noise snare/clap/hat/shaker with filters, rim click), per-voice
   pitch/decay/tone audible, shared master/limiter, audio priority.
   sequencer/scheduler triggers drum clip hits alongside pulse/bass;
   drum track seeded in both scenes so scenes groove immediately.
10. feed the companion: mic capture (getUserMedia, short take),
    resample the box output (master tap), and file drop with
    drag-and-drop + picker (standing rule) — any of them reveals the
    sampled face; sampled voice plays the buffer with trim/pitch.
    permission denial is a shrug, not a crash.
11. xy target toggle (pulse / drums) on the xy back panel.

## test cases

`tests/drums.test.mjs` under `node --test`, cases named for feature
numbers. red before green. browser verification at 390x844 after
preview deploy: pads trigger + light, hits record into clip with
provenance, playback lights pads, feed path reveals sampled face
(file drop synthesized in-page; mic may be unavailable headless —
say so), dsl view shows drum lines, no console errors, no scroll.
oz's phone decisive for touch feel/latency.

## honest scope

no field recorder gadget (custody/library later), no piano/visual/
notepad, no persistence, no patchbay face (seam proven in code, ui
wires the default), sampled buffers live in memory only and do not
serialize into the dsl (name + source do). preview only, never prod.
