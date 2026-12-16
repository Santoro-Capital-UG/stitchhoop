/**
 * StitchHoop Core Engine (`core.js`) — Zero-Dependency Universal ES Module
 * Runs identically in modern browsers (iPad Safari, Chromebook Chrome, Desktop) and Node.js.
 *
 * Coordinate System:
 *   Canonical internal units are integer 0.1 mm (10 units = 1 mm), +X right, +Y down.
 *   Binary encoders/decoders automatically handle Y-axis conventions for .DST (+Y up),
 *   .JEF (+Y up), and .PES/.PEC (+Y down).
 */

// ============================================================================
// 1. Machine Hoop Definitions & Authentic Thread Palettes
// ============================================================================

export const HOOPS = Object.freeze({
  '4x4': {
    id: '4x4',
    label: '4×4" (100×100 mm)',
    shortLabel: '4×4"',
    widthMm: 100,
    heightMm: 100,
    machines: 'Brother PE535 / SE600 / SE700 / Skitch PP1',
  },
  '5x7': {
    id: '5x7',
    label: '5×7" (130×180 mm)',
    shortLabel: '5×7"',
    widthMm: 130,
    heightMm: 180,
    machines: 'Brother PE800 / PE900 / SE1900 / Janome MC400E',
  },
  '6x10': {
    id: '6x10',
    label: '6×10" (160×260 mm)',
    shortLabel: '6×10"',
    widthMm: 160,
    heightMm: 260,
    machines: 'Brother NQ1600E / Innov-is / Baby Lock Flourish',
  },
});

export const SAFE_SCALE_MIN = 0.8;
export const SAFE_SCALE_MAX = 1.2;

/**
 * Standard 65-entry Brother PEC/PES thread palette (index 0..64).
 */
export const BROTHER_PEC_PALETTE = Object.freeze([
  { index: 0, code: '000', name: 'Unknown', hex: '#000000' },
  { index: 1, code: '405', name: 'Prussian Blue', hex: '#1A0A94' },
  { index: 2, code: '406', name: 'Blue', hex: '#0F75FF' },
  { index: 3, code: '517', name: 'Teal Green', hex: '#00934C' },
  { index: 4, code: '415', name: 'Cornflower Blue', hex: '#BABDFE' },
  { index: 5, code: '800', name: 'Red', hex: '#EC0000' },
  { index: 6, code: '810', name: 'Reddish Brown', hex: '#E4995A' },
  { index: 7, code: '614', name: 'Magenta', hex: '#CC48AB' },
  { index: 8, code: '607', name: 'Light Lilac', hex: '#FDC4FA' },
  { index: 9, code: '612', name: 'Lilac', hex: '#DD84CD' },
  { index: 10, code: '509', name: 'Mint Green', hex: '#6BD38A' },
  { index: 11, code: '205', name: 'Deep Gold', hex: '#E4A945' },
  { index: 12, code: '208', name: 'Orange', hex: '#FF421D' },
  { index: 13, code: '001', name: 'White', hex: '#FFFFFF' },
  { index: 14, code: '613', name: 'Violet', hex: '#AA7BE4' },
  { index: 15, code: '807', name: 'Deep Carmine', hex: '#9E1B32' },
  { index: 16, code: '330', name: 'Russet Brown', hex: '#7B3F22' },
  { index: 17, code: '005', name: 'Silver', hex: '#A9A9A9' },
  { index: 18, code: '017', name: 'Light Blue', hex: '#6EC8F5' },
  { index: 19, code: '507', name: 'Emerald Green', hex: '#008754' },
  { index: 20, code: '513', name: 'Forest Green', hex: '#266141' },
  { index: 21, code: '502', name: 'Mint', hex: '#9CE3B1' },
  { index: 22, code: '515', name: 'Moss Olive', hex: '#6A994E' },
  { index: 23, code: '202', name: 'Lemon Yellow', hex: '#F9E547' },
  { index: 24, code: '070', name: 'Warm Grey', hex: '#7A7A7A' },
  { index: 25, code: '323', name: 'Light Brown', hex: '#C68B59' },
  { index: 26, code: '085', name: 'Pink', hex: '#F48FB1' },
  { index: 27, code: '086', name: 'Deep Rose', hex: '#C2185B' },
  { index: 28, code: '804', name: 'Coral', hex: '#FF6B6B' },
  { index: 29, code: '800', name: 'Crimson Red', hex: '#E0243C' },
  { index: 30, code: '900', name: 'Black', hex: '#141414' },
  { index: 31, code: '010', name: 'Cream', hex: '#F5EEDC' },
  { index: 32, code: '420', name: 'Electric Blue', hex: '#0057D9' },
  { index: 33, code: '019', name: 'Sky Blue', hex: '#4BA3E3' },
  { index: 34, code: '620', name: 'Magenta Rose', hex: '#D81B60' },
  { index: 35, code: '519', name: 'Olive Green', hex: '#556B2F' },
  { index: 36, code: '307', name: 'Linen', hex: '#E6D3B3' },
  { index: 37, code: '339', name: 'Clay Brown', hex: '#8D5524' },
  { index: 38, code: '079', name: 'Salmon Pink', hex: '#FA8072' },
  { index: 39, code: '614', name: 'Purple', hex: '#6A1B9A' },
  { index: 40, code: '029', name: 'Turquoise', hex: '#00A8E8' },
  { index: 41, code: '405', name: 'Royal Blue', hex: '#1D3557' },
  { index: 42, code: '214', name: 'Deep Rose Pink', hex: '#E91E63' },
  { index: 43, code: '509', name: 'Leaf Green', hex: '#4CAF50' },
  { index: 44, code: '206', name: 'Harvest Gold', hex: '#DAA520' },
  { index: 45, code: '209', name: 'Tangerine', hex: '#FF7043' },
  { index: 46, code: '205', name: 'Warm Gold', hex: '#F0A500' },
  { index: 47, code: '337', name: 'Chocolate', hex: '#4E342E' },
  { index: 48, code: '007', name: 'Charcoal', hex: '#37474F' },
  { index: 49, code: '202', name: 'Butter Yellow', hex: '#FFF176' },
  { index: 50, code: '513', name: 'Hunter Green', hex: '#1B4332' },
  { index: 51, code: '415', name: 'Periwinkle', hex: '#7986CB' },
  { index: 52, code: '085', name: 'Blush Pink', hex: '#F8BBD0' },
  { index: 53, code: '800', name: 'Burgundy', hex: '#7F1D1D' },
  { index: 54, code: '029', name: 'Aqua', hex: '#26C6DA' },
  { index: 55, code: '208', name: 'Pumpkin', hex: '#EF6C00' },
  { index: 56, code: '612', name: 'Lavender', hex: '#B39DDB' },
  { index: 57, code: '502', name: 'Lime Green', hex: '#8BC34A' },
  { index: 58, code: '307', name: 'Sand', hex: '#D7CCC8' },
  { index: 59, code: '406', name: 'Cobalt', hex: '#283593' },
  { index: 60, code: '807', name: 'Berry', hex: '#AD1457' },
  { index: 61, code: '205', name: 'Amber', hex: '#FFB300' },
  { index: 62, code: '517', name: 'Jade', hex: '#00897B' },
  { index: 63, code: '070', name: 'Slate', hex: '#607D8B' },
  { index: 64, code: '001', name: 'Snow White', hex: '#FAFAFA' },
]);

/**
 * Standard Janome JEF thread palette (codes 1..78).
 */
export const JANOME_JEF_PALETTE = Object.freeze([
  { index: 0, code: '000', name: 'Unknown', hex: '#000000' },
  { index: 1, code: '002', name: 'Black', hex: '#141414' },
  { index: 2, code: '001', name: 'White', hex: '#FFFFFF' },
  { index: 3, code: '202', name: 'Sunflower', hex: '#F4D03F' },
  { index: 4, code: '203', name: 'Orange', hex: '#F39C12' },
  { index: 5, code: '204', name: 'Olive Green', hex: '#6E7F29' },
  { index: 6, code: '205', name: 'Green', hex: '#2E8B57' },
  { index: 7, code: '206', name: 'Sky Blue', hex: '#4BA3E3' },
  { index: 8, code: '207', name: 'Purple', hex: '#7D3C98' },
  { index: 9, code: '208', name: 'Pink', hex: '#F1948A' },
  { index: 10, code: '209', name: 'Crimson Red', hex: '#E0243C' },
  { index: 11, code: '210', name: 'Brown', hex: '#7E5109' },
  { index: 12, code: '211', name: 'Navy Blue', hex: '#1D3557' },
  { index: 13, code: '212', name: 'Gold', hex: '#D4AC0D' },
  { index: 14, code: '213', name: 'Dark Brown', hex: '#4E342E' },
  { index: 15, code: '214', name: 'Pale Yellow', hex: '#F9E79F' },
  { index: 16, code: '215', name: 'Pale Pink', hex: '#FADBD8' },
  { index: 17, code: '216', name: 'Peach', hex: '#F5B7B1' },
  { index: 18, code: '217', name: 'Beige', hex: '#E6D3B3' },
  { index: 19, code: '218', name: 'Coral', hex: '#FF6B6B' },
  { index: 20, code: '219', name: 'Aqua', hex: '#00A8E8' },
  { index: 21, code: '220', name: 'Teal', hex: '#008080' },
  { index: 22, code: '221', name: 'Royal Blue', hex: '#2452A4' },
  { index: 23, code: '222', name: 'Violet', hex: '#8E44AD' },
  { index: 24, code: '223', name: 'Magenta', hex: '#C2185B' },
  { index: 25, code: '224', name: 'Silver Grey', hex: '#A9A9A9' },
  { index: 26, code: '225', name: 'Charcoal', hex: '#37474F' },
  { index: 27, code: '226', name: 'Mint', hex: '#82E0AA' },
  { index: 28, code: '227', name: 'Lime', hex: '#8BC34A' },
  { index: 29, code: '228', name: 'Forest Pine', hex: '#266141' },
  { index: 30, code: '229', name: 'Olive Mint', hex: '#6A994E' },
  { index: 31, code: '230', name: 'Emerald', hex: '#008754' },
  { index: 32, code: '231', name: 'Jade', hex: '#00897B' },
  { index: 33, code: '232', name: 'Turquoise', hex: '#26C6DA' },
  { index: 34, code: '233', name: 'Periwinkle', hex: '#7986CB' },
  { index: 35, code: '234', name: 'Cobalt', hex: '#1A237E' },
  { index: 36, code: '235', name: 'Lavender', hex: '#B39DDB' },
  { index: 37, code: '236', name: 'Plum', hex: '#6A1B9A' },
  { index: 38, code: '237', name: 'Deep Ruby', hex: '#9E1B32' },
  { index: 39, code: '238', name: 'Rose', hex: '#E91E63' },
  { index: 40, code: '239', name: 'Blush', hex: '#F8BBD0' },
  { index: 41, code: '240', name: 'Salmon', hex: '#FA8072' },
  { index: 42, code: '241', name: 'Tangerine', hex: '#FF7043' },
  { index: 43, code: '242', name: 'Pumpkin', hex: '#EF6C00' },
  { index: 44, code: '243', name: 'Amber', hex: '#FFB300' },
  { index: 45, code: '244', name: 'Warm Gold', hex: '#F0A500' },
  { index: 46, code: '245', name: 'Lemon', hex: '#FFF176' },
  { index: 47, code: '246', name: 'Cream', hex: '#F5EEDC' },
  { index: 48, code: '247', name: 'Sand', hex: '#D7CCC8' },
  { index: 49, code: '248', name: 'Caramel', hex: '#C68B59' },
  { index: 50, code: '249', name: 'Russet', hex: '#8D5524' },
  { index: 51, code: '250', name: 'Burgundy', hex: '#7F1D1D' },
  { index: 52, code: '251', name: 'Slate', hex: '#607D8B' },
  { index: 53, code: '252', name: 'Warm Grey', hex: '#7A7A7A' },
  { index: 54, code: '253', name: 'Hunter Green', hex: '#1B4332' },
]);

export const DST_DEFAULT_PALETTE = Object.freeze([
  { code: '405', name: 'Varsity Navy', hex: '#1D3557', brand: 'Standard' },
  { code: '205', name: 'Varsity Gold', hex: '#E9A03B', brand: 'Standard' },
  { code: '800', name: 'Crimson Trim', hex: '#C1121F', brand: 'Standard' },
  { code: '513', name: 'Forest Pine', hex: '#266141', brand: 'Standard' },
  { code: '029', name: 'Studio Cyan', hex: '#00A8E8', brand: 'Standard' },
  { code: '614', name: 'Royal Plum', hex: '#7B2CBF', brand: 'Standard' },
  { code: '208', name: 'Sunset Coral', hex: '#F46036', brand: 'Standard' },
  { code: '515', name: 'Olive Mint', hex: '#6A994E', brand: 'Standard' },
  { code: '086', name: 'Berry Rose', hex: '#C2185B', brand: 'Standard' },
  { code: '900', name: 'Jet Black', hex: '#18181B', brand: 'Standard' },
]);

