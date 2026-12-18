# Decisions for the owner: native iPhone app

This is a decision queue, not an instruction to buy, deploy or publish. It uses `claude/native-staging` at the K4 branch point. The older `docs/native/FEATURE-GAPS.md` is a snapshot: staging now has a Research tab and L5's finish flow (`handoff/HANDOFF.md:71–87`). Ask the owner **one question at a time**, as required by `handoff/HANDOFF.md:455`. Every default below is a suggestion only. Each option names its material money, time, privacy or maintenance cost; where a dimension is absent, no new cost is claimed in that dimension.

## 1. Apple Developer membership and TestFlight timing (N-01)

**Question:** When do you want to enrol in the Apple Developer Program, and in whose name?

**Why it matters:** A signed iPhone build, TestFlight and App Store submission wait on the owner's enrolment and agreements; an Expo Go preview can be used meanwhile.

**Options:**

- Enrol before the next device-build pass. **Cost:** check current price and terms; owner time for identity and agreements. **Users:** a signed build and TestFlight can be tested sooner.
- Keep using Expo Go, then enrol when release features are settled. **Cost:** no membership payment yet, but later testing and submission move back. **Users:** testers remain limited to the Expo Go route.
- Pause iPhone release. **Cost:** no membership payment; release work waits. **Users:** no native store build.

**Facts:** `docs/native/ASSESSMENT.md:193–196,284–289` names membership and real-device testing as blockers (its quoted price is historical; check current price). `docs/native/IPHONE-PREVIEW.md:1–8,99–107` describes free Expo Go preview. **Web today:** the PWA runs without an Apple membership (`handoff/HANDOFF.md:458–463`). **SUGGESTED, owner decides:** use Expo Go for current checks; enrol before committing to a signed-build and TestFlight date.

## 2. Business, legal, privacy and review details (N-02)

**Question:** Which approved identity, contacts, policies, disclosures and review details should the stores use?

**Why it matters:** The privacy policy, support and deletion URLs, App Store listing, age answers, privacy manifest and review access cannot be finalized from code alone.

**Options:**

- Supply and approve the details now, with any legal review you want. **Cost:** owner time; legal help may cost money, so check current price. **Users:** published contact, rights and privacy terms are available at release.
- Supply a staged set of details and hold submission until the release-build privacy audit. **Cost:** more review time, no invented disclosures. **Users:** release waits for accurate final notices.
- Defer these decisions and release. **Cost:** no immediate legal-review spend; store submission remains blocked. **Users:** no store listing yet.

**Facts to settle:** Every distinct `[OWNER TO FILL]` in `store/` is below, grouped by who needs the answer. Repeated appearances across store files need one consistent answer.

- **Identity and policy** (`store/README.md:14–23`; `docs/native/ASSESSMENT.md:195–198,284–289`): `[OWNER TO FILL: publisher legal name and data-controller identity]`; `[OWNER TO FILL: publisher postal address and jurisdiction]`; `[OWNER TO FILL: privacy and support contact email or URL]`; `[OWNER TO FILL: public privacy policy URL]`; `[OWNER TO FILL: public account deletion instructions URL]`; `[OWNER TO FILL: policy effective date]`; `[OWNER TO FILL: governing law and dispute venue]`; `[OWNER TO FILL: minimum user age and any age restrictions]`; `[OWNER TO FILL: retention and backup deletion period for account data]`; `[OWNER TO FILL: Cloudflare operational log and IP-address retention]`.
- **Release privacy** (`store/README.md:24–28`; `store/privacy-manifest-notes.md:21–30`): `[OWNER TO FILL: final iPhone feature and SDK inventory before submission]`; `[OWNER TO FILL: final App Store Connect privacy answers after release-build audit]`; `[OWNER TO FILL: final PrivacyInfo.xcprivacy after required-reason API and SDK audit]`; `[OWNER TO FILL: decide whether to declare Health and Crash Data in the manifest]`; `[OWNER TO FILL: decide whether the phone's re-upload of web body, sleep and injury data counts as Health, and whether a crash message in a problem report counts as Crash Data; then add the type to `ios.privacyManifests` and to `mobile/__tests__/privacy.test.ts`]`; `[OWNER TO FILL: confirm the release build excludes dev-client code]`. The two Health/Crash placeholders describe the same decision at different detail levels.
- **Listing and review** (`store/README.md:10`; `store/app-store-listing.md:45–61`): `[OWNER TO FILL: App Review test account ID and recovery key with a sample plan and sample sessions]`; `[OWNER TO FILL: public support URL with contact information]`; `[OWNER TO FILL: public marketing URL, or omit this optional field]`; `[OWNER TO FILL: copyright year and rights holder]`. Never use a real user's key.

**Web today:** the web app has account deletion, reporting and a live move notice, while the store documents remain drafts (`handoff/HANDOFF.md:516–526`; `store/README.md:1–3`; `store/privacy-policy.md:29–35`). **SUGGESTED, owner decides:** approve identity and public URLs early, then approve data disclosures only after the release-build audit.

## 3. Release scope, owner review and phone checks

**Question:** Which native features and review results must be complete before the first store submission?

**Why it matters:** This sets a finish line for lanes A–J, screenshots, the device checklist and the lead's staging-to-tested promotion.

**Options:**

- Release after the current core screens, accessibility fixes and real-phone checks pass; leave later features out of the listing. **Cost:** shorter build time, smaller feature set. **Users:** core workout use arrives sooner.
- Wait for the full web feature set. **Cost:** substantially more build, privacy and maintenance work. **Users:** more features at first release, later availability.
- Set a named middle scope after reviewing R16–R19 and the iPhone checklist. **Cost:** owner review time; development follows that list. **Users:** a clearer first-release promise.

**Facts:** `handoff/HANDOFF.md:20–29` separates unverified staging from tested native; `:121–124,256–263` lists pending owner review; `docs/native/FEATURE-GAPS.md:146–152` warns that gaps are not promises; `docs/native/DEVICE-CHECKS.md:1–9` is the phone walkthrough. **Web today:** the PWA has the broader Body, importer, sharing and reminder surfaces listed in `docs/native/FEATURE-GAPS.md:84–138`. **SUGGESTED, owner decides:** set a first-release scope after phone checks, and keep the public listing limited to what that build actually does.

## 4. iPhone bundle ID (N-04)

**Question:** Should the first store build keep `io.github.ichbleibhier.element26` or use an identifier tied to a domain you control?

**Why it matters:** Signing, app records and future updates depend on the identifier; changing it after upload would make a different app record.

**Options:**

