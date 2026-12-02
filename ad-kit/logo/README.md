# The mark

| file | what it is |
|---|---|
| `e26-26.svg` | The numerals **26** as outlines, `fill="currentColor"`. Copied verbatim out of the `#e26-mark` symbol in `index.html` — the same two path commands the app draws, not a redraw or an autotrace. |
| `e26-26-ink.svg` | The same paths filled `#E9E6E1`, the app's ink, for places with no `color` to inherit. |
| `e26-orb.png` | The glass orb on its own, 180 px, with a circular alpha. |
| `app-icon-512.png` | The app icon exactly as the app ships it (`icon512v3.png`). |
| `app-icon-1024.png` | The same icon at 1024 px. |

## Two things to know before you use these

**The 26 is vector; the orb is not.** The numerals scale to any size with no loss. The
orb is rendered art — a ray-traced soap film — and only the rendered PNGs were committed
to the repository, so there is no vector or scene file to re-render from here.

**So `app-icon-1024.png` is a Lanczos resample of the 512 master, not a 1024 render.**
It is the honest best available from what is in the repository, and at 1024 on a phone
screen it holds up, but it is not more detail than the 512 has. If the ad needs the mark
large — a full-screen logo moment, or print — the orb should be re-rendered at that size
first. The app's own glass renderer is in `tools/glass/` (`clear.py`, `glass3d.py`) and
is what this family of artwork was made with.

**`e26-orb.png` was matted off a black background.** The orb is transparent, so what it
looks like depends on what is behind it, and what is behind it here was `#0A0A0A`. On a
dark background it drops straight in. On a light one it will read as a dark bubble,
because that is what was photographed, in effect. A background-independent orb is the
same re-render as above.