export function parseHex(hex) {
  const clean = String(hex || '#1D3557').replace('#', '').trim();
  const full = clean.length === 3
    ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
    : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [29, 53, 87];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function normalizeHex(hex) {
  const [r, g, b] = parseHex(hex);
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function colorDistance(hexA, hexB) {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(2 * dr * dr + 4 * dg * dg + 3 * db * db) / 3;
}

export function closestPaletteEntry(hex, palette) {
  let best = palette[1] || palette[0];
  let bestDist = Infinity;
  for (let i = 1; i < palette.length; i++) {
    const d = colorDistance(hex, palette[i].hex);
    if (d < bestDist) {
      bestDist = d;
      best = palette[i];
    }
  }
  return best;
}

// ============================================================================
// 2. Binary Format Detection & Readers / Writers (.DST, .PES, .JEF)
// ============================================================================

function toUint8Array(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  throw new TypeError('Expected Uint8Array or ArrayBuffer');
}

function asciiStr(bytes, start, len) {
  let s = '';
  const end = Math.min(bytes.length, start + len);
  for (let i = start; i < end; i++) {
    const c = bytes[i];
    if (c === 0) break;
    s += String.fromCharCode(c);
  }
  return s;
}

export function detectFormat(input, filename = '') {
  const bytes = toUint8Array(input);
  const ext = (filename.split('.').pop() || '').toUpperCase();
  if (bytes.length >= 8) {
    const magic = asciiStr(bytes, 0, 4);
    if (magic === '#PES' || magic === '#PEC') return 'PES';
  }
  if (bytes.length >= 515 && asciiStr(bytes, 0, 3) === 'LA:') {
    return 'DST';
  }
  if (bytes.length >= 120) {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const stitchOffset = dv.getInt32(0, true);
    const colorCount = dv.getInt32(24, true);
    if (colorCount >= 1 && colorCount <= 256 && stitchOffset === 116 + colorCount * 8 && stitchOffset < bytes.length) {
      return 'JEF';
    }
  }
  if (ext === 'PES' || ext === 'PEC') return 'PES';
  if (ext === 'DST') return 'DST';
  if (ext === 'JEF') return 'JEF';
  return 'UNKNOWN';
}

// ---------------------------------------------------------------------------
// 2A. Tajima .DST Reader & Writer
// ---------------------------------------------------------------------------

function encodeDstTriplet(dx, dyUp, flagByte) {
  let b0 = 0;
  let b1 = 0;
  let b2 = flagByte | 0x03;

  let x = dx;
  if (x > 40) { b2 |= 0x04; x -= 81; } else if (x < -40) { b2 |= 0x08; x += 81; }
  if (x > 13) { b1 |= 0x04; x -= 27; } else if (x < -13) { b1 |= 0x08; x += 27; }
  if (x > 4)  { b0 |= 0x04; x -= 9;  } else if (x < -4)  { b0 |= 0x08; x += 9;  }
  if (x > 1)  { b1 |= 0x01; x -= 3;  } else if (x < -1)  { b1 |= 0x02; x += 3;  }
  if (x > 0)  { b0 |= 0x01; x -= 1;  } else if (x < 0)   { b0 |= 0x02; x += 1;  }

  let y = dyUp;
  if (y > 40) { b2 |= 0x20; y -= 81; } else if (y < -40) { b2 |= 0x10; y += 81; }
  if (y > 13) { b1 |= 0x20; y -= 27; } else if (y < -13) { b1 |= 0x10; y += 27; }
  if (y > 4)  { b0 |= 0x20; y -= 9;  } else if (y < -4)  { b0 |= 0x10; y += 9;  }
  if (y > 1)  { b1 |= 0x80; y -= 3;  } else if (y < -1)  { b1 |= 0x40; y += 3;  }
  if (y > 0)  { b0 |= 0x80; y -= 1;  } else if (y < 0)   { b0 |= 0x40; y += 1;  }

  return [b0, b1, b2];
}

function decodeDstTriplet(b0, b1, b2) {
  let dx = 0;
  let dyUp = 0;

  if (b0 & 0x01) dx += 1;
  if (b0 & 0x02) dx -= 1;
  if (b0 & 0x04) dx += 9;
  if (b0 & 0x08) dx -= 9;
  if (b0 & 0x10) dyUp -= 9;
  if (b0 & 0x20) dyUp += 9;
  if (b0 & 0x40) dyUp -= 1;
  if (b0 & 0x80) dyUp += 1;

  if (b1 & 0x01) dx += 3;
  if (b1 & 0x02) dx -= 3;
  if (b1 & 0x04) dx += 27;
  if (b1 & 0x08) dx -= 27;
  if (b1 & 0x10) dyUp -= 27;
  if (b1 & 0x20) dyUp += 27;
  if (b1 & 0x40) dyUp -= 3;
  if (b1 & 0x80) dyUp += 3;

  if (b2 & 0x04) dx += 81;
  if (b2 & 0x08) dx -= 81;
  if (b2 & 0x10) dyUp -= 81;
  if (b2 & 0x20) dyUp += 81;

  return { dx, dy: -dyUp }; // invert dyUp -> +Y down screen coords
}

export function readDST(input, fallbackName = 'DST Design') {
  const bytes = toUint8Array(input);
  if (bytes.length < 515) {
    throw new Error('Invalid .DST file: shorter than 512-byte header + stitch data');
  }
  const headerStr = asciiStr(bytes, 0, 512);
  const labelMatch = headerStr.match(/LA:([^\r\n\x1a]{1,16})/);
  const name = (labelMatch ? labelMatch[1].trim() : '') || fallbackName;

  const stitches = [];
  let cx = 0;
  let cy = 0;
  let colorBlocks = 1;

  for (let pos = 512; pos + 2 < bytes.length; pos += 3) {
    const b0 = bytes[pos];
    const b1 = bytes[pos + 1];
    const b2 = bytes[pos + 2];

    if (b2 === 0xF3 || (b0 === 0x00 && b1 === 0x00 && b2 === 0xF3)) {
      stitches.push({ x: cx, y: cy, cmd: 'END' });
      break;
    }
    const { dx, dy } = decodeDstTriplet(b0, b1, b2);
    cx += dx;
    cy += dy;

    if ((b2 & 0xC3) === 0xC3) {
      stitches.push({ x: cx, y: cy, cmd: 'COLOR' });
      colorBlocks++;
    } else if ((b2 & 0x83) === 0x83) {
      stitches.push({ x: cx, y: cy, cmd: 'JUMP' });
    } else {
      stitches.push({ x: cx, y: cy, cmd: 'STITCH' });
    }
  }

  if (!stitches.length || stitches[stitches.length - 1].cmd !== 'END') {
    stitches.push({ x: cx, y: cy, cmd: 'END' });
  }

  const colors = [];
  for (let i = 0; i < colorBlocks; i++) {
    const p = DST_DEFAULT_PALETTE[i % DST_DEFAULT_PALETTE.length];
    colors.push({ hex: p.hex, name: p.name, code: p.code, brand: 'Tajima/Std' });
  }

  return {
    name,
    sourceFormat: 'DST',
    colors,
    stitches,
  };
}

export function writeDST(design) {
  const bounds = computeBounds(design);
  const stitches = design.stitches || [];
  const body = [];
  let cx = 0;
  let cy = 0;
  let recordCount = 0;
  let colorChanges = 0;

  function emitMove(tx, ty, isJump) {
    tx = Math.round(tx);
    ty = Math.round(ty);
    let remX = tx - cx;
    let remY = ty - cy;
    if (remX === 0 && remY === 0 && !isJump) {
      body.push(...encodeDstTriplet(0, 0, 0x00));
      recordCount++;
      return;
    }
    while (Math.abs(remX) > 121 || Math.abs(remY) > 121) {
      const sx = Math.max(-121, Math.min(121, remX));
      const sy = Math.max(-121, Math.min(121, remY));
      body.push(...encodeDstTriplet(sx, -sy, 0x80));
      cx += sx;
      cy += sy;
      remX = tx - cx;
      remY = ty - cy;
      recordCount++;
    }
    body.push(...encodeDstTriplet(remX, -remY, isJump ? 0x80 : 0x00));
    cx = tx;
    cy = ty;
    recordCount++;
  }

  for (const s of stitches) {
    if (s.cmd === 'STITCH') {
      emitMove(s.x, s.y, false);
    } else if (s.cmd === 'JUMP') {
      emitMove(s.x, s.y, true);
    } else if (s.cmd === 'TRIM') {
      // Standard Tajima trim sequence: zero-delta triple jump before moving
      body.push(0x00, 0x00, 0x83, 0x00, 0x00, 0x83, 0x00, 0x00, 0x83);
      recordCount += 3;
      if (Math.round(s.x) !== cx || Math.round(s.y) !== cy) {
        emitMove(s.x, s.y, true);
      }
    } else if (s.cmd === 'COLOR') {
      body.push(0x00, 0x00, 0xC3);
      recordCount++;
      colorChanges++;
    } else if (s.cmd === 'END') {
      body.push(0x00, 0x00, 0xF3);
    }
  }

  if (body.length < 3 || body[body.length - 1] !== 0xF3) {
    body.push(0x00, 0x00, 0xF3);
  }

  const cleanLabel = String(design.name || 'STITCHHOOP')
    .replace(/[^\x20-\x7E]/g, ' ')
    .toUpperCase()
    .slice(0, 16)
    .padEnd(16, ' ');

  const padNum = (v, len) => String(Math.max(0, Math.round(v))).padStart(len, ' ');
  const axSign = cx >= 0 ? '+' : '-';
  const ayUp = -cy;
  const aySign = ayUp >= 0 ? '+' : '-';

  const hdrText =
    `LA:${cleanLabel}\r` +
    `ST:${padNum(recordCount, 7)}\r` +
    `CO:${padNum(colorChanges, 3)}\r` +
    `+X:${padNum(Math.max(0, bounds.maxX), 5)}\r` +
    `-X:${padNum(Math.max(0, -bounds.minX), 5)}\r` +
    `+Y:${padNum(Math.max(0, -bounds.minY), 5)}\r` +
    `-Y:${padNum(Math.max(0, bounds.maxY), 5)}\r` +
    `AX:${axSign}${String(Math.abs(cx)).padStart(5, '0')}\r` +
    `AY:${aySign}${String(Math.abs(ayUp)).padStart(5, '0')}\r` +
    `MX:+00000\r` +
    `MY:+00000\r` +
    `PD:******\r`;

  const out = new Uint8Array(512 + body.length);
  for (let i = 0; i < hdrText.length; i++) out[i] = hdrText.charCodeAt(i);
  out[hdrText.length] = 0x1A;
  for (let i = hdrText.length + 1; i < 512; i++) out[i] = 0x20;
  out.set(body, 512);
  return out;
}

// ---------------------------------------------------------------------------
// 2B. Brother .PES (v1..v6 via PEC block) Reader & Conservative PES v1 Writer
// ---------------------------------------------------------------------------

function encodePecCoord(val, longFlag = 0) {
  if (longFlag === 0 && val >= -63 && val <= 63) {
    return [val < 0 ? ((val + 128) & 0x7F) : (val & 0x7F)];
  }
  const u12 = val & 0x0FFF;
  const b0 = 0x80 | longFlag | ((u12 >> 8) & 0x0F);
  const b1 = u12 & 0xFF;
  return [b0, b1];
}

function renderPecBitmap(points, minX, minY, width, height) {
  const buf = new Uint8Array(228); // 6 bytes/row * 38 rows = 48x38 monochrome
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  for (const pt of points) {
    const px = Math.round(((pt.x - minX) / w) * 43) + 2;
    const py = Math.round(((pt.y - minY) / h) * 33) + 2;
    if (px >= 0 && px < 48 && py >= 0 && py < 38) {
      buf[py * 6 + (px >> 3)] |= 1 << (px & 7);
    }
  }
  return buf;
}

export function readPES(input, fallbackName = 'PES Design') {
  const bytes = toUint8Array(input);
  if (bytes.length < 540) {
    throw new Error('Invalid .PES/.PEC file: file too short');
  }
  const magic = asciiStr(bytes, 0, 4);
  let pecStart = 0;
  if (magic === '#PES') {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    pecStart = dv.getUint32(8, true);
  } else if (magic === '#PEC') {
    pecStart = 8;
  } else {
    throw new Error(`Invalid .PES header signature: "${magic}"`);
  }

  if (pecStart + 532 >= bytes.length) {
    throw new Error('Invalid .PES file: PEC section offset out of bounds');
  }

  const labelRaw = asciiStr(bytes, pecStart, 19);
  const name = (labelRaw.startsWith('LA:') ? labelRaw.slice(3).trim() : labelRaw.trim()) || fallbackName;

  const colorCountMinusOne = bytes[pecStart + 48];
  const colorCount = colorCountMinusOne === 0xFF ? 1 : colorCountMinusOne + 1;
  const colors = [];
  for (let i = 0; i < colorCount; i++) {
    const idx = bytes[pecStart + 49 + i] || 1;
    const entry = BROTHER_PEC_PALETTE[idx] || BROTHER_PEC_PALETTE[(idx % 64) + 1] || BROTHER_PEC_PALETTE[1];
    colors.push({
      hex: entry.hex,
      name: entry.name,
      code: entry.code,
      brand: 'Brother',
      pecIndex: entry.index,
    });
  }

  const stitches = [];
  let pos = pecStart + 532;
  let cx = 0;
  let cy = 0;

  while (pos < bytes.length) {
    const val1 = bytes[pos++];
    if (val1 === 0xFF) {
      stitches.push({ x: cx, y: cy, cmd: 'END' });
      break;
    }
    if (val1 === 0xFE && pos < bytes.length && bytes[pos] === 0xB0) {
      pos += 2; // skip 0xB0 and toggle byte (0x02/0x01)
      stitches.push({ x: cx, y: cy, cmd: 'COLOR' });
      continue;
    }

    let isJump = false;
    let isTrim = false;
    let dx = 0;

    if (val1 & 0x80) {
      if (pos >= bytes.length) break;
      const val2 = bytes[pos++];
      if (val1 & 0x20) isTrim = true;
      else if (val1 & 0x10) isJump = true;
      let v = ((val1 & 0x0F) << 8) | val2;
      if (v & 0x0800) v -= 0x1000;
      dx = v;
    } else {
      dx = val1 >= 0x40 ? val1 - 128 : val1;
    }

    if (pos >= bytes.length) break;
    const val3 = bytes[pos++];
    let dy = 0;
    if (val3 & 0x80) {
      if (pos >= bytes.length) break;
      const val4 = bytes[pos++];
      if (val3 & 0x20) isTrim = true;
      else if (val3 & 0x10) isJump = true;
      let v = ((val3 & 0x0F) << 8) | val4;
      if (v & 0x0800) v -= 0x1000;
      dy = v;
    } else {
      dy = val3 >= 0x40 ? val3 - 128 : val3;
    }

    cx += dx;
    cy += dy;
    stitches.push({ x: cx, y: cy, cmd: isTrim ? 'TRIM' : (isJump ? 'JUMP' : 'STITCH') });
  }

  if (!stitches.length || stitches[stitches.length - 1].cmd !== 'END') {
    stitches.push({ x: cx, y: cy, cmd: 'END' });
  }

  // Ensure colors array covers actual color stops
  const actualBlocks = stitches.filter((s) => s.cmd === 'COLOR').length + 1;
  while (colors.length < actualBlocks) {
    const fallback = BROTHER_PEC_PALETTE[(colors.length % 63) + 1];
    colors.push({ hex: fallback.hex, name: fallback.name, code: fallback.code, brand: 'Brother', pecIndex: fallback.index });
  }

  return {
    name,
    sourceFormat: 'PES',
    colors,
    stitches,
  };
}

export function writePES(design) {
  const blocks = extractColorBlocks(design);
  const bounds = computeBounds(design);
  const width = Math.max(1, Math.round(bounds.maxX - bounds.minX));
  const height = Math.max(1, Math.round(bounds.maxY - bounds.minY));

  const pecStitches = [];
  let cx = 0;
  let cy = 0;
  let toggle = 0x02;

  function emitPecMove(tx, ty, flag) {
    tx = Math.round(tx);
    ty = Math.round(ty);
    let remX = tx - cx;
    let remY = ty - cy;
    while (Math.abs(remX) > 2047 || Math.abs(remY) > 2047) {
      const sx = Math.max(-2047, Math.min(2047, remX));
      const sy = Math.max(-2047, Math.min(2047, remY));
      pecStitches.push(...encodePecCoord(sx, 0x10));
      pecStitches.push(...encodePecCoord(sy, 0x10));
      cx += sx;
      cy += sy;
      remX = tx - cx;
      remY = ty - cy;
    }
    pecStitches.push(...encodePecCoord(remX, flag));
    pecStitches.push(...encodePecCoord(remY, flag));
    cx = tx;
    cy = ty;
  }

  for (const s of (design.stitches || [])) {
    if (s.cmd === 'STITCH') {
      emitPecMove(s.x, s.y, 0x00);
    } else if (s.cmd === 'JUMP') {
      emitPecMove(s.x, s.y, 0x10);
    } else if (s.cmd === 'TRIM') {
      emitPecMove(s.x, s.y, 0x20);
    } else if (s.cmd === 'COLOR') {
      pecStitches.push(0xFE, 0xB0, toggle);
      toggle = toggle === 0x02 ? 0x01 : 0x02;
    } else if (s.cmd === 'END') {
      pecStitches.push(0xFF);
    }
  }
  if (!pecStitches.length || pecStitches[pecStitches.length - 1] !== 0xFF) {
    pecStitches.push(0xFF);
  }

  // Conservative PES v1 Header (22 bytes, pecStart = 22)
  const pesHeader = new Uint8Array(22);
  const sig = '#PES0001';
  for (let i = 0; i < 8; i++) pesHeader[i] = sig.charCodeAt(i);
  const phv = new DataView(pesHeader.buffer);
  phv.setUint32(8, 22, true);
  phv.setUint16(12, width <= 1000 && height <= 1000 ? 0 : 1, true);
  phv.setUint16(14, 1, true);
  phv.setUint16(16, 0, true);
  phv.setUint16(18, 0xFFFF, true);
  phv.setUint16(20, 0x0000, true);

  // PEC Header Section 1 (512 bytes)
  const pecHdr = new Uint8Array(512);
  pecHdr.fill(0x20);
  const cleanLabel = String(design.name || 'STITCHHOOP')
    .replace(/[^\x20-\x7E]/g, ' ')
    .toUpperCase()
    .slice(0, 16)
    .padEnd(16, ' ');
  pecHdr[0] = 0x4C; // L
  pecHdr[1] = 0x41; // A
  pecHdr[2] = 0x3A; // :
  for (let i = 0; i < 16; i++) pecHdr[3 + i] = cleanLabel.charCodeAt(i);
  pecHdr[19] = 0x0D;
  pecHdr[32] = 0xFF;
  pecHdr[33] = 0x00;
  pecHdr[34] = 0x06;
  pecHdr[35] = 0x26;
  pecHdr[40] = 0x64;
  pecHdr[42] = 0x00;
  pecHdr[44] = 0x00;

  const colorList = blocks.length ? blocks.map((b) => b.color) : (design.colors?.length ? design.colors : [BROTHER_PEC_PALETTE[1]]);
  const colorCount = Math.min(colorList.length, 255);
  pecHdr[48] = (colorCount - 1) & 0xFF;
  for (let i = 0; i < colorCount; i++) {
    const c = colorList[i];
    const pecIdx = typeof c.pecIndex === 'number' && c.pecIndex >= 1 && c.pecIndex <= 64
      ? c.pecIndex
      : closestPaletteEntry(c.hex, BROTHER_PEC_PALETTE).index;
    pecHdr[49 + i] = pecIdx;
  }

  // PEC Header Section 2 (20 bytes)
  const sec2 = new Uint8Array(20);
  const graphicOffset = pecStitches.length + 18;
  sec2[0] = 0x00;
  sec2[1] = 0x00;
  sec2[2] = graphicOffset & 0xFF;
  sec2[3] = (graphicOffset >> 8) & 0xFF;
  sec2[4] = (graphicOffset >> 16) & 0xFF;
  sec2[5] = 0x31;
  sec2[6] = 0xFF;
  sec2[7] = 0xF0;
  const s2v = new DataView(sec2.buffer);
  s2v.setUint16(8, width & 0xFFFF, true);
  s2v.setUint16(10, height & 0xFFFF, true);
  s2v.setUint16(12, 0x01E0, true);
  s2v.setUint16(14, 0x01B0, true);
  s2v.setUint16(16, 0x9000 | ((-Math.round(bounds.minX)) & 0x0FFF), false);
  s2v.setUint16(18, 0x9000 | ((-Math.round(bounds.minY)) & 0x0FFF), false);

  // PEC Preview Bitmaps: 1 composite + 1 per color block
  const allPts = (design.stitches || []).filter((s) => s.cmd === 'STITCH');
  const bitmaps = [renderPecBitmap(allPts, bounds.minX, bounds.minY, width, height)];
  for (let i = 0; i < colorCount; i++) {
    const bPts = blocks[i] ? blocks[i].stitches.filter((s) => s.cmd === 'STITCH') : [];
    bitmaps.push(renderPecBitmap(bPts, bounds.minX, bounds.minY, width, height));
  }

  const totalLen = pesHeader.length + pecHdr.length + sec2.length + pecStitches.length + bitmaps.length * 228;
  const out = new Uint8Array(totalLen);
  let off = 0;
  out.set(pesHeader, off); off += pesHeader.length;
  out.set(pecHdr, off); off += pecHdr.length;
  out.set(sec2, off); off += sec2.length;
  out.set(pecStitches, off); off += pecStitches.length;
  for (const bmp of bitmaps) {
    out.set(bmp, off);
    off += 228;
  }
  return out;
}

// ---------------------------------------------------------------------------
// 2C. Janome .JEF Reader & Writer
// ---------------------------------------------------------------------------

export function readJEF(input, fallbackName = 'JEF Design') {
  const bytes = toUint8Array(input);
  if (bytes.length < 126) {
    throw new Error('Invalid .JEF file: shorter than 116-byte header');
  }
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const stitchOffset = dv.getInt32(0, true);
  const colorCount = dv.getInt32(24, true);

  if (stitchOffset < 116 || stitchOffset >= bytes.length || colorCount < 1 || colorCount > 512) {
    throw new Error(`Invalid .JEF header (stitchOffset=${stitchOffset}, colorCount=${colorCount})`);
  }

  const colors = [];
  for (let i = 0; i < colorCount; i++) {
    const codeIdx = dv.getInt32(116 + i * 4, true);
    const entry = JANOME_JEF_PALETTE[codeIdx] || JANOME_JEF_PALETTE[(Math.abs(codeIdx) % (JANOME_JEF_PALETTE.length - 1)) + 1];
    colors.push({
      hex: entry.hex,
      name: entry.name,
      code: entry.code,
      brand: 'Janome',
      jefIndex: entry.index,
    });
  }

  const stitches = [];
  let cx = 0;
  let cy = 0;
  let pos = stitchOffset;

  while (pos + 1 < bytes.length) {
    const b0 = bytes[pos++];
    const b1 = bytes[pos++];
    if (b0 === 0x80) {
      if (b1 === 0x10) {
        stitches.push({ x: cx, y: cy, cmd: 'END' });
        break;
      }
      if (b1 === 0x01) {
        // Color change (consumes trailing 2 zero/move bytes)
        if (pos + 1 < bytes.length) pos += 2;
        stitches.push({ x: cx, y: cy, cmd: 'COLOR' });
        continue;
      }
      if (b1 === 0x02 || b1 === 0x04) {
        if (pos + 1 >= bytes.length) break;
        const jx = (bytes[pos] << 24) >> 24;
        const jyUp = (bytes[pos + 1] << 24) >> 24;
        pos += 2;
        cx += jx;
        cy -= jyUp;
        stitches.push({ x: cx, y: cy, cmd: b1 === 0x04 ? 'TRIM' : 'JUMP' });
        continue;
      }
      continue;
    }

    const dx = (b0 << 24) >> 24;
    const dyUp = (b1 << 24) >> 24;
    cx += dx;
    cy -= dyUp;
    stitches.push({ x: cx, y: cy, cmd: 'STITCH' });
  }

  if (!stitches.length || stitches[stitches.length - 1].cmd !== 'END') {
    stitches.push({ x: cx, y: cy, cmd: 'END' });
  }

  const actualBlocks = stitches.filter((s) => s.cmd === 'COLOR').length + 1;
  while (colors.length < actualBlocks) {
    const fallback = JANOME_JEF_PALETTE[(colors.length % (JANOME_JEF_PALETTE.length - 1)) + 1];
    colors.push({ hex: fallback.hex, name: fallback.name, code: fallback.code, brand: 'Janome', jefIndex: fallback.index });
  }

  return {
    name: fallbackName,
    sourceFormat: 'JEF',
    colors,
    stitches,
  };
}

export function writeJEF(design) {
  const blocks = extractColorBlocks(design);
  const bounds = computeBounds(design);
  const colorList = blocks.length ? blocks.map((b) => b.color) : (design.colors?.length ? design.colors : [JANOME_JEF_PALETTE[12]]);
  const colorCount = colorList.length;

  const body = [];
  let cx = 0;
  let cy = 0;

  const toByte = (v) => v & 0xFF;

  function emitJefMove(tx, ty, mode) {
    // mode: 'STITCH' | 'JUMP' | 'TRIM'
    tx = Math.round(tx);
    ty = Math.round(ty);
    let remX = tx - cx;
    let remY = ty - cy;
    while (Math.abs(remX) > 127 || Math.abs(remY) > 127) {
      const sx = Math.max(-127, Math.min(127, remX));
      const sy = Math.max(-127, Math.min(127, remY));
      body.push(0x80, 0x02, toByte(sx), toByte(-sy));
      cx += sx;
      cy += sy;
      remX = tx - cx;
      remY = ty - cy;
    }
    if (mode === 'JUMP' || mode === 'TRIM') {
      body.push(0x80, 0x02, toByte(remX), toByte(-remY));
    } else {
      body.push(toByte(remX), toByte(-remY));
    }
    cx = tx;
    cy = ty;
  }

  for (const s of (design.stitches || [])) {
    if (s.cmd === 'STITCH') {
      emitJefMove(s.x, s.y, 'STITCH');
    } else if (s.cmd === 'JUMP') {
      emitJefMove(s.x, s.y, 'JUMP');
    } else if (s.cmd === 'TRIM') {
      emitJefMove(s.x, s.y, 'TRIM');
    } else if (s.cmd === 'COLOR') {
      body.push(0x80, 0x01, 0x00, 0x00);
    } else if (s.cmd === 'END') {
      body.push(0x80, 0x10);
    }
  }
  if (body.length < 2 || body[body.length - 2] !== 0x80 || body[body.length - 1] !== 0x10) {
    body.push(0x80, 0x10);
  }

  const stitchOffset = 116 + colorCount * 8;
  const pointCount = body.length >> 1;
  const leftE = Math.max(0, Math.round(-bounds.minX));
  const topE = Math.max(0, Math.round(-bounds.minY));
  const rightE = Math.max(0, Math.round(bounds.maxX));
  const bottomE = Math.max(0, Math.round(bounds.maxY));
  const width = bounds.maxX - bounds.minX;
  const height = bounds.maxY - bounds.minY;

  let hoopCode = 4;
  if (width <= 500 && height <= 500) hoopCode = 1;
  else if (width <= 1100 && height <= 1260) hoopCode = 0;
  else if (width <= 1400 && height <= 2000) hoopCode = 2;

  const out = new Uint8Array(stitchOffset + body.length);
  const dv = new DataView(out.buffer);
  dv.setInt32(0, stitchOffset, true);
  dv.setInt32(4, 20, true);

  const dateStr = '20261201';
  const timeStr = '12000000';
  for (let i = 0; i < 8; i++) out[8 + i] = dateStr.charCodeAt(i);
  for (let i = 0; i < 8; i++) out[16 + i] = timeStr.charCodeAt(i);

  dv.setInt32(24, colorCount, true);
  dv.setInt32(28, pointCount, true);
  dv.setInt32(32, hoopCode, true);

  dv.setInt32(36, leftE, true);
  dv.setInt32(40, topE, true);
  dv.setInt32(44, rightE, true);
  dv.setInt32(48, bottomE, true);

  const hoopHalves = [[550, 550], [250, 250], [700, 1000], [1000, 1000]];
  let hOff = 52;
  for (const [hw, hh] of hoopHalves) {
    if (leftE <= hw && rightE <= hw && topE <= hh && bottomE <= hh) {
      dv.setInt32(hOff, hw - leftE, true);
      dv.setInt32(hOff + 4, hh - topE, true);
      dv.setInt32(hOff + 8, hw - rightE, true);
      dv.setInt32(hOff + 12, hh - bottomE, true);
    } else {
      dv.setInt32(hOff, -1, true);
      dv.setInt32(hOff + 4, -1, true);
      dv.setInt32(hOff + 8, -1, true);
      dv.setInt32(hOff + 12, -1, true);
    }
    hOff += 16;
  }

  for (let i = 0; i < colorCount; i++) {
    const c = colorList[i];
    const jefIdx = typeof c.jefIndex === 'number' && c.jefIndex >= 1 && c.jefIndex < JANOME_JEF_PALETTE.length
      ? c.jefIndex
      : closestPaletteEntry(c.hex, JANOME_JEF_PALETTE).index;
    dv.setInt32(116 + i * 4, jefIdx, true);
  }
  for (let i = 0; i < colorCount; i++) {
    dv.setInt32(116 + colorCount * 4 + i * 4, 0x0000000D, true);
  }
  out.set(body, stitchOffset);
  return out;
}

export function readEmbroidery(input, filename = '') {
  const bytes = toUint8Array(input);
  const fmt = detectFormat(bytes, filename);
  const baseName = (filename || 'Design').replace(/\.[^.]+$/, '') || 'Design';
  if (fmt === 'PES') return readPES(bytes, baseName);
  if (fmt === 'DST') return readDST(bytes, baseName);
  if (fmt === 'JEF') return readJEF(bytes, baseName);
  throw new Error(`Unsupported embroidery format "${filename || 'binary'}". Supported formats: .PES, .DST, .JEF`);
}

export function writeEmbroidery(design, format) {
  const fmt = String(format || 'PES').toUpperCase().replace(/^\./, '');
  if (fmt === 'PES') return writePES(design);
  if (fmt === 'DST') return writeDST(design);
  if (fmt === 'JEF') return writeJEF(design);
  throw new Error(`Unsupported export format: ${format}`);
}

// ============================================================================
// 3. Canonical Design Geometry, Color Blocks & Metrics
// ============================================================================

export function computeBounds(design) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const stitches = design?.stitches || [];
  for (const s of stitches) {
    if (s.cmd !== 'STITCH') continue;
    if (s.x < minX) minX = s.x;
    if (s.y < minY) minY = s.y;
    if (s.x > maxX) maxX = s.x;
    if (s.y > maxY) maxY = s.y;
  }
  if (!Number.isFinite(minX)) {
    return {
      minX: 0, minY: 0, maxX: 0, maxY: 0,
      width: 0, height: 0, widthMm: 0, heightMm: 0,
      centerX: 0, centerY: 0,
    };
  }
  const width = maxX - minX;
  const height = maxY - minY;
  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    widthMm: +(width / 10).toFixed(1),
    heightMm: +(height / 10).toFixed(1),
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

export function centerDesign(design) {
  const b = computeBounds(design);
  const dx = Math.round(b.centerX);
  const dy = Math.round(b.centerY);
  return {
    ...design,
    colors: (design.colors || []).map((c) => ({ ...c })),
    stitches: (design.stitches || []).map((s) => ({
      ...s,
      x: Math.round(s.x - dx),
      y: Math.round(s.y - dy),
    })),
  };
}

export function extractColorBlocks(design) {
  const blocks = [];
  const colors = design?.colors || [];
  let colorIdx = 0;
  let curStitches = [];

  const pushBlock = () => {
    const stitchPts = curStitches.filter((s) => s.cmd === 'STITCH');
    if (stitchPts.length === 0) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    let threadUnits = 0;
    let prev = null;
    for (const s of curStitches) {
      if (s.cmd === 'STITCH') {
        if (s.x < minX) minX = s.x;
        if (s.y < minY) minY = s.y;
        if (s.x > maxX) maxX = s.x;
        if (s.y > maxY) maxY = s.y;
        if (prev && prev.cmd === 'STITCH') {
          threadUnits += Math.hypot(s.x - prev.x, s.y - prev.y);
        }
      }
      prev = s;
    }
    const c = colors[colorIdx] || DST_DEFAULT_PALETTE[colorIdx % DST_DEFAULT_PALETTE.length];
    blocks.push({
      index: blocks.length,
      colorIndex: colorIdx,
      color: { ...c, hex: normalizeHex(c.hex) },
      stitches: curStitches,
      stitchCount: stitchPts.length,
      threadMeters: +((threadUnits / 10000) * 2.25).toFixed(2), // top + bobbin factor
      bounds: { minX, minY, maxX, maxY },
      isBasting: Boolean(c.isBasting || (c.name && /basting/i.test(c.name))),
    });
  };

  for (const s of (design?.stitches || [])) {
    if (s.cmd === 'COLOR') {
      pushBlock();
      curStitches = [];
      colorIdx++;
    } else if (s.cmd === 'END') {
      break;
    } else {
      curStitches.push({ x: Math.round(s.x), y: Math.round(s.y), cmd: s.cmd });
    }
  }
  pushBlock();
  return blocks;
}

export function assembleColorBlocks(blocks, name = 'StitchHoop Design', sourceFormat = 'MERGED') {
  const colors = [];
  const stitches = [];

  blocks.forEach((blk, idx) => {
    colors.push({ ...blk.color });
    if (idx > 0 && stitches.length > 0) {
      const last = stitches[stitches.length - 1];
      stitches.push({ x: last.x, y: last.y, cmd: 'COLOR' });
    }
    let firstInBlock = true;
    for (const s of blk.stitches) {
      if (firstInBlock && s.cmd === 'STITCH') {
        // Ensure explicit jump to first needle drop of block
        if (stitches.length === 0 || stitches[stitches.length - 1].x !== s.x || stitches[stitches.length - 1].y !== s.y) {
          stitches.push({ x: Math.round(s.x), y: Math.round(s.y), cmd: 'JUMP' });
        }
      }
      stitches.push({ x: Math.round(s.x), y: Math.round(s.y), cmd: s.cmd });
      firstInBlock = false;
    }
  });

  if (stitches.length > 0) {
    const last = stitches[stitches.length - 1];
    stitches.push({ x: last.x, y: last.y, cmd: 'END' });
  }

  return {
    name,
    sourceFormat,
    colors,
    stitches,
  };
}

export function getDesignStats(design) {
  const bounds = computeBounds(design);
  const blocks = extractColorBlocks(design);
  let totalStitches = 0;
  let jumpCount = 0;
  let trimCount = 0;
  let threadMeters = 0;

  for (const s of (design?.stitches || [])) {
    if (s.cmd === 'STITCH') totalStitches++;
    else if (s.cmd === 'JUMP') jumpCount++;
    else if (s.cmd === 'TRIM') trimCount++;
  }
  for (const b of blocks) threadMeters += b.threadMeters;

  const fitsHoops = {};
  let recommendedHoop = '6x10';
  for (const [id, hoop] of Object.entries(HOOPS)) {
    const fits = bounds.widthMm <= hoop.widthMm && bounds.heightMm <= hoop.heightMm;
    fitsHoops[id] = fits;
  }
  if (fitsHoops['4x4']) recommendedHoop = '4x4';
  else if (fitsHoops['5x7']) recommendedHoop = '5x7';
  else if (fitsHoops['6x10']) recommendedHoop = '6x10';
  else recommendedHoop = 'oversized';

  // Typical home machine 650 SPM + ~25 sec per color change
  const estimatedMinutes = Math.max(1, Math.round(totalStitches / 650 + Math.max(0, blocks.length - 1) * 0.45));

  return {
    totalStitches,
    jumpCount,
    trimCount,
    colorCount: blocks.length,
    colorStops: Math.max(0, blocks.length - 1),
    widthMm: bounds.widthMm,
    heightMm: bounds.heightMm,
    bounds,
    blocks,
    threadMeters: +threadMeters.toFixed(1),
    estimatedMinutes,
    fitsHoops,
    recommendedHoop,
  };
}

// ============================================================================
// 4. ±20% resizer, Micro-Stitch Filter & Multi-Layer Scene Merger
// ============================================================================

export function filterMicroStitches(stitches, minDistUnits = 3.5) {
  const out = [];
  let removedCount = 0;
  let runStartIdx = -1;

  // Identify continuous STITCH runs so we preserve intentional tie-in/tie-off lock stitches
  const isStitch = (s) => s && s.cmd === 'STITCH';
  const keepIndices = new Set();

  let i = 0;
  while (i < stitches.length) {
    if (!isStitch(stitches[i])) {
      keepIndices.add(i);
      i++;
      continue;
    }
    runStartIdx = i;
    while (i < stitches.length && isStitch(stitches[i])) i++;
    const runEndIdx = i - 1;
    // Always preserve first 2 and last 2 points of a stitch run
    keepIndices.add(runStartIdx);
    if (runStartIdx + 1 <= runEndIdx) keepIndices.add(runStartIdx + 1);
    keepIndices.add(runEndIdx);
    if (runEndIdx - 1 >= runStartIdx) keepIndices.add(runEndIdx - 1);
  }

  let lastKeptStitch = null;
  for (let idx = 0; idx < stitches.length; idx++) {
    const s = stitches[idx];
    if (s.cmd !== 'STITCH') {
      out.push({ ...s });
      lastKeptStitch = null;
      continue;
    }
    if (keepIndices.has(idx) || !lastKeptStitch) {
      out.push({ ...s });
      lastKeptStitch = s;
      continue;
    }
    const d = Math.hypot(s.x - lastKeptStitch.x, s.y - lastKeptStitch.y);
    if (d < minDistUnits) {
      removedCount++;
      continue;
    }
    out.push({ ...s });
    lastKeptStitch = s;
  }

  return { stitches: out, removedCount };
}

export function transformDesign(design, options = {}) {
  const {
    offsetX = 0,
    offsetY = 0,
    rotationDeg = 0,
    scale = 1.0,
    flipX = false,
    flipY = false,
    enforceSafeScale = true,
    microStitchMinMm = 0.35,
  } = options;

  let appliedScale = Number(scale) || 1.0;
  let clamped = false;
  if (enforceSafeScale) {
    if (appliedScale < SAFE_SCALE_MIN) { appliedScale = SAFE_SCALE_MIN; clamped = true; }
    if (appliedScale > SAFE_SCALE_MAX) { appliedScale = SAFE_SCALE_MAX; clamped = true; }
  }

  const rad = (rotationDeg * Math.PI) / 180;
  const ca = Math.cos(rad);
  const sa = Math.sin(rad);
  const sx = flipX ? -appliedScale : appliedScale;
  const sy = flipY ? -appliedScale : appliedScale;

  const transformed = (design.stitches || []).map((s) => {
    const px = s.x * sx;
    const py = s.y * sy;
    const rx = px * ca - py * sa + offsetX;
    const ry = px * sa + py * ca + offsetY;
    return {
      x: Math.round(rx),
      y: Math.round(ry),
      cmd: s.cmd,
    };
  });

  const filtered = filterMicroStitches(transformed, microStitchMinMm * 10);

  return {
    design: {
      ...design,
      colors: (design.colors || []).map((c) => ({ ...c })),
      stitches: filtered.stitches,
    },
    appliedScale,
    clamped,
    removedMicroStitches: filtered.removedCount,
  };
}

export function mergeLayers(layers, options = {}) {
  const visible = (layers || []).filter((l) => l && l.visible !== false && l.design);
  const allBlocks = [];
  let totalRemovedMicro = 0;

  for (const layer of visible) {
    const enforceSafeScale = layer.kind !== 'satin_text' && layer.kind !== 'basting';
    const res = transformDesign(layer.design, {
      offsetX: layer.x || 0,
      offsetY: layer.y || 0,
      rotationDeg: layer.rotationDeg || 0,
      scale: layer.scale ?? 1.0,
      flipX: Boolean(layer.flipX),
      flipY: Boolean(layer.flipY),
      enforceSafeScale,
      microStitchMinMm: options.microStitchMinMm ?? 0.35,
    });
    totalRemovedMicro += res.removedMicroStitches;
    const layerBlocks = extractColorBlocks(res.design);
    for (const b of layerBlocks) {
      allBlocks.push({
        ...b,
        layerId: layer.id,
        layerName: layer.name,
        isBasting: b.isBasting || layer.kind === 'basting',
      });
    }
  }

  const merged = assembleColorBlocks(allBlocks, options.name || 'StitchHoop Merged', 'MERGED');
  return {
    design: merged,
    removedMicroStitches: totalRemovedMicro,
    layerCount: visible.length,
  };
}

// ============================================================================
// 5. Five Real Parametric Satin Embroidery Fonts (Zigzag Satin + Underlay)
// ============================================================================

export const SATIN_FONTS = Object.freeze([
  {
    id: 'block-varsity',
    name: 'Classic Satin Block',
    style: 'Clean bold sans-serif satin columns',
    widthRatio: 0.175,
    aspectX: 0.72,
    slant: 0.0,
    serifs: false,
    calligraphic: false,
    roundedCaps: false,
    decoFlare: false,
    defaultDensityMm: 0.42,
  },
  {
    id: 'serif-heirloom',
    name: 'Heirloom Satin Serif',
    style: 'Refined serifed satin columns for linens & gifts',
    widthRatio: 0.145,
    aspectX: 0.74,
    slant: 0.0,
    serifs: true,
    calligraphic: false,
    roundedCaps: false,
    decoFlare: false,
    defaultDensityMm: 0.40,
  },
  {
    id: 'script-ribbon',
    name: 'Ribbon Script Satin',
    style: 'Slanted calligraphic variable-width satin strokes',
    widthRatio: 0.16,
    aspectX: 0.74,
    slant: 0.24,
    serifs: false,
    calligraphic: true,
    roundedCaps: true,
    decoFlare: false,
    defaultDensityMm: 0.38,
  },
  {
    id: 'rounded-play',
    name: 'Playful Rounded Satin',
    style: 'Plump soft-terminal satin for kids & towels',
    widthRatio: 0.205,
    aspectX: 0.78,
    slant: 0.0,
    serifs: false,
    calligraphic: false,
    roundedCaps: true,
    decoFlare: false,
    defaultDensityMm: 0.43,
  },
  {
    id: 'monogram-deco',
    name: 'Art Deco Monogram',
    style: 'Tall condensed geometric satin for monograms',
    widthRatio: 0.155,
    aspectX: 0.60,
    slant: 0.0,
    serifs: false,
    calligraphic: false,
    roundedCaps: false,
    decoFlare: true,
    defaultDensityMm: 0.40,
  },
]);

/**
 * Normalized stroke-column glyph library.
 * Coordinates: x in [0, 1], y in [0, 1] where y=0 is cap-top and y=1 is baseline.
 * Each glyph is { w: advanceRatio, strokes: Array<Array<[x, y]>> }.
 */
const GLYPH_STROKES = (() => {
  const arc = (cx, cy, rx, ry, a0Deg, a1Deg, steps = 10) => {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const a = ((a0Deg + (a1Deg - a0Deg) * (i / steps)) * Math.PI) / 180;
      pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    return pts;
  };

  return {
    A: { w: 1.0, strokes: [[[0.08, 1.0], [0.5, 0.0]], [[0.5, 0.0], [0.92, 1.0]], [[0.23, 0.66], [0.77, 0.66]]] },
    B: { w: 0.92, strokes: [[[0.14, 0.0], [0.14, 1.0]], [[0.14, 0.04], [0.54, 0.04], ...arc(0.54, 0.26, 0.30, 0.22, -90, 90, 8), [0.14, 0.48]], [[0.14, 0.50], [0.58, 0.50], ...arc(0.58, 0.74, 0.32, 0.24, -90, 90, 8), [0.14, 0.98]]] },
    C: { w: 0.92, strokes: [arc(0.56, 0.50, 0.44, 0.48, -42, -318, 16)] },
    D: { w: 0.94, strokes: [[[0.14, 0.0], [0.14, 1.0]], [[0.14, 0.04], [0.46, 0.04], ...arc(0.46, 0.50, 0.42, 0.46, -90, 90, 12), [0.14, 0.96]]] },
    E: { w: 0.86, strokes: [[[0.16, 0.0], [0.16, 1.0]], [[0.16, 0.05], [0.84, 0.05]], [[0.16, 0.49], [0.74, 0.49]], [[0.16, 0.95], [0.86, 0.95]]] },
    F: { w: 0.82, strokes: [[[0.16, 0.0], [0.16, 1.0]], [[0.16, 0.05], [0.84, 0.05]], [[0.16, 0.50], [0.72, 0.50]]] },
    G: { w: 0.96, strokes: [arc(0.54, 0.50, 0.43, 0.48, -40, -345, 16), [[0.92, 0.54], [0.92, 0.94]], [[0.56, 0.54], [0.94, 0.54]]] },
    H: { w: 0.94, strokes: [[[0.14, 0.0], [0.14, 1.0]], [[0.86, 0.0], [0.86, 1.0]], [[0.14, 0.50], [0.86, 0.50]]] },
    I: { w: 0.48, strokes: [[[0.50, 0.0], [0.50, 1.0]], [[0.22, 0.05], [0.78, 0.05]], [[0.22, 0.95], [0.78, 0.95]]] },
    J: { w: 0.78, strokes: [[[0.72, 0.0], [0.72, 0.72], ...arc(0.44, 0.72, 0.28, 0.26, 0, 165, 10)], [[0.48, 0.05], [0.88, 0.05]]] },
    K: { w: 0.92, strokes: [[[0.14, 0.0], [0.14, 1.0]], [[0.86, 0.02], [0.18, 0.54]], [[0.34, 0.44], [0.88, 0.98]]] },
    L: { w: 0.82, strokes: [[[0.16, 0.0], [0.16, 1.0]], [[0.16, 0.95], [0.86, 0.95]]] },
    M: { w: 1.12, strokes: [[[0.10, 1.0], [0.10, 0.0]], [[0.10, 0.04], [0.50, 0.62]], [[0.50, 0.62], [0.90, 0.04]], [[0.90, 0.0], [0.90, 1.0]]] },
    N: { w: 0.96, strokes: [[[0.14, 1.0], [0.14, 0.0]], [[0.14, 0.04], [0.86, 0.96]], [[0.86, 1.0], [0.86, 0.0]]] },
    O: { w: 1.0, strokes: [arc(0.50, 0.50, 0.42, 0.47, -90, 270, 20)] },
    P: { w: 0.90, strokes: [[[0.16, 0.0], [0.16, 1.0]], [[0.16, 0.05], [0.55, 0.05], ...arc(0.55, 0.30, 0.32, 0.25, -90, 90, 10), [0.16, 0.55]]] },
    Q: { w: 1.02, strokes: [arc(0.50, 0.50, 0.42, 0.47, -90, 270, 20), [[0.60, 0.72], [0.95, 1.02]]] },
    R: { w: 0.94, strokes: [[[0.16, 0.0], [0.16, 1.0]], [[0.16, 0.05], [0.54, 0.05], ...arc(0.54, 0.29, 0.31, 0.24, -90, 90, 10), [0.16, 0.53]], [[0.50, 0.53], [0.88, 1.0]]] },
    S: { w: 0.88, strokes: [[...arc(0.50, 0.26, 0.35, 0.23, -25, -260, 10), ...arc(0.50, 0.73, 0.37, 0.24, -95, 155, 10)]] },
    T: { w: 0.90, strokes: [[[0.06, 0.05], [0.94, 0.05]], [[0.50, 0.05], [0.50, 1.0]]] },
    U: { w: 0.94, strokes: [[[0.14, 0.0], [0.14, 0.66], ...arc(0.50, 0.66, 0.36, 0.32, 180, 0, 12), [0.86, 0.0]]] },
    V: { w: 0.96, strokes: [[[0.08, 0.0], [0.50, 1.0]], [[0.50, 1.0], [0.92, 0.0]]] },
    W: { w: 1.18, strokes: [[[0.06, 0.0], [0.28, 1.0]], [[0.28, 1.0], [0.50, 0.34]], [[0.50, 0.34], [0.72, 1.0]], [[0.72, 1.0], [0.94, 0.0]]] },
    X: { w: 0.94, strokes: [[[0.12, 0.0], [0.88, 1.0]], [[0.88, 0.0], [0.12, 1.0]]] },
    Y: { w: 0.92, strokes: [[[0.08, 0.0], [0.50, 0.52]], [[0.92, 0.0], [0.50, 0.52]], [[0.50, 0.52], [0.50, 1.0]]] },
    Z: { w: 0.90, strokes: [[[0.10, 0.05], [0.90, 0.05]], [[0.88, 0.05], [0.12, 0.95]], [[0.10, 0.95], [0.90, 0.95]]] },
    '0': { w: 0.92, strokes: [arc(0.50, 0.50, 0.38, 0.47, -90, 270, 18), [[0.26, 0.78], [0.74, 0.22]]] },
    '1': { w: 0.66, strokes: [[[0.26, 0.22], [0.52, 0.04], [0.52, 0.96]], [[0.24, 0.96], [0.80, 0.96]]] },
    '2': { w: 0.88, strokes: [[...arc(0.49, 0.28, 0.34, 0.24, 190, 390, 10), [0.14, 0.95], [0.88, 0.95]]] },
    '3': { w: 0.88, strokes: [arc(0.48, 0.27, 0.33, 0.23, -155, 90, 10), arc(0.48, 0.73, 0.35, 0.24, -90, 165, 10)] },
    '4': { w: 0.92, strokes: [[[0.66, 0.02], [0.12, 0.68], [0.90, 0.68]], [[0.66, 0.02], [0.66, 1.0]]] },
    '5': { w: 0.88, strokes: [[[0.82, 0.05], [0.22, 0.05], [0.18, 0.46]], arc(0.48, 0.69, 0.36, 0.27, -120, 165, 12)] },
    '6': { w: 0.88, strokes: [arc(0.52, 0.50, 0.36, 0.47, -50, -270, 12), arc(0.50, 0.70, 0.34, 0.26, -180, 180, 14)] },
    '7': { w: 0.86, strokes: [[[0.12, 0.05], [0.88, 0.05], [0.34, 1.0]]] },
    '8': { w: 0.90, strokes: [arc(0.50, 0.26, 0.31, 0.23, -90, 270, 14), arc(0.50, 0.73, 0.35, 0.24, -90, 270, 14)] },
    '9': { w: 0.88, strokes: [arc(0.50, 0.30, 0.34, 0.26, 0, 360, 14), arc(0.48, 0.50, 0.36, 0.47, -10, 130, 12)] },
    '&': { w: 0.98, strokes: [[...arc(0.44, 0.22, 0.22, 0.18, 120, -210, 10), [0.86, 0.96]], [...arc(0.44, 0.72, 0.30, 0.24, 240, 25, 10), [0.86, 0.50]]] },
    '-': { w: 0.62, strokes: [[[0.18, 0.52], [0.82, 0.52]]] },
    '.': { w: 0.38, strokes: [[[0.44, 0.86], [0.56, 0.96]]] },
    '!': { w: 0.42, strokes: [[[0.50, 0.02], [0.50, 0.68]], [[0.50, 0.85], [0.50, 0.97]]] },
    '?': { w: 0.82, strokes: [[...arc(0.48, 0.26, 0.31, 0.22, 195, 420, 10), [0.50, 0.66]], [[0.50, 0.85], [0.50, 0.97]]] },
    "'": { w: 0.36, strokes: [[[0.52, 0.04], [0.46, 0.28]]] },
    ',': { w: 0.38, strokes: [[[0.54, 0.84], [0.42, 1.06]]] },
    ':': { w: 0.38, strokes: [[[0.50, 0.30], [0.50, 0.40]], [[0.50, 0.82], [0.50, 0.92]]] },
    '/': { w: 0.66, strokes: [[[0.78, 0.02], [0.22, 0.98]]] },
    '+': { w: 0.82, strokes: [[[0.50, 0.20], [0.50, 0.82]], [[0.18, 0.51], [0.82, 0.51]]] },
    '♥': { w: 1.04, strokes: [[...arc(0.32, 0.30, 0.22, 0.22, 180, 360, 8), ...arc(0.68, 0.30, 0.22, 0.22, 180, 360, 8), [0.50, 0.94], [0.10, 0.30]]] },
    ' ': { w: 0.58, strokes: [] },
  };
})();

function generateSatinColumnStitches(pts, widthUnits, options) {
  const {
    spacingUnits = 4.2,
    pullCompUnits = 2.0,
    underlay = 'auto',
    calligraphic = false,
    roundedCaps = false,
    decoFlare = false,
  } = options;

  if (!pts || pts.length < 2) return { stitches: [], underlayCount: 0, satinCount: 0 };

  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const totalLen = cum[cum.length - 1];
  if (totalLen < 1) return { stitches: [], underlayCount: 0, satinCount: 0 };

  const sampleAt = (s) => {
    const clamped = Math.max(0, Math.min(totalLen, s));
    let idx = 0;
    while (idx < cum.length - 2 && cum[idx + 1] < clamped) idx++;
    const segLen = cum[idx + 1] - cum[idx] || 1;
    const f = (clamped - cum[idx]) / segLen;
    const p0 = pts[idx];
    const p1 = pts[idx + 1];
    const x = p0[0] + (p1[0] - p0[0]) * f;
    const y = p0[1] + (p1[1] - p0[1]) * f;
    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const ln = Math.hypot(dx, dy) || 1;
    return { x, y, tx: dx / ln, ty: dy / ln, nx: -dy / ln, ny: dx / ln };
  };

  const baseHalfW = (widthUnits / 2) + pullCompUnits;
  const halfWidthAt = (frac, ty) => {
    let hw = baseHalfW;
    if (calligraphic) {
      // Thicker downstrokes, finer horizontal/upstrokes
      hw *= 0.62 + 0.58 * Math.abs(ty);
    }
    if (roundedCaps) {
      const cap = Math.min(frac, 1 - frac);
      if (cap < 0.08) hw *= 0.55 + 0.45 * (cap / 0.08);
    }
    if (decoFlare) {
      const endBoost = Math.max(0, 1 - Math.min(frac, 1 - frac) / 0.14);
      hw *= 1 + 0.24 * endBoost;
    }
    return Math.max(4.5, hw);
  };

  const stitches = [];
  let underlayCount = 0;
  let satinCount = 0;

  const startPt = sampleAt(0);
  stitches.push({ x: Math.round(startPt.x), y: Math.round(startPt.y), cmd: 'JUMP' });
  // Tie-in micro lock stitches
  stitches.push({ x: Math.round(startPt.x), y: Math.round(startPt.y), cmd: 'STITCH' });
  stitches.push({ x: Math.round(startPt.x + startPt.tx * 4), y: Math.round(startPt.y + startPt.ty * 4), cmd: 'STITCH' });
  stitches.push({ x: Math.round(startPt.x), y: Math.round(startPt.y), cmd: 'STITCH' });

  const useEdgeWalk = (underlay === 'edge') || (underlay === 'auto' && baseHalfW * 2 >= 24 && totalLen > 30);
  const useCenterRun = (underlay === 'center') || (underlay === 'auto' && !useEdgeWalk && totalLen > 20);

  let reverseSatin = false;
  if (useEdgeWalk) {
    // Edge-walk down left inset rail, then back up right inset rail -> starts satin at frac=0
    const uSteps = Math.max(3, Math.round(totalLen / 22));
    for (let k = 1; k <= uSteps; k++) {
      const fr = k / uSteps;
      const sp = sampleAt(totalLen * fr);
      const hw = halfWidthAt(fr, sp.ty) * 0.58;
      stitches.push({ x: Math.round(sp.x + sp.nx * hw), y: Math.round(sp.y + sp.ny * hw), cmd: 'STITCH' });
      underlayCount++;
    }
    for (let k = uSteps; k >= 0; k--) {
      const fr = k / uSteps;
      const sp = sampleAt(totalLen * fr);
      const hw = halfWidthAt(fr, sp.ty) * 0.58;
      stitches.push({ x: Math.round(sp.x - sp.nx * hw), y: Math.round(sp.y - sp.ny * hw), cmd: 'STITCH' });
      underlayCount++;
    }
  } else if (useCenterRun) {
    // Center-run forward 0->1, then satin back 1->0 (zero wasted jump!)
    const uSteps = Math.max(2, Math.round(totalLen / 22));
    for (let k = 1; k <= uSteps; k++) {
      const sp = sampleAt(totalLen * (k / uSteps));
      stitches.push({ x: Math.round(sp.x), y: Math.round(sp.y), cmd: 'STITCH' });
      underlayCount++;
    }
    reverseSatin = true;
  }

  // Real Zigzag Satin Column with auto-split for wide columns (> 8.5 mm)
  const steps = Math.max(5, Math.round(totalLen / Math.max(2.5, spacingUnits)));
  for (let k = 0; k <= steps; k++) {
    const frac = reverseSatin ? 1 - k / steps : k / steps;
    const sp = sampleAt(totalLen * frac);
    const hw = halfWidthAt(frac, sp.ty);
    const side = k % 2 === 0 ? 1 : -1;
    const px = sp.x + sp.nx * hw * side;
    const py = sp.y + sp.ny * hw * side;

    if (hw * 2 > 85 && k > 0) {
      // Split-satin midpoint penetration to prevent long loose floats > 8.5 mm
      const splitOffset = ((k % 3) - 1) * 0.22 * hw;
      stitches.push({
        x: Math.round(sp.x + sp.nx * splitOffset),
        y: Math.round(sp.y + sp.ny * splitOffset),
        cmd: 'STITCH',
      });
      satinCount++;
    }
    stitches.push({ x: Math.round(px), y: Math.round(py), cmd: 'STITCH' });
    satinCount++;
  }

  // Tie-off micro lock stitches
  const endPos = stitches[stitches.length - 1];
  const endSample = sampleAt(reverseSatin ? 0 : totalLen);
  stitches.push({ x: Math.round(endSample.x), y: Math.round(endSample.y), cmd: 'STITCH' });
  stitches.push({ x: endPos.x, y: endPos.y, cmd: 'STITCH' });

  return { stitches, underlayCount, satinCount };
}

export function generateSatinText(options = {}) {
  const {
    text = 'STITCH',
    fontId = 'block-varsity',
    heightMm = 20,
    densityMm = null,
    pullCompMm = 0.2,
    letterSpacing = 1.0,
    arcRadiusMm = 0,
    colorHex = '#1D3557',
    colorName = 'Varsity Navy',
    underlay = 'auto',
  } = options;

  const font = SATIN_FONTS.find((f) => f.id === fontId) || SATIN_FONTS[0];
  const clampedHeightMm = Math.max(8, Math.min(80, Number(heightMm) || 20));
  const hUnits = clampedHeightMm * 10;
  const effDensity = (Number(densityMm) || font.defaultDensityMm) * 10;
  const pullCompUnits = Math.max(0, Number(pullCompMm) || 0.2) * 10;
  const cleanText = String(text || 'STITCH').trim() || 'STITCH';

  // Lay out glyphs along baseline (with true lowercase x-height scaling!)
  const strokeGroups = [];
  let cursorX = 0;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const isLower = ch >= 'a' && ch <= 'z';
    const key = isLower ? ch.toUpperCase() : ch;
    const glyph = GLYPH_STROKES[key] || GLYPH_STROKES[' '];
    const scaleY = isLower ? 0.72 : 1.0;
    const scaleX = (isLower ? 0.76 : 1.0) * font.aspectX;
    const yOffset = (1.0 - scaleY) * hUnits;
    const glyphW = glyph.w * scaleX * hUnits;
    const strokeW = hUnits * font.widthRatio * (isLower ? 0.85 : 1.0);

    for (const rawStroke of glyph.strokes) {
      const mapped = rawStroke.map(([gx, gy]) => {
        const lx = cursorX + gx * glyphW + (1 - gy) * font.slant * hUnits * scaleY;
        const ly = yOffset + gy * hUnits * scaleY;
        return [lx, ly];
      });
      strokeGroups.push({ pts: mapped, strokeW });

      // Add delicate horizontal serif bars at top/bottom terminals for Heirloom Serif
      if (font.serifs && rawStroke.length === 2) {
        const [p0, p1] = rawStroke;
        const isVertical = Math.abs(p1[0] - p0[0]) < 0.16 && Math.abs(p1[1] - p0[1]) > 0.45;
        if (isVertical) {
          const serifHalf = strokeW * 1.15;
          for (const endPt of [mapped[0], mapped[1]]) {
            strokeGroups.push({
              pts: [[endPt[0] - serifHalf, endPt[1]], [endPt[0] + serifHalf, endPt[1]]],
              strokeW: strokeW * 0.56,
            });
          }
        }
      }
    }

    cursorX += glyphW + hUnits * 0.17 * letterSpacing;
  }

  const totalWidth = Math.max(1, cursorX - hUnits * 0.17 * letterSpacing);
  const halfW = totalWidth / 2;
  const halfH = hUnits / 2;

  // Center and optionally warp along circular arc
  const arcR = Number(arcRadiusMm) * 10;
  const warpPoint = ([x, y]) => {
    const cx = x - halfW;
    const cy = y - halfH;
    if (!arcR || Math.abs(arcR) < hUnits * 1.2) {
      return [cx, cy];
    }
    if (arcR > 0) {
      // Arch upward (center of circle below text)
      const r = arcR - cy;
      const theta = cx / arcR;
      return [r * Math.sin(theta), arcR - r * Math.cos(theta)];
    } else {
      // Curve downward (center of circle above text)
      const R = Math.abs(arcR);
      const r = R + cy;
      const theta = cx / R;
      return [r * Math.sin(theta), r * Math.cos(theta) - R];
    }
  };

  const allStitches = [];
  let totalUnderlay = 0;
  let totalSatin = 0;

  for (const grp of strokeGroups) {
    const warped = grp.pts.map(warpPoint);
    const res = generateSatinColumnStitches(warped, grp.strokeW, {
      spacingUnits: effDensity,
      pullCompUnits,
      underlay,
      calligraphic: font.calligraphic,
      roundedCaps: font.roundedCaps,
      decoFlare: font.decoFlare,
    });
    allStitches.push(...res.stitches);
    totalUnderlay += res.underlayCount;
    totalSatin += res.satinCount;
  }

  if (allStitches.length > 0) {
    const last = allStitches[allStitches.length - 1];
    allStitches.push({ x: last.x, y: last.y, cmd: 'END' });
  }

  const broMatch = closestPaletteEntry(colorHex, BROTHER_PEC_PALETTE);
  const design = centerDesign({
    name: cleanText.slice(0, 16),
    sourceFormat: 'SATIN',
    colors: [{
      hex: normalizeHex(colorHex),
      name: colorName || broMatch.name,
      code: broMatch.code,
      brand: 'Satin Font',
      pecIndex: broMatch.index,
    }],
    stitches: allStitches,
    meta: {
      fontId: font.id,
      fontName: font.name,
      text: cleanText,
      heightMm: clampedHeightMm,
      underlayStitchCount: totalUnderlay,
      satinStitchCount: totalSatin,
    },
  });

  return design;
}

// ============================================================================
// 6. Overlap-Safe Color Sorter & Jump-Stitch Trimmer
// ============================================================================

export function boxesOverlap(a, b, marginUnits = 15) {
  return !(
    a.maxX + marginUnits < b.minX ||
    b.maxX + marginUnits < a.minX ||
    a.maxY + marginUnits < b.minY ||
    b.maxY + marginUnits < a.minY
  );
}

/**
 * Overlap-Safe Color Sorter:
 * Guarantees via strict Bounding-Box Overlap Dependency DAG that NO upper color
 * layer is EVER moved underneath an overlapping lower layer.
 */
export function overlapSafeColorSort(design, options = {}) {
  const { safetyMarginMm = 1.5, colorThreshold = 14 } = options;
  const marginUnits = Math.round(safetyMarginMm * 10);
  const blocks = extractColorBlocks(design);
  const n = blocks.length;

  if (n <= 1) {
    return {
      design,
      beforeStops: Math.max(0, n - 1),
      afterStops: Math.max(0, n - 1),
      stopsSaved: 0,
      blockedOverlapMerges: 0,
      overlapSafetyVerified: true,
      orderMap: blocks.map((_, i) => i),
    };
  }

  // Build strict DAG: edge i -> j whenever i < j and their expanded bounding boxes overlap
  // Also pin any basting block before all non-basting blocks!
  const adj = Array.from({ length: n }, () => []);
  const inDegree = new Int32Array(n);
  const overlapPairs = [];

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const mustOrder = blocks[i].isBasting || boxesOverlap(blocks[i].bounds, blocks[j].bounds, marginUnits);
      if (mustOrder) {
        adj[i].push(j);
        inDegree[j]++;
        if (boxesOverlap(blocks[i].bounds, blocks[j].bounds, marginUnits)) {
          overlapPairs.push([i, j]);
        }
      }
    }
  }

  const sameColor = (b1, b2) =>
    !b1.isBasting && !b2.isBasting && colorDistance(b1.color.hex, b2.color.hex) <= colorThreshold;

  const available = new Set();
  for (let i = 0; i < n; i++) {
    if (inDegree[i] === 0) available.add(i);
  }

  const orderedIdx = [];
  let activeColorHex = null;
  let lastEndPt = { x: 0, y: 0 };

  const blockStart = (b) => b.stitches.find((s) => s.cmd === 'STITCH') || { x: 0, y: 0 };
  const blockEnd = (b) => {
    for (let k = b.stitches.length - 1; k >= 0; k--) {
      if (b.stitches[k].cmd === 'STITCH') return b.stitches[k];
    }
    return { x: 0, y: 0 };
  };

  while (available.size > 0) {
    const availArr = Array.from(available).sort((a, b) => a - b);

    // 1. Always stitch basting block first
    let chosen = availArr.find((idx) => blocks[idx].isBasting);

    // 2. Prefer an available block matching the current active thread color (saves a stop!)
    if (chosen === undefined && activeColorHex !== null) {
      const matching = availArr.filter(
        (idx) => !blocks[idx].isBasting && colorDistance(blocks[idx].color.hex, activeColorHex) <= colorThreshold
      );
      if (matching.length > 0) {
        matching.sort((a, b) => {
          const pa = blockStart(blocks[a]);
          const pb = blockStart(blocks[b]);
          return Math.hypot(pa.x - lastEndPt.x, pa.y - lastEndPt.y) - Math.hypot(pb.x - lastEndPt.x, pb.y - lastEndPt.y);
        });
        chosen = matching[0];
      }
    }

    // 3. Otherwise pick the available block with the most immediate same-color peers (tie-break: lowest index)
    if (chosen === undefined) {
      let bestScore = -1;
      for (const idx of availArr) {
        const peerCount = availArr.filter((other) => other !== idx && sameColor(blocks[idx], blocks[other])).length;
        if (peerCount > bestScore) {
          bestScore = peerCount;
          chosen = idx;
        }
      }
    }

    available.delete(chosen);
    orderedIdx.push(chosen);
    activeColorHex = blocks[chosen].isBasting ? null : blocks[chosen].color.hex;
    lastEndPt = blockEnd(blocks[chosen]);

    for (const nxt of adj[chosen]) {
      inDegree[nxt]--;
      if (inDegree[nxt] === 0) available.add(nxt);
    }
  }

  // Merge consecutive blocks sharing the same color into single color runs (eliminating redundant COLOR stops!)
  const mergedBlocks = [];
  for (const idx of orderedIdx) {
    const blk = blocks[idx];
    const prev = mergedBlocks[mergedBlocks.length - 1];
    if (prev && sameColor(prev, blk)) {
      const firstPt = blockStart(blk);
      prev.stitches = [
        ...prev.stitches,
        { x: firstPt.x, y: firstPt.y, cmd: 'JUMP' },
        ...blk.stitches,
      ];
      prev.stitchCount += blk.stitchCount;
      prev.threadMeters = +(prev.threadMeters + blk.threadMeters).toFixed(2);
      prev.bounds = {
        minX: Math.min(prev.bounds.minX, blk.bounds.minX),
        minY: Math.min(prev.bounds.minY, blk.bounds.minY),
        maxX: Math.max(prev.bounds.maxX, blk.bounds.maxX),
        maxY: Math.max(prev.bounds.maxY, blk.bounds.maxY),
      };
    } else {
      mergedBlocks.push({
        ...blk,
        stitches: blk.stitches.map((s) => ({ ...s })),
        bounds: { ...blk.bounds },
      });
    }
  }

  // Verify safety invariant: EVERY overlapping pair (i < j) kept pos(i) < pos(j)
  const posInOrder = new Int32Array(n);
  orderedIdx.forEach((origIdx, newPos) => { posInOrder[origIdx] = newPos; });
  let overlapSafetyVerified = true;
  for (const [i, j] of overlapPairs) {
    if (posInOrder[i] >= posInOrder[j]) {
      overlapSafetyVerified = false;
      break;
    }
  }

  // Count how many distinct same-color pairs remained separated specifically due to overlap protection
  const uniqueColors = new Set(blocks.filter((b) => !b.isBasting).map((b) => b.color.hex));
  const theoreticalMinStops = Math.max(0, uniqueColors.size + (blocks.some((b) => b.isBasting) ? 1 : 0) - 1);
  const afterStops = Math.max(0, mergedBlocks.length - 1);
  const blockedOverlapMerges = Math.max(0, afterStops - theoreticalMinStops);

  const sortedDesign = assembleColorBlocks(mergedBlocks, design.name, design.sourceFormat);
  const beforeStops = Math.max(0, blocks.length - 1);

  return {
    design: sortedDesign,
    beforeStops,
    afterStops,
    stopsSaved: Math.max(0, beforeStops - afterStops),
    blockedOverlapMerges,
    overlapSafetyVerified,
    orderMap: orderedIdx,
  };
}

