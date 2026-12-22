# euthymia

spec v0, captured 2026-12-12 ~03:31 cst from the design riff in the side
chat "Designing a touch-first mobile DAW"
(557091b6-80c2-43ae-b889-02e6e2da6eee), 02:15-03:30 cst, on oz's word:
"capture the design so far as a spec."

amended 2026-12-12 evening (~20:13-20:21 cst) with the name and
founding-gadget discussion: the box is just the box, euthymia's scope is
explicitly deferred, and the founding contents took shape as seven found
gadgets plus two brought tools.

amended again 2026-12-13 ~02:32 cst with the locks that followed: founding
contents locked as a set, scene grid first with the timeline capturing the
performance, the computational layer ranked, and the first-sixty-seconds
sketch approved. the visual toy's equality and identity were the open
question on the table when this amendment was captured.

amended again 2026-12-13 ~14:07 cst: oz answered the visual toy question
with "both" — equal compositional material and performance accompaniment —
and decided field-guide publishing is public under username, with a
community board for microsocial updates as the discovery surface.

amended again 2026-12-15 ~23:51 cst: oz chose the implementation slice —
slice 1 is the substrate + DSL core, gadgets after — over tacitus's lean
of the first sixty seconds playable end to end.

status: design capture. no implementation was authorized or started in the
riff. attributions matter throughout: oz's decisions are marked as his,
tacitus's proposals are marked as proposals, and open questions stay open
until oz closes them. where the riff reached agreement, that is said
plainly; where tacitus proposed and oz moved on without adopting, the
proposal is not promoted to a decision here.

## 1. the name and the thesis

