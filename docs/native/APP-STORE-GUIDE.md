# Put Element 26 on the App Store, from a Windows PC

This guide goes in three parts. Do them in order. Each step says what it costs.

- **Part A:** get an Apple Developer account. It costs **$99 a year**.
- **Part B:** build the real app in Expo's cloud and install it from **TestFlight**. Free within Expo's monthly build allowance.
- **Part C:** fill in the App Store page and send it to Apple for review. Free.

You don't need a Mac. Expo builds the iPhone app on its own computers.

Nothing here has been done for you yet. Nothing has been bought or submitted.

---

## Part A: Apple Developer account (once, about 1–2 days)

### A1. Decide: you, or a company?
- **As yourself (individual):** fastest. The App Store shows your own name as the seller.
- **As a company:** the App Store shows the company name. You need a free **D-U-N-S number**
  for the company first. Apple links to the request page during sign-up. Getting the number
  can take up to about two weeks.

If you're not sure, start as yourself. You can't simply switch later. Apple can move an app to a
company account, but it is a separate process.

### A2. Make sure your Apple ID is ready
1. On your iPhone: **Settings → [your name] → Sign-In & Security**.
2. **Two-Factor Authentication** must be **On**. Apple requires it.

### A3. Enroll
1. On your iPhone, install the free **Apple Developer** app from the App Store.
   Enrolling in the app is the easiest way.
2. Open it, go to **Account**, sign in with your Apple ID, and tap **Enroll Now**.
3. Fill in your details. Use your real legal name, exactly as on your ID.
4. Pay the **$99** yearly fee.
5. Wait for the email "Welcome to the Apple Developer Program". This usually takes from a few
   hours to 2 days.

**When it's done:** you can sign in at **https://appstoreconnect.apple.com**.

---

## Part B: build the app and put it on TestFlight (about 1 hour the first time)

You use the same folder and Expo account as in `docs/native/IPHONE-PREVIEW.md`. If you haven't
done that guide yet, do its **"Once only"** part first: install Node.js, download the files,
and make your Expo account.

### B1. Open a terminal in the app folder
1. Open the downloaded folder, then the **`mobile`** folder inside it.
2. Click the address bar at the top of the window, type **`cmd`**, and press **Enter**.
   A black window opens, already in the right folder.

### B2. Install Expo's build tool (once)
Type this and press Enter:

```
npm install -g eas-cli
```

### B3. Sign in to Expo
```
eas login
```
Type your Expo username and password.

### B4. Connect the project to your Expo account (once)
```
eas init
```
Answer **Y** to create the project. This adds one line, the project's ID, to `app.json`.
**Tell me when you've done this**, so I keep that line in the code from then on.

### B5. Build the iPhone app in the cloud
```
eas build -p ios --profile production
```
What happens:
1. It asks **"Do you want to log in to your Apple account?"** Type **Y**. Use the Apple ID from
   Part A. Your phone shows a 6-digit code; type it in.
2. It offers to make the **certificates** and the **provisioning profile** for you. Say **Y** to
   each. These are the files that prove the app is yours.
3. The build runs on Expo's computers and takes about 15–30 minutes. You can close the window.
   The link it prints shows progress at **expo.dev**.

Free plan: Expo includes a limited number of builds a month. The current numbers are at
**https://expo.dev/pricing**. One build is enough for each new version.

### B6. Send it to TestFlight
When the build is done:
```
eas submit -p ios --latest
```
1. It asks you to sign in to Apple again. Do it.
2. If no app page exists yet in App Store Connect, it creates one for **Element 26** with the ID
   `io.github.ichbleibhier.element26`.
3. After a few minutes, the build appears in **App Store Connect → Element 26 → TestFlight**.
   Apple then checks it for about 10–30 minutes. You get an email when it's ready.

If App Store Connect asks about **encryption** ("Export Compliance"): the app only uses the
standard encryption built into iPhone networking (HTTPS), so the answer is **"None of the
algorithms mentioned above"**. Tell me, and I'll add a setting so Apple stops asking.

### B7. Install it on your iPhone
1. On your iPhone, install **TestFlight** from the App Store (free, made by Apple).
2. In App Store Connect: **TestFlight → Internal Testing → +**. Add yourself with your Apple ID email.
3. Open the email on your iPhone and tap **View in TestFlight**, then **Install**.

**Now Element 26 is a real app on your phone**, with its own icon. Use it for a few days.
Tell me anything that looks wrong. This is also the device check that's still on our list.

---

## Part C: the App Store page and review (about 1–2 hours, then Apple's wait)

### C1. Fill in the 15 blanks
The drafts are ready in the **`store/`** folder: privacy policy, terms, account deletion, the App Store
text and the privacy answers. Some details only you can provide. They're listed in **`store/README.md`**:
your legal name, an address, a support email, the minimum age, and so on.
**Send me your answers in a message**, and I'll put them in all the documents.

### C2. Put the privacy policy and support page online
Apple needs two **public web addresses**: one for the privacy policy and one for support. I can add both
as pages on the Element 26 website once the blanks are filled. Then you just paste the two links into
App Store Connect.

### C3. Screenshots
Apple needs screenshots in the size of its largest iPhone. **I can make these for you** from the
app, at the exact size App Store Connect asks for. You only drag them in.

### C4. Fill in the page in App Store Connect
In **App Store Connect → Element 26 → App Store**:
1. **Name, subtitle, description, keywords:** copy them from `store/app-store-listing.md`.
2. **Screenshots:** drag them in.
3. **Privacy Policy URL** and **Support URL:** from C2.
4. **App Privacy:** answer using `store/app-privacy-answers.md`, one question at a time.
5. **Age Rating:** answer the short questionnaire. It's a fitness app with no violence, gambling or
   adult content.
6. **App Review Information:** give Apple a test account (an account ID and recovery key with a
   sample plan), so the reviewer can see the app working. I can make this account for you.
7. **Build:** pick the TestFlight build from Part B.
8. **Price:** Free, unless you decide otherwise.

### C5. Submit
Press **Add for Review**, then **Submit to App Review**. Apple usually answers within **1–3 days**.
- **Approved:** you choose to release it now or on a date.
- **Rejected:** Apple says why. Send me the message and I'll fix it.

---

## Every new version after that
1. I prepare the new version and raise the version number.
2. You run **B5** (`eas build`) and **B6** (`eas submit`) again.
3. In App Store Connect: **+ Version**, write "What's new", pick the build, and submit.

---

## What I'll do whenever you say so (no cost)
- Add the encryption setting so Apple stops asking (B6).
- Fill the `store/` blanks with your answers, and put the privacy and support pages online (C1, C2).
- Make the App Store screenshots (C3).
- Make the App Review test account (C4.6).
- Check the release build against the notes in `store/README.md`.

## What only you can do
- Enroll in the Apple Developer Program and pay (Part A).
- Sign in to Expo and Apple when the commands ask (Part B).
- Answer the 15 blanks (C1).
- Press **Submit** (C5).
