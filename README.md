# AppAI

AppAI is a React Native application prototype. It uses the user's own Google Gemini API key to generate an app design. Every push to `main` builds an Android APK and a Windows Setup.exe, then publishes each as a GitHub Release. Expo Go is not needed to install or run the APK.

## Gemini API key

1. Create a Gemini API key at [Google AI Studio](https://aistudio.google.com/apikey).
2. Open AppAI's gear button, enter the key, and save it.
3. Enter an app idea and select **Gemini ile tasarla**.

The key is stored on the device using Android Keystore/iOS Keychain or Windows encrypted storage. It is not included in the app package or sent to this repository. Requests go directly from the app to Google's Gemini API using your key; Google's usage limits and billing terms apply. Do not use a shared developer key in a public client app.

## Download and install

Open the repository's [Releases](https://github.com/miracyazilimda/appai-mobile-builder/releases) page on an Android phone, download the latest APK, and install it. Android may ask you to allow installs from your browser.

## Windows installer

Open [Releases](https://github.com/miracyazilimda/appai-mobile-builder/releases) on a Windows computer, download the latest `AppAI-Setup` executable, and run it.

## Build manually

The GitHub Actions workflow can also be started from the repository's **Actions → Build Android APK → Run workflow** page.

## Run the development app

```bash
npm install
npm start
```
