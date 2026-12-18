# Fe in the workout player

Run the web app over HTTP from this branch. Open `?fe=preview` once in the testing tab. Start a new workout and finish setup. Use `?fe=off` to clear the tab opt-in. The public switch remains off. No changes are required to a user’s training data. The native Expo app has a separate renderer.

## Entrance

Only the active workout tab mounts a companion. A new start sets an in-memory session ID. The entrance waits for preflight and any gym prompt to close. It consumes the ID once. Returning to the tab, reloading or restoring a session shows the current pose without replaying the dance. Ending the session removes the player.

Dance.webp is a transparent 8 × 8 atlas of 256 px cells at 24 fps. Fe dips, hops left and right, winks and lands. The dock grows into available space and settles back to 64 CSS px or less. A logged set or PR can interrupt it. Reduced motion skips the dance and travel. Keep the artwork in sync with the frame count in fe/fe.js.

## Movement

- A tap, settled mouse pointer or keyboard focus leads the eyes, then the body. Fe chooses a clear place near the target across the viewport. A short cooldown prevents rapid taps from turning into a chase. Dragging and scrolling cancel pending approaches. Input contents are never collected.
- Flights sample curved paths against foreground surfaces. The tangent steers Fe’s yaw and pitch. Speed controls bank and stretch. Perspective, shadow softness, light spill and apparent size follow the same depth curve. Cards mask Fe. Plain labels soften the entire passing character, preserving a continuous silhouette. Fe cannot intercept input in flight or park over values. Hard sets suppress spontaneous trips. Explicit touches can still attract him. Reduced motion disables pursuit and travel.
- The real workout plate supplies a local light map. Nearby label colors, text bounds and control edges add diffuse reflections. Fe’s animated outline drives a screen-space approximation of the droplet normal. The renderer uses the app’s 4% Fresnel baseline and cool glass tint. True partial alpha reveals the live background. Warm pixels protect the eyes and heart. This is an approximation over Blender artwork, so arbitrary content behind Fe is not refracted pixel for pixel.
- The map is temporary and local. No DOM screenshots, remote images, field values, text strings or pointer history are stored. The light map is refreshed on layout changes. For custom surfaces call FE.refresh() after changing a theme or artwork in place.
- Use data-fe-protect for custom controls, data-fe-card for card containers and data-fe-foreground="18" for floating surfaces outside the feed, with the actual radius in pixels. Avoid moving the dock separately with CSS.

## Directional artwork

Orbit.webp contains 231 Blender Cycles renders of the same character. Rows are pitch from −35° to +35° in 7° increments. Columns are yaw from −72° to +48° in 6° increments, relative to the existing three-quarter portrait. Each view is a 160 px square. The player interpolates the nearest four views with premultiplied alpha. This provides a continuous range of front and side glances. Full rear rotation is reserved for the turntable. During authored gestures the clip controls the pose. If the atlas is unavailable the existing gaze and paddle clips still work.

## Checks

Run node tests/fe-policy.cjs and node tests/specs/fe.mjs. Check a fresh start, a saved set, a PR, rest, leaving and returning, finishing, keyboard focus, reduced motion and the off switch.
