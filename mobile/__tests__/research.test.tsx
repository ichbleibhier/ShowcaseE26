/* RESEARCH ON THE PHONE. fetch is mocked: the live service is never called. Covers the feed, the
   incremental "since" fetch, the offline copy, search and filters, save/read state in the synced
   state, the paper page and its source link, and the error wording. */
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react-native";
import { Linking } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppProvider } from "../src/state/AppState";
import ResearchScreen from "../src/ui/research/ResearchScreen";
import { filterList, search, waitWords, readResearchState } from "../src/ui/research/model";
import { CACHE_KEY, TRY_KEY } from "../src/ui/research/cache";
import { fetchFeed } from "../src/ui/research/client";

const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const netinfo = require("@react-native-community/netinfo");
jest.setTimeout(20000);
const DAY = 86400000;
const paper = (id: string, over: any = {}) => ({
  id, title: "Paper " + id, authors: ["Ada Smith", "B Jones"], journal: "J Strength", published: "Nov 2026", publishedAt: Date.now() - 3 * DAY, addedAt: Date.now() - 2 * DAY,
  type: "rct", topics: ["hypertrophy"], quickTakeaway: "Take " + id, whatTheyStudied: "studied " + id, whatTheyFound: "found " + id, forLifters: "for lifters " + id,
  participants: "30 trained men", limitations: ["Small sample"], url: "https://doi.org/10.1/" + id, doi: "10.1/" + id, actionable: true, ...over });
const feed = (papers: any[]) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ papers }) });
const fail = (status: number, retry?: string) => ({ ok: false, status, headers: { get: (h: string) => (h === "retry-after" ? retry ?? null : null) }, json: async () => ({}) });
let fx: jest.Mock;
beforeEach(() => { kv.clear(); fx = jest.fn(); (global as any).fetch = fx; netinfo.__set({ isConnected: true, isInternetReachable: true }); });

async function show(opts: { state?: any; onBack?: () => void } = {}) {
  kv.set("e26.state", JSON.stringify(opts.state ?? { prefs: { units: "lb" }, sessions: [] }));
  kv.set("e26.native.meta", JSON.stringify({ dirtyAt: 0, lastOkAt: 0, lastError: "", attempts: 0, localOnly: true }));
  render(<SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } }}>
    <AppProvider><ResearchScreen onBack={opts.onBack} /></AppProvider></SafeAreaProvider>);
  await waitFor(() => screen.getByTestId("research-screen"));
}
const seedCache = (papers: any[], at = Date.now()) => kv.set(CACHE_KEY, JSON.stringify({ papers, at }));
const stored = () => JSON.parse(kv.get("e26.state") as string);

test("empty cache: fetches the whole feed, shows it, and writes the offline copy", async () => {
  fx.mockResolvedValue(feed([paper("a"), paper("b", { publishedAt: Date.now() - 40 * DAY, addedAt: Date.now() - 40 * DAY })]));
  await show();
  await waitFor(() => screen.getByTestId("research-paper-a"));
  expect(fx).toHaveBeenCalledTimes(1);
  expect(fx.mock.calls[0][0]).toBe("https://element26-research.ferbyablon.workers.dev/research/feed?");
  expect(screen.getByText("New this week")).toBeTruthy();
  expect(screen.getByText("Recent research")).toBeTruthy();
  expect(JSON.parse(kv.get(CACHE_KEY)!).papers).toHaveLength(2);
  expect(screen.getByTestId("research-asof")).toHaveTextContent("2 papers. Checked just now.");
});

test("a fresh cache is shown without asking; Check asks incrementally with since and merges", async () => {
  const at = Date.now() - 3600000;
  seedCache([paper("a")], at);
  await show();
  await waitFor(() => screen.getByTestId("research-paper-a"));
  expect(fx).not.toHaveBeenCalled();
  fx.mockResolvedValue(feed([paper("c")]));
  fireEvent.press(screen.getByTestId("research-check"));
  await waitFor(() => screen.getByTestId("research-paper-c"));
  expect(fx.mock.calls[0][0]).toContain("/research/feed?since=" + (at - DAY));
  expect(screen.getByTestId("research-paper-a")).toBeTruthy();           // merged, not replaced
  expect(JSON.parse(kv.get(CACHE_KEY)!).papers.map((p: any) => p.id).sort()).toEqual(["a", "c"]);
});

test("a cache older than a week is refetched in full", async () => {
  seedCache([paper("a")], Date.now() - 8 * DAY);
  fx.mockResolvedValue(feed([paper("a"), paper("b")]));
  await show();
  await waitFor(() => screen.getByTestId("research-paper-b"));
  expect(fx.mock.calls[0][0]).toMatch(/feed\?$/);
});

test("an old but under-a-week cache is refreshed by itself and labelled by date when it fails", async () => {
  seedCache([paper("a")], Date.now() - 2 * DAY);
  fx.mockRejectedValue(new TypeError("Network request failed"));
  await show();
  await waitFor(() => expect(fx).toHaveBeenCalled());
  expect(fx.mock.calls[0][0]).toContain("since=");
  await waitFor(() => expect(screen.getByTestId("research-asof")).toHaveTextContent(/Showing papers from/));
  expect(screen.getByTestId("research-paper-a")).toBeTruthy();           // offline copy stays
});

