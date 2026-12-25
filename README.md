# Desk Stand

Live site: **https://peterkuo.github.io/desk-stand/**

A minimalist A4 foldable tent-card generator for phones, tablets, and desktop browsers. Switch between two everyday scenes:

1. **Temporary Parking Phone Stand** — oversized tabular monospace phone number, polite message presets (e.g. "Temporarily parked, back soon"), optional fold-line privacy cover (hides the phone number on the rear face), and optional backup contact.
2. **Guest Wi-Fi Stand** — enter SSID, password, encryption type (`WPA/WPA2/WPA3`, `WEP`, or open `nopass`), hidden network flag, and an optional welcome line. Generates a standard `WIFI:T:...;S:...;P:...;;` QR code **100% locally** using a zero-dependency ISO/IEC 18004 encoder (`qr.js`).

The live preview mirrors the top half 180° for A4 half-fold standing with light dashed fold lines and subtle corner crop marks. Print directly via `@media print` (A4 portrait, 100% scale, headers/footers off) or export a crisp **300 dpi PNG (`2480 × 3508 px`)** — zero website watermarks.

## Privacy and zero uploads

- **100% local processing**: Phone numbers, backup contacts, Wi-Fi SSIDs, passwords, and QR code rendering stay strictly in your browser (`localStorage` only for restoring your own draft).
- **Zero watermarks**: Printed sheets and exported PNGs contain no website URL or author branding.
- **Clean sharing**: The **Share** button copies only the tool URL (`?lang=...`), never your phone number or Wi-Fi password.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/desk-stand/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes can use their last complete copy offline.

With the page focused, press `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file HTML copy. The downloaded file stays on its fixed version even when online.

- **iPhone / iPad**: Open in Safari → Share → **Add to Home Screen** → Add.
- **Android**: Open in Chrome → `⋮` menu → **Install** or **Add to Home screen**.

Supports 18 languages (`Automatic` follows the browser's primary language, falling back to English if unsupported; Taiwan Traditional Chinese shows **極簡立牌印製**).

## Version history

Open **?** and expand **Version history** while online to open or download archived earlier releases with isolated storage.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Open [the preview](http://127.0.0.1:4173/). Public directory catalog: [TaiOne Web Apps](https://peterkuo.github.io/webApps/).

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