- Keep the current ID. **Cost:** less setup now; the name remains tied to the GitHub namespace. **Users:** continuity with the current build identity.
- Change it before the first upload. **Cost:** owner choice and build/configuration time; check any domain cost. **Users:** the new ID becomes the stable store identity.

**Facts:** `mobile/app.json:11–16` sets the current ID. `docs/native/ASSESSMENT.md:284–292` calls this N-04 and notes the first-upload boundary. **Web today:** the website has a web origin rather than an iOS bundle ID (`handoff/HANDOFF.md:271–279`). **SUGGESTED, owner decides:** keep the current ID if the owner is content with it; decide before the first store upload.

## 5. Tab order and Settings location
**DECIDED (owner, 6 Dec 2026): match the web.** Today, History, Body, Plan, Research, then Settings. Applied on staging: Today, History, Body, Plan, Research. **Owner, 7 Dec 2026: Settings is not in the tab bar**; it opens from a gear on Today's header, as on the web. Check the five tab targets and the gear on the iPhone.

**Question:** Should the phone's tabs follow the web order when Body is added, or keep the current phone order?

**Why it matters:** The lead's navigation wiring and lanes C/E/H need a stable destination order; changing it later affects screenshots and accessibility checks.

**Options:**

- Match the web: Today, History, Body, Plan, Research, with Settings reached elsewhere. **Cost:** UI/navigation work and device checks; **users:** familiar order across web and phone.
- Keep phone order: Today, Plan, History, Research, Settings, adding Body through another entry point. **Cost:** less tab change now; **users:** a different path from the web and possibly one extra tap to Body.
- Decide after a phone prototype of both. **Cost:** prototype and owner-review time; **users:** final order follows observed ease of use.

**Facts:** `index.html:8859–8895` puts web Today, History, Body, Plan and Research in its bar; `mobile/src/app/(tabs)/_layout.tsx:17–21` puts phone Today, Plan, History, Research, Settings. `docs/native/FEATURE-GAPS.md:84–89` still lists Body as native work. **Web today:** five tabs in that web order. **SUGGESTED, owner decides:** match the web once Body exists, subject to a real-phone tab-target check.

## 6. Native coach sharing and link behavior
**DECIDED (owner, 7 Dec 2026, ~23:50 UTC): "Yes links open in browser".** Signed-in users can create, list and revoke expiring read-only coach links on the phone, with the web's privacy defaults (body, sleep, injury and notes off unless turned on). Links open in a browser; no universal links in this release.


**Question:** Should the phone create coach links, and should links open inside the phone app?

**Why it matters:** Lane I needs a privacy choice, snapshot rules, a viewer path and possibly universal-link setup before implementing the UI.

**Options:**

- Let signed-in users create and revoke links, with optional body/sleep/injury/notes off by default; open links in a browser. **Cost:** native UI, privacy review and maintenance; **users:** share a read-only snapshot without a deep-link setup.
- Add the same sharing plus universal links into the app. **Cost:** extra domain, association, routing and device-testing work; **users:** app opens the shared view when installed.
- Leave sharing on the web for the first release. **Cost:** little native work now; **users:** use the web app for coach links.

**Facts:** `docs/native/FEATURE-GAPS.md:126–131` says the native route is missing and universal links need a choice. `index.html:67001–67027,67169–67180,67199–67229` shows expiry, extras off by default, credential checks and create/list/revoke calls. `proxy/accountworker.js:614–715` has share routes. **Web today:** signed-in users can make expiring, revocable read-only links; the usual window is 30 days (`index.html:67001–67021`). **SUGGESTED, owner decides:** browser-opening links first, with web privacy defaults and explicit review before adding app links.

## 7. Reminders: on-phone alerts or server push
**DECIDED (owner, 8 Dec 2026, ~00:00 UTC): "Yes phone only".** Opt-in reminders scheduled on the phone (local notifications); no server push, no Worker change, in this release.


**Question:** Should the first phone release schedule reminders on the device, add server push, or wait?

**Why it matters:** Lane J's permission flow and service design depend on this; server push needs Worker changes and a separately approved deploy.

**Options:**

- On-phone reminders only, when the user opts in. **Cost:** permission, scheduling and device testing; no new server deploy. **Users:** alerts are managed on that phone; delivery depends on device settings.
- On-phone reminders plus server push. **Cost:** APNs/FCM setup, key handling, Worker/API work, deploy approval and ongoing maintenance; check current service prices. **Users:** server-scheduled alerts can reach a subscribed device.
- No native reminders yet. **Cost:** less build and privacy work; **users:** no phone reminder control in the first release.

**Facts:** `docs/native/FEATURE-GAPS.md:133–138` says the dependency exists but no native route/schedule does; `docs/native/ASSESSMENT.md:193–200` identifies APNs/FCM and a Worker deploy for push. `proxy/accountworker.js:716–836` has web-push routes. **Web today:** `index.html:29722–29755,29889–29920` computes reminders and posts a schedule to the service. **SUGGESTED, owner decides:** opt-in on-phone reminders first; treat server push as a separately approved service project.