export function trimJumpStitches(design, options = {}) {
  const { minJumpMm = 3.0, addLockStitches = true } = options;
  const threshold = minJumpMm * 10;
  const src = design.stitches || [];
  const out = [];
  let trimsInserted = 0;
  let jumpsCleaned = 0;

  let lastStitch = null;
  for (let i = 0; i < src.length; i++) {
    const s = src[i];
    if (s.cmd === 'JUMP') {
      // Collapse consecutive jumps
      if (i + 1 < src.length && src[i + 1].cmd === 'JUMP') {
        jumpsCleaned++;
        continue;
      }
      const distUnits = lastStitch ? Math.hypot(s.x - lastStitch.x, s.y - lastStitch.y) : 0;
      if (lastStitch && distUnits === 0) {
        jumpsCleaned++;
        continue;
      }
      if (lastStitch && distUnits >= threshold) {
        if (addLockStitches) {
          // 2-stitch micro tie-off before trim
          out.push({ x: lastStitch.x + 3, y: lastStitch.y, cmd: 'STITCH' });
          out.push({ x: lastStitch.x, y: lastStitch.y, cmd: 'STITCH' });
        }
        out.push({ x: s.x, y: s.y, cmd: 'TRIM' });
        trimsInserted++;
      } else {
        out.push({ ...s });
      }
    } else {
      out.push({ ...s });
      if (s.cmd === 'STITCH') lastStitch = s;
      else if (s.cmd === 'COLOR') lastStitch = null;
    }
  }

  return {
    design: {
      ...design,
      colors: (design.colors || []).map((c) => ({ ...c })),
      stitches: out,
    },
    trimsInserted,
    jumpsCleaned,
  };
}

