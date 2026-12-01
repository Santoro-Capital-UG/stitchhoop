# StitchHoop — Zero-Upload Browser Embroidery Studio

[![Deploy StitchHoop to GitHub Pages](https://github.com/Santoro-Capital-UG/stitchhoop/actions/workflows/pages.yml/badge.svg)](https://github.com/Santoro-Capital-UG/stitchhoop/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Upload](https://img.shields.io/badge/Privacy-100%25%20Zero--Upload-emerald)](https://santoro-capital-ug.github.io/stitchhoop/)

**Live Studio App:** [https://santoro-capital-ug.github.io/stitchhoop/](https://santoro-capital-ug.github.io/stitchhoop/)  
**User Guide:** [Merging .PES, .DST &amp; .JEF on iPad &amp; Chromebook](https://santoro-capital-ug.github.io/stitchhoop/merge-pes-dst-jef-ipad-chromebook.html)

---

## Overview

**StitchHoop** is a client-side machine embroidery studio designed specifically for **iPad, Chromebook, Mac, and PC**. It solves the long-standing tablet embroidery dilemma by running a clean-room binary parser and stitch compiler directly inside your browser.

- **100% Zero-Upload Privacy:** Enforced by strict Content-Security-Policy (`connect-src 'none';`). No telemetry, no external CDNs, and zero embroidery files ever leave your device.
- **Multi-Design Hoop Canvas:** Combine unlimited Brother `.PES`, Tajima `.DST`, and Janome `.JEF` designs inside accurate machine hoops (**4×4" / 100×100mm**, **5×7" / 130×180mm**, **6×10" / 160×260mm**).
- **5 Parametric Satin Fonts:** Genuine zigzag satin columns with automatic underlay stitches, pull compensation, auto-split for long jumps, and circular arc text.
- **Overlap-Safe Color Sorter:** Uses spatial directed acyclic graph (DAG) dependency checks to merge identical thread stops across designs while mathematically preventing upper design layers from slipping beneath background stitches.
- **1-Click Basting Box Generator:** Creates an outer perimeter tack-down frame as Stop #1 to stabilize slippery fabrics.
- **Real-Time Stitch Density Heatmap:** Highlights dangerous needle-break and thread-bunching clusters (&ge; 3.25 st/mm² or pinhole clusters) in warning red.
- **Safe &plusmn;20% Resizer:** Honest resizer with automatic micro-stitch filtering (&lt;0.35 mm) to prevent needle breaks.
- **Printable PDF Thread Chart:** Generates a vector PDF-1.4 color sequence worksheet with thread consumption, Brother/Janome thread codes, and operator checkboxes.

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

## Anti-Subscription Business Model

StitchHoop is built on anti-subscription principles:

- **Free Tier Forever:** 3D thread simulation, machine hoop overlay checks, stitch counter, density heatmap, printable thread chart PDF, and pure cross-format conversion (`.DST` &harr; `.PES` &harr; `.JEF`).
- **Weekend Pass ($7 USD):** 7 days of full Pro access for quick gift or holiday projects.
- **Lifetime Personal Pass ($19 USD):** Pay once, keep forever. Works completely offline on all your devices.

Purchases are processed via **Gumroad** as Merchant of Record. The delivered `SHPRO-...` license key is cryptographically signed and verified 100% offline via modern **WebCrypto Ed25519** (`crypto.subtle`).

---

## Repository Structure

```text
.
├── .github/
│   └── workflows/
│       └── pages.yml     # Automated GitHub Pages deployment
├── site/                 # Deployable static web application
│   ├── index.html        # Main studio interface
│   ├── merge-pes-dst-jef-ipad-chromebook.html # SEO guide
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
