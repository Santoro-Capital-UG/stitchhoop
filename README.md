# StitchHoop

[Try the sample](https://santoro-capital-ug.github.io/stitchhoop/?demo=1) · [Open the app](https://santoro-capital-ug.github.io/stitchhoop/) · [MIT license](LICENSE)

[![StitchHoop sample](site/assets/og-card.png)](https://santoro-capital-ug.github.io/stitchhoop/?demo=1)

Preview a design, convert one file between PES, DST and JEF, or print a thread chart for free. Try the included embroidery files and check the hoop size before choosing a plan.

## Start with the wreath

1. Open the sample studio. Select the satin text layer and replace SOPHIA with a short name.
2. Check the hoop, order of layers and thread stops. Run the simulation and use the density view to find areas worth inspecting.
3. Save a copy in the format expected by your machine. Match the file version and hoop area to your manual. A preview cannot confirm how the design will stitch on fabric. Test a sample first.

The browser app processes your designs locally. Single-file conversion is free. Combining designs, adding satin text and exporting edited layouts use Pro. The offline download includes a PES heart, a JEF wreath and a DST star.

## Get the offline app

| Plan on Gumroad | Terms | Already purchased |
| --- | --- | --- |
| [Weekend Pass](https://santorocapital.gumroad.com/l/stitchhoop-weekend) | $7 for seven days from activation | [Activate Weekend Pass](https://colony-gumroad-hub.andreas-santoro.workers.dev/activate?product=stitchhoop-weekend) |
| [Lifetime Pro](https://santorocapital.gumroad.com/l/stitchhoop-lifetime) | $19 once | [Activate Lifetime Pro](https://colony-gumroad-hub.andreas-santoro.workers.dev/activate?product=stitchhoop-lifetime) |

Download the ZIP and open **START-HERE.html** after extracting it. Activation requires an internet connection. Choose your plan above and enter the order number and email on your Gumroad receipt. Keep the resulting `SHPRO` key private. Open **StitchHoop.html** in a browser and paste the key into the license dialog. If your device cannot open local HTML files, use the same key on the website.

## Guides

- [Check If Your Embroidery Design Fits a 4×4 Brother PE535 / SE600 Hoop](https://santoro-capital-ug.github.io/stitchhoop/brother-pe535-se600-4x4-hoop-size-checker.html)
- [Convert DST to PES Online Free](https://santoro-capital-ug.github.io/stitchhoop/convert-dst-to-pes-online-free.html)
- [Convert Janome .JEF to Brother .PES Free Online (100% Offline)](https://santoro-capital-ug.github.io/stitchhoop/jef-to-pes-converter-online-free.html)
- [How to Merge .PES, .DST & .JEF Files on iPad & Chromebook](https://santoro-capital-ug.github.io/stitchhoop/merge-pes-dst-jef-ipad-chromebook.html)
- [Free .PES Embroidery File Viewer for iPad & Chromebook (Zero Upload)](https://santoro-capital-ug.github.io/stitchhoop/pes-file-viewer-ipad-chromebook-free.html)

## Run locally

From the repository root, serve the public folder on loopback and open [the local app](http://127.0.0.1:8080/).

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Run `node tests/verify.mjs` from the repository root with a current Node.js and Python 3 available. The test suite uses disposable license fixtures. Never submit a real receipt or license key with a bug report.

The interface lives in `site/index.html`, `site/styles.css` and `site/app.js`. The underlying operations are in `site/core.js`. Example files are in `site/samples/`.
