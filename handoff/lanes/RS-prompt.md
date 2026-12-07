# Lane RS: the liquid-glass shapes for every screen (Opus)

Branch: `claude/redesign-shapes` (start from `claude/native-staging`). Lane note: `handoff/lanes/RS.md`.

YOU OWN: `tools/glass/**`; NEW files only in `mobile/assets/hero/` and `assets/heroes/` (never
overwrite or delete an existing asset there; the Today hero assets are untouchable); new folder
`docs/native/redesign/shapes/`; `handoff/lanes/RS.md`. Nothing else (not index.html, not mobile/src).

JOB: design and render the real refractive liquid-glass heads for every screen except Today, in
the same glass family (same material, light and #0a0a0a black) as the Today hero and the existing
History "41" / Plan "ppl." / Rest "rest." renders. The glass must REFRACT the display word or
number behind it (rendered together, like the existing heroes), not be a cut-out pasted on top.

The owner said: "it shouldn't just use the pills for all the liquid shapes it should use other ones
as well and it should be creative". The renderer (`tools/glass/glass3d.py`, `clear.py`,
`render_refraction.py`, `render_all.py`, `assemble.py`; see tools/glass/README.md) already has
capsule, torus, sphere, star/jack, blob, rbox, x and linked tori. Add new signed-distance shapes
where an idea needs one (drop, twisted ring/Möbius, rounded cube, lens/disc, coil, weight plate,
dumbbell, knot, stacked rings, merged blob...). Screens and starting ideas (yours to improve):
* Workout ("18:42" running clock / exercise name): e.g. a weight plate or dumbbell.
* Rest ("rest." / the countdown): a slow droplet or hourglass.
* Finished ("a." / the grade): a shape that changes with the grade (A, B, C, D variants).
* Body ("body."): an organic merged blob.
* Research ("research."): a lens over the word.
* Settings ("settings."): interlocking rings.
* Records ("records." or the record number): a star or crystal.
* Session detail (the session's grade/day word): its own shape.
* Welcome / onboarding ("element 26." or "hello."): several shapes meeting.
* History ("41") and Plan ("ppl.") may keep their renders or be rebaked if you can do better.
Vary counts (one, two, a scatter), sizes, angles, tints (clear, amber, cool) and overlap. No two
screens share a shape and layout. Display words: Inter Display 800, lowercase, full stop, tracking
about -0.065em, cream #ebe6dc (Inter is OFL: you may download it from the official rsms/inter
release and keep the licence in tools/glass/; if you cannot download, report it and use the closest
available heavy sans for the contact sheet only).

PHASE 1 (do this FIRST, then STOP): a CONTACT SHEET. For each screen render 2 options (stills,
390 px wide phone-head crop, e.g. 390x420, at 2x), labelled with screen and option letter. Combine
into `docs/native/redesign/shapes/contact-1.png` (and -2 if needed), plus each still separately.
Write in RS.md a one-line description per option. Commit, push, and END YOUR TURN with a short
message saying the contact sheet is ready. The lead shows it to the owner and will message you with
the picks or changes. Do NOT render loops before that message.

PHASE 2 (after the lead's message): render the chosen heads: stills (webp, 3x for the phone, the
web's size for assets/heroes) and slow seamless loops (mp4, H.264, small: aim under ~1.5 MB each,
same encoding approach as the existing hero mp4s), one per screen and per state that matters
(finished per grade). Name them `hero-<screen>[-<state>].{webp,mp4}` with names not already used.
The heads are composed on #0a0a0a with the word baked in, like the existing heroes. Record in RS.md for each asset: the baked word/number,
the pixel size, where the word sits (so the app can place live text if the number is dynamic: for
DYNAMIC numbers (history count, workout clock, rest countdown, finished grade) prefer rendering the
glass shape on black WITHOUT the text plus a refraction-safe composition note, OR several baked
variants; explain your choice and why it still refracts). Push after every screen. Hand the final
file list to the lead in RS.md (a table: file, screen, state, size, word, notes).

Install python deps if missing: `pip install numpy scipy "pillow>=11.3"`; ffmpeg via apt if
missing. All free; no paid services.
