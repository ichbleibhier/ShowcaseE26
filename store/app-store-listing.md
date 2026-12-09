# App Store Connect listing draft: Element 26 for iPhone

Source snapshot: `claude/native-mobile` at the K3 branch point, 6 December 2026. This describes the routes in `mobile/src/app/` and their `mobile/src/ui/` components. Review against the final release build before entering any field. Apple's current [app-information limits](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information/), [version-field limits](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/), [screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/) and [age-rating definitions](https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/) were checked for this draft.

## Listing fields

| Field | Draft | Limit and count |
|---|---|---|
| App name | Element 26 | Apple: 2–30 characters; **10 characters**. Matches `mobile/app.json` (`expo.name`). |
| Subtitle | Log strength workouts | Apple: 30 characters; **21 characters**. |
| Keywords | weightlifting,sets,reps,records,exercise,fitness,rest,workout,training | Apple: 100 **bytes**; **70 ASCII characters / 70 bytes**, including commas. Each keyword exceeds two characters; none repeats the app name or subtitle verbatim. |

**Promotional text** (Apple limit: 170 characters; draft: 144 characters):

> Log sets from your plan, check your rest time, and see your records. Use the app on this phone or sign in to bring your plan and history across.

**Description** (Apple limit: 4,000 characters; plain text):

> Element 26 is a strength workout log. Today shows your next session and your place in the cycle when a plan is on your phone. Open a workout to log load, reps and effort for each set. See warm-up steps, rest time and exercise tips as you train.
>
> When you finish, see your workout grade, any records you set and what the plan says for next time. History keeps your saved sessions. The Record Book shows your best lifts and a page for each movement. Plan shows your current split and its exercises.
>
> You can use the app on this phone without an account. The Plan tab can build a plan on the phone or read one from a file or text you pick (this sends the document to our plan-reader service, and needs a connection). If you already have an Element 26 account, sign in with your ID and recovery key to bring your plan and history across. Keep both somewhere safe; there is no email reset.

The feature claims above come from `mobile/src/app/(tabs)/index.tsx`, `workout.tsx`, `finished.tsx`, `(tabs)/history.tsx`, `records.tsx`, `(tabs)/plan.tsx`, `welcome.tsx`, and `mobile/src/ui/records/RecordBook.tsx`. `docs/native/FEATURE-GAPS.md` confirms that native plan building/editing, Body, Research, sharing, reminders and import are not current phone screens; none is promised here.

**Primary category suggestion:** Health & Fitness. The app's current screens centre on logging strength workouts and reviewing training (`mobile/src/app/workout.tsx`, `finished.tsx`, `(tabs)/history.tsx`). This is a suggestion for the owner, not a claim of a medical function.

## Age-rating questionnaire draft

Apple determines the displayed rating from the questionnaire, and its categories and regional results can change. These are answers for the **current native routes**, not a final age rating or a minimum-use-age decision. Confirm them against the release build and the owner's age policy (`store/terms.md`).

| Apple content question | Draft answer | Code reason |
|---|---|---|
| Health or wellness topics | **Yes** | Exercise tips, set targets, rest windows and post-workout advice appear in `mobile/src/app/workout.tsx`, `finished.tsx` and `mobile/src/lib/coach.ts`. Apple's definition includes exercise recommendations. |
| Medical or treatment information | **None found** | The current routes show training advice and grades; no diagnosis, medication or treatment screen is present in `mobile/src/app/`. Review the final coach copy before submission. |
| Unrestricted web access | **No** | No browser route or free webpage navigation appears in `mobile/src/app/`; the Research tab (`mobile/src/ui/research/`) shows a downloaded paper feed inside the app and opens no web pages. |
| User-generated content distributed to others; social media; messaging/chat | **No** | Workouts and notes remain in the user's log or account sync; `mobile/src/app/` has no public post, feed, coach-link, chat or messaging screen. `docs/native/FEATURE-GAPS.md` lists sharing as missing. A private support report in `(tabs)/settings.tsx` is not a public feed. |
| Shared location; advertising | **No** | No location-sharing or ad surface appears in `mobile/src/app/`; `mobile/package.json` and `mobile/src/lib/api.ts` show no native ad flow. Confirm bundled SDK behavior in the release audit (`store/app-privacy-answers.md`). |
| Parental controls; age assurance | **No** | `welcome.tsx` offers account access or phone-only use, with no age check or parent controls. The owner's minimum age remains `[OWNER TO FILL: minimum user age and any age restrictions]`. |
| Profanity, horror, alcohol/tobacco/drugs, dating, sexual or nude content, violence, weapons | **None found** | The inspected native routes and UI show training data, illustrations and support controls; no such content screen or media was found. Recheck release assets and any new route. |
| Gambling, simulated gambling, loot boxes, contests | **No** | Records in `mobile/src/ui/records/RecordBook.tsx` compare only the user's lifts. No wager, randomized purchase, other-user ranking or contest route appears in `mobile/src/app/`. |

