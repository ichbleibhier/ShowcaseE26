# Lane DT: backup file, CSV export and careful restore on the phone (Opus)
Branch `claude/native-data` from `claude/native-staging`. Lane note `handoff/lanes/DT.md`.
Owner decision #10 (docs/native/OWNER-DECISIONS.md): save a backup file and export a CSV from the phone,
plus a careful "restore from file". No GitHub.

YOU OWN: new `mobile/src/ui/data/**` (the "Your data" sheet and its logic), new tests
`mobile/__tests__/data*.test.ts(x)`, a new parity spec `tests/specs/backupparity.mjs` (+ list it in
tests/run.js only), `mobile/package.json`/lockfile ONLY to add `expo-file-system` and `expo-sharing`
if missing (free, SDK-matched, `npx expo install`), `docs/native/redesign/phone/dt/`, `handoff/lanes/DT.md`.
NOT settings.tsx (the lead adds the entry row), NOT a new route under mobile/src/app (use a full-screen
sheet), NOT state/lib/packages/index.html (read-only; use AppState.replaceState for the restore; if you
need an API, write it in DT.md). expo-document-picker is already installed (lane PI; see
mobile/src/ui/plan/import/pickfile.ts for how it reads a picked file).

Match the web exactly (index.html: exportJSON ~77624, importJSON ~77813, the CSV export near ~76024 and
its callers; read them in full first):
1. Save a backup: the SAME JSON format and file name pattern as the web's exportJSON, written with
   expo-file-system and offered with the system share sheet (save to Files, AirDrop, mail). Secrets
   (account credentials, recovery key, any token) must NOT be in the file unless the web puts them there;
   check and state what the web does, and never add more.
2. Export CSV: the SAME columns and rows as the web's history CSV.
3. Restore from file, CAREFUL: pick a file -> validate it as the web's importJSON does (reject wrong or
   corrupt files with a plain message) -> show a preview (how many sessions, the date range, the plan
   name, what will be replaced) -> before replacing, keep a safety copy of the current data on the phone
   (its own key, like lib/unitbackup.ts does for unit switches) -> replace through replaceState ->
   offer Undo (put the safety copy back) right there and for the rest of the session -> make sure the
   account sync does not silently overwrite or get overwritten: read how sync/merge works (lib/sync*,
   packages/core merge.ts) and follow the web's rule for an import while signed in; describe it in DT.md.
   Never delete data without the safety copy. Handle a file from an older app version the way the web does.
Editorial look (mobile/src/ui/editorial/*, E/ETYPE; handoff/lanes/RK.md); VoiceOver labels; largest
text; one cream primary per step. Tests (file system and sharing mocked): JSON identical to the web's for
the same state (backupparity.mjs compares the web's exportJSON and the phone's output on a fixture, and
the CSV likewise), restore round-trip, a corrupt file rejected, an older-version file, the safety copy
and Undo, no secret in the file. No real user data (use tests/fixtures). `cd mobile && npx jest && npx
tsc --noEmit`, the new spec and `node tools/native/extract-engine.mjs --check` must pass. Push after
every step; message the lead. Read handoff/lanes/_common.md for the general rules.
