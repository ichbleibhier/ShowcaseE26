# glass/: the web app's glass system

The web app's glass system: the refractive liquid shapes on every screen and the intro. **Loaded
by the live app** (`index.html` links these files; `sw.js` caches them), so keep the paths.

- `tokens.css`: design tokens. `glass.css`, `intro.css`: styles.
- `layout.js`: which shape goes where on each screen. `scene.js` builds the art from it.
- `refraction.js` + `refraction-data.js`: the refraction effect. `glass3d.js`: the 3D glass.
- `glass-config.js`, `glass-motion.js`: settings and motion. `intro.js`: the opening sequence.
The phone app's glass is generated from these by `tools/native/extract-glass.mjs`.