test("offline with no copy: the offline note; offline with a copy: the copy and 'You're offline.'", async () => {
  netinfo.__set({ isConnected: false, isInternetReachable: false });
  fx.mockRejectedValue(new TypeError("Network request failed"));
  await show();
  await waitFor(() => screen.getByText("You're offline"));
  expect(screen.getByText(/Research needs a connection the first time/)).toBeTruthy();
  expect(JSON.parse(kv.get(TRY_KEY) || "null")).toBeNull();            // offline sets no brake
});
test("offline with a stale copy shows the papers", async () => {
  seedCache([paper("a")], Date.now() - 3 * DAY);
  netinfo.__set({ isConnected: false, isInternetReachable: false });
  fx.mockRejectedValue(new TypeError("x"));
  await show();
  await waitFor(() => expect(screen.getByTestId("research-asof")).toHaveTextContent(/You're offline\. 1 paper\./));
  expect(screen.getByTestId("research-paper-a")).toBeTruthy();
});

test("429 says the service is busy, writes the brake, and Try again asks anyway", async () => {
  fx.mockResolvedValue(fail(429, "600"));
  await show();
  await waitFor(() => screen.getByText("The research service is busy"));
  expect(screen.getByText(/the next check is in about 10 minutes/)).toBeTruthy();
  expect(JSON.parse(kv.get(TRY_KEY)!).fails).toBe(1);
  fx.mockResolvedValue(feed([paper("a")]));
  fireEvent.press(screen.getByTestId("research-retry"));
  await waitFor(() => screen.getByTestId("research-paper-a"));
  expect(JSON.parse(kv.get(TRY_KEY)!).fails).toBe(0);
});
test("500 says the problem is on the service's side; other errors say it could not be reached", async () => {
  fx.mockResolvedValue(fail(503));
  await show();
  await waitFor(() => screen.getByText("The research service had a problem"));
  expect(screen.getByText(/the research service answered 503\. The problem is on the service's side, and your training data isn't involved/)).toBeTruthy();
});
test("a refused request and a network failure use the generic wording", async () => {
  fx.mockResolvedValue(fail(404));
  await show();
  await waitFor(() => screen.getByText("Couldn't reach the research service"));
  expect(screen.getByText(/answered 404\. Your data is fine\. Only this screen is affected\./)).toBeTruthy();
});
test("unreadable answer is an error, not a crash", async () => {
  fx.mockResolvedValue({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ nope: 1 }) });
  await show();
  await waitFor(() => screen.getByText(/sent something unreadable/));
});
test("the brake holds across a restart: no automatic fetch inside the window, a held note instead", async () => {
  kv.set(TRY_KEY, JSON.stringify({ at: Date.now(), fails: 2, status: 429, until: Date.now() + 8 * 60000 }));
  await show();
  await waitFor(() => screen.getByText("Waiting before asking again"));
  expect(fx).not.toHaveBeenCalled();
  expect(await fetchFeed()).toEqual({ status: "held" });
  expect(await fetchFeed({ base: "" })).toEqual({ status: "unconfigured" });
});

test("search narrows the list, says how many results, and an empty search says why", async () => {
  seedCache([paper("a", { title: "Protein timing" }), paper("b", { title: "Rest periods", quickTakeaway: "long rests" })]);
  await show();
  await waitFor(() => screen.getByTestId("research-paper-a"));
  fireEvent.changeText(screen.getByTestId("research-search"), "protein");
  await waitFor(() => screen.getByText("1 result"));
  expect(screen.queryByTestId("research-paper-b")).toBeNull();
  fireEvent.changeText(screen.getByTestId("research-search"), "zzz");
  await waitFor(() => screen.getByText("No verified papers on that yet"));
});
test("topic, type and when filters apply and are stored in the synced state; Clear all resets", async () => {
  seedCache([paper("a", { topics: ["sleep"], type: "meta" }), paper("b", { topics: ["strength"], type: "rct" }), paper("c", { topics: ["sleep"], type: "rct", publishedAt: Date.now() - 200 * DAY, addedAt: Date.now() - 200 * DAY })]);
  await show();
  await waitFor(() => screen.getByTestId("research-paper-a"));
  fireEvent.press(screen.getByTestId("research-topic-sleep"));
  await waitFor(() => expect(screen.queryByTestId("research-paper-b")).toBeNull());
  expect(screen.getByTestId("research-paper-a")).toBeTruthy();
  fireEvent.press(screen.getByTestId("research-more-filters"));
  fireEvent.press(await screen.findByTestId("research-when-all"));
  await waitFor(() => screen.getByTestId("research-paper-c"));
  fireEvent.press(screen.getByTestId("research-type-meta"));
  await waitFor(() => expect(screen.queryByTestId("research-paper-c")).toBeNull());
  await waitFor(() => expect(stored().research.filters).toEqual({ topics: ["sleep"], types: ["meta"], recency: "all" }));
  fireEvent.press(screen.getByTestId("research-clear"));
  await waitFor(() => screen.getByTestId("research-paper-b"));
  await waitFor(() => expect(stored().research.filters).toEqual({ topics: [], types: [], recency: "latest" }));
});
test("the filter and search rules match the web's", () => {
  const ps: any[] = [paper("a", { publishedAt: Date.now() - 50 * DAY }), paper("b")];
  expect(filterList(ps, { topics: [], types: [], recency: "m1" }).map((p) => p.id)).toEqual(["b"]);
  expect(filterList(ps, { topics: [], types: [], recency: "latest" })).toHaveLength(2);
  expect(search(ps, "  PAPER  b ").map((p) => p.id)).toEqual(["b"]);
  expect(search(ps, "hypertrophy")).toHaveLength(2);                     // topic labels are searched
  expect(waitWords(Date.now() + 30000)).toBe("in a moment");
  expect(waitWords(Date.now() + 3 * 3600000)).toBe("in about 3 hours");
  expect(readResearchState({ research: "junk" })).toEqual({ saved: {}, read: {}, seen: {}, filters: { topics: [], types: [], recency: "latest" } });
});
test("Show more pages the list by 12", async () => {
  seedCache(Array.from({ length: 15 }, (_, i) => paper("p" + i)));
  await show();
  await waitFor(() => screen.getByTestId("research-more"));
  expect(screen.getAllByTestId(/^research-paper-p/)).toHaveLength(12);
  fireEvent.press(screen.getByTestId("research-more"));
  await waitFor(() => expect(screen.getAllByTestId(/^research-paper-p/)).toHaveLength(15));
});

