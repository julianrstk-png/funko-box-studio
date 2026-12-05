(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./dieline.js'), require('./stickers.js'));
  } else {
    root.FunkoRenderer = factory(root.FunkoDieline, root.FunkoStickers);
  }
})(typeof window !== 'undefined' ? window : globalThis, function (Dieline, Stickers) {
  'use strict';

  const imageCache = new Map();
  const stickerOutlineCache = new Map();

  function getCachedImage(src, onLoad) {
    if (!src) return null;
    let entry = imageCache.get(src);
    if (entry) {
      if (entry.loaded) return entry.img;
      if (onLoad && !entry.callbacks.includes(onLoad)) entry.callbacks.push(onLoad);
      return null;
    }
    if (typeof Image === 'undefined') return null;
    const img = new Image();
    entry = { img, loaded: false, error: false, callbacks: onLoad ? [onLoad] : [] };
    imageCache.set(src, entry);
    img.onload = () => {
      entry.loaded = true;
      const cbs = entry.callbacks.slice();
      entry.callbacks.length = 0;
      cbs.forEach((cb) => cb());
    };
    img.onerror = () => {
      entry.error = true;
      entry.callbacks.length = 0;
    };
    img.src = src;
    return null;
  }

  function getStickerOutlineCanvas(img, srcKey, outlinePx, color) {
    const key = `${srcKey.slice(0, 64)}_${srcKey.length}_${Math.round(outlinePx)}_${color}`;
    if (stickerOutlineCache.has(key)) return stickerOutlineCache.get(key);
    if (typeof document === 'undefined') return null;

    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (!iw || !ih) return null;

    const maxWork = 380;
    const scale = Math.min(1, maxWork / Math.max(iw, ih));
    const sw = Math.max(8, Math.round(iw * scale));
    const sh = Math.max(8, Math.round(ih * scale));
    const pad = Math.max(2, Math.min(48, Math.round(outlinePx)));

    const c = document.createElement('canvas');
    c.width = sw + pad * 2;
    c.height = sh + pad * 2;
    const ctx = c.getContext('2d');

    const steps = 20;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      ctx.drawImage(img, pad + Math.cos(a) * pad, pad + Math.sin(a) * pad, sw, sh);
    }
    ctx.drawImage(img, pad, pad, sw, sh);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color || '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.globalCompositeOperation = 'source-over';

    if (stickerOutlineCache.size > 40) stickerOutlineCache.clear();
    stickerOutlineCache.set(key, { canvas: c, pad, sw, sh });
    return { canvas: c, pad, sw, sh };
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function traceStar(ctx, cx, cy, outerR, innerR, points) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / points - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function traceHeart(ctx, x, y, w, h) {
    const cx = x + w / 2;
    ctx.beginPath();
    ctx.moveTo(cx, y + h * 0.92);
    ctx.bezierCurveTo(x + w * 0.05, y + h * 0.62, x, y + h * 0.25, x + w * 0.26, y + h * 0.12);
    ctx.bezierCurveTo(x + w * 0.42, y + h * 0.04, cx, y + h * 0.18, cx, y + h * 0.28);
    ctx.bezierCurveTo(cx, y + h * 0.18, x + w * 0.58, y + h * 0.04, x + w * 0.74, y + h * 0.12);
    ctx.bezierCurveTo(x + w, y + h * 0.25, x + w * 0.95, y + h * 0.62, cx, y + h * 0.92);
    ctx.closePath();
  }

  function drawPattern(ctx, pattern, color, opacity, x, y, w, h, pxPerMm) {
    if (!pattern || pattern === 'none' || opacity <= 0) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color || '#000000';
    ctx.strokeStyle = color || '#000000';

    if (pattern === 'halftone') {
      const step = 4.2 * pxPerMm;
      const r = 1.05 * pxPerMm;
      let row = 0;
      for (let py = y + step * 0.5; py < y + h + step; py += step) {
        const offset = (row % 2) * (step * 0.5);
        for (let px = x - step + offset; px < x + w + step; px += step) {
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
        row += 1;
      }
    } else if (pattern === 'stripes') {
      const step = 6 * pxPerMm;
      ctx.lineWidth = 2.1 * pxPerMm;
      const diag = w + h;
      for (let d = -h; d < diag; d += step) {
        ctx.beginPath();
        ctx.moveTo(x + d, y);
        ctx.lineTo(x + d + h, y + h);
        ctx.stroke();
      }
    } else if (pattern === 'grid') {
      const step = 6 * pxPerMm;
      ctx.lineWidth = 0.35 * pxPerMm;
      for (let px = x; px <= x + w; px += step) {
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.lineTo(px, y + h);
        ctx.stroke();
      }
      for (let py = y; py <= y + h; py += step) {
        ctx.beginPath();
        ctx.moveTo(x, py);
        ctx.lineTo(x + w, py);
        ctx.stroke();
      }
    } else if (pattern === 'stars') {
      const step = 11 * pxPerMm;
      let row = 0;
      for (let py = y + step * 0.5; py < y + h + step; py += step) {
        const offset = (row % 2) * (step * 0.5);
        for (let px = x + offset; px < x + w + step; px += step) {
          traceStar(ctx, px, py, 2.2 * pxPerMm, 1.0 * pxPerMm, 5);
          ctx.fill();
        }
        row += 1;
      }
    } else if (pattern === 'sunburst') {
      const cx = x + w * 0.5;
      const cy = y + h * 0.45;
      const radius = Math.hypot(w, h);
      const rays = 24;
      for (let i = 0; i < rays; i += 2) {
        const a0 = (i / rays) * Math.PI * 2;
        const a1 = ((i + 1) / rays) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a0) * radius, cy + Math.sin(a0) * radius);
        ctx.lineTo(cx + Math.cos(a1) * radius, cy + Math.sin(a1) * radius);
        ctx.closePath();
        ctx.fill();
      }
    } else if (pattern === 'confetti') {
      const step = 9 * pxPerMm;
      let idx = 0;
      for (let py = y + step * 0.4; py < y + h + step; py += step) {
        for (let px = x + step * 0.4; px < x + w + step; px += step) {
          idx += 1;
          const jx = (((idx * 37) % 10) - 5) * 0.4 * pxPerMm;
          const jy = (((idx * 53) % 10) - 5) * 0.4 * pxPerMm;
          ctx.save();
          ctx.translate(px + jx, py + jy);
          ctx.rotate(((idx * 41) % 180) * (Math.PI / 180));
          if (idx % 3 === 0) {
            ctx.beginPath();
            ctx.arc(0, 0, 1.05 * pxPerMm, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(-1.4 * pxPerMm, -0.55 * pxPerMm, 2.8 * pxPerMm, 1.1 * pxPerMm);
          }
          ctx.restore();
        }
      }
    }

    ctx.restore();
  }

  function drawPanelBackground(ctx, bg, rx, ry, rw, rh, pxPerMm, onAssetLoad) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx, ry, rw, rh);
    ctx.clip();

    const b = bg || { mode: 'solid', color: '#ffffff' };
    if (b.mode === 'gradient') {
      let grad;
      if (b.gradientType === 'diagonal') {
        grad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
      } else if (b.gradientType === 'radial') {
        grad = ctx.createRadialGradient(
          rx + rw * 0.5,
          ry + rh * 0.5,
          Math.min(rw, rh) * 0.08,
          rx + rw * 0.5,
          ry + rh * 0.5,
          Math.max(rw, rh) * 0.72
        );
      } else {
        grad = ctx.createLinearGradient(rx, ry, rx, ry + rh);
      }
      grad.addColorStop(0, b.color || '#ffffff');
      grad.addColorStop(1, b.color2 || '#e2e8f0');
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = b.color || '#ffffff';
    }
    ctx.fillRect(rx, ry, rw, rh);

    if (b.imageDataUrl) {
      const img = getCachedImage(b.imageDataUrl, onAssetLoad);
      if (img) {
        const iw = img.naturalWidth || img.width;
        const ih = img.naturalHeight || img.height;
        if (iw > 0 && ih > 0) {
          const fit = b.imageFit || 'cover';
          const scale = fit === 'contain' ? Math.min(rw / iw, rh / ih) : Math.max(rw / iw, rh / ih);
          const dw = iw * scale;
          const dh = ih * scale;
          ctx.drawImage(img, rx + (rw - dw) * 0.5, ry + (rh - dh) * 0.5, dw, dh);
        }
      }
    }

    if (b.pattern && b.pattern !== 'none') {
      drawPattern(ctx, b.pattern, b.patternColor || '#000000', b.patternOpacity ?? 0.12, rx, ry, rw, rh, pxPerMm);
    }

    ctx.restore();
  }

  function drawShape(ctx, obj, w, h, pxPerMm) {
    const x = -w / 2;
    const y = -h / 2;
    const lw = (obj.strokeWidth ?? 0.6) * pxPerMm;

    ctx.fillStyle = obj.fill || '#1d4ed8';
    ctx.strokeStyle = obj.stroke || 'transparent';
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';

    const kind = obj.kind || 'rect';
    if (kind === 'line') {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + w, 0);
      ctx.strokeStyle = obj.fill || obj.stroke || '#0f172a';
      ctx.lineWidth = Math.max(1, h * 0.65);
      ctx.lineCap = 'round';
      ctx.stroke();
      return;
    }

    if (kind === 'rect') {
      ctx.beginPath();
      ctx.rect(x, y, w, h);
    } else if (kind === 'rounded') {
      roundedRectPath(ctx, x, y, w, h, (obj.radiusMm ?? 3) * pxPerMm);
    } else if (kind === 'circle') {
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (kind === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
    } else if (kind === 'star') {
      traceStar(ctx, 0, 0, Math.min(w, h) * 0.49, Math.min(w, h) * 0.22, 5);
    } else if (kind === 'burst') {
      traceStar(ctx, 0, 0, Math.min(w, h) * 0.5, Math.min(w, h) * 0.34, 14);
    } else if (kind === 'heart') {
      traceHeart(ctx, x, y, w, h);
    } else if (kind === 'ribbon') {
      const notch = Math.min(w * 0.14, h * 0.45);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w - notch, 0);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x + notch, 0);
      ctx.closePath();
    } else {
      ctx.beginPath();
      ctx.rect(x, y, w, h);
    }

    if (obj.fill && obj.fill !== 'transparent') ctx.fill();
    if (obj.stroke && lw > 0) ctx.stroke();
  }

  function wrapLines(ctx, text, maxWidth, letterSpacingPx) {
    const paragraphs = String(text || '').split('\n');
    const lines = [];
    paragraphs.forEach((para) => {
      if (!para) {
        lines.push('');
        return;
      }
      const words = para.split(/\s+/);
      let current = '';
      words.forEach((word) => {
        const test = current ? `${current} ${word}` : word;
        const measured = measureTextWithSpacing(ctx, test, letterSpacingPx);
        if (measured <= maxWidth || !current) {
          current = test;
        } else {
          lines.push(current);
          current = word;
        }
      });
      if (current) lines.push(current);
    });
    return lines;
  }

  function measureTextWithSpacing(ctx, str, letterSpacingPx) {
    if (!letterSpacingPx) return ctx.measureText(str).width;
    const base = ctx.measureText(str).width;
    return base + Math.max(0, str.length - 1) * letterSpacingPx;
  }

  function drawTextLineWithSpacing(ctx, str, cx, y, align, maxW, letterSpacingPx, mode) {
    if (!letterSpacingPx || str.length <= 1) {
      let drawX = cx;
      if (align === 'left') drawX = cx - maxW / 2;
      else if (align === 'right') drawX = cx + maxW / 2;
      ctx.textAlign = align;
      if (mode === 'stroke') ctx.strokeText(str, drawX, y);
      else ctx.fillText(str, drawX, y);
      return;
    }

    const totalW = measureTextWithSpacing(ctx, str, letterSpacingPx);
    let startX;
    if (align === 'left') startX = cx - maxW / 2;
    else if (align === 'right') startX = cx + maxW / 2 - totalW;
    else startX = cx - totalW / 2;

    ctx.textAlign = 'left';
    let curX = startX;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (mode === 'stroke') ctx.strokeText(ch, curX, y);
      else ctx.fillText(ch, curX, y);
      curX += ctx.measureText(ch).width + letterSpacingPx;
    }
  }

  function drawCurvedText(ctx, text, w, h, pxPerMm, obj, fillStyle, strokeW, outerStrokeW, depth3d) {
    const str = String(text || '').replace(/\n+/g, ' ');
    if (!str) return;
    const curve = obj.curveAmount || 0;
    const absCurve = Math.abs(curve);
    const maxAngle = (absCurve / 100) * Math.PI * 1.1;
    const lsPx = (obj.letterSpacing || 0) * pxPerMm;
    const totalW = measureTextWithSpacing(ctx, str, lsPx);
    const radius = Math.max(24, totalW / Math.max(0.25, maxAngle));
    const dir = curve >= 0 ? 1 : -1;
    const cy = dir > 0 ? radius - h * 0.14 : -radius + h * 0.14;

    const charWidths = [];
    for (let i = 0; i < str.length; i++) {
      charWidths.push(ctx.measureText(str[i]).width + (i < str.length - 1 ? lsPx : 0));
    }
    let curOffset = -totalW / 2;
    ctx.textAlign = 'center';

    for (let i = 0; i < str.length; i++) {
      const cw = charWidths[i];
      const charCenter = curOffset + cw * 0.5;
      const angle = (charCenter / radius) * dir;
      curOffset += cw;

      ctx.save();
      ctx.translate(0, cy);
      ctx.rotate(angle);
      ctx.translate(0, -dir * radius);

      // 3D extrusão
      if (depth3d > 0) {
        const steps = Math.max(2, Math.min(10, Math.round(depth3d)));
        ctx.fillStyle = obj.shadowColor || '#0f172a';
        for (let s = steps; s >= 1; s--) {
          const d = (s / steps) * depth3d;
          ctx.fillText(str[i], d, d);
        }
      }
      if (obj.outerStrokeColor && outerStrokeW > 0) {
        ctx.lineJoin = 'round';
        ctx.lineWidth = strokeW + outerStrokeW;
        ctx.strokeStyle = obj.outerStrokeColor;
        ctx.strokeText(str[i], 0, 0);
      }
      if (obj.strokeColor && strokeW > 0) {
        ctx.lineJoin = 'round';
        ctx.lineWidth = strokeW;
        ctx.strokeStyle = obj.strokeColor;
        ctx.strokeText(str[i], 0, 0);
      }
      ctx.fillStyle = fillStyle;
      ctx.fillText(str[i], 0, 0);
      ctx.restore();
    }
  }

  function drawTextObject(ctx, obj, w, h, pxPerMm) {
    const rawText = obj.uppercase ? String(obj.text || '').toUpperCase() : String(obj.text || '');
    const fontSize = Math.max(2, (obj.fontSizeMm || 6) * pxPerMm);
    const weight = obj.fontWeight || 'bold';
    const style = obj.fontStyle || 'normal';
    const family = obj.fontFamily || 'Impact, "Arial Black", sans-serif';
    const lsPx = (obj.letterSpacing || 0) * pxPerMm;
    const lineHeight = fontSize * (obj.lineHeight || 1.15);

    ctx.save();
    if (obj.bgColor) {
      const pad = (obj.bgPaddingMm ?? 1.5) * pxPerMm;
      const rad = (obj.bgRadiusMm ?? 2) * pxPerMm;
      ctx.fillStyle = obj.bgColor;
      roundedRectPath(ctx, -w / 2 - pad, -h / 2 - pad * 0.5, w + pad * 2, h + pad, rad);
      ctx.fill();
    }

    ctx.font = `${style} ${weight} ${fontSize}px ${family}`;
    ctx.textBaseline = 'middle';

    let fillStyle = obj.color || '#0f172a';
    if (obj.fillMode === 'gradient') {
      const grad = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
      grad.addColorStop(0, obj.color || '#fef08a');
      grad.addColorStop(1, obj.color2 || '#f97316');
      fillStyle = grad;
    }

    const strokeW = (obj.strokeWidthMm || 0) * pxPerMm * 2;
    const outerStrokeW = (obj.outerStrokeWidthMm || 0) * pxPerMm * 2;
    const depth3d = (obj.effect3dDepthMm || 0) * pxPerMm;

    if (obj.curveAmount && Math.abs(obj.curveAmount) >= 3) {
      drawCurvedText(ctx, rawText, w, h, pxPerMm, obj, fillStyle, strokeW, outerStrokeW, depth3d);
      ctx.restore();
      return;
    }

    const lines = wrapLines(ctx, rawText, Math.max(4, w), lsPx);
    const totalTextH = lines.length * lineHeight;
    let startY;
    if (obj.valign === 'top') startY = -h / 2 + lineHeight / 2;
    else if (obj.valign === 'bottom') startY = h / 2 - totalTextH + lineHeight / 2;
    else startY = -totalTextH / 2 + lineHeight / 2;

    const align = obj.align || 'center';

    // Sombra 3D dura (HQ)
    if (depth3d > 0) {
      const steps = Math.max(2, Math.min(12, Math.round(depth3d)));
      ctx.fillStyle = obj.shadowColor || '#0f172a';
      ctx.strokeStyle = obj.shadowColor || '#0f172a';
      for (let s = steps; s >= 1; s--) {
        const d = (s / steps) * depth3d;
        lines.forEach((line, idx) => {
          const ly = startY + idx * lineHeight + d;
          if (strokeW > 0) {
            ctx.lineJoin = 'round';
            ctx.lineWidth = strokeW + outerStrokeW;
            drawTextLineWithSpacing(ctx, line, d, ly, align, w, lsPx, 'stroke');
          }
          drawTextLineWithSpacing(ctx, line, d, ly, align, w, lsPx, 'fill');
        });
      }
    }

    if (obj.shadowColor && (obj.shadowBlur || 0) > 0) {
      ctx.shadowColor = obj.shadowColor;
      ctx.shadowBlur = (obj.shadowBlur || 2) * pxPerMm;
      ctx.shadowOffsetX = depth3d > 0 ? 0 : 0.4 * pxPerMm;
      ctx.shadowOffsetY = depth3d > 0 ? 0 : 0.4 * pxPerMm;
    }

    lines.forEach((line, idx) => {
      const ly = startY + idx * lineHeight;
      if (obj.outerStrokeColor && outerStrokeW > 0) {
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.lineWidth = strokeW + outerStrokeW;
        ctx.strokeStyle = obj.outerStrokeColor;
        drawTextLineWithSpacing(ctx, line, 0, ly, align, w, lsPx, 'stroke');
      }
      if (obj.strokeColor && strokeW > 0) {
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;
        ctx.lineWidth = strokeW;
        ctx.strokeStyle = obj.strokeColor;
        drawTextLineWithSpacing(ctx, line, 0, ly, align, w, lsPx, 'stroke');
      }
      ctx.fillStyle = fillStyle;
      drawTextLineWithSpacing(ctx, line, 0, ly, align, w, lsPx, 'fill');
    });

    ctx.restore();
  }

  function drawImageObject(ctx, obj, w, h, pxPerMm, onAssetLoad) {
    const src = obj.processedDataUrl || obj.src;
    const img = getCachedImage(src, onAssetLoad);
    ctx.save();

    if (obj.shadowColor && (obj.shadowBlur || 0) > 0) {
      ctx.shadowColor = obj.shadowColor;
      ctx.shadowBlur = obj.shadowBlur * pxPerMm;
    }

    const mask = obj.mask || 'rect';
    const traceMask = () => {
      if (mask === 'circle') {
        ctx.beginPath();
        ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      } else if (mask === 'rounded') {
        roundedRectPath(ctx, -w / 2, -h / 2, w, h, (obj.radiusMm ?? 4) * pxPerMm);
      } else {
        ctx.beginPath();
        ctx.rect(-w / 2, -h / 2, w, h);
      }
    };

    ctx.save();
    traceMask();
    ctx.clip();

    if (!img) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();
      ctx.restore();
      return;
    }

    const br = obj.brightness ?? 100;
    const ct = obj.contrast ?? 100;
    const st = obj.saturate ?? 100;
    if (br !== 100 || ct !== 100 || st !== 100) {
      ctx.filter = `brightness(${br}%) contrast(${ct}%) saturate(${st}%)`;
    }

    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    if (iw > 0 && ih > 0) {
      const outlineMm = obj.stickerOutlineWidthMm || 0;
      const drawOutlineBehind = (dx, dy, dw, dh) => {
        if (outlineMm <= 0) return;
        const padPx = Math.max(2, outlineMm * pxPerMm * (380 / Math.max(dw, dh, 1)));
        const out = getStickerOutlineCanvas(img, src, padPx, obj.stickerOutlineColor || '#ffffff');
        if (out) {
          const padDisplayX = (out.pad / out.sw) * dw;
          const padDisplayY = (out.pad / out.sh) * dh;
          ctx.drawImage(out.canvas, dx - padDisplayX, dy - padDisplayY, dw + padDisplayX * 2, dh + padDisplayY * 2);
        }
      };

      if (obj.fit === 'cover') {
        const s = Math.max(w / iw, h / ih);
        const dw = iw * s;
        const dh = ih * s;
        drawOutlineBehind(-dw / 2, -dh / 2, dw, dh);
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      } else {
        drawOutlineBehind(-w / 2, -h / 2, w, h);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
      }
    }
    ctx.restore();

    if ((obj.frameBorderWidthMm || 0) > 0) {
      traceMask();
      ctx.lineWidth = obj.frameBorderWidthMm * pxPerMm;
      ctx.strokeStyle = obj.frameBorderColor || '#0f172a';
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawObject(ctx, obj, pxPerMm, onAssetLoad) {
    if (!obj || obj.visible === false) return;
    const cx = (obj.x + obj.w / 2) * pxPerMm;
    const cy = (obj.y + obj.h / 2) * pxPerMm;
    const w = Math.max(1, obj.w * pxPerMm);
    const h = Math.max(1, obj.h * pxPerMm);

    ctx.save();
    ctx.globalAlpha = obj.opacity ?? 1;
    ctx.translate(cx, cy);
    if (obj.rotation) ctx.rotate((obj.rotation * Math.PI) / 180);
    if (obj.flipH || obj.flipV) ctx.scale(obj.flipH ? -1 : 1, obj.flipV ? -1 : 1);

    if (obj.type === 'text') drawTextObject(ctx, obj, w, h, pxPerMm);
    else if (obj.type === 'image') drawImageObject(ctx, obj, w, h, pxPerMm, onAssetLoad);
    else if (obj.type === 'shape') drawShape(ctx, obj, w, h, pxPerMm);
    else if (obj.type === 'badge' && Stickers) Stickers.drawSticker(ctx, obj, w, h, pxPerMm);

    ctx.restore();
  }

  function drawMasterBackgrounds(ctx, state, dieline, pxPerMm, onAssetLoad) {
    const bleed = dieline.config.bleed;
    const { panels } = dieline.master;
    const bgs = state.panelBackgrounds || {};

    const bleedMap = {
      top: { l: bleed, r: bleed, t: bleed, b: 0 },
      bottom: { l: bleed, r: bleed, t: 0, b: bleed },
      left: { l: bleed, r: 0, t: bleed, b: bleed },
      front: { l: 0, r: 0, t: 0, b: 0 },
      right: { l: 0, r: 0, t: bleed, b: bleed },
      back: { l: 0, r: bleed, t: bleed, b: bleed },
    };

    dieline.master.panelList.forEach((p) => {
      const bm = bleedMap[p.id] || { l: 0, r: 0, t: 0, b: 0 };
      const rx = (p.x - bm.l) * pxPerMm;
      const ry = (p.y - bm.t) * pxPerMm;
      const rw = (p.w + bm.l + bm.r) * pxPerMm;
      const rh = (p.h + bm.t + bm.b) * pxPerMm;
      drawPanelBackground(ctx, bgs[p.id], rx, ry, rw, rh, pxPerMm, onAssetLoad);
    });

    if (bleed > 0) {
      const f = panels.front;
      drawPanelBackground(ctx, bgs.front, (f.x - bleed) * pxPerMm, (f.y - bleed) * pxPerMm, bleed * pxPerMm, bleed * pxPerMm, pxPerMm, onAssetLoad);
      drawPanelBackground(ctx, bgs.front, (f.x + f.w) * pxPerMm, (f.y - bleed) * pxPerMm, bleed * pxPerMm, bleed * pxPerMm, pxPerMm, onAssetLoad);
    }
  }

  function renderMasterArtwork(ctx, state, dieline, pxPerMm, options) {
    const opts = options || {};
    const m = dieline.master;
    const canvasW = Math.ceil(m.width * pxPerMm);
    const canvasH = Math.ceil(m.height * pxPerMm);

    ctx.save();
    ctx.fillStyle = opts.forEditor ? (opts.workspaceBg || '#e2e8f0') : '#ffffff';
    ctx.fillRect(0, 0, canvasW, canvasH);

    if (opts.forEditor) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
      m.panelList.forEach((p) => {
        ctx.fillRect((p.x + 1.5) * pxPerMm, (p.y + 1.5) * pxPerMm, p.w * pxPerMm, p.h * pxPerMm);
      });
      ctx.restore();
    }

    drawMasterBackgrounds(ctx, state, dieline, pxPerMm, opts.onAssetLoad);

    (state.objects || []).forEach((obj) => {
      drawObject(ctx, obj, pxPerMm, opts.onAssetLoad);
    });

    if (opts.forEditor) {
      drawEditorOverlays(ctx, state, dieline, pxPerMm, opts);
    }

    ctx.restore();
  }

  function drawEditorOverlays(ctx, state, dieline, pxPerMm, opts) {
    const m = dieline.master;
    const guides = state.guides || {};
    const bleed = dieline.config.bleed;

    if (guides.showWindow !== false && m.window) {
      const win = m.window;
      ctx.save();
      Dieline.traceWindowPath(ctx, win.x * pxPerMm, win.y * pxPerMm, win.w * pxPerMm, win.h * pxPerMm, win.radius * pxPerMm, win.style);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.moveTo((win.x + win.w * 0.12) * pxPerMm, win.y * pxPerMm);
      ctx.lineTo((win.x + win.w * 0.30) * pxPerMm, win.y * pxPerMm);
      ctx.lineTo((win.x + win.w * 0.08) * pxPerMm, (win.y + win.h) * pxPerMm);
      ctx.lineTo((win.x - win.w * 0.10) * pxPerMm, (win.y + win.h) * pxPerMm);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo((win.x + win.w * 0.36) * pxPerMm, win.y * pxPerMm);
      ctx.lineTo((win.x + win.w * 0.42) * pxPerMm, win.y * pxPerMm);
      ctx.lineTo((win.x + win.w * 0.20) * pxPerMm, (win.y + win.h) * pxPerMm);
      ctx.lineTo((win.x + win.w * 0.14) * pxPerMm, (win.y + win.h) * pxPerMm);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      Dieline.traceWindowPath(ctx, win.x * pxPerMm, win.y * pxPerMm, win.w * pxPerMm, win.h * pxPerMm, win.radius * pxPerMm, win.style);
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = Math.max(1.2, 0.45 * pxPerMm);
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      const cx = (win.x + win.frontW * 0.5) * pxPerMm;
      const cy = (win.y + win.h * 0.5) * pxPerMm;
      ctx.font = `700 ${Math.max(9, 3.2 * pxPerMm)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(3, 105, 161, 0.72)';
      ctx.fillText('VISOR ACETATO', cx, cy - 2 * pxPerMm);
      ctx.font = `600 ${Math.max(8, 2.3 * pxPerMm)}px system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(3, 105, 161, 0.55)';
      ctx.fillText('Área vazada para visualizar o boneco', cx, cy + 2.5 * pxPerMm);
      ctx.restore();
    }

    if (guides.showBleed && bleed > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.65)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      const p = m.panels;
      const boxes = [
        [p.left.x - bleed, p.left.y - bleed, p.left.w + bleed, p.left.h + 2 * bleed],
        [p.top.x - bleed, p.top.y - bleed, p.top.w + 2 * bleed, p.top.h + bleed],
        [p.bottom.x - bleed, p.bottom.y, p.bottom.w + 2 * bleed, p.bottom.h + bleed],
        [p.right.x, p.right.y - bleed, p.right.w + p.back.w + bleed, p.right.h + 2 * bleed],
      ];
      boxes.forEach(([bx, by, bw, bh]) => {
        ctx.strokeRect(bx * pxPerMm, by * pxPerMm, bw * pxPerMm, bh * pxPerMm);
      });
      ctx.restore();
    }

    const { left, front, right, back, top, bottom } = m.panels;

    if (guides.showCutLines !== false) {
      ctx.save();
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = Math.max(1.2, 0.35 * pxPerMm);
      ctx.beginPath();
      ctx.moveTo(left.x * pxPerMm, left.y * pxPerMm);
      ctx.lineTo(top.x * pxPerMm, left.y * pxPerMm);
      ctx.lineTo(top.x * pxPerMm, top.y * pxPerMm);
      ctx.lineTo((top.x + top.w) * pxPerMm, top.y * pxPerMm);
      ctx.lineTo((top.x + top.w) * pxPerMm, right.y * pxPerMm);
      ctx.lineTo((back.x + back.w) * pxPerMm, back.y * pxPerMm);
      ctx.lineTo((back.x + back.w) * pxPerMm, (back.y + back.h) * pxPerMm);
      ctx.lineTo((bottom.x + bottom.w) * pxPerMm, (front.y + front.h) * pxPerMm);
      ctx.lineTo((bottom.x + bottom.w) * pxPerMm, (bottom.y + bottom.h) * pxPerMm);
      ctx.lineTo(bottom.x * pxPerMm, (bottom.y + bottom.h) * pxPerMm);
      ctx.lineTo(bottom.x * pxPerMm, (front.y + front.h) * pxPerMm);
      ctx.lineTo(left.x * pxPerMm, (left.y + left.h) * pxPerMm);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    if (guides.showCreaseLines !== false) {
      ctx.save();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = Math.max(1.1, 0.32 * pxPerMm);
      ctx.setLineDash([5, 4]);
      const creases = [
        [front.x, front.y, front.x, front.y + front.h],
        [right.x, right.y, right.x, right.y + right.h],
        [back.x, back.y, back.x, back.y + back.h],
        [front.x, front.y, front.x + front.w, front.y],
        [front.x, front.y + front.h, front.x + front.w, front.y + front.h],
      ];
      ctx.beginPath();
      creases.forEach(([x1, y1, x2, y2]) => {
        ctx.moveTo(x1 * pxPerMm, y1 * pxPerMm);
        ctx.lineTo(x2 * pxPerMm, y2 * pxPerMm);
      });
      ctx.stroke();
      ctx.restore();
    }

    if (guides.showLabels !== false) {
      ctx.save();
      m.panelList.forEach((p) => {
        const isFocused = opts.focusedPanel === p.id;
        if (isFocused) {
          ctx.strokeStyle = 'rgba(37, 99, 235, 0.85)';
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x * pxPerMm, p.y * pxPerMm, p.w * pxPerMm, p.h * pxPerMm);
        }
        const labelTxt = `${p.shortLabel} (${(p.w / 10).toFixed(1)}×${(p.h / 10).toFixed(1)}cm)`;
        ctx.font = `700 ${Math.max(9, 2.3 * pxPerMm)}px system-ui, sans-serif`;
        const tw = ctx.measureText(labelTxt).width + 8;
        const th = Math.max(14, 3.6 * pxPerMm);
        const lx = (p.x + p.w / 2) * pxPerMm - tw / 2;
        const ly = p.id === 'bottom' ? (p.y + p.h) * pxPerMm + 4 : p.y * pxPerMm - th - 4;
        ctx.fillStyle = isFocused ? '#1d4ed8' : 'rgba(15, 23, 42, 0.72)';
        roundedRectPath(ctx, lx, ly, tw, th, 4);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelTxt, lx + tw / 2, ly + th / 2);
      });
      ctx.restore();
    }

    if (opts.selectedIds && opts.selectedIds.length > 0) {
      const selected = (state.objects || []).filter((o) => opts.selectedIds.includes(o.id));
      selected.forEach((obj) => drawSelectionBox(ctx, obj, pxPerMm, selected.length === 1));
    }

    if (opts.marqueeBox) {
      const mb = opts.marqueeBox;
      ctx.save();
      ctx.fillStyle = 'rgba(37, 99, 235, 0.12)';
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 1.2;
      ctx.fillRect(mb.x * pxPerMm, mb.y * pxPerMm, mb.w * pxPerMm, mb.h * pxPerMm);
      ctx.strokeRect(mb.x * pxPerMm, mb.y * pxPerMm, mb.w * pxPerMm, mb.h * pxPerMm);
      ctx.restore();
    }

    if (opts.snapLines && opts.snapLines.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      opts.snapLines.forEach((sl) => {
        ctx.beginPath();
        if (sl.axis === 'x') {
          ctx.moveTo(sl.pos * pxPerMm, 0);
          ctx.lineTo(sl.pos * pxPerMm, m.height * pxPerMm);
        } else {
          ctx.moveTo(0, sl.pos * pxPerMm);
          ctx.lineTo(m.width * pxPerMm, sl.pos * pxPerMm);
        }
        ctx.stroke();
      });
      ctx.restore();
    }
  }

  function drawSelectionBox(ctx, obj, pxPerMm, showHandles) {
    const cx = (obj.x + obj.w / 2) * pxPerMm;
    const cy = (obj.y + obj.h / 2) * pxPerMm;
    const w = obj.w * pxPerMm;
    const h = obj.h * pxPerMm;

    ctx.save();
    ctx.translate(cx, cy);
    if (obj.rotation) ctx.rotate((obj.rotation * Math.PI) / 180);

    ctx.strokeStyle = obj.locked ? '#f59e0b' : '#2563eb';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-w / 2, -h / 2, w, h);

    if (showHandles && !obj.locked) {
      const hs = 8;
      const pts = [
        [-w / 2, -h / 2], [0, -h / 2], [w / 2, -h / 2],
        [w / 2, 0], [w / 2, h / 2], [0, h / 2],
        [-w / 2, h / 2], [-w / 2, 0],
      ];
      pts.forEach(([px, py]) => {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 1.5;
        ctx.fillRect(px - hs / 2, py - hs / 2, hs, hs);
        ctx.strokeRect(px - hs / 2, py - hs / 2, hs, hs);
      });

      ctx.beginPath();
      ctx.moveTo(0, -h / 2);
      ctx.lineTo(0, -h / 2 - 20);
      ctx.strokeStyle = '#2563eb';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -h / 2 - 22, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function detectWindowCollisions(state, dieline) {
    const win = dieline.master.window;
    if (!win) return [];
    const hits = [];
    (state.objects || []).forEach((obj) => {
      if (obj.visible === false) return;
      if (obj.kind === 'badge_portrait_frame' || obj.kind === 'stk_double_frame') return;
      const ix1 = Math.max(obj.x, win.x);
      const iy1 = Math.max(obj.y, win.y);
      const ix2 = Math.min(obj.x + obj.w, win.x + win.w);
      const iy2 = Math.min(obj.y + obj.h, win.y + win.h);
      if (ix2 > ix1 && iy2 > iy1) {
        const interArea = (ix2 - ix1) * (iy2 - iy1);
        const objArea = Math.max(1, obj.w * obj.h);
        if (interArea / objArea >= 0.18) {
          hits.push(obj);
        }
      }
    });
    return hits;
  }

  // =====================================================================
  // VETORES E RENDERIZAÇÃO DIRETA DAS FOLHAS A4 / A3 (INCLUINDO MOSAICO E BERÇO)
  // =====================================================================

  function getTabPolygonPoints(tab, segRange) {
    const x = tab.x;
    const y = segRange ? segRange.y : tab.y;
    const w = tab.w;
    const h = segRange ? segRange.h : tab.h;
    const bev = Math.min(tab.bevel ?? 4, w * 0.32, h * 0.32);

    if (tab.edge === 'right') return [[x, y], [x + w, y + bev], [x + w, y + h - bev], [x, y + h]];
    if (tab.edge === 'left') return [[x + w, y], [x, y + bev], [x, y + h - bev], [x + w, y + h]];
    if (tab.edge === 'top') return [[x, y + h], [x + bev, y], [x + w - bev, y], [x + w, y + h]];
    return [[x, y], [x + bev, y + h], [x + w - bev, y + h], [x + w, y]];
  }

  function traceTabPath(ctx, tab, pxPerMm, segRange) {
    if (tab.kind === 'tuck') {
      const r = Math.min(tab.radius ?? 6, tab.w * 0.25, tab.h * 0.65) * pxPerMm;
      const x = tab.x * pxPerMm;
      const y = tab.y * pxPerMm;
      const w = tab.w * pxPerMm;
      const h = tab.h * pxPerMm;
      ctx.beginPath();
      if (tab.edge === 'top') {
        ctx.moveTo(x, y + h);
        ctx.lineTo(x + 2 * pxPerMm, y + r);
        ctx.quadraticCurveTo(x + 2 * pxPerMm, y, x + 2 * pxPerMm + r, y);
        ctx.lineTo(x + w - 2 * pxPerMm - r, y);
        ctx.quadraticCurveTo(x + w - 2 * pxPerMm, y, x + w - 2 * pxPerMm, y + r);
        ctx.lineTo(x + w, y + h);
      } else {
        ctx.moveTo(x, y);
        ctx.lineTo(x + 2 * pxPerMm, y + h - r);
        ctx.quadraticCurveTo(x + 2 * pxPerMm, y + h, x + 2 * pxPerMm + r, y + h);
        ctx.lineTo(x + w - 2 * pxPerMm - r, y + h);
        ctx.quadraticCurveTo(x + w - 2 * pxPerMm, y + h, x + w - 2 * pxPerMm, y + h - r);
        ctx.lineTo(x + w, y);
      }
      return;
    }

    const pts = getTabPolygonPoints(tab, segRange);
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px * pxPerMm, py * pxPerMm);
      else ctx.lineTo(px * pxPerMm, py * pxPerMm);
    });
  }

  function getTabCutSegments(tab, segRange) {
    if (tab.kind === 'tuck') {
      const r = Math.min(tab.radius ?? 6, tab.w * 0.25, tab.h * 0.65);
      const x = tab.x;
      const y = tab.y;
      const w = tab.w;
      const h = tab.h;
      const inset = 2;
      const pts = [];
      const steps = 6;
      if (tab.edge === 'top') {
        pts.push([x, y + h]);
        for (let i = 0; i <= steps; i++) {
          const a = Math.PI + (Math.PI / 2) * (i / steps);
          pts.push([x + inset + r + Math.cos(a) * r, y + r + Math.sin(a) * r]);
        }
        for (let i = 0; i <= steps; i++) {
          const a = -Math.PI / 2 + (Math.PI / 2) * (i / steps);
          pts.push([x + w - inset - r + Math.cos(a) * r, y + r + Math.sin(a) * r]);
        }
        pts.push([x + w, y + h]);
      } else {
        pts.push([x, y]);
        for (let i = 0; i <= steps; i++) {
          const a = Math.PI - (Math.PI / 2) * (i / steps);
          pts.push([x + inset + r + Math.cos(a) * r, y + h - r + Math.sin(a) * r]);
        }
        for (let i = 0; i <= steps; i++) {
          const a = Math.PI / 2 - (Math.PI / 2) * (i / steps);
          pts.push([x + w - inset - r + Math.cos(a) * r, y + h - r + Math.sin(a) * r]);
        }
        pts.push([x + w, y]);
      }
      const segs = [];
      for (let i = 0; i < pts.length - 1; i++) {
        segs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]);
      }
      return segs;
    }

    const pts = getTabPolygonPoints(tab, segRange);
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      segs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]]);
    }
    return segs;
  }

  // Recorte Cohen-Sutherland para limitar segmentos vetoriais de PDF/SVG ao retângulo do ladrilho do Mosaico
  function clipSegmentToRect(x1, y1, x2, y2, rx, ry, rw, rh) {
    const INSIDE = 0, LEFT = 1, RIGHT = 2, BOTTOM = 4, TOP = 8;
    const xMin = rx - 0.05, yMin = ry - 0.05, xMax = rx + rw + 0.05, yMax = ry + rh + 0.05;
    function code(x, y) {
      let c = INSIDE;
      if (x < xMin) c |= LEFT;
      else if (x > xMax) c |= RIGHT;
      if (y < yMin) c |= TOP;
      else if (y > yMax) c |= BOTTOM;
      return c;
    }
    let c1 = code(x1, y1), c2 = code(x2, y2);
    while (true) {
      if (!(c1 | c2)) return [x1, y1, x2, y2];
      if (c1 & c2) return null;
      const out = c1 ? c1 : c2;
      let x, y;
      if (out & BOTTOM) { x = x1 + ((x2 - x1) * (yMax - y1)) / (y2 - y1); y = yMax; }
      else if (out & TOP) { x = x1 + ((x2 - x1) * (yMin - y1)) / (y2 - y1); y = yMin; }
      else if (out & RIGHT) { y = y1 + ((y2 - y1) * (xMax - x1)) / (x2 - x1); x = xMax; }
      else { y = y1 + ((y2 - y1) * (xMin - x1)) / (x2 - x1); x = xMin; }
      if (out === c1) { x1 = x; y1 = y; c1 = code(x1, y1); }
      else { x2 = x; y2 = y; c2 = code(x2, y2); }
    }
  }

  function computeSheetVectors(sheet) {
    let cutLines = [];
    let creaseLines = [];
    const windowCuts = [];
    const circles = [];
    const seamLines = [];
    const regCrosses = [];

    if (sheet.kind === 'acetate' && sheet.acetateTemplate) {
      const ac = sheet.acetateTemplate;
      cutLines.push([ac.x, ac.y, ac.x + ac.w, ac.y]);
      cutLines.push([ac.x + ac.w, ac.y, ac.x + ac.w, ac.y + ac.h]);
      cutLines.push([ac.x + ac.w, ac.y + ac.h, ac.x, ac.y + ac.h]);
      cutLines.push([ac.x, ac.y + ac.h, ac.x, ac.y]);
      if (ac.foldX !== null) {
        creaseLines.push([ac.foldX, ac.y, ac.foldX, ac.y + ac.h]);
      }
      windowCuts.push(ac.window);
    } else {
      const eps = 0.05;
      (sheet.pieces || []).forEach((piece) => {
        // Se for berço interno, tratar plataforma como painel virtual para bordas e vincos
        const panels = piece.insertPlatform
          ? [{
              id: 'insert-platform',
              x: piece.insertPlatform.x,
              y: piece.insertPlatform.y,
              w: piece.insertPlatform.w,
              h: piece.insertPlatform.h,
            }]
          : (piece.panels || []);
        const tabs = piece.tabs || [];

        if (piece.insertPlatform && piece.insertPlatform.holeRadius > 0) {
          const ip = piece.insertPlatform;
          circles.push({
            cx: ip.x + ip.w / 2,
            cy: ip.y + ip.h / 2,
            r: ip.holeRadius,
          });
        }

        function edgeOverlapList(p, x1, y1, x2, y2, isHorizontal) {
          const covered = [];
          panels.forEach((other) => {
            if (other.id === p.id) return;
            if (isHorizontal) {
              if (Math.abs(other.y + other.h - y1) < eps || Math.abs(other.y - y1) < eps) {
                const ox1 = Math.max(x1, other.x);
                const ox2 = Math.min(x2, other.x + other.w);
                if (ox2 - ox1 > eps) covered.push([ox1, ox2]);
              }
            } else {
              if (Math.abs(other.x + other.w - x1) < eps || Math.abs(other.x - x1) < eps) {
                const oy1 = Math.max(y1, other.y);
                const oy2 = Math.min(y2, other.y + other.h);
                if (oy2 - oy1 > eps) covered.push([oy1, oy2]);
              }
            }
          });
          tabs.forEach((tab) => {
            const ranges = tab.splitRanges || [null];
            ranges.forEach((sr) => {
              const tx = tab.x;
              const ty = sr ? sr.y : tab.y;
              const tw = tab.w;
              const th = sr ? sr.h : tab.h;
              if (isHorizontal) {
                const match = (tab.edge === 'top' && Math.abs(ty + th - y1) < eps) ||
                  (tab.edge === 'bottom' && Math.abs(ty - y1) < eps);
                if (match) {
                  const ox1 = Math.max(x1, tx);
                  const ox2 = Math.min(x2, tx + tw);
                  if (ox2 - ox1 > eps) covered.push([ox1, ox2]);
                }
              } else {
                const match = (tab.edge === 'left' && Math.abs(tx + tw - x1) < eps) ||
                  (tab.edge === 'right' && Math.abs(tx - x1) < eps);
                if (match) {
                  const oy1 = Math.max(y1, ty);
                  const oy2 = Math.min(y2, ty + th);
                  if (oy2 - oy1 > eps) covered.push([oy1, oy2]);
                }
              }
            });
          });
          return covered;
        }

        function subtractIntervals(start, end, intervals) {
          const sorted = intervals.slice().sort((a, b) => a[0] - b[0]);
          const open = [];
          let cur = start;
          sorted.forEach(([s, e]) => {
            if (s > cur + eps) open.push([cur, Math.min(end, s)]);
            cur = Math.max(cur, e);
          });
          if (cur < end - eps) open.push([cur, end]);
          return open;
        }

        const seenCreases = new Set();
        function addCrease(x1, y1, x2, y2) {
          const key = x1 < x2 || (x1 === x2 && y1 < y2)
            ? `${x1.toFixed(1)},${y1.toFixed(1)}-${x2.toFixed(1)},${y2.toFixed(1)}`
            : `${x2.toFixed(1)},${y2.toFixed(1)}-${x1.toFixed(1)},${y1.toFixed(1)}`;
          if (seenCreases.has(key)) return;
          seenCreases.add(key);
          creaseLines.push([x1, y1, x2, y2]);
        }

        panels.forEach((p) => {
          subtractIntervals(p.x, p.x + p.w, edgeOverlapList(p, p.x, p.y, p.x + p.w, p.y, true)).forEach(([a, b]) => cutLines.push([a, p.y, b, p.y]));
          subtractIntervals(p.x, p.x + p.w, edgeOverlapList(p, p.x, p.y + p.h, p.x + p.w, p.y + p.h, true)).forEach(([a, b]) => cutLines.push([a, p.y + p.h, b, p.y + p.h]));
          subtractIntervals(p.y, p.y + p.h, edgeOverlapList(p, p.x, p.y, p.x, p.y + p.h, false)).forEach(([a, b]) => cutLines.push([p.x, a, p.x, b]));
          subtractIntervals(p.y, p.y + p.h, edgeOverlapList(p, p.x + p.w, p.y, p.x + p.w, p.y + p.h, false)).forEach(([a, b]) => cutLines.push([p.x + p.w, a, p.x + p.w, b]));

          panels.forEach((other) => {
            if (other.id === p.id) return;
            if (Math.abs(p.x + p.w - other.x) < eps) {
              const oy1 = Math.max(p.y, other.y);
              const oy2 = Math.min(p.y + p.h, other.y + other.h);
              if (oy2 - oy1 > eps) addCrease(p.x + p.w, oy1, p.x + p.w, oy2);
            }
            if (Math.abs(p.y + p.h - other.y) < eps) {
              const ox1 = Math.max(p.x, other.x);
              const ox2 = Math.min(p.x + p.w, other.x + other.w);
              if (ox2 - ox1 > eps) addCrease(ox1, p.y + p.h, ox2, p.y + p.h);
            }
          });
        });

        tabs.forEach((tab) => {
          const ranges = tab.splitRanges || [null];
          ranges.forEach((sr) => {
            getTabCutSegments(tab, sr).forEach((seg) => cutLines.push(seg));
            const tx = tab.x;
            const ty = sr ? sr.y : tab.y;
            const tw = tab.w;
            const th = sr ? sr.h : tab.h;
            if (tab.edge === 'right') addCrease(tx, ty, tx, ty + th);
            else if (tab.edge === 'left') addCrease(tx + tw, ty, tx + tw, ty + th);
            else if (tab.edge === 'top') addCrease(tx, ty + th, tx + tw, ty + th);
            else if (tab.edge === 'bottom') addCrease(tx, ty, tx + tw, ty);
          });
        });

        if (piece.windowLocal) windowCuts.push(piece.windowLocal);
      });
    }

    // Se for ladrilho de Mosaico, clipar linhas no retângulo e gerar guias de emenda + cruzetas
    if (sheet.mosaic) {
      const m = sheet.mosaic;
      cutLines = cutLines.map(([x1, y1, x2, y2]) => clipSegmentToRect(x1, y1, x2, y2, m.clipX, m.clipY, m.clipW, m.clipH)).filter(Boolean);
      creaseLines = creaseLines.map(([x1, y1, x2, y2]) => clipSegmentToRect(x1, y1, x2, y2, m.clipX, m.clipY, m.clipW, m.clipH)).filter(Boolean);

      if (m.overlapRight) {
        const sx = m.clipX + m.clipW - m.overlapMm;
        seamLines.push([sx, m.clipY, sx, m.clipY + m.clipH]);
        regCrosses.push([sx, m.clipY + 12], [sx, m.clipY + m.clipH - 12]);
      }
      if (m.overlapBottom) {
        const sy = m.clipY + m.clipH - m.overlapMm;
        seamLines.push([m.clipX, sy, m.clipX + m.clipW, sy]);
        regCrosses.push([m.clipX + 12, sy], [m.clipX + m.clipW - 12, sy]);
      }
      if (m.overlapLeft) {
        regCrosses.push([m.clipX, m.clipY + 12], [m.clipX, m.clipY + m.clipH - 12]);
      }
      if (m.overlapTop) {
        regCrosses.push([m.clipX + 12, m.clipY], [m.clipX + m.clipW - 12, m.clipY]);
      }
    }

    return { cutLines, creaseLines, windowCuts, circles, seamLines, regCrosses };
  }

  function renderPanelDirectly(ctx, panel, state, dieline, pxPerMm, bleed, onAssetLoad) {
    const mp = dieline.master.panels[panel.id];
    if (!mp) return;
    const bL = panel.bleedEdges && panel.bleedEdges.left ? bleed : 0;
    const bR = panel.bleedEdges && panel.bleedEdges.right ? bleed : 0;
    const bT = panel.bleedEdges && panel.bleedEdges.top ? bleed : 0;
    const bB = panel.bleedEdges && panel.bleedEdges.bottom ? bleed : 0;

    const dx = (panel.x - bL) * pxPerMm;
    const dy = (panel.y - bT) * pxPerMm;
    const dw = (panel.w + bL + bR) * pxPerMm;
    const dh = (panel.h + bT + bB) * pxPerMm;

    const srcBL = panel.rotationDeg === 180 ? bR : bL;
    const srcBR = panel.rotationDeg === 180 ? bL : bR;
    const srcBT = panel.rotationDeg === 180 ? bB : bT;
    const srcBB = panel.rotationDeg === 180 ? bT : bB;

    const mRx = (mp.x - srcBL) * pxPerMm;
    const mRy = (mp.y - srcBT) * pxPerMm;
    const mRw = (mp.w + srcBL + srcBR) * pxPerMm;
    const mRh = (mp.h + srcBT + srcBB) * pxPerMm;

    ctx.save();
    ctx.beginPath();
    ctx.rect(dx, dy, dw, dh);
    ctx.clip();

    if (panel.rotationDeg === 180) {
      ctx.translate(dx + dw / 2, dy + dh / 2);
      ctx.rotate(Math.PI);
      ctx.translate(-dx - dw / 2, -dy - dh / 2);
    }

    // Mapear coordenadas do Master Canvas -> coordenadas locais da folha
    const shiftX = panel.rotationDeg === 180
      ? (dx - (mp.x - srcBL) * pxPerMm)
      : (panel.x - mp.x) * pxPerMm;
    const shiftY = panel.rotationDeg === 180
      ? (dy - (mp.y - srcBT) * pxPerMm)
      : (panel.y - mp.y) * pxPerMm;

    ctx.translate(shiftX, shiftY);
    drawPanelBackground(ctx, (state.panelBackgrounds || {})[panel.id], mRx, mRy, mRw, mRh, pxPerMm, onAssetLoad);

    const minX = mp.x - srcBL - 4;
    const maxX = mp.x + mp.w + srcBR + 4;
    const minY = mp.y - srcBT - 4;
    const maxY = mp.y + mp.h + srcBB + 4;

    (state.objects || []).forEach((obj) => {
      if (obj.visible === false) return;
      if (obj.x + obj.w < minX || obj.x > maxX || obj.y + obj.h < minY || obj.y > maxY) return;
      drawObject(ctx, obj, pxPerMm, onAssetLoad);
    });

    ctx.restore();
  }

  function drawSilhouetteMarksCanvas(ctx, pageW, pageH, pxPerMm) {
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.2, 0.5 * pxPerMm);

    // Quadrado 5x5mm no topo esquerdo
    ctx.fillRect(10 * pxPerMm, 10 * pxPerMm, 5 * pxPerMm, 5 * pxPerMm);

    // Cantoneira L topo direito
    ctx.beginPath();
    ctx.moveTo((pageW - 22) * pxPerMm, 10 * pxPerMm);
    ctx.lineTo((pageW - 10) * pxPerMm, 10 * pxPerMm);
    ctx.lineTo((pageW - 10) * pxPerMm, 22 * pxPerMm);
    ctx.stroke();

    // Cantoneira L base esquerda
    ctx.beginPath();
    ctx.moveTo(10 * pxPerMm, (pageH - 26) * pxPerMm);
    ctx.lineTo(10 * pxPerMm, (pageH - 14) * pxPerMm);
    ctx.lineTo(22 * pxPerMm, (pageH - 14) * pxPerMm);
    ctx.stroke();
    ctx.restore();
  }

  function renderPrintSheet(ctx, sheet, _unusedMasterCanvas, state, dieline, pxPerMm, exportOpts) {
    const opts = exportOpts || {};
    const guidesMode = opts.guides || 'full';
    const drawOverlayVectors = opts.drawOverlayVectors !== false;
    const pageWpx = Math.ceil(sheet.pageW * pxPerMm);
    const pageHpx = Math.ceil(sheet.pageH * pxPerMm);
    const bleed = dieline.config.bleed;

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pageWpx, pageHpx);

    // Se for Mosaico, clipar conteúdo da peça/acetato na janela do ladrilho
    ctx.save();
    if (sheet.mosaic) {
      const m = sheet.mosaic;
      ctx.beginPath();
      ctx.rect(m.clipX * pxPerMm, m.clipY * pxPerMm, m.clipW * pxPerMm, m.clipH * pxPerMm);
      ctx.clip();
    }

    if (sheet.kind === 'acetate' && sheet.acetateTemplate) {
      renderAcetateSheetBody(ctx, sheet, pxPerMm);
    } else {
      (sheet.pieces || []).forEach((piece) => {
        // Plataforma do Berço Interno
        if (piece.insertPlatform) {
          const ip = piece.insertPlatform;
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(ip.x * pxPerMm, ip.y * pxPerMm, ip.w * pxPerMm, ip.h * pxPerMm);
          ctx.fillStyle = '#475569';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `700 ${Math.max(8, 2.8 * pxPerMm)}px system-ui, sans-serif`;
          const textY = ip.holeRadius > 0 ? (ip.y + ip.h * 0.16) * pxPerMm : (ip.y + ip.h * 0.5) * pxPerMm;
          ctx.fillText('BERÇO INTERNO — SUPORTE DO BONECO', (ip.x + ip.w / 2) * pxPerMm, textY);
          if (ip.holeRadius > 0) {
            ctx.beginPath();
            ctx.arc((ip.x + ip.w / 2) * pxPerMm, (ip.y + ip.h / 2) * pxPerMm, ip.holeRadius * pxPerMm, 0, Math.PI * 2);
            ctx.fillStyle = '#e2e8f0';
            ctx.fill();
            ctx.fillStyle = '#64748b';
            ctx.font = `700 ${Math.max(7, 2.4 * pxPerMm)}px system-ui, sans-serif`;
            ctx.fillText(`RECORTAR ENCAIXE (Ø ${(ip.holeRadius * 0.2).toFixed(1)} cm)`, (ip.x + ip.w / 2) * pxPerMm, (ip.y + ip.h / 2) * pxPerMm);
          }
        }

        // Abas de cola / encaixe / trava / apoio
        (piece.tabs || []).forEach((tab) => {
          const ranges = tab.splitRanges || [null];
          ranges.forEach((sr) => {
            ctx.save();
            traceTabPath(ctx, tab, pxPerMm, sr);
            ctx.fillStyle = tab.kind === 'tuck' ? '#f8fafc' : '#ffffff';
            ctx.fill();
            ctx.clip();

            if (tab.kind === 'glue') {
              ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
              ctx.lineWidth = Math.max(0.8, 0.25 * pxPerMm);
              const tx = tab.x * pxPerMm;
              const ty = (sr ? sr.y : tab.y) * pxPerMm;
              const tw = tab.w * pxPerMm;
              const th = (sr ? sr.h : tab.h) * pxPerMm;
              for (let d = -th; d < tw + th; d += 4.5 * pxPerMm) {
                ctx.beginPath();
                ctx.moveTo(tx + d, ty);
                ctx.lineTo(tx + d + th, ty + th);
                ctx.stroke();
              }
            }

            const tx = tab.x * pxPerMm;
            const ty = (sr ? sr.y : tab.y) * pxPerMm;
            const tw = tab.w * pxPerMm;
            const th = (sr ? sr.h : tab.h) * pxPerMm;
            if (tab.label) {
              ctx.fillStyle = '#64748b';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              const fSize = Math.max(6, Math.min(2.8 * pxPerMm, Math.min(tw, th) * 0.42));
              ctx.font = `700 ${fSize}px system-ui, sans-serif`;
              if (tab.edge === 'right' || tab.edge === 'left') {
                ctx.save();
                ctx.translate(tx + tw / 2, ty + th / 2);
                ctx.rotate(-Math.PI / 2);
                const txt = tab.targetNote ? `${tab.label} ${tab.targetNote}` : tab.label;
                ctx.fillText(txt, 0, 0);
                ctx.restore();
              } else {
                const txt = tab.targetNote && tw > 45 * pxPerMm ? `${tab.label} (${tab.targetNote})` : tab.label;
                ctx.fillText(txt, tx + tw / 2, ty + th / 2);
              }
            }
            ctx.restore();
          });
        });

        // Painéis com arte renderizada diretamente em resolução nativa
        (piece.panels || []).forEach((panel) => {
          renderPanelDirectly(ctx, panel, state, dieline, pxPerMm, bleed, opts.onAssetLoad);
        });

        // Área vazada do visor
        if (piece.windowLocal) {
          const wl = piece.windowLocal;
          ctx.save();
          Dieline.traceWindowPath(
            ctx,
            wl.x * pxPerMm,
            wl.y * pxPerMm,
            wl.w * pxPerMm,
            wl.h * pxPerMm,
            wl.radius * pxPerMm,
            wl.style,
            { openLeft: wl.openLeft, openRight: wl.openRight }
          );
          ctx.fillStyle = '#f8fafc';
          ctx.fill();
          ctx.clip();

          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.lineWidth = Math.max(0.8, 0.25 * pxPerMm);
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(wl.x * pxPerMm, wl.y * pxPerMm);
          ctx.lineTo((wl.x + wl.w) * pxPerMm, (wl.y + wl.h) * pxPerMm);
          ctx.moveTo((wl.x + wl.w) * pxPerMm, wl.y * pxPerMm);
          ctx.lineTo(wl.x * pxPerMm, (wl.y + wl.h) * pxPerMm);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = '#94a3b8';
          ctx.font = `700 ${Math.max(8, 2.8 * pxPerMm)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('RECORTAR VISOR', (wl.x + wl.w * 0.5) * pxPerMm, (wl.y + wl.h * 0.5) * pxPerMm);
          ctx.restore();
        }
      });
    }

    // Faixa sutil de sobreposição no mosaico (para colagem)
    if (sheet.mosaic) {
      const m = sheet.mosaic;
      ctx.save();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
      if (m.overlapRight) {
        ctx.fillRect((m.clipX + m.clipW - m.overlapMm) * pxPerMm, m.clipY * pxPerMm, m.overlapMm * pxPerMm, m.clipH * pxPerMm);
      }
      if (m.overlapBottom) {
        ctx.fillRect(m.clipX * pxPerMm, (m.clipY + m.clipH - m.overlapMm) * pxPerMm, m.clipW * pxPerMm, m.overlapMm * pxPerMm);
      }
      ctx.restore();
    }

    ctx.restore(); // fim do clip do mosaico

    // Marcas Silhouette / Cricut
    if (opts.silhouetteMarks) {
      drawSilhouetteMarksCanvas(ctx, sheet.pageW, sheet.pageH, pxPerMm);
    }

    if (drawOverlayVectors && guidesMode !== 'none') {
      const vec = computeSheetVectors(sheet);
      const isFull = guidesMode === 'full';
      const isAc = sheet.kind === 'acetate';
      const cutColor = isAc ? '#0f172a' : isFull ? '#e11d48' : '#475569';
      const creaseColor = isAc ? '#e11d48' : isFull ? '#0284c7' : '#64748b';
      const lw = Math.max(0.9, (isFull ? 0.34 : 0.24) * pxPerMm);

      // Vincos tracejados
      ctx.save();
      ctx.strokeStyle = creaseColor;
      ctx.lineWidth = lw;
      ctx.setLineDash([3 * pxPerMm, 2 * pxPerMm]);
      ctx.beginPath();
      vec.creaseLines.forEach(([x1, y1, x2, y2]) => {
        ctx.moveTo(x1 * pxPerMm, y1 * pxPerMm);
        ctx.lineTo(x2 * pxPerMm, y2 * pxPerMm);
      });
      ctx.stroke();
      ctx.restore();

      // Cortes sólidos
      ctx.save();
      ctx.strokeStyle = cutColor;
      ctx.lineWidth = lw;
      ctx.beginPath();
      vec.cutLines.forEach(([x1, y1, x2, y2]) => {
        ctx.moveTo(x1 * pxPerMm, y1 * pxPerMm);
        ctx.lineTo(x2 * pxPerMm, y2 * pxPerMm);
      });
      vec.circles.forEach((c) => {
        ctx.moveTo((c.cx + c.r) * pxPerMm, c.cy * pxPerMm);
        ctx.arc(c.cx * pxPerMm, c.cy * pxPerMm, c.r * pxPerMm, 0, Math.PI * 2);
      });
      ctx.stroke();
      ctx.restore();

      // Corte do visor
      vec.windowCuts.forEach((wl) => {
        ctx.save();
        if (sheet.mosaic) {
          const m = sheet.mosaic;
          ctx.beginPath();
          ctx.rect(m.clipX * pxPerMm, m.clipY * pxPerMm, m.clipW * pxPerMm, m.clipH * pxPerMm);
          ctx.clip();
        }
        Dieline.traceWindowPath(
          ctx,
          wl.x * pxPerMm,
          wl.y * pxPerMm,
          wl.w * pxPerMm,
          wl.h * pxPerMm,
          wl.radius * pxPerMm,
          wl.style,
          { openLeft: wl.openLeft, openRight: wl.openRight }
        );
        ctx.strokeStyle = isAc ? '#0284c7' : cutColor;
        if (isAc) ctx.setLineDash([3 * pxPerMm, 2 * pxPerMm]);
        ctx.lineWidth = lw;
        ctx.stroke();
        ctx.restore();
      });

      // Linhas de emenda do mosaico + cruzetas de registro
      if (vec.seamLines.length > 0 || vec.regCrosses.length > 0) {
        ctx.save();
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = Math.max(0.9, 0.3 * pxPerMm);
        ctx.setLineDash([4 * pxPerMm, 2.5 * pxPerMm]);
        ctx.beginPath();
        vec.seamLines.forEach(([x1, y1, x2, y2]) => {
          ctx.moveTo(x1 * pxPerMm, y1 * pxPerMm);
          ctx.lineTo(x2 * pxPerMm, y2 * pxPerMm);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        vec.regCrosses.forEach(([cx, cy]) => {
          const r = 2.6 * pxPerMm;
          ctx.beginPath();
          ctx.arc(cx * pxPerMm, cy * pxPerMm, r, 0, Math.PI * 2);
          ctx.moveTo(cx * pxPerMm - r * 1.4, cy * pxPerMm);
          ctx.lineTo(cx * pxPerMm + r * 1.4, cy * pxPerMm);
          ctx.moveTo(cx * pxPerMm, cy * pxPerMm - r * 1.4);
          ctx.lineTo(cx * pxPerMm, cy * pxPerMm + r * 1.4);
          ctx.stroke();
        });
        ctx.restore();
      }

      if (sheet.kind === 'acetate' && sheet.acetateTemplate) {
        renderAcetateLabels(ctx, sheet, pxPerMm);
      }
      drawSheetFooterAndRuler(ctx, sheet, pxPerMm);
    }

    ctx.restore();
  }

  function renderAcetateSheetBody(ctx, sheet, pxPerMm) {
    const ac = sheet.acetateTemplate;
    const x = ac.x * pxPerMm;
    const y = ac.y * pxPerMm;
    const w = ac.w * pxPerMm;
    const h = ac.h * pxPerMm;

    ctx.save();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
    ctx.fillRect(x, y, w, h);

    const win = ac.window;
    Dieline.traceWindowPath(ctx, win.x * pxPerMm, win.y * pxPerMm, win.w * pxPerMm, win.h * pxPerMm, win.radius * pxPerMm, win.style);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }

  function renderAcetateLabels(ctx, sheet, pxPerMm) {
    const ac = sheet.acetateTemplate;
    const x = ac.x * pxPerMm;
    const y = ac.y * pxPerMm;
    const w = ac.w * pxPerMm;
    const h = ac.h * pxPerMm;
    const win = ac.window;

    ctx.save();
    if (ac.foldX !== null) {
      ctx.fillStyle = '#e11d48';
      ctx.font = `700 ${Math.max(8, 2.4 * pxPerMm)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('DOBRAR 90° AQUI', ac.foldX * pxPerMm, Math.max(8 * pxPerMm, y - 3 * pxPerMm));
    }

    ctx.fillStyle = '#0369a1';
    ctx.font = `700 ${Math.max(9, 2.8 * pxPerMm)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('ÁREA VISÍVEL DO VISOR', (win.x + win.w / 2) * pxPerMm, (win.y + win.h / 2) * pxPerMm);

    if (!sheet.mosaic) {
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 ${Math.max(9, 2.8 * pxPerMm)}px system-ui, sans-serif`;
      ctx.fillText(`MOLDE ACETATO — ${(ac.w / 10).toFixed(1)} × ${(ac.h / 10).toFixed(1)} cm (${ac.w} × ${ac.h} mm)`, x + w / 2, y + h + 6 * pxPerMm);
      ctx.fillStyle = '#475569';
      ctx.font = `500 ${Math.max(8, 2.2 * pxPerMm)}px system-ui, sans-serif`;
      ctx.fillText(`Margem cola: Esq ${ac.margins.left}mm • Dir ${ac.margins.right}mm • Topo ${ac.margins.top}mm • Base ${ac.margins.bottom}mm`, x + w / 2, y + h + 11 * pxPerMm);
    }
    ctx.restore();
  }

  function drawSheetFooterAndRuler(ctx, sheet, pxPerMm) {
    ctx.save();
    const rulerW = 50;
    const rx = sheet.pageW - 58;
    const ry = sheet.pageH - 4.8;

    ctx.strokeStyle = '#334155';
    ctx.fillStyle = '#334155';
    ctx.lineWidth = Math.max(0.8, 0.25 * pxPerMm);
    ctx.beginPath();
    ctx.moveTo(rx * pxPerMm, ry * pxPerMm);
    ctx.lineTo((rx + rulerW) * pxPerMm, ry * pxPerMm);
    for (let mm = 0; mm <= rulerW; mm += 5) {
      const tickH = mm % 10 === 0 ? 2.4 : 1.4;
      ctx.moveTo((rx + mm) * pxPerMm, ry * pxPerMm);
      ctx.lineTo((rx + mm) * pxPerMm, (ry - tickH) * pxPerMm);
    }
    ctx.stroke();

    ctx.font = `700 ${Math.max(6, 1.75 * pxPerMm)}px system-ui, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('CONFERÊNCIA 5 cm (50 mm)', (rx + rulerW) * pxPerMm, (sheet.pageH - 8.6) * pxPerMm);

    ctx.textAlign = 'left';
    ctx.font = `600 ${Math.max(6, 1.85 * pxPerMm)}px system-ui, sans-serif`;
    ctx.fillStyle = '#475569';
    const maxInfoW = (rx - 14) * pxPerMm;
    const info = `FunkoBox • ${sheet.title} (${sheet.index}/${sheet.total}) • ${sheet.paperSize || 'A4'} 100%`;
    ctx.fillText(info, 8 * pxPerMm, (sheet.pageH - 8.2) * pxPerMm, maxInfoW);

    ctx.font = `600 ${Math.max(5.5, 1.75 * pxPerMm)}px system-ui, sans-serif`;
    ctx.fillStyle = '#e11d48';
    ctx.fillText('━━ Corte Sólido', 8 * pxPerMm, (sheet.pageH - 4.6) * pxPerMm);
    ctx.fillStyle = '#0284c7';
    ctx.fillText('╌╌ Vinco / Dobra', 34 * pxPerMm, (sheet.pageH - 4.6) * pxPerMm);
    if (sheet.mosaic) {
      ctx.fillStyle = '#059669';
      ctx.fillText('╌╌ Emenda 12mm', 62 * pxPerMm, (sheet.pageH - 4.6) * pxPerMm);
    }

    ctx.restore();
  }

  return {
    getCachedImage,
    roundedRectPath,
    drawPanelBackground,
    drawObject,
    renderMasterArtwork,
    computeSheetVectors,
    renderPrintSheet,
    detectWindowCollisions,
  };
});
