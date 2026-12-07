# Element 26: checks on your iPhone

Work down this list in **Expo Go**. Use made-up workout details and avoid personal notes, measurements, or screenshots that show your recovery key. Some fixes described here are still on separate branches; if a control is absent, write “not in this version” beside its number. A failed check is useful to report.

Start with the newest `claude/native-mobile` files: on your PC open `START_HERE.bat`, choose **2** to update, reopen it, choose **6** to sign in to your free Expo account if needed, then choose **1** to show the QR code. Sign in to Expo Go on the phone and scan the code with Camera. Keep the PC window open. Source: `docs/native/IPHONE-PREVIEW.md`; `handoff/HANDOFF.md` NEWEST and LATEST.

The Apple privacy manifest in `handoff/lanes/L7.md` has no Expo Go check: its generated iOS file and Apple's upload check require a real iOS build. Keep that as a release check outside this phone walkthrough.

## Turn accessibility settings on and off

- **VoiceOver:** iPhone **Settings > Accessibility > VoiceOver > On**. With VoiceOver on, tap once to hear an item, double-tap to activate it, and swipe left or right to move between items. To stop, return to **Settings > Accessibility > VoiceOver > Off**. If ordinary taps are difficult, ask Siri to “turn off VoiceOver.”
- **Larger Text:** **Settings > Accessibility > Display & Text Size > Larger Text**. Turn on **Larger Accessibility Sizes** and move the slider all the way right for the largest size. Return the slider to your usual size and turn **Larger Accessibility Sizes** off when finished. Check a screen again at your usual size too.
- Switch between VoiceOver and Largest Text passes as needed. For tests that say “hear,” use VoiceOver; for tests that say “fit,” use Largest Text. Source: `docs/native/A11Y-AUDIT.md`; `handoff/lanes/L4a.md` on `claude/native-a11y`.

## Welcome

- [ ] **1. Panels and focus.** Turn on VoiceOver. From Welcome, try **Sign in**, **Back**, and **Create an account**. After each tap, swipe once. You should hear the new panel's heading or first sentence, without searching back through the old panel. **Account creation is expected to fail until the L5 fix lands:** the “Write these down now” ID/key panel may disappear straight into Today. Do not include a recovery key in a screenshot. Sources: `docs/native/A11Y-AUDIT.md` (Welcome); `handoff/lanes/L4a.md` (on-device list and account bug); `handoff/HANDOFF.md` NEWEST.
- [ ] **2. Sign-in error.** With VoiceOver on, enter an intentionally wrong test key and submit. The visible error should be spoken once and focus should reach it. Do not send a real recovery key in a report. Sources: `docs/native/A11Y-AUDIT.md` (Welcome); `handoff/lanes/L4a.md`.
- [ ] **3. Welcome at largest text.** Turn on Largest Text. The welcome words, fields, and buttons should stay readable and reachable without covering one another. The hero heading should not be cut off. Sources: `docs/native/A11Y-AUDIT.md` (shared Hero); `handoff/lanes/L4a.md` (clip hero limit).

## Today

- [ ] **4. Hero spoken once.** With VoiceOver on, swipe through the top hero. Its heading should be heard once; the decorative video should not become a second stop. Sources: `docs/native/A11Y-AUDIT.md` (shared Hero); `handoff/lanes/L4a.md` (on-device list).
- [ ] **5. Today rows and tabs.** Swipe through the workout summary and bottom tabs. Each summary row should read as one understandable item, with sets and reps spoken as words. Each tab should be easy to reach and activate. Sources: `handoff/lanes/L4a.md` (on-device list); `docs/native/A11Y-AUDIT.md` (tab targets and focus device limit).
- [ ] **6. Cycle strip.** If a plan exists, scroll to its plates. With VoiceOver, each plate should be one stop with its day/rest status; with VoiceOver off, past plates' words and weekday should stay readable and the tick visible. The strip can scroll sideways to show the last plate. Sources: `handoff/lanes/L2.md` (cycle strip and labels); `docs/native/A11Y-AUDIT.md` (past plate contrast); `handoff/lanes/L4a.md`; `handoff/lanes/L9.md` on `claude/native-previews` (right edge unseen on phone).
- [ ] **7. Cycle weekday.** On a day with a logged session or rest due, note the weekday under the current/next plate and the Today wording. They should make sense together; report the exact two labels if they do not. The L2 note says the forecast can differ from the web when a rest is owed tomorrow. Source: `handoff/lanes/L2.md` (lead note 3).
- [ ] **8. Return from a workout.** After finishing a test workout, return to Today with VoiceOver on. Hear one short status change such as “Done today,” not the entire exercise list or a repeated announcement each time you revisit the tab. Sources: `docs/native/A11Y-AUDIT.md` (Today); `handoff/lanes/L4a.md` (on-device list).
- [ ] **9. Hero and glass at largest text.** With Largest Text on, the top screen-name text should wrap or grow without covering the first card. Drag beside the glass shape and scroll with one finger; scrolling should still work. With VoiceOver on, swiping past the shape should still reach the content. Sources: `docs/native/A11Y-AUDIT.md` (Hero, GlassHero and glass-pan device limits); `handoff/lanes/L4a.md`.

