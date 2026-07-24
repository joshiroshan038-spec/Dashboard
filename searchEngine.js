# Android APK Build Guide (via Capacitor)

This PWA can be wrapped into a real installable `.apk` using
[Capacitor](https://capacitorjs.com/). This requires **Android Studio
installed on your own machine** (or CI) — it can't be produced inside this
chat/sandbox since it needs the Android SDK, a signing keystore, and a build
environment I don't have here.

## Prerequisites (install once, on your machine)

- Node.js 18+
- [Android Studio](https://developer.android.com/studio) (installs the
  Android SDK + an emulator)
- A JDK (Android Studio bundles one)

## Steps

```bash
# From your project root (where index.html lives)
npm init -y                     # if you don't already have a root package.json
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli

npx cap init "AI Dashboard Builder Pro" "com.yourcompany.dashboardbuilder" --web-dir=.
# --web-dir=. because index.html is at the repo root, not in a dist/ folder

npx cap add android
```

This creates an `android/` folder — a full Android Studio project wrapping
your web app in a native shell (a WebView pointed at your bundled files).

### Point it at your deployed site (recommended) vs. bundled files

Two ways to run:
1. **Bundled (offline-first)**: Capacitor copies your `index.html`/`css`/`js`
   into the native app — works fully offline, matches the PWA's service
   worker design. This is the default with `--web-dir=.` above.
2. **Live URL**: edit `capacitor.config.json` and set `server.url` to your
   deployed domain (from `DEPLOYMENT_GUIDE.md`) if you want the app to always
   load the latest deployed version instead of whatever was bundled at build
   time. Trade-off: requires internet on first launch.

### Build the APK

```bash
npx cap sync android
npx cap open android
```

This opens the project in Android Studio. From there:
- **Build → Build Bundle(s) / APK(s) → Build APK(s)** for a quick debug APK
  you can sideload immediately for testing.
- For a real release you must sign it:
  1. Build → Generate Signed Bundle / APK
  2. Create a new keystore (Android Studio walks you through this) —
     **back this keystore file up somewhere safe; losing it means you can
     never update the app under the same package name again.**
  3. Choose APK (or Android App Bundle `.aab` if you're publishing to the
     Play Store, which requires `.aab` not `.apk`)
  4. Build type: `release`

The resulting signed `.apk`/`.aab` is in `android/app/release/`.

## Publishing to the Play Store (optional, separate from just having an APK)

If you want it on the Play Store (not just sideloadable):
1. Google Play Console account (one-time $25 registration fee)
2. Upload the signed `.aab`
3. Fill in store listing, content rating questionnaire, privacy policy URL
   (required — your backend's `.env.example` reminds you this app handles
   user accounts/data, so you need a real privacy policy page)
4. Submit for review

## Updating the app later

Any time you change the frontend code:
```bash
npx cap sync android
```
then rebuild in Android Studio. If you used the "Live URL" approach above,
users get updates automatically just by reopening the app (like any
website) — no re-publish needed for web-layer changes, only for native
plugin/permission changes.
