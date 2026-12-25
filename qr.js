'use strict';

// Zero-dependency ISO/IEC 18004 QR Code encoder (Byte mode, UTF-8, Versions 1-10, ECC L/M/Q/H).
// Written from scratch for 100% offline, local Wi-Fi QR generation.
(function (root) {
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  }

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const res = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      res.copyWithin(0, 1);
      res[ecLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j++) {
          res[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return res;
  }

  // [ecPerBlock, g1Count, g1Data, g2Count, g2Data]
  const RS_TABLE = {
    L: [
      null,
      [7, 1, 19, 0, 0],
      [10, 1, 34, 0, 0],
      [15, 1, 55, 0, 0],
      [20, 1, 80, 0, 0],
      [26, 1, 108, 0, 0],
      [18, 2, 68, 0, 0],
      [20, 2, 78, 0, 0],
      [24, 2, 97, 0, 0],
      [30, 2, 116, 0, 0],
      [18, 2, 68, 2, 69]
    ],
    M: [
      null,
      [10, 1, 16, 0, 0],
      [16, 1, 28, 0, 0],
      [26, 1, 44, 0, 0],
      [18, 2, 32, 0, 0],
      [24, 2, 43, 0, 0],
      [16, 4, 27, 0, 0],
      [18, 4, 31, 0, 0],
      [22, 2, 38, 2, 39],
      [22, 3, 36, 2, 37],
      [26, 4, 43, 1, 44]
    ],
    Q: [
      null,
      [13, 1, 13, 0, 0],
      [22, 1, 22, 0, 0],
      [18, 2, 17, 0, 0],
      [26, 2, 24, 0, 0],
      [18, 2, 15, 2, 16],
      [24, 4, 19, 0, 0],
      [18, 2, 14, 4, 15],
      [22, 4, 18, 2, 19],
      [20, 4, 16, 4, 17],
      [24, 6, 19, 2, 20]
    ],
    H: [
      null,
      [17, 1, 9, 0, 0],
      [28, 1, 16, 0, 0],
      [22, 2, 13, 0, 0],
      [16, 4, 9, 0, 0],
      [22, 2, 11, 2, 12],
      [28, 4, 15, 0, 0],
      [26, 4, 13, 1, 14],
      [26, 4, 14, 2, 15],
      [24, 4, 12, 4, 13],
      [28, 6, 15, 2, 16]
    ]
  };

  const ECC_FORMAT_BITS = { L: 1, M: 0, Q: 3, H: 2 };
  const ALIGN_POS = [
    [],
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50]
  ];

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        const c2 = str.charCodeAt(++i);
        const cp = 0x10000 + (((c - 0xd800) << 10) | (c2 - 0xdc00));
        out.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 0x3f),
          0x80 | ((cp >> 6) & 0x3f),
          0x80 | (cp & 0x3f)
        );
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return new Uint8Array(out);
  }

  function dataCapacityBytes(version, ecc) {
    const [, g1c, g1d, g2c, g2d] = RS_TABLE[ecc][version];
    return g1c * g1d + g2c * g2d;
  }

  function chooseVersion(byteLen, ecc) {
    for (let v = 1; v <= 10; v++) {
      const countBits = v <= 9 ? 8 : 16;
      const totalBits = 4 + countBits + byteLen * 8;
      if (Math.ceil(totalBits / 8) <= dataCapacityBytes(v, ecc)) return v;
    }
    return -1;
  }

  function encodeDataCodewords(bytes, version, ecc) {
    const capacity = dataCapacityBytes(version, ecc);
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode indicator
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    const maxBits = capacity * 8;
    const terminator = Math.min(4, maxBits - bits.length);
    pushBits(0, terminator);
    while (bits.length % 8 !== 0) bits.push(0);
    const out = new Uint8Array(capacity);
    let idx = 0;
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      out[idx++] = b;
    }
    let padToggle = 0;
    while (idx < capacity) {
      out[idx++] = padToggle ? 0x11 : 0xec;
      padToggle ^= 1;
    }
    return out;
  }

  function interleaveBlocks(data, version, ecc) {
    const [ecLen, g1c, g1d, g2c, g2d] = RS_TABLE[ecc][version];
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let i = 0; i < g1c; i++) {
      const blk = data.slice(offset, offset + g1d);
      offset += g1d;
      dataBlocks.push(blk);
      ecBlocks.push(rsRemainder(blk, ecLen));
    }
    for (let i = 0; i < g2c; i++) {
      const blk = data.slice(offset, offset + g2d);
      offset += g2d;
      dataBlocks.push(blk);
      ecBlocks.push(rsRemainder(blk, ecLen));
    }
    const maxDataLen = Math.max(g1d, g2d);
    const out = [];
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) if (i < blk.length) out.push(blk[i]);
    }
    for (let i = 0; i < ecLen; i++) {
      for (const blk of ecBlocks) out.push(blk[i]);
    }
    return out;
  }

  function bchFormat(ecc, mask) {
    const data = (ECC_FORMAT_BITS[ecc] << 3) | mask;
    let rem = data << 10;
    const gen = 0x537;
    for (let i = 14; i >= 10; i--) {
      if ((rem >>> i) & 1) rem ^= gen << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function bchVersion(version) {
    let rem = version << 12;
    const gen = 0x1f25;
    for (let i = 17; i >= 12; i--) {
      if ((rem >>> i) & 1) rem ^= gen << (i - 12);
    }
    return (version << 12) | rem;
  }

  function createMatrix(size) {
    const modules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
    return { modules, isFunc };
  }

  function setFunc(grid, r, c, dark) {
    grid.modules[r][c] = dark ? 1 : 0;
    grid.isFunc[r][c] = 1;
  }

  function drawFinder(grid, size, row, col) {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = row + dr;
        const c = col + dc;
        if (r < 0 || c < 0 || r >= size || c >= size) continue;
        const inCore = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark = inCore && (
          dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
        );
        setFunc(grid, r, c, dark);
      }
    }
  }

  function drawAlignment(grid, row, col) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
        setFunc(grid, row + dr, col + dc, dark);
      }
    }
  }

  function drawFormatInfo(grid, size, ecc, mask) {
    const bits = bchFormat(ecc, mask);
    const bit = i => ((bits >>> i) & 1) === 1;
    // Around top-left finder
    for (let i = 0; i <= 5; i++) setFunc(grid, 8, i, bit(14 - i));
    setFunc(grid, 8, 7, bit(8));
    setFunc(grid, 8, 8, bit(7));
    setFunc(grid, 7, 8, bit(6));
    for (let i = 0; i <= 5; i++) setFunc(grid, 5 - i, 8, bit(5 - i));
    // Bottom-left and top-right
    for (let i = 0; i <= 6; i++) setFunc(grid, size - 1 - i, 8, bit(14 - i));
    for (let i = 0; i <= 7; i++) setFunc(grid, 8, size - 8 + i, bit(7 - i));
    // Dark module
    setFunc(grid, size - 8, 8, true);
  }

  function drawVersionInfo(grid, size, version) {
    if (version < 7) return;
    const bits = bchVersion(version);
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunc(grid, a, b, dark);
      setFunc(grid, b, a, dark);
    }
  }

  function buildBaseGrid(version, ecc) {
    const size = version * 4 + 17;
    const grid = createMatrix(size);
    drawFinder(grid, size, 0, 0);
    drawFinder(grid, size, 0, size - 7);
    drawFinder(grid, size, size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      const dark = i % 2 === 0;
      setFunc(grid, 6, i, dark);
      setFunc(grid, i, 6, dark);
    }

    // Alignment patterns
    const pos = ALIGN_POS[version];
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        const last = pos.length - 1;
        if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
        drawAlignment(grid, pos[i], pos[j]);
      }
    }

    // Reserve format info (drawn per mask) and version info
    drawFormatInfo(grid, size, ecc, 0);
    drawVersionInfo(grid, size, version);
    return { grid, size };
  }

  function placeDataBits(grid, size, codewords) {
    const bits = [];
    for (const cw of codewords) {
      for (let i = 7; i >= 0; i--) bits.push((cw >>> i) & 1);
    }
    let idx = 0;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let lr = 0; lr < 2; lr++) {
          const c = right - lr;
          if (!grid.isFunc[r][c]) {
            grid.modules[r][c] = idx < bits.length ? bits[idx++] : 0;
          }
        }
      }
      upward = !upward;
    }
  }

  function maskBit(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function penaltyScore(modules, size) {
    let score = 0;
    // N1: 5+ consecutive same color in rows and columns
    for (let r = 0; r < size; r++) {
      let runLen = 1;
      for (let c = 1; c < size; c++) {
        if (modules[r][c] === modules[r][c - 1]) {
          runLen++;
          if (runLen === 5) score += 3;
          else if (runLen > 5) score += 1;
        } else runLen = 1;
      }
    }
    for (let c = 0; c < size; c++) {
      let runLen = 1;
      for (let r = 1; r < size; r++) {
        if (modules[r][c] === modules[r - 1][c]) {
          runLen++;
          if (runLen === 5) score += 3;
          else if (runLen > 5) score += 1;
        } else runLen = 1;
      }
    }
    // N2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = modules[r][c];
        if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
          score += 3;
        }
      }
    }
    // N3: finder-like patterns
    const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    const matchAt = (arr, start, pat) => {
      for (let i = 0; i < 11; i++) if (arr[start + i] !== pat[i]) return false;
      return true;
    };
    for (let r = 0; r < size; r++) {
      const row = modules[r];
      for (let c = 0; c <= size - 11; c++) {
        if (matchAt(row, c, p1) || matchAt(row, c, p2)) score += 40;
      }
    }
    const col = new Uint8Array(size);
    for (let c = 0; c < size; c++) {
      for (let r = 0; r < size; r++) col[r] = modules[r][c];
      for (let r = 0; r <= size - 11; r++) {
        if (matchAt(col, r, p1) || matchAt(col, r, p2)) score += 40;
      }
    }
    // N4: dark module balance
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) dark += modules[r][c];
    }
    const pct = (dark * 100) / (size * size);
    const prev5 = Math.floor(Math.abs(pct - 50) / 5);
    score += prev5 * 10;
    return score;
  }

  function QrEncode(text, ecc = 'M') {
    const level = Object.hasOwn(RS_TABLE, ecc) ? ecc : 'M';
    const bytes = utf8Bytes(String(text ?? ''));
    let chosenEcc = level;
    let version = chooseVersion(bytes.length, chosenEcc);
    if (version < 0 && chosenEcc !== 'L') {
      chosenEcc = 'L';
      version = chooseVersion(bytes.length, 'L');
    }
    if (version < 0) {
      throw Error('Text is too long for QR Code (max 271 UTF-8 bytes at level L).');
    }

    const data = encodeDataCodewords(bytes, version, chosenEcc);
    const codewords = interleaveBlocks(data, version, chosenEcc);
    const { grid: base, size } = buildBaseGrid(version, chosenEcc);
    placeDataBits(base, size, codewords);

    let bestMask = 0;
    let bestScore = Infinity;
    let bestModules = null;

    for (let mask = 0; mask < 8; mask++) {
      const candidate = {
        modules: base.modules.map(row => new Uint8Array(row)),
        isFunc: base.isFunc
      };
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!candidate.isFunc[r][c] && maskBit(mask, r, c)) {
            candidate.modules[r][c] ^= 1;
          }
        }
      }
      drawFormatInfo(candidate, size, chosenEcc, mask);
      const score = penaltyScore(candidate.modules, size);
      if (score < bestScore) {
        bestScore = score;
        bestMask = mask;
        bestModules = candidate.modules;
      }
    }

    return {
      version,
      size,
      ecc: chosenEcc,
      mask: bestMask,
      modules: bestModules.map(row => Array.from(row, v => v === 1))
    };
  }

  function escapeWifiField(value) {
    return String(value ?? '').replace(/([\\;,:"])/g, '\\$1');
  }

  function buildWifiPayload(options) {
    const rawType = String(options?.encryption || 'WPA').toUpperCase();
    const type = rawType === 'WEP' || rawType === 'NOPASS' ? rawType : 'WPA';
    const typeToken = type === 'NOPASS' ? 'nopass' : type;
    const ssid = escapeWifiField(options?.ssid || '');
    const password = escapeWifiField(options?.password || '');
    const hidden = Boolean(options?.hidden);
    let out = 'WIFI:T:' + typeToken + ';S:' + ssid + ';';
    if (typeToken !== 'nopass' && password) out += 'P:' + password + ';';
    if (hidden) out += 'H:true;';
    out += ';';
    return out;
  }

  root.QrEncode = QrEncode;
  root.escapeWifiField = escapeWifiField;
  root.buildWifiPayload = buildWifiPayload;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { QrEncode, escapeWifiField, buildWifiPayload };
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
