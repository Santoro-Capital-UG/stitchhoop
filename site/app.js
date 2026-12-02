/**
 * StitchHoop Interactive Studio Controller (`app.js`)
 * 100% Zero-Upload / Zero-Fetch browser controller for iPad, Chromebook, Mac & PC.
 */

import {
  HOOPS,
  SATIN_FONTS,
  BROTHER_PEC_PALETTE,
  JANOME_JEF_PALETTE,
  SAFE_SCALE_MIN,
  SAFE_SCALE_MAX,
  readEmbroidery,
  writeEmbroidery,
  centerDesign,
  computeBounds,
  getDesignStats,
  mergeLayers,
  generateSatinText,
  overlapSafeColorSort,
  trimJumpStitches,
  addBastingBox,
  analyzeDensityHeatmap,
  generateThreadChartPDF,
  closestPaletteEntry,
  verifyLicenseKey,
  base64ToBytes,
  parseHex,
} from './core.js';

import { LICENSE_PUBLIC_KEY_B64U, BUNDLED_SAMPLES } from './samples_bundle.js';

// ============================================================================
// Commerce & Gumroad Merchant of Record Links ($7 Weekend / $19 Lifetime)
// ============================================================================

export const GUMROAD_WEEKEND_URL = 'https://santorocapital.gumroad.com/l/stitchhoop-weekend';
export const GUMROAD_LIFETIME_URL = 'https://santorocapital.gumroad.com/l/stitchhoop-lifetime';

// ============================================================================
// Application State
// ============================================================================

const STORAGE_LICENSE_KEY = 'stitchhoop_pro_license_v1';
const STORAGE_THEME_KEY = 'stitchhoop_theme_v1';

const state = {
  layers: [],            // Array of { id, name, kind: 'design'|'satin_text', format, design, x, y, rotationDeg, scale, flipX, visible, satinParams? }
  selectedLayerId: null,
  hoopId: '4x4',
  show3D: true,
  showHeatmap: false,
  showJumps: true,

  // Pro processing pipeline flags applied on merged design
  bastingEnabled: false,
  bastingMarginMm: 6,
  colorSortApplied: false,
  trimJumpsApplied: false,
  trimThresholdMm: 3.0,
  lastColorSortReport: null,
  lastTrimReport: null,

  // Derived compiled stitch plan
  compiledDesign: null,
  compiledStats: null,
  compiledDensity: null,

  // Canvas viewport camera (world units are 0.1 mm, origin at hoop center)
  zoom: 0.28,            // CSS px per 0.1 mm unit
  panX: 0,
  panY: 0,
  canvasWidth: 800,
  canvasHeight: 540,

  // Playback simulator
  playbackIndex: 0,      // number of STITCH points drawn
  playbackTotal: 0,
  playing: false,
  playbackSpeed: 4,
  rafId: null,

  // Offline Ed25519 License State
  license: { valid: false, plan: null, sub: null, exp: null, key: null },
};

let nextLayerSeq = 1;

// ============================================================================
// DOM References
// ============================================================================

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const el = {
  canvas: $('#stitch-canvas'),
  canvasWrap: $('#canvas-wrap'),
  canvasEmpty: $('#canvas-empty-hint'),
  heatmapLegend: $('#heatmap-legend'),
  dropzone: $('#dropzone'),
  fileInput: $('#file-input'),
  chkMergeImport: $('#chk-merge-import'),

  layersList: $('#layers-list'),
  layerCountBadge: $('#layer-count-badge'),
  transformBox: $('#layer-transform-box'),
  selectedLayerTitle: $('#selected-layer-title'),
  inpLayerX: $('#inp-layer-x'),
  inpLayerY: $('#inp-layer-y'),
  inpLayerRot: $('#inp-layer-rot'),
  outLayerRot: $('#out-layer-rot'),
  inpLayerScale: $('#inp-layer-scale'),
  outLayerScale: $('#out-layer-scale'),
  safeScaleField: $('#safe-scale-field'),

  statSize: $('#stat-size'),
  statStitches: $('#stat-stitches'),
  statColors: $('#stat-colors'),
  statTime: $('#stat-time'),
  statHoopFit: $('#stat-hoop-fit'),
  statDensityBadge: $('#stat-density-badge'),

  btnPlay: $('#btn-play'),
  playIcon: $('#play-icon'),
  playLabel: $('#play-label'),
  playbackSlider: $('#playback-slider'),
  playbackCounter: $('#playback-counter'),
  playbackColorDot: $('#playback-color-dot'),
  playbackSpeed: $('#playback-speed'),

  satinTextInput: $('#satin-text-input'),
  satinFontSelect: $('#satin-font-select'),
  satinHeight: $('#satin-height'),
  outSatinHeight: $('#out-satin-height'),
  satinDensity: $('#satin-density'),
  outSatinDensity: $('#out-satin-density'),
  satinPull: $('#satin-pull'),
  outSatinPull: $('#out-satin-pull'),
  satinArc: $('#satin-arc'),
  outSatinArc: $('#out-satin-arc'),
  satinUnderlay: $('#satin-underlay'),
  satinColor: $('#satin-color'),
  satinColorHex: $('#satin-color-hex'),
  satinSwatches: $('#satin-swatches'),
  btnAddSatin: $('#btn-add-satin'),
  btnUpdateSatin: $('#btn-update-satin'),

  btnColorSort: $('#btn-color-sort'),
  colorSortReport: $('#color-sort-report'),
  inpTrimMm: $('#inp-trim-mm'),
  outTrimMm: $('#out-trim-mm'),
  btnTrimJumps: $('#btn-trim-jumps'),
  trimReport: $('#trim-report'),
  inpBastingMargin: $('#inp-basting-margin'),
  outBastingMargin: $('#out-basting-margin'),
  btnToggleBasting: $('#btn-toggle-basting'),

  densityDetailText: $('#density-detail-text'),
  densPeak: $('#dens-peak'),
  densWarn: $('#dens-warn'),
  densDanger: $('#dens-danger'),

  colorStopsList: $('#color-stops-list'),
  stopsSummary: $('#stops-summary'),
  exportTierPill: $('#export-tier-pill'),
  exportTierNote: $('#export-tier-note'),
  exportFilename: $('#export-filename'),

  licenseBadge: $('#license-badge'),
  btnOpenPro: $('#btn-open-pro'),
  proDialog: $('#pro-dialog'),
  checkoutNotice: $('#checkout-notice'),
  licenseKeyInput: $('#license-key-input'),
  btnVerifyLicense: $('#btn-verify-license'),
  btnRemoveLicense: $('#btn-remove-license'),
  licenseFeedback: $('#license-feedback'),
  toast: $('#toast'),
};

const ctx = el.canvas.getContext('2d');

// ============================================================================
// Notifications & Theme
// ============================================================================

let toastTimer = null;
function showToast(msg, duration = 3000) {
  el.toast.textContent = msg;
  el.toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.toast.hidden = true; }, duration);
}

function initTheme() {
  const saved = localStorage.getItem(STORAGE_THEME_KEY);
  const theme = saved === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  $('#btn-theme').addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme || 'light';
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem(STORAGE_THEME_KEY, next);
    renderCanvas();
  });
}

// ============================================================================
// Pro vs Free Gating Logic
// ============================================================================

