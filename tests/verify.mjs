#!/usr/bin/env node
/**
 * StitchHoop — Comprehensive Automated Verification Suite (`verify.mjs`)
 * Runs 100% locally in Node.js (zero external test frameworks required).
 */

import {temporaryLicenses} from './temporary-licenses.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  HOOPS,
  SATIN_FONTS,
  SAFE_SCALE_MIN,
  SAFE_SCALE_MAX,
  detectFormat,
  readEmbroidery,
  readDST,
  writeDST,
  readPES,
  writePES,
  readJEF,
  writeJEF,
  writeEmbroidery,
  computeBounds,
  getDesignStats,
  extractColorBlocks,
  transformDesign,
  mergeLayers,
  generateSatinText,
  overlapSafeColorSort,
  trimJumpStitches,
  addBastingBox,
  removeBastingBox,
  analyzeDensityHeatmap,
  generateThreadChartPDF,
  verifyLicenseKey,
  base64ToBytes,
} from '../site/core.js';

import { LICENSE_PUBLIC_KEY_B64U, BUNDLED_SAMPLES } from '../site/samples_bundle.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const SITE_DIR = path.join(ROOT_DIR, 'site');
const SAMPLES_DIR = path.join(SITE_DIR, 'samples');

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed++;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err.stack || err.message}`);
  }
}

function stitchCoords(design) {
  return design.stitches.filter((s) => s.cmd === 'STITCH').map((s) => `${s.x},${s.y}`);
}

console.log('\n=== StitchHoop Automated Verification Suite ===\n');

// ---------------------------------------------------------------------------
// 1. Binary Samples & Bundle Integrity
// ---------------------------------------------------------------------------
await test('1. All 3 binary sample files (.pes, .dst, .jef) exist and match samples_bundle.js byte-for-byte', () => {
  assert.equal(BUNDLED_SAMPLES.length, 3, 'Expected 3 bundled samples');
  const expectedFiles = ['botanical_heart.pes', 'varsity_star.dst', 'laurel_wreath.jef'];
  for (const fname of expectedFiles) {
    const diskBytes = new Uint8Array(fs.readFileSync(path.join(SAMPLES_DIR, fname)));
    const entry = BUNDLED_SAMPLES.find((s) => s.filename === fname);
    assert.ok(entry, `Missing bundle entry for ${fname}`);
    const bundleBytes = base64ToBytes(entry.base64);
    assert.equal(diskBytes.length, bundleBytes.length, `Byte length mismatch for ${fname}`);
    assert.ok(diskBytes.every((b, i) => b === bundleBytes[i]), `Byte mismatch for ${fname}`);
  }
});

await test('2. Binary format headers & readers decode all 3 samples cleanly', () => {
  const pesBytes = new Uint8Array(fs.readFileSync(path.join(SAMPLES_DIR, 'botanical_heart.pes')));
  const dstBytes = new Uint8Array(fs.readFileSync(path.join(SAMPLES_DIR, 'varsity_star.dst')));
  const jefBytes = new Uint8Array(fs.readFileSync(path.join(SAMPLES_DIR, 'laurel_wreath.jef')));

  assert.equal(detectFormat(pesBytes, 'botanical_heart.pes'), 'PES');
  assert.equal(detectFormat(dstBytes, 'varsity_star.dst'), 'DST');
  assert.equal(detectFormat(jefBytes, 'laurel_wreath.jef'), 'JEF');

  // Check PES magic & conservative v1 pecStart = 22
  assert.equal(Buffer.from(pesBytes.slice(0, 8)).toString('ascii'), '#PES0001');
  assert.equal(new DataView(pesBytes.buffer).getUint32(8, true), 22);

  // Check DST 512-byte header & LA: prefix
  assert.equal(Buffer.from(dstBytes.slice(0, 3)).toString('ascii'), 'LA:');
  assert.equal(dstBytes[511], 0x20);

  // Check JEF 116-byte header & stitchOffset = 116 + 8*colors
  const jefDv = new DataView(jefBytes.buffer);
  const jefColorCount = jefDv.getInt32(24, true);
  assert.equal(jefDv.getInt32(0, true), 116 + jefColorCount * 8);

  const heart = readEmbroidery(pesBytes, 'botanical_heart.pes');
  const star = readEmbroidery(dstBytes, 'varsity_star.dst');
  const wreath = readEmbroidery(jefBytes, 'laurel_wreath.jef');

  const hStats = getDesignStats(heart);
  const sStats = getDesignStats(star);
  const wStats = getDesignStats(wreath);

  assert.ok(hStats.totalStitches > 400 && hStats.colorCount === 4, `Unexpected heart stats: ${JSON.stringify(hStats)}`);
  assert.ok(sStats.totalStitches > 250 && sStats.colorCount === 3, `Unexpected star stats: ${JSON.stringify(sStats)}`);
  assert.ok(wStats.totalStitches > 350 && wStats.colorCount === 5, `Unexpected wreath stats: ${JSON.stringify(wStats)}`);

  // Realistic hoop sizes (fit in 4x4" = 100x100mm)
  assert.ok(hStats.fitsHoops['4x4'], 'Heart should fit 4x4 hoop');
  assert.ok(sStats.fitsHoops['4x4'], 'Star should fit 4x4 hoop');
  assert.ok(wStats.fitsHoops['4x4'], 'Wreath should fit 4x4 hoop');
});

// ---------------------------------------------------------------------------
// 2. Exact Binary Roundtrips (.PES, .DST, .JEF) & Cross-Format Conversion
// ---------------------------------------------------------------------------
await test('3. Exact lossless binary roundtrip for .PES, .DST, and .JEF', () => {
  const heart = readPES(new Uint8Array(fs.readFileSync(path.join(SAMPLES_DIR, 'botanical_heart.pes'))));
  const pesOut = writePES(heart);
  const heartBack = readPES(pesOut);
  assert.deepEqual(stitchCoords(heartBack), stitchCoords(heart), 'PES roundtrip stitch coordinates must match identically');
  assert.equal(extractColorBlocks(heartBack).length, extractColorBlocks(heart).length);

  const star = readDST(new Uint8Array(fs.readFileSync(path.join(SAMPLES_DIR, 'varsity_star.dst'))));
  const dstOut = writeDST(star);
  const starBack = readDST(dstOut);
  assert.deepEqual(stitchCoords(starBack), stitchCoords(star), 'DST roundtrip stitch coordinates must match identically');
  assert.equal(extractColorBlocks(starBack).length, extractColorBlocks(star).length);

  const wreath = readJEF(new Uint8Array(fs.readFileSync(path.join(SAMPLES_DIR, 'laurel_wreath.jef'))));
  const jefOut = writeJEF(wreath);
  const wreathBack = readJEF(jefOut);
  assert.deepEqual(stitchCoords(wreathBack), stitchCoords(wreath), 'JEF roundtrip stitch coordinates must match identically');
  assert.equal(extractColorBlocks(wreathBack).length, extractColorBlocks(wreath).length);
});

await test('4. Cross-format conversion chain (.PES -> .DST -> .JEF -> .PES) preserves orientation & exact coordinates', () => {
  const orig = readPES(new Uint8Array(fs.readFileSync(path.join(SAMPLES_DIR, 'botanical_heart.pes'))));
  const origBounds = computeBounds(orig);

  const asDst = readDST(writeDST(orig));
  const asJef = readJEF(writeJEF(asDst));
  const backPes = readPES(writePES(asJef));
  const finalBounds = computeBounds(backPes);

  assert.deepEqual(stitchCoords(backPes), stitchCoords(orig), 'Cross-format chain must preserve exact stitch coords without Y-flip');
  assert.equal(finalBounds.minX, origBounds.minX);
  assert.equal(finalBounds.maxX, origBounds.maxX);
  assert.equal(finalBounds.minY, origBounds.minY);
  assert.equal(finalBounds.maxY, origBounds.maxY);
});

// ---------------------------------------------------------------------------
// 3. Five Real Parametric Satin Embroidery Fonts
// ---------------------------------------------------------------------------
await test('5. All 5 parametric satin fonts generate genuine zigzag satin columns + underlay + arc support', () => {
  assert.equal(SATIN_FONTS.length, 5, 'Must provide exactly 5 parametric satin fonts');
  const signatures = new Set();

  for (const font of SATIN_FONTS) {
    const design = generateSatinText({
      text: 'EMMA',
      fontId: font.id,
      heightMm: 22,
      pullCompMm: 0.2,
      underlay: 'auto',
      colorHex: '#1D3557',
    });
    const stats = getDesignStats(design);
    assert.ok(design.meta.satinStitchCount >= 180, `${font.id} must have >=180 satin stitches (got ${design.meta.satinStitchCount})`);
    assert.ok(design.meta.underlayStitchCount >= 15, `${font.id} must include real underlay stitches (got ${design.meta.underlayStitchCount})`);
    assert.ok(stats.heightMm >= 18 && stats.heightMm <= 28, `${font.id} height out of range: ${stats.heightMm}mm`);
    assert.ok(stats.widthMm >= 40, `${font.id} width unexpectedly narrow: ${stats.widthMm}mm`);

    // Verify genuine zigzag satin alternation (consecutive stitch lengths > 1.8 mm across column!)
    const sts = design.stitches.filter((s) => s.cmd === 'STITCH');
    let wideZigzags = 0;
    for (let i = 1; i < sts.length; i++) {
      const d = Math.hypot(sts[i].x - sts[i - 1].x, sts[i].y - sts[i - 1].y);
      if (d >= 18 && d <= 90) wideZigzags++;
    }
    assert.ok(wideZigzags >= 100, `${font.id} must produce real wide zigzag satin swings (got ${wideZigzags})`);
    signatures.add(`${stats.totalStitches}:${stats.widthMm}`);
  }

  assert.ok(signatures.size >= 4, 'Fonts must produce visually distinct stitch geometry');

  // Test arched curve text
  const straight = generateSatinText({ text: 'VARSITY', fontId: 'block-varsity', heightMm: 16, arcRadiusMm: 0 });
  const arched = generateSatinText({ text: 'VARSITY', fontId: 'block-varsity', heightMm: 16, arcRadiusMm: 75 });
  assert.ok(computeBounds(arched).heightMm > computeBounds(straight).heightMm + 6, 'Arc text must curve vertically');
});

// ---------------------------------------------------------------------------
// 4. Overlap-Safe Color Sorter (Merge Safe + Strictly Protect Overlaps!)
// ---------------------------------------------------------------------------
await test('6. Overlap-Safe Color Sorter merges non-overlapping blocks AND blocks unsafe overlapping swaps', () => {
  // Case A: Real Laurel Wreath (.JEF) has non-overlapping left & right pine/olive blocks
  const wreath = readJEF(new Uint8Array(fs.readFileSync(path.join(SAMPLES_DIR, 'laurel_wreath.jef'))));
  const wreathSorted = overlapSafeColorSort(wreath);
  assert.equal(wreathSorted.overlapSafetyVerified, true);
  assert.equal(wreathSorted.beforeStops, 4); // 5 blocks -> 4 stops
  assert.ok(wreathSorted.stopsSaved >= 2, `Expected >=2 stops saved on wreath, got ${wreathSorted.stopsSaved}`);
  assert.ok(wreathSorted.afterStops <= 2, `Expected <=2 stops after sorting wreath, got ${wreathSorted.afterStops}`);

  // Case B: CRITICAL OVERLAP SANDWICH (Red bottom -> Gold middle overlapping -> Red top overlapping)
  const makeSquare = (x0, y0, x1, y1) => [
    { x: x0, y: y0, cmd: 'JUMP' },
    { x: x0, y: y0, cmd: 'STITCH' },
    { x: x1, y: y0, cmd: 'STITCH' },
    { x: x1, y: y1, cmd: 'STITCH' },
    { x: x0, y: y1, cmd: 'STITCH' },
    { x: x0, y: y0, cmd: 'STITCH' },
  ];
  const sandwich = {
    name: 'OVERLAP TRAP',
    sourceFormat: 'MERGED',
    colors: [
      { hex: '#E0243C', name: 'Red Bottom' },
      { hex: '#F0A500', name: 'Gold Middle' },
      { hex: '#E0243C', name: 'Red Top' },
    ],
    stitches: [
      ...makeSquare(0, 0, 200, 200),
      { x: 0, y: 0, cmd: 'COLOR' },
      ...makeSquare(50, 50, 150, 150),
      { x: 50, y: 50, cmd: 'COLOR' },
      ...makeSquare(70, 70, 130, 130),
      { x: 70, y: 70, cmd: 'END' },
    ],
  };

  const trapRes = overlapSafeColorSort(sandwich);
  assert.equal(trapRes.overlapSafetyVerified, true);
  assert.equal(trapRes.stopsSaved, 0, 'MUST NOT merge overlapping Red Top down beneath Gold Middle!');
  assert.deepEqual(trapRes.orderMap, [0, 1, 2], 'Overlapping layer order [0, 1, 2] must remain strictly intact');
  assert.ok(trapRes.blockedOverlapMerges >= 1, 'Must report blocked overlap merge');
});

// ---------------------------------------------------------------------------
// 5. Full Studio End-to-End Pipeline (Read -> Merge -> Satin -> ColorSort -> Basting -> Write -> Re-Read)
// ---------------------------------------------------------------------------
await test('7. Full End-to-End Pipeline: Read -> Merge -> Satin Text -> Color-Sort -> Jump-Trim -> Basting-Box -> Write/Re-Read (.PES/.DST/.JEF)', () => {
  const wreath = readJEF(new Uint8Array(fs.readFileSync(path.join(SAMPLES_DIR, 'laurel_wreath.jef'))));
  const star = readDST(new Uint8Array(fs.readFileSync(path.join(SAMPLES_DIR, 'varsity_star.dst'))));
  const textLayerDesign = generateSatinText({ text: 'SOPHIA', fontId: 'serif-heirloom', heightMm: 14, colorHex: '#1D3557' });

  const merged = mergeLayers([
    { id: '1', name: 'Wreath', kind: 'design', design: wreath, x: 0, y: 0, scale: 1.0, visible: true },
    { id: '2', name: 'Text', kind: 'satin_text', design: textLayerDesign, x: 0, y: -15, scale: 1.0, visible: true },
    { id: '3', name: 'Star', kind: 'design', design: star, x: 0, y: 120, scale: 0.82, visible: true },
  ], { name: 'SOPHIA CREST' });

  assert.equal(merged.layerCount, 3);

  const basted = addBastingBox(merged.design, { marginMm: 6.0, hoopId: '5x7' });
  const bBlocks = extractColorBlocks(basted.design);
  assert.equal(bBlocks[0].isBasting, true, 'Basting box MUST be Color Block 0 (stitches first)');
  assert.ok(basted.bastingStitchCount >= 20, 'Basting box must generate perimeter running stitches');

  const sorted = overlapSafeColorSort(basted.design);
  assert.equal(sorted.overlapSafetyVerified, true);
  assert.equal(extractColorBlocks(sorted.design)[0].isBasting, true, 'Color sort MUST keep basting box as Stop #1');

  const trimmed = trimJumpStitches(sorted.design, { minJumpMm: 3.0 });
  assert.ok(trimmed.trimsInserted >= 1, 'Jump trimmer must insert TRIM commands on long jumps');

  const finalDesign = trimmed.design;
  const origStats = getDesignStats(finalDesign);

  // Roundtrip export & re-read in ALL THREE machine formats!
  for (const fmt of ['PES', 'DST', 'JEF']) {
    const bin = writeEmbroidery(finalDesign, fmt);
    assert.ok(bin.length > 500, `${fmt} binary too small`);
    const reread = readEmbroidery(bin, `output.${fmt.toLowerCase()}`);
    const rrStats = getDesignStats(reread);
    assert.equal(rrStats.totalStitches, origStats.totalStitches, `${fmt} pipeline re-read stitch count mismatch`);
    assert.equal(rrStats.colorCount, origStats.colorCount, `${fmt} pipeline re-read color count mismatch`);
    assert.ok(Math.abs(rrStats.widthMm - origStats.widthMm) <= 0.1, `${fmt} width drift`);
    assert.ok(Math.abs(rrStats.heightMm - origStats.heightMm) <= 0.1, `${fmt} height drift`);
  }

  // Also test removing basting box cleanly
  const unbasted = removeBastingBox(basted.design);
  assert.equal(extractColorBlocks(unbasted)[0].isBasting, false);
});

// ---------------------------------------------------------------------------
// 6. Safe ±20% Resizer + Micro-Stitch Filter + Real-Time Density Heatmap
// ---------------------------------------------------------------------------
await test('8. Safe ±20% Resizer clamps unsafe scales & filters <0.35mm micro-stitches', () => {
  const synth = {
    name: 'MICRO TEST',
    colors: [{ hex: '#1D3557', name: 'Navy' }],
    stitches: [
      { x: 0, y: 0, cmd: 'JUMP' },
      { x: 0, y: 0, cmd: 'STITCH' },
      { x: 20, y: 0, cmd: 'STITCH' },
      { x: 21, y: 0, cmd: 'STITCH' }, // micro-stitch (0.1mm)
      { x: 22, y: 0, cmd: 'STITCH' }, // micro-stitch (0.1mm)
      { x: 23, y: 0, cmd: 'STITCH' }, // micro-stitch (0.1mm)
      { x: 60, y: 0, cmd: 'STITCH' },
      { x: 90, y: 0, cmd: 'STITCH' },
      { x: 90, y: 0, cmd: 'END' },
    ],
  };

  const tooSmall = transformDesign(synth, { scale: 0.45, enforceSafeScale: true });
  assert.equal(tooSmall.appliedScale, SAFE_SCALE_MIN);
  assert.equal(tooSmall.clamped, true);
  assert.ok(tooSmall.removedMicroStitches >= 2, `Expected >=2 micro-stitches removed, got ${tooSmall.removedMicroStitches}`);

  const tooBig = transformDesign(synth, { scale: 2.0, enforceSafeScale: true });
  assert.equal(tooBig.appliedScale, SAFE_SCALE_MAX);
  assert.equal(tooBig.clamped, true);
});

await test('9. Real-Time Stitch Density Heatmap flags needle-break danger clumps in red', () => {
  const star = readDST(new Uint8Array(fs.readFileSync(path.join(SAMPLES_DIR, 'varsity_star.dst'))));
  const cleanDensity = analyzeDensityHeatmap(star);
  assert.ok(cleanDensity.maxDensity > 0);

  // Inject a dangerous 28-stitch birdnest clump inside a 1.2mm x 1.2mm spot!
  const clumpStitches = [{ x: 0, y: 0, cmd: 'JUMP' }];
  for (let i = 0; i < 28; i++) {
    clumpStitches.push({ x: (i % 4) * 2, y: Math.floor(i / 4) * 1, cmd: 'STITCH' });
  }
  clumpStitches.push({ x: 0, y: 0, cmd: 'END' });

  const dangerDesign = {
    name: 'CLUMP TEST',
    colors: [{ hex: '#E0243C', name: 'Red' }],
    stitches: clumpStitches,
  };
  const dRes = analyzeDensityHeatmap(dangerDesign);
  assert.equal(dRes.riskLevel, 'danger', `Expected danger riskLevel, got ${dRes.riskLevel}`);
  assert.ok(dRes.dangerCellCount >= 1, 'Expected at least 1 red danger cell');
  assert.ok(dRes.pinholeCount >= 1, 'Expected pinhole needle-break cluster alert');
  assert.ok(dRes.maxDensity >= 3.25, `Expected maxDensity >= 3.25 st/mm², got ${dRes.maxDensity}`);
});

// ---------------------------------------------------------------------------
// 7. Zero-Dependency Printable PDF Thread Chart
// ---------------------------------------------------------------------------
await test('10. Zero-Dep Printable PDF Thread Chart produces valid PDF-1.4 binary with vector preview & xref', () => {
  const heart = readPES(new Uint8Array(fs.readFileSync(path.join(SAMPLES_DIR, 'botanical_heart.pes'))));
  const pdfBytes = generateThreadChartPDF(heart, { hoopId: '4x4', title: 'Botanical Heart Test', dateStr: '2026-12-01' });
  assert.ok(pdfBytes instanceof Uint8Array && pdfBytes.length > 2000, `PDF too small: ${pdfBytes.length} bytes`);

  const pdfText = Buffer.from(pdfBytes).toString('latin1');
  assert.ok(pdfText.startsWith('%PDF-1.4\n'), 'PDF must start with %PDF-1.4');
  assert.ok(pdfText.trimEnd().endsWith('%%EOF'), 'PDF must end with %%EOF');
  assert.ok(pdfText.includes('/Type /Catalog'), 'Missing PDF Catalog');
  assert.ok(pdfText.includes('/BaseFont /Helvetica-Bold'), 'Missing Helvetica-Bold font');
  assert.ok(pdfText.includes('Botanical Heart Test'), 'Missing design title in PDF');
  assert.ok(pdfText.includes('4x4"') && pdfText.includes('100x100 mm'), 'Missing hoop size in PDF');
  assert.doesNotMatch(pdfText, /FITS CLEANLY|Density Check:|READY TO STITCH/);
  assert.ok(pdfText.includes('Bro #'), 'Missing Brother thread code equivalents');
  assert.ok(pdfText.includes('Jan #'), 'Missing Janome thread code equivalents');

  // Verify startxref actually points to "xref"
  const m = pdfText.match(/startxref\n(\d+)\n%%EOF/);
  assert.ok(m, 'Missing startxref pointer');
  const xrefOff = Number(m[1]);
  assert.equal(Buffer.from(pdfBytes.slice(xrefOff, xrefOff + 4)).toString('ascii'), 'xref', 'startxref byte offset must point exactly to xref');
});

// ---------------------------------------------------------------------------
// 8. Offline WebCrypto Ed25519 License Gate (Accept & Reject)
// ---------------------------------------------------------------------------
await test('11. WebCrypto Ed25519 License Gate accepts valid keys & rejects tampered/expired/invalid keys', async () => {
  const tmp=temporaryLicenses();
  const sampleLifetimeKey=tmp.fixture('SHPRO',{iss:'stitchhoop',p:'lifetime',iat:'2026-12-01',exp:null,sub:'fixture'});
  const sampleWeekendKey=tmp.fixture('SHPRO',{iss:'stitchhoop',p:'weekend',iat:'2026-12-01',exp:'2026-12-08',sub:'fixture'});
  assert.equal((await verifyLicenseKey(sampleLifetimeKey,LICENSE_PUBLIC_KEY_B64U)).valid,false);
  // ACCEPT: Lifetime Key
  const okLife = await verifyLicenseKey(sampleLifetimeKey, tmp.rawUrl, new Date('2026-12-01T12:00:00Z'));
  assert.equal(okLife.valid, true, `Valid lifetime key rejected: ${okLife.reason}`);
  assert.equal(okLife.plan, 'lifetime');
  assert.equal(okLife.exp, null);

  // ACCEPT: Weekend Pass within validity window
  const okWeekend = await verifyLicenseKey(sampleWeekendKey, tmp.rawUrl, new Date('2026-12-04T12:00:00Z'));
  assert.equal(okWeekend.valid, true, `Valid weekend key rejected: ${okWeekend.reason}`);
  assert.equal(okWeekend.plan, 'weekend');

  // REJECT: Expired Weekend Pass
  const expWeekend = await verifyLicenseKey(sampleWeekendKey, tmp.rawUrl, new Date('2026-12-20T12:00:00Z'));
  assert.equal(expWeekend.valid, false, 'Expired weekend key must be rejected');

  // REJECT: Tampered Payload (attempting to upgrade weekend -> lifetime without re-signing)
  const [, sigPart] = sampleWeekendKey.slice('SHPRO-'.length).split('.');
  const forgedPayload = Buffer.from(JSON.stringify({ exp: null, iat: '2026-12-01', iss: 'stitchhoop', p: 'lifetime', sub: 'hacker' })).toString('base64url');
  const forgedKey = `SHPRO-${forgedPayload}.${sigPart}`;
  const rejForged = await verifyLicenseKey(forgedKey, tmp.rawUrl);
  assert.equal(rejForged.valid, false, 'Forged payload must be rejected by Ed25519');

  // REJECT: Bit-flipped signature
  const flippedChar = sigPart[0] === 'A' ? 'B' : 'A';
  const badSigKey = `${sampleLifetimeKey.split('.')[0]}.${flippedChar}${sigPart.slice(1)}`;
  const rejSig = await verifyLicenseKey(badSigKey, tmp.rawUrl);
  assert.equal(rejSig.valid, false, 'Corrupted signature must be rejected');

  // REJECT: Wrong public key
  const wrongPub = Buffer.alloc(32, 7).toString('base64url');
  const rejPub = await verifyLicenseKey(sampleLifetimeKey, wrongPub);
  assert.equal(rejPub.valid, false, 'Wrong public key must fail verification');

  // REJECT: Garbage / missing prefix
  const rejGarbage = await verifyLicenseKey('INVALID-KEY-1234', tmp.rawUrl);
  assert.equal(rejGarbage.valid, false);
});

// ---------------------------------------------------------------------------
// 9. Strict Zero-Upload CSP, Zero-CDN, Zero-Fetch, SEO & Privacy Security Audit
// ---------------------------------------------------------------------------
await test('12. Strict Zero-Upload CSP, Zero-CDN, Zero-Fetch, OG/SEO/JSON-LD & No Private Key Leak', () => {
  const html = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
  const guideFiles = [
    'pes-file-viewer-ipad-chromebook-free.html',
    'convert-dst-to-pes-online-free.html',
    'jef-to-pes-converter-online-free.html',
    'brother-pe535-se600-4x4-hoop-size-checker.html',
    'merge-pes-dst-jef-ipad-chromebook.html',
  ];
  const allHtmlPages = [['index.html', html]];
  for (const gf of guideFiles) {
    allHtmlPages.push([gf, fs.readFileSync(path.join(SITE_DIR, gf), 'utf8')]);
  }
  const css = fs.readFileSync(path.join(SITE_DIR, 'styles.css'), 'utf8');
  const appJs = fs.readFileSync(path.join(SITE_DIR, 'app.js'), 'utf8');
  const coreJs = fs.readFileSync(path.join(SITE_DIR, 'core.js'), 'utf8');
  const bundleJs = fs.readFileSync(path.join(SITE_DIR, 'samples_bundle.js'), 'utf8');
  const sitemap = fs.readFileSync(path.join(SITE_DIR, 'sitemap.xml'), 'utf8');
  const robots = fs.readFileSync(path.join(SITE_DIR, 'robots.txt'), 'utf8');
  const llms = fs.readFileSync(path.join(SITE_DIR, 'llms.txt'), 'utf8');

  // Rich social share card asset exists and is a genuine PNG
  const ogCardPath = path.join(SITE_DIR, 'assets', 'og-card.png');
  assert.equal(fs.existsSync(ogCardPath), true, 'Missing site/assets/og-card.png');
  const ogBytes = fs.readFileSync(ogCardPath);
  assert.equal(ogBytes[0], 0x89, 'og-card.png must be a valid PNG');
  assert.equal(ogBytes.slice(1, 4).toString('ascii'), 'PNG', 'og-card.png header mismatch');

  // Exact Zero-Upload CSP, color-scheme, OpenGraph/Twitter card & valid JSON-LD on EVERY HTML page
  const expectedCsp = `content="default-src 'self' 'unsafe-inline' blob: data:; connect-src 'none';"`;
  const expectedOgImg = 'https://santoro-capital-ug.github.io/stitchhoop/assets/og-card.png';
  for (const [pageName, content] of allHtmlPages) {
    assert.ok(content.includes(expectedCsp), `${pageName} missing exact Zero-Upload CSP`);
    assert.ok(content.includes('<meta name="color-scheme" content="light dark">'), `${pageName} missing color-scheme meta`);
    assert.ok(content.includes(`property="og:image" content="${expectedOgImg}"`), `${pageName} missing og:image`);
    assert.ok(content.includes('property="og:image:width" content="1280"'), `${pageName} missing og:image:width=1280`);
    assert.ok(content.includes('property="og:image:height" content="720"'), `${pageName} missing og:image:height=720`);
    assert.ok(content.includes('name="twitter:card" content="summary_large_image"'), `${pageName} missing twitter:card=summary_large_image`);
    assert.ok(content.includes(`name="twitter:image" content="${expectedOgImg}"`), `${pageName} missing twitter:image`);

    // Validate embedded JSON-LD parses cleanly
    const ldMatch = content.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(ldMatch, `${pageName} missing JSON-LD structured data`);
    const parsedLd = JSON.parse(ldMatch[1]);
    assert.ok(Array.isArray(parsedLd['@graph']) && parsedLd['@graph'].length >= 2, `${pageName} JSON-LD must include @graph with >=2 schemas`);
    if (pageName !== 'index.html') {
      const types = new Set(parsedLd['@graph'].map((n) => n['@type']));
      assert.ok(types.has('FAQPage') && types.has('HowTo'), `${pageName} JSON-LD must include FAQPage and HowTo`);
    }
  }

  assert.ok(css.includes('color-scheme: light dark;'), 'Missing CSS color-scheme: light dark');
  assert.ok(html.includes('<dialog') && html.includes('closedby="any"'), 'Missing accessible <dialog closedby="any">');

  // SEO, sitemap, llms.txt & robots verification (all 6 public URLs)
  assert.ok(sitemap.includes('https://santoro-capital-ug.github.io/stitchhoop/'), 'sitemap missing canonical root URL');
  for (const gf of guideFiles) {
    assert.ok(sitemap.includes(`https://santoro-capital-ug.github.io/stitchhoop/${gf}`), `sitemap missing ${gf}`);
    assert.ok(llms.includes(`https://santoro-capital-ug.github.io/stitchhoop/${gf}`), `llms.txt missing ${gf}`);
  }
  assert.ok(robots.includes('Sitemap: https://santoro-capital-ug.github.io/stitchhoop/sitemap.xml'), 'robots.txt missing sitemap reference');

  // Gumroad links configured
  assert.ok(appJs.includes('GUMROAD_WEEKEND_URL'), 'app.js missing GUMROAD_WEEKEND_URL');
  assert.ok(appJs.includes('GUMROAD_LIFETIME_URL'), 'app.js missing GUMROAD_LIFETIME_URL');
  assert.ok(html.includes('https://santorocapital.gumroad.com/l/stitchhoop-weekend'), 'index.html missing santorocapital Gumroad weekend link');
  assert.ok(html.includes('https://santorocapital.gumroad.com/l/stitchhoop-lifetime'), 'index.html missing santorocapital Gumroad lifetime link');
  assert.ok(html.includes('https://colony-gumroad-hub.andreas-santoro.workers.dev/activate?product=stitchhoop-lifetime'), 'index.html missing colony lifetime activation link');
  assert.ok(html.includes('https://colony-gumroad-hub.andreas-santoro.workers.dev/activate?product=stitchhoop-weekend'), 'index.html missing colony weekend activation link');

  // Zero fetch(), Zero XMLHttpRequest, Zero WebSockets, Zero external CDNs in shipped site files
  const siteBundle = [
    ...allHtmlPages,
    ['styles.css', css],
    ['app.js', appJs],
    ['core.js', coreJs],
    ['samples_bundle.js', bundleJs],
    ['llms.txt', llms],
    ['sitemap.xml', sitemap],
  ];

  for (const [name, content] of siteBundle) {
    assert.ok(!/\bfetch\s*\(/.test(content), `Forbidden fetch() call detected in ${name}`);
    assert.ok(!/\bXMLHttpRequest\b/.test(content), `Forbidden XMLHttpRequest detected in ${name}`);
    assert.ok(!/\bWebSocket\b/.test(content), `Forbidden WebSocket detected in ${name}`);
    // Strict Zero-CDN: No remote script tags, link stylesheets, CSS @import, or dynamic imports
    assert.ok(!/<script\s+[^>]*src\s*=\s*['"]https?:\/\//i.test(content), `Remote CDN script detected in ${name}`);
    assert.ok(!/<link\s+[^>]*href\s*=\s*['"]https?:\/\/[^'"]*\.css/i.test(content), `Remote CDN stylesheet detected in ${name}`);
    assert.ok(!/@import\s+(?:url\()?['"]?https?:\/\//i.test(content), `Remote CSS @import CDN detected in ${name}`);
    assert.ok(!/import\s*\(['"]https?:\/\//i.test(content), `Dynamic remote import detected in ${name}`);
    assert.ok(!/private_seed/i.test(content), `Private key leak detected in ${name}`);
    // Anonymity: Andreas' personal first name must never leak (except official colony worker domain)
    const sanitizedContent = content.replace(/colony-gumroad-hub\.andreas-santoro\.workers\.dev/g, '');
    assert.ok(!/\bandreas\b/i.test(sanitizedContent), `Personal name leak detected in ${name}`);
  }

  // core.js and styles.css must be 100% clean of any URLs
  assert.ok(!/https?:\/\//i.test(coreJs), 'core.js must have zero external URLs');

  // Ensure no secret keys or key inventories are inside site/ or root release directory
  assert.equal(fs.existsSync(path.join(SITE_DIR, 'gumroad_keys_100.txt')), false, 'Keys file must never be in site/');
  assert.equal(fs.existsSync(path.join(ROOT_DIR, 'gumroad_keys_100.txt')), false, 'Keys file must never be in release repo/');
});

await test('13. DOM ID consistency between index.html, app.js, and bundled samples', () => {
  const html = fs.readFileSync(path.join(SITE_DIR, 'index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(SITE_DIR, 'app.js'), 'utf8');

  const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const queriedIds = [...appJs.matchAll(/\$\('#([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(queriedIds.length > 35, 'Expected comprehensive DOM bindings in app.js');
  for (const id of queriedIds) {
    assert.ok(htmlIds.has(id), `app.js references missing HTML id="#${id}"`);
  }

  const demoAttrs = [...html.matchAll(/data-demo="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(demoAttrs.length, 3, 'Expected 3 1-click demo buttons in index.html');
  for (const demoId of demoAttrs) {
    assert.ok(BUNDLED_SAMPLES.some((s) => s.id === demoId), `data-demo="${demoId}" missing from BUNDLED_SAMPLES`);
  }
});

console.log(`\n=== Results: ${passed} passed, ${failed} failed ===\n`);
if (failed > 0) process.exit(1);
