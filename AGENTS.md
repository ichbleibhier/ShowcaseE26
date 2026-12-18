# Element 26 (E26): start here

This file is read automatically by AI coding tools: Codex / ChatGPT read `AGENTS.md`, Claude reads
`CLAUDE.md`, which loads this file. It is the one place that explains the whole project, so nobody has
to explain it again in a prompt.

**Read next:** `CONTEXT.md`, which is generated from the code and holds the current numbers (versions,
switches, test counts, screens, latest owner decision, an index of every doc). Then
`git log --oneline -20`: commit messages in this repo are written as plain explanations of what changed
and why, and they are the most recent record there is.

## Keeping this file current (every AI that works here must do this)

- `CONTEXT.md` is rebuilt by `node tools/context/build-context.mjs`. The git pre-commit hook in
  `.githooks/` runs it on every commit and adds the result to the commit. Turn the hook on once per
  clone with `git config core.hooksPath .githooks` (Claude sessions do this by themselves through
  `.claude/settings.json`). Never edit `CONTEXT.md` by hand.
- `AGENTS.md` (this file) is written by hand. **In the same commit as your change**, update the section
  here that your change makes wrong: a new screen, feature, folder, switch, rule, command, workflow,
  release step, or an owner decision that changes how work is done. If nothing here became wrong, leave
  it alone. Keep it short: facts and pointers, not a diary. The diary is the commit log.
- A new owner answer goes into `docs/native/OWNER-DECISIONS.md` (numbered, in their own words).
- `node tools/context/build-context.mjs --check` exits 1 if `CONTEXT.md` is stale.

## What the app is

Element 26 is a strength-training app: it builds a training plan, runs the workout (gym mode, rest
timer, plate maths, belt weights for bodyweight lifts), logs sets, tracks records, body recovery and
weekly volume, adapts the schedule when workouts are missed, offers a Ramp-Back after a break, and
shows training research. It is in **beta**, close to its first store release.

There are two apps that share one set of rules: the web app and the iPhone app.

## Repo map: where everything is

Every top-level folder but `sound/` (its test expects only the sound files) has a `README.md`: what it
is, whether the live app loads it, where to start.
**Paths of anything the app, a test or a tool loads are fixed: never move them.** Moving a doc is
fine only after `git grep <path>` shows nothing in code names it. Never delete files.