function projectUsesProFeatures() {
  if (state.layers.length > 1) return { pro: true, reason: 'Multi-Design Merge' };
  if (state.layers.some((l) => l.kind === 'satin_text')) return { pro: true, reason: 'Parametric Satin Lettering' };
  if (state.bastingEnabled) return { pro: true, reason: '1-Click Basting Box' };
  if (state.colorSortApplied) return { pro: true, reason: 'Overlap-Safe Color Sort' };
  if (state.trimJumpsApplied) return { pro: true, reason: 'Jump-Stitch Trimmer' };
  if (state.layers.some((l) => Math.abs((l.scale ?? 1) - 1) > 0.005 || Math.abs(l.rotationDeg || 0) > 0.5 || l.flipX)) {
    return { pro: true, reason: 'Safe Resize / Transform' };
  }
  return { pro: false, reason: 'Pure Format Conversion (.PES ↔ .DST ↔ .JEF)' };
}

function updateLicenseUI() {
  if (state.license.valid) {
    const label = state.license.plan === 'lifetime'
      ? 'Pro · Lifetime Unlocked'
      : `Pro · Weekend (until ${state.license.exp})`;
    el.licenseBadge.textContent = label;
    el.licenseBadge.className = 'plan-pill plan-pro';
    el.btnOpenPro.textContent = 'Pro Active ✓';
    el.btnRemoveLicense.hidden = false;
  } else {
    el.licenseBadge.textContent = 'Free Converter & Viewer';
    el.licenseBadge.className = 'plan-pill plan-free';
    el.btnOpenPro.textContent = 'Unlock Pro · $7 / $19';
    el.btnRemoveLicense.hidden = true;
  }
  updateExportTierBanner();
}

function updateExportTierBanner() {
  const usage = projectUsesProFeatures();
  if (!usage.pro) {
    el.exportTierPill.textContent = 'FREE CONVERTER';
    el.exportTierPill.className = 'free-tag';
    el.exportTierNote.textContent = 'Single-file format conversion (.PES ↔ .DST ↔ .JEF) is 100% Free forever.';
  } else if (state.license.valid) {
    el.exportTierPill.textContent = 'PRO UNLOCKED';
    el.exportTierPill.className = 'free-tag';
    el.exportTierNote.textContent = `Ready to export with Pro tools (${usage.reason}).`;
  } else {
    el.exportTierPill.textContent = 'PRO FEATURE ACTIVE';
    el.exportTierPill.className = 'pro-tag';
    el.exportTierNote.textContent = `Previewing Pro edit (${usage.reason}). Unlock with $7 Weekend or $19 Lifetime key to export.`;
  }
}

async function restoreSavedLicense() {
  const saved = localStorage.getItem(STORAGE_LICENSE_KEY);
  if (!saved) {
    updateLicenseUI();
    return;
  }
  const res = await verifyLicenseKey(saved, LICENSE_PUBLIC_KEY_B64U);
  if (res.valid) {
    state.license = { ...res, key: saved };
    el.licenseKeyInput.value = saved;
  } else {
    localStorage.removeItem(STORAGE_LICENSE_KEY);
  }
  updateLicenseUI();
}

// ============================================================================
// Scene Compilation Pipeline
// ============================================================================

function recompileScene({ resetPlayback = true } = {}) {
  if (state.layers.length === 0) {
    state.compiledDesign = null;
    state.compiledStats = null;
    state.compiledDensity = null;
    state.playbackTotal = 0;
    state.playbackIndex = 0;
    stopPlayback();
    syncUI();
    renderCanvas();
    return;
  }

  const baseName = el.exportFilename.value.trim() || state.layers[0].name || 'StitchHoop';
  const merged = mergeLayers(state.layers, { name: baseName });
  let design = merged.design;

  if (state.bastingEnabled) {
    const bRes = addBastingBox(design, {
      marginMm: state.bastingMarginMm,
      hoopId: state.hoopId,
    });
    design = bRes.design;
  }

  if (state.colorSortApplied) {
    const sRes = overlapSafeColorSort(design);
    design = sRes.design;
    state.lastColorSortReport = sRes;
  } else {
    state.lastColorSortReport = null;
  }

  if (state.trimJumpsApplied) {
    const tRes = trimJumpStitches(design, { minJumpMm: state.trimThresholdMm });
    design = tRes.design;
    state.lastTrimReport = tRes;
  } else {
    state.lastTrimReport = null;
  }

  state.compiledDesign = design;
  state.compiledStats = getDesignStats(design);
  state.compiledDensity = analyzeDensityHeatmap(design);
  state.playbackTotal = state.compiledStats.totalStitches;
  if (resetPlayback || state.playbackIndex > state.playbackTotal) {
    state.playbackIndex = state.playbackTotal;
  }

  syncUI();
  renderCanvas();
}

// ============================================================================
// Layer & Sample Loading
// ============================================================================

function addDesignLayer(design, meta = {}) {
  const centered = centerDesign(design);
  const merge = meta.forceMerge ?? el.chkMergeImport.checked;
  if (!merge) {
    state.layers = [];
    state.bastingEnabled = false;
    state.colorSortApplied = false;
    state.trimJumpsApplied = false;
  }

  // Offset slightly if merging onto an already occupied canvas so user sees both clearly
  const existingCount = state.layers.length;
  const defaultMergeOffsetX = existingCount > 0 ? ((existingCount % 2 === 1 ? 1 : -1) * 150) : 0;
  const layer = {
    id: `layer-${nextLayerSeq++}`,
    name: meta.name || centered.name || 'Imported Design',
    kind: meta.kind || 'design',
    format: meta.format || centered.sourceFormat || 'PES',
    design: centered,
    x: meta.x ?? defaultMergeOffsetX,
    y: meta.y ?? 0,
    rotationDeg: meta.rotationDeg ?? 0,
    scale: meta.scale ?? 1.0,
    flipX: false,
    visible: true,
    satinParams: meta.satinParams || null,
  };

  state.layers.push(layer);
  state.selectedLayerId = layer.id;

  // Auto-pick a fitting hoop if current is too small
  const b = computeBounds(centered);
  if (state.layers.length === 1) {
    el.exportFilename.value = layer.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'stitchhoop-design';
    if (b.widthMm <= 100 && b.heightMm <= 100) setHoop('4x4', false);
    else if (b.widthMm <= 130 && b.heightMm <= 180) setHoop('5x7', false);
    else setHoop('6x10', false);
  }

  recompileScene({ resetPlayback: true });
  fitHoopToCanvas();
}

function loadBundledSample(sampleId, options = {}) {
  const sample = BUNDLED_SAMPLES.find((s) => s.id === sampleId);
  if (!sample) return;
  const bytes = base64ToBytes(sample.base64);
  const design = readEmbroidery(bytes, sample.filename);
  addDesignLayer(design, {
    name: sample.title,
    format: sample.format,
    forceMerge: options.forceMerge,
    x: options.x,
    y: options.y,
  });
  if (!options.silent) {
    showToast(`Loaded ${sample.title} (${sample.badge} · 4×4" ready)`);
  }
}

