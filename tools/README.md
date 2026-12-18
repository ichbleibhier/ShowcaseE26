# tools/: generators, checks and helpers

Scripts for building, generating and checking. None of them is loaded by the app.

| Folder | What it does |
|---|---|
| `native/` | **Generates the shared engine** (`extract-engine.mjs`, `--check` in the gate), splits and glass for the phone; phone/web preview screenshots. |
| `context/` | Rebuilds `CONTEXT.md` (run by the pre-commit hook). |
| `privacy/` | Writes `privacy.html` (the public privacy policy the App Store asks for) from index.html `PRIVACY_POLICY`; `--check` is run by spec `owner18`. |
| `build/` | The publish step: a compacted copy of the web app in `dist/` (`docs/PUBLISHING.md`). |
| `copy/` | Every on-screen string as an editable file; `tells.mjs` checks copy for AI-sounding writing. |
| `glass/` | Makes the glass art in `assets/` (Python). |
| `fe/` | Makes Fe's art in Blender. |
| `body-redo/` | Body tab figure export and screenshots. |
| `inspect/` | Boots the real app with a seeded history, to look at or measure any screen. |
| `science/` | Re-measures the volume model against the research (`docs/volume-science.md`). |
| `qp/` | Web performance probe. |
| `design/` | Fetches the design skills used for the redesign. |
| `domain-move/`, `moved-site/` | "We moved" pages for old web addresses. |
| `patch.py` | Guarded in-place patcher for `index.html`. |
| `replay_fixture.py` | Builds the replay test fixture. |
| `research-drain.sh` | Drains the Research Lab summary backlog within KV limits. |