## Workout

- [ ] **10. Set fields on a narrow screen.** Open a test workout, then use Largest Text. For every set, load, reps, effort and the completion control must all be reachable without a field disappearing beyond the card. Try a small iPhone if available. This was a layout **blocker** in the code audit; it may remain until L4b. Source: `docs/native/A11Y-AUDIT.md` (Workout set rows).
- [ ] **11. Set names and tick.** With VoiceOver, move across a set row. The load field should include the unit, the effort field should explain RPE, and the completion control should say whether it is checked. With VoiceOver off, check whether the white tick on green stays distinct. Source: `docs/native/A11Y-AUDIT.md` (Workout labels and icon rendering).
- [ ] **12. Rest timer.** Complete a test set and listen with VoiceOver while the rest timer changes. It should announce a meaningful rest threshold once, without reading every second. At Largest Text, the exercise name and timer should not collide. Source: `docs/native/A11Y-AUDIT.md` (Workout timer; check on device).
- [ ] **13. Warm-up correction.** If the workout shows warm-up rungs, mark one complete and try to reach it again. A ticked rung is now a checkbox read as done; it cannot be un-ticked (the web cannot either). Record whether that is a problem. Source: `docs/native/A11Y-AUDIT.md` (Workout warm-ups).

## Finished

- [ ] **14. Grade at largest text.** Finish a test workout and view the grade at Largest Text. The grade letter, score and next card should all fit, with no overlap or cropping. Source: `docs/native/A11Y-AUDIT.md` (Finished; check on device); `handoff/lanes/L9.md` on `claude/native-previews` (browser grade card only).
- [ ] **15. Next-time advice.** With VoiceOver, swipe through any “Next time” rows. Each should keep the exercise name, advice and whether it was written into the plan together. Source: `docs/native/A11Y-AUDIT.md` (Finished).

## Celebration, odd-load question, cycle review (L5, made accessible by L4b)

