# Setting up Cobalt

Cobalt is the AI's voice on your phone. When Claude (or any AI working on Element 26) needs
you, Cobalt texts you on Telegram and sends a voice note in a deep, calm voice. You answer by
replying with text or a voice note. Cobalt also tells you when a user sends a problem report.

It is free: Telegram costs nothing, and the voice comes out of Cloudflare's free daily
allowance. On the free plan Cloudflare refuses work past that allowance instead of billing,
and Cobalt stays well under it on its own. About 20 minutes, once. No command line needed.

## 1. Make the bot in Telegram (5 minutes)

1. Install Telegram on your iPhone if you don't have it, and sign in.
2. Search for **@BotFather** (blue tick) and open it. Send `/newbot`.
3. Name: `Cobalt`. Username: anything ending in `bot` that's free, for example `e26_cobalt_bot`.
   Keep the username to yourself: it's the address of your bot.
4. BotFather replies with a **token** (looks like `123456789:AAH...`). Keep that message. It's a
   password: don't paste it anywhere but Cloudflare (step 2).
5. Optional: send `/setuserpic` to BotFather to give Cobalt a picture.

## 2. Put Cobalt on Cloudflare (10 minutes)

In the Cloudflare dashboard (the same account as the other Element 26 workers):

1. **Workers & Pages** → **Create** → **Create Worker**. Name it `element26-cobalt` → **Deploy**.
2. **Edit code**. Delete what's there, paste the whole of `proxy/cobalt-worker.js` from the repo,
   → **Deploy**. (Ask Claude for the file if you need it; it's public in the repo.)
3. **Storage & Databases** → **KV** → **Create** a namespace called `COBALT`.
4. Back on the worker: **Settings** → **Bindings** → **Add**:
   - **KV namespace**: variable name `COBALT`, namespace `COBALT`.
   - **Workers AI**: variable name `AI`.
5. **Settings** → **Variables and Secrets** → **Add**, type **Secret** each time:
   - `TELEGRAM_TOKEN` = the token from BotFather.
   - `COBALT_KEY` = a long random password. Open the worker's address (step 3) first if you
     want one: the page shows a fresh one to copy.
6. Optional, as a plain **Text** variable: `COBALT_VOICE` = `zeus` (the default). Other deep
   voices to try: `orion`, `orpheus`, `perseus`, `arcas`.

## 3. Pair your phone (1 minute)

1. Open the worker's address in a browser (it's on the worker's page, something like
   `https://element26-cobalt.<your-name>.workers.dev`). You'll see a checklist.
2. In Telegram, open your bot and send `/start`. Cobalt says hello, in text and in voice.
   The first person to send `/start` becomes Cobalt's owner. That's why the bot's username
   stays private until you've done this.
3. Reload the page: every line should say Done.

## 4. Let Claude use it

Tell Claude the worker's address (not secret). Claude saves it in the repo as
`tools/cobalt/url.txt`, then shows you a **secure form** for the `COBALT_KEY`, so the key is saved
in the Claude environment, not in the chat and not in the repo. Never paste the key into a chat
message.

ChatGPT / Codex can use it too: the person running it sets `COBALT_URL` and `COBALT_KEY` as
environment secrets in that tool.

## 5. Optional: hear about user reports

This changes the live account worker, so it's your call. It sends you only the kind of report,
the screen and the app version. The user's own words, email and account stay where they are.

1. Have Claude deploy, or deploy yourself, the newest `proxy/accountworker.js` (it has the
   Cobalt hook; without a binding the hook does nothing).
2. On the `element26-accounts` worker: **Settings** → **Bindings** → **Add** → **Service binding**:
   name `COBALT_SERVICE`, service `element26-cobalt`.
3. Same worker, **Variables and Secrets**: add the secret `COBALT_KEY` with the same value as in 2.5.

At most 6 report alerts an hour. After that Cobalt stays quiet until the hour is up.

## If something goes wrong

- **No hello after `/start`**: reload the worker's page and check every line. Usually the token
  was pasted with a space, or the KV or AI binding is missing.
- **Text arrives but no voice**: the day's voice allowance is used up (resets at midnight UTC),
  or the AI binding is missing. Text keeps working.
- **Cobalt didn't understand a voice note**: he says so and asks you to type it.
- **Turn it off**: delete the `element26-cobalt` worker, or send `/deletebot` to BotFather.
