# ARK-E

![Version](https://img.shields.io/badge/version-3.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![React](https://img.shields.io/badge/react-19.2-61dafb)
![TypeScript](https://img.shields.io/badge/typescript-5.8-3178c6)
![Three.js](https://img.shields.io/badge/three.js-0.178-000000)
![Offline](https://img.shields.io/badge/works-offline-brightgreen)
![RTL](https://img.shields.io/badge/rtl-ready-8b5cf6)

ARK-E is a private, local-first memory archive for the browser. It keeps your photos with their stories, moods, locations, and threaded replies on your own device. You browse the archive through a 3D black hole landing scene and a 3D constellation, and you can gift any memory as a shareable card.

The ARK-E family:

- [arke](https://github.com/mh3nj/ArkE): this browser web app (React + Vite).
- [arke-desktop](https://github.com/mh3nj/ArkE-desktop): Windows desktop client (C++20, Win32, GDI+).
- [arke-mobile](https://github.com/mh3nj/ArkE-mobile): Android app (Flutter).

All three clients share the same archive format, so a ZIP exported from one can be imported into another.

## Screenshots

| Black hole landing | Menu drawer |
|--------------------|-------------|
| ![Landing](docs/screenshots/web-landing.png) | ![Menu](docs/screenshots/web-menu.png) |

| Theme Studio | About |
|--------------|-------|
| ![Theme Studio](docs/screenshots/web-theme-studio.png) | ![About](docs/screenshots/web-about.png) |

Screenshots were captured from the running app in Chrome at 1440 x 900.

## Features

- **Black hole landing**: a 3D black hole scene with memory nodes in orbit.
- **Constellation view**: memories as stars in 3D, with same-mood arcs, mood filtering, and text search. On small screens it becomes a card list.
- **Memory view**: full-screen photo, story, mood badge, location, view count, and threaded replies.
- **Threaded replies**: up to three levels deep, with images and link previews.
- **Moods**: five built-in moods plus custom moods with your own label, emoji, and color.
- **Gift cards**: turn a memory into a styled PNG card with a custom recipient, message, font, colors, background, and image fit.
- **Theme Studio**: 34 light and dark themes from `mh3nj-themes`, plus custom themes and per-preset overrides. Theme selection and edits persist in `localStorage`.
- **Archive export and import**: export a ZIP with `memories.json` and an `images/` folder, and import it back on any ARK-E client.
- **Nine languages**: English, Persian, German, Arabic, Turkish, Japanese, Korean, Chinese, and Hindi. Persian and Arabic use full RTL layout.
- **No accounts, no tracking, no telemetry.**

## Data privacy

| Aspect | Implementation |
|--------|----------------|
| Archive storage | browser `localStorage` (key: `arke-archive`) |
| Custom moods | `localStorage` (key: `ark-e-custom-moods`) |
| Theme data | `localStorage` |
| Tracking, analytics, telemetry | none |
| Export | ZIP with `memories.json` and `images/` |
| Import | ZIP or JSON archive |

When you paste a generic link (not YouTube, Vimeo, or an image) into a memory or reply, the app can fetch a title, description, and preview image through the public `api.allorigins.win` CORS proxy so the link renders as a rich card. This only happens for links you paste. The returned HTML is sanitized with DOMPurify before it reaches the page. No other feature makes a network request.

## Tech stack

- React 19.2, TypeScript 5.8, Vite 7.2
- Three.js 0.178 with `@react-three/fiber` 9.6 and `@react-three/drei` 10.7
- Tailwind CSS 3, Framer Motion 12.40
- i18next 25.6 with `react-i18next` and the browser language detector
- JSZip for archives, `browser-image-compression` for photos, `html2canvas` for gift cards, DOMPurify for sanitizing

## Getting started

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Open the printed local URL in a modern browser.

### Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and build the static site into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run theme and locale tests with `tsx` |

### Deploying

`npm run build` writes a static site to `dist/`. Upload that folder to any static host. The site works offline after the first load, except for the optional link preview request described above.

## Project structure

```
.
├── public/                     Favicons, logos, and star texture
├── src/
│   ├── components/
│   │   ├── constellation/      MemoryConstellation.tsx
│   │   ├── gift/               TheGift.tsx
│   │   ├── landing/            BlackHoleLanding.tsx
│   │   ├── memory/             MemoryView.tsx
│   │   ├── modals/             AddMemoryModal.tsx, ThemeStudio.tsx
│   │   └── ui/                 CreateMoodForm.tsx, icons.tsx
│   ├── hooks/                  useArkE, useCompression, useMobile, useMoods
│   ├── i18n/                   i18next setup and 9 locale files
│   ├── types/                  Shared types and default moods
│   └── utils/                  id, sanitize, themes
├── themes/mh3nj-themes/        34 light and dark theme JSON files
├── docs/screenshots/           Screenshots used in this README
├── index.html
├── package.json
├── vite.config.ts
└── LICENSE
```

## Archive format

Export creates `arke-archive-YYYY-MM-DD.zip` containing:

- `memories.json`: the full archive object, with images embedded as data URLs.
- `images/`: the same images as separate files for easy browsing.

Import accepts a ZIP containing `memories.json`, `archive.json`, or `arke-archive.json`, or a raw JSON archive.

## Reporting issues

Found a bug or an issue? Email [report@mh3n.com](mailto:report@mh3n.com) or open an issue on the [GitHub repository](https://github.com/mh3nj/ArkE/issues). You can use the bug report template, or simply describe the problem in your own words.

## Credits

- Developed by [Mohsen Jafari](https://mh3n.com) at [Dahgan](https://dahgan.com), with brand identity by [Parsegan](https://parsegan.com).
- Developer: [Mohsen Jafari](https://mh3n.com) ([github.com/mh3nj](https://github.com/mh3nj))

## License

MIT. See [LICENSE](LICENSE).
