# Account service: security audit and the web + native design

Scope: `proxy/accountworker.js` (Cloudflare Worker, KV namespace `E26_ACCOUNTS`), audited
6 Dec 2026 for the native brief, part 5. **Nothing here is deployed.** The changes are on
branch `claude/native-mobile` and were tested only against an in-memory store
(`tests/specs/accountworker.mjs`, `tests/share-worker.mjs`). Production is untouched.

## How it works (unchanged)

- An account is an ID (`E26-XXXX-XXXX`) and a 128-bit random key, both made by the server.
  The key is shown once and stored only as a SHA-256 hash, compared in constant time.
- Every route except account creation and the public share read needs
  `Authorization: Bearer <ID>.<key>`. The account comes from the credential, never from a
  path, body or query value, so one account cannot name another.
- Share links are 128-bit tokens that expire on their own (30 days by default, 90 at most).

## Findings

| # | Finding | Severity | Status |
|---|---|---|---|
| 1 | **Deleting an account left data behind**: the phone's push address and token, every scheduled reminder (including its text), queued messages, the last send status, and every problem report (with the account ID and name). Scheduled reminders kept firing to a deleted account's phone until they expired. Store rules (Apple 5.1.1(v), Google Play account deletion) need full deletion. | High | Fixed, tested |
| 2 | **Origin was treated as proof of the caller.** Any script can send any Origin, so it never was. The native app had to send a copy of the website's Origin to get in. | Medium (design) | Fixed, tested |
| 3 | No limit on failed sign-in checks (`/session`). A key can't be guessed (128 bits), but a loop could spend the store's read budget. | Low | Fixed: 30 failures per address per hour |
| 4 | Account creation was limited per address only; many addresses meant no limit. | Low | Fixed: plus 300 per hour overall |
| 5 | Problem reports were parsed whatever their size. | Low | Fixed: 64 KB cap before parsing |
| 6 | The push read (`/push/pending?t=`) carries its token in the URL, which can end up in logs. | Low | Open: the service worker can only send a URL; the token only reads one queued message |

Verified as sound, with tests: data isolation between accounts, refusal of a wrong key or
an ID alone, identical answers for "no such ID" and "wrong key", key stored only as a hash,
share expiry and revocation, rate limits on share reads, creation and reports.

## The design for web and native

- **The credential is the proof.** Authenticated routes accept requests with no Origin
  (the native app). A request that carries an Origin from another website is still refused,
  because that is a browser page somewhere else, and the browser labels it honestly.
- **The two open routes stay bounded.** Account creation: 20 per address and 300 overall
  per hour. Share read: 120 per address per hour, and a token is needed.
- **On the phone**, the key lives in the iOS Keychain / Android Keystore
  (`expo-secure-store`, this-device-only) and never in the training data store. Already
  built and tested in `mobile/`.
- **Stronger later:** Apple App Attest and Google Play Integrity can prove a request came
  from the real app. App Attest needs the paid Apple Developer membership and a signed build,
  so it waits for that decision.

## To deploy (needs your approval)

1. Deploy `proxy/accountworker.js` with `wrangler deploy -c wrangler.accounts.toml`. This
   is a production server change, so it needs your go-ahead. Free on the Workers free plan.
2. After it is live, remove the copied Origin from the native app (`mobile/src/lib/config.ts`,
   `E26_ORIGIN`) and its test assertion. Doing that before deploying would break sign-in.
3. Existing problem reports have no account in their metadata. Deletion reads them to check,
   which is fine at the current volume.

## Tests

- `tests/specs/accountworker.mjs`: 26 checks. Before the fix, 8 failed and showed findings
  1 to 5. After the fix, all pass.
- `tests/share-worker.mjs`: its "no Origin is refused" check now asserts the new policy (a
  public share read with no Origin gets nothing for a token that isn't real). Its fake store
  gained `list()`, which real KV has.
- `origin.mjs`, `doms.mjs`, `restcron.mjs`, `restpush.mjs`: pass unchanged.