// ============================================================================
// 7. 1-Click Basting-Box Generator
// ============================================================================

export function removeBastingBox(design) {
  const blocks = extractColorBlocks(design).filter((b) => !b.isBasting);
  return assembleColorBlocks(blocks, design.name, design.sourceFormat);
}

export function addBastingBox(design, options = {}) {
  const {
    marginMm = 6.0,
    stitchLengthMm = 6.0,
    hoopId = null,
    colorHex = '#00A8E8',
    colorName = 'Basting Box',
  } = options;

  const clean = removeBastingBox(design);
  const existingBlocks = extractColorBlocks(clean);
  const bounds = computeBounds(clean);
  const margin = Math.round(marginMm * 10);
  const step = Math.max(30, Math.round(stitchLengthMm * 10));

  let x0 = bounds.minX - margin;
  let y0 = bounds.minY - margin;
  let x1 = bounds.maxX + margin;
  let y1 = bounds.maxY + margin;

  if (hoopId && HOOPS[hoopId]) {
    const hw = (HOOPS[hoopId].widthMm * 10) / 2 - 20;
    const hh = (HOOPS[hoopId].heightMm * 10) / 2 - 20;
    x0 = Math.max(-hw, x0);
    x1 = Math.min(hw, x1);
    y0 = Math.max(-hh, y0);
    y1 = Math.min(hh, y1);
  }

  const corners = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
    [x0, y0],
  ];

  const bastingStitches = [
    { x: Math.round(x0), y: Math.round(y0), cmd: 'JUMP' },
    { x: Math.round(x0), y: Math.round(y0), cmd: 'STITCH' },
  ];

  for (let i = 0; i < corners.length - 1; i++) {
    const [ax, ay] = corners[i];
    const [bx, by] = corners[i + 1];
    const d = Math.hypot(bx - ax, by - ay);
    const nSteps = Math.max(1, Math.ceil(d / step));
    for (let k = 1; k <= nSteps; k++) {
      const t = k / nSteps;
      bastingStitches.push({
        x: Math.round(ax + (bx - ax) * t),
        y: Math.round(ay + (by - ay) * t),
        cmd: 'STITCH',
      });
    }
  }
  // Tiny lock stitch at end of basting box
  bastingStitches.push({ x: Math.round(x0 + 6), y: Math.round(y0), cmd: 'STITCH' });

  const bastingBlock = {
    index: 0,
    colorIndex: 0,
    color: {
      hex: normalizeHex(colorHex),
      name: colorName,
      code: '029',
      brand: 'Basting',
      pecIndex: 40,
      jefIndex: 20,
      isBasting: true,
    },
    stitches: bastingStitches,
    stitchCount: bastingStitches.filter((s) => s.cmd === 'STITCH').length,
    threadMeters: +((((x1 - x0) + (y1 - y0)) * 2 / 10000) * 2.25).toFixed(2),
    bounds: { minX: x0, minY: y0, maxX: x1, maxY: y1 },
    isBasting: true,
  };

  const assembled = assembleColorBlocks([bastingBlock, ...existingBlocks], clean.name, clean.sourceFormat);
  return {
    design: assembled,
    bastingBoundsMm: {
      minX: +(x0 / 10).toFixed(1),
      minY: +(y0 / 10).toFixed(1),
      maxX: +(x1 / 10).toFixed(1),
      maxY: +(y1 / 10).toFixed(1),
      widthMm: +((x1 - x0) / 10).toFixed(1),
      heightMm: +((y1 - y0) / 10).toFixed(1),
    },
    bastingStitchCount: bastingBlock.stitchCount,
  };
}

