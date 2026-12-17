# slice 4: persistence + shareable box state

chosen by oz 2026-12-16 ~23:59 cst over the piano gadget. the box
remembers, and a song can be handed to someone.

attribution note: oz's binding decisions — persistence and shareable
box state as this slice; state local-only by default (no server, no
accounts, shared links carry state in the url fragment only). tacitus
proposal built on, labeled: a song is handing someone a box — export
is the box itself, import opens a copy, a shared link never clobbers
the recipient's own saved box without asking (fork semantics).

## feature list (tdd intake, captured before code)

persistence logic (`src/persist.mjs`, pure, node-tested; storage shell
thin in `web/`):

1. versioned envelope: `serializeBox(project, ui, samples)` produces
   `{ kind: 'euthymia-box', version: 1, savedAt, project, ui, samples }`
   — scenes/clips/steps/overrides/generator params, drum hits/voices,
   xy parameter fossils + provenance, launches/fossil, tempo/ground,
   companion params + sampled-face state, ui state (scene, view,
   opening progress, toggles). history and functions do not serialize.
   `deserializeBox` validates and returns plain state; round-trip is
   identity on the musical content.
2. migration + corrupt recovery: a v0 payload (bare project, no
   envelope) migrates forward; unknown future versions and corrupt
   payloads throw teaching errors, never crash the shell — the shell
   keeps last-good and says what happened.
3. sample custody: sampled-voice audio persists as wav data in the
   envelope (`samples: { voice: { name, source, wav } }`, base64),
   stored in indexeddb in the shell. quota failure degrades visibly
   (note in the ui), never silently: state without buffers is kept
   and the missing sample is named.
4. share link: `encodeShare`/`decodeShare` — envelope json, deflate
   when the platform offers it, base64url, carried in the url
   fragment (`#box=…`, never sent to a server). size honesty:
   `shareSize` reports encoded length; over the url budget the shell
   says so and offers the file instead. sample buffers do not ride
   in links (named in the note); they ride in files.
5. file export/import: the envelope as a `.euthymia.json` file,
   samples included; import via picker and drag-and-drop (standing
   rule). dsl text export/import too — the text is the box, readable
   (isomorphism); importing dsl replaces musical content, samples
   named in text but bufferless stay synth until fed.
6. fork semantics: opening a shared link or importing over an
   existing saved box asks first; shared state loads as a copy and
   only becomes the saved box when the recipient keeps playing it
   (autosave then owns it) — their previous box is backed up, not
   destroyed.

web shell (`index.html` + `web/`):

7. autosave: debounced save on mutation + on hide/unload; returning
   user lands in their box (no re-wandering), opening replayable
   from the share panel. save status note is honest (saved / too
   big for this browser / samples kept separately).
8. share panel on the dsl view back panel: copy share link, export
   file, import file (picker + drop anywhere on the panel), copy
   dsl, import dsl (paste), wander again, start fresh (with the
   previous box backed up). shapes over labels where possible,
   exact words on the back panel.

## test cases

`tests/persist.test.mjs` under `node --test`, cases named for feature
numbers. red before green. browser verification at 390x844 after
preview deploy: make edits (step toggle, drum hit, feed a sample),
reload, state intact including sampled voice; share link opened in a
fresh context loads the same box; fork prompt when a saved box
exists; zero console errors, no scroll. oz's phone decisive.

## honest scope

no accounts, no server sync, no field recorder custody/library, no
piano/visual/notepad. preview only, never prod.
