# Handoff: Element 26 redesign, state at 2026.12.02.4

You are picking up a UI/UX redesign of **Element 26**, a single-file PWA strength-training log.
Read this whole file before touching anything. Then read `docs/HANDOFF-dark-glass.md` (the
house rules for releases and specs), which still applies.

## The project in one paragraph

- `index.html` (~79k lines) is the whole app: one inline `<style>` (the *first* stylesheet,
  which `tests/specs/cssdupe.mjs` polices), then markup, then one huge inline `<script>`.
  Vanilla JS, global state `S`, `render()` redraws `#app`. Tabs: `TAB` = `today | history |
  body | program | research | sync(settings) | workout`.
- `glass/` holds the dark-glass package: `tokens.css` (`--e26-*` tokens), `glass.css`,
  `scene.js` (mounts glass art per screen, keeps the last 3 layers), `glass-motion.js`
  (playback of turning glass clips), `layout.js` (where shapes sit per screen).
- `sw.js` is the service worker: its `VERSION` and precache list.
- `proxy/*.js` are Cloudflare workers (the user deploys them; you cannot).
- The live site is **GitHub Pages served from branch `claude/element26-pdf-importer-timl9t`**:
  <https://ichbleibhier.github.io/ShowcaseE26/>.

## Release rules (do not skip)

1. Bump `APP_VERSION` and `NEWS_FOR` in index.html, and `VERSION` in sw.js. The format is
   `YYYY.MM.DD.N`. Add a plain-English entry at the top of `const NEWS = [`.
2. Every behaviour change gets a spec in `tests/specs/*.mjs` **with a CONTROL check**, which
   proves the check can tell the difference.
3. Run the full suite before release: `node tests/run.js` (~349 specs, ~25 min).
   - **Run it in a separate git worktree** so your edits don't change files under it:
     `git worktree add --detach <dir> <sha>`, then `cd <dir> && node tests/run.js`.
   - **Do not run browser specs in parallel with the full suite.** The container ran out of
     memory once (exit 137).
4. Release order:
   1. Push the working branch `claude/youthful-planck-gmaoa8`.
   2. Fast-forward `main` and `claude/element26-pdf-importer-timl9t` to the tested SHA:
      `git push origin <sha>:refs/heads/main`, and the same for the Pages branch.
   3. Verify: `curl -s https://ichbleibhier.github.io/ShowcaseE26/sw.js | grep VERSION`.
      Pages takes about 1–2 minutes.
5. **Another Claude session also pushes to `main`.** Always `git fetch origin main` first.
   If main moved, `git merge origin/main` into the working branch, resolve conflicts, re-test,
   and then fast-forward. Never force-push.
6. Quick checks while working:
   - **Syntax:** extract the largest `<script>` block to a file and run `node --check`.
   - **CSS guard:** `node tests/specs/cssdupe.mjs`. A class may be defined in only ONE section
     of the stylesheet. Put new rules next to the class's existing rules. Attribute
     selectors are fine anywhere. Use CSS variables to let one section affect another.
7. Never put the model name in commits or code. End commit messages with the attribution
   lines the environment gives you.

## What is live right now (2026.12.02.4, commit 340a1ea on main and the Pages branch)

It was pushed **at the user's request without the full suite**, because the session was
running out of credits. Your first job is below.

### Your first job: make the suite green on what is live

Two specs are known to fail. Both are out-of-date tests, not app bugs:

- **`tests/specs/dgfirst.mjs`:** "main action is the cream pill with the arrow disc".
  - The cause: the button is drawn as `background: linear-gradient(ink) padding-box,
    var(--prism) border-box`, so the computed `backgroundColor` is `rgba(0,0,0,0)`.
  - The fix: assert on `backgroundImage` containing the cream colour and a gradient (the
    prism rim), or on the rendered pixel. Keep the arrow-disc check.