test("save from the feed writes the synced state; Saved lists it; unsave removes it", async () => {
  seedCache([paper("a"), paper("b")]);
  await show({ state: { prefs: { units: "lb" }, sessions: [], research: { other: 1 } } });
  await waitFor(() => screen.getByTestId("research-save-a"));
  expect(screen.getByTestId("research-save-a").props.accessibilityLabel).toBe("Save this paper");
  fireEvent.press(screen.getByTestId("research-save-a"));
  await waitFor(() => expect(screen.getByTestId("research-save-a").props.accessibilityLabel).toBe("Saved, tap to remove"));
  await waitFor(() => expect(stored().research.saved.a).toBeGreaterThan(0));
  expect(stored().research.other).toBe(1);                                // unknown fields survive
  expect(stored().prefs.units).toBe("lb");
  fireEvent.press(screen.getByTestId("research-saved-link"));
  await waitFor(() => screen.getByText("Saved research"));
  expect(screen.getByTestId("research-paper-a")).toBeTruthy();
  expect(screen.queryByTestId("research-paper-b")).toBeNull();
  fireEvent.press(screen.getByTestId("research-save-a"));
  await waitFor(() => screen.getByText("Nothing saved yet"));
  expect(stored().research.saved).toEqual({});
});

test("a paper opens with every block, marks seen, opens the source in the browser, marks read, and Read lists it", async () => {
  seedCache([paper("a")]);
  const open = jest.spyOn(Linking, "openURL").mockResolvedValue(true as any);
  await show();
  await waitFor(() => screen.getByTestId("research-paper-a"));
  fireEvent.press(screen.getByTestId("research-paper-a"));
  await waitFor(() => screen.getByText("Quick takeaway"));
  for (const t of ["Take a", "studied a", "30 trained men", "found a", "for lifters a", "• Small sample", "Original paper →", "10.1/a"]) expect(screen.getByText(t)).toBeTruthy();
  expect(screen.getByText("Ada Smith, B Jones")).toBeTruthy();
  await waitFor(() => expect(stored().research.seen.a).toBeGreaterThan(0));
  await act(async () => { fireEvent.press(screen.getByTestId("research-original")); });
  expect(open).toHaveBeenCalledWith("https://doi.org/10.1/a");
  await act(async () => { fireEvent.press(screen.getByTestId("research-read")); });
  await waitFor(() => expect(screen.getByTestId("research-read")).toHaveTextContent("Read"));
  await waitFor(() => expect(stored().research.read.a).toBeGreaterThan(0));
  fireEvent.press(screen.getByTestId("research-back"));
  await waitFor(() => expect(screen.queryByText("Quick takeaway")).toBeNull());
  fireEvent.press(await screen.findByTestId("research-saved-link"));
  fireEvent.press(await screen.findByTestId("research-tab-read"));
  await waitFor(() => screen.getByTestId("research-paper-a"));
  open.mockRestore();
});
test("a paper without a summary says so, and a link that is not http(s) is never offered", async () => {
  seedCache([paper("a", { quickTakeaway: "", whatTheyStudied: "", whatTheyFound: "", url: "javascript:alert(1)", limitations: [] })]);
  await show();
  await waitFor(() => screen.getByText("Summary in progress. The paper itself is inside."));
  fireEvent.press(screen.getByTestId("research-paper-a"));
  await waitFor(() => screen.getByText("No summary yet"));
  expect(screen.queryByTestId("research-original")).toBeNull();
});
