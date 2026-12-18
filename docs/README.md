# docs/: the written explanations, indexed

Written explanations. Nothing here is loaded by the app. Several of these files are named in code
comments and tests, so **keep their paths stable**: add new docs freely, but move an existing one
only after `git grep` shows nothing in code points at it.

## Current: read these when working on the area
| Doc | What it is |
|---|---|
| `native/OWNER-DECISIONS.md` | Every owner decision, numbered, in their words. The final word on what was agreed. |
| `open-work.md` | Work still to do on the web app. |
| `native/FEATURE-GAPS.md` | Features the web app has and the phone app lacks, and their status. |
| `versioning.md` | The version string and how to ship a release. |
| `native/ENGINE-API.md` | How the phone takes the rules from `index.html` (the generated engine). |
| `native/SERVER-SECURITY.md` | Account service security design. |
| `native/APP-STORE-GUIDE.md` | Putting the iPhone app on the App Store (for the owner, from Windows). |
| `native/IPHONE-PREVIEW.md` | Trying the phone app on an iPhone for free (for the owner). |
| `native/DEVICE-CHECKS.md` | What the owner checks by hand on their iPhone. |
| `native/A11Y-AUDIT.md` | Phone accessibility audit. |
| `native/DOMAIN-MOVE.md` | The planned move to getelement26.com. |
| `native/REDESIGN.md` | The phone redesign rules; section 0 locks the Today hero. |
| `cobalt/SETUP.md` | Setting up Cobalt, the owner's Telegram messenger. |
| `PUBLISHING.md` | Building a compact copy of the web app (`tools/build`). |

## Formats and specifications
`workout-export-format.md`, `patch-format.md`, `plan-patches-spec.md`, `UNIT-CONVERSION.md`.

## Training science
`volume-science.md` (the weekly volume model), `volume-model-summary.md` and
`volume-climb-summary.md` (plain-English summaries), `research-lab.md` (the Research tab's paper
pipeline), `data/` (source data used by the model).

## Design and feature work, by area
- `native/scheduling/`: adaptive scheduling (audit, research, design, report, legacy repair).
- `native/redesign/`: the editorial + liquid-shapes redesign; `editorial/` is the reference look.
- `native/body-redo/`, `native/look/`, `native/design/`, `native/features/`, `native/research-filters/`,
  `native/today-fix/`: rounds of design work, mostly screenshots. Screenshot tools write into some
  of these folders, so they stay where they are.
- `native/ASSESSMENT.md`, `native/ADAPTIVE-SCHEDULING-BRIEF.md`, `native/RESEARCH-COPY.md`: briefs.
- `fe/`: Fe, the glass companion figure (sculpt, shader, review). Switched off in the app.
- `bugs/2026-12-08/`: the owner's iPhone bug screenshots that tests refer to.

## History
`history/`: dated audits, handoffs and reports that are finished. Useful for why something is the
way it is; never the current state. For the current state use `AGENTS.md`, `CONTEXT.md` and
`git log`.
