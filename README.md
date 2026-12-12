# AppAI

AppAI is a React Native application prototype. Every push to `main` builds an Android APK and a Windows Setup.exe, then publishes each as a GitHub Release. Expo Go is not needed to install or run the APK.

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