- [ ] **L5-a. Celebration.** Finish a test workout with VoiceOver on. The celebration is read once (score and headline) and stays until you double-tap; then the grade card shows. With Reduce Motion on there is no celebration overlay. Source: `handoff/lanes/L4b.md`.
- [ ] **L5-b. Odd-load question.** If a finish asks about a load that looks wrong, the question is read first, Yes and No both work, and the answer line is spoken. Source: `handoff/lanes/L4b.md`.
- [ ] **L5-c. Cycle review.** Close a cycle (or open a held review) with VoiceOver on. Slides do not move on by themselves; each swipe reads one slide with "Slide n of N"; Next, Back and Close work. With Reduce Motion on you get the plain review. Source: `handoff/lanes/L4b.md`.
- [ ] **L5-d. New account.** Create an account from Welcome: the "Write these down now" panel stays until you tap "I have written them down" (item 1's bug, fixed by L5). Source: `handoff/lanes/L5.md`.

## History

- [ ] **16. Session cards.** With VoiceOver, move through a test session in History. Hear its date, workout name, grade if present, set count and volume as one item. It should say “1 set” (fixed on staging). Double-tap a card: the session detail opens (L12); Back returns to History. Sources: `docs/native/A11Y-AUDIT.md` (History); `handoff/lanes/L4a.md`; `handoff/lanes/L9.md` on `claude/native-previews` (wording bug).
- [ ] **17. History heading at largest text.** With Largest Text, the screen name and count should fit above the first card, with no overlap. Scroll beside the glass figure and confirm the page still moves. Sources: `docs/native/A11Y-AUDIT.md` (GlassHero and pan); `handoff/lanes/L4a.md` (on-device list).

## Records

- [ ] **18. Open a lift and go back.** In History tap **Records**, then a lift, then Back. With VoiceOver, focus should move to the lift heading on opening and the Record Book heading on return; you should hear the page change. Sources: `docs/native/A11Y-AUDIT.md` (Records focus); `handoff/lanes/L4a.md` (on-device list); `handoff/HANDOFF.md` LATEST (Records link).
- [ ] **19. Search for nothing.** In Records search for a made-up movement name. You should see “No matching movements”; with VoiceOver, hear the result count after you stop typing. Sources: `docs/native/A11Y-AUDIT.md` (Records search); `handoff/lanes/L4a.md`.
- [ ] **20. Record detail at largest text.** Open a lift with Largest Text. The Record Book title and count, then each band, value and date should wrap without covering each other. This was a layout **blocker** in the audit; its code fix still needs a phone check. Sources: `docs/native/A11Y-AUDIT.md` (Records); `handoff/lanes/L4a.md`; `handoff/lanes/L9.md` on `claude/native-previews` (browser only).

## Plan

- [ ] **21. Day and exercise reading.** With VoiceOver, swipe through a plan day. The day name should be a heading and say “today” when appropriate. An exercise should speak its name, sets, reps, load and note together, saying “sets of” rather than reading the multiplication sign. Sources: `docs/native/A11Y-AUDIT.md` (Plan); `handoff/lanes/L4a.md` (on-device list).
- [ ] **22. Long exercise at largest text.** With Largest Text, find a long exercise name. Its load should move below or wrap, rather than squeeze into or cover the name. Also check that the hero heading stays readable once. Sources: `docs/native/A11Y-AUDIT.md` (Plan and shared Hero); `handoff/lanes/L4a.md` (on-device list).

## Settings

- [ ] **23. Settings heading and rows.** At Largest Text, the heading and first card should not overlap. With VoiceOver, a row should speak its name and value together; the bottom Settings tab should remain easy to tap. Sources: `docs/native/A11Y-AUDIT.md` (shared Row, GlassHero and tabs); `handoff/lanes/L4a.md` (on-device list).
- [ ] **24. Recovery key.** With VoiceOver, find the Show/Hide control. It should say whether the key is hidden or shown, and the key row should not speak only a string of bullets. If you show it, check the spoken format privately; hide it again before any screenshot. Source: `docs/native/A11Y-AUDIT.md` (Settings key).
- [ ] **25. Sync and alerts.** If you have a **test account**, start sync and listen with VoiceOver. Success or failure should be announced once. Check that any native confirmation or error alert is reachable and returns focus sensibly. Do not delete an account for this check. Source: `docs/native/A11Y-AUDIT.md` (Settings sync and native alerts device limit).
- [ ] **26. Report a problem choices.** Open **Report a problem**. With VoiceOver, switch between **I need help**, **Something's broken**, and **An idea**; the chosen option should say it is selected. Source: `docs/native/A11Y-AUDIT.md` (ReportProblem choices); `handoff/lanes/L2.md` (three kinds).
- [ ] **27. Report validation.** Enter fewer than five characters and tap **Send**. The visible validation result should be spoken. If you have a test account and choose to send a harmless test report of five or more characters, the send result should be announced once; phone-only mode should explain that an account is needed. Sources: `docs/native/A11Y-AUDIT.md` (ReportProblem result; check on device); `handoff/lanes/L2.md` (validation); `handoff/HANDOFF.md` LATEST (send wiring and phone-only message); `handoff/lanes/L9.md` on `claude/native-previews` (browser only).
- [ ] **28. Units preview line.** Read the Units line. Its example should name the current unit and show what the heaviest logged set would become; no load should change merely from viewing this line. Source: `handoff/lanes/L2.md` (units display); `handoff/lanes/L9.md` on `claude/native-previews` (browser line only).
- [ ] **29. Unit switch, when L6 is merged.** With a **test workout saved**, choose the other unit under Settings > Training. First expect a confirmation with an example conversion and session count. Cancel once: nothing should change. Repeat and confirm: loads and the Units line should use the new unit. If no workout is logged, the change should happen immediately without a confirmation. Source: `handoff/lanes/L6.md` (UnitSwitch behavior; not device tested).
- [ ] **30. Unit undo, when L6 is merged.** After a test unit switch, use **Undo the switch to kilos/pounds**. Confirm that the earlier loads and unit return. A test workout added between switch and undo should remain, converted to the restored unit. The undo option is meant to last 30 days; do not change the phone clock just to test expiry. Source: `handoff/lanes/L6.md` (backup and undo; not device tested).
- [ ] **31. Switching during a workout, when L6 is merged.** Start a test workout and return to Settings without finishing it. A unit switch should refuse and say to finish or discard the workout first; loads should stay as they were. Source: `handoff/lanes/L6.md` (deliberate active-workout limit).

## Wave 3, batch 1 (merged 6 Dec ~21:20 UTC; copied from the lane notes)

### Workout depth (handoff/lanes/A.md)
- A-a. **Pair.** Plan a one-limb movement as a pair (or use one). Each set shows Left and Right lines
  with load, reps, RPE. Tap the tick with nothing typed: "Needs L reps, R reps before this set is
  done". Fill both sides; the tick folds the pair to one line. "Swap sides" moves the numbers.
- A-b. **Superset.** The superset is one card: "Superset A", A1 and A2, rounds. Ticking the first
  movement starts no rest; ticking the second does.
- A-c. **Rest controls.** After a tick: +30s, −30s, "I'm ready" all respond; "I'm ready" hides the bar.
- A-d. **Alarm.** With Rest alert set to buzz (web Settings), wait out a rest: one buzz and "Rest is
  up: NAME". With notify, lock the phone during a rest: a notification arrives when it is up (first
  time, allow notifications).
