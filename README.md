# StitchHoop — Zero-Upload Browser Embroidery Studio

[![Deploy StitchHoop to GitHub Pages](https://github.com/Santoro-Capital-UG/stitchhoop/actions/workflows/pages.yml/badge.svg)](https://github.com/Santoro-Capital-UG/stitchhoop/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Upload](https://img.shields.io/badge/Privacy-100%25%20Zero--Upload-emerald)](https://santoro-capital-ug.github.io/stitchhoop/)
[![CSP: connect-src none](https://img.shields.io/badge/CSP-connect--src%20'none'-blueviolet)](https://santoro-capital-ug.github.io/stitchhoop/)

**Live Studio App:** [https://santoro-capital-ug.github.io/stitchhoop/](https://santoro-capital-ug.github.io/stitchhoop/)  
**User Guide:** [Merging .PES, .DST &amp; .JEF on iPad &amp; Chromebook](https://santoro-capital-ug.github.io/stitchhoop/merge-pes-dst-jef-ipad-chromebook.html)  
**Conversion Guide:** [Free Online DST to PES Converter](https://santoro-capital-ug.github.io/stitchhoop/convert-dst-to-pes-online-free.html)

---

## Overview

**StitchHoop** is a client-side machine embroidery studio designed specifically for **iPad, Chromebook, Mac, and PC**. It solves the tablet embroidery dilemma by executing clean-room binary parsing and stitch compiling directly inside your browser:

- **100% Zero-Upload Privacy:** Enforced by strict Content-Security-Policy (`connect-src 'none';`). No telemetry, no external CDNs, and zero embroidery files ever leave your device.
- **Multi-Design Hoop Canvas:** Combine unlimited Brother `.PES`, Tajima `.DST`, and Janome `.JEF` designs inside accurate machine hoops (**4×4" / 100×100mm**, **5×7" / 130×180mm**, **6×10" / 160×260mm**).
- **5 Parametric Satin Fonts:** Genuine zigzag satin columns with automatic underlay stitches, pull compensation, auto-split for long jumps, and circular arc text.
- **Overlap-Safe Color Sorter:** Uses spatial directed acyclic graph (DAG) dependency checks to merge identical thread stops across designs while mathematically preventing upper design layers from slipping beneath background stitches.
- **1-Click Basting Box Generator:** Creates an outer perimeter tack-down frame as Stop #1 to stabilize slippery fabrics.
- **Real-Time Stitch Density Heatmap:** Highlights dangerous needle-break and thread-bunching clusters (&ge; 3.25 st/mm² or pinhole clusters) in warning red.
- **Safe &plusmn;20% Resizer:** Honest resizer with automatic micro-stitch filtering (&lt;0.35 mm) to prevent needle breaks.
- **Printable PDF Thread Chart:** Generates a vector PDF-1.4 color sequence worksheet with thread consumption, Brother/Janome thread codes, and operator checkboxes.

---

## Zero-Upload Architecture & Airgap Verification

Unlike cloud converters that upload your proprietary embroidery art to unknown remote servers, StitchHoop operates under a verifiable client-side airgap:

1. **Strict Content Security Policy (CSP):** The application serves `connect-src 'none'; default-src 'self' 'unsafe-inline' blob: data:;`. Any attempt to trigger an HTTP request (`fetch`, `XMLHttpRequest`, `WebSocket`, WebRTC) is immediately blocked by the browser engine.
2. **Deterministic Offline Execution:** All binary parsing (`.PES`, `.DST`, `.JEF`), geometric collision detection, satin lettering generation, and vector PDF compilation are executed purely via JavaScript in memory.
3. **Independent Verification:** Open your browser's Developer Tools (`F12` or `Cmd+Option+I`) &rarr; **Network** tab: zero requests are made while importing, arranging, basting, sorting colors, resizing, or downloading stitched production files.

---

## Machine Compatibility

StitchHoop generates conservative, industry-standard binary files tested across modern embroidery equipment:

| Brand | Popular Models | Native Output |
| :--- | :--- | :--- |
| **Brother** | PE800, PE900, SE600, SE700, Skitch PP1, Innov-is | `.PES` (PEC v1) |
| **Janome** | Memory Craft 400E, 500E, 550E, Skyline S9 | `.JEF` |
| **Baby Lock** | Flare, Vesta, Pathfinder, Meridian, Altair | `.PES` |
| **Commercials** | Tajima, Ricoma, Barudan, Happy Japan, Melco | `.DST` |

---

## Anti-Subscription Pricing & Offline Activation

StitchHoop is built on customer-first, anti-subscription principles:

- **Free Tier Forever:** 3D thread simulation, machine hoop overlay checks, stitch counter, density heatmap, printable thread chart PDF, and pure cross-format conversion (`.DST` &harr; `.PES` &harr; `.JEF`).
- **Weekend Pass ($7 USD):** 7 days of full Pro access (satin lettering, multi-design merge, overlap-safe color sort, basting box).
- **Lifetime Personal Pass ($19 USD):** Pay once, keep forever. Works completely offline on all your devices.

### How Checkout & Offline Activation Works

To maintain 100% airgapped privacy with zero tracking, Gumroad purchases are decoupled from the studio via an offline cryptographic minter:

1. **Checkout on Gumroad:**
   - [Lifetime Personal Pass ($19)](https://santorocapital.gumroad.com/l/stitchhoop-lifetime)
   - [Weekend Pass ($7)](https://santorocapital.gumroad.com/l/stitchhoop-weekend)  
   Gumroad automatically issues your unique purchase license key (`XXXX-XXXX-XXXX-XXXX`).

2. **Convert to Signed Offline Key (One-time step):**  
   Visit the secure key minter to transform your Gumroad key into an Ed25519-signed offline token:
   - [Lifetime Pro Key Activation](https://colony-gumroad-hub.andreas-santoro.workers.dev/activate?product=stitchhoop-lifetime)
   - [Weekend Pass Key Activation](https://colony-gumroad-hub.andreas-santoro.workers.dev/activate?product=stitchhoop-weekend)

3. **Unlock Locally in StitchHoop:**  
   Paste your `SHPRO-...` offline key into the StitchHoop Unlock dialog. StitchHoop verifies the cryptographic signature directly inside your browser via modern **WebCrypto Ed25519** (`crypto.subtle.verify`).  
   No accounts, no server pings, and no telemetry — your license unlocks permanently on your machine while keeping `connect-src 'none'`.

---

## Repository Structure

```text
.
├── .github/
│   └── workflows/
│       └── pages.yml     # Automated GitHub Pages deployment
├── site/                 # Deployable static web application
│   ├── index.html        # Main studio interface
│   ├── merge-pes-dst-jef-ipad-chromebook.html # SEO guide (Merging)
│   ├── convert-dst-to-pes-online-free.html    # SEO guide (DST to PES)
│   ├── llms.txt          # LLM discovery metadata
│   ├── styles.css        # Responsive light/dark stylesheet
│   ├── app.js            # Studio canvas & UI controller
│   ├── core.js           # Binary engine (Node.js & browser compatible)
│   ├── samples_bundle.js # Offline bundled binary samples
│   ├── sitemap.xml       # Search engine sitemap
│   ├── robots.txt        # Web crawler index configuration
│   └── samples/          # Sample embroidery files (.pes, .dst, .jef)
├── tests/
│   └── verify.mjs        # 13-point automated test suite
├── LICENSE               # MIT License
└── README.md
```

---

## Automated Verification Suite

Run the built-in test suite locally using Node.js (v18+):

```bash
node tests/verify.mjs
```

The test suite deterministically verifies:
1. Exact binary format decoding for `.PES`, `.DST`, and `.JEF`.
2. Lossless binary roundtrip encoding and cross-format conversion.
3. Parametric satin stitch generation across all 5 fonts.
4. Overlap-safe color sort sandwich protection.
5. End-to-end multi-layer pipeline with basting box and jump trimming.
6. Safe resizer clamping and micro-stitch removal.
7. Density heatmap needle-break cluster detection.
8. Vector PDF-1.4 binary structure and `xref` table integrity.
9. WebCrypto Ed25519 cryptographic license gate.
10. Strict Zero-Upload CSP and complete offline privacy.

---

## License

This project is licensed under the [MIT License](LICENSE) &copy; 2026 StitchHoop Contributors.
