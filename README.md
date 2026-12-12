# AppAI

React Native ve Expo ile Android/iOS icin hazirlanan yapay zeka uygulama tasarimcisi MVP'si.

## Expo Go ile telefonda deneme

1. Telefonda Expo Go uygulamasini yukle ve `https://snack.expo.dev` adresini ac.
2. Yeni bir Snack olusturup bu depodaki `App.tsx` dosyasinin icerigini `App.tsx` dosyasina kopyala.
3. Snack'te Expo Go ile acma secenegini kullan ve QR kodu tara.

Uygulama `expo-status-bar` paketini kullaniyor; Snack'e eklenmesi gerekirse bagimlilik olarak ekle.

## Bilgisayarda calistirma

```bash
npm install
npm start
```

## Android APK

```bash
npx eas-cli@latest build --platform android --profile preview
```

## iOS IPA

macOS'ta Apple Developer hesabiyla imzalama ayarindan sonra:

```bash
npx eas-cli@latest build --platform ios --profile preview
```