// ============================================================================
// 8. Real-Time Stitch Density Heatmap Analyzer
// ============================================================================

export function analyzeDensityHeatmap(design, options = {}) {
  const {
    cellSizeMm = 2.0,
    warnDensity = 3.6,   // Illustrative visualization threshold
    dangerDensity = 4.5, // >= 18 counted penetrations in the sampled cell
  } = options;

  const cellUnits = cellSizeMm * 10;
  const cellAreaMm2 = cellSizeMm * cellSizeMm;
  const grid = new Map();
  const pinholeGrid = new Map();

  for (const s of (design?.stitches || [])) {
    if (s.cmd !== 'STITCH') continue;
    const gx = Math.floor(s.x / cellUnits);
    const gy = Math.floor(s.y / cellUnits);
    const key = `${gx},${gy}`;
    grid.set(key, (grid.get(key) || 0) + 1);

    // 0.6mm pinhole cluster check (6 units)
    const px = Math.floor(s.x / 6);
    const py = Math.floor(s.y / 6);
    const pkey = `${px},${py}`;
    pinholeGrid.set(pkey, (pinholeGrid.get(pkey) || 0) + 1);
  }

  const cells = [];
  let maxDensity = 0;
  let maxStitchesInCell = 0;
  let warnCellCount = 0;
  let dangerCellCount = 0;

  for (const [key, count] of grid.entries()) {
    const [gx, gy] = key.split(',').map(Number);
    const densityPerMm2 = +(count / cellAreaMm2).toFixed(2);
    if (densityPerMm2 > maxDensity) maxDensity = densityPerMm2;
    if (count > maxStitchesInCell) maxStitchesInCell = count;

    let level = 'safe';
    if (densityPerMm2 >= dangerDensity) {
      level = 'danger';
      dangerCellCount++;
    } else if (densityPerMm2 >= warnDensity) {
      level = 'warn';
      warnCellCount++;
    }

    if (count >= 3) {
      cells.push({
        gx,
        gy,
        x: gx * cellUnits + cellUnits / 2,
        y: gy * cellUnits + cellUnits / 2,
        size: cellUnits,
        count,
        densityPerMm2,
        level,
      });
    }
  }

  let pinholeCount = 0;
  for (const count of pinholeGrid.values()) {
    if (count >= 6) pinholeCount++;
  }

  const riskLevel = (dangerCellCount > 0 || pinholeCount >= 3)
    ? 'danger'
    : (warnCellCount > 0 || pinholeCount > 0)
      ? 'caution'
      : 'safe';

  const summary = riskLevel === 'danger'
    ? `High density alert: ${dangerCellCount} danger zone(s) (${maxDensity.toFixed(1)} st/mm²). Avoid shrinking further or overlapping fills.`
    : riskLevel === 'caution'
      ? `Moderate density: ${warnCellCount} dense spot(s) (peak ${maxDensity.toFixed(1)} st/mm²). Inspect the highlighted regions and test a sample.`
      : `Lower density (peak ${maxDensity.toFixed(1)} st/mm²). Check the file against your machine and test a sample.`;

  return {
    cellSizeMm,
    cells,
    maxDensity,
    maxStitchesInCell,
    warnCellCount,
    dangerCellCount,
    pinholeCount,
    riskLevel,
    summary,
  };
}

