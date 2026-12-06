# Element 26 native app: assessment, architecture, costs and plan

Branch `claude/native-mobile`, started from `claude/magical-clarke-exdk0l` on 6 Dec 2026.
`main` is untouched. Nothing has been built in the cloud, uploaded, purchased or published.

## 1. Where it stands (6 Dec 2026)

| | State | How it was checked |
|---|---|---|
| Shared core (`packages/core`) | Built | 13 parity tests run the web app's own functions, loaded out of `index.html`, against the port on the real fixtures. Two deliberate breaks were caught. |
| Native app (`mobile/`) | Foundation and five screens built | `tsc` clean. 19 Jest tests drive the real routes, state, storage and sync with the network and native modules stubbed. Deliberate breaks were caught. |
| Bundles | iOS and Android JavaScript bundles build | `expo export --platform ios` (2.8 MB Hermes bytecode) and `--platform android` (2.7 MB), both on Linux. |
| Web reads native data | Yes | `tests/specs/nativesession.mjs` (in the `REQUIRED` list) loads the native app's own output into the real web app: 9 checks, including a control. |
| On an iPhone | **Not tested** | No device or simulator is available here. Nothing in this document claims device behaviour. |
| On Android | **Not tested** | As above. |
| Cloud builds (EAS) | **Not run** | Needs your Expo login and, for iPhone, your Apple account. See section 8. |

## 2. What the web app is (discovery)

* **One file.** `index.html` has about 79,300 lines and about 2,080 top-level functions. One global state object `S` is kept in `localStorage` (`e26.state`, namespaced per account). `render()` redraws `#app`. There are tabs for Today, Workout, Plan (`program`), History, Body, Research (Lab), Settings (`sync`), plus read, saved and share views.
* **Backend: Cloudflare Workers, free tier.**
  * `proxy/accountworker.js`: accounts are an ID (`E26-XXXX-XXXX`) plus a 32-hex key, with **no email and no password**. Each account holds one data blob. The Worker also handles share links, web push and reports.
  * `proxy/gemini-worker.js`: the plan reader. The model key stays server-side.
  * `proxy/research-worker.js`.
* **Optional GitHub sync.** A private gist or repo, using a personal token kept on the device.
* **The liquid identity.** Pre-rendered glass clips and posters (`assets/hero-video`, `assets/heroes`), plus a live WebGL engine (`glass/glass3d.js`).
  * Owner decisions D-017 and D-020: Today, a rest day, Plan, Research and Body keep the original pre-rendered glass.
  * Everywhere else, live glass uses the X-match look.

## 3. Architecture (recommended and built)

**Expo SDK 58 (React Native 0.88, React 19.3), TypeScript, Expo Router, EAS Build and Submit.** This is chosen for working from Windows without a Mac:

* EAS builds and signs iOS apps in the cloud, and EAS Submit uploads to TestFlight.
* The development client runs on your own iPhone, connected to the dev server on your PC.

These were checked against the installed packages, not from memory:

* **iOS minimum is 15.1.** This meets Apple's announced iOS 15 minimum for 2027.
* **Android targets API 36.** This meets Google Play's rule from 31 Aug 2026.

**Rejected options:**

* **A WebView or Capacitor wrapper.** The brief rules it out, and App Review guideline 4.2 rejects thin wrappers.
* **Flutter.** It would mean rewriting every line, with no TypeScript reuse.
* **Bare React Native.** It needs a Mac for iOS builds.

### 3.1 Shared logic: a ported core, held to the web by tests

The web code cannot be imported as-is. It is one inline script full of globals and DOM calls. So `packages/core` re-states the business rules in TypeScript as **verbatim ports**, and the tests make sure they stay identical:

* `test/web.ts` cuts each original function out of `index.html` at test time and runs it in a sandbox.
* `test/parity.test.ts` and `test/schedule.test.ts` compare the original and the port on the 74-session fixture and the sides fixture, plus edge cases. They check:
  * e1RM, reps to failure and load;
  * the side adapter, volume and set counts;
  * pounds/kilos conversion: every 0.05 step both ways, and the whole fixture converted byte-for-byte;
  * session and plan-log merge;
  * the schedule: every built-in split, every pointer, every weekday, overrides, edited layouts and pinned weeks.
