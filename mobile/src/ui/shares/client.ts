/* COACH SHARING, the account service client and the snapshot guard (lane CS).
   Same routes, same payloads and same words as the web (index.html shareCreate / shareList / shareRevoke,
   shareSnapshotSafe; proxy/accountworker.js POST /share, GET /shares, DELETE /share/<token>). The snapshot is
   built by the shared engine (buildShareSnapshot); nothing is computed here.

   Nothing in this file logs. The account key and the link's token are secrets: they go only into the
   Authorization header and the one URL the person is shown. Errors carry plain sentences, never the request. */
import { authHeader, createEngine, type AccountCredential, type ShareOpts, type State } from "@element26/core";
import { API_TIMEOUT_MS, E26_API, SITE_URL } from "../../lib/config";

export const SHARE_DAYS_DEFAULT = 30;
export const SHARE_DAYS_MAX = 90;
export const SHARE_WINDOWS = [7, 30, 90] as const;
/* The optional contents, each off by default, in the web's words (index.html SHARE_EXTRAS). */
export const SHARE_EXTRAS = [
  { k: "body", t: "Bodyweight and measurements", s: "Your weigh-ins and any tape measurements, as a trend." },
  { k: "sleep", t: "Sleep and check-ins", s: "The hours and the energy ratings behind the readiness numbers." },
  { k: "injuries", t: "Niggles and injuries", s: "What hurts, where, and what the app is doing about it." },
  { k: "notes", t: "Session notes", s: "Anything you have typed about a session or an exercise." },
] as const;
export type ExtraKey = (typeof SHARE_EXTRAS)[number]["k"];

/* The page a link opens, in a browser (owner decision 6: no universal links). The web builds it off its own
   location; the phone has none, so it is the public site (SITE_URL, lib/config.ts). The viewer reads "#share=<token>". */
export const SHARE_PAGE = SITE_URL;
export const shareUrlFor = (token: string): string => SHARE_PAGE + "#share=" + token;

export interface LiveShare { token: string; at: number; expiresAt: number; label: string; size?: number }
export type ShareFail = "account" | "offline" | "stale" | "rate" | "full" | "auth" | "safety" | "server";
export type Made = { ok: true; token: string; expiresAt: number; days: number; url: string } | { ok: false; why: ShareFail; message: string };
export type Listed = { ok: true; shares: LiveShare[] } | { ok: false; why: ShareFail; message: string; shares: LiveShare[] };
export type Revoked = { ok: true } | { ok: false; why: ShareFail; message: string };

export const SAY = {
  account: "Sharing needs an Element 26 account that is signed in.",
  offline: "No connection to the account service. Nothing has left your phone. Try again when you are online.",
  stale: "This account service does not do sharing yet. It needs updating before links can be made. Nothing has left your phone.",
  rate: "That is too many links in an hour. Try again later.",
  full: "You have too many live links. Revoke one first.",
  auth: "The account service did not accept your sign-in. Sign in again from Settings.",
  server: "The account service is having trouble. Nothing was shared. Try again in a moment.",
} as const;

/* The options in force with the web's defaults: thirty days, every extra off (index.html shareOpts). */
export function shareOptsOf(state: State | null | undefined): ShareOpts {
  const o: any = (state && (state as any).shareOpts && typeof (state as any).shareOpts === "object") ? (state as any).shareOpts : {};
  return {
    days: Math.min(SHARE_DAYS_MAX, Math.max(1, Math.round(Number(o.days) || SHARE_DAYS_DEFAULT))),
    body: !!o.body, sleep: !!o.sleep, injuries: !!o.injuries, notes: !!o.notes,
  };
}
/* The state with one option stored (index.html setShareOpt), as a new object for AppState.replaceState. */
export function withShareOpt(state: State, k: keyof ShareOpts, v: boolean | number): State {
  const cur: any = (state as any).shareOpts && typeof (state as any).shareOpts === "object" ? (state as any).shareOpts : {};
  return { ...(state as any), shareOpts: { ...cur, [k]: v } } as State;
}

/* What leaves the phone is searched for anything that looks like a key, a token or an account id first; a hit
   refuses the share rather than trimming it (index.html SHARE_FORBIDDEN, same list). */
