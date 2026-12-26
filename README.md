# Jai Ambe General Store

An Android app source project with a browser-based preview. The app and preview share the same storefront files in `web/`.

## Preview

After the first GitHub Actions deployment finishes, open:

**https://kg522521-art.github.io/jai-ambe-general-store/**

The preview is a responsive storefront with sample grocery products, cart, checkout, optional location sharing, and an admin panel. Hold the round store logo for about one second to open admin sign-in. The first visit lets you create an admin password; use **Stock** to add or remove available packages and upload or remove product images, and **Settings** to change the password, add or replace the store logo, or set the UPI QR image. Orders automatically reduce local stock, and customers cannot add more than the available quantity. Admins can delete an order; deleting returns its items to stock.

## Android source project

Open the `android/` folder in Android Studio, or build a debug APK with Gradle:

```sh
gradle -p android assembleDebug
```

The project uses the `web/` files as local Android WebView assets. The GitHub Actions Android workflow builds a debug APK and saves it as a downloadable workflow artifact. No APK is checked into this repository.

## Before using with customers or publishing on Google Play

This repository is a prototype, not a production ordering service. It stores the admin password, settings, cart, and orders only in the current browser/app installation. A customer order or location will **not** sync to another device or notify an admin. The first-use password and the local admin panel are not a secure substitute for server-side authentication. The QR option displays an image but does not process or verify payments. Product names, prices, delivery details, and payment options are sample data.

For a real store, connect a secured backend with server-side admin accounts, shared order storage, order notifications, payment verification, and a privacy policy before collecting customer details or location. Google Play release also needs a signed release bundle, store listing assets, and Play Console setup; the workflow artifact is a debug APK, not a Play-ready release.

## Project layout

- `web/` — browser preview and shared storefront UI
- `android/` — native Android Studio / Gradle source project
- `.github/workflows/` — GitHub Pages preview deployment and Android debug build