function loadWreathComboShowcase() {
  state.layers = [];
  state.bastingEnabled = false;
  state.colorSortApplied = false;
  state.trimJumpsApplied = false;

  const wreath = BUNDLED_SAMPLES.find((s) => s.id === 'laurel-wreath');
  if (wreath) {
    const design = readEmbroidery(base64ToBytes(wreath.base64), wreath.filename);
    state.layers.push({
      id: `layer-${nextLayerSeq++}`,
      name: 'Monogram Laurel Wreath',
      kind: 'design',
      format: 'JEF',
      design: centerDesign(design),
      x: 0,
      y: 0,
      rotationDeg: 0,
      scale: 1.0,
      flipX: false,
      visible: true,
    });
  }

  const satinParams = {
    text: 'SOPHIA',
    fontId: 'serif-heirloom',
    heightMm: 14,
    densityMm: 0.40,
    pullCompMm: 0.20,
    arcRadiusMm: 0,
    underlay: 'auto',
    colorHex: '#1D3557',
  };
  const textDesign = generateSatinText(satinParams);
  const textLayer = {
    id: `layer-${nextLayerSeq++}`,
    name: 'Satin: SOPHIA',
    kind: 'satin_text',
    format: 'SATIN',
    design: textDesign,
    x: 0,
    y: -15,
    rotationDeg: 0,
    scale: 1.0,
    flipX: false,
    visible: true,
    satinParams,
  };
  state.layers.push(textLayer);
  state.selectedLayerId = textLayer.id;
  el.exportFilename.value = 'sophia-laurel-monogram';
  setHoop('4x4', false);
  recompileScene({ resetPlayback: true });
  fitHoopToCanvas();
  showToast('Loaded Wreath (.JEF) + Heirloom Satin Name! Try "Overlap-Safe Color Sort" in Pro Tools.');
}

async function handleFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    try {
      const buf = await file.arrayBuffer();
      const design = readEmbroidery(new Uint8Array(buf), file.name);
      addDesignLayer(design, {
        name: design.name || file.name.replace(/\.[^.]+$/, ''),
        format: design.sourceFormat,
        forceMerge: i > 0 ? true : el.chkMergeImport.checked,
      });
      showToast(`Imported ${file.name} (${design.sourceFormat}) locally — zero upload`);
    } catch (err) {
      showToast(`Could not open ${file.name}: ${err.message}`, 4500);
    }
  }
}

// ============================================================================
// UI Synchronization
// ============================================================================

function getSelectedLayer() {
  return state.layers.find((l) => l.id === state.selectedLayerId) || null;
}

function syncUI() {
  const stats = state.compiledStats;
  const density = state.compiledDensity;
  const hoop = HOOPS[state.hoopId];

  const hasLayers = state.layers.length > 0;
  el.canvasEmpty.hidden = hasLayers;
  el.canvasEmpty.style.display = hasLayers ? 'none' : 'flex';
  el.canvasEmpty.style.pointerEvents = hasLayers ? 'none' : 'auto';
  el.heatmapLegend.hidden = !state.showHeatmap;
  el.layerCountBadge.textContent = String(state.layers.length);

  // Metrics strip
  if (stats) {
    el.statSize.textContent = `${stats.widthMm.toFixed(1)} × ${stats.heightMm.toFixed(1)} mm`;
    el.statStitches.textContent = stats.totalStitches.toLocaleString('en-US');
    el.statColors.textContent = `${stats.colorCount} (${stats.colorStops} stops)`;
    el.statTime.textContent = `~${stats.estimatedMinutes} min`;

    const fits = stats.fitsHoops[state.hoopId];
    el.statHoopFit.textContent = fits ? `Fits ${hoop.shortLabel} Hoop ✓` : `Exceeds ${hoop.shortLabel} Hoop!`;
    el.statHoopFit.className = `status-badge ${fits ? 'badge-safe' : 'badge-danger'}`;
  } else {
    el.statSize.textContent = '0.0 × 0.0 mm';
    el.statStitches.textContent = '0';
    el.statColors.textContent = '0';
    el.statTime.textContent = '0 min';
    el.statHoopFit.textContent = 'Empty Hoop';
    el.statHoopFit.className = 'status-badge badge-neutral';
  }

  // Density badge & panel
  if (density && stats) {
    const cls = density.riskLevel === 'danger' ? 'badge-danger' : (density.riskLevel === 'caution' ? 'badge-warn' : 'badge-safe');
    const lbl = density.riskLevel === 'danger' ? 'Density: High Risk!' : (density.riskLevel === 'caution' ? 'Density: Caution' : 'Density: Safe ✓');
    el.statDensityBadge.textContent = lbl;
    el.statDensityBadge.className = `status-badge ${cls}`;
    el.densityDetailText.textContent = density.summary;
    el.densPeak.textContent = `${density.maxDensity.toFixed(1)} st/mm²`;
    el.densWarn.textContent = `${density.warnCellCount} cells`;
    el.densDanger.textContent = `${density.dangerCellCount} cells`;
  } else {
    el.statDensityBadge.textContent = 'Density: Safe';
    el.statDensityBadge.className = 'status-badge badge-neutral';
    el.densityDetailText.textContent = 'Load a design to inspect needle-penetration density.';
    el.densPeak.textContent = '0.0 st/mm²';
    el.densWarn.textContent = '0 cells';
    el.densDanger.textContent = '0 cells';
  }

  // Playback slider
  el.playbackSlider.max = String(Math.max(0, state.playbackTotal));
  el.playbackSlider.value = String(state.playbackIndex);
  el.playbackCounter.textContent = `${state.playbackIndex.toLocaleString('en-US')} / ${state.playbackTotal.toLocaleString('en-US')}`;

  // Layers list
  renderLayersList();

  // Transform box for selected layer
  const sel = getSelectedLayer();
  if (sel) {
    el.transformBox.hidden = false;
    el.selectedLayerTitle.textContent = sel.name;
    el.inpLayerX.value = String(Math.round(sel.x / 10));
    el.inpLayerY.value = String(Math.round(sel.y / 10));
    el.inpLayerRot.value = String(Math.round(sel.rotationDeg || 0));
    el.outLayerRot.textContent = `${Math.round(sel.rotationDeg || 0)}°`;
    const pct = Math.round((sel.scale ?? 1) * 100);
    el.inpLayerScale.value = String(pct);
    el.outLayerScale.textContent = `${pct}%`;
    el.safeScaleField.hidden = sel.kind === 'satin_text';

    // Sync satin form if selected layer is satin text
    if (sel.kind === 'satin_text' && sel.satinParams) {
      el.btnUpdateSatin.hidden = false;
      el.satinTextInput.value = sel.satinParams.text;
      el.satinFontSelect.value = sel.satinParams.fontId;
      el.satinHeight.value = String(sel.satinParams.heightMm);
      el.outSatinHeight.textContent = `${sel.satinParams.heightMm} mm`;
      el.satinDensity.value = String(sel.satinParams.densityMm);
      el.outSatinDensity.textContent = `${Number(sel.satinParams.densityMm).toFixed(2)} mm`;
      el.satinPull.value = String(sel.satinParams.pullCompMm);
      el.outSatinPull.textContent = `${Number(sel.satinParams.pullCompMm).toFixed(2)} mm`;
      el.satinArc.value = String(sel.satinParams.arcRadiusMm || 0);
      el.outSatinArc.textContent = sel.satinParams.arcRadiusMm ? `${sel.satinParams.arcRadiusMm} mm` : 'Straight';
      el.satinUnderlay.value = sel.satinParams.underlay || 'auto';
      el.satinColor.value = sel.satinParams.colorHex || '#1D3557';
      el.satinColorHex.textContent = el.satinColor.value.toUpperCase();
    } else {
      el.btnUpdateSatin.hidden = true;
    }
  } else {
    el.transformBox.hidden = true;
    el.btnUpdateSatin.hidden = true;
  }

  // Pro tool buttons & reports
  el.btnToggleBasting.textContent = state.bastingEnabled ? 'Remove Basting Box ✓' : 'Add Basting Box';
  if (state.lastColorSortReport) {
    const r = state.lastColorSortReport;
    el.colorSortReport.hidden = false;
    el.colorSortReport.textContent =
      `Saved ${r.stopsSaved} color stop(s) (${r.beforeStops} → ${r.afterStops}). ` +
      `Overlap safety verified ✓` +
      (r.blockedOverlapMerges > 0 ? ` (${r.blockedOverlapMerges} overlapping block(s) kept separate to protect layer order)` : '');
  } else {
    el.colorSortReport.hidden = true;
  }

  if (state.lastTrimReport) {
    const t = state.lastTrimReport;
    el.trimReport.hidden = false;
    el.trimReport.textContent = `Inserted ${t.trimsInserted} auto-trim(s) with tie-offs (cleaned ${t.jumpsCleaned} redundant jumps).`;
  } else {
    el.trimReport.hidden = true;
  }

  // Color stops list
  renderColorStopsList();
  updateExportTierBanner();
}