- **`tests/specs/redesign6.mjs`:** section 4 still expects the rejected element cells
  ("radius 6px", "three across").
  - Change it to the current Settings cards: radius 12px, two across, each with `.set-row-i`
    (icon), `.set-row-n` and `.set-row-v`.
  - Also assert that no `.set-row-sym` exists.

Then run the full suite in a worktree. Fix anything else it finds; the merge with the other
session's ad-kit commits has not been suite-tested. Release a `.5` with notes if anything in
the app changes.

## The design as it now stands (the user's decisions, in order)

### Approved audit and proposal

- Proposal artifact: <https://claude.ai/artifact/TxcXNQQio5iBcfqtJLdZcy>
- Before/after review: <https://claude.ai/artifact/BvTDUxXD2cpLbvevaoQLKk>. It shows an older,
  violet state.
- Phases 1–5 shipped across 2026.12.02.1–.3. Summary:
  - Pinch zoom is on.
  - No native `confirm/prompt/alert` (use `askConfirm` / `askText`, which park and restore an
    open sheet).
  - One token source.
  - Instrument Sans everywhere.
  - No mono capitals.
  - Glass only on Today and History (`glassSceneFor`, `GLASS_LIVE_SCREENS`).
  - Compact titles elsewhere.
  - Program renamed **Plan** (the tab key is still `program`).
  - Settings Advanced group: `patch`, `storage`.
  - The workout ⋯ menu (`exMoreHTML`), the hint line with **Why?** (`exHintHTML`), named set
    columns, a docked rest bar with **+30s** and **Skip**, and no start interstitial.
  - History has a Sessions | Records switch (`histSegHTML`).
  - The tab bar is capped to the 600px column.
  - The tour has 10 steps.

### Decisions made after the phases (most recent last; later ones override earlier)

1. **No copper anywhere.** `tests/specs/a11yfloor.mjs` and `redesign6.mjs` enforce this.
   Warnings are lemon (`--warn:#E8C547`, `--warn-rgb`). Push B and arms moved to rose.
2. **Purple is retired** because the user found it looked AI-generated. Blues (cobalt,
   electric, azure), infrared and ice were all shown and **rejected**.
3. **Cards:**
   - The logbook (no boxes) was rejected.
   - The glowing "glass slab" with a gradient edge was rejected as AI-looking.
   - **Current: flat cells.** `--slab` is one flat surface (`--slab-base:#101012`) with a
     1px hairline (`rgba(233,230,225,.13)`), `--slab-r:12px`, no shadow, no gradient, no
     glow. Every former container reads `var(--slab)`.
4. **Settings:**
   - Element-symbol cells ("Tr", "Ws") were **rejected** as not user-friendly.
   - Icon discs with glow were rejected.
   - **Current:** two across, each card has a plain line icon (`.set-row-i`, no disc), the
     full name and the current value. See `setGroupRowHTML`.
5. **Accent:**
   - The token is **cream** (`--acc:#E9E6E1`, `--acc-rgb:233,230,225`, and
     `--e26-accent:#E9E6E1` in `glass/tokens.css`).
   - The accent tints all read `rgba(var(--acc-rgb), …)`, so the accent changes in one place.
   - Today's day pill (`.dg-cy.dg-at i`) is solid accent.
6. **The recognisable signature is the "prism edge"** (`--prism`, the red→gold→cyan→violet
   fringe from the glass sphere in the logo). The user approved it **only as a fine rim** on:
   - `.dg-start` (Start workout);
   - `[data-dg-first] .btn.dgf-go` (the first-screen main action);
   - `nav button.on` (the selected tab);
   - `.seg.hist-seg button.on` (the selected History view).

   The user explicitly said **no rainbow text and no rainbow pills or fills**. Do not spread
   it further without asking.
