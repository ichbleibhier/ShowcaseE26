/* CONTACT SUPPORT, AND THE RECORDS THAT COULD NOT BE READ (index.html openReportSheet and
   badRecordsReport). The report sheet was built on the phone with its three kinds typed out here,
   which meant a kind added to index.html would never arrive and a wording fixed there had to be
   fixed twice; it also never said why a report could not go, so somebody could write one, press
   send and find out afterwards. The set-aside records had no route off the phone at all.

   Each test carries a CONTROL, because a file with nothing in it and no file at all look the same
   from a row that says "send it". */
import { readFileSync } from "fs";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ReportProblem, reportFacts } from "../src/ui/settings/ReportProblem";
import { badRecords } from "../src/ui/data/model";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const NOW = Date.parse("2026-11-17T12:00:00Z");
const clone = (x: any) => JSON.parse(JSON.stringify(x));
const frame = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
jest.setTimeout(30000);

describe("contact support", () => {
  test("the kinds, what goes with a report and why it would not go all come from the engine", () => {
    const f = reportFacts(FX, "1.2.3");
    expect(f.kinds.length).toBe(3);
    expect(f.kinds.map((k) => k.k)).toEqual(["help", "bug", "idea"]);
    /* the service's own name for a kind is not the phone's key: "help" goes out as "other" */
    expect(f.kinds[0].send).toBe("other");
    f.kinds.forEach((k) => { expect(k.t.length).toBeGreaterThan(3); expect(k.q.length).toBeGreaterThan(5); expect(k.ph.length).toBeGreaterThan(5); });
    /* what goes with it is read from this state, not described */
    expect(f.sent).toContain("1.2.3");
    expect(f.sent).toContain(`${FX.sessions.length} sessions`);
    expect(f.sent).toContain("lb");
    /* this fixture has no cloud account, so sending is blocked and the sentence says why */
    expect(f.blocked).toBe("account");
    expect(f.why.length).toBeGreaterThan(30);
    expect(f.why).not.toMatch(/<[a-z/]/i);           // the web's <b> tags are stripped, not shown
    /* CONTROL: the figures are this state's, so another state reads differently. Equality here
       would mean the line is a constant. */
    const other = reportFacts({ ...clone(FX), sessions: [], prefs: { ...FX.prefs, units: "kg" } }, "9.9.9");
    expect(other.sent).not.toBe(f.sent);
    expect(other.sent).toContain("0 sessions");
  });

  test("the sheet says why it is blocked before anything is written, and sends the service's kind", async () => {
    const sent: any[] = [];
    await render(<SafeAreaProvider initialMetrics={frame}>
      <ReportProblem state={FX} version="1.2.3" onSend={async (r) => { sent.push(r); return { ok: true }; }} /></SafeAreaProvider>);
    await act(async () => { await fireEvent.press(screen.getByTestId("report-open")); });
    await waitFor(() => screen.getByTestId("report-text"));
    expect(screen.getByTestId("report-blocked")).toBeTruthy();
    expect(screen.getByTestId("report-sent-with")).toHaveTextContent(/1\.2\.3/);
    await act(async () => { await fireEvent.changeText(screen.getByTestId("report-text"), "The grade screen came up blank"); });
    await act(async () => { await fireEvent.press(screen.getByTestId("report-send")); });
    await waitFor(() => expect(sent.length).toBe(1));
    expect(sent[0].kind).toBe("other");               // not "help", which is the phone's own key
    /* CONTROL: a phone that IS signed in has nothing in the way, so the notice is read and not
       always drawn. The engine cannot see the phone's credential (it lives in the keychain, not in
       the training state), which is why the app has to say so. */
    expect(reportFacts(FX, "1.2.3", true).blocked).toBe("");
    expect(reportFacts(FX, "1.2.3", true).why).toBe("");
  });
});

describe("the records that could not be read", () => {
  test("nothing set aside, no file; something set aside, a small file with just that", () => {
    /* CONTROL: the same state with its one set-aside record cleaned out hands over nothing, so a
       file that appeared for any state at all would fail here. (The fixture is not clean: it
       carries one session with a record the app could not read, which is why it is a good fixture
       for this.) */
    const clean = clone(FX);
    clean.sessions.forEach((x: any) => { delete x.badEntries; (x.entries || []).forEach((e: any) => { delete e.badSets; }); });
    expect(badRecords(clean, null, NOW)).toBeNull();

    const broken = clone(clean);
    const s = broken.sessions[broken.sessions.length - 1];
    s.note = "felt rough";
    s.badEntries = [{ name: "Mystery Lift", raw: "???" }];
    s.entries[0].badSets = [{ weight: "n/a", reps: "?" }];
    const r = badRecords(broken, null, NOW)!;
    expect(r).not.toBeNull();
    expect(r.sessions).toBe(1);
    expect(r.file.name).toMatch(/^element26-setaside-\d{4}-\d{2}-\d{2}\.json$/);
    const out = JSON.parse(r.file.text);
    expect(out.sessions.length).toBe(1);
    expect(out.sessions[0].badEntries[0].name).toBe("Mystery Lift");
    expect(out.sessions[0].entriesWithBadSets.length).toBe(1);
    /* the names that WERE readable are context; the note is left out on purpose, so the file can be
       sent without reading it first */
    expect(out.sessions[0].readableEntries.length).toBeGreaterThan(0);
    expect(out.sessions[0].noteOmitted).toBe(true);
    expect(r.file.text).not.toContain("felt rough");
    /* nothing that was fine is in it, and no credential is */
    expect(out.sessions.length).toBeLessThan(broken.sessions.length);
    expect(r.file.text).not.toMatch(/"(token|pat|key)"\s*:\s*"[^"]+"/);
  });
});
