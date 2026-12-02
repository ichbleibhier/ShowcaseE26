# Element 26 ad kit

Standalone, deterministic pages of the app's real screens, for a 40-second launch ad.
Nothing outside this folder is changed by it; the app is read, never modified.

Each screen is **one HTML file with no network access of any kind**: the app, its
styles, its glass art, its fonts and its data are all inlined. Open one with the network
unplugged and it still runs.

## What is here

| path | what it is |
|---|---|
| `screens/<nn>-<name>/index.html` | The screen, standalone, 393×852 CSS px at DPR 3 |
| `screens/<nn>-<name>/frames/` | The interaction as PNGs, 30 fps, 1179×2556 |
| `screens/<nn>-<name>/screen.mp4` | The same, H.264 CRF 16 |
| `screens/<nn>-<name>/still.png` | The one frame that says most about the screen |
| `screens/<nn>-<name>/notes.md` | What it shows, which files it comes from, the beats |
| `screens/<nn>-<name>/record.json` | Frame count, still time, requests leaked, errors |
| `screens/<nn>-<name>/anims.json` | Every animation the screen ran, with duration and easing |
| `fixture/` | The sample lifter and the research snapshot, and where they come from |
| `tokens.json` | Colours, type, radii, glass, shadows, motion — read out of the running page |
| `logo/` | The 26 as SVG, the orb, the app icon |
| `fonts/` | The exact woff2 files the app asks Google for, plus their licences |
| `plain-english.md` | One line per screen for the ad's on-screen text |
| `manifest.json` | Every screen, its duration, frame count and files |
| `build.sh`, `build.mjs` | Rebuild all of it from the app |

## Playback

`window.seek(t)` draws the state at `t` seconds. `?t=4.5` opens on a frozen frame.

Both **rebuild from the fixture and replay the steps up to `t`** rather than scrubbing
from wherever the page happens to be, so the same `t` always draws the same pixels no
matter what was drawn before. The clock, `Math.random`, every CSS animation and every
video are pinned to `t`.

## Rebuilding

```sh
./ad-kit/build.sh                 # pages, recordings, MP4s, extras
./ad-kit/build.sh --pages         # just the HTML, fast
./ad-kit/build.sh --only 03-body  # one screen
```

Checks: `node ad-kit/src/verify-steps.mjs` (every scripted step changes the screen, no
requests, no console errors, `seek` is stable out of order) and
`node ad-kit/src/parity.mjs` (the kit screen matches the same screen in the running
app, number for number).

## Where the screens differ from the brief

The brief asked for twelve screens. Three of them are not separate screens in the app,
and one asks for a number that is not on the screen named. Each is filmed where it
actually lives — see `deviation` in `manifest.json` and the note at the top of the
screen's `notes.md`.
