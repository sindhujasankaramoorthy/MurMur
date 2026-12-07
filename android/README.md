# MurMur for Android

An installable Android app for MurMur, built as a
[Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity)
(TWA). The APK opens the deployed web app (`https://murmur-app-1itv.onrender.com`)
full screen in Chrome's engine, with its own icon, splash screen and name.

Because it runs on Chrome, everything the web app does keeps working unchanged:
Web Push notifications (shown under the MurMur app name), Google sign-in,
voice and video calls, the camera for QR codes, file uploads and location.
New web deploys reach the app automatically; the APK only needs rebuilding to
change the icon, name, colours or URL.

## Build

```bash
./android/build-apk.sh
```

Needs JDK 17 and the Android SDK (platform 36, build-tools 36). The script finds
Homebrew's `openjdk@17` and an SDK at `../.android-sdk` or `~/Library/Android/sdk`,
or uses `JAVA_HOME` and `ANDROID_HOME` if set.

Output: `android/release/MurMur-v<version>.apk`, signed.

On the first run the script creates the signing key in `../MurMur-signing/`
(outside the repo) and writes `android/keystore.properties` (gitignored).
**Back up `MurMur-signing/`.** Android only installs an update signed with the
same key, so losing it means users must uninstall and reinstall.

## Remove the address bar: deploy `assetlinks.json`

The build writes `public/.well-known/assetlinks.json` with the signing key's
SHA-256 fingerprint. Chrome hides its address bar only when the website serves
that file, which proves the site and the app belong together. Until it is
deployed, the app works but shows a thin bar with the site's address at the top.

After deploying the frontend, check:

```bash
curl https://murmur-app-1itv.onrender.com/.well-known/assetlinks.json
```

It must return the JSON, not the app's HTML page. Render serves files that exist
before applying the `/* → /index.html` rewrite, so no extra rule is needed.

If you publish on Google Play with Play App Signing, add the fingerprint of
Play's app signing key (Play Console → App integrity) to the same file.

## Install on a phone

Needs Android 7.0 or newer with Chrome (preinstalled on nearly all phones). With
no TWA-capable browser, the app falls back to opening the site in a Custom Tab.

Copy the APK to the phone and open it, allowing installs from that source when
asked. Or with USB debugging: `adb install -r android/release/MurMur-v1.0.0.apk`.

## Release an update

Raise `versionCode` (by 1) and `versionName` in `app/build.gradle`, then run the
build again with the same key.

## Change the website

Set `siteHost` in `app/build.gradle`, rebuild, and deploy the new
`assetlinks.json` to that site.
