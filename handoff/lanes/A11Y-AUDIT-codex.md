# Codex accessibility audit (was "L9" on its branch; renamed on merge, L9 is the previews lane)

Branch: `codex/a11y-audit`, started from `claude/native-mobile` at `e2ff3e1`. This lane added only `docs/native/A11Y-AUDIT.md` and this handoff. No existing file, app code or test was changed.

## What I checked

- Read `handoff/HANDOFF.md` section 0, `handoff/PARALLEL.md`, and `mobile/AGENTS.md`.
- Inspected every route in `mobile/src/app/`: Welcome, Today, Plan, History, Settings, Workout, Finished and Records, plus both router layouts.
- Followed their shared UI in `mobile/src/ui/`: buttons, rows, labels, pre-rendered and live glass heroes, Record Book, support form and cycle strip. Reviewed VoiceOver names, roles, states, headings, grouped reading order, focus changes and announcements; Dynamic Type layout risks; 44-point targets; gesture alternatives.
- Calculated WCAG contrast ratios from `mobile/src/ui/theme.ts` using relative luminance. The base text colours pass 4.5:1 against `bg`, `card` and `card2`; past cycle plates fail after their whole-view opacity is applied. `docs/native/A11Y-AUDIT.md` gives the ratios and all findings with code lines and exact fixes.

## Outcome and limits

The audit records **25 findings: 2 blockers, 20 should fix, 3 nice to have**. This is a code inspection, not a device verification. Items dependent on VoiceOver's actual focus behavior, Dynamic Type rendering, glass touch handling, native alerts or tab target size are marked **check on device** in the audit. The lead should reproduce the two layout blockers at the largest accessibility text sizes on the smallest supported iPhone before release.

Per the owner's instruction for L9, I did not run tests, lint, typecheck, a build, a simulator or a deploy. The standing test gates in `handoff/PARALLEL.md` remain for the lead after changes are made. No real user data, paid action or secrets were involved.
