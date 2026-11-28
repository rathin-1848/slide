# Paradox Slides

**Create. Present. Inspire.**

Developed under **Paradox Orbit**, Paradox Slides is a local-first, privacy-focused web presentation editor inspired by Microsoft PowerPoint and Google Slides. All presentation editing, storage, exports, and offline caching happen directly in your browser with zero backend servers, zero cloud databases, and zero required logins.

---

## Core Features

- **Local-First IndexedDB Persistence**: Automatic saving, recent presentation library (rename, duplicate, delete, search), crash session recovery, custom font storage, and storage usage monitoring.
- **Interactive Slide Canvas (Fabric.js)**: Multi-object selection, resize, rotate, group/ungroup, lock/unlock, smart alignment guides, snap-to-grid, rulers, image cropping, drag-and-drop image upload, and right-click context menus.
- **9-Tab PowerPoint-Inspired Ribbon**: File, Home, Insert, Design, Transitions, Animations, Slide Show, Review, and View.
- **Rich Elements**: Text boxes (fonts, sizes, styles, superscript/subscript, lists, line/letter spacing, custom `.ttf`/`.otf`/`.woff`/`.woff2` font upload), 17 geometric & flowchart shapes, interactive tables, Chart.js charts (Bar, Line, Area, Pie, Doughnut, Scatter), icons, hyperlinks, and local audio/video playback.
- **22 Locally Bundled Templates**: Spanning Education, Technology, AI, Business, Startup Pitch, Research, Minimal, Corporate, Creative, Portfolio, Science, Dark Professional, Gradient, and Modern Academic.
- **Animations & Transitions**: 11 object animations and 8 slide transitions with preview and browser presentation playback.
- **Multi-Format Import & Export**:
  - **`.pptx` Export (PptxGenJS)** — editable text, shapes, tables, charts, images, speaker notes, and honest compatibility notes.
  - **`.pdf` Export (jsPDF)** — watermark-free export of all slides, current slide, or selected slides.
  - **PNG / JPEG & ZIP Export** — single slide or all slides packaged via JSZip.
  - **`.pslide` Native Archive** — structured ZIP project format preserving every slide, asset, animation, and transition.
  - **`.pptx` Import** — client-side OpenXML parsing with explicit unsupported-feature diagnostics.
- **Fullscreen Presentation Mode**: Keyboard & mouse navigation, presentation timer, speaker notes overlay, slide navigator, laser pointer, and freehand on-screen drawing tools.
- **Offline PWA**: Installable Progressive Web App cached via Workbox Service Worker.

---

## Local Development & Installation

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build

```bash
npm run build
```

This generates the static site inside `dist/` with base path `/` by default (ready for Vercel, Netlify, Cloudflare Pages, and `npm run preview`). You can override the base path at build time via `VITE_BASE_PATH=/subpath/ npm run build`.

---

## Vercel / Netlify / Cloudflare Pages Deployment

1. Push this repository to GitHub.
2. Import the repository in **Vercel** (preset: **Vite**, build command: `npm run build`, output directory: `dist`). `vercel.json` is already included.
3. Deploy — assets are served from `/` automatically with zero extra configuration.

## GitHub Pages Deployment

1. Push this repository to GitHub with the default branch named `main`.
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Every push to `main` runs `.github/workflows/deploy.yml`, automatically sets the base path to `/<your-repo-name>/` (or `/` for `<user>.github.io` repos), builds `dist/`, and publishes to GitHub Pages.

---

© 2026 Paradox Orbit. All rights reserved.