## 8. AI/PDF plan import on the phone
**DECIDED (owner, 7 Dec 2026, ~19:00 UTC): "Yes and also make a manual one".** The phone gets BOTH: AI import of a picked file or pasted text through the existing plan-reader proxy (the plan's text is sent to the AI service; say so plainly in the app before sending, with a review-and-confirm step before the plan is adopted), AND a manual plan builder with no AI. Any proxy/Worker change the phone needs (for example its origin allow-list) is prepared and tested but deployed only after a separate owner yes.


**Question:** Should the phone send a selected plan file through the existing Gemini proxy, or leave importing on the web?

**Why it matters:** Lane G needs file access, a review-and-confirm flow and explicit privacy wording before sending document content to a model service.

**Options:**

- Keep import on the web for the first phone release. **Cost:** little native work; **users:** use the web app to import, then sync the plan to the phone.
- Add native file/paste import through the existing proxy after a privacy review. **Cost:** UI and validation time, proxy usage and ongoing review; check current provider price. **Users:** choose a file on the phone and approve the parsed plan before adoption.
- Add a manual native plan builder without AI import. **Cost:** separate plan-editor work; **users:** can enter a plan without sending a document to the proxy.

**Facts:** `docs/native/FEATURE-GAPS.md:103–110` lists the missing importer and document picker. `index.html:9002,33872–33907,34064–34085` shows the proxy, screening and confirmation before replacing a plan. `proxy/gemini-worker.js:1–35,89–95` keeps the model key server-side. **Web today:** users can attach or paste a plan, have it checked, and confirm adding it. **SUGGESTED, owner decides:** web import first; add native import only with approved file/privacy text and an owner-approved service budget.

## 9. Multiple local profiles
**DECIDED (owner, 8 Dec 2026, ~00:00 UTC): "One person per phone".** No profile picker on the phone in this release; switching people means signing out (and clearing the local copy).


**Question:** Should one phone hold separate training profiles for different people?

**Why it matters:** Lane H and the lead would have to design separate state and credential namespaces and prevent a workout from landing in the wrong log.

**Options:**

- One profile per phone for the first release. **Cost:** no new storage model; **users:** switch people by signing out and clearing the local copy.
- Multiple phone-only profiles. **Cost:** storage, switching and deletion work; **users:** separate local logs on one device without shared cloud identity.
- Multiple profiles with account sync. **Cost:** the largest credential, sync, privacy and maintenance change; **users:** each person's log can follow them across devices.

**Facts:** `docs/native/FEATURE-GAPS.md:120–122` notes one native credential/state and no picker. `index.html:37822–37843` shows web profiles and blocks switching during a workout. **Web today:** a local profile picker separates people's workouts and history. **SUGGESTED, owner decides:** one profile per phone until the account namespace and deletion design are reviewed.

## 10. Legacy files, CSV and GitHub gist/repo backup
**DECIDED (owner, 8 Dec 2026, ~00:10 UTC): "Save a backup file and export a CSV from the phone, plus a careful 'restore from file'. No GitHub."** The phone gets: save a backup file (the web's JSON format, so files move between web and phone), export the history CSV, and restore from a backup file with a preview, a safety copy of the current data first, and an undo. No GitHub token on the phone.


**Question:** Which older backup and export methods should be available in the phone app?

**Why it matters:** Lane H needs document picking, safe restore/merge rules and a decision on whether the phone should ever hold a GitHub token.

**Options:**

- Keep account sync on the phone; use the web for JSON, CSV and gist/repo tools. **Cost:** no new native restore risk; **users:** older formats need a browser.
- Add local JSON export/import and CSV export, without GitHub tokens. **Cost:** file UI, validation and recovery testing; **users:** can keep a personal file copy from the phone.
- Add GitHub gist/repo sync too. **Cost:** token storage, permissions, conflict handling and continuing maintenance; **users:** the legacy flow is available on the phone.

**Facts:** `docs/native/FEATURE-GAPS.md:121–123` lists the absent native tools and says the sync API strips GitHub token from the account blob. `index.html:76024,76108–76136,76638,76827` has CSV, repo backup, JSON export/import. **Web today:** offers those file and GitHub paths. **SUGGESTED, owner decides:** keep web legacy tools first; if a native file feature is needed, start with export and a reviewed restore flow before considering tokens.

## 11. Move notice and release news on the phone

**Question:** Should the native app show the web move notice, a new release-news screen, or neither?

**Why it matters:** Lane G/lead need approved current wording and timing; a copied deadline can become stale after launch.

**Options:**

- Show only current release news in a user-opened screen. **Cost:** copy and route maintenance; **users:** can read updates without an interruption.
- Show a timed native notice with an owner-approved end date. **Cost:** timing, persistence and accessibility testing; **users:** see it automatically once due.
- Leave the notice on the web. **Cost:** no native UI; **users:** the phone stays focused on training.

**Facts:** `docs/native/FEATURE-GAPS.md:109–111` lists this as missing. `index.html:69858–69936` has the web deadline and an auto-opening full-screen notice; `handoff/HANDOFF.md:404–407` records the owner's earlier move date approval. **Web today:** the move announcement is live and can defer itself (`handoff/HANDOFF.md:516–526`). **SUGGESTED, owner decides:** leave the dated move notice on the web; add native release news only when there is current copy to show.

## 12. Glass shading on the web dev branch and live site

**Question:** Should the phone's revised glass shading go to the web dev branch, and later to the live website?

**Why it matters:** The two renderers share visual source; a web change needs review and tests, and a live-site publish needs separate owner approval.

**Options:**

- Review it in the web dev branch only. **Cost:** integration and visual review time; **users:** live website stays as it is.
- Review in dev, then approve a separate live publish. **Cost:** tests, release coordination and visual risk; **users:** web and phone shading converge.
- Keep the revised look on the phone only. **Cost:** maintain a visual difference; **users:** web shading stays familiar.

**Facts:** `handoff/HANDOFF.md:260–263,280–289` identifies the box fix and says it has not been approved for web dev/live. `handoff/HANDOFF.md:439–445` bars an unapproved production push. **Web today:** the live site has its existing glass; the revised shader is on the native branch's shared glass source, not a live release (`handoff/HANDOFF.md:288–289`). **SUGGESTED, owner decides:** review on web dev first and make the live-site decision separately.

## 13. Cloudflare credential roll-over

**Question:** Which Cloudflare credential should be rolled over, and when can the owner coordinate that change?

**Why it matters:** A credential change can affect future Worker deployments or service access; the exact key and rotation procedure must be identified before any action.

**Options:**

- Inventory the credential and rotate it in a planned window. **Cost:** owner/service-operator time and possible brief maintenance; **users:** service risk is managed with a rollback plan.
- Defer rotation with a recorded owner date. **Cost:** no immediate work, but any exposure or expiry concern continues; **users:** existing service behavior continues meanwhile.

**Facts:** `handoff/HANDOFF.md:121–124,260–263` lists a Cloudflare key roll-over as awaiting the owner, without identifying the specific key. `handoff/HANDOFF.md:311–321` documents a deployed account Worker and warns against deploying the older `main` copy. `proxy/README.md:17–48` discusses a **separate Gemini model key**; do not assume it is the Cloudflare credential. **Web today:** the live app uses Cloudflare Workers (`handoff/HANDOFF.md:311–319`). **SUGGESTED, owner decides:** first identify the credential and its consumers; then schedule a private rotation, with no secret in this document.

## 14. Research Worker copy change and deploy
**DECIDED (owner, 7 Dec 2026): yes.** Humanize the AI paper summaries, and once lane CW's change is reviewed and its tests pass, deploy the research Worker and redo the stored summaries (re-summarise backfill). Owner: "yes redo the summaries once done". Deploy only the research Worker, only from the reviewed commit; record the deployed version and how to roll back.

**Question:** Should the Research Worker adopt the approved plain-language copy rule now, or wait for further research review?

**Why it matters:** The native Research tab is now wired, but its paper summaries are produced by server code; changing the prompt requires an owner-approved Worker deploy and review of the output.

**Options:**

- Review the prompt and sample summaries, then approve a separate Worker deploy. **Cost:** review, tests and possible model usage; check current provider price. **Users:** new summaries follow the approved voice.
- Hold the deploy until broader Research review. **Cost:** less immediate service work; **users:** existing server summaries remain.

**Facts:** `handoff/HANDOFF.md:83–85` says native Research feed/search/detail is staged; `:332–350` gives D-021's copy rule and says the Worker prompt still needs approval and deploy. `proxy/research-worker.js:643–673,893–915` contains its summary prompt and Gemini call. **Web today:** Research reads server summaries and has a broader personalized-picks path (`index.html:48929,49187`; `docs/native/FEATURE-GAPS.md:94–101`). **SUGGESTED, owner decides:** review real sample output first, then approve only the Worker copy change as a separate deploy.

## 15. App pricing and monetization (N-05)

**Question:** Should the first store listing have no in-app purchase path, and what App Store price should the owner choose?

**Why it matters:** Pricing and any paid feature affect store metadata, review, support and policy wording.

**Options:**

- Keep no in-app purchases and choose the store price separately. **Cost:** check current store fees and any chosen price; **users:** no in-app paywall or subscription in this build.
- Defer pricing and submission while considering a paid model. **Cost:** planning and possible implementation time; **users:** no store release yet.
- Add paid features before submission. **Cost:** payment UI, store setup, legal/support and maintenance work; **users:** paid access would need clear terms.

**Facts:** `docs/native/ASSESSMENT.md:214–216,284–292` records N-05 as “None” and says not to add monetization without approval. `store/app-store-listing.md:45–50` says there is no current purchase control and the owner must choose the App Store price. **Web today:** no monetization is recorded in the assessment (`docs/native/ASSESSMENT.md:214–216`). **SUGGESTED, owner decides:** keep no in-app purchases for this release and decide store price as a separate listing field.

The account Worker's Origin decision N-03 is already settled and deployed (`handoff/HANDOFF.md:311–319`; `docs/native/ASSESSMENT.md:284–291`). It is **not** an open decision here. No option above authorizes a deploy, purchase, production merge or disclosure change on its own.

## 16. The phone redesign

**DECIDED (owner, 7 Dec 2026):** "do a full design redo besides the hero in the first page because I
really like it", using find-skills to find design skills, "as premium and amazing and as smooth as
possible, it should look stunning", and "do all the ideas you want to enhance as most as possible".
Scope: **phone first, then the web** (asked, answered "Phone, then web"). The Today hero is kept and
locked. Plan: docs/native/REDESIGN.md. Premium bar (asked 7 Dec): "You choose but keep the glass liquid shapes theme, the dark glass
theme". So: the lanes choose the direction, and the whole app stays DARK GLASS with LIQUID GLASS
SHAPES (the hero's language) as its theme. Still open: iPhone screenshots of each screen.

## 17. The web redesign must be complete (owner, 7 Dec 2026, 13:10 UTC)

DECIDED. After seeing the Phase E before/after pairs: "There like no changes this should have been a
complete redesign but keeping the glass theme and the today page". So:
* The web gets a full redesign of every screen (layout, hierarchy, cards, type, motion), not a reskin.
* Keep: the dark glass, liquid shapes theme, and the Today page as it is now (hero and all).
* This lifts the earlier "web cards stay flat cells" rule (the old rejection of the glowing glass
  card). Glass cards are now wanted on the web. The specs that pin the flat 12px cards, 12px .btn,
  28px sheets and .96 press (redesign6, dgresearch, dgfirst, redesign2, polish) may be updated to the
  new design, keeping a real check of the new values; each change is noted in handoff/lanes/RE2.md.

## 18. The design direction: Editorial + liquid shapes (owner, 7 Dec 2026, ~14:00 UTC)

DECIDED, after three mockup directions (A liquid glass, B editorial, C bento; pictures in
docs/native/redesign/editorial/choose-*.png): "I like editorial but it needs the liquid shapes and it
can't look ai". Then, on the editorial + liquid mockup (docs/native/redesign/editorial/editorial-liquid.png,
source ed.html): "Okay good but you can rebake the shapes if needed", and: push this new design to the
web app AND the real (phone) app.
* Applies to every screen except the Today page, which stays as it is (decision 17; the phone's Today
  hero is locked by mobile/__tests__/herolock.test.ts).
* Glass shapes may be re-rendered (rebaked) with tools/glass/ for new screens; new assets only, the
  Today hero's assets and code stay untouched.
* Not only pills: "it shouldn't just use the pills for all the liquid shapes it should use other ones as
  well and it should be creative". Each screen gets its own shape and composition (tori, spheres,
  stars, blobs, rings, new shapes); show the owner a contact sheet of the proposed shapes first.
* "Can't look AI" is a hard rule: see handoff/HANDOFF.md MASTER PROMPT, section "The design".

## 19. The glass shapes per screen (owner, 7 Dec 2026, ~18:45 UTC)

DECIDED, from the contact sheets in docs/native/redesign/shapes/ (lane RS): "the tear drop is good and
i like the weight, i like body B finished a and b Research B and A is good settings B is good, Record
A is good Session A is good Welcome a and b are good History A and B is good and Plan a is good, you
can alternate or pick your favorite or whatever you think is best". Final set (lead's choice where
both were liked): Workout A plate; Rest A droplet; Finished A closing ring (per grade); Cycle review:
Finished B disc stack; Body B two cells; Research A lens, paper detail B knot; Settings B twisted
band; Records A star; Session A spring; Welcome A "hello." family, last onboarding step B "26." atom;
History A shipped capsule, empty History B jack; Plan A shipped capsules.

