# Try Element 26 on your iPhone, free

You need: your Windows PC, your iPhone, and both connected to the internet.
It costs nothing, and no Apple Developer membership is needed.

The app runs inside a free app called **Expo Go**. It is the real native app code, not the
website. The only differences: the icon and the name you see are Expo Go's, and push
notifications from a server are not available (reminders set on the phone itself work).

---

## Once only: set up (about 15 minutes)

### 1. On your iPhone: install Expo Go
- Open the **App Store**, search **Expo Go**, and tap **Get**.
  (It is made by "650 Industries, Inc.", the company behind Expo.)

### 2. On your PC: download the app's files
1. Click this link (it downloads a ZIP file of about 130 MB; it holds the website too):
   **https://github.com/ichbleibhier/ShowcaseE26/archive/refs/heads/claude/native-mobile.zip**
2. Open your **Downloads** folder, **right-click** `ShowcaseE26-claude-native-mobile.zip`,
   then choose **Extract All…**, then **Extract**.
3. A folder opens. Inside it is a folder with the same name. Open that one: you should see
   `START_HERE.bat`, `mobile`, `docs` and more.
   - *Tip:* move this folder somewhere easy, like **Documents**, and keep using it.

### 3. Make a free Expo account and sign in on the iPhone
Expo Go only opens a project when you are signed in, on the phone and on the PC.
1. Make a free account at **https://expo.dev/signup** (skip if you have one). It is free;
   signing up means accepting Expo's terms, which is your decision.
2. On the iPhone, open **Expo Go** and tap **Sign in**, with that account.
3. The PC side is done by the launcher: the first time you choose **1**, it offers to sign
   you in (type **Y**, then your Expo username and password). Option **6** does it any time.

If the iPhone ever shows **"You need to be signed in to Expo Go and Expo CLI"**, run option
**6**, sign in, then option **1** again.

### 4. Start the launcher
- Double-click **`START_HERE.bat`**.
  - If Windows shows a blue box saying "Windows protected your PC", click **More info**,
    then **Run anyway**. (This happens because the file was downloaded; it is a plain
    text script you can open in Notepad to read.)
- If it says **Node.js is needed**, type **Y** and press Enter. Windows installs it
  (click **Yes** if asked). When it finishes, close the window and double-click
  `START_HERE.bat` again.

---

## Every time: see the app on your phone

1. Double-click **`START_HERE.bat`**.
2. Type **1** ("Preview the app on my iPhone") and press **Enter**.
   - The first time, it downloads the app's building blocks. Wait a few minutes; lots of
     text scrolls past. That is normal.
3. It asks whether your iPhone is on the **same Wi-Fi** as the PC. Type **Y**, press **Enter**.
4. If Windows asks about the **firewall** for "Node.js", tick **Private networks** and click
   **Allow access**.
5. A square **QR code** appears in the black window.
6. On the iPhone, open the **Camera** app and point it at the QR code. Tap the banner that
   says **Open in Expo Go**.
7. If the iPhone asks to **find devices on your local network**, tap **Allow**.
8. Element 26 loads. The first load takes about 20 to 60 seconds; after that it is quick.

**What you should see:** the Element 26 welcome screen, with **Sign in**, **Create an
account** and **Use on this phone only**. Your existing account ID and recovery key work here.

**To stop:** click the black window and press **Ctrl** + **C**, then **Y**.

### It does not connect?
- Run option 1 again and answer **N** to the Wi-Fi question. This uses a tunnel through the
  internet and works on any network (it is a little slower). The first time, it may ask to
  install something called `@expo/ngrok`: type **Y**.
- Make sure Expo Go is up to date in the App Store.
- **"Project is incompatible with this version of Expo Go"** means Expo Go and the app are
  on different Expo versions. Tell me and I will update the app's version.

---

## Get the newest version I have made

- Double-click `START_HERE.bat`, type **2** and press **Enter**. It downloads my latest work
  and keeps everything else the same. The window closes at the end; open it again.

---

## Report a problem

1. On the iPhone, take a screenshot: press the **side button** and **volume up** together.
2. On the PC, in `START_HERE.bat`, type **4**. It runs every check and saves
   **Element26-problem-report.txt** on your Desktop.
3. Send me the screenshot, that file, and one sentence about what you tapped just before
   it happened.
- Inside the app: **Settings**, then **Report a problem**, shows any errors the app caught.
  Tap **Share** to send them.
- In Expo Go, **shaking the phone** opens a developer menu; **Reload** restarts the app.

---

## What this free preview can and cannot show

| Works in Expo Go | Needs the paid Apple membership (a real installed app) |
|---|---|
| Every screen, the workout logger, sync with your account | The Element 26 icon and name on the home screen |
| The liquid glass clips and live shapes | TestFlight: sharing test builds with other people |
| Reminders scheduled on the phone | Push messages sent from the server |
| Keychain storage of your account key | Submitting to the App Store |
| Haptics (the little taps when you tick a set) | |