function renderLayersList() {
  el.layersList.innerHTML = '';
  if (state.layers.length === 0) {
    const li = document.createElement('li');
    li.className = 'muted small-copy';
    li.textContent = 'No layers yet. Load a demo or import a file.';
    el.layersList.appendChild(li);
    return;
  }

  state.layers.forEach((layer, idx) => {
    const li = document.createElement('li');
    li.className = `layer-item${layer.id === state.selectedLayerId ? ' selected' : ''}`;
    const stCount = layer.design.stitches.filter((s) => s.cmd === 'STITCH').length;

    const main = document.createElement('div');
    main.className = 'layer-main';
    const nameEl = document.createElement('span');
    nameEl.className = 'layer-name';
    nameEl.textContent = layer.name;
    const metaEl = document.createElement('span');
    metaEl.className = 'layer-meta';
    metaEl.textContent = `${layer.format} · ${stCount.toLocaleString('en-US')} sts · ${Math.round((layer.scale ?? 1) * 100)}%`;
    main.append(nameEl, metaEl);

    const actions = document.createElement('div');
    actions.className = 'layer-actions';

    const mkBtn = (label, title, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'icon-mini';
      b.textContent = label;
      b.title = title;
      b.setAttribute('aria-label', title);
      b.addEventListener('click', (e) => { e.stopPropagation(); onClick(); });
      return b;
    };

    actions.append(
      mkBtn(layer.visible ? '👁' : '◌', layer.visible ? 'Hide layer' : 'Show layer', () => {
        layer.visible = !layer.visible;
        recompileScene({ resetPlayback: false });
      }),
      mkBtn('↑', 'Move layer earlier', () => {
        if (idx > 0) {
          [state.layers[idx - 1], state.layers[idx]] = [state.layers[idx], state.layers[idx - 1]];
          recompileScene({ resetPlayback: false });
        }
      }),
      mkBtn('✕', 'Delete layer', () => {
        state.layers = state.layers.filter((l) => l.id !== layer.id);
        if (state.selectedLayerId === layer.id) {
          state.selectedLayerId = state.layers[0]?.id || null;
        }
        recompileScene({ resetPlayback: true });
      })
    );

    li.append(main, actions);
    li.addEventListener('click', () => {
      state.selectedLayerId = layer.id;
      syncUI();
      renderCanvas();
    });
    el.layersList.appendChild(li);
  });
}

function renderColorStopsList() {
  el.colorStopsList.innerHTML = '';
  const blocks = state.compiledStats?.blocks || [];
  el.stopsSummary.textContent = `${blocks.length} color(s)`;
  if (!blocks.length) {
    const li = document.createElement('li');
    li.className = 'muted small-copy';
    li.textContent = 'Color sequence appears here once a design is loaded.';
    el.colorStopsList.appendChild(li);
    return;
  }

  blocks.forEach((blk, idx) => {
    const li = document.createElement('li');
    li.className = 'stop-row';
    const sw = document.createElement('span');
    sw.className = 'stop-swatch';
    sw.style.background = blk.color.hex;

    const bro = closestPaletteEntry(blk.color.hex, BROTHER_PEC_PALETTE);
    const jan = closestPaletteEntry(blk.color.hex, JANOME_JEF_PALETTE);

    const info = document.createElement('div');
    info.className = 'stop-info';
    const title = document.createElement('strong');
    title.textContent = `#${idx + 1} · ${blk.color.name || bro.name}`;
    const sub = document.createElement('span');
    sub.textContent = `${blk.stitchCount.toLocaleString('en-US')} sts · ${blk.threadMeters.toFixed(2)} m · Bro #${bro.code} / Jan #${jan.code}`;
    info.append(title, sub);

    li.append(sw, info);
    el.colorStopsList.appendChild(li);
  });
}

// ============================================================================
// 3D-Shaded Interactive Embroidery Canvas Renderer
// ============================================================================