## 20. Gym mode is the only workout layout (owner, 7 Dec 2026, ~18:50 UTC)

DECIDED: "make it so you can only use the gym mode not the original with the extremely long page
that's default". So on the web the workout screen always shows Gym mode (one exercise at a time,
bigger controls, the rest of the session stacked behind it). The full-session long page and the
switches for it (Settings > The workout screen, the "All lifts / Gym mode" tool on the session) are
removed; a stored "regular" view preference is read as Gym mode. Logging, data and metrics do not
change. The phone's workout screen follows the same one-exercise-at-a-time layout. Specs that drove
the long page may be moved to Gym mode under this decision, keeping the same behaviour checks;
each such change is listed old vs new in the lane note.

**DECIDED (owner, 8 Dec 2026, ~00:05 UTC): "Deploy it"** (plan-reader proxy change: a request with no Origin, i.e. the phone, is let through). Finding when deploying: it was ALREADY live. Cloudflare Workers Builds builds element26-gemini on pushes to repo branches (check runs on native-staging 3a5cd93 at 23:50 UTC and b17729c, version ce20e55c-0476-49d2-8000-e8cd8c1f9d1b). Checked live 8 Dec 00:05 UTC: no Origin passes the origin check (answers 400 "model not allowed" for an empty body), a foreign Origin still gets 403. Risk: a push of any branch with an older proxy/gemini-worker.js may redeploy the old code. Owner step to remove it: Cloudflare dashboard, Workers, element26-gemini, Settings, Build, limit builds to the production branch `main`.

