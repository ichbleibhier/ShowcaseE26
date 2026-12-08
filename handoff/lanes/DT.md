# Lane DT: backup file, CSV export and careful restore on the phone (branch claude/native-data)

Status: done and pushed. Owner decision #10: save a backup file, export a CSV, restore from a file with a
preview, a safety copy first and an undo. No GitHub, no token on the phone.

Gate (all run here, real output):
* `cd mobile && npx tsc --noEmit`: no output. `npx jest`: **63 suites, 494 tests pass** (15 new in `__tests__/data.test.tsx`).
* `node tools/native/extract-engine.mjs --check`: "engine.generated.js is current". `cd packages/core && npm test`: 17 pass, 0 fail.
* `node tests/specs/backupparity.mjs`: all good. Also re-run after the engine change: engineparity, engine3parity,
  finishparity, finish2parity, sessionparity, unitswitchparity, planparity, importparity: all good.
* Nothing ran on an iPhone. The share sheet, Files and the document picker are mocked in Jest; the screenshots are browser previews.

## What the lead needs to do
**Add the entry row in Settings** (I did not touch settings.tsx):
```tsx
import { DataSheet } from "../ui/data";
const [dataOpen, setDataOpen] = useState(false);
// a row/tile "Your data" -> onPress={() => setDataOpen(true)}
<DataSheet visible={dataOpen} onClose={() => setDataOpen(false)} />
```
It is a full-screen `Modal` (presentationStyle "fullScreen"), like the plan builder; no route.
The web calls the same place "Settings › Your data".

## Files
* `tools/native/extract-engine.mjs` + regenerated `packages/core/src/engine.generated.js` + typed entries in
  `packages/core/src/engine.ts`: **one separate commit** ec46cbc "engine: roots for backup/CSV (lane DT)", approved by the
  lead. 9 new ROOTS: `buildCSV, backupObject, payload, backupLooksReal, mergeBackup, defaultState, inferCycleStart,
  recomputeCycle, rebuildStalls`. `adoptBackup` itself cannot be extracted (migrate → storageCompress → btoa).
* `mobile/package.json`, `package-lock.json`: `expo-file-system ~58.0.16`, `expo-sharing ~58.0.24` (`npx expo install`).
  `expo install` also added `"expo-sharing"` to app.json plugins; **I reverted that** (app.json is not mine, and the plugin
  is only for receiving shares). If a dev build complains, add it there.
* New `mobile/src/ui/data/`: `model.ts` (pure logic), `files.ts` (write + share sheet, pick + read), `safety.ts` /
  `safety.web.ts` (the safety copy), `DataSheet.tsx`, `index.ts`.
* New `mobile/__tests__/data.test.tsx`, new `tests/specs/backupparity.mjs` (+ listed in `tests/run.js`).
* `docs/native/redesign/phone/dt/`: `dt-home.png`, `dt-preview.png`, `dt-preview-replace.png`, `dt-shots.mjs`.

## What the web does, and what the phone does
1. **Save a backup** = index.html `exportJSON()`: `payload()` (BACKUP_FIELDS, `deleted`/`planLog` capped at 500, the `e26`
   stamp), named `element26-<profSlug>-<YYYY-MM-DD>.json`. The phone calls the web's own `payload()` through the engine,
   writes it to the cache folder (expo-file-system) and opens the share sheet (expo-sharing; Save to Files, AirDrop, Mail).
   Slug = the account name on this phone (`meta.name`, else "Me" → "me"), as the web's self profile.
   **Secrets:** the web leaves out `sync` (the old GitHub token), `active` (the workout in progress) and has no account key
   in the state; the phone's file is the same bytes, and the account credential lives in the keychain, never in the state.
   Spec + test check: no token, no `sync`, no `active`, no key.
2. **Export CSV** = the web's `buildCSV()` (the history CSV the web only writes to a GitHub repo as `workout-log.csv`), via
   the engine, byte-identical. Name on the phone: `element26-<slug>-workout-log-<date>.csv` (the web has no local name for it).
