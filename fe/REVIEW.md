# Fe in the workout player

Run the web app over HTTP from this branch. Open `?fe=preview` once in the testing tab. Start a new workout and finish setup. Use `?fe=off` to clear the tab opt-in. The public switch remains off. No changes are required to a user’s training data. The native Expo app has a separate renderer.

## Entrance

Only the active workout tab mounts a companion. A new start sets an in-memory session ID. The entrance waits for preflight and any gym prompt to close. It consumes the ID once. Returning to the tab, reloading or restoring a session shows the current pose without replaying the dance. Ending the session removes the player.

Dance.webp is a transparent 8 × 8 atlas of 256 px cells at 24 fps. Fe dips, hops left and right, winks and lands. The dock grows into available space and settles back to 64 CSS px or less. A logged set or PR can interrupt it. Reduced motion skips the dance and travel. Keep the artwork in sync with the frame count in fe/fe.js.

## Movement

- Pointer position steers the face and body briefly, using only local coordinates. Authored clips own the gaze during playback. Reflections sample the decorative workout plate in screen space, never text, inputs or a screen capture. The underlying glass is pre-rendered.
- Quiet intervals allow idle actions and curved glides. Hard sets suspend roaming. Controls and text mask the sprite. A dense screen can use a spare slot in the rest timer.
- Use data-fe-protect for custom controls, data-fe-card for card containers and data-fe-foreground="18" for floating surfaces outside the feed, with the actual radius in pixels. Avoid moving the dock separately with CSS.

## Checks

Run node tests/fe-policy.cjs and node tests/specs/fe.mjs. Check a fresh start, a saved set, a PR, rest, leaving and returning, finishing, keyboard focus, reduced motion and the off switch.
