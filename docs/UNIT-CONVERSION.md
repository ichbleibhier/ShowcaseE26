# Converting pounds ↔ kilos properly (review R05, owner chose B)

Owner's answer to R05: **convert properly.** Today the switch only relabels (a 100 lb set
then reads 100 kg), with an honest warning (D-002).

## How loads are stored now

Weights carry no unit. Everything is "in the current unit" (`S.prefs.units`, "lb" | "kg").
Inventory, from the 74-session fixture and the code (6 Dec 2026):

| Field | Load? | Note |
|---|---|---|
| `sessions[].entries[].sets[].weight` | **yes** | a string, as typed ("90") |
| `sessions[].entries[].sets[].sides.L/R.weight` | **yes** | per-side sets |
| `sessions[].entries[].planWeight` | **yes** | what the plan asked for |
| `sessions[].entries[].bwOn` | **yes** | bodyweight used for a bodyweight lift |
| `sessions[].entries[].preConvert.sets[...]` | **yes** | undo copy of a pairs conversion |
| `program.<day>[].weight` | **yes** | |
| `program.<day>[].rebuild.weight`, `.prevWeight` | **yes** | |
| `program.<day>[].rebuild.top` | **no** | top of the rep range |
| `maxes.<ex>.w` | **yes** | |
| `bodyLog.<date>.w` | **yes** | bodyweight follows `units` |
| `lastReview.cur.exTop.*`, `.heaviest.w`, `.stalled[].w`, `.cov.sess[].entries[].planWeight/bwOn` | **yes** | a saved snapshot of the last cycle review |
| `prefs.smithWeight`, `prefs.barWeight`, `prefs.dbStep`, `prefs.dbMax`, `prefs.stackStep`, `prefs.plateStep`, `prefs.plates[]` | equipment | see below |
| `gyms[].bar`, `.smith`, `.plateStep`, `.plates[]` | equipment | see below |
| `lmCal.*.w`, `bwEx`, `joint`, `lastReview.cur.perDay` | **no** | weights in the statistical sense, flags, counts |

## Design

1. **Switching converts.** One function, `convertLoads(state, factor)`, walks an explicit list
   of the fields above (never "every number called w") and multiplies. Each value is rounded to
   2 decimals, or snapped to a 0.05 step when it is within rounding error of one
   (`convertLoadValue`), so switching back returns every load on a 0.05 grid exactly: checked for
   every step from 0 to 300 in both directions; worst error 0.005 kg. Strings stay strings.
2. **Each session records the unit it was logged in** (`session.unit`), set at save time from
   then on, and on every existing session by the conversion (the unit before the switch). This is
   what lets a future import, the native app, or a repair know what a number meant.
3. **Equipment is converted too** (a 45 lb plate becomes 20.41 kg), so nothing is wrong, only
   uneven. **Not built yet:** offering the standard set for the new unit afterwards (kg: 25, 20,
   15, 10, 5, 2.5, 1.25; lb: 45, 35, 25, 10, 5, 2.5) on the equipment page.
4. **Backup and undo.** Before converting, the whole state is compressed and saved under
   `e26.unitBackup`. If that save fails, nothing is converted. "Undo the switch" on the In the gym
   settings page restores it exactly for 30 days; sessions logged after the switch are kept,
   converted back. Settings changed after the switch also go back (the dialog says so).
5. **Meaning of metrics is preserved.** Volume, e1RM, records and progress are all linear in
   load, so they scale by the same factor and nothing changes meaning. Thresholds written in a
   unit (for example "add 5 lb") already go through `stepInUnits()`; that path is **not**
   re-tested by the conversion spec.
6. **Sync caveat (not yet handled):** a second device that still holds the unconverted data
   could win a later merge. Each session now carries `unit`, which makes this detectable; a merge
   guard is follow-up work.

## What the spec checks (`tests/specs/unitconvert.mjs`)

* lb → kg on the 74-session fixture: every load field (1,756 values) equals old × 0.45359237
  within 0.0052, same type; every other value (32,000+) byte-identical, `rebuild.top` included.
* Session volume and e1RM of the last ten sessions scale by the factor.
* Every session records `unit`.
* Settings offers "Undo the switch"; undo restores the pre-switch state exactly and keeps a
  session logged after the switch, converted back.
* lb → kg → lb returns every logged set to its original number.
* No page errors. Not checked: Body verdict and Today's prescription after a switch.

## Status (6 Dec 2026)

Built on `claude/magical-clarke-exdk0l` and checked by `tests/specs/unitconvert.mjs` (every
load field, untouched non-load fields, volume and e1RM scale, undo, a session after the switch,
round trip) and `gympref.mjs` (the dialog says "convert" with the real arithmetic). Nothing on
`main` changes until the owner approves. Follow-ups: the standard equipment offer (3), the sync
guard (6).
