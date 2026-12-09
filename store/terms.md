# ELEMENT 26 terms of use — draft

Effective date: [OWNER TO FILL: policy effective date]
Publisher: [OWNER TO FILL: publisher legal name and data-controller identity]
Contact: [OWNER TO FILL: privacy and support contact email or URL]

ELEMENT 26 lets you plan and log strength workouts and view training calculations. The current iPhone app supports phone-only storage or account sync. Sources: `mobile/src/app/welcome.tsx`; `mobile/src/lib/workout.ts`; `mobile/src/lib/sync.ts`.

You control what you enter. Keep your account ID and recovery key safe: anyone with both can access the account, and there is no email reset. A phone-only log has no server backup. Sources: `mobile/src/app/welcome.tsx`; `mobile/src/app/(tabs)/settings.tsx`; `proxy/accountworker.js` (`auth`).

Training plans, effort estimates and progress figures are informational; they cannot assess your health or replace advice from a qualified professional. Stop exercising if you feel unwell and seek appropriate care. The figures depend on the data entered. Sources: `mobile/src/lib/workout.ts`; `mobile/src/lib/coach.ts`; `index.html` (Body and training calculations).

The web app has optional read-only coach share links. A link exposes its selected snapshot to anyone who has it until it expires or is revoked. Optional body, sleep, injury and note details are off by default. The iPhone app has the same feature for signed-in accounts (Settings and History, `mobile/src/ui/shares/`). Sources: `index.html` (`shareSnapshot`, `SHARE_EXTRAS`); `proxy/accountworker.js` (`/share`); `mobile/src/ui/shares/`.

In Settings, you may sign out or delete an account. Signing out removes this phone's copy; deletion also requests removal of the service's copy and associated records. A phone-only user may erase local data. Sources: `mobile/src/app/(tabs)/settings.tsx`; `mobile/src/state/AppState.tsx`; `proxy/accountworker.js` (`DELETE /account`). See [account deletion](account-deletion.md).

Use the service lawfully and do not interfere with other users' data or service operation. The account Worker enforces creation, sign-in and request limits. Source: `proxy/accountworker.js` (`NEW_ACCOUNTS_PER_HOUR`, `SESSION_FAILS_PER_HOUR`, `MAX_BODY`).

The publisher must approve final warranty, liability, termination and dispute language before use. [OWNER TO FILL: governing law and dispute venue] [OWNER TO FILL: minimum user age and any age restrictions] [OWNER TO FILL: publisher postal address and jurisdiction]