const FORBIDDEN = [/\bE26-[0-9A-Z]{4}-[0-9A-Z]{4}\b/, /\b[a-f0-9]{32,}\b/i, /"key"/i, /"token"/i, /"keyHash"/i, /"endpoint"/i, /\bghp_/, /BEARER/i];
export function buildSnapshotSafe(state: State, opts: ShareOpts, now: number, displayName = ""): { err: string | null; snap: any } {
  /* the engine may tidy the state it is given, so it gets a copy; the options are passed whole */
  const e = createEngine({}, { nowMs: () => now } as any);
  e.setState(JSON.parse(JSON.stringify(state || {})));
  const snap = e.buildShareSnapshot(opts, now, displayName);
  const text = JSON.stringify(snap);
  for (const re of FORBIDDEN) {
    if (re.test(text)) return { err: "This snapshot contains something that must not be shared. Nothing has been sent.", snap: null };
  }
  if (text.length > 1024 * 1024) {
    return { err: "That snapshot is over a megabyte. Turn off the optional contents, or share a shorter window.", snap: null };
  }
  return { err: null, snap };
}

async function call(path: string, init: RequestInit): Promise<Response> {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), API_TIMEOUT_MS);
  try { return await fetch(E26_API.replace(/\/+$/, "") + path, { ...init, signal: ac.signal }); }
  finally { clearTimeout(t); }
}
const failOf = (status: number): ShareFail =>
  status === 401 || status === 403 ? "auth" : status === 404 ? "stale" : status === 429 ? "rate" : status === 409 ? "full" : "server";
const fail = (why: ShareFail, message?: string) => ({ ok: false as const, why, message: message || SAY[why as keyof typeof SAY] });

export async function createShare(cred: AccountCredential | null, state: State, opts: ShareOpts, now = Date.now(), displayName = ""): Promise<Made> {
  if (!cred) return fail("account");
  const built = buildSnapshotSafe(state, opts, now, displayName);
  if (built.err) return fail("safety", built.err);
  let res: Response;
  try {
    res = await call("/share", { method: "POST", headers: { "Content-Type": "application/json", Authorization: authHeader(cred) },
      body: JSON.stringify({ data: built.snap, days: opts.days, label: "" }) });
  } catch { return fail("offline"); }
  const j: any = await res.json().catch(() => null);
  if (res.status === 409 && j && j.error) return fail("full");
  if (!res.ok || !j || !j.token) return fail(failOf(res.status));
  return { ok: true, token: String(j.token), expiresAt: Number(j.expiresAt) || 0, days: Number(j.days) || opts.days, url: shareUrlFor(String(j.token)) };
}
export async function listShares(cred: AccountCredential | null): Promise<Listed> {
  if (!cred) return { ...fail("account"), shares: [] };
  let res: Response;
  try { res = await call("/shares", { headers: { Authorization: authHeader(cred) } }); }
  catch { return { ...fail("offline"), shares: [] }; }
  if (!res.ok) return { ...fail(failOf(res.status)), shares: [] };
  const j: any = await res.json().catch(() => null);
  const list: LiveShare[] = ((j && j.shares) || []).filter((x: any) => x && typeof x.token === "string")
    .map((x: any) => ({ token: x.token, at: Number(x.at) || 0, expiresAt: Number(x.expiresAt) || 0, label: String(x.label || ""), size: x.size }));
  return { ok: true, shares: list };
}
export async function revokeShare(cred: AccountCredential | null, token: string): Promise<Revoked> {
  if (!cred) return fail("account");
  let res: Response;
  try { res = await call("/share/" + encodeURIComponent(token), { method: "DELETE", headers: { Authorization: authHeader(cred) } }); }
  catch { return fail("offline"); }
  return res.ok ? { ok: true } : fail(failOf(res.status));
}

/* "30 days" / "1 day"; the date a link stops, in the person's own locale. */
export const daysWord = (d: number) => `${d} ${d === 1 ? "day" : "days"}`;
export const expiryWord = (at: number, now = Date.now()): string => {
  const left = Math.ceil((at - now) / 864e5);
  const date = new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return left <= 0 ? "Expired" : `Stops working ${date}, in ${daysWord(left)}`;
};