* `tools/native/extract-splits.mjs` generates the split table from `index.html`. A test fails if the generated table is stale.

If someone changes a rule in `index.html` and not in the port, the parity tests fail. That is the mechanism that keeps the two apps' numbers identical.

**Ported by hand** (small pure helpers the app already used):

* strength arithmetic;
* the side adapter;
* volume and set counts;
* unit conversion;
* merge;
* schedule (today's workout);
* the account contract.

**Generated: the training engine (N3, 6 Dec 2026).** Everything else the web app *decides*
is not re-typed at all. `tools/native/extract-engine.mjs` parses `index.html`, starts from the
functions the native app calls and follows every call and constant they use, then copies
those declarations character for character into `packages/core/src/engine.generated.js`
(425 names, about 5,700 lines). `packages/core/src/engine.ts` adds types.

* **Covered:** today's workout, the cycle strip and progress, load targets (`overloadTarget`),
  RPE targets, warm-ups, rest windows, the Record Book, records in reach, personal records,
  grades, stalls and deloads.
* **Side effects are cut, not copied.** Where the web saves, shows a toast, re-renders or
  syncs while it computes (`persist`, `save`, `saveQuiet`, `toast`, `render`, `queueSync`),
  the engine calls the app's own function of that name if it gave one, and does nothing
  otherwise. The state comes in through `setState()`, which does what the web does on load
  and on an account pull: your exercise renames go live, name caches are cleared, the split
  is applied.
* **The generator refuses to write a broken engine.** If the code it would copy reaches
  `document`, `window`, `localStorage`, timers or a global from another script, it stops and
  prints the call path. A person then adds a cut or narrows the list.
* **The proof, in three links:**
  1. `tests/specs/engineparity.mjs` (in REQUIRED): the real web app in Chromium and the engine
     in plain Node, given the same loaded state and the same frozen clock (UTC, two moments),
     answer every question in `tools/native/engine-probe.mjs` about all 74 sessions and 1,267
     sets. The answers must be identical, and they are. It also checks the engine is current,
     that no cut side effect fires, and that the engine tidies the state exactly as the web does.
  2. The same spec records a SHA-256 fingerprint of the engine's answers
     (`packages/core/test/engine-answers.json`).
  3. `mobile/__tests__/engine.test.ts` compiles the engine with Expo's Babel preset, as the
     phone build does, and must reproduce those fingerprints.
  Mutation checks: a grade boundary changed in `index.html` only, in the engine only, and the
  alias line removed from `setState()` are each caught.
* **Built for iPhone:** `npx expo export --platform ios` produced a Hermes bytecode bundle with
  the engine in it. It has not yet been run on a device or under the Hermes VM itself.
* **After changing `index.html`:** run `node tools/native/extract-engine.mjs`. If the answers
  changed on purpose, rerun the spec with `E26_WRITE_GOLDEN=1` to refresh the fingerprints.
* **Not in the engine yet:** Body and Research (their screens come in N4), and `migrate()`,
  which reaches the whole app. The phone receives state the web has already migrated; a state
  first created on the phone gets the same fields from `mobile/src/lib/workout.ts`.

### 3.2 Data and accounts: unchanged, so existing accounts just work

* **Same Worker, same routes, same payloads.** An existing ID and key signs in on the phone and the history comes down. Nothing is migrated server-side.
* **Same state document.** The native app stores the web's JSON as-is, in on-device SQLite (`expo-sqlite/kv-store`), and carries fields it does not understand through untouched.
* **Sessions logged on the phone use the web's session shape.** `mobile/src/lib/workout.ts` writes it, and `tests/fixtures/native-session.json` is the golden copy.
  * The native app's tests fail if its output drifts from that golden copy.
  * The web spec proves the web app reads the golden copy correctly: history card, volume, set count, cycle.
* **A workout in progress is kept under its own key.** The web never sees a half-written native workout.

### 3.3 Offline and sync (`mobile/src/lib/sync.ts`)

* Every change is saved to the phone first and marked dirty.
* After a 2.5 s debounce, the queue pulls and then pushes, as the web's `accountSyncNow` does.
* Failures retry after 5 s, 30 s, 2 min, then 10 min. A rejected key is not retried.
* Coming back online triggers a sync, and an edit made during a sync gets its own sync.

**One deliberate difference from the web.** When the account's copy is newer, the web adopts it wholesale. The phone adopts it too, but first merges in sessions logged on the phone that the account lacks, using the web's own `mergeSessions`. Without this, a workout logged offline could be lost by a pull. Deletions still win.

All of this is tested in `mobile/__tests__/sync.test.ts`.

### 3.4 Security

* **The account key lives in the iOS Keychain or Android Keystore** (`expo-secure-store`, `WHEN_UNLOCKED_THIS_DEVICE_ONLY`). It is never in SQLite, a backup or a sync payload. A test checks that the key string appears nowhere in the training store.
* **No secret is compiled into the app.** The Gemini key stays in its Worker, and the app does not call it yet.
* **The optional GitHub token is stripped before upload**, a port of the web's `syncSafeState`. This is tested.
* **Signing material is git-ignored** (`*.p8`, `*.p12`, `*.jks`, `*.keystore`, `credentials.json`, Google service-account files). EAS-managed credentials are the plan.
* **The Origin header (decision N-03, done).** The account service no longer treats Origin as
  identity: a browser page from another site is refused, and the native app sends no Origin
  and is accepted on its credential. Deployed 6 Dec 2026; see `SERVER-SECURITY.md`.

### 3.5 The liquid identity on the phone

* **Today, rest day, Plan and Settings** play the same pre-rendered clips as the web (`expo-video`, looping, muted).
  * With Reduce Motion on, they show the still poster.
  * The baked-in word is given to VoiceOver as a label.
  * Only the six PPL days have art, exactly as the web's `GLASS_DAY`. Other days get type on the dark ground.
* **History, the Workout and Welcome** use type only for now.
* **Live glass is ported** (History, Workout, Settings; the move notice has no phone screen yet). The `glass3d.js` shader is converted to SkSL by `tools/native/extract-glass.mjs` and drawn by `@shopify/react-native-skia` 2.14 with the X-match look; motion and a frame-time governor run on the UI thread (`mobile/src/ui/glass/`). It matches the web pixel for pixel in CanvasKit (`tests/specs/nativeglass.mjs`). It has not yet been measured on a real phone.
* **Research and Body have no screen yet** (section 5).

## 4. Screens built

| Screen | What it does | Web parity |
|---|---|---|
| Welcome | Sign in with ID and key; create an account (ID and key shown once, with a warning); or use the app on this phone only | Same account model and Worker calls |
| Today | Today's workout from the shared schedule, under that day's original clip; Start, Carry on, Done today | `todaysWorkoutId` parity-tested |
| Workout | A row per set (load, reps, RPE, done tick, haptic), saved after every change; Finish, Close or Discard. Each card shows the web's Beat line, the warm-up ramp (tick off), a PR badge on record sets, and a rest clock with the movement's window | Writes the web session shape (golden-tested both ways). Card advice from the web's own code, matched card for card (`nativecoach` + `coach.test.ts`) |
| Plan | Split name, each day's exercises; today marked | `currentSplit` parity-tested |
| History | Every session, newest first; sets and "lb moved" | `sessVolume`/`sessSets` parity-tested |
| Settings | ID and key (key hidden until tapped), sync status, Sync now, units (read-only), sign out, **delete account** | Worker `DELETE /account` (removes the data and share links) |

## 5. Migration inventory

Legend: **Built**, **Partial**, **Not started**.

| Area (web) | Native | Notes |
|---|---|---|
| Accounts: create, sign in, verify | Built | Same Worker |
| Account deletion in the app | Built | Apple 5.1.1(v). Google also needs a **web** deletion page (section 7) |
| Account sync (pull and push, offline queue) | Built | Section 3.3 |
| Today: which workout | Built | Parity-tested |
| Today: rest days, cycle strip, overrides UI, check-ins, sleep prompts | Not started | Overrides are honoured but cannot be set on the phone |
| Workout logging (load, reps, RPE, done) | Built | |
| Workout: Beat line, warm-up ramps, PR badges, rest window and clock | Built | From the generated engine; web and phone give the same answer on all 19 cards of three scripted workouts. No rest alarm yet (needs local notifications) |
| Workout: supersets, per-side pairs, swaps, technique notes, bodyweight toggles, plate maths | Not started | Per-side sessions *display* correctly (adapter ported); they cannot be logged as pairs yet |
| End-of-workout grade, plan load changes, stalls, deloads | Partial | The engine answers them (`gradeFor`, `stallVerdict`, `deloadDue`, parity-tested); no phone screen shows them yet |
| Plan: view | Built | |
| Plan: edit, split picker, layout editor, import (Gemini plan reader) | Not started | The plan reader calls `proxy/gemini-worker.js`; no key in the app |
| History list | Built | |
| History: session editor, records (with implement weight), CSV export, report | Not started | Records need `entryBarAdd`, not ported, so no record figure is shown rather than a different one |
| Body: map, verdict, "Things to know" | Not started | Pre-rendered art per D-020 |
| Research / Lab | Not started | Pre-rendered torus per D-020 |
| Settings: units conversion | Partial | The core port is done and parity-tested. The phone shows the unit; switching is left to the web, which keeps the undo backup |
| Settings: gyms and equipment, reminders, quiet, preferences | Not started | |
| Reminders (web push) | Not started | Needs APNs and FCM plus Worker changes. **Blocker for parity**, see section 6 |
| Share links (coach view) | Not started | Worker routes exist |
| GitHub gist sync | Not started | The token is preserved across pulls already |
| Onboarding, tour, intro | Partial | Welcome only |
| Live glass (`glass3d.js`) | Built: History, Workout, Settings, over the web's count and clock (no move notice on the phone yet) | Section 3.5; on-phone measurement pending |
| Pre-rendered glass | Built | Today, rest, Plan (already true 60 fps, 3x) |
| Accessibility | Partial | Labels on every input and tick; 44 pt targets; Reduce Motion honoured; Dynamic Type not audited |

## 6. Genuine blockers

1. **An Apple Developer Program membership** (USD 99 a year, in your name or your company's) is needed to put any build on your iPhone. That covers development builds, TestFlight and the store. There is no way round it without a Mac either. Only you can buy it and accept Apple's agreements.
2. **Testing on a real iPhone.** Glass smoothness, keyboard behaviour, the keychain and haptics can only be verified on a device. I will not claim them until then.
3. **The legal and support identity** for the store listings and privacy policy: a name, a contact address, and a support URL or email. I will not invent these.
4. **A public privacy policy URL** is required by both stores. A draft can be written once item 3 is settled.
5. **Push reminders** need an APNs key (Apple account) and FCM, plus changes to the Worker (a production deploy, needing your approval).
6. **Decision N-03 (the Worker's Origin rule):** keep sending the web Origin, or approve a Worker change and deploy.

## 7. Store compliance matrix (draft; verify before submitting)

| Requirement | Apple | Google | Status |
|---|---|---|---|
| Build toolchain | Xcode 26 / iOS 26 SDK since 28 Apr 2026; iOS 27 SDK and iOS 15 minimum announced for 2027 | Target API 36 since 31 Aug 2026 | SDK 58 targets iOS 15.1 and API 36 (checked in the installed packages). Which Xcode EAS uses is confirmed at the first build |
| Account deletion | 5.1.1(v): start deletion in the app | In the app **and** a web link in the Data safety form | In-app: built. Web page: not built (needs a URL) |
| Privacy policy | URL in App Store Connect and in the app | URL in Play Console and in the app | **Missing** (blocker 4) |
| Data disclosure | Privacy "nutrition label" | Data safety form | Draft: training logs and a display name, linked to the account ID, used for app function only; no tracking, no ads, no third-party analytics SDK. **Owner to confirm** |
| Tracking (ATT) | Not needed: no tracking | n/a | |
| Sign in with Apple | Only required when third-party or social login is offered (guideline 4.8); this app uses its own ID and key | n/a | Not required on current understanding. **Verify at review** |
| Encryption export | HTTPS only: normally exempt, but the answer is yours to give | n/a | Not pre-answered in `app.json` |
| Health data | No HealthKit or Health Connect used | Same | |
| Minimum functionality | 4.2: a real native app, not a wrapper | | Met by design; grows with section 5 |
| Monetization | None | None | None added. **Do not add without approval** |
| Age rating, content | Questionnaire | IARC questionnaire | Owner answers at submission |

## 8. Costs (nothing spent so far)

| Item | Cost | When |
|---|---|---|
| Apple Developer Program | USD 99 a year | Before any iPhone build. You buy it; I never will |
| Google Play developer account | USD 25 once | Before the Play Store (an APK can be installed by hand without it) |
| Expo / EAS | Free plan: a monthly allowance of low-priority builds (the pricing page lists 15 iOS and 15 Android; verify at expo.dev/pricing). Starter is USD 19 a month if you ever want priority | Only when you run option 5 or 6 in `START_HERE.bat`, which ask you to type YES first |
| Cloudflare Workers | Existing free tier; the native app adds the same kind of requests as the web | Ongoing |
| Everything else | USD 0 | |

## 9. Working from Windows

1. Install Node.js 22 LTS (22.13 or newer).
2. Double-click `START_HERE.bat`.
3. Choose **1** to install, then **2** to run every check.
4. For your iPhone:
   1. Buy the Apple membership yourself.
   2. Choose **5**. It asks you to type YES, logs in to Expo, and builds a development app in the cloud.
   3. Install the build on the phone with the link EAS gives.
   4. Then choose **3** and scan the QR code.
5. For Android, choose **6** for an installable APK. No Play account is needed for that.

I wrote `START_HERE.bat` but could not run it here (this machine is Linux). The commands it calls are the ones verified in section 11.

## 10. Plan

| Phase | Content | State |
|---|---|---|
| 1 | Discovery, research, architecture, inventory, costs (this document) | Done |
| 2 | Foundation: core package, Expo app, storage, keychain, account, sync queue, EAS profiles, launcher | Done (no cloud build yet) |
| 3 | Representative screens: Today, Workout, Plan, History, Settings | Done (not device-tested) |
| 4 | First device build on your iPhone; a device checklist (glass, keyboard, keychain, offline, haptics, VoiceOver) | Waiting on the Apple membership |
| 5 | Training engine with parity tests: generated from `index.html` (N3), workout cards on the phone (N4, first slice) | Engine done; workout cards done; grade, Record Book and cycle screens next |
| 6 | Body, Research, records, session editor, settings pages | |
| 7 | Live glass on Skia (X-match look), measured on the phone | |
| 8 | Reminders: APNs/FCM plus Worker routes (deploy needs approval) | |
| 9 | Store assets: icon master at 1024 px (the current one is upscaled from 512, an interim), screenshots **from the device**, listing text, privacy policy, deletion web page | Needs blockers 3 and 4 |
| 10 | TestFlight and internal testing, then submission (only with your explicit go-ahead) | |

## 11. Verification log (commands actually run, 6 Dec 2026, Linux container)

```text
packages/core   node --test test/*.test.ts        13 passed, 0 failed
packages/core   tsc -p tsconfig.json               no errors
mobile          npx tsc --noEmit                   no errors
mobile          npx jest --forceExit               19 passed
mobile          expo export --platform ios         bundle 2.8 MB (hbc)
mobile          expo export --platform android     bundle 2.7 MB (hbc)
mobile          expo-doctor                        18/20; the 2 failures need Expo's API, blocked here
repo root       node tests/run.js nativesession unitconvert    2 specs passed
```

Mutation checks (each break was made, the suite failed, then the break was restored):

* The RPE cap in the core port: parity failed.
* The 0.05 snap tolerance in the core port: parity failed.
* The pointer repair on adoption in the app: the sign-in flow test failed.
* The back-online listener in the sync queue: the offline test failed.

Bugs the tests found and that were fixed in this work:

* A render loop in the app state provider (an unstable default argument).
* A late write that could resurrect a finished workout.
* A missing `expo-asset` dependency.
* A pulled state not getting the web's pointer repair.

## 12. Decisions for you (asked one at a time)

| Id | Question | Default until answered |
|---|---|---|
| N-01 | Will you buy the Apple Developer membership (and in whose name)? | Nothing iPhone-side is built in the cloud |
| N-02 | What legal name, support contact and privacy-policy home should the stores show? | Nothing is invented; listings wait |
| N-03 | Keep sending the web Origin, or approve a Worker change and deploy it? | Decided: Worker change deployed 6 Dec 2026; the app sends no Origin |
| N-04 | Bundle ID `io.github.ichbleibhier.element26` (from the GitHub Pages address), or your own domain? | The GitHub-based ID. Easy to change before the first store upload, permanent after |
| N-05 | Monetization | None |