## App Review notes draft

1. On Welcome, choose **Use on this phone only**. No account, purchase or subscription is required to open the app (`mobile/src/app/welcome.tsx`; no purchase route in `mobile/src/app/`). On a fresh phone-only install, Today says **No plan on this phone yet**. The current iPhone app does not build a plan (`mobile/src/app/(tabs)/index.tsx`; `docs/native/FEATURE-GAPS.md`).
2. To review the workout, Finished, History and Record Book screens with a plan, choose **Sign in** on Welcome and use the dedicated review account: `[OWNER TO FILL: App Review test account ID and recovery key with a sample plan and sample sessions]`. This is a test account; do not provide a real user's credentials. The account is an optional way to bring an existing Element 26 plan and history to the phone and keep them synced (`mobile/src/app/welcome.tsx`; `mobile/src/state/AppState.tsx`; `mobile/src/lib/api.ts`).
3. From Today, tap **Start workout**, enter sample set values, then **Finish workout** to see the grade. History opens the saved session list and its **Records** button opens the Record Book (`mobile/src/app/(tabs)/index.tsx`, `workout.tsx`, `finished.tsx`, `(tabs)/history.tsx`).
4. There is no in-app payment or subscription control in the current native routes. The owner must set the App Store price separately. Do not describe the app as free in the public listing until that decision is made.
5. **Settings > Report a problem** sends a report only from a signed-in account. **Settings > Delete account** removes an account after confirmation; phone-only Settings offers local Erase (`mobile/src/app/(tabs)/settings.tsx`; `store/account-deletion.md`). The reviewer need not delete the review account.

Do not submit these notes until the review test account actually works in the release build. The source review cannot confirm that a fresh account-creation flow, sync, or screenshots work on an iPhone.

## URLs and rights

| App Store Connect field | Value to supply |
|---|---|
| Support URL (required; must lead to contact information) | `[OWNER TO FILL: public support URL with contact information]` |
| Marketing URL (optional) | `[OWNER TO FILL: public marketing URL, or omit this optional field]` |
| Privacy Policy URL (required for iOS; already tracked in `store/README.md`) | `[OWNER TO FILL: public privacy policy URL]` |
| Copyright (required; Apple adds the © symbol automatically) | `[OWNER TO FILL: copyright year and rights holder]` |

## Screenshot plan

Use screenshots from the **release iPhone app**, with sample data created for review and no real account ID, recovery key or private note visible. Expo Go and browser previews are not App Store screenshots. In this order:

1. **Today:** next session and cycle strip (`mobile/src/app/(tabs)/index.tsx`, `mobile/src/ui/today/CycleStrip.tsx`).
2. **Workout:** exercise, set fields, warm-up and rest time (`mobile/src/app/workout.tsx`).
3. **Finished:** workout grade and a record or next-time row if the sample session produces one (`mobile/src/app/finished.tsx`). Do not fabricate a record.
4. **History:** saved sample sessions and the Records entry (`mobile/src/app/(tabs)/history.tsx`).
5. **Record Book:** a lift detail with a real sample record (`mobile/src/ui/records/RecordBook.tsx`).
6. **Plan:** current split and exercise rows (`mobile/src/app/(tabs)/plan.tsx`).

Apple currently requires **at least one iPhone with Dynamic Island (medium display)** screenshot: accepted portrait sizes **1179 × 2556** or **1206 × 2622** pixels. Supply this ordered set at one accepted size; Apple allows up to 10 per device size and may scale consistent UI to smaller sizes. The iPhone with Dynamic Island (large display) accepts **1260 × 2736**, **1290 × 2796**, or **1320 × 2868** portrait pixels if a separate set is desired. `mobile/app.json` has `ios.supportsTablet: false`, so an iPad screenshot is not planned; recheck that setting for the final binary. Source: [Apple screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/).

## Words to check against copytells

- **“next-time advice”**: the Finished screen has “Next time” rows (`mobile/src/app/finished.tsx`). Check that “advice” still fits the shipped coaching copy and Apple's health-topic answer.
- No stock AI phrase from `tests/specs/copytells.mjs` or `tools/copy/tells.mjs` is intended in the public fields. The owner should read the final fields aloud alongside the release screens.
