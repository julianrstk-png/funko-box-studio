(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.FunkoDieline = factory();
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const PAPER_SIZES = {
    A4: { id: 'A4', w: 210, h: 297, label: 'A4 (21 × 29,7 cm)' },
    A3: { id: 'A3', w: 297, h: 420, label: 'A3 (29,7 × 42 cm)' },
  };

  const SAFE_MARGIN = 6; // mm em cada lado para área imprimível segura
  const FOOTER_RESERVE = 11; // mm reservados no rodapé para régua 50mm e legenda
  const MOSAIC_OVERLAP = 12; // mm de sobreposição para colar folhas no modo mosaico

  const BOX_PRESETS = {
    padrao: {
      id: 'padrao',
      name: 'Padrão 4" Convencional',
      badge: '3 Folhas A4',
      desc: '11,5 × 16,0 × 9,0 cm (tamanho oficial Funko)',
      width: 115,
      height: 160,
      depth: 90,
      glueTab: 14,
      tuckTab: 18,
      windowType: 'wrap',
      windowStyle: 'funko_curve',
      windowConfig: { topPct: 24, bottomPct: 16, leftPct: 11, rightPct: 11, sideDepthPct: 52, radiusMm: 6 },
    },
    pocket: {
      id: 'pocket',
      name: 'Pocket / Médio',
      badge: '2 Folhas A4',
      desc: '7,5 × 10,5 × 6,0 cm (chaveiros / miniaturas)',
      width: 75,
      height: 105,
      depth: 60,
      glueTab: 12,
      tuckTab: 16,
      windowType: 'wrap',
      windowStyle: 'funko_curve',
      windowConfig: { topPct: 24, bottomPct: 16, leftPct: 11, rightPct: 11, sideDepthPct: 52, radiusMm: 5 },
    },
    mini: {
      id: 'mini',
      name: 'Mini (1 Folha A4)',
      badge: '1 Folha A4',
      desc: '5,4 × 7,2 × 3,8 cm (cabe inteira em 1 folha)',
      width: 54,
      height: 72,
      depth: 38,
      glueTab: 11,
      tuckTab: 15,
      windowType: 'wrap',
      windowStyle: 'rounded',
      windowConfig: { topPct: 24, bottomPct: 16, leftPct: 12, rightPct: 12, sideDepthPct: 50, radiusMm: 4 },
    },
    duplo: {
      id: 'duplo',
      name: 'Duplo / Casal 2-Pack',
      badge: '6 Folhas A4',
      desc: '20,0 × 16,0 × 9,0 cm (2 bonecos lado a lado)',
      width: 200,
      height: 160,
      depth: 90,
      glueTab: 16,
      tuckTab: 20,
      windowType: 'wrap',
      windowStyle: 'funko_curve',
      windowConfig: { topPct: 24, bottomPct: 16, leftPct: 8, rightPct: 8, sideDepthPct: 52, radiusMm: 7 },
    },
    super: {
      id: 'super',
      name: 'Super 6" Grande',
      badge: '6 Folhas A4',
      desc: '16,5 × 20,5 × 14,0 cm (bonecos grandes ~15cm)',
      width: 165,
      height: 205,
      depth: 140,
      glueTab: 16,
      tuckTab: 20,
      windowType: 'wrap',
      windowStyle: 'funko_curve',
      windowConfig: { topPct: 23, bottomPct: 15, leftPct: 10, rightPct: 10, sideDepthPct: 50, radiusMm: 8 },
    },
    jumbo10: {
      id: 'jumbo10',
      name: 'Jumbo 10" (Mosaico)',
      badge: 'Mosaico A4',
      desc: '23,0 × 33,0 × 21,5 cm (boneco gigante 25cm)',
      width: 230,
      height: 330,
      depth: 215,
      glueTab: 18,
      tuckTab: 22,
      windowType: 'wrap',
      windowStyle: 'funko_curve',
      windowConfig: { topPct: 22, bottomPct: 15, leftPct: 10, rightPct: 10, sideDepthPct: 50, radiusMm: 10 },
    },
    gigante5x: {
      id: 'gigante5x',
      name: 'Gigante 5× (Mosaico A4)',
      badge: 'Mosaico 5×',
      desc: '57,5 × 80,0 × 45,0 cm (5× maior — divide em grade A4)',
      width: 575,
      height: 800,
      depth: 450,
      glueTab: 20,
      tuckTab: 24,
      windowType: 'wrap',
      windowStyle: 'funko_curve',
      windowConfig: { topPct: 22, bottomPct: 15, leftPct: 10, rightPct: 10, sideDepthPct: 50, radiusMm: 14 },
    },
  };

  function clamp(val, min, max) {
    const n = Number(val);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function round1(val) {
    return Math.round(val * 10) / 10;
  }

  function normalizeConfig(raw) {
    const base = raw || {};
    const wc = base.windowConfig || {};
    const width = clamp(base.width ?? 115, 40, 700);
    const height = clamp(base.height ?? 160, 50, 900);
    const depth = clamp(base.depth ?? 90, 30, 500);
    const glueTab = clamp(base.glueTab ?? 14, 10, 24);
    const tuckTab = clamp(base.tuckTab ?? 18, 12, 28);
    const bleed = clamp(base.bleed ?? 3, 0, 5);
    const windowType = ['wrap', 'front', 'none'].includes(base.windowType) ? base.windowType : 'wrap';
    const windowStyle = ['rounded', 'funko_curve'].includes(base.windowStyle) ? base.windowStyle : 'funko_curve';
    const acetateMargin = clamp(base.acetateMargin ?? 10, 6, 20);
    const paperSize = base.paperSize === 'A3' ? 'A3' : 'A4';
    const insertEnabled = base.insertEnabled !== undefined ? !!base.insertEnabled : true;
    const defaultStand = Math.round(clamp(height * 0.14, 12, 60));
    const insertStandMm = clamp(base.insertStandMm ?? defaultStand, 10, 80);
    const maxHole = Math.max(0, Math.floor(Math.min(width, depth) - 14));
    const defaultHole = Math.min(maxHole, Math.round(Math.min(width, depth) * 0.48));
    const insertHoleDiaMm = clamp(base.insertHoleDiaMm ?? defaultHole, 0, maxHole);

    return {
      width,
      height,
      depth,
      glueTab,
      tuckTab,
      bleed,
      windowType,
      windowStyle,
      acetateMargin,
      paperSize,
      insertEnabled,
      insertStandMm,
      insertHoleDiaMm,
      windowConfig: {
        topPct: clamp(wc.topPct ?? 24, 14, 42),
        bottomPct: clamp(wc.bottomPct ?? 16, 10, 34),
        leftPct: clamp(wc.leftPct ?? 11, 6, 26),
        rightPct: clamp(wc.rightPct ?? 11, 6, 26),
        sideDepthPct: clamp(wc.sideDepthPct ?? 52, 25, 76),
        radiusMm: clamp(wc.radiusMm ?? 6, 1, 24),
      },
    };
  }

  function computeWindow(cfg, panels) {
    if (cfg.windowType === 'none') {
      return null;
    }
    const { front, right } = panels;
    const wc = cfg.windowConfig;
    const leftPad = Math.max(6, round1((front.w * wc.leftPct) / 100));
    const rightPad = Math.max(6, round1((front.w * wc.rightPct) / 100));
    const topPad = Math.max(8, round1((front.h * wc.topPct) / 100));
    const bottomPad = Math.max(8, round1((front.h * wc.bottomPct) / 100));

    const winH = Math.max(20, round1(front.h - topPad - bottomPad));
    const winX = round1(front.x + leftPad);
    const winY = round1(front.y + topPad);

    let frontWinW;
    let sideWinW = 0;
    if (cfg.windowType === 'wrap') {
      frontWinW = Math.max(16, round1(front.w - leftPad));
      sideWinW = Math.min(round1(right.w - 6), Math.max(10, round1((right.w * wc.sideDepthPct) / 100)));
    } else {
      frontWinW = Math.max(16, round1(front.w - leftPad - rightPad));
    }

    const totalWinW = round1(frontWinW + sideWinW);
    const radius = round1(Math.min(wc.radiusMm, winH / 3, frontWinW / 3));

    const maxMarginTop = Math.max(3, round1(topPad - 2));
    const maxMarginBottom = Math.max(3, round1(bottomPad - 2));
    const maxMarginLeft = Math.max(3, round1(leftPad - 2));
    const maxMarginRight = cfg.windowType === 'wrap'
      ? Math.max(3, round1(right.w - sideWinW - 2))
      : Math.max(3, round1(rightPad - 2));

    const acetateMargins = {
      top: Math.min(cfg.acetateMargin, maxMarginTop),
      bottom: Math.min(cfg.acetateMargin, maxMarginBottom),
      left: Math.min(cfg.acetateMargin, maxMarginLeft),
      right: Math.min(cfg.acetateMargin, maxMarginRight),
    };

    const acetateW = round1(acetateMargins.left + totalWinW + acetateMargins.right);
    const acetateH = round1(acetateMargins.top + winH + acetateMargins.bottom);

    return {
      type: cfg.windowType,
      style: cfg.windowStyle,
      x: winX,
      y: winY,
      w: totalWinW,
      h: winH,
      frontW: frontWinW,
      sideW: sideWinW,
      leftPad,
      rightPad,
      topPad,
      bottomPad,
      radius,
      foldXInMaster: cfg.windowType === 'wrap' ? round1(front.x + front.w) : null,
      acetate: {
        w: acetateW,
        h: acetateH,
        margins: acetateMargins,
        foldX: cfg.windowType === 'wrap' ? round1(acetateMargins.left + frontWinW) : null,
        windowX: acetateMargins.left,
        windowY: acetateMargins.top,
      },
    };
  }

  function computeMasterLayout(cfg) {
    const margin = Math.max(16, Math.round(Math.min(cfg.width, cfg.height) * 0.08));
    const W = cfg.width;
    const H = cfg.height;
    const D = cfg.depth;

    const yWalls = margin + D;
    const xLeft = margin;
    const xFront = xLeft + D;
    const xRight = xFront + W;
    const xBack = xRight + D;

    const panels = {
      left: { id: 'left', label: 'Lat. Esquerda', shortLabel: 'ESQ', x: xLeft, y: yWalls, w: D, h: H },
      front: { id: 'front', label: 'Frente', shortLabel: 'FRENTE', x: xFront, y: yWalls, w: W, h: H },
      right: { id: 'right', label: 'Lat. Direita', shortLabel: 'DIR', x: xRight, y: yWalls, w: D, h: H },
      back: { id: 'back', label: 'Costas', shortLabel: 'COSTAS', x: xBack, y: yWalls, w: W, h: H },
      top: { id: 'top', label: 'Tampa Superior', shortLabel: 'TAMPA', x: xFront, y: margin, w: W, h: D },
      bottom: { id: 'bottom', label: 'Base Inferior', shortLabel: 'BASE', x: xFront, y: yWalls + H, w: W, h: D },
    };

    const panelList = [
      panels.top,
      panels.left,
      panels.front,
      panels.right,
      panels.back,
      panels.bottom,
    ];

    const masterW = round1(2 * margin + 2 * W + 2 * D);
    const masterH = round1(2 * margin + H + 2 * D);
    const win = computeWindow(cfg, panels);

    return {
      margin,
      width: masterW,
      height: masterH,
      panels,
      panelList,
      window: win,
    };
  }

  function getPageDimensions(orientation, paperSize) {
    const spec = PAPER_SIZES[paperSize === 'A3' ? 'A3' : 'A4'];
    return orientation === 'landscape'
      ? { w: spec.h, h: spec.w, orientation: 'landscape', paperSize: spec.id }
      : { w: spec.w, h: spec.h, orientation: 'portrait', paperSize: spec.id };
  }

  function makeTab(id, edge, x, y, w, h, label, targetNote, kind, opts) {
    const o = opts || {};
    return {
      id,
      edge,
      x: round1(x),
      y: round1(y),
      w: round1(w),
      h: round1(h),
      label: label || '',
      targetNote: targetNote || '',
      kind: kind || 'glue',
      bevel: o.bevel ?? 4,
      radius: o.radius ?? 5,
      splitRanges: o.splitRanges || null,
    };
  }

  function evaluateFit(contentW, contentH, bleed, orientation, paperSize) {
    const page = getPageDimensions(orientation, paperSize);
    const maxW = page.w - 2 * SAFE_MARGIN - 2 * bleed;
    const maxH = page.h - SAFE_MARGIN - FOOTER_RESERVE - 2 * bleed;
    const fits = contentW <= maxW + 0.01 && contentH <= maxH + 0.01;
    const extraW = maxW - contentW;
    const extraH = maxH - contentH;
    return {
      fits,
      orientation,
      paperSize: page.paperSize,
      pageW: page.w,
      pageH: page.h,
      maxW,
      maxH,
      extraW,
      extraH,
      minSlack: Math.min(extraW, extraH),
    };
  }

  function computePieceBounds(piece, bleed) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    (piece.panels || []).forEach((p) => {
      const bL = p.bleedEdges && p.bleedEdges.left ? bleed : 0;
      const bR = p.bleedEdges && p.bleedEdges.right ? bleed : 0;
      const bT = p.bleedEdges && p.bleedEdges.top ? bleed : 0;
      const bB = p.bleedEdges && p.bleedEdges.bottom ? bleed : 0;
      minX = Math.min(minX, p.x - bL);
      minY = Math.min(minY, p.y - bT);
      maxX = Math.max(maxX, p.x + p.w + bR);
      maxY = Math.max(maxY, p.y + p.h + bB);
    });

    (piece.tabs || []).forEach((t) => {
      minX = Math.min(minX, t.x);
      minY = Math.min(minY, t.y);
      maxX = Math.max(maxX, t.x + t.w);
      maxY = Math.max(maxY, t.y + t.h);
    });

    if (piece.insertPlatform) {
      const ip = piece.insertPlatform;
      minX = Math.min(minX, ip.x);
      minY = Math.min(minY, ip.y);
      maxX = Math.max(maxX, ip.x + ip.w);
      maxY = Math.max(maxY, ip.y + ip.h);
    }

    return {
      minX: round1(minX),
      minY: round1(minY),
      maxX: round1(maxX),
      maxY: round1(maxY),
      w: round1(maxX - minX),
      h: round1(maxY - minY),
    };
  }

  function translatePiece(piece, dx, dy) {
    (piece.panels || []).forEach((p) => {
      p.x = round1(p.x + dx);
      p.y = round1(p.y + dy);
    });
    (piece.tabs || []).forEach((t) => {
      t.x = round1(t.x + dx);
      t.y = round1(t.y + dy);
      if (t.splitRanges) {
        t.splitRanges = t.splitRanges.map((r) => ({
          y: round1(r.y + dy),
          h: round1(r.h),
        }));
      }
    });
    if (piece.windowLocal) {
      piece.windowLocal.x = round1(piece.windowLocal.x + dx);
      piece.windowLocal.y = round1(piece.windowLocal.y + dy);
    }
    if (piece.insertPlatform) {
      piece.insertPlatform.x = round1(piece.insertPlatform.x + dx);
      piece.insertPlatform.y = round1(piece.insertPlatform.y + dy);
    }
  }

  function clonePiece(piece) {
    return JSON.parse(JSON.stringify(piece));
  }

  function centerPiecesOnSheet(pieces, pageW, pageH, bleed) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    pieces.forEach((piece) => {
      const b = computePieceBounds(piece, bleed);
      minX = Math.min(minX, b.minX);
      minY = Math.min(minY, b.minY);
      maxX = Math.max(maxX, b.maxX);
      maxY = Math.max(maxY, b.maxY);
    });
    const totalW = maxX - minX;
    const totalH = maxY - minY;
    const availW = pageW;
    const availH = pageH - FOOTER_RESERVE;
    const targetMinX = Math.max(SAFE_MARGIN, round1((availW - totalW) / 2));
    const targetMinY = Math.max(SAFE_MARGIN, round1((availH - totalH) / 2 + 1));
    const dx = targetMinX - minX;
    const dy = targetMinY - minY;
    pieces.forEach((piece) => translatePiece(piece, dx, dy));
    return {
      minX: round1(minX + dx),
      minY: round1(minY + dy),
      maxX: round1(maxX + dx),
      maxY: round1(maxY + dy),
    };
  }

  // Motor de Mosaico / Pôster: fatia automaticamente peças maiores que 1 folha com sobreposição de 12 mm
  function computeGridPlan(totalW, totalH, orientation, paperSize) {
    const page = getPageDimensions(orientation, paperSize);
    const maxW = page.w - 2 * SAFE_MARGIN;
    const maxH = page.h - SAFE_MARGIN - FOOTER_RESERVE;
    const ov = MOSAIC_OVERLAP;

    const cols = totalW <= maxW + 0.01 ? 1 : Math.max(2, Math.ceil((totalW - ov) / (maxW - ov)));
    const rows = totalH <= maxH + 0.01 ? 1 : Math.max(2, Math.ceil((totalH - ov) / (maxH - ov)));
    const stepX = cols === 1 ? totalW : round1((totalW - ov) / cols);
    const stepY = rows === 1 ? totalH : round1((totalH - ov) / rows);

    return {
      orientation,
      paperSize: page.paperSize,
      pageW: page.w,
      pageH: page.h,
      maxW,
      maxH,
      cols,
      rows,
      count: cols * rows,
      stepX,
      stepY,
      overlapMm: ov,
    };
  }

  function chooseBestGrid(totalW, totalH, paperSize) {
    const gP = computeGridPlan(totalW, totalH, 'portrait', paperSize);
    const gL = computeGridPlan(totalW, totalH, 'landscape', paperSize);
    if (gL.count < gP.count) return gL;
    if (gP.count < gL.count) return gP;
    // Empate: escolher orientação que dá maior folga nos ladrilhos
    const tileWP = gP.cols === 1 ? totalW : gP.stepX + gP.overlapMm;
    const tileHP = gP.rows === 1 ? totalH : gP.stepY + gP.overlapMm;
    const slackP = Math.min(gP.maxW - tileWP, gP.maxH - tileHP);

    const tileWL = gL.cols === 1 ? totalW : gL.stepX + gL.overlapMm;
    const tileHL = gL.rows === 1 ? totalH : gL.stepY + gL.overlapMm;
    const slackL = Math.min(gL.maxW - tileWL, gL.maxH - tileHL);
    return slackL >= slackP ? gL : gP;
  }

  function tilePieceToSheets(piece, titleBase, kind, bleed, paperSize) {
    const rawBounds = computePieceBounds(piece, bleed);
    // Normalizar origem da peça em (0, 0)
    const normPiece = clonePiece(piece);
    translatePiece(normPiece, -rawBounds.minX, -rawBounds.minY);
    const totalW = rawBounds.w;
    const totalH = rawBounds.h;

    const grid = chooseBestGrid(totalW, totalH, paperSize);
    const sheets = [];

    if (grid.count === 1) {
      const p = clonePiece(normPiece);
      const bounds = centerPiecesOnSheet([p], grid.pageW, grid.pageH, bleed);
      sheets.push({
        id: '',
        index: 0,
        total: 0,
        kind: kind || 'box',
        title: titleBase,
        subtitle: `Peça inteira • Imprimir em ${grid.paperSize} ${grid.orientation === 'landscape' ? 'Paisagem' : 'Retrato'} 100%`,
        orientation: grid.orientation,
        paperSize: grid.paperSize,
        pageW: grid.pageW,
        pageH: grid.pageH,
        pieces: [p],
        mosaic: null,
        bounds,
      });
      return sheets;
    }

    let partIdx = 0;
    for (let r = 0; r < grid.rows; r++) {
      for (let c = 0; c < grid.cols; c++) {
        partIdx += 1;
        const clipX = round1(c * grid.stepX);
        const clipY = round1(r * grid.stepY);
        const clipW = round1(c < grid.cols - 1 ? grid.stepX + grid.overlapMm : totalW - clipX);
        const clipH = round1(r < grid.rows - 1 ? grid.stepY + grid.overlapMm : totalH - clipY);

        const offsetX = Math.max(SAFE_MARGIN, round1((grid.pageW - clipW) / 2));
        const offsetY = Math.max(SAFE_MARGIN, round1((grid.pageH - FOOTER_RESERVE - clipH) / 2 + 1));

        const tilePiece = clonePiece(normPiece);
        translatePiece(tilePiece, offsetX - clipX, offsetY - clipY);

        sheets.push({
          id: '',
          index: 0,
          total: 0,
          kind: kind || 'box',
          title: `${titleBase} — Mosaico ${partIdx}/${grid.count} (L${r + 1}·C${c + 1})`,
          subtitle: `Emenda com sobreposição de ${grid.overlapMm} mm • Alinhe as cruzetas ⊕ • ${grid.paperSize} ${grid.orientation === 'landscape' ? 'Paisagem' : 'Retrato'}`,
          orientation: grid.orientation,
          paperSize: grid.paperSize,
          pageW: grid.pageW,
          pageH: grid.pageH,
          pieces: [tilePiece],
          mosaic: {
            row: r,
            col: c,
            rows: grid.rows,
            cols: grid.cols,
            overlapMm: grid.overlapMm,
            overlapRight: c < grid.cols - 1,
            overlapBottom: r < grid.rows - 1,
            overlapLeft: c > 0,
            overlapTop: r > 0,
            clipX: offsetX,
            clipY: offsetY,
            clipW,
            clipH,
          },
          bounds: {
            minX: offsetX,
            minY: offsetY,
            maxX: round1(offsetX + clipW),
            maxY: round1(offsetY + clipH),
          },
        });
      }
    }

    return sheets;
  }

  function buildAcetateSheets(cfg, master) {
    if (!master.window) return [];
    const ac = master.window.acetate;
    const grid = chooseBestGrid(ac.w, ac.h, cfg.paperSize);
    const sheets = [];

    if (grid.count === 1) {
      const boxX = Math.max(SAFE_MARGIN, round1((grid.pageW - ac.w) / 2));
      const boxY = Math.max(SAFE_MARGIN, round1((grid.pageH - FOOTER_RESERVE - ac.h) / 2 + 1));
      sheets.push({
        id: 'sheet-acetate',
        index: 0,
        total: 0,
        kind: 'acetate',
        title: 'Molde do Visor de Acetato',
        subtitle: `Corte em acetato cristal (${round1(ac.w)} × ${round1(ac.h)} mm) — Escala 1:1`,
        orientation: grid.orientation,
        paperSize: grid.paperSize,
        pageW: grid.pageW,
        pageH: grid.pageH,
        pieces: [],
        mosaic: null,
        acetateTemplate: {
          x: boxX,
          y: boxY,
          w: ac.w,
          h: ac.h,
          margins: ac.margins,
          foldX: ac.foldX !== null ? round1(boxX + ac.foldX) : null,
          window: {
            x: round1(boxX + ac.windowX),
            y: round1(boxY + ac.windowY),
            w: master.window.w,
            h: master.window.h,
            frontW: master.window.frontW,
            sideW: master.window.sideW,
            radius: master.window.radius,
            style: master.window.style,
            type: master.window.type,
          },
        },
        bounds: {
          minX: boxX,
          minY: boxY,
          maxX: round1(boxX + ac.w),
          maxY: round1(boxY + ac.h),
        },
      });
      return sheets;
    }

    // Mosaico para acetato em caixas gigantes
    let partIdx = 0;
    for (let r = 0; r < grid.rows; r++) {
      for (let c = 0; c < grid.cols; c++) {
        partIdx += 1;
        const clipLocalX = round1(c * grid.stepX);
        const clipLocalY = round1(r * grid.stepY);
        const clipW = round1(c < grid.cols - 1 ? grid.stepX + grid.overlapMm : ac.w - clipLocalX);
        const clipH = round1(r < grid.rows - 1 ? grid.stepY + grid.overlapMm : ac.h - clipLocalY);

        const offsetX = Math.max(SAFE_MARGIN, round1((grid.pageW - clipW) / 2));
        const offsetY = Math.max(SAFE_MARGIN, round1((grid.pageH - FOOTER_RESERVE - clipH) / 2 + 1));
        const boxX = round1(offsetX - clipLocalX);
        const boxY = round1(offsetY - clipLocalY);

        sheets.push({
          id: `sheet-acetate-${partIdx}`,
          index: 0,
          total: 0,
          kind: 'acetate',
          title: `Molde do Visor de Acetato — Mosaico ${partIdx}/${grid.count} (L${r + 1}·C${c + 1})`,
          subtitle: `Acetato cristal total (${round1(ac.w)} × ${round1(ac.h)} mm) • Emenda ${grid.overlapMm} mm`,
          orientation: grid.orientation,
          paperSize: grid.paperSize,
          pageW: grid.pageW,
          pageH: grid.pageH,
          pieces: [],
          mosaic: {
            row: r,
            col: c,
            rows: grid.rows,
            cols: grid.cols,
            overlapMm: grid.overlapMm,
            overlapRight: c < grid.cols - 1,
            overlapBottom: r < grid.rows - 1,
            overlapLeft: c > 0,
            overlapTop: r > 0,
            clipX: offsetX,
            clipY: offsetY,
            clipW,
            clipH,
          },
          acetateTemplate: {
            x: boxX,
            y: boxY,
            w: ac.w,
            h: ac.h,
            margins: ac.margins,
            foldX: ac.foldX !== null ? round1(boxX + ac.foldX) : null,
            window: {
              x: round1(boxX + ac.windowX),
              y: round1(boxY + ac.windowY),
              w: master.window.w,
              h: master.window.h,
              frontW: master.window.frontW,
              sideW: master.window.sideW,
              radius: master.window.radius,
              style: master.window.style,
              type: master.window.type,
            },
          },
          bounds: {
            minX: offsetX,
            minY: offsetY,
            maxX: round1(offsetX + clipW),
            maxY: round1(offsetY + clipH),
          },
        });
      }
    }
    return sheets;
  }

  function buildInsertSheets(cfg) {
    if (!cfg.insertEnabled) return [];
    const innerW = Math.max(20, round1(cfg.width - 2));
    const innerD = Math.max(20, round1(cfg.depth - 2));
    const standH = cfg.insertStandMm;
    const holeR = cfg.insertHoleDiaMm > 0
      ? round1(Math.min(innerW / 2 - 4, innerD / 2 - 4, cfg.insertHoleDiaMm / 2))
      : 0;

    const x0 = standH;
    const y0 = standH;
    const tabs = [
      makeTab('ins-top', 'top', x0, y0 - standH, innerW, standH, 'APOIO TRÁS', '', 'dust', { bevel: 4 }),
      makeTab('ins-bot', 'bottom', x0, y0 + innerD, innerW, standH, 'APOIO FRENTE', '', 'dust', { bevel: 4 }),
      makeTab('ins-left', 'left', x0 - standH, y0 + 2, standH, innerD - 4, 'ABA ESQ.', '', 'dust', { bevel: 4 }),
      makeTab('ins-right', 'right', x0 + innerW, y0 + 2, standH, innerD - 4, 'ABA DIR.', '', 'dust', { bevel: 4 }),
    ];

    const insertPiece = {
      id: 'piece-insert',
      label: 'Berço Interno (Suporte do Boneco)',
      panels: [],
      tabs,
      windowLocal: null,
      insertPlatform: {
        x: x0,
        y: y0,
        w: innerW,
        h: innerD,
        standH,
        holeRadius: holeR,
      },
    };

    const sheets = tilePieceToSheets(insertPiece, 'Berço Interno (Suporte do Boneco)', 'insert', 0, cfg.paperSize);
    sheets.forEach((s) => {
      if (!s.mosaic) {
        s.subtitle = `Plataforma ${innerW} × ${innerD} mm • Pés de ${standH} mm${holeR > 0 ? ` • Encaixe Ø${round1(holeR * 2)} mm` : ''}`;
      }
    });
    return sheets;
  }

  function buildTopOrBottomPiece(cfg, panelId, label, glueTargetNote, glueTabId, bleed, maxSideFlap) {
    const W = cfg.width;
    const D = cfg.depth;
    const glueH = cfg.glueTab;
    const tuckH = cfg.tuckTab;
    const sideFlap = Math.min(maxSideFlap, Math.max(10, Math.round(D * 0.36)));

    const x0 = sideFlap;
    const y0 = glueH;

    const panel = {
      id: panelId,
      label,
      x: x0,
      y: y0,
      w: W,
      h: D,
      rotationDeg: 0,
      bleedEdges: { top: false, bottom: false, left: false, right: false },
    };

    const tabs = [
      makeTab(glueTabId, 'top', x0, y0 - glueH, W, glueH, `COLA ${glueTabId}`, glueTargetNote, 'glue', { bevel: 5 }),
      makeTab(`${panelId}-tuck`, 'bottom', x0, y0 + D, W, tuckH, 'ENCAIXE', panelId === 'bottom' ? 'Encaixa nas Costas' : 'Encaixa na Frente', 'tuck', { radius: 6, bevel: 3 }),
      makeTab(`${panelId}-flap-l`, 'left', x0 - sideFlap, y0 + 2, sideFlap, D - 4, 'TRAVA', '', 'dust', { bevel: 4 }),
      makeTab(`${panelId}-flap-r`, 'right', x0 + W, y0 + 2, sideFlap, D - 4, 'TRAVA', '', 'dust', { bevel: 4 }),
    ];

    return {
      id: `piece-${panelId}`,
      label,
      panels: [panel],
      tabs,
      windowLocal: null,
    };
  }

  function buildSingleWallPiece(cfg, master, panelId, tabId, tabTargetNote, bleed) {
    const pMaster = master.panels[panelId];
    const pw = pMaster.w;
    const ph = pMaster.h;
    const glueW = cfg.glueTab;
    const paperSize = cfg.paperSize;

    const fitP = evaluateFit(pw + glueW, ph, bleed, 'portrait', paperSize);
    const fitL = evaluateFit(pw + glueW, ph, bleed, 'landscape', paperSize);
    let orientation = 'portrait';
    if (fitP.fits && !fitL.fits) orientation = 'portrait';
    else if (fitL.fits && !fitP.fits) orientation = 'landscape';
    else if (fitP.fits && fitL.fits) orientation = pw + glueW > ph ? 'landscape' : 'portrait';
    else orientation = pw + glueW > ph ? 'landscape' : 'portrait';

    const page = getPageDimensions(orientation, paperSize);
    const maxAvailH = page.h - SAFE_MARGIN - FOOTER_RESERVE - 2 * bleed;
    const dustH = (panelId === 'left' || panelId === 'right')
      ? Math.min(32, Math.max(0, Math.floor((maxAvailH - ph) / 2)))
      : 0;
    const useDust = dustH >= 10 ? dustH : 0;

    let splitRanges = null;
    let windowLocal = null;
    if (master.window) {
      const win = master.window;
      if (panelId === 'front') {
        const localWinX = round1(win.x - pMaster.x);
        const localWinY = round1(win.y - pMaster.y);
        windowLocal = {
          x: localWinX,
          y: localWinY,
          w: win.frontW,
          h: win.h,
          radius: win.radius,
          style: win.style,
          openRight: cfg.windowType === 'wrap',
          openLeft: false,
        };
        if (cfg.windowType === 'wrap') {
          const topSegH = round1(localWinY);
          const botSegY = round1(localWinY + win.h);
          const botSegH = round1(ph - botSegY);
          splitRanges = [];
          if (topSegH >= 6) splitRanges.push({ y: 0, h: topSegH });
          if (botSegH >= 6) splitRanges.push({ y: botSegY, h: botSegH });
        }
      } else if (panelId === 'right' && cfg.windowType === 'wrap') {
        windowLocal = {
          x: 0,
          y: round1(win.y - pMaster.y),
          w: win.sideW,
          h: win.h,
          radius: win.radius,
          style: 'rounded',
          openRight: false,
          openLeft: true,
        };
      }
    }

    const panel = {
      id: panelId,
      label: pMaster.label,
      x: 0,
      y: 0,
      w: pw,
      h: ph,
      rotationDeg: 0,
      bleedEdges: {
        left: true,
        right: false,
        top: useDust === 0,
        bottom: useDust === 0,
      },
    };

    const tabs = [
      makeTab(tabId, 'right', pw, 0, glueW, ph, `COLA ${tabId}`, tabTargetNote, 'glue', {
        bevel: 4,
        splitRanges,
      }),
    ];

    if (useDust > 0) {
      tabs.push(makeTab(`${panelId}-dust-top`, 'top', 2, -useDust, pw - 4, useDust, 'ABA PO.', '', 'dust', { bevel: 5 }));
      tabs.push(makeTab(`${panelId}-dust-bot`, 'bottom', 2, ph, pw - 4, useDust, 'ABA PO.', '', 'dust', { bevel: 5 }));
    }

    return {
      orientation,
      piece: {
        id: `piece-${panelId}`,
        label: pMaster.label,
        panels: [panel],
        tabs,
        windowLocal,
      },
    };
  }

  function computeSheets(cfg, master) {
    const W = cfg.width;
    const H = cfg.height;
    const D = cfg.depth;
    const bleed = cfg.bleed;
    const glueTab = cfg.glueTab;
    const tuckTab = cfg.tuckTab;
    const paperSize = cfg.paperSize;
    const pageP = getPageDimensions('portrait', paperSize);
    const pageL = getPageDimensions('landscape', paperSize);
    const win = master.window;

    // ------------------------------------------------------------
    // MODO 1 FOLHA (Mini)
    // ------------------------------------------------------------
    const m1W = 2 * W + 2 * D + glueTab;
    const m1H = H + 2 * D + 2 * tuckTab;
    const m1FitL = evaluateFit(m1W, m1H, bleed, 'landscape', paperSize);
    const m1FitP = evaluateFit(m1W, m1H, bleed, 'portrait', paperSize);

    let m1Choice = null;
    if (m1FitL.fits) m1Choice = m1FitL;
    else if (m1FitP.fits) m1Choice = m1FitP;

    if (m1Choice) {
      const yWall = D + tuckTab;
      const xLeft = 0;
      const xFront = D;
      const xRight = D + W;
      const xBack = D + W + D;
      const sideFlap = Math.min(20, Math.max(8, Math.round(D * 0.35)));
      const dustH = Math.min(24, Math.max(8, Math.round(D * 0.48)));

      const panels = [
        { id: 'left', label: 'Lat. Esquerda', x: xLeft, y: yWall, w: D, h: H, rotationDeg: 0, bleedEdges: { left: true, right: false, top: false, bottom: false } },
        { id: 'front', label: 'Frente', x: xFront, y: yWall, w: W, h: H, rotationDeg: 0, bleedEdges: { left: false, right: false, top: false, bottom: false } },
        { id: 'right', label: 'Lat. Direita', x: xRight, y: yWall, w: D, h: H, rotationDeg: 0, bleedEdges: { left: false, right: false, top: false, bottom: false } },
        { id: 'back', label: 'Costas', x: xBack, y: yWall, w: W, h: H, rotationDeg: 0, bleedEdges: { left: false, right: false, top: false, bottom: false } },
        { id: 'top', label: 'Tampa Superior', x: xBack, y: yWall - D, w: W, h: D, rotationDeg: 180, bleedEdges: { left: false, right: false, top: false, bottom: false } },
        { id: 'bottom', label: 'Base Inferior', x: xFront, y: yWall + H, w: W, h: D, rotationDeg: 0, bleedEdges: { left: false, right: false, top: false, bottom: false } },
      ];

      const tabs = [
        makeTab('A', 'right', xBack + W, yWall, glueTab, H, 'COLA A', '→ Lat. Esquerda', 'glue', { bevel: 4 }),
        makeTab('top-tuck', 'top', xBack, yWall - D - tuckTab, W, tuckTab, 'ENCAIXE', 'Encaixa na Frente', 'tuck', { radius: 5 }),
        makeTab('bot-tuck', 'bottom', xFront, yWall + H + D, W, tuckTab, 'ENCAIXE', 'Encaixa nas Costas', 'tuck', { radius: 5 }),
        makeTab('dust-tl', 'top', xLeft + 2, yWall - dustH, D - 4, dustH, 'ABA', '', 'dust', { bevel: 4 }),
        makeTab('dust-tr', 'top', xRight + 2, yWall - dustH, D - 4, dustH, 'ABA', '', 'dust', { bevel: 4 }),
        makeTab('dust-bl', 'bottom', xLeft + 2, yWall + H, D - 4, dustH, 'ABA', '', 'dust', { bevel: 4 }),
        makeTab('dust-br', 'bottom', xRight + 2, yWall + H, D - 4, dustH, 'ABA', '', 'dust', { bevel: 4 }),
      ];

      if (sideFlap <= D - 4) {
        tabs.push(makeTab('top-flap-r', 'right', xBack + W, yWall - D + 2, Math.min(glueTab, sideFlap), D - 4, 'TRAVA', '', 'dust', { bevel: 4 }));
      }

      const windowLocal = win ? {
        x: round1(win.x - master.panels.left.x),
        y: round1(yWall + (win.y - master.panels.front.y)),
        w: win.w,
        h: win.h,
        radius: win.radius,
        style: win.style,
        openRight: false,
        openLeft: false,
      } : null;

      const piece = { id: 'piece-full', label: 'Caixa Completa', panels, tabs, windowLocal };
      const bounds = centerPiecesOnSheet([piece], m1Choice.pageW, m1Choice.pageH, bleed);

      const sheets = [{
        id: 'sheet-1',
        index: 1,
        total: 0,
        kind: 'box',
        title: 'Folha 1 — Caixa Completa (Peça Única)',
        subtitle: `Modo Mini • Frente, Laterais, Costas, Tampa e Base em 1 folha ${paperSize}`,
        orientation: m1Choice.orientation,
        paperSize,
        pageW: m1Choice.pageW,
        pageH: m1Choice.pageH,
        pieces: [piece],
        mosaic: null,
        bounds,
      }];

      const acetateSheets = buildAcetateSheets(cfg, master);
      const insertSheets = buildInsertSheets(cfg);
      const boxSheetCount = sheets.length;
      const allSheets = [...sheets, ...acetateSheets, ...insertSheets];
      allSheets.forEach((s, idx) => { s.index = idx + 1; s.total = allSheets.length; if (!s.id) s.id = `sheet-${idx + 1}`; });

      return {
        mode: '1-sheet',
        isMosaic: false,
        modeLabel: `1 Folha ${paperSize} (Peça Única)`,
        boxSheetCount,
        totalSheetCount: allSheets.length,
        overflowWarnings: [],
        sheets: allSheets,
        assemblySteps: [
          'Cole o acetato por dentro do visor (deixe 10 mm de margem ao redor).',
          'Vinque todas as linhas pontilhadas/tracejadas com régua antes de dobrar.',
          'Cole a Aba A por dentro da borda da Lateral Esquerda para fechar o corpo.',
          'Monte o Berço Interno (se impresso) e encaixe no fundo para firmar o boneco.',
        ],
      };
    }

    // ------------------------------------------------------------
    // MODO 2 FOLHAS (Pocket/Médio)
    // ------------------------------------------------------------
    const m2W = W + D + glueTab;
    const m2Dust = Math.min(28, Math.max(12, Math.round(D * 0.45)));
    const m2H = H + D + tuckTab + m2Dust;
    const m2FitP = evaluateFit(m2W, m2H, bleed, 'portrait', paperSize);

    if (m2FitP.fits) {
      const p1YWall = m2Dust;
      const p1Panels = [
        { id: 'front', label: 'Frente', x: 0, y: p1YWall, w: W, h: H, rotationDeg: 0, bleedEdges: { left: true, right: false, top: true, bottom: false } },
        { id: 'right', label: 'Lat. Direita', x: W, y: p1YWall, w: D, h: H, rotationDeg: 0, bleedEdges: { left: false, right: false, top: false, bottom: false } },
        { id: 'bottom', label: 'Base Inferior', x: 0, y: p1YWall + H, w: W, h: D, rotationDeg: 0, bleedEdges: { left: true, right: false, top: false, bottom: false } },
      ];
      const sideFlap2 = Math.min(20, Math.max(10, Math.round(D * 0.35)));
      const p1Tabs = [
        makeTab('A', 'right', W + D, p1YWall, glueTab, H, 'COLA A', '→ Costas', 'glue', { bevel: 4 }),
        makeTab('bot-tuck', 'bottom', 0, p1YWall + H + D, W, tuckTab, 'ENCAIXE', 'Encaixa nas Costas', 'tuck', { radius: 6 }),
        makeTab('dust-r-top', 'top', W + 2, p1YWall - m2Dust, D - 4, m2Dust, 'ABA PO.', '', 'dust', { bevel: 5 }),
        makeTab('dust-r-bot', 'bottom', W + 2, p1YWall + H, D - 4, m2Dust, 'ABA PO.', '', 'dust', { bevel: 5 }),
        makeTab('bot-flap-r', 'right', W, p1YWall + H + 2, Math.min(sideFlap2, D - 2), D - 4, 'TRAVA', '', 'dust', { bevel: 4 }),
      ];
      const p1Win = win ? {
        x: round1(win.x - master.panels.front.x),
        y: round1(p1YWall + (win.y - master.panels.front.y)),
        w: win.w,
        h: win.h,
        radius: win.radius,
        style: win.style,
        openRight: false,
        openLeft: false,
      } : null;
      const piece1 = { id: 'piece-front-right-bot', label: 'Frente + Lat. Dir. + Base', panels: p1Panels, tabs: p1Tabs, windowLocal: p1Win };

      const p2YWall = tuckTab + D;
      const p2Panels = [
        { id: 'back', label: 'Costas', x: 0, y: p2YWall, w: W, h: H, rotationDeg: 0, bleedEdges: { left: true, right: false, top: false, bottom: true } },
        { id: 'left', label: 'Lat. Esquerda', x: W, y: p2YWall, w: D, h: H, rotationDeg: 0, bleedEdges: { left: false, right: false, top: false, bottom: false } },
        { id: 'top', label: 'Tampa Superior', x: 0, y: tuckTab, w: W, h: D, rotationDeg: 180, bleedEdges: { left: true, right: false, top: false, bottom: false } },
      ];
      const p2Tabs = [
        makeTab('B', 'right', W + D, p2YWall, glueTab, H, 'COLA B', '→ Frente', 'glue', { bevel: 4 }),
        makeTab('top-tuck', 'top', 0, 0, W, tuckTab, 'ENCAIXE', 'Encaixa na Frente', 'tuck', { radius: 6 }),
        makeTab('dust-l-top', 'top', W + 2, p2YWall - m2Dust, D - 4, m2Dust, 'ABA PO.', '', 'dust', { bevel: 5 }),
        makeTab('dust-l-bot', 'bottom', W + 2, p2YWall + H, D - 4, m2Dust, 'ABA PO.', '', 'dust', { bevel: 5 }),
        makeTab('top-flap-r', 'right', W, tuckTab + 2, Math.min(sideFlap2, D - 2), D - 4, 'TRAVA', '', 'dust', { bevel: 4 }),
      ];
      const piece2 = { id: 'piece-back-left-top', label: 'Costas + Lat. Esq. + Tampa', panels: p2Panels, tabs: p2Tabs, windowLocal: null };

      const b1 = centerPiecesOnSheet([piece1], pageP.w, pageP.h, bleed);
      const b2 = centerPiecesOnSheet([piece2], pageP.w, pageP.h, bleed);

      const sheets = [
        {
          id: 'sheet-1',
          index: 1,
          total: 0,
          kind: 'box',
          title: 'Folha 1 — Frente + Lateral Direita + Base',
          subtitle: `Visor contínuo em L (sem emenda) • Imprimir em ${paperSize} Retrato 100%`,
          orientation: 'portrait',
          paperSize,
          pageW: pageP.w,
          pageH: pageP.h,
          pieces: [piece1],
          mosaic: null,
          bounds: b1,
        },
        {
          id: 'sheet-2',
          index: 2,
          total: 0,
          kind: 'box',
          title: 'Folha 2 — Costas + Lateral Esquerda + Tampa',
          subtitle: `Tampa rotacionada 180° para encaixe perfeito ao fechar • ${paperSize} Retrato`,
          orientation: 'portrait',
          paperSize,
          pageW: pageP.w,
          pageH: pageP.h,
          pieces: [piece2],
          mosaic: null,
          bounds: b2,
        },
      ];

      const acetateSheets = buildAcetateSheets(cfg, master);
      const insertSheets = buildInsertSheets(cfg);
      const boxSheetCount = sheets.length;
      const allSheets = [...sheets, ...acetateSheets, ...insertSheets];
      allSheets.forEach((s, idx) => { s.index = idx + 1; s.total = allSheets.length; if (!s.id) s.id = `sheet-${idx + 1}`; });

      return {
        mode: '2-sheets',
        isMosaic: false,
        modeLabel: `2 Folhas ${paperSize} (Pocket / Médio)`,
        boxSheetCount,
        totalSheetCount: allSheets.length,
        overflowWarnings: [],
        sheets: allSheets,
        assemblySteps: [
          'Recorte as duas folhas principais e o visor na Folha 1.',
          'Cole o acetato por dentro do visor (Frente + Lateral Direita) antes de montar.',
          'Cole a Aba A por dentro das Costas e a Aba B por dentro da Frente.',
          'Feche a Base, posicione o Berço Interno com o boneco e feche a Tampa.',
        ],
      };
    }

    // ------------------------------------------------------------
    // MODO 3+ FOLHAS OU MOSAICO AUTOMÁTICO
    // ------------------------------------------------------------
    const m3WallW = W + D + glueTab;
    const m3FitL = evaluateFit(m3WallW, H, bleed, 'landscape', paperSize);
    const sheets = [];
    let isMosaic = false;

    if (m3FitL.fits) {
      const availH = pageL.h - SAFE_MARGIN - FOOTER_RESERVE - 2 * bleed;
      const rawDust = Math.floor((availH - H) / 2);
      const dustH = rawDust >= 10 ? Math.min(32, rawDust) : 0;

      const p1Panels = [
        { id: 'front', label: 'Frente', x: 0, y: 0, w: W, h: H, rotationDeg: 0, bleedEdges: { left: true, right: false, top: true, bottom: true } },
        { id: 'right', label: 'Lat. Direita', x: W, y: 0, w: D, h: H, rotationDeg: 0, bleedEdges: { left: false, right: false, top: dustH === 0, bottom: dustH === 0 } },
      ];
      const p1Tabs = [makeTab('A', 'right', W + D, 0, glueTab, H, 'COLA A', '→ Costas', 'glue', { bevel: 4 })];
      if (dustH > 0) {
        p1Tabs.push(makeTab('dust-r-top', 'top', W + 2, -dustH, D - 4, dustH, 'ABA PO.', '', 'dust', { bevel: 5 }));
        p1Tabs.push(makeTab('dust-r-bot', 'bottom', W + 2, H, D - 4, dustH, 'ABA PO.', '', 'dust', { bevel: 5 }));
      }
      const p1Win = win ? {
        x: round1(win.x - master.panels.front.x),
        y: round1(win.y - master.panels.front.y),
        w: win.w,
        h: win.h,
        radius: win.radius,
        style: win.style,
        openRight: false,
        openLeft: false,
      } : null;
      const piece1 = { id: 'piece-front-right', label: 'Frente + Lateral Direita', panels: p1Panels, tabs: p1Tabs, windowLocal: p1Win };
      const b1 = centerPiecesOnSheet([piece1], pageL.w, pageL.h, bleed);

      const p2Panels = [
        { id: 'back', label: 'Costas', x: 0, y: 0, w: W, h: H, rotationDeg: 0, bleedEdges: { left: true, right: false, top: true, bottom: true } },
        { id: 'left', label: 'Lat. Esquerda', x: W, y: 0, w: D, h: H, rotationDeg: 0, bleedEdges: { left: false, right: false, top: dustH === 0, bottom: dustH === 0 } },
      ];
      const p2Tabs = [makeTab('B', 'right', W + D, 0, glueTab, H, 'COLA B', '→ Frente', 'glue', { bevel: 4 })];
      if (dustH > 0) {
        p2Tabs.push(makeTab('dust-l-top', 'top', W + 2, -dustH, D - 4, dustH, 'ABA PO.', '', 'dust', { bevel: 5 }));
        p2Tabs.push(makeTab('dust-l-bot', 'bottom', W + 2, H, D - 4, dustH, 'ABA PO.', '', 'dust', { bevel: 5 }));
      }
      const piece2 = { id: 'piece-back-left', label: 'Costas + Lateral Esquerda', panels: p2Panels, tabs: p2Tabs, windowLocal: null };
      const b2 = centerPiecesOnSheet([piece2], pageL.w, pageL.h, bleed);

      sheets.push(
        {
          id: 'sheet-1',
          index: 1,
          total: 0,
          kind: 'box',
          title: 'Folha 1 — Frente + Lateral Direita',
          subtitle: `Visor contínuo em L sem emenda • Imprimir em ${paperSize} Paisagem 100%`,
          orientation: 'landscape',
          paperSize,
          pageW: pageL.w,
          pageH: pageL.h,
          pieces: [piece1],
          mosaic: null,
          bounds: b1,
        },
        {
          id: 'sheet-2',
          index: 2,
          total: 0,
          kind: 'box',
          title: 'Folha 2 — Costas + Lateral Esquerda',
          subtitle: `Aba B cola na Frente • Imprimir em ${paperSize} Paisagem 100%`,
          orientation: 'landscape',
          paperSize,
          pageW: pageL.w,
          pageH: pageL.h,
          pieces: [piece2],
          mosaic: null,
          bounds: b2,
        }
      );
    } else {
      // 4 paredes separadas (com Mosaico automático se exceder 1 folha)
      const wallDefs = [
        { id: 'front', tabId: 'A', note: '→ Lat. Direita', title: 'Frente' },
        { id: 'right', tabId: 'B', note: '→ Costas', title: 'Lateral Direita' },
        { id: 'back', tabId: 'C', note: '→ Lat. Esquerda', title: 'Costas' },
        { id: 'left', tabId: 'D', note: '→ Frente', title: 'Lateral Esquerda' },
      ];
      wallDefs.forEach((wd) => {
        const res = buildSingleWallPiece(cfg, master, wd.id, wd.tabId, wd.note, bleed);
        const tiled = tilePieceToSheets(res.piece, wd.title, 'box', bleed, paperSize);
        if (tiled.some((t) => !!t.mosaic)) isMosaic = true;
        sheets.push(...tiled);
      });
    }

    // Tampa Superior + Base Inferior
    const lidGlueC = m3FitL.fits ? 'C' : 'E';
    const lidGlueD = m3FitL.fits ? 'D' : 'F';
    const singleLidH = glueTab + D + tuckTab;
    const gapBetweenLids = 8;
    const maxSideFlapPortrait = Math.max(8, Math.floor((pageP.w - 2 * SAFE_MARGIN - W - 2 * bleed) / 2));

    const canFitBothLidsPortrait =
      W + 2 * 12 + 2 * bleed <= pageP.w - 2 * SAFE_MARGIN &&
      2 * singleLidH + gapBetweenLids + 2 * bleed <= pageP.h - SAFE_MARGIN - FOOTER_RESERVE;

    if (canFitBothLidsPortrait) {
      const sideFlap = Math.min(24, maxSideFlapPortrait);
      const topPiece = buildTopOrBottomPiece(cfg, 'top', 'Tampa Superior', '→ Costas (por dentro)', lidGlueC, bleed, sideFlap);
      const botPiece = buildTopOrBottomPiece(cfg, 'bottom', 'Base Inferior', '→ Frente (por dentro)', lidGlueD, bleed, sideFlap);
      const topBounds = computePieceBounds(topPiece, bleed);
      translatePiece(botPiece, 0, round1(topBounds.maxY + gapBetweenLids));
      const bounds = centerPiecesOnSheet([topPiece, botPiece], pageP.w, pageP.h, bleed);
      sheets.push({
        id: `sheet-${sheets.length + 1}`,
        index: sheets.length + 1,
        total: 0,
        kind: 'box',
        title: `Tampa Superior + Base Inferior`,
        subtitle: `Abas de encaixe e travas laterais • Imprimir em ${paperSize} Retrato 100%`,
        orientation: 'portrait',
        paperSize,
        pageW: pageP.w,
        pageH: pageP.h,
        pieces: [topPiece, botPiece],
        mosaic: null,
        bounds,
      });
    } else {
      const lidSpecs = [
        { id: 'top', label: 'Tampa Superior', note: '→ Costas (por dentro)', glueId: lidGlueC },
        { id: 'bottom', label: 'Base Inferior', note: '→ Frente (por dentro)', glueId: lidGlueD },
      ];
      lidSpecs.forEach((ls) => {
        const sideFlap = Math.min(26, Math.max(12, Math.round(D * 0.25)));
        const piece = buildTopOrBottomPiece(cfg, ls.id, ls.label, ls.note, ls.glueId, bleed, sideFlap);
        const tiled = tilePieceToSheets(piece, ls.label, 'box', bleed, paperSize);
        if (tiled.some((t) => !!t.mosaic)) isMosaic = true;
        sheets.push(...tiled);
      });
    }

    const boxSheetCount = sheets.length;
    const acetateSheets = buildAcetateSheets(cfg, master);
    const insertSheets = buildInsertSheets(cfg);
    if (acetateSheets.some((s) => !!s.mosaic) || insertSheets.some((s) => !!s.mosaic)) {
      isMosaic = true;
    }

    const allSheets = [...sheets, ...acetateSheets, ...insertSheets];
    allSheets.forEach((s, idx) => {
      s.index = idx + 1;
      s.total = allSheets.length;
      if (!s.id) s.id = `sheet-${idx + 1}`;
      if (s.kind === 'box' && !s.title.startsWith('Folha ')) {
        s.title = `Folha ${s.index} — ${s.title}`;
      }
    });

    const is3SheetMode = m3FitL.fits && boxSheetCount === 3;
    const mode = isMosaic ? 'mosaic' : is3SheetMode ? '3-sheets' : m3FitL.fits ? '4-sheets-pair' : 'multi-sheet';
    const modeLabel = isMosaic
      ? `Mosaico ${boxSheetCount} Folhas ${paperSize}`
      : `${boxSheetCount} Folhas ${paperSize}` + (win ? ' + Acetato' : '');

    const assemblySteps = isMosaic
      ? [
          'Monte cada face unindo as folhas de Mosaico: sobreponha a borda sobre a faixa de 12 mm alinhando as cruzetas ⊕.',
          'Lamine ou aplique papel cartão mais firme atrás das emendas (papel 240g+ ou papel paraná para caixas grandes).',
          'Recorte e dobre o acetato pelo molde correspondente e cole por dentro antes de fechar a Frente com a Lateral Direita.',
          `Una as 4 paredes pelas abas A → B → C → D e feche com Tampa (${lidGlueC}), Base (${lidGlueD}) e Berço Interno.`,
        ]
      : m3FitL.fits
        ? [
            'Após laminar com BOPP e recortar, cole o acetato por dentro do visor (Folha 1) antes de fechar a caixa.',
            'Cole a Aba A (Lat. Direita na Folha 1) por dentro da borda esquerda das Costas (Folha 2).',
            'Cole a Aba B (Lat. Esquerda na Folha 2) por dentro da borda esquerda da Frente (Folha 1).',
            `Cole a Aba ${lidGlueC} (Tampa) por dentro das Costas e a Aba ${lidGlueD} (Base) por dentro da Frente.`,
            'Monte o Berço Interno e encaixe no fundo da caixa para sustentar o boneco centralizado.',
          ]
        : [
            'Cole o acetato por dentro da Frente e da Lateral Direita após dobrar no ângulo de 90°.',
            'Una as 4 paredes em sequência usando as Abas A → B → C → D.',
            `Feche a Tampa (${lidGlueC}), a Base (${lidGlueD}) e encaixe o Berço Interno no fundo.`,
          ];

    return {
      mode,
      isMosaic,
      modeLabel,
      boxSheetCount,
      totalSheetCount: allSheets.length,
      overflowWarnings: [],
      sheets: allSheets,
      assemblySteps,
    };
  }

  function computeDieline(rawConfig) {
    const config = normalizeConfig(rawConfig);
    const master = computeMasterLayout(config);
    const pagination = computeSheets(config, master);
    return {
      config,
      master,
      ...pagination,
    };
  }

  function traceWindowPath(ctx, x, y, w, h, r, style, options) {
    const opts = options || {};
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    const useCurve = style === 'funko_curve' && !opts.openLeft;
    const curveW = useCurve ? Math.min(w * 0.24, Math.max(14, h * 0.26)) : 0;
    const curveH = useCurve ? Math.min(h * 0.26, Math.max(14, h * 0.28)) : 0;

    ctx.beginPath();
    if (opts.openLeft) ctx.moveTo(x, y);
    else ctx.moveTo(x + rad, y);

    if (opts.openRight) {
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h);
    } else {
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    }

    if (opts.openLeft) {
      ctx.lineTo(x, y + h);
      ctx.lineTo(x, y);
    } else if (useCurve) {
      ctx.lineTo(x + curveW + rad, y + h);
      ctx.bezierCurveTo(
        x + curveW * 0.35,
        y + h,
        x + curveW * 0.65,
        y + h - curveH,
        x,
        y + h - curveH
      );
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
    } else {
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
    }
    ctx.closePath();
  }

  function getWindowSvgPath(x, y, w, h, r, style, options) {
    const opts = options || {};
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    const useCurve = style === 'funko_curve' && !opts.openLeft;
    const curveW = useCurve ? Math.min(w * 0.24, Math.max(14, h * 0.26)) : 0;
    const curveH = useCurve ? Math.min(h * 0.26, Math.max(14, h * 0.28)) : 0;
    const f = (n) => round1(n);

    const parts = [];
    if (opts.openLeft) parts.push(`M ${f(x)} ${f(y)}`);
    else parts.push(`M ${f(x + rad)} ${f(y)}`);

    if (opts.openRight) {
      parts.push(`L ${f(x + w)} ${f(y)}`);
      parts.push(`L ${f(x + w)} ${f(y + h)}`);
    } else {
      parts.push(`L ${f(x + w - rad)} ${f(y)}`);
      parts.push(`Q ${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + rad)}`);
      parts.push(`L ${f(x + w)} ${f(y + h - rad)}`);
      parts.push(`Q ${f(x + w)} ${f(y + h)} ${f(x + w - rad)} ${f(y + h)}`);
    }

    if (opts.openLeft) {
      parts.push(`L ${f(x)} ${f(y + h)}`);
      parts.push(`L ${f(x)} ${f(y)}`);
    } else if (useCurve) {
      parts.push(`L ${f(x + curveW + rad)} ${f(y + h)}`);
      parts.push(`C ${f(x + curveW * 0.35)} ${f(y + h)} ${f(x + curveW * 0.65)} ${f(y + h - curveH)} ${f(x)} ${f(y + h - curveH)}`);
      parts.push(`L ${f(x)} ${f(y + rad)}`);
      parts.push(`Q ${f(x)} ${f(y)} ${f(x + rad)} ${f(y)}`);
    } else {
      parts.push(`L ${f(x + rad)} ${f(y + h)}`);
      parts.push(`Q ${f(x)} ${f(y + h)} ${f(x)} ${f(y + h - rad)}`);
      parts.push(`L ${f(x)} ${f(y + rad)}`);
      parts.push(`Q ${f(x)} ${f(y)} ${f(x + rad)} ${f(y)}`);
    }
    parts.push('Z');
    return parts.join(' ');
  }

  return {
    PAPER_SIZES,
    A4_W: PAPER_SIZES.A4.w,
    A4_H: PAPER_SIZES.A4.h,
    SAFE_MARGIN,
    FOOTER_RESERVE,
    MOSAIC_OVERLAP,
    BOX_PRESETS,
    clamp,
    round1,
    normalizeConfig,
    computeDieline,
    computePieceBounds,
    traceWindowPath,
    getWindowSvgPath,
  };
});