// ============================================================================
// 9. Zero-Dependency Printable PDF Thread Chart Generator (PDF 1.4 Binary)
// ============================================================================

function pdfEscape(str) {
  return String(str || '')
    .replace(/×/g, 'x').replace(/[–—]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function rgbPdf(hex) {
  const [r, g, b] = parseHex(hex);
  return `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)}`;
}

export function generateThreadChartPDF(design, options = {}) {
  const stats = getDesignStats(design);
  const density = analyzeDensityHeatmap(design);
  const hoopId = options.hoopId && HOOPS[options.hoopId] ? options.hoopId : (HOOPS[stats.recommendedHoop] ? stats.recommendedHoop : '5x7');
  const hoop = HOOPS[hoopId];
  const title = options.title || design.name || 'StitchHoop Design';
  const dateStr = options.dateStr || new Date().toISOString().slice(0, 10);

  const pageW = 612; // US Letter 8.5 x 11 in
  const pageH = 792;
  const pageStreams = [];

  // ---- Page 1: Header + Summary + Vector Hoop Preview + Thread Stops ----
  const ops = [];
  const text = (x, y, size, str, bold = false, rgb = '0.09 0.11 0.15') => {
    ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb} rg 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${pdfEscape(str)}) Tj ET`);
  };

  // Top Header Banner
  ops.push('0.114 0.208 0.341 rg 36 724 540 42 re f');
  text(48, 748, 15, 'StitchHoop — Embroidery Thread Chart & Production Sheet', true, '1 1 1');
  text(48, 733, 9, `Design: ${title}   |   Date: ${dateStr}   |   100% Local Zero-Upload Studio`, false, '0.84 0.90 0.98');

  // Left Card: Design Specs (x: 36..276, y: 500..710)
  ops.push('0.965 0.973 0.988 rg 36 502 242 208 re f');
  ops.push('0.82 0.86 0.91 RG 0.8 w 36 502 242 208 re S');
  text(48, 692, 11, 'Design Summary', true, '0.114 0.208 0.341');

  const wIn = (stats.widthMm / 25.4).toFixed(2);
  const hIn = (stats.heightMm / 25.4).toFixed(2);
  const specRows = [
    ['Dimensions:', `${stats.widthMm.toFixed(1)} x ${stats.heightMm.toFixed(1)} mm (${wIn}" x ${hIn}")`],
    ['Total Stitches:', `${stats.totalStitches.toLocaleString('en-US')}`],
    ['Color Blocks:', `${stats.colorCount} colors (${stats.colorStops} changes)`],
    ['Jumps / Trims:', `${stats.jumpCount} jumps, ${stats.trimCount} trims`],
    ['Est. Thread:', `${stats.threadMeters.toFixed(1)} m (top + bobbin)`],
    ['Est. Time:', `~${stats.estimatedMinutes} min (at 650 SPM)`],
    ['Selected Hoop:', `${hoop.label}`],
    ['Hoop Fit:', stats.fitsHoops[hoopId] ? 'WITHIN PREVIEW' : 'EXCEEDS SELECTED HOOP'],
    ['Density preview:', `${density.riskLevel === "safe" ? "LOW" : density.riskLevel === "caution" ? "MEDIUM" : "HIGH"} (max ${density.maxDensity.toFixed(1)} st/mm2)`],
  ];
  let sy = 672;
  for (const [k, v] of specRows) {
    text(48, sy, 8.8, k, true, '0.32 0.38 0.47');
    text(124, sy, 8.8, v, false, '0.09 0.11 0.15');
    sy -= 18.5;
  }

  // Right Card: Vector Hoop & Stitch Preview (x: 292..576, y: 502..710)
  const pvX = 292, pvY = 502, pvW = 284, pvH = 208;
  ops.push(`1 1 1 rg ${pvX} ${pvY} ${pvW} ${pvH} re f`);
  ops.push(`0.82 0.86 0.91 RG 0.8 w ${pvX} ${pvY} ${pvW} ${pvH} re S`);
  text(pvX + 10, pvY + pvH - 16, 9.5, `Hoop Preview (${hoop.shortLabel})`, true, '0.114 0.208 0.341');

  const pad = 22;
  const drawW = pvW - pad * 2;
  const drawH = pvH - 36;
  const hoopWUnits = hoop.widthMm * 10;
  const hoopHUnits = hoop.heightMm * 10;
  const maxSpanX = Math.max(hoopWUnits, stats.bounds.width + 60);
  const maxSpanY = Math.max(hoopHUnits, stats.bounds.height + 60);
  const scale = Math.min(drawW / maxSpanX, drawH / maxSpanY);
  const midX = pvX + pvW / 2;
  const midY = pvY + (pvH - 16) / 2;

  // Draw Hoop Frame (dashed)
  const hwPx = (hoopWUnits * scale) / 2;
  const hhPx = (hoopHUnits * scale) / 2;
  ops.push('q');
  ops.push('[4 3] 0 d 0.55 0.62 0.72 RG 0.9 w');
  ops.push(`${(midX - hwPx).toFixed(1)} ${(midY - hhPx).toFixed(1)} ${(hwPx * 2).toFixed(1)} ${(hhPx * 2).toFixed(1)} re S`);
  // Center crosshairs
  ops.push('[] 0 d 0.85 0.88 0.92 RG 0.5 w');
  ops.push(`${(midX - hwPx).toFixed(1)} ${midY.toFixed(1)} m ${(midX + hwPx).toFixed(1)} ${midY.toFixed(1)} l S`);
  ops.push(`${midX.toFixed(1)} ${(midY - hhPx).toFixed(1)} m ${midX.toFixed(1)} ${(midY + hhPx).toFixed(1)} l S`);

  // Render actual design stitches in color
  const totalStitchPts = Math.max(1, stats.totalStitches);
  const stride = totalStitchPts > 5000 ? Math.ceil(totalStitchPts / 5000) : 1;
  ops.push('0.75 w 1 J 1 j');
  for (const blk of stats.blocks) {
    ops.push(`${rgbPdf(blk.color.hex)} RG`);
    let penDown = false;
    let segs = 0;
    let pathBuf = '';
    for (let i = 0; i < blk.stitches.length; i++) {
      const s = blk.stitches[i];
      if (s.cmd !== 'STITCH') {
        if (pathBuf) { ops.push(pathBuf + 'S'); pathBuf = ''; segs = 0; }
        penDown = false;
        continue;
      }
      if (stride > 1 && penDown && i % stride !== 0 && i !== blk.stitches.length - 1) continue;
      const sx = (midX + s.x * scale).toFixed(1);
      const syPdf = (midY - s.y * scale).toFixed(1); // PDF Y is up!
      if (!penDown) {
        pathBuf += `${sx} ${syPdf} m `;
        penDown = true;
      } else {
        pathBuf += `${sx} ${syPdf} l `;
        segs++;
        if (segs >= 40) {
          ops.push(pathBuf + 'S');
          pathBuf = `${sx} ${syPdf} m `;
          segs = 0;
        }
      }
    }
    if (pathBuf && segs > 0) ops.push(pathBuf + 'S');
  }
  ops.push('Q');

  // Thread Sequence Table Header
  const drawTableHeader = (targetOps, topY) => {
    targetOps.push(`0.114 0.208 0.341 rg 36 ${topY} 540 20 re f`);
    const t = (x, str) => targetOps.push(`BT /F2 8.8 Tf 1 1 1 rg 1 0 0 1 ${x} ${(topY + 6).toFixed(1)} Tm (${pdfEscape(str)}) Tj ET`);
    t(44, 'Stop');
    t(76, 'Color');
    t(116, 'Thread Name');
    t(252, 'Brother / Janome');
    t(356, 'Hex');
    t(418, 'Stitches');
    t(476, 'Thread');
    t(534, 'Done');
  };

  text(36, 480, 11.5, 'Color Sequence (Thread Stops)', true, '0.114 0.208 0.341');
  drawTableHeader(ops, 454);

  let rowY = 434;
  let activeOps = ops;

  stats.blocks.forEach((blk, idx) => {
    if (rowY < 56) {
      // Footer & paginate
      activeOps.push(`BT /F1 8 Tf 0.45 0.5 0.58 rg 1 0 0 1 36 30 Tm (Generated locally by StitchHoop - Zero-Upload Embroidery Studio) Tj ET`);
      pageStreams.push(activeOps.join('\n'));
      activeOps = [];
      activeOps.push(`BT /F2 11 Tf 0.114 0.208 0.341 rg 1 0 0 1 36 748 Tm (${pdfEscape(title)} - Color Sequence cont.) Tj ET`);
      drawTableHeader(activeOps, 720);
      rowY = 700;
    }

    if (idx % 2 === 1) {
      activeOps.push(`0.965 0.973 0.988 rg 36 ${(rowY - 5).toFixed(1)} 540 20 re f`);
    }
    activeOps.push(`0.88 0.90 0.94 RG 0.4 w 36 ${(rowY - 5).toFixed(1)} m 576 ${(rowY - 5).toFixed(1)} l S`);

    const bro = closestPaletteEntry(blk.color.hex, BROTHER_PEC_PALETTE);
    const jan = closestPaletteEntry(blk.color.hex, JANOME_JEF_PALETTE);
    const rowText = (x, str, bold = false) => {
      activeOps.push(`BT /${bold ? 'F2' : 'F1'} 8.8 Tf 0.10 0.12 0.16 rg 1 0 0 1 ${x} ${rowY.toFixed(1)} Tm (${pdfEscape(str)}) Tj ET`);
    };

    rowText(48, `#${idx + 1}`, true);
    // Color swatch rectangle
    activeOps.push(`${rgbPdf(blk.color.hex)} rg 78 ${(rowY - 2).toFixed(1)} 24 11 re f`);
    activeOps.push(`0.25 0.28 0.33 RG 0.5 w 78 ${(rowY - 2).toFixed(1)} 24 11 re S`);
    rowText(116, blk.color.name || bro.name);
    rowText(252, `Bro #${bro.code} / Jan #${jan.code}`);
    rowText(356, blk.color.hex);
    rowText(418, blk.stitchCount.toLocaleString('en-US'));
    rowText(476, `${blk.threadMeters.toFixed(2)} m`);
    // Checkbox square
    activeOps.push(`0.35 0.40 0.48 RG 0.7 w 540 ${(rowY - 2).toFixed(1)} 10 10 re S`);

    rowY -= 21;
  });

  activeOps.push(`BT /F1 8 Tf 0.45 0.5 0.58 rg 1 0 0 1 36 30 Tm (Generated 100% locally in your browser by StitchHoop - Zero files uploaded) Tj ET`);
  pageStreams.push(activeOps.join('\n'));

  // Assemble valid PDF 1.4 binary with exact xref byte offsets
  const encoder = new TextEncoder();
  const objects = [];
  const addObj = (bodyStr) => {
    objects.push(bodyStr);
    return objects.length; // 1-based object ID
  };

  const catalogId = addObj(''); // placeholder 1
  const pagesId = addObj('');   // placeholder 2
  const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  const pageIds = [];
  for (const streamStr of pageStreams) {
    const streamBytes = encoder.encode(streamStr);
    const contentId = addObj(`<< /Length ${streamBytes.length} >>\nstream\n${streamStr}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
      `/Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> ` +
      `/Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  const chunks = [];
  let offset = 0;
  const pushStr = (s) => {
    const b = encoder.encode(s);
    chunks.push(b);
    offset += b.length;
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(offset);
    pushStr(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`);
  }

  const xrefOffset = offset;
  pushStr(`xref\n0 ${objects.length + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= objects.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const pdfBytes = new Uint8Array(offset);
  let ptr = 0;
  for (const c of chunks) {
    pdfBytes.set(c, ptr);
    ptr += c.length;
  }
  return pdfBytes;
}

// ============================================================================
// 10. Offline WebCrypto Ed25519 License Verification Gate
// ============================================================================

export function base64UrlToBytes(b64u) {
  if (typeof b64u !== 'string' || !/^[A-Za-z0-9_-]+$/.test(b64u)) {
    throw new Error('Invalid base64url encoding');
  }
  const b64 = b64u.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64u.length % 4)) % 4);
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(b64, 'base64'));
}

