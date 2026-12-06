# Delete an ELEMENT 26 account

Public page URL: [OWNER TO FILL: public account deletion instructions URL]
Support contact: [OWNER TO FILL: privacy and support contact email or URL]

## In the iPhone app

1. Open **Settings** and choose **Delete account**.
2. Read the confirmation and choose **Delete everything**.
3. The app asks the account service to delete the account. If that succeeds, it clears the app's local SQLite data and Keychain credential. This cannot be undone. Sources: `mobile/src/app/(tabs)/settings.tsx`; `mobile/src/state/AppState.tsx`; `mobile/src/lib/api.ts`; `mobile/src/lib/storage.ts`; `mobile/src/lib/secure.ts`.

The service deletes the account record, synced training blob, live share snapshots and index, push subscription and reminder records, and associated problem reports. The Worker also clears account-scoped share and report counters for the current and previous hour. Source: `proxy/accountworker.js` (`DELETE /account`). The account blob and record have no configured TTL before deletion. [OWNER TO FILL: retention and backup deletion period for account data]

If the request fails, the app displays an error and keeps this phone's copy; try again when connected. Source: `mobile/src/state/AppState.tsx` (`deleteAccount`); `mobile/src/app/(tabs)/settings.tsx` (`confirmDelete`).

## If you only want data removed from this phone

In **Settings**, choose **Sign out**. The app erases its local data and credential; the account service copy stays available if you sign in again with the ID and recovery key. If you chose **Use on this phone** and never created an account, Settings offers **Erase**; that data has no server backup. Sources: `mobile/src/app/(tabs)/settings.tsx`; `mobile/src/state/AppState.tsx`; `mobile/src/app/welcome.tsx`.

If you no longer have your ID and key, the app has no email recovery flow. Ask [OWNER TO FILL: privacy and support contact email or URL] about a privacy request; server-account deletion cannot be promised without a way to verify ownership. Sources: `mobile/src/app/welcome.tsx`; `proxy/accountworker.js` (`auth`).

The web app has a separate deletion flow that attempts the server request and then wipes local data even if the request errors; the iPhone instructions above describe the native flow. Source: `index.html` (`deleteAccount`); `mobile/src/state/AppState.tsx` (`deleteAccount`).
