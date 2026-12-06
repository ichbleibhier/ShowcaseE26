/* The account service client. Same Worker, same routes, same payloads as the web app
   (index.html apiFetch / createAccount / accountPull / accountPush / deleteAccount). */
import { authHeader, type AccountCredential, type State } from "@element26/core";
import { E26_API, API_TIMEOUT_MS } from "./config";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
async function call(path: string, init: RequestInit = {}): Promise<Response> {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), API_TIMEOUT_MS);
  try {
    return await fetch(E26_API.replace(/\/+$/, "") + path, {
      ...init, signal: ac.signal,
      headers: { ...(init.headers as Record<string, string> || {}) },
    });
  } finally { clearTimeout(t); }
}
export async function createAccount(name: string): Promise<{ id: string; key: string; name: string }> {
  const res = await call("/account", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: String(name || "").replace(/\s+/g, " ").trim().slice(0, 32) }) });
  if (res.status === 429) throw new ApiError(429, "Too many accounts were created from this connection. Try again in an hour.");
  const j = await res.json().catch(() => null);
  if (!res.ok || !j || !j.id || !j.key) throw new ApiError(res.status, "The account service would not create an account (" + res.status + ").");
  return j;
}
/* Checks an ID + key pair. The Worker gives the same answer for "no such ID" and "wrong
   key", on purpose, and so does this. */
export async function verifyAccount(c: AccountCredential): Promise<{ name: string }> {
  const res = await call("/session", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: c.id, key: c.key }) });
  if (res.status === 401) throw new ApiError(401, "That ID and key do not match an account.");
  if (!res.ok) throw new ApiError(res.status, "The account service answered with an error (" + res.status + ").");
  const j = await res.json().catch(() => ({}));
  return { name: (j && j.name) || "" };
}
export async function pullData(c: AccountCredential): Promise<{ savedAt: number; data: State | null }> {
  const res = await call("/data", { headers: { Authorization: authHeader(c) } });
  if (res.status === 401) throw new ApiError(401, "The service rejected this account's ID and key.");
  if (!res.ok) throw new ApiError(res.status, "Could not read the account (" + res.status + ").");
  const j = await res.json();
  return { savedAt: Number(j && j.savedAt) || 0, data: (j && j.data && typeof j.data === "object") ? j.data : null };
}
export async function pushData(c: AccountCredential, savedAt: number, data: State): Promise<void> {
  const res = await call("/data", { method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: authHeader(c) },
    body: JSON.stringify({ savedAt, data: syncSafeState(data) }) });
  if (!res.ok) throw new ApiError(res.status, "Could not write to the account (" + res.status + ").");
}
/* Deletes the account, its data and every share link, server-side (Worker DELETE
   /account). Apple guideline 5.1.1(v) requires this to be reachable inside the app. */
export async function deleteAccount(c: AccountCredential): Promise<{ shares: number }> {
  const res = await call("/account", { method: "DELETE", headers: { Authorization: authHeader(c) } });
  if (res.status === 401) throw new ApiError(401, "The service rejected this account's ID and key.");
  if (!res.ok) throw new ApiError(res.status, "The account could not be deleted (" + res.status + ").");
  const j = await res.json().catch(() => ({}));
  return { shares: Number(j && j.shares) || 0 };
}
/* Port of index.html syncSafeState(): the optional GitHub token never leaves the device. */
export function syncSafeState(s: State): State {
  const out: State = Object.assign({}, s);
  if (out.sync && typeof out.sync === "object") out.sync = Object.assign({}, out.sync as object, { token: "" });
  return out;
}

/* REPORT A PROBLEM: index.html sendReport(), the same POST /report with the account's
   Authorization header. The Worker keeps only the fields it names (proxy/accountworker.js)
   and allows a few an hour. Unlike the web there is no retry queue yet: a report that fails
   stays in the box for the person to send again. */
export type ReportWhy = "account" | "offline" | "missing" | "auth" | "rate" | "server";
export const REPORT_WHY: Record<ReportWhy, string> = {
  account: "reports are sent from your account, so we can reply. Sign in to an account to send one",
  offline: "no connection",
  missing: "the report service did not recognise that address",
  auth: "your account was not accepted. Check you are signed in",
  rate: "that is a few reports in an hour. Try again a bit later",
  server: "the report service is having trouble. Try again later",
};
export async function sendReport(c: AccountCredential | null, rec: Record<string, unknown>): Promise<{ ok: boolean; why?: ReportWhy }> {
  if (!c) return { ok: false, why: "account" };
  let res: Response;
  try {
    res = await call("/report", { method: "POST",
      headers: { "Content-Type": "application/json", Authorization: authHeader(c) }, body: JSON.stringify(rec) });
  } catch { return { ok: false, why: "offline" }; }
  if (res.ok) return { ok: true };
  if (res.status === 404) return { ok: false, why: "missing" };
  if (res.status === 401 || res.status === 403) return { ok: false, why: "auth" };
  if (res.status === 429) return { ok: false, why: "rate" };
  return { ok: false, why: "server" };
}
