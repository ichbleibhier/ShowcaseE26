# ELEMENT 26 store documents

Drafts for the iPhone app on `claude/native-mobile`, reviewed against source on 6 December 2026. The owner must approve the legal text and verify the final release build. Sources: `handoff/PARALLEL.md` (L3 brief); `docs/native/ASSESSMENT.md` (store blockers); `mobile/app.json`.

- [Privacy policy](privacy-policy.md)
- [Terms](terms.md)
- [Account deletion](account-deletion.md)
- [Apple App Privacy answers](app-privacy-answers.md)
- [Privacy manifest notes](privacy-manifest-notes.md): the manifest itself is `ios.privacyManifests` in `mobile/app.json`, tested by `mobile/__tests__/privacy.test.ts`
- [App Store listing draft](app-store-listing.md) — new owner fields: `[OWNER TO FILL: App Review test account ID and recovery key with a sample plan and sample sessions]`; `[OWNER TO FILL: public support URL with contact information]`; `[OWNER TO FILL: public marketing URL, or omit this optional field]`; `[OWNER TO FILL: copyright year and rights holder]`.

## Every owner placeholder

1. `[OWNER TO FILL: publisher legal name and data-controller identity]`
2. `[OWNER TO FILL: publisher postal address and jurisdiction]`
3. `[OWNER TO FILL: privacy and support contact email or URL]`
4. `[OWNER TO FILL: public privacy policy URL]`
5. `[OWNER TO FILL: public account deletion instructions URL]`
6. `[OWNER TO FILL: policy effective date]`
7. `[OWNER TO FILL: governing law and dispute venue]`
8. `[OWNER TO FILL: minimum user age and any age restrictions]`
9. `[OWNER TO FILL: retention and backup deletion period for account data]`
10. `[OWNER TO FILL: Cloudflare operational log and IP-address retention]`
11. `[OWNER TO FILL: final iPhone feature and SDK inventory before submission]`
12. `[OWNER TO FILL: final App Store Connect privacy answers after release-build audit]`
13. `[OWNER TO FILL: final PrivacyInfo.xcprivacy after required-reason API and SDK audit]` (manifest drafted in `mobile/app.json`; no iOS build checked yet)
14. `[OWNER TO FILL: decide whether to declare Health and Crash Data in the manifest]` (see `privacy-manifest-notes.md`)
15. `[OWNER TO FILL: confirm the release build excludes dev-client code]`

The account record and data blob have no TTL in `proxy/accountworker.js`.

**Refreshed 9 December 2026 (lane QP).** The phone now has a plan builder and plan import, the Research tab, coach share links and local reminders (see the policy's feature paragraph). The earlier drafts said these were web-only; the policy, terms, listing, privacy answers and manifest notes now match the code. Still the owner's: every placeholder above, the final App Store Connect answers (plan import to Google Gemini is the one to look at twice), and a check of the release build. Nothing has been submitted.