- A-e. **Switch.** "Switch exercise", type a name, pick a reason: the card shows the new name and
  "Instead of X today"; switching again offers the way back first.
- A-f. **Note.** Add a note to the exercise and to set 2; both show on the card and in the finished
  session on the web's History.
- A-g. **VoiceOver / Largest Text** on a pair: each box says "set 1 left, reps"; at Largest Text the
  sides stack and nothing is cut off.

### Today rest days and check-ins (handoff/lanes/B.md)
* Float-rest plan: Today > Take today as a rest day > confirm > rest screen shows; Cancel rest day returns it.
* After 22:30 (or your sleep time): Sleep button appears; Good night starts the clock; relaunch next morning shows "you woke up at" with the night; Save logs it; "I'm not asleep, cancel it" drops the clock.
* Energy card: tap Good; it disappears and stays gone for the day.
* VoiceOver: sheets are modal, every button is 44 pt, five energy words read as buttons.

### Plan editing (handoff/lanes/C.md)
* C-a: Plan > "Change your schedule": pick another split. The confirm sheet reads right; the day cards
  change; History still has every workout.
* C-b: "Build your own split": steppers are easy to tap, the keyboard does not hide the day-name field.
* C-c: "Arrange the rest days": add, move, remove; VoiceOver reads "Place 3, Rest day".
* C-d: Edit a day: Edit, up and down, Add, Delete. Fields scroll above the keyboard; percent weight "75%" is accepted.
* C-e: "What changed your plan": make an edit, find it, "Put back", and see the plan return.
* C-f: Large text: the buttons stack and nothing is cut off.

### Body and coach link numbers (handoff/lanes/E0b.md; the Body tab itself comes with lane E)
* E0b-a: Body tab numbers (hard sets this week, recovery %, verdict title) match the web app on the
  same account at the same time.
* E0b-b: after midnight local time, the check-ins and "sessions this week" roll over on the same
  day as the web (time zone).
* E0b-c: a coach link made on the phone shows the same plan, volume and records in the web reader,
  and no weight/sleep/niggles/notes unless switched on.

## Haptics and navigation (lead, 7 Dec)
- [ ] **H-1. Feel.** With Settings > Buzz on: switching tabs ticks; every button taps softly; Start workout presses firmer; ticking a set gives a quick two-step click; the rest ending gives a buzz plus two knocks (feel it in a pocket); a record on the grade card rolls up; finishing gives a long rising roll. Tell us any that feel too strong, too weak or too often.
- [ ] **H-2. Off means off.** Settings > Buzz off: nothing buzzes anywhere, including mid-workout.
- [ ] **N-1. Settings.** The tab bar shows Today, History, Body, Plan, Research. The gear at the top right of Today opens Settings; "‹ Today" comes back.

## How to report what you saw

For each problem, send the **item number**, one sentence about what you tapped and what happened, and a screenshot. Press the iPhone **side button + volume up** together to take one. Hide recovery keys, account IDs and personal details first. If the app did not open, or the issue is hard to show, run option **4** in `START_HERE.bat` on the PC and attach its `Element26-problem-report.txt` too. Say which iPhone model you used and whether VoiceOver or Largest Text was on. Source: `docs/native/IPHONE-PREVIEW.md` (Report a problem).
