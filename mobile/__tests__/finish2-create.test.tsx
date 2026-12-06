/* L5 (for the lead, found by L4a): CREATING AN ACCOUNT SHOWS THE NEW ID AND KEY.
   createAccount used to switch the app to "ready", which takes the welcome route away
   (Stack.Protected in app/_layout.tsx) before welcome.tsx could show its "write these
   down" panel, so a new user never saw their ID and recovery key. Now the welcome screen
   stays up with them, and "I have written them down" opens the app. Signing in still goes
   straight in. fetch is mocked; no real account is made. */
import { renderRouter, screen, fireEvent, waitFor, act } from "expo-router/testing-library";

const kv = (require("expo-sqlite/kv-store") as any).__mem as Map<string, string>;
const keychain = (require("expo-secure-store") as any).__secure as Map<string, string>;
const NEW = { id: "E26-AB2C-XY9Z", key: "0123456789abcdef0123456789abcdef", name: "Sam" };
jest.setTimeout(20000);
let calls: { url: string; init: any }[] = [];
beforeEach(() => {
  kv.clear(); keychain.clear(); calls = [];
  global.fetch = jest.fn(async (url: any, init: any = {}) => {
    calls.push({ url: String(url), init });
    const u = String(url);
    if (u.endsWith("/account") && init.method === "POST") return { ok: true, status: 200, json: async () => NEW };
    if (u.endsWith("/session")) return { ok: true, status: 200, json: async () => ({ name: "Sam" }) };
    if (u.endsWith("/data") && !init.method) return { ok: true, status: 200, json: async () => ({ savedAt: 0, data: null }) };
    return { ok: true, status: 200, json: async () => ({ ok: true }) };
  }) as any;
});

test("Create shows the new ID and recovery key, then continues to Today", async () => {
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByText("Create an account"));
  await act(async () => { await fireEvent.press(screen.getByText("Create an account")); });
  await act(async () => { await fireEvent.changeText(screen.getByLabelText("Name"), "Sam"); });
  await act(async () => { await fireEvent.press(screen.getByText("Create")); });
  await waitFor(() => screen.getByText(NEW.id));
  expect(screen.getByText(NEW.key)).toBeTruthy();
  expect(screen.getByText("Write these down now")).toBeTruthy();
  expect(r.getPathname()).toBe("/welcome");
  /* the phone is signed in already: the credential is kept */
  expect(keychain.get("e26.account.id")).toBe(NEW.id);
  expect(calls.some((c) => c.url.endsWith("/account") && c.init.method === "POST")).toBe(true);
  await act(async () => { await fireEvent.press(screen.getByTestId("made-continue")); });
  await waitFor(() => expect(r.getPathname()).not.toBe("/welcome"));
  expect(screen.queryByText(NEW.key)).toBeNull();
});

test("signing in still goes straight into the app", async () => {
  const r = await renderRouter("./src/app");
  await waitFor(() => screen.getByTestId("go-signin"));
  await act(async () => { await fireEvent.press(screen.getByTestId("go-signin")); });
  await act(async () => { await fireEvent.changeText(screen.getByTestId("in-id"), NEW.id); });
  await act(async () => { await fireEvent.changeText(screen.getByTestId("in-key"), NEW.key); });
  await act(async () => { await fireEvent.press(screen.getByTestId("do-signin")); });
  await waitFor(() => expect(r.getPathname()).not.toBe("/welcome"));
});
