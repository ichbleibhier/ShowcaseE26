# Fe on the web

Run the app over HTTP from this branch. Append `?fe=preview` to the app URL in the tab you want to test. The app keeps this opt-in for reloads in that tab. Open `?fe=off` to clear it. The normal release switch remains off. The in-app Fe setting and reduced-motion preference still take precedence. A returning account that has already met Fe will not get another first greeting.

## Movement

- On Today, give Fe a quiet minute. He takes little breaths, then chooses different idle actions between pauses. A long enough pause gives him a chance to glide or peek. He measures the layout again before travelling. An active set, overlay, typing or reduced motion takes priority.
- Travel uses five possible curved paths and scores how much of each would disappear behind the interface. The wide bend is optional. Without a suitable destination Fe stays put. Do not move the dock separately with CSS.
- The glass, heart, gaze and fins come from the animated WebP sheets in art. The screen controller supplies travel and occlusion. A saved record can interrupt movement. A rest cue arriving immediately after the record changes the resting finish without replacing the celebration.
- Keep `data-fe-protect` on custom values or touch areas outside native controls. Use `data-fe-card` on card containers. Add `data-fe-foreground="18"` to floating surfaces outside the feed, with the actual radius in pixels.

## Checks

Run `node tests/fe-policy.cjs` and `node tests/specs/fe.mjs`. For visual review, use Today, then an active set and a running rest timer. Check a personal record, tap targets, a dense scroll position, keyboard focus, reduced motion and the off switch. This branch does not change the native Expo client.