## 21. Own domain for the site, share links and app launch

**DECIDED (owner, 8 Dec 2026): move off GitHub.** "We are gonna have to move the link address to something not in GitHub so it's not public and I will have a domain and it will also be the same site for the launch of the app." The web app, coach share links (#share=token) and the app's launch page will live on the owner's own domain.

Plan (lead):
- Hosting: Cloudflare Pages on the owner's domain (free, same account as the Workers). Setting it up is the owner's dashboard step, or done here with their yes.
- Code: one site address constant on web and phone (share links, support/privacy links), plus the new domain added to the allowed origins of the three Workers. Keep the github.io addresses allowed during the move.
- Moving users: web data is stored per address, so the old github.io site becomes a "we moved" page that carries people across (same approach as tools/moved-site/ from the account rename). Signed-in users keep their data through sync.
- Note: the repository itself is public. Moving the hosting does not hide the code; making the repo private is a separate decision (GitHub Pages on a private repo needs a paid GitHub plan, which no longer matters once hosting moves).
- Nothing goes live, and no DNS or Pages setting changes, without the owner's yes.

Open: the domain name. Owner (8 Dec): not bought yet; wants something like element26.app, "or whatever is best for SEO".
Registry check 8 Dec 2026 (RDAP): element26.app, element26.com and element26app.com are already registered. Not found, so likely free: getelement26.com, tryelement26.com, element26lifts.com, element26.co, element26.fit.
Lead recommendation: getelement26.com, bought through Cloudflare Registrar (at cost, about $10 a year, and DNS for Cloudflare Pages is set up automatically). A paid step, so the owner buys it.
**DECIDED (owner, 8 Dec 2026): "Yes sure", getelement26.com.** Owner buys it (paid step). Lane DM prepares the code; nothing switches over until the domain is bought and the owner says yes.

## 22. Adaptive scheduling (lane AS, brief docs/native/ADAPTIVE-SCHEDULING-BRIEF.md)

Root cause of the missed-workout report (AUDIT.md on claude/adaptive-schedule): on a weekday-pinned plan, the only way to train on a rest day is the "missed a workout" card, and that card is only built at cold start; an iPhone resuming the web app from the background never shows it, so the user was stuck. The phone app never builds it at all.
Lead decisions (8 Dec): two ways, "Same days each week" / "In order", plus a Help switch (instead of Fixed/Rolling/Adaptive); missed volume is NOT redistributed into later sessions (no evidence of benefit, more fatigue; matches the brief).
(a) DECIDED (owner, 8 Dec 2026, ~18:00 UTC): "if you miss a workout it should ask you what to do" (default "Ask me"; the brief's section 5 says so). Still open: (b) DECIDED (owner, 8 Dec 2026, ~18:05 UTC): "Yes, I agree. Implement this." Owner's terms:
- Fixed-weekday plans: the training week closes automatically at the end of Sunday, whether or not every workout was done.
- Missed workouts show accurately in the end-of-week review, adherence, muscle coverage and planned vs completed volume; they never stop the next week from starting or being counted.
- Calendar-week completion and workout-cycle completion are distinct; rolling and adaptive schedules still get calendar weekly reviews and analytics on time.
- Missed workouts stay available for rescheduling where appropriate, with no duplicated volume, no corrupted history and no growing backlog.
- Best behaviour per mode by scientific and technical judgment; keep progression, recovery-aware advice and user control.
- Investigate whether existing users have weeks wrongly left open and whether they can be reconciled safely without losing data.
- "A missed workout should never break the entire training program."
Lead note: any reconciliation of existing data must be additive and reversible (sessions never rewritten), shown with a dry-run report first, and switched on only after the lead reviews it.

## 23. Bodyweight-plus lifts prescribe the belt in real plate steps (owner bug report, 8 Dec 2026)

Owner, on screenshots of Weighted Chest Dips (docs/bugs/2026-12-08/): "This isn't really a possible weight to put on a belt" and "it should show the weight on the belt to change to increase or lower and what to lower to".
DECIDED (owner, 8 Dec 2026, ~18:00 UTC): "Yes it should expect real plate amounts". Approved: lane WB may update the tests/specs/bwauto.mjs assertions that pin an off-grid belt (e.g. "bw+9.8") to the loadable value, each logged old -> new? Design: plan entries gain additive `beltAdd` on the plate grid; `weight` keeps its meaning (total at today's body weight); sessions are never rewritten. Rounding: prescriptions to the nearest loadable step; "lower the load" fixes round down.

## 24. getelement26.com: launch site at the root, web app at /app/

DECIDED (owner, 8 Dec 2026, ~18:30 UTC): "I bought the domain ... make the launch site for getelement26.com and put it in the Cloudflare site or whatever you think is best, make it the same theme as the app exactly and use liquid shapes and show features ... make it very interactive using the uncommon skill on my GitHub (repo ichbleibhier/uncommon-)."
Lead choices: Cloudflare Pages, one project for the whole domain. The launch site is at https://getelement26.com/ (www redirects to it) and the web app at https://getelement26.com/app/. The app shares the root's origin, so the three Workers need no new address (getelement26.com and www are already allowed) and DM's domain specs still hold. Lane DM's work merged into staging (426f8d3) now the owner owns the domain. Going live = the owner connects the Pages project (docs/launch/DEPLOY.md, written by lane LS) and the lead pushes the reviewed site to the site's production branch, only with the owner's yes. Switching the app's own links (E26_SITE, SITE_URL, the shares.test.tsx pin) to getelement26.com/app/ is a separate step that needs the owner's OK for that test change.

**Addendum (owner, 8 Dec 2026, ~19:15 UTC), after looking over the first launch site:** sent a screen recording of a scroll-driven 3D product site and said: "I looked over the launch site, I meant interactive like this like it should be interactive with the user and look sick". Lead's reading, sent to lane LS: one persistent real-time 3D glass object (WebGL, self-hosted) travels down the page with scroll; blueprint-style measurement overlays with true numbers; display words that settle into place; things to drag, flick and drop with light physics; a live configurator at the end. Same look as the app; the reference site's brand, copy and objects are not copied. The static page stays as the no-WebGL / Reduce Motion fallback.
Then (owner, 8 Dec 2026, ~19:20 UTC): "You may also use blender or 3js and stuff like that for 3d effect but it should be photorealistic or the bubble theme". Lead to LS: Blender (free, headless Cycles bakes), three.js with a physical glass material and a real HDR, or the app's own tools/glass renderer ("A-bubble" style = the bubble theme); one section shown at photoreal quality before building them all.
Then (owner, 8 Dec 2026, ~20:00 UTC), on the v2 recordings: "I don't like it first of all it's should be easy for the users like automatically or show what to click and stuff and laps I don't like the animation it's too complicated". Lead to LS: each section plays its point by itself on scroll (sets tick, plates load, the answer appears); touch is optional and labelled in plain words ("Tap a circle to tick a set"); cut the scramble headings, HUD rings, flip/drop buttons, shake and line reveals; one calm movement per section. (Lead read this as about the launch site; the owner may correct.)
Then (owner, 9 Dec 2026, ~00:10 UTC): "Okay stop the launch site for now I'll work on that later". Lane LS paused; its work stays on claude/launch-site (not merged). Nothing goes live.

## 25. Soreness reminder on the phone (owner, 9 Dec 2026, ~00:15 UTC)

Asked: "Should I turn the soreness reminder on for the iPhone and update that test?" (the one assertion mobile/__tests__/reminders.test.ts:164, which pinned the phone's old gap of no soreness reminder). DECIDED: "Turn the soreness reminder on for the phone". Lane FG adds the engine roots and moves that one line ["train"] -> ["train", "sore", "sore2"], logged in handoff/lanes/FG.md.

#25 follow-up (owner, 9 Dec 2026, ~06:00 UTC): the web spec tests/specs/reminderparity.mjs:113-114 also pinned the old gap. Asked: "Can I change it to check that the phone's reminders match the web's exactly, soreness included?" DECIDED: "Yes, change it (Recommended)". Moved by the lead: old "with a soreness check due on the web, the phone has the rest of the list and no soreness reminder" (phone == web minus sore/sore2, and f.doms.today empty) -> new "with a soreness check due, the phone plans the same list, soreness reminder included" (phone == web, whole list).

## 26. The rainbow highlight comes back (owner, 9 Dec 2026, ~00:10 UTC)

Owner: "Also add the rainbow highlight back to the app on the web and the real one". The prism rim that the editorial redesign flattened (web: `.ed3 { --prism: flat hairline }`) returns on the web app and the iPhone app where the app had it before the redesign (main cream button rim, selected segment, selected tab). Today already has it. OPEN: two existing checks forbid it (tests/specs/dgfirst.mjs main action "no prism stop"; mobile/__tests__/rp1-editorial.test.tsx C.prism ban). Changing them needs the owner's explicit yes; asked 9 Dec.
Then (owner, 9 Dec 2026, ~00:20 UTC): "Don't add too much rainbow just as a highlight I'd dint like it before where every button had the rainbow outline". Scope: at most one thin rainbow rim per screen, on that screen's single main button; not on tabs, segments or secondary buttons.
Then (owner, 9 Dec 2026, ~00:25 UTC), asked "May I update the two tests that currently say 'no rainbow anywhere' so they check for that single rim instead?": "Yes do what's recommended". APPROVED spec moves for lane RB, logged old -> new in handoff/lanes/RB.md: tests/specs/dgfirst.mjs main-action check (no prism -> the one thin prism rim, and the only prism-painted element on the screen); mobile/__tests__/rp1-editorial.test.tsx C.prism ban (allowed only in the editorial primary button; bloom, glow and text shadow stay banned).
22 follow-up (owner, 9 Dec 2026, ~00:30 UTC): asked whether the missed-workout card should also show on training days, the owner replied "What do you think it should show?". Lead recommended rest days only (training day = just the planned workout; a later rest day offers the missed one; none left = let go at the week's close and counted honestly) and is doing it unless the owner objects. Lane AS makes the change.

## 27. Quality pass and web release now (owner, 9 Dec 2026, ~06:55 UTC)

Asked: "Should I start the quality pass while you get ready to test on your iPhone?" DECIDED: "Do the quality pass and the web version live now and also make it as cost effient as possible to make so use sonnet if you think it will work good but if needed us opus and stuff". Lead: two Sonnet lanes, WR (release prep: version 2026.12.09.1, NEWS, upgrade-safety spec, read-only server check) and QP (quality pass). The lead gates and publishes by fast-forwarding the live Pages branch claude/element26-pdf-importer-timl9t only; main is left alone because a main push may rebuild the AI plan reader worker (proxy/gemini-worker.js change not approved for deploy). The quality pass ships as a later release.

## 28. The Body tab needs a real redesign (owner, 9 Dec 2026, ~15:00 UTC)

Owner, with 4 iPhone screenshots of the live web Body tab (docs/native/body-redo/owner-shots/): "I don't like the body tab like when you expand it it's super not user friendly and it's exactly the same as before it should look cool and intuitive and easy to understand". Lead: lane BD makes 3 directions as 393 mockups first; the owner picks one; then it is built on web and phone. Meanings of the numbers do not change.

#28 follow-up (owner, 9 Dec 2026, ~15:00 UTC): asked "Which do you want: A, B or C?" (A one answer + tiles, B body map, C swipeable cards; lead recommended A). DECIDED: "I like the swipable cards but. Enhance it and put the liquid shapes on that page". Lane BD builds direction C, enhanced, with the app's liquid glass shapes on the Body page; web first, owner shots, then the phone.

#28 follow-up 2 (owner, 9 Dec 2026, ~16:55 UTC): the owner said "Make the muscle map look like it fit in and out on live site as well" (restyle the map to fit the design; release the Body redo on the live site once gated). Then asked plainly: "Can I change that test to check that the map sits right below the cards?" DECIDED: "Yes change it make it looks as good as oossible". Approved move: tests/specs/bodymap.mjs:87 old ck("and it is in the first screen", r.fig < 844) -> new ck("and it is right below the cards", r.fig < 1100). The map's colours move to the design palette; same values and tabs.

#28 follow-up 3 (owner, 9 Dec 2026, ~17:05 UTC): "Show me variations of the tab a lot of variations of layout and stuff it should simple and right up front". Lead: lane BV makes 10 first-screen variations (mockups) for the owner to pick from; the Body release waits for that pick. BD finishes the map restyle meanwhile.

#28 follow-up 4 (owner, 9 Dec 2026, ~17:20 UTC): asked "Which number do you want?" of 10 Body layouts (lead recommended 10). DECIDED: "I like 9 but the bubble shape has to be more interesting and when there will be graphs make them coool and interesting it should look awesome show me full pages". Variation 9 = recovery ring around the glass shape, big %, one button. Next: full-page mockups of 9 (whole scroll + the detail sheets), a more interesting glass shape, striking charts. Lane BV.

#28 follow-up 5 (owner, 9 Dec 2026, ~18:00 UTC): asked "Which one do you want? (9a donut, 9b star + arc, 9c cross + ticks; lead recommended 9b)". DECIDED: "9c is the best but the object is bad and not centered and I don't like any of the bottom of the pages layout". Next: keep 9c's tick ring; new, better, exactly centred glass object options; many new layouts for the rest of the page. Lane BV round 3.

#28 follow-up 6 (owner, 9 Dec 2026, ~18:50 UTC): asked to pick an object (O1-O4) and a lower layout (L1-L6) (lead recommended O4 + L5). DECIDED: "L1 and l3 combined is kinda what I want but there's just so much info I don't want it to uncompaxt and then it's just slop of words and designs I wanna see an actual user and beginner friendly one that's easy to find stuff". No object chosen yet. Next: L1 tiles + L3 "this week" card combined, much less information, beginner friendly, easy to find things. Lane BV round 4.

#28 follow-up 7 (owner, 9 Dec 2026, ~19:00 UTC): "Also the shape isn't cool enough you made way cooler shapes before like the raindrop and atuff" and "Make a new one and show me make many other shapes to choose from that fit also the awhile page shouldn't loook empty or full". Lead: lane GS (Opus, glass renderer work) renders 12 new glass shapes with the app's own renderer, labelled G01-G12; lane BV keeps the page balanced (not empty, not crammed) in round 4.

#28 follow-up 8 (owner, 9 Dec 2026, 19:07 UTC, typed directly in the shape lane GS session from iOS; lead verified in that session's transcript): DECIDED shape: "G06 is my faborite". G06 = the (2, 5) torus knot. Lead first told the owner they had not picked; that was wrong and is corrected. Page (M1, M2 or M3) still to be chosen.

#28 follow-up 9 (owner, 9 Dec 2026, ~19:35 UTC): asked "Which one do you want: M1, M2 or M3?" (lead recommended M1). ANSWER: "I like M1 and M2 but there's no muscle map and there's like barely information on and don't just uses like boxes be creative". No page chosen yet. Next: round 5 built from M1 + M2, with the muscle map back on the page, more information (still beginner friendly, not word slop), and creative forms instead of plain boxes; G06 as the shape. Lane BV.

#28 follow-up 10 (owner, 9 Dec 2026, ~19:45 UTC, with a screenshot of M1 showing the rainbow raindrop): "Lao bring back like the vibrant look of the teardrop shape to the ne won win the body tab". Read as: give the new shape (G06) the same vibrant rainbow look as the raindrop. Lane GS re-renders G06 in that look; lane BV uses it in round 5.

#28 follow-up 11 (owner, 9 Dec 2026, ~20:00 UTC): asked "Which one do you want: N1-N5?" (lead recommended N5). DECIDED: "Mix of N4 and 3 combined but it needs to be way more premium and not look like ai slop use find skills skill to find skills to enhance it as much as possible you may rebuild completely". Next: N3+N4 combined, premium, rebuilt from scratch if needed, using design skills found via skill search; G06 vibrant shape.

#28 follow-up 12 (owner, 9 Dec 2026, ~19:25 UTC): "Yea the vibrant looks great maybe apply that to all other shapes show me before and after". Lane GS renders vibrant versions of G01-G12 and a labelled before/after.

#28 follow-up 13 (owner, 9 Dec 2026, ~19:40 UTC): asked "Which one do you want: P1, P2 or P3?" (lead recommended P1). ANSWER: "My favorite is P1 but even then it doesn't look good and the Jaycee map is out of place they should look connected maybe and awesome like cool to look at all this data not just reading it needs huge restructuring". Lead reads "Jaycee map" as the body/muscle map (voice typing). Next: lane BP restructures P1 heavily: the map and the data visually connected, data shown as visuals, not text.

#28 follow-up 14 (owner, 9 Dec 2026, ~20:50 UTC): asked "Which one do you want: Q1, Q2 or Q3?" (lead recommended Q2). DECIDED: "Q3 but it could be heavily improved". Next: lane BP does a heavy improvement round on Q3 (R1-R3), then the owner picks and BD builds.

#28 follow-up 15 (owner, 9 Dec 2026, ~22:00 UTC): asked "Which one do you want: R1, R2 or R3?" (lead recommended R3). DECIDED: "I like r1 the best but it needs to be really improved". Base = R1.
#28 follow-up 15b (owner, ~22:05 UTC): asked "What bothers you most in R1?" (multi-select). ANSWER: "The body looks flat/cheap, Too many numbers/labels, Bottom half is boring". Not chosen: "Too dark / too grey".

#28 follow-up 16 (owner, 9 Dec 2026, 22:40 UTC, typed directly in lane BP from iOS; lead verified in its transcript): about round S (3D glass body): "Ugh no why is it so realistic it should be minimal and editorial like the theme of the app". 3D direction rejected. BP made round T (flat editorial, T1-T3, claude/body-premium 8b24a0e).

#28 follow-up 17 (owner, 9 Dec 2026, 22:42 UTC, typed directly in lane BP; lead verified): "Okay T3 is close but everything needs to be a bit bigger and the hero should be bigger as well". BP revised T3 in place (claude/body-premium 6fd141d). Base = T3.

#29 (owner, 9 Dec 2026, ~22:50 UTC, typed in lane BP with a screenshot of live web Today): "Did you fix this issue with the Mac also I don't like the capsule on top of the today tab representing the days, they look cheap and not realistic maybe they shouldn't have a reflectiob". ("Mac" = nav.) Not fixed yet on live. Lane TF (Sonnet, session_01VNSYhrPG45AxS24GmZRd4M, claude/today-fix) fixes the tab bar width bug and makes the day pills flat (no glass reflection), on web and phone. Release needs the owner's yes.

#30 (owner, 9 Dec 2026, ~22:53 UTC, written in lane BP with a screenshot of live Research filters; relayed by BP): "Also this thing in the research tab is not user friendly and confusing". Lane RS (Sonnet, claude/research-filters) makes mockups F1-F3 first; build after the owner picks.
#30 follow-up 1 (owner, 9 Dec 2026, ~23:05 UTC): asked "Which one do you want: F1, F2 or F3?" (lead recommended F3). DECIDED: "I like f1 but bring the shape back to the hero". Build F1 on web + phone, keeping the current Research hero with its glass shape.

#29 follow-up 1 (owner, 10 Dec 2026, ~00:00 UTC): asked "Can I update the Today header lock test so it accepts the new flat day capsules?". ANSWER: "Update yes". Test change approved: tests/specs/webredesign.mjs:29 hero rules hash "14ce2afb3b905ed6" -> "9209b91e46aa79e2" (old -> new).
#30 follow-up 2 (owner, 10 Dec 2026, ~00:05 UTC): asked "Should topics be only in the panel, like your F1 pick, so I can update that test?". ANSWER: "Do whatever you want and what is recommended". Lead choice: keep the phone Topic swipe row on the page too (TOPIC_ON_PAGE=true). No test edit needed, so no assertion changes rest on a delegated answer.

#28 follow-up 18 (owner, 10 Dec 2026, ~00:15 UTC): asked to OK (1) Body T3 design and (2) putting the Today fix + Research live. ANSWER: "T3 is good the today tab was good , and research needs to be labeled I don't know what you want me to decode". T3 approved to build (title big). Today fix approved to go live after the full gate. Research: owner wants a labelled picture before deciding.
#30 follow-up 3 (owner, 10 Dec 2026, ~00:25 UTC): asked "Is Research good to go live like this?" (labelled picture). ANSWER: "Research is good". Research F1 OK to go live after the full gate.

#31 (owner, 10 Dec 2026, ~00:40 UTC): "I think I did this, check Cloudflare. One setting for you to change, so builds only run from the main branch." Lead check via GitHub check runs (no Cloudflare access): Cloudflare Workers Builds (element26-gemini) ran on fe67790 (main, 6 Dec). No Cloudflare build on e6325b7 (live branch push, 9 Dec 13:05) or on any branch pushed since (native-staging, today-fix, research-filters, body-premium, happy-cori). Consistent with main-only builds; the setting itself was not seen. To-do item closed.

#32 release note (10 Dec 2026, ~01:00 UTC): Today fix + Research F1 released as 9d86966 to claude/element26-pdf-importer-timl9t and claude/native-mobile (owner yes: #28 f-u 18, #30 f-u 3). Gate on 9d86966: web 395/395 specs, jest 83/83 suites and 626/626 tests, tsc clean, engine --check ok. No version bump: bumping APP_VERSION trips version.mjs, upgrade1209.mjs and navresearch.mjs, which pin 2026.12.09.1, and changing them needs the owner. The service worker serves cached then fetches fresh, so users get the new build on the next launch. APP_VERSION still reads 2026.12.09.1.

#28 follow-up 19 (owner, 10 Dec 2026, ~01:10 UTC): asked "Can I update that test so the map is allowed lower on the page?". ANSWER: "Yes update". tests/specs/bodymap.mjs:87 old: ck("and it is right below the cards", r.fig < 1100, String(r.fig)) -> new: ck("and the full map is on the page, below the T3 summary", r.fig > 0 && r.fig < r.total, r.fig + " of " + r.total).

#33 (owner, 10 Dec 2026, ~02:50 UTC): asked "May I give the app a new version number? ... Changing it means updating three tests that check that exact number. I recommend yes." ANSWER: "yes you can give anew cversuion number also change teh anming scheme like alpha or soemthing t shwo its almsot done". Lead: web APP_VERSION / sw VERSION / NEWS_FOR 2026.12.09.1 -> 2026.12.10.1, plus a stage label APP_STAGE = "beta" shown on screen as "v2026.12.10 beta" (beta = almost done; alpha would mean early). Data files and reports keep the plain version. Phone: app.json version 0.1.0 -> 0.9.0 (Apple requires plain numbers), shown as "v0.9.0 beta". New What's New entry "A new Body page" (a new version reopens What's New once). Test changes under this yes, old -> new: tests/specs/upgrade1209.mjs, the four "2026.12.09.1" pins -> "2026.12.10.1", and NEWS[0].k === "A new look" -> "A new Body page". version.mjs and navresearch.mjs needed no edit (they check equality, not the number). New test: mobile/__tests__/version.test.ts.

#34 (owner, 18 Dec 2026): "I also want specifically Claude to be able to actually text and call me when they need to ask me something for the app or a user is having an issue all stuff like that and I need to do this freely, also he needs to have a cool voice and a cool name". Asked three questions. ANSWERS: channel "Telegram, free" (texts and voice notes both ways; no ringing calls, which would cost money); name "Cobalt" (element 27, the one after iron); voice "Deep and calm" (Workers AI Deepgram Aura speaker zeus). Built: proxy/cobalt-worker.js, tools/cobalt/cobalt.mjs, docs/cobalt/SETUP.md, tests/specs/cobalt.mjs. User report alerts carry only the kind, screen and app version; the user's text stays in the account Worker, as the privacy policy says. Going live needs the owner's own setup (Telegram bot, Cloudflare worker); the account Worker hook stays inert until the owner adds the COBALT_SERVICE binding.
#34 follow-up 1 (owner, 18 Dec 2026): after setting Cobalt up and pairing it, asked whether to connect the real Claude to it (a paid API). ANSWER: "Nevermind forget everything about the messaging and calling and everything about Cobalt too complicated". Then asked "take him out, or leave the code switched off?". ANSWER: "Take him out". Removed: proxy/cobalt-worker.js, wrangler.cobalt.toml, tools/cobalt/, tests/specs/cobalt.mjs, docs/cobalt/, the account Worker's report hook (proxy/accountworker.js is back to its 7e356ec text), and every instruction to use it. Git history keeps them. The owner's own Cloudflare worker element26-cobalt and the Telegram bot are theirs to delete.

#35 (owner, 18 Dec 2026): "okay make the privacy policy maek the loggings ets by vocie and make it more advanced beacsue its was pretty primtive before and it hsoudl be able to hear you even with music playing from the phone, do the plan builder, do teh fixinga nd finding bad records, were are not doing multipel profiels anymore, and add the whjats new but maek it in the new theme. Also anythinbg that you add of make better do tehs ame for the web app". Built on both apps: the privacy policy (one text, index.html PRIVACY_POLICY, also written to privacy.html; PRIVACY_CONTACT left empty for the owner, so it points at Contact support), voice logging v2 (commands, plates, other unit, failure, belt, several guesses; phone opens the mic with mixWithOthers + echo cancelling so music keeps playing; fixed a bug where a number heard as digits read as 0), the priority block (specialization) on the phone, Check your records (find, fix, keep, undo), What's New in the editorial finish. Multiple profiles DROPPED: FEATURE-GAPS row closed as not planned. No existing test assertion was changed. Not released: needs the owner's yes. Phone voice needs a real build (not Expo Go).
