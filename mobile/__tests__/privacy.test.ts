/* The iOS privacy manifest in app.json: well-formed, and in step with the data types that
   store/app-privacy-answers.md says the app collects. Reads files only; no iPhone build was made. */
import { readFileSync } from "fs";
import { join } from "path";

const ROOT = join(__dirname, "..", "..");
const pm = JSON.parse(readFileSync(join(__dirname, "..", "app.json"), "utf8")).expo.ios.privacyManifests;
const answers = readFileSync(join(ROOT, "store", "app-privacy-answers.md"), "utf8");
const P = "NSPrivacyCollectedDataType";

// Apple category row in store/app-privacy-answers.md -> manifest type it must declare.
const DECLARED: Record<string, string> = {
  "Contact Info → Name": "Name",
  "Identifiers → User ID": "UserID",
  "Health & Fitness → Fitness": "Fitness",
  "User Content → Other User Content": "OtherUserContent",
  "User Content → Customer Support": "CustomerSupport",
  "Diagnostics → Other Diagnostic Data": "OtherDiagnosticData",
};
// Rows answered "No ..." or left to the owner: must NOT be in the manifest.
const NOT_DECLARED = ["Health", "CrashData", "PreciseLocation", "CoarseLocation", "DeviceID", "AdvertisingData", "Contacts", "Photos"];

test("tracking is off with no tracking domains", () => {
  expect(pm.NSPrivacyTracking).toBe(false);
  expect(pm.NSPrivacyTrackingDomains).toEqual([]);
});

test("collected data entries are well-formed and linked, not for tracking", () => {
  const seen = new Set<string>();
  for (const e of pm.NSPrivacyCollectedDataTypes) {
    expect(e[P]).toMatch(/^NSPrivacyCollectedDataType[A-Za-z]+$/);
    expect(seen.has(e[P])).toBe(false); seen.add(e[P]);
    expect(e[P + "Linked"]).toBe(true);
    expect(e[P + "Tracking"]).toBe(false);
    expect(e[P + "Purposes"].length).toBeGreaterThan(0);
    for (const x of e[P + "Purposes"]) expect(x).toMatch(/^NSPrivacyCollectedDataTypePurpose[A-Za-z]+$/);
    expect(e[P + "Purposes"]).not.toContain("NSPrivacyCollectedDataTypePurposeThirdPartyAdvertising");
  }
});

test("manifest declares exactly the types store/app-privacy-answers.md answers Yes to", () => {
  const declared = pm.NSPrivacyCollectedDataTypes.map((e: any) => e[P].slice(P.length)).sort();
  expect(declared).toEqual(Object.values(DECLARED).sort());
  for (const row of Object.keys(DECLARED)) expect(answers).toContain("| " + row);
  for (const n of NOT_DECLARED) expect(declared).not.toContain(n);
});

test("required-reason API entries are valid, unique and carry Apple's reason codes", () => {
  const CAT = ["FileTimestamp", "SystemBootTime", "DiskSpace", "ActiveKeyboards", "UserDefaults"].map((c) => "NSPrivacyAccessedAPICategory" + c);
  const seen = new Set<string>();
  for (const a of pm.NSPrivacyAccessedAPITypes) {
    expect(CAT).toContain(a.NSPrivacyAccessedAPIType);
    expect(seen.has(a.NSPrivacyAccessedAPIType)).toBe(false); seen.add(a.NSPrivacyAccessedAPIType);
    expect(a.NSPrivacyAccessedAPITypeReasons.length).toBeGreaterThan(0);
    for (const r of a.NSPrivacyAccessedAPITypeReasons) expect(r).toMatch(/^[0-9A-F]{4}\.[0-9]$/);
  }
  // the categories the audited dependencies use (see store/privacy-manifest-notes.md)
  for (const c of ["UserDefaults", "FileTimestamp", "SystemBootTime", "DiskSpace"]) expect(seen).toContain("NSPrivacyAccessedAPICategory" + c);
});

test("the notes file documents the manifest and lists no unresolved audit as done", () => {
  const notes = readFileSync(join(ROOT, "store", "privacy-manifest-notes.md"), "utf8");
  expect(notes).toContain("ios.privacyManifests");
  expect(notes).toContain("[OWNER TO FILL");
});

/* THE EXPORT-COMPLIANCE ANSWER (docs/native/APP-STORE-GUIDE.md B6). Without this key, App Store
   Connect asks about encryption on every single upload and holds the build until it is answered.
   false is the right answer here and not a shortcut: the app's only cryptography is HTTPS to its
   own worker and the platform's own keychain, which is exempt. If the app ever ships its own
   cryptography, this key is wrong and this test should be the thing that makes somebody say so. */
test("the export-compliance answer is in the manifest, so uploads are not held", () => {
  const ios = JSON.parse(readFileSync(join(__dirname, "..", "app.json"), "utf8")).expo.ios;
  expect(ios.infoPlist.ITSAppUsesNonExemptEncryption).toBe(false);
  // CONTROL: a key that is absent reads as undefined, not as false, which is what the upload asks about
  expect(ios.infoPlist.SomeKeyNobodySet).toBeUndefined();
});
