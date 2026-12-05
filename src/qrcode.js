(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.FunkoQR = factory();
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  // Tabela QR Code Nível M (ISO/IEC 18004) - Versões 1 a 6
  const VERSION_SPECS = [
    null,
    { ver: 1, size: 21, totalCw: 26, dataCw: 16, ecPerBlock: 10, blocks: 1, blockData: 16, maxBytes: 14, align: [] },
    { ver: 2, size: 25, totalCw: 44, dataCw: 28, ecPerBlock: 16, blocks: 1, blockData: 28, maxBytes: 26, align: [6, 18] },
    { ver: 3, size: 29, totalCw: 70, dataCw: 44, ecPerBlock: 26, blocks: 1, blockData: 44, maxBytes: 42, align: [6, 22] },
    { ver: 4, size: 33, totalCw: 100, dataCw: 64, ecPerBlock: 18, blocks: 2, blockData: 32, maxBytes: 62, align: [6, 26] },
    { ver: 5, size: 37, totalCw: 134, dataCw: 86, ecPerBlock: 24, blocks: 2, blockData: 43, maxBytes: 84, align: [6, 30] },
    { ver: 6, size: 41, totalCw: 172, dataCw: 108, ecPerBlock: 16, blocks: 4, blockData: 27, maxBytes: 106, align: [6, 34] },
  ];

  // Tabelas GF(256) com polinômio 0x11d (285)
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      GF_EXP[i] = GF_EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEC(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const buf = new Uint8Array(data.length + ecCount);
    buf.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = buf[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          buf[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return buf.slice(data.length);
  }

  function encodeUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const out = [];
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      out.push(c & 0xff);
    }
    return out;
  }

  function buildCodewords(text) {
    const clean = String(text || 'https://instagram.com').trim() || 'https://instagram.com';
    let bytes = encodeUtf8Bytes(clean);
    if (bytes.length > 106) bytes = bytes.slice(0, 106);

    let spec = VERSION_SPECS[6];
    for (let v = 1; v <= 6; v++) {
      if (bytes.length <= VERSION_SPECS[v].maxBytes) {
        spec = VERSION_SPECS[v];
        break;
      }
    }

    // Stream de bits: Modo Byte (0100), contagem (8 bits), dados, terminador
    const bits = [];
    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >> i) & 1);
      }
    }
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    const maxDataBits = spec.dataCw * 8;
    const termLen = Math.min(4, maxDataBits - bits.length);
    for (let i = 0; i < termLen; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const padBytes = [0xec, 0x11];
    let padIdx = 0;
    while (bits.length < maxDataBits) {
      pushBits(padBytes[padIdx % 2], 8);
      padIdx += 1;
    }

    const dataCodewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataCodewords.push(b);
    }

    // Dividir em blocos e gerar ECC
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < spec.blocks; b++) {
      const start = b * spec.blockData;
      const slice = dataCodewords.slice(start, start + spec.blockData);
      dataBlocks.push(slice);
      ecBlocks.push(Array.from(rsComputeEC(slice, spec.ecPerBlock)));
    }

    // Intercalar blocos
    const finalCw = [];
    for (let i = 0; i < spec.blockData; i++) {
      for (let b = 0; b < spec.blocks; b++) finalCw.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (let b = 0; b < spec.blocks; b++) finalCw.push(ecBlocks[b][i]);
    }

    return { spec, codewords: finalCw };
  }

  function createEmptyMatrix(size) {
    const modules = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const reserved = Array.from({ length: size }, () => new Uint8Array(size).fill(0));
    return { size, modules, reserved };
  }

  function setFunctionModule(mat, r, c, val) {
    if (r < 0 || c < 0 || r >= mat.size || c >= mat.size) return;
    mat.modules[r][c] = val ? 1 : 0;
    mat.reserved[r][c] = 1;
  }

  function drawFinderPattern(mat, topR, topC) {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = topR + dr;
        const c = topC + dc;
        if (r < 0 || c < 0 || r >= mat.size || c >= mat.size) continue;
        const inBorder = dr === -1 || dr === 7 || dc === -1 || dc === 7;
        const inOuter = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunctionModule(mat, r, c, !inBorder && (inOuter || inInner));
      }
    }
  }

  function drawAlignmentPattern(mat, cr, cc) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const onEdge = Math.abs(dr) === 2 || Math.abs(dc) === 2;
        const isCenter = dr === 0 && dc === 0;
        setFunctionModule(mat, cr + dr, cc + dc, onEdge || isCenter);
      }
    }
  }

  function reserveFormatAreas(mat) {
    const n = mat.size;
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        setFunctionModule(mat, 8, i, 0);
        setFunctionModule(mat, i, 8, 0);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFunctionModule(mat, 8, n - 1 - i, 0);
      if (i < 7) setFunctionModule(mat, n - 1 - i, 8, 0);
    }
    // Módulo escuro fixo
    setFunctionModule(mat, n - 8, 8, 1);
  }

  function placeDataBits(mat, codewords) {
    const n = mat.size;
    const allBits = [];
    for (let i = 0; i < codewords.length; i++) {
      for (let b = 7; b >= 0; b--) {
        allBits.push((codewords[i] >> b) & 1);
      }
    }

    let bitIdx = 0;
    let upward = true;
    for (let col = n - 1; col >= 1; col -= 2) {
      if (col === 6) col = 5;
      for (let step = 0; step < n; step++) {
        const r = upward ? n - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!mat.reserved[r][c]) {
            const bit = bitIdx < allBits.length ? allBits[bitIdx] : 0;
            mat.modules[r][c] = bit;
            bitIdx += 1;
          }
        }
      }
      upward = !upward;
    }
  }

  function maskCondition(maskId, r, c) {
    switch (maskId) {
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

  function applyFormatBits(modules, size, maskId) {
    // Nível M = 00 -> 5 bits = (00 << 3) | maskId
    const data = maskId & 0x07; // 00xxx porque EC Level M = 00
    let rem = data << 10;
    for (let i = 4; i >= 0; i--) {
      if ((rem >> (i + 10)) & 1) rem ^= 0x537 << i;
    }
    const format = ((data << 10) | rem) ^ 0x5412;

    const getBit = (idx) => (format >> idx) & 1;

    // Cópia 1 (canto superior esquerdo)
    for (let i = 0; i <= 5; i++) modules[8][i] = getBit(14 - i);
    modules[8][7] = getBit(8);
    modules[8][8] = getBit(7);
    modules[7][8] = getBit(6);
    for (let i = 0; i <= 5; i++) modules[5 - i][8] = getBit(5 - i);

    // Cópia 2 (inferior esquerda e superior direita)
    for (let i = 0; i <= 6; i++) modules[size - 1 - i][8] = getBit(14 - i);
    for (let i = 0; i <= 7; i++) modules[8][size - 8 + i] = getBit(7 - i);
  }

  function penaltyScore(modules, size) {
    let score = 0;
    // Regra 1: 5+ módulos da mesma cor em linha/coluna
    for (let r = 0; r < size; r++) {
      let runColor = modules[r][0];
      let runLen = 1;
      for (let c = 1; c < size; c++) {
        if (modules[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    for (let c = 0; c < size; c++) {
      let runColor = modules[0][c];
      let runLen = 1;
      for (let r = 1; r < size; r++) {
        if (modules[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = modules[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    // Regra 2: blocos 2x2
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = modules[r][c];
        if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
          score += 3;
        }
      }
    }
    // Regra 4: proporção escuro/claro
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) if (modules[r][c]) dark++;
    }
    const pct = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  const qrCache = new Map();

  function generateMatrix(text) {
    const key = String(text || 'https://instagram.com');
    if (qrCache.has(key)) return qrCache.get(key);

    const { spec, codewords } = buildCodewords(key);
    const n = spec.size;
    const base = createEmptyMatrix(n);

    drawFinderPattern(base, 0, 0);
    drawFinderPattern(base, 0, n - 7);
    drawFinderPattern(base, n - 7, 0);

    // Timing patterns
    for (let i = 8; i < n - 8; i++) {
      setFunctionModule(base, 6, i, i % 2 === 0);
      setFunctionModule(base, i, 6, i % 2 === 0);
    }

    // Alignment patterns
    if (spec.align.length >= 2) {
      for (const r of spec.align) {
        for (const c of spec.align) {
          if (base.reserved[r][c]) continue;
          drawAlignmentPattern(base, r, c);
        }
      }
    }

    reserveFormatAreas(base);
    placeDataBits(base, codewords);

    let bestScore = Infinity;
    let bestModules = null;

    for (let maskId = 0; maskId < 8; maskId++) {
      const candidate = base.modules.map((row) => new Uint8Array(row));
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!base.reserved[r][c] && maskCondition(maskId, r, c)) {
            candidate[r][c] ^= 1;
          }
        }
      }
      applyFormatBits(candidate, n, maskId);
      const sc = penaltyScore(candidate, n);
      if (sc < bestScore) {
        bestScore = sc;
        bestModules = candidate;
      }
    }

    const res = {
      version: spec.ver,
      size: n,
      modules: bestModules.map((row) => Array.from(row, (v) => v === 1)),
    };
    if (qrCache.size > 80) qrCache.clear();
    qrCache.set(key, res);
    return res;
  }

  function drawQrCanvas(ctx, text, x, y, sizePx, fgColor, bgColor) {
    const qr = generateMatrix(text);
    const quiet = 2;
    const cell = sizePx / (qr.size + quiet * 2);

    ctx.save();
    ctx.fillStyle = bgColor || '#ffffff';
    ctx.fillRect(x, y, sizePx, sizePx);
    ctx.fillStyle = fgColor || '#0f172a';
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          ctx.fillRect(
            x + (c + quiet) * cell,
            y + (r + quiet) * cell,
            Math.ceil(cell * 100) / 100 + 0.05,
            Math.ceil(cell * 100) / 100 + 0.05
          );
        }
      }
    }
    ctx.restore();
  }

  return {
    generateMatrix,
    drawQrCanvas,
  };
});