7. **The splash (opening)** was rebuilt to form the real logo:
   - The logo is the "26" with a glass sphere in the gap. The app icons are
     `icon180v3/192v3/512v3.png`.
   - The SVG numerals (the paths from `<symbol id="e26-mark">`) draw their outline, then fill
     with ink.
   - Then the glass sphere `assets/ui/mark-sphere.webp` settles into the gap. It is cut from
     the user's 880px logo image and placed from the numerals' bounding box: centre 53.7%
     across and 54.1% down, diameter 50.2% of the width. See the boot IIFE after
     `/* ================= BOOT ================= */`.
   - Then a light sweep clipped to `#mkShape`, the name "Element 26", and a single hairline
     loader `.splash-load > i` whose width follows `--p` from `glassWarm`.
   - Minimum 3s, cap 6s.
   - The liquid tube, quote, thrown dumbbell and their sound cues are removed. The tube
     assets were dropped from the sw.js precache.
8. **One-limb sets:**
   - Each per-side exercise opens its own next pair (`pairIsOpen`).
   - The pair is headed "Left leg first, then right" (`.pr-order`).
   - A **Swap sides** button (`data-pairswap`) swaps `st.sides.L/R`, live or in the session
     editor. It is declared `// sides:write`, and the `sideall.mjs` allowance is 10.
   - The **W warm-up toggle is removed** at the user's request. Warm-ups are still
     auto-detected.
9. **History editing:** `renderSessEditor` now also edits the date and time (`#seDate`,
   `#seTime`; keeps the duration and re-sorts `S.sessions`), the minutes (`#seMins`) and the
   plan day (`#seDay`).
10. **Text size:**
    - `applyTextScale()` reads `-apple-system-body` (iOS Dynamic Type, where 17pt = 1) or
      the setting `trainPrefs().textSize` (`auto | 1 | 1.15 | 1.3 | 1.5`). It sets `zoom` on
      `<html>`, capped at 1.6.
    - It counter-zooms `nav`, the glass layer, `.dg-ghero`, Today's hero and `.dg-cycle`
      through `#textScaleStyle`.
    - Today is never scaled, because it is a fixed composition.
    - The control is at Settings › The workout screen › Text size, with named options.
    - **Not verified on a real iPhone.**

## Open items, in priority order

1. Make the suite green (see above), then release `.5`.
2. **The accent is still unresolved for the user.** They like cream plus the prism rim. They
   said the accent should be *recognisable*.
   - Don't apply new colours without showing mocks first.
   - The mock tooling is in the scratchpad audit `capture.mjs`, which uses env `ACC`, `BOLD`
     and `PRISM` with Playwright route interception. If the scratchpad is gone, rebuild it:
     intercept `index.html` and `tokens.css` and swap tokens. Captures need the splash and
     intro to finish first, or a clock install with `runFor`.
3. **Today's hero:** the glass covers the day word because the word is baked into
   `assets/hero-video/hero-today-*.mp4`. A fix needs re-rendering with `tools/glass` and
   FFmpeg 8, which could not be downloaded in the container. The History capsule blockiness
   needs the same re-encode.
4. The research worker change (`proxy/research-worker.js`: `cardOf()` includes `limitations`
   and `participants`) needs the **user to redeploy** the worker.
5. The paused **ad kit** in `ad-kit/`. The other session has been committing to it, so check
   `git log -- ad-kit` before touching it. The original 40-second, 12-screen spec is in the
   earlier conversation; ask the user for it if it isn't in `ad-kit/README.md`.
6. Nice-to-haves found on the way:
   - The `bw+` prefix overlaps the value in the weight box on bodyweight-plus movements.
   - The muscle ring gauges use muted chart colours.

## How the user works

- They give short, typo-heavy messages, are visual, and react to screenshots. **Show
  before/after images** (send them with the file-sending tool) for anything visual. Mock
  options before committing to taste decisions.
- They dislike anything that looks AI-generated: purple, glows, gradient borders, icon
  discs, accent rails (a coloured bar down a card's left edge), rainbow text, emoji as
  icons, and generic card grids.
- They want it premium, recognisable, user-friendly and "satisfying".
- They will say "push it" when they want it live. Otherwise follow the release rules.
