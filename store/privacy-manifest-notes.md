# iOS privacy manifest notes — draft

`mobile/app.json` lists Expo, SQLite and Secure Store plugins, but has no app privacy manifest configuration. No iOS release binary has been audited here. The final `PrivacyInfo.xcprivacy` needs Apple's current rules and the built app plus bundled SDK manifests. Sources: `mobile/app.json`; `mobile/package.json`. [OWNER TO FILL: final PrivacyInfo.xcprivacy after required-reason API and SDK audit]

## Data flows to check

- On-device training state uses `expo-sqlite/kv-store`; the account credential uses `expo-secure-store`. Sources: `mobile/src/lib/storage.ts`; `mobile/src/lib/secure.ts`.
- Authenticated sync uses `fetch` to the configured account Worker; the Worker stores the account record and training blob in Cloudflare KV. Sources: `mobile/src/lib/api.ts`; `mobile/src/lib/config.ts`; `proxy/accountworker.js`; `wrangler.accounts.toml`.
- The account Worker reads client IP addresses for short-lived rate counters. This is a server operation; inspect final iOS network behavior before making Apple's declaration. Source: `proxy/accountworker.js` (`POST /account`, `POST /session`).
- `expo-notifications` is a dependency, while current native screens do not expose notification registration. The web account Worker contains push routes. Sources: `mobile/package.json`; `mobile/src/app/`; `proxy/accountworker.js` (`/push`).

## Release checks for the owner

1. Inspect the built iOS app and each SDK's bundled privacy manifest and required-reason API use. Source baseline: `mobile/package.json`; `mobile/app.json`. [OWNER TO FILL: final PrivacyInfo.xcprivacy after required-reason API and SDK audit]
2. Confirm the final native feature set before filling App Store Connect answers. Source baseline: `mobile/src/app/`; `store/app-privacy-answers.md`. [OWNER TO FILL: final iPhone feature and SDK inventory before submission]
3. Publish the approved policy at [OWNER TO FILL: public privacy policy URL] and deletion instructions at [OWNER TO FILL: public account deletion instructions URL]. Source requirement: `docs/native/ASSESSMENT.md` (store blockers).
