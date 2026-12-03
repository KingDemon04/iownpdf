# IOwnPDF — Zero-Knowledge Client-Side PDF Suite

[![Deploy Status](https://img.shields.io/github/actions/workflow/status/KingDemon04/iownpdf/deploy.yml?branch=main&label=Cloudflare%20Deploy&style=flat-square&logo=githubactions&logoColor=white)](https://github.com/KingDemon04/iownpdf/actions/workflows/deploy.yml)
![Version](https://img.shields.io/badge/Version-v1.1.0-indigo?style=flat-square)
![Architecture](https://img.shields.io/badge/Architecture-100%25_Client--Side-FD3901?style=flat-square)
![Engine](https://img.shields.io/badge/Engine-WebAssembly_%2B_Web_Workers-0f0f0f?style=flat-square)
![PWA](https://img.shields.io/badge/PWA-Offline_Ready-emerald?style=flat-square)
![Security](https://img.shields.io/badge/CSP-Strict_Self_Only-blue?style=flat-square)
![License](https://img.shields.io/badge/License-AGPLv3-blue?style=flat-square)

**IOwnPDF** is a high-performance, privacy-first Progressive Web Application (PWA) for offline PDF reading, advanced manipulation, encryption, archival standardization, and optimization.

Unlike traditional cloud-based PDF utilities that upload sensitive documents to remote servers, IOwnPDF executes every operation **100% locally within the user's volatile RAM** using **WebAssembly (Ghostscript Wasm)** and **Web Workers**. No document, password, metadata, or telemetry ever leaves the client device.

🔗 **Live Production App:** [https://iownpdf.giutringa.workers.dev](https://iownpdf.giutringa.workers.dev)

<img width="2559" height="1363" alt="Screenshot 2026-11-02 225737" src="https://github.com/user-attachments/assets/eee45183-6871-4805-8032-a364a31031f8" />

---

## Key Architectural Highlights

- **Zero-Knowledge & GDPR Compliant by Design:** Enforced via strict Content Security Policy (`connect-src 'self' blob:` and SHA-256 script hashes with Grade A+ headers). The application is mathematically and network-isolated from transmitting user files over the internet.
- **Non-Blocking Multi-Threaded Execution:** Heavy PDF re-distillation, compression, encryption/decryption, and ISO PDF/A conversions run inside dedicated **Web Workers** (`gsWorker.ts`) using **Transferable Objects (`ArrayBuffer`)** for zero-copy memory transfers, keeping the UI thread responsive at 60 FPS.
- **In-RAM Operation Chaining:** Users can pipe the output buffer of one tool directly into the next (`Images to PDF → Compress → Watermark → Page Numbers → PDF/A-2b`, or `Unlock → Read/Organize`) entirely in volatile memory before exporting to disk.
- **Offline-First Desktop PWA:** Pre-caches the entire application shell and WebAssembly binaries (`gs.wasm`, `pdf.worker.mjs`) via Service Worker (`Workbox`), supporting native Windows 11 installation, offline startup directly into the **PDF Reader**, and OS-level `"Open With..."` file handling (`window.launchQueue`).
- **Lazy-Loaded Critical Rendering Path:** Configured with `esnext` build targets and dynamic module imports (`await import()`). Heavy modules (`pdfReader.ts`, `pageOrganizer.ts`, `pdfActions.ts`) are loaded on demand, keeping the initial boot payload ultra-lightweight.

---

## Core Feature Suite (12 Tools)

| # | Tool | Technical Implementation | Capabilities |
| :--- | :--- | :--- | :--- |
| **1** | **Offline PDF Reader** *(Default)* | `pdfjs-dist` (`TextLayer` + `IntersectionObserver`) | Virtualized continuous scroll with HiDPI canvas rendering, pixel-accurate selectable/copyable text layer, dark reading mode, bookmarks/outline sidebar, fullscreen, and native password prompt for encrypted PDFs. |
| **2** | **Merge PDF** | `pdf-lib` (`copyPages`) | Combines multiple PDF documents in custom drag-and-drop sequence. |
| **3** | **Split PDF** | `pdf-lib` + `fflate` + File System API | Extracts page ranges into a single PDF, a `.zip` archive, or writes separate PDFs directly into a native OS folder (`showDirectoryPicker`). |
| **4** | **Reorder / Rotate / Delete** | `pdfjs-dist` + `IntersectionObserver` + `SortableJS` | Viewport-lazy thumbnail grid for large documents, bulk rotation (±90°), order reversal, and high-DPI modal page inspection. |
| **5** | **Page Numbers** | `pdf-lib` (Rotation-Aware Matrix) | Stamps localized numbering (`Page N of M`, `N / M`, `N`) with automatic coordinate transformation for rotated and landscape pages. |
| **6** | **Watermark** | `pdf-lib` (Vector Typography) | Draws customizable diagonal (+45°), semi-transparent text watermarks centered across all pages regardless of orientation. |
| **7** | **Sanitize Metadata** | `pdf-lib` (Catalog & Info Stripper) | Permanently wipes Title, Author, Subject, Keywords, Creator, Producer, timestamps, and raw XML/XMP metadata streams. |
| **8** | **PDF to Images** | `pdfjs-dist` + HTML5 Canvas + `fflate` | Renders PDF pages into lossless PNG or high-density JPEG (150 / 300 DPI) and packages them into a single `.zip` archive. |
| **9** | **Images to PDF** | `pdf-lib` + HTML5 Canvas (`createImageBitmap`) | Converts PNG, JPEG, WebP, BMP, GIF, and AVIF images into a PDF with thumbnail preview, drag-and-drop sorting, custom page sizes (`Fit`, `A4`, `US Letter`), orientation, margins, and RAM chaining. |
| **10** | **Compress PDF** | `@jspawn/ghostscript-wasm` (`pdfwrite`) | Downsamples embedded raster streams and optimizes PDF structures via `/screen`, `/ebook`, or `/printer` profiles with anti-bloat fallback. |
| **11** | **Convert to PDF/A** | `pdf-lib` (`CalRGB`) + `@jspawn/ghostscript-wasm` | Generates `veraPDF`-verified archival documents compliant with **ISO 19005-1 (PDF/A-1b)**, **ISO 19005-2 (PDF/A-2b)**, and **ISO 19005-3 (PDF/A-3b)** while preserving slide transparencies. |
| **12** | **Protect / Unlock PDF** | `@jspawn/ghostscript-wasm` (`pdfwrite`) | Encrypts PDFs locally with 128-bit password protection (`-dEncryptionR=3`) or strips passwords in RAM for immediate chaining into other tools. |

---

## Tech Stack

- **Frontend & Bundler:** TypeScript (Strict Mode), Vite, Tailwind CSS v4 (Custom Dark Carbon `#050505` & Accent `#FD3901` theme)
- **Structural PDF Engine:** `pdf-lib`
- **Reading, TextLayer & Inspection Engine:** `pdfjs-dist` (Mozilla PDF.js)
- **Distillation, Encryption & ISO Archival Engine:** `@jspawn/ghostscript-wasm` (WebAssembly running in isolated Web Worker)
- **Archiving & UI:** `fflate` (Zero-dependency ZIP compression), `SortableJS`
- **PWA & Offline Caching:** `vite-plugin-pwa` (Workbox Precache & Runtime Navigation Fallback)
- **CI/CD & Edge Hosting:** GitHub Actions + Cloudflare Workers Static Assets

---

## Keyboard Shortcuts & Productivity

IOwnPDF is designed for rapid desktop workflows:

- **`Ctrl + O`** — Open PDF or image file selector
- **`Ctrl + V`** — Paste PDF or image files directly from the system clipboard
- **`Ctrl + S` / `Ctrl + Enter`** — Process and export to disk (with immediate native file-handle acquisition)
- **`Ctrl + Shift + Enter`** — Apply in RAM & Continue (Chain current output into the next tool)
- **`Ctrl + Scroll Wheel`** *(in Reader)* — Smooth zoom in / zoom out
- **`Alt + 1 ... 9`** — Switch instantaneously between tools in the sidebar
- **`Alt + L`** — Toggle interface language (IT / EN)
- **`Delete`** — Clear current document queue
- **`Double Click` (on page thumbnail)** — Open high-resolution page preview modal (`ESC` to close)

---

## Project Structure

```text
iownpdf/
├── .github/
│   └── workflows/
│       └── deploy.yml            # Automated CI/CD pipeline to Cloudflare Workers
├── public/
│   ├── _headers                  # Grade A+ CSP, HSTS & security headers
│   ├── icons/                    # 192x192 & 512x512 PWA manifest icons
│   └── wasm/                     # Ghostscript WebAssembly binary (populated via postinstall)
├── src/
│   ├── core/
│   │   ├── gsClient.ts           # Promise-based RPC bridge to Ghostscript Worker (Compress, PDF/A, Protect/Unlock)
│   │   ├── pageOrganizer.ts      # Lazy-rendered PDF.js grid, hi-res modal & PDF-to-Image
│   │   ├── pdfActions.ts         # Rotation-aware pdf-lib routines, Images-to-PDF & CalRGB normalizer
│   │   └── pdfReader.ts          # Virtualized offline PDF reader, TextLayer, outline & password prompt
│   ├── i18n/
│   │   ├── i18n.ts               # Reactive bilingual DOM state manager
│   │   └── translations.ts       # Full IT / EN dictionary
│   ├── workers/
│   │   └── gsWorker.ts           # Dedicated Web Worker for Wasm execution
│   ├── main.ts                   # Application controller, RAM chaining & native File I/O
│   ├── style.css                 # Tailwind v4 configuration, TextLayer overrides & WCAG AAA contrast
│   └── vite-env.d.ts             # TypeScript declarations for Wasm & Service Worker
├── index.html                    # Main application layout
├── LICENSE                       # GNU AGPLv3 License
├── package.json                  # Scripts and dependency tree
├── tsconfig.json                 # Strict TypeScript compiler configuration
├── vite.config.ts                # Vite bundler, esnext target & Workbox PWA config
└── wrangler.jsonc                # Cloudflare Workers Static Assets configuration
```

---

## Local Development & Build

### Prerequisites
* **Node.js** `>= 20.x`
* **npm** `>= 10.x`

### Setup & Run
```bash
# 1. Install dependencies
npm install

# 2. Start local development server with HMR
npm run dev

# 3. Type-check and build production bundle (generates dist/ and Service Worker)
npm run build

# 4. Preview production build locally on port 4173
npm run preview
```

### Deployment (Cloudflare Workers Static Assets)
Production deployments are fully automated via GitHub Actions (.github/workflows/deploy.yml) on every push to the main branch, or can be triggered manually via:
```bash
npm run deploy
```

---

## Security, Privacy & Third-Party Licenses

* **Zero Telemetry:** This application collects no analytics, cookies, or usage metrics.
* **Volatile Memory Processing:** All `ArrayBuffer` instances and virtual Emscripten filesystem nodes (`gs.FS`) are unlinked immediately after processing and garbage-collected upon tab closure.

### Open-Source Attributions & Compliance
IOwnPDF integrates the following open-source engines and libraries:
* **Ghostscript WebAssembly (`@jspawn/ghostscript-wasm`):** Licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. In compliance with AGPLv3 Section 13, the complete corresponding source code of this web application is publicly available in this repository.
* **Mozilla PDF.js (`pdfjs-dist`):** Licensed under the **Apache License 2.0**.
* **pdf-lib, fflate & SortableJS:** Licensed under the **MIT License**.

---

**Application Source Code License:**  
IOwnPDF — Client-Side PDF Suite
Copyright (c) 2026 Giuseppe Vasiliy Tringali

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.