3. **Restore, careful:** pick (expo-document-picker) → `readBackup()` = the web's importJSON checks and words ("That file
   isn't readable JSON.", "That file isn't an Element 26 backup.") → preview (workouts in the file, date range, plan name,
   what made it or "an older version", how many are here now, what will happen) → Merge ("Add to mine", the web's default)
   or Replace (asks a second time, as the web's red button) → **safety copy written first** (`e26.restoreBackup[.<accountId>]`
   in the SQLite kv store, like `lib/unitbackup.ts`; if it cannot be written, nothing is restored) → `restoreFrom()` through
   `AppState.replaceState` → "restored." with **Undo** there, and an "Undo the restore" row on the sheet's first page for as
   long as the app stays open. Undo keeps workouts finished after the restore (as the units undo does), and before undoing
   it keeps the restored state as the new safety copy, so undoing loses nothing either.
   Refused while a workout is in progress ("Finish or discard the workout in progress first.").
   `restoreFrom()` repeats index.html `adoptBackup()` step by step: replace = `defaultState()` keeping only `sync`; merge =
   `mergeBackup()`; fresh off; a cycleStart from the file is kept (`cycleV2`); `applySplit`; cycleStart inferred from the
   newest workout when the file has none; `recomputeCycle(false)`; `rebuildStalls()`. Messages are the web's
   ("Restored 74 workouts", "Brought in 30 workouts. 74 total (was 44)").
   **Not repeated: `migrate()` and the one-time seeds**, which reach browser storage. The phone does not run them on an
   account pull either. The web runs them when it adopts the synced state (accountPull: `S = data; migrate(); applySplit()`,
   then the seeds on render). backupparity proves: phone restore, then the web opening it == the web's own restore, on all
   30 restore fields; before the web opens it, the phone already has the web's workouts, plan, cycle, rest days, check-ins,
   body log and settings; what differs until then (printed by the spec): a renamed exercise from a one-time fix,
   importMeta's guess, aliases, stall keys, a plan-log note, empty `gyms`/`homeGym`, `sync` defaults.
4. **Older files:** accepted as the web does (no `e26` stamp, no cycleStart, no session ids). The preview says
   "an older version". Spec section 5 compares an old file restored on both sides.
5. **Phone-only refusals (deliberate, written in model.ts):** a device-move file (`kind: "e26-device-move"`, a whole
   browser's storage) is sent to the web app; a file whose workouts are not objects with an entries list is refused (the web's
   migrate repairs those; the phone cannot and its screens would fail on them).

## Signed in: the sync rule (lib/sync.ts, packages/core merge.ts)
The web's rule for an import while signed in is `adoptBackup(): save(); queueSync()`: the restored state is the newest copy
and goes up to the account. On the phone `replaceState` stamps `savedAt = now` and marks the queue dirty, so
`reconcile()` does not adopt the account's (older) copy over it (`shouldAdoptRemote` is false) and pushes it. So the account
does not silently overwrite the restore, and the restore does replace the account's copy (on Replace, sessions missing from
the file go from the account too; your other devices adopt it when they next pull, the web's rule for a newer account copy).
The preview says so when signed in: "You're signed in, so your account gets this too; your other devices pick it up when
they next sync." Undo is the same kind of change and syncs the same way. The safety copy is never synced.

## Tests (`mobile/__tests__/data.test.tsx`, 15)
Rules: the file (name, whole log, no token/sync/active, input untouched); the CSV header; corrupt/wrong files refused
(empty, broken JSON, not a backup, null, move file, bad shape); round trip; merge and replace (keeps only `sync`); an older
file; the preview; undo keeping a later workout and refusing an unreadable copy.
The sheet (real AppProvider, mocks for expo-file-system, expo-sharing, expo-document-picker): backup shares the web's file;
CSV shares a .csv; a corrupt file changes nothing and writes no copy; restore → preview → Replace asks twice → copy first →
Undo puts it back; merge and Undo from the first page after Done; a copy that cannot be written means no restore;
VoiceOver labels. One cream primary per step (Save a backup file / Restore button / Done).

## Screens (BROWSER PREVIEW, not iPhone)
`docs/native/redesign/phone/dt/`: home, preview (merge), preview (replace, scrolled). Made by patching settings.tsx locally
to render `<DataSheet visible />`, exporting web, then reverting (the patch is not committed). No changed-pixel numbers:
nothing existing was redrawn. Spec changes old vs new (decision 17): none; no existing assertion edited.

## Left / notes
* Settings entry row (lead).
* The phone keeps one safety copy (the latest restore). It is erased by sign-out (`wipeLocal` clears the kv store).
* Not checked on a device: the share sheet's look, Save to Files, the picker's file types on iOS (`application/json`,
  `text/plain`, `*/*`), and Inter Display in the sheet.
* A Jest quirk: re-rendering a second AppProvider after an Undo stalled later tests in the same file, so the "Undo after
  closing" test closes with Done on the same app instead of unmounting; the module-level "last restore" is what carries it.
