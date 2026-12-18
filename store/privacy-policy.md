# ELEMENT 26 privacy policy — draft

> The reader-facing policy, shown in both apps and published as `privacy.html`, is index.html `PRIVACY_POLICY` (owner #35, 18 Dec 2026). This file is the developer draft with the source of each fact. Since 18 Dec the apps also have voice logging: speech becomes text through Apple (on the phone where possible) or the browser's own service; Element 26 receives only the words and keeps no audio.


Effective date: [OWNER TO FILL: policy effective date]
Publisher and data controller: [OWNER TO FILL: publisher legal name and data-controller identity]
Address: [OWNER TO FILL: publisher postal address and jurisdiction]
Contact: [OWNER TO FILL: privacy and support contact email or URL]
Public policy: [OWNER TO FILL: public privacy policy URL]

This draft describes the current iPhone app. You may use it only on this phone, without an account; that data is not backed up. If you create or sign in to an account, the app syncs through its account service. Sources: `mobile/src/app/welcome.tsx`; `mobile/src/app/(tabs)/settings.tsx`; `mobile/src/state/AppState.tsx`.

## Data handled

- Training plans and exercises, workout dates and times, sets, weights, repetitions, effort ratings and plan or session notes. An unfinished workout stays in a separate local record until finished. Sources: `mobile/src/lib/workout.ts`; `mobile/src/lib/storage.ts`; `mobile/src/state/AppState.tsx`.
- An existing web account's training document may also contain preferences, bodyweight and tape measurements, sleep or energy check-ins, injuries or soreness, and research bookmarks. The phone can pull that whole document and later sync it, even where its current screens do not collect those fields. The legacy GitHub token is removed from the sync body. Sources: `index.html` (`defaultState`, `syncSafeState`, `researchState`); `mobile/src/lib/sync.ts` (`reconcile`); `mobile/src/lib/api.ts` (`syncSafeState`).
- Account display name, account ID and recovery key. The account Worker stores the name, creation time and a SHA-256 hash of the key. There is no email, password or reset flow. Sources: `mobile/src/app/welcome.tsx`; `mobile/src/lib/secure.ts`; `proxy/accountworker.js` (`POST /account`, `auth`).
- Local sync timestamps, retry counts and errors. Sources: `mobile/src/lib/storage.ts`; `mobile/src/lib/sync.ts`.
- The account Worker uses connecting IP addresses for account-creation and failed sign-in rate counters, which expire after 7,200 seconds. The repository does not establish Cloudflare's operational-log retention. Source: `proxy/accountworker.js` (`POST /account`, `POST /session`). [OWNER TO FILL: Cloudflare operational log and IP-address retention]
- Code can retain up to 30 masked recent errors, with time and screen, on the phone. They leave the phone only in a problem report the user chooses to send (below). Sources: `mobile/src/lib/diagnostics.ts`; `mobile/src/app/(tabs)/settings.tsx`.
- Problem reports (Settings → Report a problem, signed-in users only): the typed text, the report type, app version, phone system and version, units, number of sessions logged, split name, progression setting, and up to 5 recent masked error messages, sent with the account ID to the account Worker, which stores them as a support record. No workouts, loads or notes. Sources: `mobile/src/app/(tabs)/settings.tsx` (`report`); `mobile/src/lib/api.ts` (`sendReport`); `proxy/accountworker.js` (`POST /report`).

## Use, storage and sharing

The app saves training state and the unfinished workout in on-device SQLite. It saves the ID and recovery key in iOS Keychain with `WHEN_UNLOCKED_THIS_DEVICE_ONLY`. A signed-in phone pulls and pushes the training document to the Cloudflare account Worker, which stores one JSON data blob per account in Cloudflare KV. The key authenticates requests; the service stores its hash in the account record. Sources: `mobile/src/lib/storage.ts`; `mobile/src/lib/secure.ts`; `mobile/src/lib/api.ts`; `mobile/src/lib/sync.ts`; `mobile/src/lib/config.ts`; `proxy/accountworker.js` (`auth`, `/data`); `wrangler.accounts.toml`.

As of 9 December 2026 the iPhone app also has these network features, each started by the user: (1) **Coach share links** (`mobile/src/ui/shares/`, signed-in accounts only): a link sends a selected snapshot to the account Worker; body, sleep, injury and note extras are off by default; the link expires or can be revoked. (2) **Plan import** (`mobile/src/ui/plan/import/`): the file or text the user picks is sent through the Cloudflare plan-reader Worker to Google's Gemini service, with no account needed, and the app says plainly when the phone is offline and nothing was sent. (3) **Research tab** (`mobile/src/ui/research/`): the app downloads the public paper feed from the research Worker; no training data is sent, and the saved/read lists and personal ordering stay on the phone. (4) **Reminders and the rest alarm** are scheduled on the phone as local notifications; the app does not register for push and sends no device token anywhere. A problem report sends typed text and diagnostics to the account Worker. The research Worker processes public paper records with Gemini. The web app no longer loads fonts from Google: type is served from the app's own files. Sources: `mobile/src/ui/shares/client.ts`; `mobile/src/lib/planimport.ts`; `mobile/src/ui/research/client.ts`; `mobile/src/ui/reminders/notify.ts`; `mobile/app.json`; `index.html` (`shareSnapshot`, `sendReport`, `AI_PROXY`, `researchSignals`); `proxy/accountworker.js` (`/share`, `/report`); `proxy/gemini-worker.js`; `proxy/research-worker.js`; `wrangler.research.toml`. [OWNER TO FILL: final iPhone feature and SDK inventory before submission]

No native advertising or analytics SDK appears in `mobile/package.json`, and no corresponding native flow was found in `mobile/src/`. This source review is not a network audit of a release build. Source: `mobile/package.json`; `mobile/src/`. [OWNER TO FILL: final App Store Connect privacy answers after release-build audit]

## Retention and deletion

The account Worker sets no expiry on the account record or training blob. The owner must set a retention policy, including backup deletion timing. Source: `proxy/accountworker.js` (`POST /account`, `PUT /data`). [OWNER TO FILL: retention and backup deletion period for account data]

In the iPhone app, Settings → Delete account calls `DELETE /account`; on success, the app clears its SQLite data and Keychain credential. The Worker removes the account blob and record, share links, push records, scheduled reminders and account problem reports. Signing out clears this phone's copy while leaving the server account. A phone-only user can choose Erase. If server deletion fails, the app shows an error and keeps the local copy. Sources: `mobile/src/app/(tabs)/settings.tsx`; `mobile/src/state/AppState.tsx`; `mobile/src/lib/api.ts`; `mobile/src/lib/storage.ts`; `mobile/src/lib/secure.ts`; `proxy/accountworker.js` (`DELETE /account`). Public deletion instructions: [OWNER TO FILL: public account deletion instructions URL].

For privacy questions, contact [OWNER TO FILL: privacy and support contact email or URL].