function resizeCanvas() {
  const rect = el.canvasWrap.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  state.canvasWidth = Math.max(300, rect.width);
  state.canvasHeight = Math.max(300, rect.height);
  el.canvas.width = Math.round(state.canvasWidth * dpr);
  el.canvas.height = Math.round(state.canvasHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  renderCanvas();
}

function fitHoopToCanvas() {
  const hoop = HOOPS[state.hoopId];
  const padPx = 44;
  const availW = Math.max(120, state.canvasWidth - padPx * 2);
  const availH = Math.max(120, state.canvasHeight - padPx * 2);
  state.zoom = Math.min(availW / (hoop.widthMm * 10), availH / (hoop.heightMm * 10));
  state.panX = 0;
  state.panY = 0;
  renderCanvas();
}

function worldToScreen(wx, wy) {
  return [
    state.canvasWidth / 2 + state.panX + wx * state.zoom,
    state.canvasHeight / 2 + state.panY + wy * state.zoom,
  ];
}

function screenToWorld(sx, sy) {
  return [
    (sx - state.canvasWidth / 2 - state.panX) / state.zoom,
    (sy - state.canvasHeight / 2 - state.panY) / state.zoom,
  ];
}

function shadeHex(hex, delta) {
  const [r, g, b] = parseHex(hex);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r + delta)}, ${clamp(g + delta)}, ${clamp(b + delta)})`;
}

function drawRoundedRect(x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const rad = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function renderCanvas() {
  const W = state.canvasWidth;
  const H = state.canvasHeight;
  ctx.clearRect(0, 0, W, H);

  const isDark = document.documentElement.dataset.theme === 'dark';

  // Subtle studio grid backdrop (Warm Ivory Linen in Light, Deep Needle Noir in Dark)
  ctx.fillStyle = isDark ? '#141113' : '#F5F2EA';
  ctx.fillRect(0, 0, W, H);

  const hoop = HOOPS[state.hoopId];
  const hwUnits = (hoop.widthMm * 10) / 2;
  const hhUnits = (hoop.heightMm * 10) / 2;
  const [hx0, hy0] = worldToScreen(-hwUnits, -hhUnits);
  const [hx1, hy1] = worldToScreen(hwUnits, hhUnits);
  const hoopPxW = hx1 - hx0;
  const hoopPxH = hy1 - hy0;

  // Outer physical embroidery hoop natural beechwood bezel
  const bezel = Math.max(10, Math.min(22, 42 * state.zoom));
  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(60, 40, 30, 0.16)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = isDark ? '#2D2227' : '#D4A373';
  drawRoundedRect(hx0 - bezel, hy0 - bezel, hoopPxW + bezel * 2, hoopPxH + bezel * 2, Math.max(16, bezel * 1.4));
  ctx.fill();
  ctx.restore();

  // Inner fabric surface (Natural Unbleached Cotton Muslin look)
  ctx.save();
  drawRoundedRect(hx0, hy0, hoopPxW, hoopPxH, Math.max(8, bezel * 0.65));
  ctx.fillStyle = isDark ? '#1B1618' : '#FCFBF7';
  ctx.fill();
  ctx.clip();

  // Subtle 10mm fabric grid inside hoop
  const gridStepPx = 100 * state.zoom;
  if (gridStepPx >= 10) {
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.045)' : 'rgba(122, 46, 77, 0.065)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = -hwUnits; x <= hwUnits; x += 100) {
      const [sx] = worldToScreen(x, 0);
      ctx.moveTo(sx, hy0);
      ctx.lineTo(sx, hy1);
    }
    for (let y = -hhUnits; y <= hhUnits; y += 100) {
      const [, sy] = worldToScreen(0, y);
      ctx.moveTo(hx0, sy);
      ctx.lineTo(hx1, sy);
    }
    ctx.stroke();
  }

  // Center crosshairs
  const [cx, cy] = worldToScreen(0, 0);
  ctx.strokeStyle = isDark ? 'rgba(217, 101, 142, 0.26)' : 'rgba(122, 46, 77, 0.22)';
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(hx0, cy); ctx.lineTo(hx1, cy);
  ctx.moveTo(cx, hy0); ctx.lineTo(cx, hy1);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Safe stitch perimeter border (turns red if design exceeds hoop)
  const exceeds = state.compiledStats && !state.compiledStats.fitsHoops[state.hoopId];
  ctx.strokeStyle = exceeds ? '#A82333' : (isDark ? '#5A464F' : '#B88350');
  ctx.lineWidth = exceeds ? 2.4 : 1.5;
  drawRoundedRect(hx0, hy0, hoopPxW, hoopPxH, Math.max(8, bezel * 0.65));
  ctx.stroke();

  // Hoop label badge
  ctx.fillStyle = isDark ? '#A89FA5' : '#6A5E66';
  ctx.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
  if (W < 460) {
    ctx.textAlign = 'center';
    ctx.fillText(`${hoop.shortLabel} · Brother / Skitch / Janome`, cx, Math.max(14, hy0 - bezel - 6));
    ctx.textAlign = 'left';
  } else {
    ctx.textAlign = 'left';
    ctx.fillText(`${hoop.label} — ${hoop.machines}`, hx0 + 4, hy0 - bezel - 6);
  }

  // Render Compiled Stitches up to playbackIndex
  const design = state.compiledDesign;
  const stats = state.compiledStats;
  if (design && stats) {
    const limit = state.playbackIndex;
    const threadWidth = Math.max(1.15, Math.min(4.2, 4.1 * state.zoom));
    let drawn = 0;
    let needlePt = null;
    let needleColor = '#1D3557';

    for (const blk of stats.blocks) {
      if (drawn >= limit) break;
      const baseHex = blk.color.hex;
      const shadowColor = isDark ? 'rgba(0,0,0,0.55)' : 'rgba(15,23,42,0.28)';
      const highlightColor = shadeHex(baseHex, 52);

      // Collect visible segments in this block
      const segments = [];
      const jumps = [];
      let prev = null;

      for (const s of blk.stitches) {
        if (s.cmd === 'STITCH') {
          if (drawn >= limit) break;
          if (prev && prev.cmd === 'STITCH') {
            segments.push([prev.x, prev.y, s.x, s.y]);
          } else if (prev && (prev.cmd === 'JUMP' || prev.cmd === 'TRIM')) {
            jumps.push([prev.x, prev.y, s.x, s.y]);
          }
          drawn++;
          needlePt = s;
          needleColor = baseHex;
        } else if ((s.cmd === 'JUMP' || s.cmd === 'TRIM') && prev && prev.cmd === 'STITCH') {
          jumps.push([prev.x, prev.y, s.x, s.y]);
        }
        prev = s;
      }

      // Draw optional jump lines
      if (state.showJumps && jumps.length) {
        ctx.save();
        ctx.strokeStyle = isDark ? 'rgba(200,210,230,0.28)' : 'rgba(60,70,90,0.26)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of jumps) {
          const [sx0, sy0] = worldToScreen(x0, y0);
          const [sx1, sy1] = worldToScreen(x1, y1);
          ctx.moveTo(sx0, sy0);
          ctx.lineTo(sx1, sy1);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (!segments.length) continue;

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (state.show3D) {
        // Pass 1: Soft fabric contact shadow
        ctx.strokeStyle = shadowColor;
        ctx.lineWidth = threadWidth + 1.1;
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of segments) {
          const [sx0, sy0] = worldToScreen(x0, y0);
          const [sx1, sy1] = worldToScreen(x1, y1);
          ctx.moveTo(sx0 + 0.7, sy0 + 0.9);
          ctx.lineTo(sx1 + 0.7, sy1 + 0.9);
        }
        ctx.stroke();

        // Pass 2: Main twisted embroidery thread body
        ctx.strokeStyle = baseHex;
        ctx.lineWidth = threadWidth;
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of segments) {
          const [sx0, sy0] = worldToScreen(x0, y0);
          const [sx1, sy1] = worldToScreen(x1, y1);
          ctx.moveTo(sx0, sy0);
          ctx.lineTo(sx1, sy1);
        }
        ctx.stroke();

        // Pass 3: Specular rayon sheen highlight along upper thread ridge
        ctx.strokeStyle = highlightColor;
        ctx.globalAlpha = 0.48;
        ctx.lineWidth = Math.max(0.6, threadWidth * 0.36);
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of segments) {
          const [sx0, sy0] = worldToScreen(x0, y0);
          const [sx1, sy1] = worldToScreen(x1, y1);
          ctx.moveTo(sx0 - 0.35, sy0 - 0.45);
          ctx.lineTo(sx1 - 0.35, sy1 - 0.45);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        ctx.strokeStyle = baseHex;
        ctx.lineWidth = Math.max(1.1, threadWidth * 0.85);
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of segments) {
          const [sx0, sy0] = worldToScreen(x0, y0);
          const [sx1, sy1] = worldToScreen(x1, y1);
          ctx.moveTo(sx0, sy0);
          ctx.lineTo(sx1, sy1);
        }
        ctx.stroke();
      }
    }

    // Update playback color dot
    el.playbackColorDot.style.background = needleColor;

    // Draw animated needle reticle during playback scrubbing
    if (needlePt && state.playbackIndex < state.playbackTotal) {
      const [nx, ny] = worldToScreen(needlePt.x, needlePt.y);
      ctx.save();
      ctx.strokeStyle = '#e63946';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(nx, ny, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.arc(nx, ny, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Render Density Heatmap Overlay
  if (state.showHeatmap && state.compiledDensity) {
    const cellPx = state.compiledDensity.cellSizeMm * 10 * state.zoom;
    for (const c of state.compiledDensity.cells) {
      if (c.level === 'safe') continue;
      const [sx, sy] = worldToScreen(c.x - c.size / 2, c.y - c.size / 2);
      ctx.fillStyle = c.level === 'danger' ? 'rgba(220, 38, 38, 0.56)' : 'rgba(245, 158, 11, 0.40)';
      ctx.fillRect(sx, sy, Math.max(3, cellPx), Math.max(3, cellPx));
      if (c.level === 'danger') {
        ctx.strokeStyle = 'rgba(185, 28, 28, 0.9)';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx, sy, Math.max(3, cellPx), Math.max(3, cellPx));
      }
    }
  }

  // Draw Selection Bounding Box around Active Layer
  const sel = getSelectedLayer();
  if (sel && sel.visible) {
    const b = getLayerWorldBounds(sel);
    if (b) {
      const [bx0, by0] = worldToScreen(b.minX, b.minY);
      const [bx1, by1] = worldToScreen(b.maxX, b.maxY);
      ctx.save();
      const selColor = isDark ? '#E2739C' : '#7A2E4D';
      ctx.strokeStyle = selColor;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(bx0 - 4, by0 - 4, (bx1 - bx0) + 8, (by1 - by0) + 8);
      ctx.setLineDash([]);
      // Corner grab handles with white fill and berry ring
      for (const [cxp, cyp] of [[bx0 - 4, by0 - 4], [bx1 + 4, by0 - 4], [bx0 - 4, by1 + 4], [bx1 + 4, by1 + 4]]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cxp, cyp, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = selColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

function getLayerWorldBounds(layer) {
  const b = computeBounds(layer.design);
  const s = layer.scale ?? 1;
  const rad = ((layer.rotationDeg || 0) * Math.PI) / 180;
  const ca = Math.cos(rad);
  const sa = Math.sin(rad);
  const corners = [
    [b.minX * s, b.minY * s],
    [b.maxX * s, b.minY * s],
    [b.maxX * s, b.maxY * s],
    [b.minX * s, b.maxY * s],
  ];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [px, py] of corners) {
    const wx = px * ca - py * sa + (layer.x || 0);
    const wy = px * sa + py * ca + (layer.y || 0);
    if (wx < minX) minX = wx;
    if (wy < minY) minY = wy;
    if (wx > maxX) maxX = wx;
    if (wy > maxY) maxY = wy;
  }
  return { minX, minY, maxX, maxY };
}

// ============================================================================
// Pointer Interaction (Touch Drag / Select / Pan / Wheel Zoom for iPad & Desktop)
// ============================================================================

function initCanvasInteraction() {
  const activePointers = new Map();
  let dragMode = null; // 'layer' | 'pan' | 'pinch'
  let startScreen = [0, 0];
  let startLayerPos = [0, 0];
  let startPan = [0, 0];
  let pinchStartDist = 0;
  let pinchStartZoom = 0.28;

  const getLocalXY = (e) => {
    const r = el.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  const hitTestLayer = (wx, wy) => {
    for (let i = state.layers.length - 1; i >= 0; i--) {
      const l = state.layers[i];
      if (!l.visible) continue;
      const b = getLayerWorldBounds(l);
      if (wx >= b.minX - 25 && wx <= b.maxX + 25 && wy >= b.minY - 25 && wy <= b.maxY + 25) {
        return l;
      }
    }
    return null;
  };

  el.canvas.addEventListener('pointerdown', (e) => {
    el.canvas.setPointerCapture(e.pointerId);
    const [sx, sy] = getLocalXY(e);
    activePointers.set(e.pointerId, [sx, sy]);

    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      pinchStartDist = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) || 1;
      pinchStartZoom = state.zoom;
      dragMode = 'pinch';
      return;
    }

    const [wx, wy] = screenToWorld(sx, sy);
    const hit = hitTestLayer(wx, wy);

    startScreen = [sx, sy];
    if (hit) {
      state.selectedLayerId = hit.id;
      dragMode = 'layer';
      startLayerPos = [hit.x || 0, hit.y || 0];
      syncUI();
      renderCanvas();
    } else {
      dragMode = 'pan';
      startPan = [state.panX, state.panY];
    }
  });

  el.canvas.addEventListener('pointermove', (e) => {
    if (!dragMode) return;
    const [sx, sy] = getLocalXY(e);
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, [sx, sy]);
    }

    if (dragMode === 'pinch' && activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      const curDist = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) || 1;
      state.zoom = Math.max(0.08, Math.min(2.2, pinchStartZoom * (curDist / pinchStartDist)));
      renderCanvas();
      return;
    }

    const dx = sx - startScreen[0];
    const dy = sy - startScreen[1];

    if (dragMode === 'layer') {
      const sel = getSelectedLayer();
      if (!sel) return;
      sel.x = Math.round(startLayerPos[0] + dx / state.zoom);
      sel.y = Math.round(startLayerPos[1] + dy / state.zoom);
      el.inpLayerX.value = String(Math.round(sel.x / 10));
      el.inpLayerY.value = String(Math.round(sel.y / 10));
      recompileScene({ resetPlayback: false });
    } else if (dragMode === 'pan') {
      state.panX = startPan[0] + dx;
      state.panY = startPan[1] + dy;
      renderCanvas();
    }
  });

  const endDrag = (e) => {
    activePointers.delete(e.pointerId);
    if (activePointers.size === 0) dragMode = null;
  };
  el.canvas.addEventListener('pointerup', endDrag);
  el.canvas.addEventListener('pointercancel', endDrag);

  el.canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    state.zoom = Math.max(0.08, Math.min(2.2, state.zoom * factor));
    renderCanvas();
  }, { passive: false });
}

// ============================================================================
// Live Stitch Playback Engine
// ============================================================================

function stopPlayback() {
  state.playing = false;
  if (state.rafId) cancelAnimationFrame(state.rafId);
  state.rafId = null;
  el.playIcon.textContent = '▶';
  el.playLabel.textContent = 'Simulate';
}

function togglePlayback() {
  if (!state.playbackTotal) return;
  if (state.playing) {
    stopPlayback();
    return;
  }
  if (state.playbackIndex >= state.playbackTotal) {
    state.playbackIndex = 0;
  }
  state.playing = true;
  el.playIcon.textContent = '⏸';
  el.playLabel.textContent = 'Pause';

  const tick = () => {
    if (!state.playing) return;
    const step = Math.max(2, Math.round(state.playbackSpeed * 3.5));
    state.playbackIndex = Math.min(state.playbackTotal, state.playbackIndex + step);
    el.playbackSlider.value = String(state.playbackIndex);
    el.playbackCounter.textContent = `${state.playbackIndex.toLocaleString('en-US')} / ${state.playbackTotal.toLocaleString('en-US')}`;
    renderCanvas();
    if (state.playbackIndex >= state.playbackTotal) {
      stopPlayback();
      return;
    }
    state.rafId = requestAnimationFrame(tick);
  };
  state.rafId = requestAnimationFrame(tick);
}

// ============================================================================
// Download Helper (100% Local Blob)
// ============================================================================

function downloadBytes(bytes, filename, mimeType) {
  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function setHoop(hoopId, refit = true) {
  if (!HOOPS[hoopId]) return;
  state.hoopId = hoopId;
  $$('[data-hoop]').forEach((btn) => btn.classList.toggle('active', btn.dataset.hoop === hoopId));
  if (state.bastingEnabled) {
    recompileScene({ resetPlayback: false });
  } else {
    syncUI();
    renderCanvas();
  }
  if (refit) fitHoopToCanvas();
}

// ============================================================================
// Event Wiring & Bootstrap
// ============================================================================

function initSatinControls() {
  SATIN_FONTS.forEach((f) => {
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = f.name;
    opt.title = f.style;
    el.satinFontSelect.appendChild(opt);
  });

  const swatches = ['#1D3557', '#E0243C', '#266141', '#F0A500', '#7B2CBF', '#C2185B', '#141414', '#00A8E8'];
  swatches.forEach((hex) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'qswatch';
    b.style.background = hex;
    b.title = hex;
    b.setAttribute('aria-label', `Thread color ${hex}`);
    b.addEventListener('click', () => {
      el.satinColor.value = hex;
      el.satinColorHex.textContent = hex;
    });
    el.satinSwatches.appendChild(b);
  });

  el.satinHeight.addEventListener('input', () => { el.outSatinHeight.textContent = `${el.satinHeight.value} mm`; });
  el.satinDensity.addEventListener('input', () => { el.outSatinDensity.textContent = `${Number(el.satinDensity.value).toFixed(2)} mm`; });
  el.satinPull.addEventListener('input', () => { el.outSatinPull.textContent = `${Number(el.satinPull.value).toFixed(2)} mm`; });
  el.satinArc.addEventListener('input', () => {
    const v = Number(el.satinArc.value);
    el.outSatinArc.textContent = v === 0 ? 'Straight' : (v > 0 ? `Arch +${v} mm` : `Smile ${v} mm`);
  });
  el.satinColor.addEventListener('input', () => { el.satinColorHex.textContent = el.satinColor.value.toUpperCase(); });

  const readSatinParams = () => ({
    text: el.satinTextInput.value.trim() || 'STITCH',
    fontId: el.satinFontSelect.value,
    heightMm: Number(el.satinHeight.value),
    densityMm: Number(el.satinDensity.value),
    pullCompMm: Number(el.satinPull.value),
    arcRadiusMm: Number(el.satinArc.value),
    underlay: el.satinUnderlay.value,
    colorHex: el.satinColor.value,
  });

  el.btnAddSatin.addEventListener('click', () => {
    const params = readSatinParams();
    const design = generateSatinText(params);
    addDesignLayer(design, {
      name: `Satin: ${params.text}`,
      kind: 'satin_text',
      format: 'SATIN',
      forceMerge: true,
      x: 0,
      y: 0,
      satinParams: params,
    });
    showToast(`Added Satin Text "${params.text}" (${design.meta.satinStitchCount} satin + ${design.meta.underlayStitchCount} underlay stitches)`);
  });

  el.btnUpdateSatin.addEventListener('click', () => {
    const sel = getSelectedLayer();
    if (!sel || sel.kind !== 'satin_text') return;
    const params = readSatinParams();
    sel.satinParams = params;
    sel.name = `Satin: ${params.text}`;
    sel.design = generateSatinText(params);
    recompileScene({ resetPlayback: true });
    showToast(`Updated Satin Text "${params.text}"`);
  });
}

function initTabs() {
  const tabs = $$('[role="tab"]');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
        const pane = document.getElementById(t.getAttribute('aria-controls'));
        if (pane) {
          pane.hidden = !active;
          pane.classList.toggle('active', active);
        }
      });
    });
  });
}

function initProDialog() {
  const openModal = (hintMsg = null) => {
    el.checkoutNotice.hidden = true;
    if (hintMsg) {
      el.checkoutNotice.textContent = hintMsg;
      el.checkoutNotice.hidden = false;
    }
    el.proDialog.showModal();
  };

  el.btnOpenPro.addEventListener('click', () => openModal());

  // Safari fallback for closedby="any" backdrop click
  el.proDialog.addEventListener('click', (e) => {
    if (e.target === el.proDialog) el.proDialog.close();
  });

  $$('.btn-checkout-info, .btn-checkout-link').forEach((btn) => {
    btn.addEventListener('click', () => {
      const isWeekend = btn.dataset.plan === 'weekend';
      const plan = isWeekend ? '$7 Weekend Pass (7 days)' : '$19 Lifetime Personal Pass';
      const targetUrl = isWeekend ? GUMROAD_WEEKEND_URL : GUMROAD_LIFETIME_URL;
      el.checkoutNotice.textContent =
        `${plan}: Gumroad secure checkout provides instant SHPRO-... license key delivery. ` +
        `Paste your key below to unlock all Pro tools 100% offline!`;
      el.checkoutNotice.hidden = false;
    });
  });

  el.btnVerifyLicense.addEventListener('click', async () => {
    const key = el.licenseKeyInput.value.trim();
    const res = await verifyLicenseKey(key, LICENSE_PUBLIC_KEY_B64U);
    if (res.valid) {
      state.license = { ...res, key };
      localStorage.setItem(STORAGE_LICENSE_KEY, key);
      el.licenseFeedback.className = 'license-feedback ok';
      el.licenseFeedback.textContent = `✓ Verified offline via Ed25519! Plan: ${res.plan.toUpperCase()} (${res.exp ? `valid until ${res.exp}` : 'never expires'}).`;
      updateLicenseUI();
      showToast('StitchHoop Pro unlocked offline!');
    } else {
      el.licenseFeedback.className = 'license-feedback err';
      el.licenseFeedback.textContent = `✕ Rejected: ${res.reason}`;
    }
  });

  el.btnRemoveLicense.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_LICENSE_KEY);
    state.license = { valid: false, plan: null, sub: null, exp: null, key: null };
    el.licenseKeyInput.value = '';
    el.licenseFeedback.className = 'license-feedback';
    el.licenseFeedback.textContent = 'License removed. Free viewer & converter mode active.';
    updateLicenseUI();
  });

  return openModal;
}

function initApp() {
  initTheme();
  initTabs();
  initSatinControls();
  initCanvasInteraction();
  const openProModal = initProDialog();

  // 1-Click Demo Buttons
  $$('[data-demo]').forEach((btn) => {
    btn.addEventListener('click', () => loadBundledSample(btn.dataset.demo));
  });
  $('#btn-demo-combo').addEventListener('click', loadWreathComboShowcase);

  // Drag & Drop + File Picker
  el.dropzone.addEventListener('click', () => el.fileInput.click());
  el.dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.fileInput.click(); }
  });
  el.fileInput.addEventListener('change', () => {
    handleFiles(el.fileInput.files);
    el.fileInput.value = '';
  });
  el.dropzone.addEventListener('dragover', (e) => { e.preventDefault(); el.dropzone.classList.add('drag-over'); });
  el.dropzone.addEventListener('dragleave', () => el.dropzone.classList.remove('drag-over'));
  el.dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    el.dropzone.classList.remove('drag-over');
    handleFiles(e.dataTransfer?.files);
  });

  // Clear All
  $('#btn-clear-all').addEventListener('click', () => {
    state.layers = [];
    state.selectedLayerId = null;
    state.bastingEnabled = false;
    state.colorSortApplied = false;
    state.trimJumpsApplied = false;
    recompileScene({ resetPlayback: true });
  });

  // Selected Layer Transform Controls
  el.inpLayerX.addEventListener('input', () => {
    const sel = getSelectedLayer();
    if (!sel) return;
    sel.x = Math.round((Number(el.inpLayerX.value) || 0) * 10);
    recompileScene({ resetPlayback: false });
  });
  el.inpLayerY.addEventListener('input', () => {
    const sel = getSelectedLayer();
    if (!sel) return;
    sel.y = Math.round((Number(el.inpLayerY.value) || 0) * 10);
    recompileScene({ resetPlayback: false });
  });
  el.inpLayerRot.addEventListener('input', () => {
    const sel = getSelectedLayer();
    if (!sel) return;
    sel.rotationDeg = Number(el.inpLayerRot.value) || 0;
    el.outLayerRot.textContent = `${sel.rotationDeg}°`;
    recompileScene({ resetPlayback: false });
  });
  el.inpLayerScale.addEventListener('input', () => {
    const sel = getSelectedLayer();
    if (!sel) return;
    const rawScale = (Number(el.inpLayerScale.value) || 100) / 100;
    sel.scale = Math.max(SAFE_SCALE_MIN, Math.min(SAFE_SCALE_MAX, rawScale));
    el.outLayerScale.textContent = `${Math.round(sel.scale * 100)}%`;
    recompileScene({ resetPlayback: false });
  });

  $('#btn-layer-center').addEventListener('click', () => {
    const sel = getSelectedLayer();
    if (!sel) return;
    sel.x = 0;
    sel.y = 0;
    recompileScene({ resetPlayback: false });
  });
  $('#btn-layer-flipx').addEventListener('click', () => {
    const sel = getSelectedLayer();
    if (!sel) return;
    sel.flipX = !sel.flipX;
    recompileScene({ resetPlayback: false });
  });
  $('#btn-layer-rot90').addEventListener('click', () => {
    const sel = getSelectedLayer();
    if (!sel) return;
    sel.rotationDeg = (((sel.rotationDeg || 0) + 90 + 180) % 360) - 180;
    recompileScene({ resetPlayback: false });
  });

  // Hoop & View Controls
  $$('[data-hoop]').forEach((btn) => btn.addEventListener('click', () => setHoop(btn.dataset.hoop, true)));
  $('#btn-toggle-3d').addEventListener('click', (e) => {
    state.show3D = !state.show3D;
    e.currentTarget.classList.toggle('active', state.show3D);
    e.currentTarget.setAttribute('aria-pressed', String(state.show3D));
    renderCanvas();
  });
  $('#btn-toggle-heatmap').addEventListener('click', (e) => {
    state.showHeatmap = !state.showHeatmap;
    e.currentTarget.classList.toggle('active', state.showHeatmap);
    e.currentTarget.setAttribute('aria-pressed', String(state.showHeatmap));
    el.heatmapLegend.hidden = !state.showHeatmap;
    renderCanvas();
  });
  $('#btn-toggle-jumps').addEventListener('click', (e) => {
    state.showJumps = !state.showJumps;
    e.currentTarget.classList.toggle('active', state.showJumps);
    e.currentTarget.setAttribute('aria-pressed', String(state.showJumps));
    renderCanvas();
  });
  $('#btn-zoom-in').addEventListener('click', () => { state.zoom = Math.min(2.2, state.zoom * 1.2); renderCanvas(); });
  $('#btn-zoom-out').addEventListener('click', () => { state.zoom = Math.max(0.08, state.zoom / 1.2); renderCanvas(); });
  $('#btn-zoom-fit').addEventListener('click', fitHoopToCanvas);

  // Playback Controls
  el.btnPlay.addEventListener('click', togglePlayback);
  el.playbackSlider.addEventListener('input', () => {
    stopPlayback();
    state.playbackIndex = Number(el.playbackSlider.value) || 0;
    el.playbackCounter.textContent = `${state.playbackIndex.toLocaleString('en-US')} / ${state.playbackTotal.toLocaleString('en-US')}`;
    renderCanvas();
  });
  el.playbackSpeed.addEventListener('change', () => {
    state.playbackSpeed = Number(el.playbackSpeed.value) || 4;
  });

  // Pro Tools
  el.btnColorSort.addEventListener('click', () => {
    if (!state.compiledDesign) return showToast('Load a design first.');
    state.colorSortApplied = true;
    recompileScene({ resetPlayback: false });
    if (state.lastColorSortReport) {
      showToast(`Color Sort saved ${state.lastColorSortReport.stopsSaved} thread stop(s) with overlap safety verified ✓`);
    }
  });

  el.inpTrimMm.addEventListener('input', () => {
    state.trimThresholdMm = Number(el.inpTrimMm.value) || 3;
    el.outTrimMm.textContent = `${state.trimThresholdMm.toFixed(1)} mm`;
  });
  el.btnTrimJumps.addEventListener('click', () => {
    if (!state.compiledDesign) return showToast('Load a design first.');
    state.trimJumpsApplied = true;
    recompileScene({ resetPlayback: false });
    if (state.lastTrimReport) {
      showToast(`Inserted ${state.lastTrimReport.trimsInserted} clean jump trim(s)`);
    }
  });

  el.inpBastingMargin.addEventListener('input', () => {
    state.bastingMarginMm = Number(el.inpBastingMargin.value) || 6;
    el.outBastingMargin.textContent = `${state.bastingMarginMm} mm`;
    if (state.bastingEnabled) recompileScene({ resetPlayback: false });
  });
  el.btnToggleBasting.addEventListener('click', () => {
    if (!state.compiledDesign) return showToast('Load a design first.');
    state.bastingEnabled = !state.bastingEnabled;
    recompileScene({ resetPlayback: false });
    showToast(state.bastingEnabled ? 'Added 1-Click Basting Box as Stop #1' : 'Removed Basting Box');
  });

  // Free PDF Thread Chart Export
  $('#btn-export-pdf').addEventListener('click', () => {
    if (!state.compiledDesign) return showToast('Load a design first to generate a thread chart.');
    const base = (el.exportFilename.value.trim() || 'stitchhoop-design').replace(/[^a-z0-9_-]+/gi, '-');
    const pdfBytes = generateThreadChartPDF(state.compiledDesign, {
      hoopId: state.hoopId,
      title: base,
    });
    downloadBytes(pdfBytes, `${base}-thread-chart.pdf`, 'application/pdf');
    showToast(`Downloaded ${base}-thread-chart.pdf (100% local, zero upload)`);
  });

  // Machine Format Exports (.PES / .DST / .JEF)
  $$('[data-export]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state.compiledDesign) return showToast('Load a design first before exporting.');
      const fmt = btn.dataset.export;
      const usage = projectUsesProFeatures();
      if (usage.pro && !state.license.valid) {
        openProModal(`Your project uses a Pro editing tool (${usage.reason}). Unlock with a $7 Weekend Pass or $19 Lifetime Key to export edited machine files — or export a single unmodified file free!`);
        return;
      }
      const bytes = writeEmbroidery(state.compiledDesign, fmt);
      const base = (el.exportFilename.value.trim() || 'stitchhoop-design').replace(/[^a-z0-9_-]+/gi, '-');
      downloadBytes(bytes, `${base}.${fmt.toLowerCase()}`, 'application/octet-stream');
      showToast(`Exported ${base}.${fmt.toLowerCase()} locally!`);
    });
  });

  // Responsive canvas observer
  const ro = new ResizeObserver(() => resizeCanvas());
  ro.observe(el.canvasWrap);
  resizeCanvas();

  // Ensure 4x4" is synchronously active from frame 0
  setHoop('4x4', false);

  // Restore license & boot cleanly with Botanical Heart (.PES) silently without obscuring toast
  restoreSavedLicense().then(() => {
    loadBundledSample('botanical-heart', { forceMerge: false, silent: true });
  });
}

initApp();
