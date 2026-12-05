(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./dieline.js'), require('./renderer.js'));
  } else {
    root.FunkoPdfExporter = factory(root.FunkoDieline, root.FunkoRenderer);
  }
})(typeof window !== 'undefined' ? window : globalThis, function (Dieline, Renderer) {
  'use strict';

  const PT_PER_MM = 72 / 25.4;

  function fmt(n) {
    return (Math.round(n * 1000) / 1000).toString();
  }

  function mmToPt(mm) {
    return mm * PT_PER_MM;
  }

  function base64ToBytes(b64) {
    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(b64, 'base64'));
    }
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function dataUrlToBytes(dataUrl) {
    const idx = dataUrl.indexOf(',');
    return base64ToBytes(idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl);
  }

  function buildPdfWindowOps(wl, pageHmm) {
    const x = wl.x;
    const y = wl.y;
    const w = wl.w;
    const h = wl.h;
    const rad = Math.max(0, Math.min(wl.radius, w / 2, h / 2));
    const useCurve = wl.style === 'funko_curve' && !wl.openLeft;
    const curveW = useCurve ? Math.min(w * 0.24, Math.max(14, h * 0.26)) : 0;
    const curveH = useCurve ? Math.min(h * 0.26, Math.max(14, h * 0.28)) : 0;

    const px = (mx) => fmt(mmToPt(mx));
    const py = (my) => fmt(mmToPt(pageHmm - my));
    const quadToCubic = (x0, y0, qx, qy, x1, y1) => {
      const c1x = x0 + (2 / 3) * (qx - x0);
      const c1y = y0 + (2 / 3) * (qy - y0);
      const c2x = x1 + (2 / 3) * (qx - x1);
      const c2y = y1 + (2 / 3) * (qy - y1);
      return `${px(c1x)} ${py(c1y)} ${px(c2x)} ${py(c2y)} ${px(x1)} ${py(y1)} c`;
    };

    const ops = [];
    if (wl.openLeft) ops.push(`${px(x)} ${py(y)} m`);
    else ops.push(`${px(x + rad)} ${py(y)} m`);

    if (wl.openRight) {
      ops.push(`${px(x + w)} ${py(y)} l`);
      ops.push(`${px(x + w)} ${py(y + h)} l`);
    } else {
      ops.push(`${px(x + w - rad)} ${py(y)} l`);
      ops.push(quadToCubic(x + w - rad, y, x + w, y, x + w, y + rad));
      ops.push(`${px(x + w)} ${py(y + h - rad)} l`);
      ops.push(quadToCubic(x + w, y + h - rad, x + w, y + h, x + w - rad, y + h));
    }

    if (wl.openLeft) {
      ops.push(`${px(x)} ${py(y + h)} l`);
      ops.push(`${px(x)} ${py(y)} l`);
    } else if (useCurve) {
      ops.push(`${px(x + curveW + rad)} ${py(y + h)} l`);
      ops.push(`${px(x + curveW * 0.35)} ${py(y + h)} ${px(x + curveW * 0.65)} ${py(y + h - curveH)} ${px(x)} ${py(y + h - curveH)} c`);
      ops.push(`${px(x)} ${py(y + rad)} l`);
      ops.push(quadToCubic(x, y + rad, x, y, x + rad, y));
    } else {
      ops.push(`${px(x + rad)} ${py(y + h)} l`);
      ops.push(quadToCubic(x + rad, y + h, x, y + h, x, y + h - rad));
      ops.push(`${px(x)} ${py(y + rad)} l`);
      ops.push(quadToCubic(x, y + rad, x, y, x + rad, y));
    }
    ops.push('h S');
    return ops.join('\n');
  }

  function buildPdfCircleOps(cx, cy, r, pageHmm) {
    const k = 0.55228475 * r;
    const px = (mx) => fmt(mmToPt(mx));
    const py = (my) => fmt(mmToPt(pageHmm - my));
    return [
      `${px(cx + r)} ${py(cy)} m`,
      `${px(cx + r)} ${py(cy + k)} ${px(cx + k)} ${py(cy + r)} ${px(cx)} ${py(cy + r)} c`,
      `${px(cx - k)} ${py(cy + r)} ${px(cx - r)} ${py(cy + k)} ${px(cx - r)} ${py(cy)} c`,
      `${px(cx - r)} ${py(cy - k)} ${px(cx - k)} ${py(cy - r)} ${px(cx)} ${py(cy - r)} c`,
      `${px(cx + k)} ${py(cy - r)} ${px(cx + r)} ${py(cy - k)} ${px(cx + r)} ${py(cy)} c`,
      'h S',
    ].join('\n');
  }

  function buildPageVectorStream(page) {
    const pageWmm = page.pageWmm;
    const pageHmm = page.pageHmm;
    const pageWpt = mmToPt(pageWmm);
    const pageHpt = mmToPt(pageHmm);
    const px = (mx) => fmt(mmToPt(mx));
    const py = (my) => fmt(mmToPt(pageHmm - my));
    const lines = [];

    // Imagem JPEG 300/150 DPI ocupando 100% da página
    lines.push('q');
    lines.push(`${fmt(pageWpt)} 0 0 ${fmt(pageHpt)} 0 0 cm`);
    lines.push('/Im1 Do');
    lines.push('Q');

    // Marcas de registro Silhouette / Cricut em vetor puro
    if (page.silhouetteMarks) {
      lines.push('q');
      lines.push('0.06 0.09 0.16 rg');
      lines.push('0.06 0.09 0.16 RG');
      lines.push(`${fmt(mmToPt(0.5))} w`);
      // Quadrado 5x5 mm em (10, 10)
      lines.push(`${px(10)} ${py(15)} ${fmt(mmToPt(5))} ${fmt(mmToPt(5))} re f`);
      // L superior direito
      lines.push(`${px(pageWmm - 22)} ${py(10)} m ${px(pageWmm - 10)} ${py(10)} l ${px(pageWmm - 10)} ${py(22)} l S`);
      // L inferior esquerdo
      lines.push(`${px(10)} ${py(pageHmm - 26)} m ${px(10)} ${py(pageHmm - 14)} l ${px(22)} ${py(pageHmm - 14)} l S`);
      lines.push('Q');
    }

    const guidesMode = page.guidesMode || 'full';
    if (guidesMode !== 'none' && page.vectors) {
      const vec = page.vectors;
      const isAcetate = page.kind === 'acetate';
      const isFull = guidesMode === 'full';
      const cutRgb = isAcetate ? '0.06 0.09 0.16' : isFull ? '0.88 0.11 0.28' : '0.28 0.33 0.41';
      const creaseRgb = isAcetate ? '0.88 0.11 0.28' : isFull ? '0.01 0.52 0.78' : '0.39 0.45 0.54';
      const lwPt = mmToPt(isFull ? 0.32 : 0.22);

      // Vincos tracejados vetoriais
      if (vec.creaseLines && vec.creaseLines.length > 0) {
        lines.push('q');
        lines.push(`${creaseRgb} RG`);
        lines.push(`${fmt(lwPt)} w`);
        lines.push(`[${fmt(mmToPt(3))} ${fmt(mmToPt(2))}] 0 d`);
        vec.creaseLines.forEach(([x1, y1, x2, y2]) => {
          lines.push(`${px(x1)} ${py(y1)} m ${px(x2)} ${py(y2)} l S`);
        });
        lines.push('Q');
      }

      // Cortes sólidos vetoriais
      if ((vec.cutLines && vec.cutLines.length > 0) || (vec.circles && vec.circles.length > 0)) {
        lines.push('q');
        lines.push(`${cutRgb} RG`);
        lines.push(`${fmt(lwPt)} w`);
        lines.push('[] 0 d');
        (vec.cutLines || []).forEach(([x1, y1, x2, y2]) => {
          lines.push(`${px(x1)} ${py(y1)} m ${px(x2)} ${py(y2)} l S`);
        });
        (vec.circles || []).forEach((c) => {
          lines.push(buildPdfCircleOps(c.cx, c.cy, c.r, pageHmm));
        });
        lines.push('Q');
      }

      // Corte do visor (com clip retangular se mosaico)
      if (vec.windowCuts && vec.windowCuts.length > 0) {
        lines.push('q');
        if (page.mosaic) {
          const m = page.mosaic;
          lines.push(`${px(m.clipX)} ${py(m.clipY + m.clipH)} ${fmt(mmToPt(m.clipW))} ${fmt(mmToPt(m.clipH))} re W n`);
        }
        if (isAcetate) {
          lines.push('0.01 0.52 0.78 RG');
          lines.push(`${fmt(mmToPt(0.28))} w`);
          lines.push(`[${fmt(mmToPt(3))} ${fmt(mmToPt(2))}] 0 d`);
        } else {
          lines.push(`${cutRgb} RG`);
          lines.push(`${fmt(lwPt)} w`);
          lines.push('[] 0 d');
        }
        vec.windowCuts.forEach((wl) => {
          lines.push(buildPdfWindowOps(wl, pageHmm));
        });
        lines.push('Q');
      }

      // Emendas e cruzetas de registro do Mosaico
      if ((vec.seamLines && vec.seamLines.length > 0) || (vec.regCrosses && vec.regCrosses.length > 0)) {
        lines.push('q');
        lines.push('0.02 0.59 0.41 RG');
        lines.push(`${fmt(mmToPt(0.28))} w`);
        if (vec.seamLines && vec.seamLines.length > 0) {
          lines.push(`[${fmt(mmToPt(4))} ${fmt(mmToPt(2.5))}] 0 d`);
          vec.seamLines.forEach(([x1, y1, x2, y2]) => {
            lines.push(`${px(x1)} ${py(y1)} m ${px(x2)} ${py(y2)} l S`);
          });
        }
        lines.push('[] 0 d');
        (vec.regCrosses || []).forEach(([cx, cy]) => {
          const r = 2.6;
          lines.push(buildPdfCircleOps(cx, cy, r, pageHmm));
          lines.push(`${px(cx - r * 1.4)} ${py(cy)} m ${px(cx + r * 1.4)} ${py(cy)} l S`);
          lines.push(`${px(cx)} ${py(cy - r * 1.4)} m ${px(cx)} ${py(cy + r * 1.4)} l S`);
        });
        lines.push('Q');
      }

      // Régua vetorial de conferência 50 mm exatos
      const rx = pageWmm - 58;
      const ry = pageHmm - 4.8;
      lines.push('q');
      lines.push('0.2 0.25 0.33 RG');
      lines.push(`${fmt(mmToPt(0.24))} w`);
      lines.push(`${px(rx)} ${py(ry)} m ${px(rx + 50)} ${py(ry)} l S`);
      for (let mm = 0; mm <= 50; mm += 5) {
        const th = mm % 10 === 0 ? 2.4 : 1.4;
        lines.push(`${px(rx + mm)} ${py(ry)} m ${px(rx + mm)} ${py(ry - th)} l S`);
      }
      lines.push('Q');
    }

    return lines.join('\n') + '\n';
  }

  function buildPdfFromPages(pageInputs) {
    const encoder = new TextEncoder();
    const chunks = [];
    let byteOffset = 0;
    const offsets = [0];

    function pushBytes(u8) {
      chunks.push(u8);
      byteOffset += u8.length;
    }

    function pushStr(str) {
      pushBytes(encoder.encode(str));
    }

    const numPages = pageInputs.length;
    const pageObjIds = [];
    for (let i = 0; i < numPages; i++) {
      pageObjIds.push(4 + i * 3);
    }

    pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    offsets[1] = byteOffset;
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    offsets[2] = byteOffset;
    pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${numPages} >>\nendobj\n`);

    offsets[3] = byteOffset;
    pushStr('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n');

    for (let i = 0; i < numPages; i++) {
      const p = pageInputs[i];
      const pageId = 4 + i * 3;
      const contentId = pageId + 1;
      const imageId = pageId + 2;

      const pageWpt = mmToPt(p.pageWmm);
      const pageHpt = mmToPt(p.pageHmm);
      const streamStr = buildPageVectorStream(p);
      const streamBytes = encoder.encode(streamStr);

      offsets[pageId] = byteOffset;
      pushStr(
        `${pageId} 0 obj\n` +
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fmt(pageWpt)} ${fmt(pageHpt)}] ` +
        `/Resources << /XObject << /Im1 ${imageId} 0 R >> /Font << /F1 3 0 R >> >> ` +
        `/Contents ${contentId} 0 R >>\nendobj\n`
      );

      offsets[contentId] = byteOffset;
      pushStr(`${contentId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`);
      pushBytes(streamBytes);
      pushStr('\nendstream\nendobj\n');

      const jpegBytes = p.jpegBytes;
      offsets[imageId] = byteOffset;
      pushStr(
        `${imageId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image /Width ${p.jpegW} /Height ${p.jpegH} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
      );
      pushBytes(jpegBytes);
      pushStr('\nendstream\nendobj\n');
    }

    const xrefOffset = byteOffset;
    const totalObjs = offsets.length;
    pushStr(`xref\n0 ${totalObjs}\n`);
    pushStr('0000000000 65535 f \n');
    for (let id = 1; id < totalObjs; id++) {
      const offStr = String(offsets[id]).padStart(10, '0');
      pushStr(`${offStr} 00000 n \n`);
    }
    pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

    const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (let i = 0; i < chunks.length; i++) {
      out.set(chunks[i], pos);
      pos += chunks[i].length;
    }
    return out;
  }

  function filterExportSheets(sheets, opts) {
    return sheets.filter((s) => {
      if (opts.includeAcetate === false && s.kind === 'acetate') return false;
      if (opts.includeInsert === false && s.kind === 'insert') return false;
      return true;
    });
  }

  function renderSheetToCanvas(sheet, _unusedMasterCanvas, state, dieline, pxPerMm, opts) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(sheet.pageW * pxPerMm);
    canvas.height = Math.ceil(sheet.pageH * pxPerMm);
    const ctx = canvas.getContext('2d');
    Renderer.renderPrintSheet(ctx, sheet, null, state, dieline, pxPerMm, opts);
    return canvas;
  }

  async function generateA4PdfBytes(sheets, state, dieline, exportOpts) {
    const opts = exportOpts || {};
    const dpi = Number(opts.dpi) === 150 ? 150 : 300;
    const pxPerMm = dpi / 25.4;
    const guidesMode = opts.guides || 'full';
    const silhouetteMarks = !!opts.silhouetteMarks;
    const selectedSheets = filterExportSheets(sheets, opts);

    const pageInputs = [];

    for (let i = 0; i < selectedSheets.length; i++) {
      const sheet = selectedSheets[i];
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(sheet.pageW * pxPerMm);
      canvas.height = Math.ceil(sheet.pageH * pxPerMm);
      const ctx = canvas.getContext('2d');

      if (sheet.kind === 'acetate' && sheet.acetateTemplate) {
        Renderer.renderPrintSheet(ctx, sheet, null, state, dieline, pxPerMm, {
          guides: guidesMode,
          drawOverlayVectors: true,
          silhouetteMarks: false, // marcas Silhouette vão em vetor
        });
      } else {
        Renderer.renderPrintSheet(ctx, sheet, null, state, dieline, pxPerMm, {
          guides: guidesMode,
          drawOverlayVectors: false,
          silhouetteMarks: false,
        });
        if (guidesMode !== 'none') {
          ctx.save();
          const rx = sheet.pageW - 58;
          ctx.fillStyle = '#334155';
          ctx.font = `700 ${Math.max(6, 1.75 * pxPerMm)}px system-ui, sans-serif`;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText('CONFERÊNCIA 5 cm (50 mm)', (rx + 50) * pxPerMm, (sheet.pageH - 8.6) * pxPerMm);

          ctx.textAlign = 'left';
          ctx.font = `600 ${Math.max(6, 1.85 * pxPerMm)}px system-ui, sans-serif`;
          ctx.fillStyle = '#475569';
          ctx.fillText(
            `FunkoBox • ${sheet.title} (${sheet.index}/${sheet.total}) • ${sheet.paperSize || 'A4'} 100%`,
            8 * pxPerMm,
            (sheet.pageH - 8.2) * pxPerMm,
            (rx - 14) * pxPerMm
          );
          ctx.font = `600 ${Math.max(5.5, 1.75 * pxPerMm)}px system-ui, sans-serif`;
          ctx.fillStyle = '#e11d48';
          ctx.fillText('—— Corte Sólido', 8 * pxPerMm, (sheet.pageH - 4.6) * pxPerMm);
          ctx.fillStyle = '#0284c7';
          ctx.fillText('- - - Vinco / Dobra', 34 * pxPerMm, (sheet.pageH - 4.6) * pxPerMm);
          if (sheet.mosaic) {
            ctx.fillStyle = '#059669';
            ctx.fillText('- - Emenda 12mm', 62 * pxPerMm, (sheet.pageH - 4.6) * pxPerMm);
          }
          ctx.restore();
        }
      }

      const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.92);
      const jpegBytes = dataUrlToBytes(jpegDataUrl);
      const vectors = Renderer.computeSheetVectors(sheet);

      pageInputs.push({
        kind: sheet.kind,
        pageWmm: sheet.pageW,
        pageHmm: sheet.pageH,
        guidesMode,
        silhouetteMarks,
        mosaic: sheet.mosaic || null,
        jpegBytes,
        jpegW: canvas.width,
        jpegH: canvas.height,
        vectors,
      });

      if (typeof opts.onProgress === 'function') {
        opts.onProgress(i + 1, selectedSheets.length);
      }
      await new Promise((r) => setTimeout(r, 0));
    }

    return buildPdfFromPages(pageInputs);
  }

  function generateSheetSvg(sheet, state, dieline, exportOpts) {
    const opts = exportOpts || {};
    const guidesMode = opts.guides || 'full';
    const silhouetteMarks = !!opts.silhouetteMarks;
    const pxPerMm = 6;

    const artCanvas = document.createElement('canvas');
    artCanvas.width = Math.ceil(sheet.pageW * pxPerMm);
    artCanvas.height = Math.ceil(sheet.pageH * pxPerMm);
    const artCtx = artCanvas.getContext('2d');
    Renderer.renderPrintSheet(artCtx, sheet, null, state, dieline, pxPerMm, {
      guides: guidesMode,
      drawOverlayVectors: false,
      silhouetteMarks: false,
    });
    const artPngUrl = artCanvas.toDataURL('image/png');

    const vec = Renderer.computeSheetVectors(sheet);
    const cutColor = sheet.kind === 'acetate' ? '#0f172a' : guidesMode === 'subtle' ? '#475569' : '#e11d48';
    const creaseColor = sheet.kind === 'acetate' ? '#e11d48' : guidesMode === 'subtle' ? '#64748b' : '#0284c7';

    const cutSvg = [
      ...vec.cutLines.map(([x1, y1, x2, y2]) => `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" />`),
      ...(vec.circles || []).map((c) => `<circle cx="${fmt(c.cx)}" cy="${fmt(c.cy)}" r="${fmt(c.r)}" />`),
    ].join('\n    ');
    const creaseSvg = vec.creaseLines
      .map(([x1, y1, x2, y2]) => `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" />`)
      .join('\n    ');
    const winSvg = vec.windowCuts
      .map((wl) => {
        const d = Dieline.getWindowSvgPath(wl.x, wl.y, wl.w, wl.h, wl.radius, wl.style, {
          openLeft: wl.openLeft,
          openRight: wl.openRight,
        });
        return `<path d="${d}" />`;
      })
      .join('\n    ');

    const seamSvg = [
      ...(vec.seamLines || []).map(([x1, y1, x2, y2]) => `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke-dasharray="4 2.5" />`),
      ...(vec.regCrosses || []).map(([cx, cy]) => `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="2.6" /><line x1="${fmt(cx - 3.6)}" y1="${fmt(cy)}" x2="${fmt(cx + 3.6)}" y2="${fmt(cy)}" /><line x1="${fmt(cx)}" y1="${fmt(cy - 3.6)}" x2="${fmt(cx)}" y2="${fmt(cy + 3.6)}" />`),
    ].join('\n    ');

    const rx = sheet.pageW - 58;
    const ry = sheet.pageH - 4.8;
    const ticks = [`<line x1="${fmt(rx)}" y1="${fmt(ry)}" x2="${fmt(rx + 50)}" y2="${fmt(ry)}" />`];
    for (let mm = 0; mm <= 50; mm += 5) {
      const th = mm % 10 === 0 ? 2.4 : 1.4;
      ticks.push(`<line x1="${fmt(rx + mm)}" y1="${fmt(ry)}" x2="${fmt(rx + mm)}" y2="${fmt(ry - th)}" />`);
    }

    const silSvg = silhouetteMarks
      ? `<g id="marcas-silhouette" fill="#0f172a" stroke="#0f172a" stroke-width="0.5">
    <rect x="10" y="10" width="5" height="5" />
    <polyline fill="none" points="${fmt(sheet.pageW - 22)},10 ${fmt(sheet.pageW - 10)},10 ${fmt(sheet.pageW - 10)},22" />
    <polyline fill="none" points="10,${fmt(sheet.pageH - 26)} 10,${fmt(sheet.pageH - 14)} 22,${fmt(sheet.pageH - 14)}" />
  </g>`
      : '';

    const mosaicClipDefs = sheet.mosaic
      ? `\n  <defs>\n    <clipPath id="mosaicClip"><rect x="${fmt(sheet.mosaic.clipX)}" y="${fmt(sheet.mosaic.clipY)}" width="${fmt(sheet.mosaic.clipW)}" height="${fmt(sheet.mosaic.clipH)}" /></clipPath>\n  </defs>`
      : '';
    const visorClipAttr = sheet.mosaic ? ' clip-path="url(#mosaicClip)"' : '';

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${sheet.pageW}mm" height="${sheet.pageH}mm" viewBox="0 0 ${sheet.pageW} ${sheet.pageH}">${mosaicClipDefs}
  <g id="arte">
    <image href="${artPngUrl}" x="0" y="0" width="${sheet.pageW}" height="${sheet.pageH}" />
  </g>
  <g id="vinco" fill="none" stroke="${creaseColor}" stroke-width="0.3" stroke-dasharray="3 2">
    ${creaseSvg}
  </g>
  <g id="corte" fill="none" stroke="${cutColor}" stroke-width="0.35">
    ${cutSvg}
  </g>
  <g id="visor" fill="none" stroke="${sheet.kind === 'acetate' ? '#0284c7' : cutColor}" stroke-width="0.35"${sheet.kind === 'acetate' ? ' stroke-dasharray="3 2"' : ''}${visorClipAttr}>
    ${winSvg}
  </g>
  ${seamSvg ? `<g id="emendas-mosaico" fill="none" stroke="#059669" stroke-width="0.3">${seamSvg}</g>` : ''}
  <g id="regua-50mm" fill="none" stroke="#334155" stroke-width="0.25">
    ${ticks.join('\n    ')}
  </g>
  ${silSvg}
</svg>`;
  }

  function triggerDownloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function sanitizeFilename(name) {
    return String(name || 'caixa-funko')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'caixa-funko';
  }

  async function exportPdf(sheets, state, dieline, exportOpts) {
    const bytes = await generateA4PdfBytes(sheets, state, dieline, exportOpts);
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const base = sanitizeFilename(state.projectName);
    const paper = (dieline.config.paperSize || 'A4').toLowerCase();
    triggerDownloadBlob(blob, `${base}-${paper}-escala-100.pdf`);
    return bytes;
  }

  async function exportPngSheets(sheets, state, dieline, exportOpts) {
    const opts = exportOpts || {};
    const dpi = Number(opts.dpi) === 150 ? 150 : 300;
    const pxPerMm = dpi / 25.4;
    const guides = opts.guides || 'full';
    const silhouetteMarks = !!opts.silhouetteMarks;
    const selectedSheets = filterExportSheets(sheets, opts);
    const base = sanitizeFilename(state.projectName);

    for (let i = 0; i < selectedSheets.length; i++) {
      const sheet = selectedSheets[i];
      const canvas = renderSheetToCanvas(sheet, null, state, dieline, pxPerMm, {
        guides,
        drawOverlayVectors: guides !== 'none',
        silhouetteMarks,
      });
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob) {
        triggerDownloadBlob(blob, `${base}-folha-${sheet.index}-de-${sheets.length}.png`);
      }
      if (typeof opts.onProgress === 'function') opts.onProgress(i + 1, selectedSheets.length);
      await new Promise((r) => setTimeout(r, 150));
    }
  }

  async function exportSvgSheets(sheets, state, dieline, exportOpts) {
    const opts = exportOpts || {};
    const selectedSheets = filterExportSheets(sheets, opts);
    const base = sanitizeFilename(state.projectName);

    for (let i = 0; i < selectedSheets.length; i++) {
      const sheet = selectedSheets[i];
      const svg = generateSheetSvg(sheet, state, dieline, opts);
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      triggerDownloadBlob(blob, `${base}-folha-${sheet.index}-de-${sheets.length}.svg`);
      if (typeof opts.onProgress === 'function') opts.onProgress(i + 1, selectedSheets.length);
      await new Promise((r) => setTimeout(r, 150));
    }
  }

  return {
    PT_PER_MM,
    mmToPt,
    buildPdfFromPages,
    generateA4PdfBytes,
    generateSheetSvg,
    exportPdf,
    exportPngSheets,
    exportSvgSheets,
    renderSheetToCanvas,
    sanitizeFilename,
  };
});
