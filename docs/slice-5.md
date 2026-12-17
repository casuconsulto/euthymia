# slice 5: piano gadget

chosen by oz 2026-12-17 ~00:14 cst over the visual toy. the ♩
compartment opens.

attribution note: oz's binding decisions — no piano-roll gadget
anywhere; a morphing keyboard that adjusts which keys are present so
it snaps to scales; no black keys, all white keys; keys unlabeled;
the scale selector labels scales neither with names nor numbers but
with graphical representations of which of the 12 tones are
available; the piano stretches or shrinks to accommodate the scale;
the root note is indicated. tacitus proposals built on, labeled:
the twelve-dot ring selector (root at top, filled dots are the
available tones, a scale is a constellation/necklace, modes are
rotations of it), drag the ring to transpose, tap a filled dot to
make it root (mode shift), tap an empty dot / long-press a filled
one to toggle a tone into a custom scale, adjacent key is always
the next scale degree so melodic shapes transpose within the scale,
key width itself signals scale density, root indicated by a
landmark notch (geometry, not a label), exact scale/root names live
only on the back panel, in the dsl, and in accessibility labels.

## feature list (tdd intake, captured before code)

piano logic (`src/piano.mjs`, pure, node-tested; dom/audio shell
thin in `web/`):

1. scale catalog as tone sets: the seven modes, harmonic/melodic
   minor, major/minor pentatonic, blues, whole tone, diminished,
   chromatic (the all-twelve ring). a scale is its set of intervals
   from the root; the catalog name is back-panel vocabulary only.
2. keyboard geometry: two octaves of scale degrees plus the root
   cap, all white keys, adjacent key = next degree. pentatonic
   keys are wide, chromatic keys are narrow — the piano stretches
   and shrinks with the scale (oz). root keys carry the landmark.
3. ring selector semantics: twelve dots, root at top, filled =
   available tone. transpose rotates the ring (root moves, shape
   kept); mode shift re-roots on a filled dot (shape rotates, the
   pitch collection is the same necklace); toggling a dot makes a
   custom scale, named again if it lands on a catalog shape. the
   root tone itself cannot be toggled away.
4. velocity from touch: pressure when hardware reports it, else
   where on the key the finger lands (toward the front edge hits
   harder). honest fallback; the position is never recorded.
5. notes record as pitches + provenance into a note clip (never key
   coordinates — the xy/drum recording law generalized, spec
   section 10): step (quantized or micro-timed, same toggle as
   drums), velocity, length, and the scale/root the note was played
   under. playback lights the key the pitch lands on, if that key
   is currently present.
6. sequencer interplay: the keys track is a scene track like the
   others — note clips launch with scenes, precipitate into the
   timeline fossil with pitch named, project to steps for the scene
   minis, and are editable in the sequencer grid (tap toggles a
   note at the current root, drag bends pitch/velocity).
7. persistence + share: scale/root/octave and note clips ride the
   slice-4 envelope; a pre-piano box gains the gadget (empty keys
   track per scene, default scale) on load instead of crashing.
8. dsl face: `piano scale <name> root <pc> octave <n> tones <csv>`
   and `clip <name> notes` + `note <midi> step <n> vel <n> len <n>
   source <src> scale <name> root <pc>` lines round-trip. bacchus
   declaration grows the vocabulary (keywords + scales catalog),
   regenerated, drift check green.

web face (`index.html` + `web/`):

9. multitouch all-white keyboard, glissando by sliding across
   keys, sustained voice per finger through the shared filter (the
   xy pad bends it), octave shift on the back panel, record +
   quantize toggles consistent with drums, clear. scene-grid ♩
   compartment opens it; a tab joins the chrome.
10. front panel speaks shapes: mini-ring constellations to pick a
    scale, the big ring to transpose/mode-shift/customize, no
    names or numbers anywhere on the front. back panel carries
    the exact scale/root/octave words.

## test cases

`tests/piano.test.mjs` under `node --test`, cases named for feature
numbers. red before green. browser verification at 390x844 after
preview deploy: play keys (multitouch + glissando), change scale
(keys stretch/shrink, constellation changes), transpose and
mode-shift on the ring, record notes and watch playback light
keys, reload and find scale + notes intact, zero console errors,
no scroll. oz's phone decisive for key feel and glissando.

## honest scope

one founding voice, no piano roll (oz), no visual toy/notepad/
recorder yet, no per-note editorial face beyond the sequencer grid
and clear. preview only, never prod.
