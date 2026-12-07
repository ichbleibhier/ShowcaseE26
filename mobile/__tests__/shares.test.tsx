/* Lane CS: sharing with a coach on the phone. The network is mocked (global fetch); nothing real is called.
   Checks: create with the defaults (every extra off, thirty days), the extras when switched on, the link shown and sent,
   list, revoke (confirmed first), signed out, offline, server errors, and that no secret is logged. */
import { act, configure, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
configure({ defaultIncludeHiddenElements: true });
import { Alert, Share } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { readFileSync } from "fs";
import { ShareSheet } from "../src/ui/shares";
import { SHARE_EXTRAS, buildSnapshotSafe, shareOptsOf, shareUrlFor, withShareOpt } from "../src/ui/shares/client";

const FX = JSON.parse(readFileSync(__dirname + "/../../tests/fixtures/state-2026-11-17.json", "utf8"));
const CRED = { id: "E26-AB12-CD34", key: "a".repeat(40) };
let mockApp: any;
jest.mock("../src/state/AppState", () => ({ useApp: () => mockApp }));
jest.setTimeout(30000);

const jres = (status: number, body: any) => ({ ok: status >= 200 && status < 300, status, json: async () => body }) as any;
let fetchMock: jest.Mock;
const calls = () => fetchMock.mock.calls.map(([url, init]: any) => ({ url: String(url), method: (init && init.method) || "GET", init }));
function boot(over: any = {}) {
  mockApp = { cred: CRED, state: JSON.parse(JSON.stringify(FX)),
    replaceState: jest.fn(async (fn: any) => { mockApp.state = fn(mockApp.state); }) , ...over };
}
const pressAlert = async (label: string) => {
  const args = (Alert.alert as jest.Mock).mock.calls.slice(-1)[0];
  const b = args[2].find((x: any) => x.text === label);
  if (b.onPress) await act(async () => { await b.onPress(); });
  return args;
};
let logs: string[];
const spies: jest.SpyInstance[] = [];
beforeEach(() => {
  boot();
  fetchMock = jest.fn(async (url: string, init: any) => {
    if (String(url).endsWith("/shares")) return jres(200, { shares: [] });
    return jres(500, {});
  });
  (global as any).fetch = fetchMock;
  spies.push(jest.spyOn(Alert, "alert").mockImplementation(() => {}));
  spies.push(jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction" } as any));
  (NetInfo as any).fetch.mockResolvedValue({ isConnected: true });
  logs = [];
  for (const k of ["log", "warn", "error", "info", "debug"] as const) spies.push(jest.spyOn(console, k).mockImplementation((...a: any[]) => { logs.push(a.map(String).join(" ")); }));
});
afterEach(() => { spies.forEach((x) => x.mockRestore()); spies.length = 0; });
const open = async () => { await render(<ShareSheet visible onClose={() => {}} />); await waitFor(() => expect(screen.getByTestId("share-close")).toBeTruthy()); };

test("defaults are the web's: thirty days, every extra off", async () => {
  expect(shareOptsOf({} as any)).toEqual({ days: 30, body: false, sleep: false, injuries: false, notes: false });
  expect(SHARE_EXTRAS.map((x) => x.k)).toEqual(["body", "sleep", "injuries", "notes"]);
  expect(shareOptsOf(withShareOpt({} as any, "days", 500))).toMatchObject({ days: 90 });
  expect(shareUrlFor("abc")).toBe("https://ichbleibhier.github.io/ShowcaseE26/#share=abc");
  await open();
  const sw = screen.getAllByRole("switch");
  expect(sw).toHaveLength(4);
  sw.forEach((s) => expect(s.props.accessibilityState.checked).toBe(false));
  expect(screen.getByTestId("share-days-30").props.accessibilityState.selected).toBe(true);
});

test("create with the defaults: confirmed first, extras absent from what is sent, the link shown and sent", async () => {
  fetchMock.mockImplementation(async (url: string, init: any) =>
    String(url).endsWith("/share") && init.method === "POST" ? jres(201, { token: "t".repeat(32), expiresAt: Date.now() + 30 * 864e5, days: 30 }) : jres(200, { shares: [] }));
  await open();
  await fireEvent.press(screen.getByTestId("share-make"));
  const [title, body] = (Alert.alert as jest.Mock).mock.calls.slice(-1)[0];
  expect(title).toBe("Make a share link?");
  expect(body).toMatch(/None of the optional contents are included/);
  expect(body).toMatch(/30 days/);
  expect(calls().some((c) => c.method === "POST")).toBe(false);        // nothing left before the yes
  await pressAlert("Make the link");
  const post = calls().find((c) => c.method === "POST")!;
  expect(post.url).toMatch(/\/share$/);
  expect(post.init.headers.Authorization).toBe("Bearer " + CRED.id + "." + CRED.key);
  const sent = JSON.parse(post.init.body);
  expect(sent.days).toBe(30);
  expect(sent.data.of).toEqual({ body: false, sleep: false, injuries: false, notes: false });
  for (const k of ["body", "sleep", "injuries", "notes"]) expect(sent.data).not.toHaveProperty(k);
  expect(JSON.stringify(sent)).not.toContain(CRED.key);
  expect(JSON.stringify(sent)).not.toContain(CRED.id);
  await waitFor(() => expect(screen.getByTestId("share-url")).toBeTruthy());
  expect(screen.getByTestId("share-url").props.children).toBe(shareUrlFor("t".repeat(32)));
  await fireEvent.press(screen.getByTestId("share-send"));
  expect(Share.share).toHaveBeenCalledWith({ message: shareUrlFor("t".repeat(32)) });
});

test("extras switched on are read back and sent; the choice is stored on the phone", async () => {
  fetchMock.mockImplementation(async (url: string, init: any) =>
    String(url).endsWith("/share") && init.method === "POST" ? jres(201, { token: "u".repeat(32), expiresAt: Date.now() + 7 * 864e5, days: 7 }) : jres(200, { shares: [] }));
  await render(<ShareSheet visible onClose={() => {}} />);
  await waitFor(() => expect(screen.getByTestId("share-close")).toBeTruthy());
  await fireEvent.press(screen.getByTestId("share-extra-body"));
  await fireEvent.press(screen.getByTestId("share-days-7"));
  await waitFor(() => expect(mockApp.state.shareOpts).toMatchObject({ body: true, days: 7 }));
  await screen.rerender(<ShareSheet visible onClose={() => {}} />);
  await fireEvent.press(screen.getByTestId("share-make"));
  const [, body] = (Alert.alert as jest.Mock).mock.calls.slice(-1)[0];
  expect(body).toMatch(/also include: bodyweight and measurements/);
  expect(body).toMatch(/7 days/);
  await pressAlert("Make the link");
  const sent = JSON.parse(calls().find((c) => c.method === "POST")!.init.body);
  expect(sent.days).toBe(7);
  expect(sent.data.of.body).toBe(true);
  expect(sent.data).toHaveProperty("body");
  expect(sent.data.of.sleep).toBe(false);
});

test("the snapshot guard refuses to send anything that looks like a key or an account id", () => {
  const bad: any = JSON.parse(JSON.stringify(FX));
  bad.setup = { ...(bad.setup || {}), name: "E26-AB12-CD34" };
  const r = buildSnapshotSafe(bad, shareOptsOf(bad), Date.now(), "");
  expect(r.snap).toBeNull();
  expect(r.err).toMatch(/must not be shared/);
});

test("lists live links with expiry and revokes one after a confirm", async () => {
  let shares = [{ token: "a".repeat(32), at: Date.now() - 864e5, expiresAt: Date.now() + 5 * 864e5, label: "" },
    { token: "b".repeat(32), at: Date.now() - 2 * 864e5, expiresAt: Date.now() + 20 * 864e5, label: "" }];
  fetchMock.mockImplementation(async (url: string, init: any) => {
    if (String(url).endsWith("/shares")) return jres(200, { shares });
    if (init.method === "DELETE") { shares = shares.filter((x) => !String(url).endsWith(x.token)); return jres(200, { ok: true }); }
    return jres(500, {});
  });
  await open();
  await waitFor(() => expect(screen.getByTestId("share-live-1")).toBeTruthy());
  expect(screen.getByTestId("share-live-0").props.accessibilityLabel ?? "").toBeDefined();
  expect(screen.getAllByText(/Stops working .*in 5 days/).length).toBe(1);
  await fireEvent.press(screen.getByTestId("share-revoke-0"));
  const [title] = (Alert.alert as jest.Mock).mock.calls.slice(-1)[0];
  expect(title).toBe("Revoke this link?");
  expect(calls().some((c) => c.method === "DELETE")).toBe(false);
  await pressAlert("Revoke it");
  const del = calls().find((c) => c.method === "DELETE")!;
  expect(del.url).toMatch(new RegExp("/share/" + "a".repeat(32) + "$"));
  expect(del.init.headers.Authorization).toBe("Bearer " + CRED.id + "." + CRED.key);
  await waitFor(() => expect(screen.queryByTestId("share-live-1")).toBeNull());
  expect(screen.getByTestId("share-say").props.children).toBe("Link revoked.");
});

test("keeping a link when you say Keep it revokes nothing", async () => {
  fetchMock.mockImplementation(async () => jres(200, { shares: [{ token: "a".repeat(32), at: Date.now(), expiresAt: Date.now() + 864e5, label: "" }] }));
  await open();
  await waitFor(() => expect(screen.getByTestId("share-revoke-0")).toBeTruthy());
  await fireEvent.press(screen.getByTestId("share-revoke-0"));
  await pressAlert("Keep it");
  expect(calls().some((c) => c.method === "DELETE")).toBe(false);
});

test("signed out: says sharing needs an account and calls nothing", async () => {
  boot({ cred: null });
  await open();
  expect(screen.getByTestId("share-signedout")).toBeTruthy();
  expect(screen.getByText(/needs an Element 26 account that is signed in/)).toBeTruthy();
  expect(screen.queryByTestId("share-make")).toBeNull();
  expect(fetchMock).not.toHaveBeenCalled();
});

test("offline: says so, sends nothing", async () => {
  (NetInfo as any).fetch.mockResolvedValue({ isConnected: false });
  await open();
  await waitFor(() => expect(screen.getByTestId("share-say")).toBeTruthy());
  await fireEvent.press(screen.getByTestId("share-make"));
  await pressAlert("Make the link");
  expect(screen.getByTestId("share-say").props.children).toMatch(/No connection/);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("the network failing mid-way reads as offline, not a crash", async () => {
  fetchMock.mockImplementation(async (url: string, init: any) => { if (init && init.method === "POST") throw new Error("Network request failed"); return jres(200, { shares: [] }); });
  await open();
  await fireEvent.press(screen.getByTestId("share-make"));
  await pressAlert("Make the link");
  await waitFor(() => expect(screen.getByTestId("share-say").props.children).toMatch(/No connection/));
});

test.each([[500, /having trouble/], [401, /did not accept your sign-in/], [404, /does not do sharing yet/], [429, /too many links/], [409, /too many live links/]])(
  "a %i from the service is said plainly", async (status, re) => {
    fetchMock.mockImplementation(async (url: string, init: any) => init && init.method === "POST" ? jres(status as number, { error: "x" }) : jres(200, { shares: [] }));
    await open();
    await fireEvent.press(screen.getByTestId("share-make"));
    await pressAlert("Make the link");
    await waitFor(() => expect(screen.getByTestId("share-say").props.children).toMatch(re as RegExp));
    expect(screen.queryByTestId("share-made")).toBeNull();
  });

test("a failed revoke keeps the link in the list and says so", async () => {
  fetchMock.mockImplementation(async (url: string, init: any) => init && init.method === "DELETE" ? jres(500, {}) : jres(200, { shares: [{ token: "a".repeat(32), at: Date.now(), expiresAt: Date.now() + 864e5, label: "" }] }));
  await open();
  await waitFor(() => expect(screen.getByTestId("share-revoke-0")).toBeTruthy());
  await fireEvent.press(screen.getByTestId("share-revoke-0"));
  await pressAlert("Revoke it");
  await waitFor(() => expect(screen.getByTestId("share-say").props.children).toMatch(/having trouble/));
  expect(screen.getByTestId("share-live-0")).toBeTruthy();
});

test("no secret is logged: not the key, the ID or a token", async () => {
  fetchMock.mockImplementation(async (url: string, init: any) =>
    init && init.method === "POST" ? jres(201, { token: "z".repeat(32), expiresAt: Date.now() + 864e5, days: 30 }) : jres(200, { shares: [] }));
  await open();
  await fireEvent.press(screen.getByTestId("share-make"));
  await pressAlert("Make the link");
  await waitFor(() => expect(screen.getByTestId("share-made")).toBeTruthy());
  const all = logs.join("\n");
  expect(all).not.toContain(CRED.key);
  expect(all).not.toContain(CRED.id);
  expect(all).not.toContain("z".repeat(32));
  const src = ["client.ts", "ShareSheet.tsx"].map((f) => readFileSync(__dirname + "/../src/ui/shares/" + f, "utf8")).join("\n");
  expect(src).not.toMatch(/console\.(log|warn|error|info|debug)/);
});

test("VoiceOver: the window is a radio group, switches say what they do, the revoke button names the link", async () => {
  fetchMock.mockImplementation(async () => jres(200, { shares: [{ token: "a".repeat(32), at: Date.now(), expiresAt: Date.now() + 864e5, label: "" }] }));
  await open();
  await waitFor(() => expect(screen.getByTestId("share-revoke-0")).toBeTruthy());
  expect(screen.getByLabelText("How long the link lasts")).toBeTruthy();
  expect(screen.getByLabelText("Sleep and check-ins, not in the link")).toBeTruthy();
  expect(screen.getByTestId("share-revoke-0").props.accessibilityLabel).toMatch(/^Revoke the link\./);
});