export function base64ToBytes(b64) {
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(b64, 'base64'));
}

/**
 * Verifies a `SHPRO-<base64url(payload)>.<base64url(signature)>` license key
 * completely offline using WebCrypto Ed25519 (`crypto.subtle`).
 */
export async function verifyLicenseKey(licenseKey, publicKeyB64U, nowDate = new Date()) {
  try {
    const trimmed = String(licenseKey || '').trim();
    if (!trimmed.startsWith('SHPRO-')) {
      return { valid: false, reason: 'License key must start with SHPRO-' };
    }
    const body = trimmed.slice('SHPRO-'.length);
    const parts = body.split('.');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return { valid: false, reason: 'Malformed license key structure' };
    }
    const [payloadB64, sigB64] = parts;
    const pubBytes = base64UrlToBytes(publicKeyB64U);
    const sigBytes = base64UrlToBytes(sigB64);
    const payloadBytes = base64UrlToBytes(payloadB64);

    if (pubBytes.length !== 32 || sigBytes.length !== 64) {
      return { valid: false, reason: 'Invalid Ed25519 key or signature length' };
    }

    const subtle = globalThis.crypto?.subtle;
    if (!subtle) {
      return { valid: false, reason: 'WebCrypto API unavailable in this environment' };
    }

    const pubKey = await subtle.importKey('raw', pubBytes, 'Ed25519', false, ['verify']);
    const msgBytes = new TextEncoder().encode(`SHPRO.${payloadB64}`);
    const sigOk = await subtle.verify('Ed25519', pubKey, sigBytes, msgBytes);

    if (!sigOk) {
      return { valid: false, reason: 'Invalid cryptographic signature' };
    }

    // Public test credentials from early releases must not confer paid access.
    // Match only those exact, signed payloads, never names, prefixes or purchase dates.
    const retired = [
      '0c202e464287ec8776decb00868b36c5f1622682eeeb977ccb3b5031b36acf04',
      '7a2dee19ab089e93ad6bcf2908d53eb48962178e45ceacaeaf6613a39d177a01',
    ];
    const fingerprint = new Uint8Array(await globalThis.crypto.subtle.digest(
      'SHA-256', new TextEncoder().encode(payloadB64)
    ));
    if (retired.includes(Array.from(fingerprint, octet => octet.toString(16).padStart(2, '0')).join(''))) {
      return { valid: false, reason: 'This published test credential cannot activate a purchase. Please use your receipt.', payload: null };
    }

    const payload = JSON.parse(new TextDecoder().decode(payloadBytes));
    if (payload.iss !== 'stitchhoop') {
      return { valid: false, reason: 'License issuer mismatch' };
    }
    if (payload.p !== 'lifetime' && payload.p !== 'weekend') {
      return { valid: false, reason: 'Unsupported license plan' };
    }
    if (payload.exp !== null && payload.exp !== undefined) {
      const expTime = Date.parse(`${payload.exp}T23:59:59Z`);
      if (Number.isNaN(expTime) || nowDate.getTime() > expTime) {
        return { valid: false, reason: `Weekend Pass expired on ${payload.exp}` };
      }
    }

    return {
      valid: true,
      plan: payload.p,
      sub: payload.sub || 'stitchhoop-pro',
      iat: payload.iat || null,
      exp: payload.exp ?? null,
    };
  } catch (err) {
    return { valid: false, reason: err?.message || 'License verification error' };
  }
}