**The product (loaded or deployed; paths are fixed)**
| Where | What |
|---|---|
| `index.html`, `sw.js`, `manifest.webmanifest`, `icon*.png` | The web app: ONE file of 80k+ lines, its service worker (stale-while-revalidate), install manifest, icons. GitHub Pages serves them from `main`. |
| `glass/`, `assets/`, `sound/`, `fe/` | What the web app loads: glass system, art, sounds, Fe (built, switched off: `FE_SHIPPED`). |
| `mobile/` | iPhone app: Expo + React Native + Expo Router, TypeScript. Routes `mobile/src/app/`, logic `mobile/src/lib/`, UI `mobile/src/ui/`, state `mobile/src/state/`. Read `mobile/AGENTS.md` first. |
| `packages/core/` | Shared rules. `src/engine.generated.js` is GENERATED from `index.html` by `tools/native/extract-engine.mjs` (its `ROOTS` and `CONSTANTS`). Never hand-edit it. |
| `proxy/` + `wrangler*.toml` | Cloudflare Workers: `accountworker.js` (accounts, sync, coach shares, reports, reminders), `gemini-worker.js` (AI plan reader; Cloudflare builds it from `wrangler.toml` on `main`), `research-worker.js`, `cobalt-worker.js` (the owner's Telegram messenger). |

**Checks and tools**
| Where | What |
|---|---|
| `tests/` | Web suite: `tests/specs/*.mjs` drive the real `index.html` in Chromium (`node tests/run.js`); `fixtures/`, `sim/` (simulations and screenshot runs), `tools/`. |
| `mobile/__tests__/` | Phone tests (jest). |
| `packages/core/test/` | Engine parity tests. |
| `tools/` | Generators and helpers; `tools/README.md` lists each. |
| `.githooks/`, `.claude/`, `.github/workflows/` | Keep `CONTEXT.md` current; Claude session start; read-only CI check. |

**Written material**
| Where | What |
|---|---|
| `AGENTS.md`, `CONTEXT.md` | This brief, and the generated facts. |
| `docs/` | Current docs, formats, science, design work; `docs/README.md` is the index. |
| `docs/native/OWNER-DECISIONS.md` | Every owner decision, in their words. |
| `store/` | App Store listing, privacy policy, terms (has `[OWNER TO FILL]` placeholders). |
| `docs/history/`, `handoff/` | Finished, dated material: old audits and handoffs, and the 7-10 Dec lead/lane logs. Explains why; never the current state. |
| `design/`, `review/`, `ad-kit/` | Early design explorations, the local review center, the ad kit generator. Not part of the app. |

**Where to look for...**
- A rule or calculation (plans, progression, volume, schedule, units): `index.html`, then `ROOTS` in
  `tools/native/extract-engine.mjs` to see whether the phone uses it.
- A phone screen: `mobile/src/app/` (routes) and `mobile/src/ui/<area>/`.
- What the owner decided and why: `docs/native/OWNER-DECISIONS.md`, then `git log`.
- What is left to do: `docs/open-work.md`, `docs/native/FEATURE-GAPS.md`.

**Searching:** `.ignore` keeps generated copies (`engine.generated.js`, `*.generated.ts`), lockfiles
and big data dumps out of ripgrep-based searches, so a search lands on the source. Search them
explicitly by path, or with `rg -uu`, when you need them. Searching `index.html` is normal: it
holds most of the logic.

Web tabs: Today, Plan, History, Body, Research (+ Settings, workout/gym mode, finished, records).
Phone screens are listed in `CONTEXT.md`.

## How shared logic changes

1. Change the function in `index.html` (the web app is the source of truth for rules).
2. If the phone needs it, add it to `ROOTS` in `tools/native/extract-engine.mjs`.
3. Run `node tools/native/extract-engine.mjs` to regenerate the engine, then `--check`.
4. Use it from `mobile/` through `@element26/core`.

## Checks (the "full gate")

Run on the exact commit, in a clean checkout, before anything is released:

```
git fetch --unshallow                 # some specs read old commits; a shallow clone fails them
(cd mobile && npm ci) && (cd packages/core && npm ci)
node tests/run.js                     # web suite in real Chromium, network blocked. 30+ minutes.
cd mobile && npx jest && npx tsc --noEmit
node tools/native/extract-engine.mjs --check
```

One web spec: `node tests/run.js <name> [<name>...]`. Load-sensitive specs (redesign5, specui, altadd)
can fail under load: rerun them alone before calling them broken. Details: `tests/README.md`.

## Versions and releases

- Web: `APP_VERSION` and `NEWS_FOR` in `index.html` and `VERSION` in `sw.js` are the same string,
  `YYYY.MM.DD.N`. Add a `NEWS` entry (What's New) for each release. `APP_STAGE` = "beta" is shown next
  to it. Rules: `docs/versioning.md`.
- Phone: `version` in `mobile/app.json` (plain numbers, shown as "v0.9.x beta"). `buildNumber` /
  `versionCode` count store submissions and stay at 1 until there is one. 1.0.0 is the owner's call.
- Release procedure, branches and rollback: `handoff/NEW-LEAD-PROMPT.md` section 2. Check the branch
  state with `git ls-remote --heads origin` first; the handoff docs are dated and branch tips move.
- Store and TestFlight: `docs/native/APP-STORE-GUIDE.md`.

## Reaching the owner: Cobalt

Cobalt is the owner's messenger: a Telegram bot that texts them, adds a voice note in a deep, calm
voice, and takes their reply back, typed or spoken (owner decision #34; free). Setup:
`docs/cobalt/SETUP.md`. Server: `proxy/cobalt-worker.js`. Test: `tests/specs/cobalt.mjs`.

```
node tools/cobalt/cobalt.mjs ask "Can the new History page go live today?" --wait 30
node tools/cobalt/cobalt.mjs say "Release 2026.12.19.1 is live. Nothing needs you."
node tools/cobalt/cobalt.mjs unread         # owner messages not read yet; marks them read
node tools/cobalt/cobalt.mjs inbox          # everything the owner wrote in the last 72 hours
node tools/cobalt/cobalt.mjs answer <id>
```

- Message the owner when you are blocked on a decision that is theirs (a release, anything paid,
  a test assertion change, a design pick), when something is broken for users, or when work they
  are waiting for is done. Not for things you can decide, and not for progress chatter.
- One question per message, in plain short sentences, with your recommendation. Add `--urgent`
  only when users are affected right now.
- The owner can text Cobalt at any time, not only to answer a question. **At the start of every
  session run `unread`** and act on what it shows (Claude sessions get this automatically from
  `.claude/settings.json`). `unread` shows each message once across all sessions, so if you are one
  of several sessions, use `inbox` to see what others were shown. Owner messages count as owner
  decisions: record them in `docs/native/OWNER-DECISIONS.md` in their words. Nothing wakes a session
  when a message arrives: it is read at the next session start, or by `ask --wait`.
- Never send secrets, user data or user report text through Cobalt.
- Not set up yet if `tools/cobalt/url.txt` is missing (`CONTEXT.md` says which). Then ask in the
  conversation instead. In a Claude cloud session the key arrives through the environment's saved
  network secret; never ask for it in chat.

## Binding rules from the owner (never break these)

- Never deploy, release, push to `main` (every push to `main` publishes the live website through
  GitHub Pages, seen 18 Dec 2026; older handoff docs name `claude/element26-pdf-importer-timl9t` as
  the live branch), or start anything paid (Apple membership, EAS builds, paid APIs, purchases) without the owner's
  explicit yes in this conversation.
- Never modify real user data; no destructive data changes; never expose secrets; never ask for the
  `ADMIN_TOKEN` in chat; never silently change what a metric means.
- Never claim something is tested unless you ran it and saw it pass.
- Never edit an existing test assertion unless the owner approved that exact change; log it old -> new
  in `docs/native/OWNER-DECISIONS.md`. Adding new tests is fine.
- Never `git add -A`; never commit `node_modules`, `ios/`, `android/`, signing files or credentials.
- No AI model names in commits, code or docs.
- The Today page stays as it is (locked by `mobile/__tests__/herolock.test.ts` and `tests/specs/webredesign.mjs` section 1).
- The owner is not a developer. Talk to them in plain short sentences, one question at a time, only when
  the decision is theirs. Send labelled before/after screenshots for anything visible and say honestly
  how much changed.

## The design (binding): "Editorial + liquid shapes"

Every screen except Today: flat `#0a0a0a` background; cream ink `#ebe6dc` / `#bdb7ac` / `#8c877e`;
hairlines `#262421`; green `#9fd8b8` only for done and new best; heavy lowercase display words ending in
a full stop (Inter Display 800, -0.065em); big tabular numbers; Instrument Sans body; hairline rows, not a
card per item; one cream primary button per screen; sentence case; plain real copy (checked by
`tools/copy/tells.mjs`); one real refractive glass shape per screen. It must not look AI-made. Gym mode
is the only workout view. Reference: `docs/native/redesign/editorial/`.

## Where things are explained

- Every owner decision, verbatim: `docs/native/OWNER-DECISIONS.md`
- Work still to do: `docs/open-work.md`, `docs/native/FEATURE-GAPS.md`
- How the phone uses the engine: `docs/native/ENGINE-API.md`
- Server security: `docs/native/SERVER-SECURITY.md`; workers: `proxy/README.md`
- Data formats: `docs/workout-export-format.md`, `docs/patch-format.md`, `docs/plan-patches-spec.md`
- Training science behind volume and progression: `docs/volume-science.md`, `docs/volume-model-summary.md`
- History (dated, finished): `docs/history/`; the 7-10 Dec lead/lane logs: `handoff/` (start with `handoff/README.md`)
- Running the phone app on Windows for the owner: `START_HERE.bat`, `docs/native/IPHONE-PREVIEW.md`
