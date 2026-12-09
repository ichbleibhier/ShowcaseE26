# iOS privacy manifest notes

The manifest is configured in `mobile/app.json` under `expo.ios.privacyManifests` (Expo SDK 58 reads it when it generates the iOS project; docs: https://docs.expo.dev/guides/apple-privacy.md, checked 6 Dec 2026). `npx expo config --type introspect` in `mobile/` prints the block under the iOS config, so it reaches the iOS build config. **No iOS binary was built**, so the generated `PrivacyInfo.xcprivacy` and Apple's upload check have not been seen. Test: `mobile/__tests__/privacy.test.ts`.

## What is declared

| Manifest key | Value | Why (source) |
|---|---|---|
| `NSPrivacyTracking` / `NSPrivacyTrackingDomains` | `false` / `[]` | No advertising, analytics or cross-app tracking code in `mobile/src/` or `mobile/package.json`; the only network target is the account Worker (`mobile/src/lib/api.ts`, `mobile/src/lib/config.ts`). |
| Collected: `Name`, `UserID` | linked, not tracking, `AppFunctionality` | Display name and account ID/key sent to the account Worker: `mobile/src/lib/api.ts` (`createAccount`, `verifyAccount`), `proxy/accountworker.js`. |
| Collected: `Fitness` | same | Plans, sets, loads, reps, effort synced by `pushData`: `mobile/src/lib/api.ts`, `mobile/src/state/AppState.tsx`. |
| Collected: `OtherUserContent` | same | Plan and session notes inside the synced state: `mobile/src/lib/workout.ts`. |
| Collected: `CustomerSupport`, `OtherDiagnosticData` | same | Problem report text, masked errors, app/system version, only when the user sends one: `mobile/src/app/(tabs)/settings.tsx` (`report`), `mobile/src/lib/api.ts` (`sendReport`), `mobile/src/lib/diagnostics.ts`. |
| Accessed API: `UserDefaults` `CA92.1` | | Own app-only settings. Used by `react-native` (`React/Resources/PrivacyInfo.xcprivacy`), `expo-constants`, `expo-notifications` (their shipped manifests) and by `expo-video`, which uses `UserDefaults.standard` in `expo-video/ios/Cache/VideoCacheManager.swift` and ships **no** manifest. |
| Accessed API: `FileTimestamp` `C617.1`, `0A2A.1`, `3B52.1` | | `C617.1`: `react-native`, `boost`, `glog`, `RCT-Folly`, `cxxreact`, `expo-application`. `0A2A.1`, `3B52.1`: `expo-file-system` (a dependency of `expo`). |
| Accessed API: `SystemBootTime` `35F9.1` | | `react-native` (`ReactCommon/react/timing`) and `boost`, for elapsed-time measurement. |
| Accessed API: `DiskSpace` `E174.1`, `85F4.1` | | `expo-file-system` (`node_modules/expo/node_modules/expo-file-system/ios/PrivacyInfo.xcprivacy`). |

Expo's guide says Apple does not reliably read manifests of static CocoaPods, so reasons used by dependencies are repeated in the app's own manifest. The reason codes above were copied from the `PrivacyInfo.xcprivacy` files in `mobile/node_modules/` (checked after `npm ci`), not from memory. The app's own code (`mobile/src/`) calls none of these APIs directly; it uses `expo-sqlite/kv-store` and `expo-secure-store`, which ship no manifest and no required-reason API calls were found in their iOS sources.

## Not declared, on purpose

- `Health` (body measurements, sleep, injuries pulled from a web account), and `CrashData`: `store/app-privacy-answers.md` lists these as "potentially" or "recheck". Declaring either is a business decision. [OWNER TO FILL: decide whether the phone's re-upload of web body, sleep and injury data counts as Health, and whether a crash message in a problem report counts as Crash Data; then add the type to `ios.privacyManifests` and to `mobile/__tests__/privacy.test.ts`]
- `expo-notifications` ships its own manifest; the phone only schedules local notifications (reminders, rest alarm: `mobile/src/ui/reminders/notify.ts`, `mobile/src/ui/workout/restAlarm.ts`) and never registers for push. No push-related data type is declared. [OWNER TO FILL: final iPhone feature and SDK inventory before submission]
- `expo-dev-client` / dev launcher use `UserDefaults` too but belong to development builds only. [OWNER TO FILL: confirm the release build excludes dev-client code]

## Release checks for the owner

1. After the first real iOS build, open the generated `PrivacyInfo.xcprivacy` and the "Privacy Report" in Xcode, and read Apple's upload email; add any reason Apple names. [OWNER TO FILL: final PrivacyInfo.xcprivacy after required-reason API and SDK audit]
2. Re-run this audit whenever a package in `mobile/package.json` changes.
3. Publish the approved policy at [OWNER TO FILL: public privacy policy URL] and deletion instructions at [OWNER TO FILL: public account deletion instructions URL].

## Data flows (unchanged)

- On-device state: `expo-sqlite/kv-store` (`mobile/src/lib/storage.ts`); credential: `expo-secure-store` (`mobile/src/lib/secure.ts`).
- Sync and reports: `fetch` to the account Worker; stored in Cloudflare KV (`proxy/accountworker.js`, `wrangler.accounts.toml`). The Worker reads client IPs for short-lived rate counters (`POST /account`, `POST /session`); the manifest declares no Location or device identifier.