the world is euthymia. (oz, 03:29; first said eudaimonia, then "or better
yet, euthymia.")

oz's meaning (03:30): euthymia is supposed to be the human default affect,
and to oz that default should be curiosity and intrigue.

tacitus's gloss, offered in the riff and not separately ratified: euthymia
here is not calm, and not the clinical flat line of stable mood. it is an
orientation — the baseline underneath everything piled on it is that the
world is interesting and you are built to notice. overwhelm, shame at not
knowing, and productivity pressure are weather obscuring the default, not
the default itself. the design test that falls out of it: does a choice
return the person to curiosity and intrigue, or does it tax them? mystery
is "i have a theory and it's weird." confusion is "i have no theory and
it's my fault." the system keeps users in the first and out of the second.

open, and explicitly parked: whether euthymia names the world only, or
the whole thing — product, box, and world sharing one name. oz, 20:14:
"idk. decide later. not a real blocker."

decided (oz, 20:13): the box is just the box. no proper name, no brand on
the lid. a found object with a name stops being found. (the reasoning is
tacitus's gloss; the decision is oz's.) tacitus's unratified proposals
alongside it: each project is a box, sharing a song is handing someone a
box, "gadgets" is the in-world word and "toys" the design term. oz has
not answered the gadgets/toys terminology half.

## 2. the thing in one sentence

a mobile-first, touch-first, multimodal DAW presented as a game with a
story — you were wandering around one day in euthymia and found a box full
of peculiar gadgets, and started experimenting with them — built around
play rather than production, with the goal that rigorous and professional
production is not only possible but feasible. (oz, 02:15-02:41, assembled)

separate from Trackist, which already exists. (oz, 02:15.) tacitus's
framing: Trackist is a tracker taught to survive a phone; euthymia's
composition model is shaped by thumbs from the start.

## 3. origin: the Audiotool wound

the framing reference is Audiotool specifically. (oz, 02:32.) oz used it
back in the day and often got overwhelmed by it; it felt difficult to make
anything reasonably appreciable because it was a different paradigm than he
was used to — more the paradigm of synths in actual physical space, where
you need an actual step sequencer as a discrete unit if you want any notion
of a sequence.

oz's stress (02:29): the DAW aspect matters. modular environments, while
amazingly fun, are often difficult to figure out how to actually sequence
a track in, so maintaining timeline/sequencer vocabulary would be helpful,
for oz at least. but it definitely has patchbay feeling all over it.

tacitus's diagnosis, proposed in the riff: Audiotool simulates a physical
studio — devices exist in space and time must be built; a DAW gives time
for free and devices serve it. the design statement proposed: Audiotool's
devices, with the ground inverted. keep toys with character, front panels,
patchbay feeling, instruments as shareable objects. discard blank canvas,
spatial hunting, cable spaghetti as the price of admission, and sequencing
as just another unit. defaults do the wiring: add a synth gadget and it is
already on a track, clocked, audible, and sequenceable; the patchbay is
where you make it strange, never where you make it merely work. sequencing
is ground, not a device: remove every toy and the song still plays.

"reasonably appreciable" (oz's phrase) is a design bar: a thing you would
play for someone without apologizing first, reachable in minutes.

## 4. strata: mobile creates songs, desktop creates instruments

the compute/authoring split is by stratum. (oz, 02:55; stratum framing
confirmed by oz, 02:56.)

- audio DSP authoring is more for desktop users, who compile DSP to a form
  usable on mobile devices with less processor intensity. (oz, 02:55.)
- mobile devices will mostly be consumers of shader and DSP outputs, and
  production will ride on desktop environments, or desktop view on mobile.
  (oz, 02:55.)
- tacitus's sharpening, consistent with oz's confirmation of the stratum
  framing: mobile consumes compiled units, not finished music. desktop
  creates instruments (Faust DSP, shaders, program layer, DSL, detailed
  timeline, mixing); mobile creates songs (sequencing, XY performance,
  sampler capture, scene triggering, timeline capture, patching compiled
  gadgets into new combinations, field notes). the seal is on gadget
  insides, not on gadget combinations; mobile patching into genuinely new
  configurations is play and is allowed.
- desktop view on mobile is an escape hatch / pressure valve, not the
  primary design. (tacitus proposal.)
- compiled gadget packages and a quality ladder — full quality, mobile
  quality (fewer voices, lower oversampling, reduced shader precision and
  resolution), frozen stems for too-heavy gadgets — are tacitus proposals,
  not yet oz decisions. the underlying point stands from oz's split:
  feasibility is a property of the ecosystem and the round trip
  (jam on mobile, produce on desktop, compiled result back to mobile to
  perform and share), not of each device equally.

## 5. ground: timeline, sequencer vocabulary, patchbay

- timeline/sequencer vocabulary is maintained. (oz, 02:29.)
- patchbay feeling is all over it. (oz, 02:29.)
- tacitus proposals: toys as rooms, patchbay as wiring closet
  (timeline as home base was proposed here and superseded by the
  scene-grid decision below); one toy full-screen on a phone with
  persistent minimal substrate chrome so the user is never lost in the rack; a matrix
  patchbay (sources by destinations, tap to connect, drag for depth)
  instead of drawn cables on a phone, for audio and modulation routing
  alike, because underneath both are signals. a matrix cell is a line of
  DSL and a line of DSL is a lit cell.
- home base, locked (oz, 2026-12-12 20:48): scene grid first, timeline
  captures the performance. you play the box, the song precipitates;
  arrangement is refinement of the captured fossil rather than construction
  from empty bars. tacitus's named risk, recorded as a design constraint
  on the decision: capture must never feel like homework, or songs stay
  eternal loops — the modular failure mode in a new hat. timeline-first
  was considered and not chosen, despite oz's timeline-vocabulary stress;
  the vocabulary stays, as the capture and refinement surface.

## 6. toys

input model (oz, 02:17): different "toys" for input, a toy being a
purpose-built UI for a specific task.

first toys imagined by oz:

- something similar to a Korg KP3 (02:17). the draw is the adaptability of
  the XY grid to many different things, plus the sampler aspect: a control
  surface for manipulating sound in unique and strange ways. (oz, 02:23.)
- one like the Nanoloop view built into Trackist. (oz, 02:17.)
- at least one toy that is a synthesis engine that can generate sounds or
  act as a sound source for the other toys; probably several such toys.
  (oz, 02:23.)
- toys specifically visual in nature, for producing visuals:
  audio-reactive visuals, programmatic visuals encoded in a toy interface.
  (oz, 02:53.)
- a free-form notepad gadget (see section 11). (oz, 02:48.)

toy taxonomy and contract are tacitus proposals, refined against oz's
decisions:

- toys are devices in a routing graph, not only editors: sources,
  processors, sequencers, controllers, recorders, translators between
  modalities. every toy instance has ports (audio, note/event, control,
  visual) and is pointed at substrate objects.
- a toy declares its target, what substrate objects it reads and writes,
  its gesture vocabulary, its capture rule, its DSL face, and which
  parameters the program layer can bind to. toys that invent private data
  models fragment the system; the contract exists to prevent that.
- temporal intent is part of the contract (see section 7).

founding contents, shaped in the 20:15-20:21 discussion and locked as a
set by oz (2026-12-12 20:48: "lock the founding contents"):

found in the box (seven):

- the nanoloop-like sequencer gadget. editorial; sequence as ground.
- the XY pad. performative manipulation surface. note the sampler job
  moved out of it (see field recorder below): the pad binds to instrument
  parameters, including their sample parameters.
- one synth engine gadget, a sound source for the other toys; several
  synth toys come later. (oz, 02:23.)
- drum pads driving a companion gadget that makes percussive sounds.
  (oz, 20:15: "i kinda wanted to have a specific drum toy.") the seam is
  real — pads are a controller, the companion is a source — pre-wired by
  default. the percussive companion is both synthesized and sampled
  (oz, 20:21): synthesized is the primary face, the sampled face is
  discovered through effort. tacitus's gloss, unratified in detail:
  effort means making, not grinding — feed it a recording of your own
  and the kit-player compartment reveals itself.
- the piano gadget. no piano-roll gadget anywhere (oz, 20:15); instead a
  morphing keyboard/piano-style interface that adjusts which keys are
  present so it can snap to scales. refined by oz (20:17): no black keys,
  all white keys, keys unlabeled; the scale selector does not label
  scales with names or numbers but with graphical representations of
  which of the 12 tones are available; the piano stretches or shrinks as
  necessary to accommodate. the root note is indicated (oz agreed,
  20:19) — a landmark, not a label. tacitus's elaboration, unratified in
  detail: adjacent key is always the next scale degree so shapes
  transpose within the scale, key width itself signals the scale, and
  the selector graphic behaves like a twelve-position ring/constellation
  (rotate to transpose, tap a filled position to mode-shift). names for
  scales live in field guides and on the back panel, not the front.
- one visual toy, audio-reactive and programmatic, sequencable.
  (oz, 02:53 and 02:56.)

brought with you (two):

- the field recorder. the sampler is its own thing (oz, 20:19): "the one
  tool that you brought with you, a tascam or something like that. a
  field recorder that can record sounds, and handle the sampling. but
  the actual sample manipulation and parameter space will exist in the
  instruments." so sampling as acquisition and custody lives in the
  recorder — a familiar, labeled, conventional tool — while each
  instrument's sample face (slicing, envelopes, grain source, kit) is
  part of its peculiar character. the recorder can also resample the
  box's own output (oz, 20:21: "of course"), making the box self-feeding:
  a jam becomes a sample becomes a new instrument.
- the notepad (see section 11). also something you brought (oz, 20:20),
  not found in the box. there might eventually be meta instruments that
  can extend the notepad (oz, 20:20); leave the door open (oz, 20:21) —
  extension points in the notepad from the start, no founding meta
  instrument. tacitus's shape for them, unratified: found gadgets that
  clip onto the brought notepad and extend what it can notice or record,
  obeying the toy contract with the notepad as their substrate.

ground, not gadgets: timeline/scene capture, patchbay, mixer, export,
DSL view.

the brought/found split carries consequences tacitus named and oz's
decisions imply: the brought tools are the capture instruments (recorder
captures sound, notepad captures understanding), they persist across
boxes, and identity — account, username, published guides, sample
custody — hangs off them, not the box. the box has no idea who you are;
your notepad does.

## 7. temporal intent: editorial vs performative toys

oz (02:56): visuals should be sequencable. some toys are just
performative by nature; you can record with them, but they aren't intended
to be that.

tacitus's taxonomy built on that:

- editorial toys place things in time: nanoloop sequencer, timeline,
  visual sequencer. clips, steps, scenes, arrangement.
- performative toys exist in the moment: XY grid, feedback patches,
  visual performance surfaces. ephemeral by default, unquantized, no clip
  obligation, no save prompts. recording is possible, not the purpose.
- source/processor/translator toys make and mangle material.
- the notepad is the meta-toy, pointed at all the others.
- capture for performative toys should be retrospective (tacitus
  proposal): an always-on ring buffer of recent audio, visual, and input
  events, rescued after the fact with a "that was good" gesture, so
  performing never requires arming recording in advance.
- capture law (tacitus proposal, revised by oz's performative point):
  everything a toy does edits the score, records into the score, or is
  explicitly ephemeral — and for performative toys, ephemeral is the
  intended mode, with capture as rescue.

## 8. substrate: signals, graph, multimodality

extracted from DAW-as-an-API (oz, 02:29: extract the solid ideas from that
project into this). the extraction list below is tacitus's proposal for
which ideas are solid; oz has not yet ratified item by item.

- engine/interface split; no interface owns data. the toy rack, the
  desktop DSL, and the timeline are clients/projections of one engine
  state, potentially simultaneously.
- everything is signals: notes, velocity, automation, modulation, XY
  gestures are time series of control data; events vs curves is an
  interpretation layer, not a signal type.
- instrument vs effect is a role, not a type: driven, modulated, or fed
  audio/visual. this is why a sampler can become a source and a sequencer
  can drive anything.
- layered clock: musical time, grid time, micro time; quantum explicit.
- opinionated standard-DAW schema preloaded over an agnostic signal/graph
  core. guardrails first; strangeness available underneath. this is the
  direct answer to modular being hard to sequence in.
- reversibility over prevention: transaction log, rewind, undo. play
  requires breaking things safely.
- reference vs embed for definitions: stock gadgets referenced by name and
  pinned version; bespoke Faust/shader gadgets embed source as text so the
  song carries its own instruments.
- deliberately left behind (tacitus proposal): schema-free as the starting
  point, federation, multi-client anarchy mode, TUI/CLI as headline skins,
  server deployment as architecture. an API exists underneath as plumbing.

multimodality (oz, 02:53): sound driving visuals driving sound should be
possible; multimodal because "fun is never just one thing." visuals are
sequencable (oz, 02:56). asked whether visuals are equal compositional
material (clips in the scene grid, launched with scenes, captured into the
timeline) or performance accompaniment generated from the music, oz
answered: both (2026-12-13 13:02 cst). tacitus's gloss, not separately
ratified: a visual clip has two modes, authored and accompanying, mode as
a property of the clip, with an accompanying visual fossilizable into an
authored clip the way a performative gesture fossilizes into automation.

tacitus proposals on multimodality: port types audio/control/visual;
translator gadgets (audio to visual analysis, visual to control extraction,
visual to audio sonification, control to visual parameters, text to
visual/audio); feedback loops between modalities need delay, damping, and
limiters in both domains (gain limiting for ears, brightness/strobe
limiting for brains and accessibility); existing engines get gadget faces
rather than rebuilds — 343 engine reactivity, Gigglebitch effect layers,
kinesys kinetic typography were named as candidates; audio has priority
under phone thermal limits (visuals may drop frames, audio may not drop
samples); visual tracks sit alongside audio tracks on the timeline, with
export as audio-only, video, or interactive box state.

## 9. DSL, program layer, Faust: three strata of language

oz's decisions:

- a DSL for expressing sequencing and related things, not the primary
  interaction mechanism on mobile; primary in the desktop variant, since
  touch-optimized controls do not benefit desktop and desktop has a full
  keyboard. (oz, 02:15.)
- mimic the Gigglebitch idea: the DSL is a representation of what is
  visually present. (oz, 02:15.)
- isomorphism, clarified (oz, 02:16): the DSL should be able to express
  everything touch can express, and the DSL should also have a
  computational/programmatic layer that is hard to capture with a touch
  interface. the DSL is therefore a superset in expressiveness.
- look into using something like Faust to compile DSP units on the fly at
  some point for power users, so they can define their own synths.
  (oz, 02:29.) per section 4, that authoring rides on desktop and the
  compiled form is what mobile consumes. (oz, 02:55.)

tacitus proposals built on those decisions:

- name the shape honestly: an isomorphic core with a programmatic shell.
  the score layer (tracks, clips, steps, notes, parameters, effects,
  visual clips) is declarative and fully isomorphic between touch and text.
  the program layer (variables, functions, generators, transformations,
  conditionals, probability, pattern algebra) sits upstream and produces
  or transforms score objects, the way a spreadsheet formula produces a
  cell value.
- touch handles generated material three ways: scrub exposed generator
  parameters, override individual results as a delta layer that survives
  regeneration, or freeze (bake to literal, severing the program link,
  deliberately). generated material carries visible provenance.
- touch edits the extension (instances); the DSL edits the intension
  (rules). isomorphism holds at the instance level, which is the level the
  phone lives at.
- the program layer should be pure and deterministic: pattern in, pattern
  out, seeded randomness, no side effects. dynamic behavior (probability,
  every-Nth-cycle, LFOs) compiles down to visible, draggable attributes on
  score objects rather than invisible runtime logic.
- three languages, one per rate, not merged: score DSL at musical time,
  program layer at control time, Faust at audio time; shader code is the
  visual analogue of Faust. Faust UI primitives become gadget parameters,
  automatically bindable, automatable, sequenceable, and DSL-addressable;
  a power user writes DSP on desktop and the phone gains a playable toy.
  guardrails: sandboxed compile, per-node CPU budget, limiter, source
  embedded in the project.
- the DSL is demoted on mobile, not hidden: view, share, and copy pattern
  text are good mobile interactions; authoring is desktop work. on desktop
  the visual pane remains as inspector/audition surface while text is
  primary. source-to-step highlighting on desktop mirrors touch-to-text
  feedback on mobile.

what "computational" primarily means, ranked by oz (2026-12-13 02:23,
confirmed after a garbled dictation was restated back to him):
generation first, live-coding second, abstraction third, arrangement
fourth. live-coding is definitely a big part of it, not an emergent extra.
tacitus's gloss: the program layer is a pattern factory and a performance
instrument before it is a library system — which fits scene-grid-first,
since generation makes the clips, live-coding performs them, abstraction
tidies up after, and arrangement logic matters least because timeline
capture already handles form.

## 10. XY pad recording semantics

oz's decisions:

- the XY grid should be controlling something else that is being recorded,
  and the parameters the XY grid is controlling get recorded there, rather
  than the positions of the XY grid. (oz, 02:57.)
- write/touch/latch should be a mode toggle that is eventually discovered,
  defaulting to touch. (oz, 02:59 and 03:24.)
- there should be a notion of isomorphism between the XY pad and the
  parameters it recorded: do not record XY activity, but record that the
  source of the automation was the XY pad, so on playback it can visually
  replay the parameter values on the XY pad. (oz, 02:59.)

tacitus's elaboration: record the effect on the target, never the state of
the controller; this generalizes to all performative controllers (drum
pads record notes, scale pads record pitches). automation segments carry
provenance metadata — source toy and a snapshot of the binding (which
parameter was X, which was Y, ranges, curves) as it was at record time —
without becoming a runtime dependency on the pad. playback inverts the
binding to show a ghost point and trail on the pad; editorial edits to the
automation move the ghost, because it displays current parameter state in
pad coordinates rather than a historical finger. non-invertible bindings
replay as closest position or normalized parameter space, honestly labeled.
musical capture (parameter results into the score) and demonstration
capture (finger positions into the notepad, section 11) are different
recordings and must not be conflated. mode semantics: write replaces from
the playhead, touch replaces only while held and springs back, latch
replaces from first touch until the loop comes around. discovery is
presentation, not permission: back panel and desktop view always have the
toggle.

## 11. story, sparse documentation, field guides

oz's decisions:

- opening/presentation: not a tutorial. present it as a game somehow, with
  a story, and eventually the direction gives way to open-world
  experimentation. his sketch: "you were wandering around one day and you
  found a box full of these peculiar gadgets and so you started
  experimenting with them..." (oz, 02:41.)
- very sparse on actual documentation; instead encourage users to keep and
  develop their own documentation as they go along. (oz, 02:48.)
- a free-form notepad that allows recording text and sound with anchors
  to specific gadgets or combinations of them, so people can build their
  own field guides and publish them. (oz, 02:48.) the notepad is
  something you brought with you, not a gadget found in the box
  (oz, 20:20), and meta instruments may eventually extend it — door left
  open, none founding. (oz, 20:20-20:21; see section 6.)
- ideally people create an account with a username, and field guides look
  like an actual e-publication under their username. (oz, 02:48.)
- the protocol from our end is strictly just as provider, not as
  documentation. people can read the source if they want; some people just
  want to know how the magic trick works, and that is okay. the world
  should be welcoming to both those who suspend disbelief and those who
  explain it. (oz, 02:48.)
- the notepad should also capture visual input, to document a configuration
  visually or record a series of inputs. pixel capture is explicitly
  allowed too. (oz, 02:49 and 02:53.)
- field-guide demonstrations: watch and take it, both. (oz, 02:53.)
- publishing is public, under username (oz, 2026-12-13 14:07 cst), plus a
  community board where people post little microsocial updates of no more
  than ~250 characters: brief musings, or a link to one of their entries
  in a short format like @username/entry with some context. discovery is
  a social phenomenon from a central place, user generated, not a feed.
  (oz, same message.) tacitus's pushback, recorded as proposal: what keeps
  a board from rotting into a feed is finitude and no metrics — no likes,
  no follower counts, no ranking; notes age off or are taken down by their
  authors.

first sixty seconds, tacitus's sketch approved by oz (2026-12-13 02:26,
"good"): you're wandering, screen mostly world, your two brought tools
already with you because they're yours. you find the box; opening the lid
is the first gesture. inside, one gadget is awake — the XY pad, blinking
softly, a tone bending under your thumb the moment you touch it. sound
within seconds, no setup, no account, no tutorial text. then a second
sound, ticking and regular: the sequencer gadget already running a sparse
pattern, and your tone starts to want to repeat. you tap the ticking
gadget and the scene grid reveals itself as the ground — your tone is a
clip now, the ticking is a clip, launching scenes is just touching them.
a compartment you hadn't noticed is slightly ajar; inside it, drum pads.
deliberately absent: names, labels, a menu, a goal, a progress bar.
deliberately present: an always-available way to dump the box out and
skip to the full grid, because story is invitation, never lock.

tacitus proposals built on those decisions:

- story as diegetic onboarding: each toy introduced by a need the previous
  toy created (a sound that will not repeat motivates the sequencer; a
  loop that vanishes motivates capture/timeline; gadgets that want to talk
  motivate the patchbay). direction, not instruction. the strata map onto
  the fiction: front panels are touch, patching is the matrix, the lid
  inscription/manual is the DSL, instruction cards are the program layer,
  unscrewing the casing is Faust/shader authoring.
- the story must never lock the DAW: skip/dump-the-box-out always
  available; story is presentation and invitation, not progression gating.
  keep the story thin — opening arc and ambient discoveries, not an RPG —
  so story scope does not eat DAW scope. returning users resume directly.
- notepad capture friction near zero: one tap while playing auto-anchors to
  context (gadget, combination, clip, moment, exact state), with voice
  memo, captured sound, visual still, or input series attached. raw
  private journal first; curated published edition second.
- visual capture in three kinds: configuration stills (semantic state
  re-rendered live, with author annotation drawn over it), input series
  (timestamped event logs replayable as ghost-finger demonstrations —
  scrub, slow down, step through, annotate, take over mid-gesture), and
  free visual input (sketches, diagrams, photos). semantic capture is
  preferred where possible; pixel capture is first-class where the author
  means pixels. (pixel allowance is oz's; the three-kind split is
  tacitus's.)
- field-guide entries should be executable (tacitus proposal, with
  watch-and-take as oz's decided demonstration behavior): an anchor loads
  the actual gadget state or demonstration into the reader's box, playable
  and forkable. guides are therefore testable — the gadgets arbitrate
  truth, the provider does not — and a guide is also a preset/recipe pack.
  guides may declare a stance (in-world, technical, recipe, theory) as a
  spine label, not a hierarchy.
- e-publication mechanics (tacitus proposals): title page, chapters,
  editions with old editions persisting, forks and citations with credit,
  gadget version pinning so old guides load the state they meant, export
  as epub/html/markdown plus audio. provider protocol deliberately boring:
  identity, publish, fork, cite, export.
- sparse documentation has a floor, and the floor is not diegetic: safety,
  export, accounts, accessibility, exact parameter names, and developer
  documentation in the source are provided completely, outside the fiction.
  the rule is no canon, not no documentation. code documentation remains
  first-class per standing practice.
- legibility constraint: sparse docs plus community guides only work if
  gadgets are legible through play — observable behavior, visible state,
  cause and effect close in time. a gadget you cannot form a theory about
  is a bug, not a mystery.

decided 2026-12-13: publishing is public under username, discovery via
the community board (see oz's decisions above). still open: moderation
and account model, and the board's exact finitude mechanics.

## 12. professional feasibility

oz's goal (02:23): built around play rather than production, with rigorous
and professional production not only possible but feasible.

tacitus's formulation: professional means no dead ends, not feature parity
with a desktop DAW. a jam can always become a song without leaving the
system. precision lives underneath the playful surface (flip the toy over:
back panel with exact values), alongside undo, naming, gain staging and
metering, export to wav/midi/stems/video, and reproducibility via seeds.
play-first defaults are musical: scale lock, tempo sync, quantization, a
limiter so experimentation is not punished, sound within seconds of
opening. rigor is reachable by gesture, never required up front, and never
behind a separate pro mode. per section 4, feasibility is a property of
the mobile/desktop ecosystem and its round trip.

## 13. open questions

- does euthymia name the world only, or product, box, and world together?
  explicitly deferred by oz (20:14): decide later, not a real blocker.
  settled meanwhile: the box is just the box (oz, 20:13). still open:
  gadgets vs toys as the in-world/design terminology.
- moderation and account model for field guides and the community board.
  publishing (public under username) and discovery (the board) are decided
  (oz, 2026-12-13 14:07 cst).
- the visual toy's identity. equality is decided: both equal compositional
  material and performance accompaniment (oz, 2026-12-13 13:02 cst), with
  the thermal rule from section 8 standing as tacitus's proposal: equality
  of status, inequality of resource claim. identity still open: 343 engine
  guts wearing a new gadget face (tacitus's lean — gadgets in the box
  don't carry résumés), or a new peculiar object that merely shares the
  guts?
- platform and repository/deployment shape. the implementation slice is
  decided (oz, 2026-12-15 23:51 cst): slice 1 is the substrate + DSL
  core, gadgets after, over tacitus's first-sixty-seconds lean. nothing
  is authorized to build yet; this spec is the capture oz asked for.

## 14. provenance

design riff 2026-12-12 02:15-03:30 cst in the side chat "Designing a
touch-first mobile DAW" (557091b6-80c2-43ae-b889-02e6e2da6eee). oz's
contributions include the mobile touch-first DAW separate from Trackist,
the DSL and its desktop primacy, isomorphism with a computational layer,
toys as purpose-built UIs, the KP3/XY and Nanoloop first toys, synth
toys as sound sources, the Audiotool framing and his overwhelm with its
paradigm, the DAW-aspect stress with patchbay feeling, Faust for power
users, extracting DAW-as-an-API ideas, game/story presentation with the
found box, sparse documentation with notepad field guides as e-publications
under usernames, provider-not-documentation protocol, visual and pixel
capture, multimodality and sequencable visuals, performative toys,
watch-and-take demonstrations, the desktop/mobile stratum split, XY
parameter recording with provenance and visual replay, write/touch/latch
as a discovered toggle defaulting to touch, and the name euthymia with its
meaning: the human default affect should be curiosity and intrigue.

evening amendment (2026-12-12 ~20:13-20:21 cst, same side chat): oz
decided the box is just the box and deferred euthymia's scope as not a
real blocker; wanted a specific drum toy (pads driving a percussive
companion, synthesized primary with the sampled face discovered through
effort); specified the piano gadget (all white keys, unlabeled, scale
selector as graphical tone patterns, keys stretching/shrinking, root
indicated, no piano roll); made the sampler its own brought tool (a
Tascam-like field recorder, resampling the box included, sample
manipulation living in the instruments); moved the notepad to brought
tools with meta instruments left as an open door.

late amendment (2026-12-12 20:48 - 2026-12-13 02:26 cst, same side chat,
working the spec's open questions in order): oz locked the founding
contents as a set; chose scene grid first with the timeline capturing the
performance as home base; ranked the computational layer generation,
live-coding, abstraction, arrangement; and approved the
first-sixty-seconds sketch. the visual toy's equality and identity were
opened next and were still open when this amendment was captured.

afternoon amendment (2026-12-13 13:02-14:07 cst, same side chat): oz
answered the visual equality question "both" — equal material and
accompaniment — and decided field-guide publishing is public under
username with a community board of ~250-character microsocial updates
(@username/entry links with context) as the user-generated, non-feed
discovery surface. implementation slice was opened next.

slice amendment (2026-12-15 23:51 cst, same side chat): oz chose slice 1
as the substrate + DSL core with gadgets after, over tacitus's lean of
the first sixty seconds playable end to end. build authorization itself
has not been given; this amendment captures the slice decision only.

tacitus's contributions, marked as proposals where oz did not adopt them,
include the isomorphic-core/programmatic-shell architecture, override and
freeze handling, the toy contract and taxonomy, XY space types, timeline
home base and matrix patchbay, the DAW-as-an-API extraction list, the
three-language strata, story-never-locks and thin-story guardrails,
executable field-guide anchors and e-publication mechanics, retrospective
capture, the quality ladder, and the euthymia design test.

## 15. slice 1 build record

build authorized by oz 2026-12-15 ~23:53 cst: "build it. use the dsl
builder thing we made if possible." built the same night, javascript
(node), in this repo. feature list captured first in docs/slice-1.md
(tdd intake), tests landed red before implementation.

what was built:

- substrate (src/substrate.mjs): layered clock (musical/grid/micro,
  quantum explicit), signals with events-vs-curves as interpretation,
  typed-port graph (audio/control/visual; instrument/effect as role;
  feedback requires explicit delay), scenes/tracks/clips with visual
  clip modes authored/accompanying, transaction log with undo/redo,
  parameter recording storing values + provenance and refusing
  controller positions, timeline capture precipitating scene launches
  into segments + resolved events, reference-vs-embed definitions.
  the extraction list remains tacitus's proposal (section 8); oz
  authorized building slice 1 after that scope was stated to him.
- generation (src/generate.mjs), first in oz's ranking: euclidean and
  seeded-probability generators, rotate/invert/thin transforms, pure
  and deterministic; generated clips carry provenance, override deltas
  survive regeneration, freeze bakes to literal and severs the link.
- dsl core (src/dsl.mjs): line-based score DSL, isomorphic core plus
  program shell (gen/then/def/use/override/param/launch), parse/print
  round-trip identity on canonical text, teaching errors. abstraction
  third: def/use with slot overrides. arrangement fourth: launch lines
  plus substrate timeline capture.
- live-coding (src/live.mjs), second in the ranking: transport in bars;
  queued program edits apply at the next bar boundary, never mid-bar,
  logged with the bar they landed on. proven by tests, no ui.
- bacchus-nauer was used, as oz asked: the score DSL vocabulary is one
  declaration (declarations/euthymia.json, 5 prims, 15 slots, hash
  048ba3685dccff48) generated by the go core (go 1.27.5 at
  ~/workspace/tools/go1.27.5) into generated/euthymia/ (driver tables,
  cheat sheet, llm prompt, vscode grammar/snippets, registry); drift
  check passes; the generic js driver runtime is vendored at
  vendor/bacchus-driver.mjs and provides diagnostics/continuations over
  the generated tables; the dsl parser validates generator/transform
  vocabulary against those tables rather than a hand-copied list.
  scripts/regen.sh regenerates everything; a test tripwires the
  declaration hash.
- disposable proof harness (tools/proof.mjs, tacitus's mitigation for
  substrate-first): renders a generated pattern to wav and prints
  scheduled events. explicitly not a gadget face.

proof level: node --test suite, 29 tests, all passing, in tests/
(substrate, generate, dsl, live, bacchus). proof harness run: 4 bars,
68 events, 8s wav rendered. no browser check (no faces), no device
check owed yet, nothing deployed and nothing live.

honest gaps: no gadgets, box, story, field guides, board, or faust —
all later slices. the dsl is line-based and deliberately small; no
variables/functions/conditionals in the program layer yet beyond
generators, transforms, and defs. editor services run but are only
smoke-tested, not fixture-verified against the go reference the way
bacchus-nauer's own corpus is. timeline capture resolves clips per bar
but does not yet model clip length differing from the bar, swing, or
micro-timing offsets. graph exists as substrate validation only; no
audio rendering path consumes it. next slice candidates: first gadget
faces over this substrate (xy pad + sequencer, per the approved first
sixty seconds), program-layer variables/conditionals, or the notepad
anchor model.

## 16. slice 2 build record

slice 2 chosen by oz 2026-12-16 ~00:36 cst: first gadget faces (xy pad
+ nanoloop-like sequencer), over program-layer variables/conditionals.
feature list captured first in docs/slice-2.md (tdd intake), face-logic
tests landed red before implementation.

what was built:

- face logic (src/faces.mjs, pure, node-tested): xy binding (founding
  binding x=cutoff log, y=resonance, tacitus proposal) with inverse map
  for the ghost; xy recording per section 10 — parameter values +
  provenance (source xy-pad, binding snapshot), never pad positions,
  write/touch/latch defaulting to touch, latch releasing on loop return;
  ghost playback inverting current recorded values through the stored
  snapshot; sequencer tap/drag editing where generated-clip edits land
  as override deltas that survive regeneration; scene launch merging
  consecutive launches into the timeline fossil; opening state machine
  (wandering -> box -> lid -> xy-awake -> ticking -> grid) with
  dump-the-box-out skip reaching the grid from every state. the dsl
  print/parse learned the binding-snapshot shape
  (binding x=cutoff:200..8000:log y=resonance:0.5..20:lin) round-trip.
- web face (index.html + web/): phone-first, one gadget full-screen with
  minimal substrate chrome, system font stack only, lowercase, shapes
  over labels on front panels, exact names on back-panel rows,
  under-development pill fixed bottom-right. thin first-sixty-seconds
  opening as approved: wandering with brought tools present, find the
  box, lid opens, xy awake first with the sequencer ticking behind it,
  scene grid one tap away, skip always available. scene grid home base
  with clip mini-patterns, compartment teasers (drum compartment ajar),
  timeline fossil strip precipitating from launches. xy pad:
  multitouch pointer surface, tone bends under thumb, ghost point +
  trail on playback, write/touch/latch toggle. sequencer: 4x4 grid,
  playhead, tap toggle, drag pitch/velocity, generator scrub, freeze,
  provenance shape (◆ generated / ◇ literal, overridden steps marked).
  dsl view read-only, live-updating representation of what is visually
  present. web audio: lookahead scheduler, one shared filter voice the
  pad bends, audio starts on first gesture.
- preview deployment (never prod): onboarded via deploy driver
  new-project (registry entry, cloudzy vhost, switch set to preview),
  preview-host label allowlist gained euthymia, driver preview deploy
  token-verified live at euthymia.preview.casuconsulto.click. canonical
  host reserved, not live; prod flip remains oz's call.

proof level: node --test 38/38 (29 slice-1 + 9 face-logic). preview
deploy token observed live. browser verification at phone width (390x844, headless chromium, local serve of the exact preview deploy set; preview itself curl-verified 200 + token): opening walks to xy awake and playing, audio context running, xy drag records cutoff+resonance points with provenance and no positions, sequencer tap toggles with override delta, playhead moves, fossil precipitates, scene launch switches, dsl view shows touch edits, no console errors, no page scroll. owed device check: oz's
phone is decisive for touch feel, audio latency, and whether the
opening reads as curiosity rather than instructions.

honest gaps: no piano/drum/visual gadgets, recorder, notepad, faust,
accounts, guides, or board — later slices. xy recording captures only
while the transport plays (performative first; retrospective ring
buffer from section 7 not built). one founding binding only; binding
choice/patchbay is not a face yet. sequencer edits one clip per track;
scene grid launches whole scenes, no per-clip launch or stop. dsl view
is read-only; text editing is desktop work. no persistence across
reloads. next slice candidates: drum pads + percussive companion (the
ajar compartment), program-layer variables/conditionals, notepad
anchor model, or persistence + shareable box state.

## 17. slice 3 build record

slice 3 chosen by oz 2026-12-16 ~01:22 cst: drum pads + percussive
companion, over persistence/shareable state. feature list captured
first in docs/slice-3.md (tdd intake), drum-logic tests red before
implementation.

what was built:

- drum logic (src/drums.mjs, pure, node-tested): eight voices (kick,
  snare, clap, hat, open hat, tom, rim, shaker) with per-voice
  parameter space (pitch/decay/tone/trim); companion as source gadget,
  synthesized primary, sampled face undiscovered until fed a recording
  of your own (tacitus's effort gloss built on, still unratified in
  detail); pads as controller pointed at any trigger-speaking target,
  sequencer driving the companion without pads — the seam proven in
  tests, ui wires the pre-wired default; velocity from pressure with
  position-in-pad fallback; hits recorded into drum clips as triggers
  + provenance, never pad state; quantize toggle (micro-timing kept
  when off); drum clips resolve to steps for minis, launch with
  scenes, fossilize with voice named; xy pad rebindable to companion
  tone/decay.
- web face: 2x4 pads, multitouch, light on hit and playback, shapes
  over labels (exact voice names back-panel), synthesized percussive
  voices in web audio (pitch-swept kick/tom, filtered-noise
  snare/clap/hat/shaker, rim click), drum track seeded in both
  scenes, scene-grid drum compartment open and leading to the pads.
  feed paths: mic capture, resample the box output, file picker +
  drag-and-drop — any reveals the sampled face; sampled voice plays
  with trim/pitch/tone. xy target toggle pulse/drums.
- dsl: voice/hit lines print and parse round-trip (buffers do not
  serialize; sample name + source do). bacchus declaration grew
  voice/hit keywords + voices catalog (version 0.2), artifacts
  regenerated, drift check green.
- preview deployment via driver, token-verified live at
  euthymia.preview.casuconsulto.click; canonical still reserved, prod
  flip oz's. the slice-2 deploy-budget registry commit (73ffaa8),
  previously local-only, pushed via https and verified.

proof level: node --test 46/46 (38 + 8 drum). browser verification
390x844 headless chromium, local serve of the deploy set (preview
curl/token-verified; vm proxy blocks direct preview fetch): skip to
grid, compartment opens drums, 8 pads, audio running, center+corner
taps record two hits with provenance and no pad state, playback
lights five voices, fossil precipitates, synthesized wav file-drop
reveals sampled face ("the companion was listening"), fake-device
mic take adopts, xy drums target bends tone/decay, dsl view shows
drum/voice/sample lines, drum minis in both scenes, zero console
errors, no page scroll. owed device check: oz's phone for pad feel,
velocity honesty, latency, and whether the synth kit is appreciable.

honest gaps: no field recorder (sample custody/library later;
buffers in memory only, gone on reload), no persistence, no patchbay
face (seam in code only), xy-to-drums bends live but does not record
parameter fossils yet, drum clip editing is pads + clear (no per-hit
editorial face), one kit. next slice candidates: piano gadget,
visual toy, notepad anchor model, persistence + shareable box state,
program-layer variables/conditionals.

## 18. slice 4 build record (2026-12-16/17)

oz chose persistence + shareable box state over the piano gadget
(2026-12-16 ~23:59 cst). built:

- `src/persist.mjs` (pure, node-tested): versioned envelope
  (`euthymia-box` v1: project + ui + samples; history/functions do
  not serialize), deserialize with v0 bare-project migration and
  teaching errors for corrupt/future payloads, companion revived as
  a trigger speaker, sample stripping for links that names what was
  dropped, share encode/decode (deflate-raw when offered, base64url,
  `#box=v1z.…` fragment only — never sent to a server), url budget
  8000 chars with size honesty.
- web shell: autosave to indexeddb (debounced mutation check +
  hide/unload; previous box kept as last-good backup; quota/no-idb
  degrades to localstorage without buffers and the note names the
  missing samples — never silent loss). sampled-voice audio persists
  as wav (10s custody cap) and re-decodes on load. returning users
  land in their box; opening replayable (wander again); start fresh
  backs up then clears. share panel on the dsl view: copy share
  link, export box file (samples included), import box (picker +
  drag-and-drop), copy/import dsl text. fork semantics (tacitus
  proposal, built): shared link or import over a saved box asks
  first; previous box backed up, not destroyed. state local-only,
  no accounts, nothing uploaded.

proof level: node --test 50/50 (46 + 4 persist). browser 390x844
headless chromium, local serve of the deploy set: skip opening,
toggle step into override, play + pad hit recorded, feed synthesized
wav (sampled face revealed), save, reload — opening gone, view/
overrides/hits/launches intact, sampled voice buffer restored from
indexeddb; share link (1294 chars, note names the snare sample not
riding) opened in a fresh context with same overrides/hits and the
sample named but bufferless; fork prompt shown over an existing
saved box, keep-mine preserved tempo; no page scroll. only console
errors were favicon 404s, fixed with an inline icon. preview deploy
via driver, token-verified. owed device check: oz's phone.

honest gaps: no accounts/sync (by design), sample custody is
per-box wav in indexeddb (field recorder library later), share
links carry no buffers (files do), one saved box + one backup (no
box shelf), dsl import replaces musical content wholesale. next
slice candidates: piano gadget, visual toy, notepad anchor model,
program-layer variables/conditionals.

## 19. slice 5 build record (2026-12-17)

oz chose the piano gadget over the visual toy (2026-12-17 ~00:14
cst). built:

- `src/piano.mjs` (pure, node-tested): scale catalog as tone sets
  (seven modes, harmonic/melodic minor, major/minor pentatonic,
  blues, whole tone, diminished, chromatic); keyboard geometry per
  oz's decisions (all white keys, unlabeled, stretches/shrinks with
  the scale, root indicated) with tacitus's proposals built in and
  labeled (adjacent key = next scale degree, two octaves + root
  cap, key width signals density, root as landmark notch);
  twelve-dot ring semantics (root at top, filled = available tone;
  drag rotates = transpose, tap a filled dot = mode shift, tap
  empty / long-press filled toggles a custom scale, root tone
  cannot be toggled away); velocity from pressure with key-position
  fallback; notes record as pitches + provenance (scale/root at
  play time) into note clips, never key coordinates; note clips
  project to steps, fossilize with pitch named, edit in the
  sequencer grid; pre-piano boxes gain the gadget on load (default
  scale, empty keys track per scene).
- web face: ♩ compartment + tab; multitouch all-white keyboard,
  glissando by sliding, sustained voice per finger through the
  shared filter (the xy pad bends it), mini-ring constellation
  picker and big ring with drag/tap/long-press gestures, no names
  or numbers on the front panel, exact scale/root/octave on the
  back panel, record + quantize toggles consistent with drums,
  octave shift, clear, keys track seeded in both scenes, playback
  lights the key a pitch lands on.
- dsl: `piano scale <name> root <pc> octave <n> tones <csv>` and
  `clip <name> notes` + `note …` lines round-trip; bacchus
  declaration 0.3 (keywords + scales catalog), regenerated, drift
  check green. scale/root/octave + note clips ride the slice-4
  envelope and share links.

proof level: node --test 59/59 (50 + 9 piano). shell verification
in jsdom against the real web face (headless chromium unavailable
this run: meta-chromium policy-gated, browser download approval
timed out — phone-width layout/screenshot proof owed): skip
opening, ♩ compartment opens, 15 ionian keys / 7 filled ring dots /
3 root notches, mini-rings carry no front-panel text, back panel
names the scale, multitouch two fingers + glissando recorded
pitches with provenance and no coordinates, playback lit keys,
pentatonic 11 keys / chromatic 25 / ionian 15, ring tap mode-shift
to dorian, ring drag transpose, empty-dot custom scale, octave
shift, dsl piano/note lines, keys track editable in the sequencer,
save + deserialize round-trip with scale/root/notes intact, zero
window errors. preview deploy via driver, token-verified, curl 200
with the piano view in the served html. owed device check: oz's
phone for key feel, glissando, ring gestures, and phone-width
layout (six tabs now).

honest gaps: one founding voice, no per-note editorial face beyond
sequencer grid + clear, ring gestures are discoverable only via
the back-panel hint (field-guide territory), no visual toy /
notepad / field recorder yet. next slice candidates: visual toy,
notepad anchor model, program-layer variables/conditionals, field
recorder.

## 20. slice 6 build record (2026-12-17): interface pass

oz, 2026-12-17 ~00:15 cst: "we're definitely going to have to work
on the interface for this and make it easier to use and like more
sensible." chosen ~00:40 cst over the visual toy. his specific
friction points were not yet enumerated; the slice audited first
(`docs/slice-6.md`, tacitus audit) so he can react to findings.

audit findings (against the slice-5 face): six glyph-only tabs
shrunk to 38px at phone width, top of screen, no labels, no spatial
model; scene-grid compartments duplicated two tabs and held two
dead dashed glyphs; capture state scattered (separate drum/piano
record flags, quantize duplicated, xy mode/target only inside xy,
saved status only inside dsl, tempo nowhere — not shown, not
changeable); feedback notes trapped in whichever view owned them;
under-development pill overlapping bottom controls, patched around
per-view in slices 3/4/5; ring dots 30px targets; no focus-visible
style, toggles without aria-pressed, muted contrast ~2.9:1; undo in
the substrate but unreachable in the face. worst finding: the
capture law is the product and its state was not readable at a
glance mid-performance.

built — one shell, three bands (tacitus design, oz to react):
context band (play, scene, 16 step pips, tempo −/+ steppers
60–180 — tempo becomes changeable, an addition, named; one global
record arm; undo; save dot), gadget stage (front panels unchanged;
back panels one grammar: readout left, toggles middle, destructive
right), thumb dock (six compartments, glyph + micro-label, ≥56px,
active named; swipe context band/dock or arrow keys to move).
scene-grid shelf shows all doors plus visual/recorder compartments
named faintly as not yet. toast line carries transient truth from
any view. one record arm and one quantize truth across drums,
piano, xy (legacy per-gadget flags migrate, explicit off wins).
shell undo: snapshot ring fed by the autosave mutation check,
coarse per settled change, honest about it. pill sits above the
dock; per-view padding patches deleted. aria-pressed/selected
synced, focus-visible rings, contrast raised, reduced-motion
respected, ring dots 40px hit discs. no function removed; opening,
persistence, share, fork intact. pure logic in `src/shell.mjs`.

proof level: node --test 64/64 (59 + 5 shell). jsdom shell proof
against the real face, 26 checks: dock doors/labels/selected,
skip-to-grid, shelf doors + named shut compartments, tempo
steppers, step pips, one arm mirrored drums/piano/context, unified
quantize, dock swipe + arrow navigation, playback surviving
switches, scene toast, undo restoring previous state, visible save
degradation without indexeddb, zero window errors. no headless
chromium route this run either (policy-gated slice 5, unchanged);
phone-width layout/screenshot proof still owed alongside oz's
phone check, which is decisive for whether the dock/band split
actually reads sensible in the hand. preview deploy via driver,
token-verified, curl 200 with dock + chrome in served html.
canonical still reserved; prod flip oz's.

honest gaps: undo is coarse (settled-change snapshots, no redo
face); swipe lives on band/dock, not gadget surfaces (deliberate —
gestures there belong to gadgets); tempo steppers only, no tap
tempo; dock labels are english words on doors, a fiction judgment
call oz may reverse. next slice candidates: visual toy, notepad
anchors, field recorder, program-layer variables/conditionals.
questions for oz's friction report: navigation vs controls vs
state legibility — which was actually fighting him; do dock labels
break the found-box fiction or just make doors findable; is one
global arm right, or per-gadget arm with global readout?

## 21. slice 7 build record (2026-12-21): the visual toy

oz said go 2026-12-21 ~19:49 cst. the last founding gadget; the
compartment named shut since slice 6 opens. oz's binding decisions
built: specifically visual toy producing visuals, audio-reactive
and programmatic, sound driving visuals driving sound, visuals
sequencable, visuals BOTH equal compositional material and
performance accompaniment ("both", 2026-12-13), performative
recordable but recording not the intent, scene grid home with
timeline capture, shapes over labels on the front panel with exact
names back-panel/dsl.

built — tacitus proposals labeled where they are proposals:

- `src/visual.mjs` (pure, node-tested): four founding patterns
  (rings/lattice/bloom/shards, shape-distinct so identity never
  rides on color alone — oz is protanomalous); visual clip as plain
  data on a visual-port track, mode authored|accompanying as a
  property of the clip (section 8 gloss); authored = pattern/seed/
  params (density/spin/spread/react) + 16-step cue lane (sequenced
  intensity with provenance), audio reactivity scaled by react;
  accompanying = params generated from the music (analyser bands +
  musical state read from the score: voices, pitch, step), cues
  standing down; fossilize accompaniment into authored cues with
  provenance (gloss); gesture capture records parameter results +
  provenance + binding snapshot, never coordinates, thinned;
  frame plan as bounded seeded draw ops (≤220, deterministic per
  seed, alpha bounded) the canvas executes; brightness cap 0.8 +
  slew 1.4/s (black-to-cap >0.5s, no strobe by construction);
  visual→sound translator (brightness/motion/centroid from the
  frame plan, no pixel readback → shared filter cutoff/resonance,
  one-pole damping, slew-limited, hard-bounded, off by default);
  xy binding x density · y spin; pre-visual boxes gain the gadget
  on load, alpha authored with seed cues, beta accompanying.
- substrate: visual cues project to steps for scene minis
  (accompanying projects its beat pulse); captureTimeline
  fossilizes cues with pattern + mode named.
- web face: ◐ joins the thumb dock (seven doors; recorder the one
  named shut compartment — the brought tools stay shut), canvas 2d
  stage (chosen over webgl for phone perf; audio priority,
  adaptive resolution then frame dropping), analyser tap on
  master, pattern glyphs ○▦✿△ with no front-panel names, cue lane
  (tap toggle, drag intensity, playhead), touch bend surface
  (ephemeral springs back; playing + armed records), back panel
  one grammar (readout pattern·mode·seed, mode toggle,
  record/quantize mirrors of the one arm, visual→sound toggle,
  fossilize when accompanying, clear cues), seed + param sliders
  behind an expandable, visual mini row in scene cards (dots where
  audio minis are bars), xy target gains visual, desktop ≥900px
  widens the box (880px, 16-wide cue lane) instead of zooming the
  phone. scheduler skips visual tracks (seen, not scheduled).
- dsl: `clip <name> mode <authored|accompanying> visual pattern
  <p> seed <n> density <f> spin <f> spread <f> react <f>` + `cue`
  and `vparam` lines round-trip byte-identical; bacchus declaration
  0.4 (keywords visual/cue/vparam, patterns + visual-params
  catalogs), regenerated, drift check green. visual state rides
  the slice-4 envelope and share links; translator toggle persists
  in ui state.

proof level: node --test 82/82 (64 + 18 visual). headless chromium
route opened this slice (playwright-core + local chrome): 390×844
touch + 1280×900 desktop proof against the real face, 23/23 checks,
zero console/page errors — dock seven doors, only recorder shut,
no horizontal overflow at 390 (scrollWidth 390), pattern shapes
without names, back panel naming, frames drawing while playing,
pattern/cue taps landing in the clip, gesture recording density
0.8/spin 0.75 with visual-touch provenance and no coordinates,
translator armed with bounded cutoff, accompanying → fossilize →
16 authored cues, beta accompanying launched with its scene, dsl
visual/cue/vparam lines present, xy visual target bending density,
save + reload keeping pattern and translator state, desktop 880px
box with 16-column cue lane. screenshots at both widths inspected
(390: shards field, cue dots sized by intensity, dock fits;
desktop: rings field, wider stage). preview deploy via driver,
token-verified live at euthymia.preview.casuconsulto.click, pill
stays; canonical reserved, prod flip oz's, nothing prod. owed
device check: oz's phone for canvas feel, gesture bend, translator
audibility, brightness comfort, and whether four patterns is a
canon or a starter set.

honest gaps: translator reads computed frame features, not pixels
(deliberate — no readback stall; a pixel-reading sonifier is a
later translator); one visual track per scene, no layering/stacking
of visual clips; accompanying fossilize samples the score, not the
analyser, so a fossil of a live take approximates it; no video/
image export; pattern params are four sliders, not a shader face
(desktop authoring, later). the founding box is complete — every
found gadget exists; the brought tools (field recorder, notepad)
remain shut compartments. next slice candidates: notepad anchors,
field recorder, program-layer variables/conditionals.
