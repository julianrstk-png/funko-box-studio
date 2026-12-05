(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./stickers.js'));
  } else {
    root.FunkoTemplates = factory(root.FunkoStickers);
  }
})(typeof window !== 'undefined' ? window : globalThis, function (Stickers) {
  'use strict';

  const PATTERN_LIST = [
    { id: 'none', name: 'Sem Padrão' },
    { id: 'halftone', name: 'Halftone Pop' },
    { id: 'stripes', name: 'Listras Diagonais' },
    { id: 'stars', name: 'Estrelinhas' },
    { id: 'grid', name: 'Grade Tech' },
    { id: 'sunburst', name: 'Raios Anime' },
    { id: 'confetti', name: 'Confetes' },
  ];

  const FONT_CATALOG = [
    { name: 'Impact / Pop Clássico', css: 'Impact, "Arial Black", sans-serif' },
    { name: 'Arial Black (Pesada)', css: '"Arial Black", Gadget, sans-serif' },
    { name: 'Trebuchet Bold (Moderna)', css: '"Trebuchet MS", Helvetica, sans-serif' },
    { name: 'Verdana Wide (Larga)', css: 'Verdana, Geneva, sans-serif' },
    { name: 'Tahoma Clean (Limpa)', css: 'Tahoma, Geneva, sans-serif' },
    { name: 'System UI (Canva Clean)', css: 'system-ui, -apple-system, sans-serif' },
    { name: 'Comic / HQ Divertida', css: '"Comic Sans MS", "Chalkboard SE", cursive' },
    { name: 'Brush Script (Manuscrita)', css: '"Brush Script MT", "Apple Chancery", cursive' },
    { name: 'Georgia Serif (Elegante)', css: 'Georgia, serif' },
    { name: 'Palatino (Clássica Nobre)', css: '"Palatino Linotype", Palatino, serif' },
    { name: 'Times New Roman', css: '"Times New Roman", Times, serif' },
    { name: 'Courier Mono (Máquina)', css: '"Courier New", monospace' },
    { name: 'Lucida Console (Tech)', css: '"Lucida Console", Monaco, monospace' },
    { name: 'Garamond (Editorial)', css: 'Garamond, Georgia, serif' },
  ];

  const TEXT_EFFECT_PRESETS = [
    {
      id: 'fx_funko_double',
      name: 'Clássico Duplo Contorno',
      desc: 'Branco + contorno preto + contorno azul externo',
      patch: {
        fillMode: 'solid',
        color: '#ffffff',
        color2: '#dbeafe',
        strokeColor: '#0f172a',
        strokeWidthMm: 0.7,
        outerStrokeColor: '#1d4ed8',
        outerStrokeWidthMm: 1.4,
        effect3dDepthMm: 0,
        shadowColor: '',
        shadowBlur: 0,
        curveAmount: 0,
      },
    },
    {
      id: 'fx_hq_3d',
      name: 'HQ 3D Explosivo',
      desc: 'Amarelo vibrante com extrusão 3D dura em preto',
      patch: {
        fillMode: 'gradient',
        color: '#fef08a',
        color2: '#f97316',
        strokeColor: '#0f172a',
        strokeWidthMm: 0.65,
        outerStrokeColor: '',
        outerStrokeWidthMm: 0,
        effect3dDepthMm: 1.8,
        shadowColor: '#0f172a',
        shadowBlur: 0,
        curveAmount: 0,
      },
    },
    {
      id: 'fx_neon',
      name: 'Neon Gamer',
      desc: 'Ciano brilhante com aura neon',
      patch: {
        fillMode: 'solid',
        color: '#ecfeff',
        color2: '#22d3ee',
        strokeColor: '#0891b2',
        strokeWidthMm: 0.5,
        outerStrokeColor: '',
        outerStrokeWidthMm: 0,
        effect3dDepthMm: 0,
        shadowColor: '#06b6d4',
        shadowBlur: 4,
        curveAmount: 0,
      },
    },
    {
      id: 'fx_gold',
      name: 'Dourado Luxo',
      desc: 'Gradiente dourado + contorno marrom escuro',
      patch: {
        fillMode: 'gradient',
        color: '#fef3c7',
        color2: '#d97706',
        strokeColor: '#451a03',
        strokeWidthMm: 0.55,
        outerStrokeColor: '#fde68a',
        outerStrokeWidthMm: 1.0,
        effect3dDepthMm: 0.8,
        shadowColor: '#451a03',
        shadowBlur: 0,
        curveAmount: 0,
      },
    },
    {
      id: 'fx_kawaii',
      name: 'Kawaii Contorno Grosso',
      desc: 'Rosa doce com contorno branco + borda vinho',
      patch: {
        fillMode: 'solid',
        color: '#f472b6',
        color2: '#fbcfe8',
        strokeColor: '#ffffff',
        strokeWidthMm: 0.8,
        outerStrokeColor: '#831843',
        outerStrokeWidthMm: 1.4,
        effect3dDepthMm: 0,
        shadowColor: '',
        shadowBlur: 0,
        curveAmount: 0,
      },
    },
    {
      id: 'fx_arc',
      name: 'Título em Arco',
      desc: 'Curvatura elegante estilo emblema de capa',
      patch: {
        fillMode: 'solid',
        color: '#ffffff',
        color2: '#facc15',
        strokeColor: '#0f172a',
        strokeWidthMm: 0.7,
        outerStrokeColor: '',
        outerStrokeWidthMm: 0,
        effect3dDepthMm: 0,
        shadowColor: '',
        shadowBlur: 0,
        curveAmount: 42,
      },
    },
  ];

  const STAMP_ITEMS = Stickers ? Stickers.STICKERS : [];

  const SHAPE_ITEMS = [
    { id: 'shape_rect', name: 'Retângulo', kind: 'rect', defaultW: 40, defaultH: 24 },
    { id: 'shape_rounded', name: 'Ret. Arredondado', kind: 'rounded', defaultW: 42, defaultH: 24 },
    { id: 'shape_circle', name: 'Círculo', kind: 'circle', defaultW: 28, defaultH: 28 },
    { id: 'shape_star', name: 'Estrela', kind: 'star', defaultW: 26, defaultH: 26 },
    { id: 'shape_heart', name: 'Coração', kind: 'heart', defaultW: 26, defaultH: 24 },
    { id: 'shape_burst', name: 'Explosão HQ', kind: 'burst', defaultW: 32, defaultH: 32 },
    { id: 'shape_ribbon', name: 'Faixa / Banner', kind: 'ribbon', defaultW: 54, defaultH: 15 },
    { id: 'shape_triangle', name: 'Triângulo', kind: 'triangle', defaultW: 28, defaultH: 24 },
    { id: 'shape_line', name: 'Linha Divisória', kind: 'line', defaultW: 50, defaultH: 4 },
  ];

  const TEXT_PRESETS = [
    {
      id: 'title_name',
      name: 'Nome do Personagem',
      text: 'MEU BONECO',
      fontFamily: 'Impact, "Arial Black", sans-serif',
      fontSizeMm: 10,
      fontWeight: 'bold',
      uppercase: true,
      color: '#ffffff',
      strokeColor: '#0f172a',
      strokeWidthMm: 0.8,
      outerStrokeColor: '',
      outerStrokeWidthMm: 0,
      effect3dDepthMm: 0,
      curveAmount: 0,
      letterSpacing: 0.8,
    },
    {
      id: 'category',
      name: 'Categoria / Linha',
      text: 'PERSONALIZADO',
      fontFamily: '"Trebuchet MS", Helvetica, sans-serif',
      fontSizeMm: 4.5,
      fontWeight: 'bold',
      uppercase: true,
      color: '#fde047',
      strokeColor: '#0f172a',
      strokeWidthMm: 0.3,
      outerStrokeColor: '',
      outerStrokeWidthMm: 0,
      effect3dDepthMm: 0,
      curveAmount: 0,
      letterSpacing: 1.1,
    },
    {
      id: 'subtitle',
      name: 'Subtítulo / Série',
      text: 'EDIÇÃO ARTESANAL',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSizeMm: 4,
      fontWeight: 'bold',
      uppercase: true,
      color: '#1e293b',
      strokeColor: '',
      strokeWidthMm: 0,
      outerStrokeColor: '',
      outerStrokeWidthMm: 0,
      effect3dDepthMm: 0,
      curveAmount: 0,
      letterSpacing: 0.6,
    },
    {
      id: 'back_body',
      name: 'Texto das Costas',
      text: 'Peça exclusiva modelada à mão com muito carinho e atenção aos detalhes.',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSizeMm: 3.6,
      fontWeight: 'normal',
      uppercase: false,
      color: '#1e293b',
      strokeColor: '',
      strokeWidthMm: 0,
      outerStrokeColor: '',
      outerStrokeWidthMm: 0,
      effect3dDepthMm: 0,
      curveAmount: 0,
      letterSpacing: 0,
    },
  ];

  const TEMPLATE_LIST = [
    { id: 'classic', name: 'Clássico Funko', subtitle: 'Branco, Azul Royal & Amarelo', swatches: ['#ffffff', '#1d4ed8', '#facc15', '#0f172a'] },
    { id: 'hero', name: 'Herói Pop Art', subtitle: 'Vermelho HQ, Amarelo & Halftone', swatches: ['#dc2626', '#facc15', '#1d4ed8', '#0f172a'] },
    { id: 'anime', name: 'Anime / Mangá', subtitle: 'Preto, Carmesim & Dourado', swatches: ['#111827', '#e11d48', '#f59e0b', '#ffffff'] },
    { id: 'kawaii', name: 'Kawaii Pastel', subtitle: 'Rosa, Lilás & Estrelinhas', swatches: ['#fdf2f8', '#f472b6', '#c084fc', '#831843'] },
    { id: 'gift', name: 'Presente / Casal', subtitle: 'Creme, Azul Marinho & Dourado', swatches: ['#fffbeb', '#1e3a8a', '#d97706', '#0f172a'] },
    { id: 'blank', name: 'Em Branco (Só Molde)', subtitle: 'Fundo limpo para criar do zero', swatches: ['#ffffff', '#f8fafc', '#cbd5e1', '#334155'] },
  ];

  let _uidSeq = 1;
  function makeId(prefix) {
    _uidSeq += 1;
    return `${prefix}_${Date.now().toString(36)}_${_uidSeq}`;
  }

  function makeBackground(color, color2, gradientType, pattern, patternColor, patternOpacity) {
    return {
      mode: gradientType && gradientType !== 'none' ? 'gradient' : 'solid',
      color: color || '#ffffff',
      color2: color2 || '#e2e8f0',
      gradientType: gradientType || 'vertical',
      pattern: pattern || 'none',
      patternColor: patternColor || '#000000',
      patternOpacity: patternOpacity ?? 0.12,
      imageDataUrl: null,
      imageFit: 'cover',
    };
  }

  function objInPanel(panel, rx, ry, rw, rh, baseProps) {
    return {
      id: makeId('el'),
      panelId: panel.id,
      x: Math.round((panel.x + panel.w * rx) * 10) / 10,
      y: Math.round((panel.y + panel.h * ry) * 10) / 10,
      w: Math.round((panel.w * rw) * 10) / 10,
      h: Math.round((panel.h * rh) * 10) / 10,
      rotation: 0,
      opacity: 1,
      locked: false,
      visible: true,
      flipH: false,
      flipV: false,
      ...baseProps,
    };
  }

  function makeText(panel, rx, ry, rw, rh, opts) {
    return objInPanel(panel, rx, ry, rw, rh, {
      type: 'text',
      name: opts.name || opts.text || 'Texto',
      text: opts.text || 'TEXTO',
      fontFamily: opts.fontFamily || 'Impact, "Arial Black", sans-serif',
      fontSizeMm: opts.fontSizeMm || 7,
      fontWeight: opts.fontWeight || 'bold',
      fontStyle: opts.fontStyle || 'normal',
      uppercase: opts.uppercase ?? false,
      align: opts.align || 'center',
      valign: opts.valign || 'middle',
      fillMode: opts.fillMode || 'solid',
      color: opts.color || '#0f172a',
      color2: opts.color2 || '#facc15',
      strokeColor: opts.strokeColor || '',
      strokeWidthMm: opts.strokeWidthMm ?? 0,
      outerStrokeColor: opts.outerStrokeColor || '',
      outerStrokeWidthMm: opts.outerStrokeWidthMm ?? 0,
      effect3dDepthMm: opts.effect3dDepthMm ?? 0,
      curveAmount: opts.curveAmount ?? 0,
      shadowColor: opts.shadowColor || '',
      shadowBlur: opts.shadowBlur ?? 0,
      bgColor: opts.bgColor || '',
      bgPaddingMm: opts.bgPaddingMm ?? 1.5,
      bgRadiusMm: opts.bgRadiusMm ?? 2,
      letterSpacing: opts.letterSpacing ?? 0.4,
      lineHeight: opts.lineHeight ?? 1.15,
    });
  }

  function makeShape(panel, rx, ry, rw, rh, opts) {
    return objInPanel(panel, rx, ry, rw, rh, {
      type: 'shape',
      name: opts.name || 'Forma',
      kind: opts.kind || 'rect',
      fill: opts.fill || '#1d4ed8',
      stroke: opts.stroke || '',
      strokeWidth: opts.strokeWidth ?? 0.6,
      radiusMm: opts.radiusMm ?? 3,
    });
  }

  function makeBadge(panel, rx, ry, rw, rh, opts) {
    return objInPanel(panel, rx, ry, rw, rh, {
      type: 'badge',
      name: opts.name || opts.label || 'Selo',
      kind: opts.kind || 'badge_pop',
      label: opts.label ?? 'POP!',
      subLabel: opts.subLabel ?? '',
      qrData: opts.qrData || '',
      fill: opts.fill || '#ffffff',
      secondaryFill: opts.secondaryFill || '#1d4ed8',
      stroke: opts.stroke || '#0f172a',
      strokeWidth: opts.strokeWidth ?? 1,
      textColor: opts.textColor || '#0f172a',
    });
  }

  function buildFromThemeSpec(t, dieline, isDarkTheme) {
    const { panels } = dieline.master;
    const { front, left, right, back, top, bottom } = panels;
    const scaleText = (baseMm) => Math.max(2.6, Math.round(baseMm * Math.min(front.w / 115, front.h / 160) * 10) / 10);
    const frontTextColor = isDarkTheme ? '#ffffff' : t.dark;

    const panelBackgrounds = {
      front: makeBackground(t.frontBg[0], t.frontBg[1], t.frontBg[2], 'none', t.patternColor, 0.08),
      left: makeBackground(t.sideBg[0], t.sideBg[1], t.sideBg[2], t.pattern, t.patternColor, t.patternOpacity),
      right: makeBackground(t.sideBg[0], t.sideBg[1], t.sideBg[2], t.pattern, t.patternColor, t.patternOpacity),
      back: makeBackground(t.backBg[0], t.backBg[1], t.backBg[2], t.pattern, t.patternColor, t.patternOpacity),
      top: makeBackground(t.topBg[0], t.topBg[1], t.topBg[2], 'none', t.patternColor, 0.08),
      bottom: makeBackground(t.botBg[0], t.botBg[1], t.botBg[2], 'none', t.patternColor, 0.05),
    };

    const objects = [];

    // FRENTE
    objects.push(makeShape(front, 0.04, 0.03, 0.92, 0.16, {
      name: 'Faixa Topo Frente', kind: 'rounded', fill: t.primary, stroke: t.dark, strokeWidth: 0.6, radiusMm: 3,
    }));
    objects.push(makeBadge(front, 0.06, 0.045, 0.30, 0.13, {
      name: 'Logo POP! Frente', kind: 'badge_pop', label: 'POP!', fill: '#ffffff', secondaryFill: t.primary, stroke: t.dark, strokeWidth: 1.1, textColor: t.primary,
    }));
    objects.push(makeText(front, 0.37, 0.065, 0.38, 0.09, {
      name: 'Categoria Frente', text: t.category, fontSizeMm: scaleText(4.2), color: t.secondary, strokeColor: t.dark, strokeWidthMm: 0.35, align: 'left',
    }));
    objects.push(makeBadge(front, 0.77, 0.045, 0.16, 0.125, {
      name: 'Número Frente', kind: 'badge_number', label: t.number, fill: '#ffffff', secondaryFill: t.secondary, stroke: t.dark, strokeWidth: 0.9, textColor: t.dark,
    }));
    objects.push(makeShape(front, 0.04, 0.86, 0.92, 0.11, {
      name: 'Faixa Nome Frente', kind: 'rounded', fill: t.primary, stroke: t.dark, strokeWidth: 0.6, radiusMm: 2.5,
    }));
    objects.push(makeText(front, 0.28, 0.872, 0.65, 0.088, {
      name: 'Nome Personagem (Frente)', text: t.title, fontSizeMm: scaleText(7.2), uppercase: true, color: '#ffffff', strokeColor: t.dark, strokeWidthMm: 0.6, align: 'right',
    }));
    objects.push(makeBadge(front, 0.05, 0.69, 0.25, 0.20, {
      name: 'Moldura Retrato Frente', kind: 'badge_portrait_frame', label: 'FOTO\nBONECO', fill: '#ffffff', secondaryFill: t.secondary, stroke: t.dark, strokeWidth: 1.0, textColor: '#64748b',
    }));

    // LATERAL ESQUERDA
    objects.push(makeBadge(left, 0.14, 0.05, 0.72, 0.12, {
      name: 'Logo POP! Lat. Esq.', kind: 'badge_pop', label: 'POP!', fill: '#ffffff', secondaryFill: t.primary, stroke: t.dark, strokeWidth: 1.0, textColor: t.primary,
    }));
    objects.push(makeText(left, 0.08, 0.18, 0.84, 0.07, {
      name: 'Categoria Lat. Esq.', text: t.category, fontSizeMm: scaleText(3.8), color: t.secondary, strokeColor: t.dark, strokeWidthMm: 0.3,
    }));
    objects.push(makeBadge(left, 0.12, 0.30, 0.76, 0.42, {
      name: 'Moldura Arte Lat. Esq.', kind: 'badge_portrait_frame', label: 'ARTE DO\nBONECO', fill: '#ffffff', secondaryFill: t.secondary, stroke: t.dark, strokeWidth: 1.1, textColor: '#64748b',
    }));
    objects.push(makeText(left, 0.06, 0.77, 0.88, 0.10, {
      name: 'Nome Lat. Esq.', text: t.title, fontSizeMm: scaleText(6.2), uppercase: true, color: '#ffffff', strokeColor: t.dark, strokeWidthMm: 0.5,
    }));
    objects.push(makeBadge(left, 0.33, 0.88, 0.34, 0.09, {
      name: 'Número Lat. Esq.', kind: 'badge_number', label: t.number, fill: '#ffffff', secondaryFill: t.secondary, stroke: t.dark, strokeWidth: 0.8, textColor: t.dark,
    }));

    // LATERAL DIREITA
    objects.push(makeText(right, 0.08, 0.06, 0.84, 0.09, {
      name: 'Subtítulo Lat. Dir.', text: t.subTitle, fontSizeMm: scaleText(3.6), color: '#ffffff', strokeColor: t.dark, strokeWidthMm: 0.35,
    }));
    objects.push(makeBadge(right, 0.56, 0.25, 0.38, 0.16, {
      name: 'Selo Exclusivo Lat. Dir.', kind: 'badge_exclusive', label: t.badgeText || 'EXCLUSIVO', subLabel: 'CUSTOM', fill: t.accent, secondaryFill: t.secondary, stroke: '#ffffff', strokeWidth: 0.8, textColor: '#ffffff',
    }));
    objects.push(makeText(right, 0.08, 0.86, 0.84, 0.09, {
      name: 'Nome Lat. Dir.', text: t.title, fontSizeMm: scaleText(5.2), uppercase: true, color: t.secondary, strokeColor: t.dark, strokeWidthMm: 0.45,
    }));

    // COSTAS
    objects.push(makeBadge(back, 0.08, 0.05, 0.32, 0.12, {
      name: 'Logo POP! Costas', kind: 'badge_pop', label: 'POP!', fill: '#ffffff', secondaryFill: t.primary, stroke: t.dark, strokeWidth: 1.0, textColor: t.primary,
    }));
    objects.push(makeText(back, 0.42, 0.065, 0.50, 0.09, {
      name: 'Título Costas', text: t.backHeadline, fontSizeMm: scaleText(4.2), color: t.secondary, strokeColor: t.dark, strokeWidthMm: 0.35, align: 'right',
    }));
    objects.push(makeShape(back, 0.08, 0.21, 0.84, 0.46, {
      name: 'Cartão Central Costas', kind: 'rounded', fill: isDarkTheme ? '#27272a' : 'rgba(255,255,255,0.92)', stroke: t.secondary, strokeWidth: 0.9, radiusMm: 4,
    }));
    objects.push(makeText(back, 0.13, 0.25, 0.74, 0.11, {
      name: 'Nome em Destaque (Costas)', text: t.title, fontSizeMm: scaleText(7.2), uppercase: true, color: isDarkTheme ? t.secondary : t.primary, strokeColor: isDarkTheme ? '#000000' : '', strokeWidthMm: isDarkTheme ? 0.4 : 0,
    }));
    objects.push(makeText(back, 0.13, 0.39, 0.74, 0.22, {
      name: 'Descrição Costas', text: t.backDesc, fontFamily: 'system-ui, -apple-system, sans-serif', fontSizeMm: scaleText(3.7), fontWeight: 'normal', color: isDarkTheme ? '#f4f4f5' : '#334155',
    }));
    objects.push(makeBadge(back, 0.26, 0.72, 0.48, 0.11, {
      name: 'Selo Feito à Mão', kind: 'badge_handmade', label: 'FEITO À MÃO', fill: t.dark, secondaryFill: t.secondary, stroke: t.secondary, strokeWidth: 0.8, textColor: '#ffffff',
    }));
    objects.push(makeText(back, 0.10, 0.86, 0.80, 0.08, {
      name: 'Coleção Rodapé Costas', text: `${t.category} • #${t.number}`, fontSizeMm: scaleText(3.6), color: '#ffffff', strokeColor: t.dark, strokeWidthMm: 0.3,
    }));

    // TAMPA SUPERIOR
    objects.push(makeShape(top, 0.05, 0.08, 0.90, 0.84, {
      name: 'Moldura Tampa', kind: 'rounded', fill: isDarkTheme ? '#18181b' : '#ffffff', stroke: t.primary, strokeWidth: 1.0, radiusMm: 4,
    }));
    objects.push(makeBadge(top, 0.10, 0.18, 0.32, 0.36, {
      name: 'Logo POP! Tampa', kind: 'badge_pop', label: 'POP!', fill: '#ffffff', secondaryFill: t.primary, stroke: t.dark, strokeWidth: 1.0, textColor: t.primary,
    }));
    objects.push(makeBadge(top, 0.68, 0.18, 0.20, 0.36, {
      name: 'Número Tampa', kind: 'badge_number', label: t.number, fill: t.secondary, secondaryFill: t.primary, stroke: t.dark, strokeWidth: 0.9, textColor: t.dark,
    }));
    objects.push(makeText(top, 0.10, 0.60, 0.80, 0.26, {
      name: 'Nome Tampa', text: t.title, fontSizeMm: scaleText(6.2), uppercase: true, color: frontTextColor, strokeColor: isDarkTheme ? '#000000' : '', strokeWidthMm: isDarkTheme ? 0.4 : 0,
    }));

    // BASE INFERIOR
    objects.push(makeText(bottom, 0.08, 0.12, 0.84, 0.18, {
      name: 'Aviso Artesanal Base', text: 'CAIXA PERSONALIZADA • PRODUÇÃO ARTESANAL', fontFamily: 'system-ui, -apple-system, sans-serif', fontSizeMm: scaleText(3.1), color: isDarkTheme ? '#e4e4e7' : '#475569',
    }));
    objects.push(makeBadge(bottom, 0.24, 0.38, 0.52, 0.36, {
      name: 'Código de Barras Base', kind: 'badge_barcode', label: `7892026${String(t.number).padStart(4, '0')}9`, fill: '#ffffff', secondaryFill: '#0f172a', stroke: '#cbd5e1', strokeWidth: 0.5, textColor: '#0f172a',
    }));
    objects.push(makeText(bottom, 0.12, 0.78, 0.76, 0.14, {
      name: 'Info Base', text: 'IMPRESSÃO A4 • BOPP + ACETATO', fontFamily: 'system-ui, -apple-system, sans-serif', fontSizeMm: scaleText(2.8), fontWeight: 'normal', color: isDarkTheme ? '#a1a1aa' : '#64748b',
    }));

    return { panelBackgrounds, objects };
  }

  function applyTemplate(templateId, dieline) {
    if (templateId === 'blank') {
      const panelBackgrounds = {};
      ['front', 'left', 'right', 'back', 'top', 'bottom'].forEach((pid) => {
        panelBackgrounds[pid] = makeBackground('#ffffff', '#f8fafc', 'none', 'none', '#94a3b8', 0.1);
      });
      return { templateId: 'blank', panelBackgrounds, objects: [] };
    }

    const themes = {
      classic: {
        primary: '#1d4ed8', secondary: '#facc15', dark: '#0f172a', light: '#ffffff', accent: '#ef4444',
        pattern: 'halftone', patternColor: '#1e3a8a', patternOpacity: 0.12,
        frontBg: ['#ffffff', '#eff6ff', 'vertical'], sideBg: ['#1d4ed8', '#1e40af', 'vertical'],
        backBg: ['#1d4ed8', '#172554', 'vertical'], topBg: ['#ffffff', '#dbeafe', 'vertical'], botBg: ['#ffffff', '#f1f5f9', 'solid'],
        title: 'MEU FUNKO', category: 'PERSONALIZADO', number: '01', subTitle: 'EDIÇÃO EXCLUSIVA',
        backHeadline: 'COLEÇÃO PERSONALIZADA', backDesc: 'Boneco exclusivo feito à mão sob encomenda. Colecione momentos únicos!', badgeText: 'EXCLUSIVO',
      },
      hero: {
        primary: '#dc2626', secondary: '#facc15', dark: '#0f172a', light: '#ffffff', accent: '#2563eb',
        pattern: 'halftone', patternColor: '#000000', patternOpacity: 0.14,
        frontBg: ['#fef2f2', '#fee2e2', 'vertical'], sideBg: ['#dc2626', '#991b1b', 'diagonal'],
        backBg: ['#1e3a8a', '#0f172a', 'vertical'], topBg: ['#dc2626', '#b91c1c', 'vertical'], botBg: ['#ffffff', '#fef2f2', 'solid'],
        title: 'SUPER HERÓI', category: 'HERO EDITION', number: '77', subTitle: 'PODER MÁXIMO',
        backHeadline: 'AVENTURA ÉPICA', backDesc: 'Força, coragem e estilo em edição colecionável exclusiva para fãs.', badgeText: 'EXCLUSIVO',
      },
      anime: {
        primary: '#e11d48', secondary: '#f59e0b', dark: '#09090b', light: '#ffffff', accent: '#fbbf24',
        pattern: 'sunburst', patternColor: '#f59e0b', patternOpacity: 0.12,
        frontBg: ['#18181b', '#09090b', 'vertical'], sideBg: ['#881337', '#09090b', 'vertical'],
        backBg: ['#18181b', '#4c0519', 'diagonal'], topBg: ['#09090b', '#27272a', 'vertical'], botBg: ['#18181b', '#09090b', 'solid'],
        title: 'GUERREIRO', category: 'ANIME SERIES', number: '09', subTitle: 'EDIÇÃO DE COLECIONADOR',
        backHeadline: 'SAGA LENDÁRIA', backDesc: 'Esculpido artesanalmente nos mínimos detalhes. Peça única de coleção.', badgeText: 'CHASE',
      },
      kawaii: {
        primary: '#ec4899', secondary: '#c084fc', dark: '#831843', light: '#ffffff', accent: '#fde047',
        pattern: 'stars', patternColor: '#ec4899', patternOpacity: 0.16,
        frontBg: ['#fdf2f8', '#fce7f3', 'vertical'], sideBg: ['#f472b6', '#c084fc', 'diagonal'],
        backBg: ['#fbcfe8', '#e9d5ff', 'vertical'], topBg: ['#fdf2f8', '#f5d0fe', 'vertical'], botBg: ['#fff1f2', '#fdf2f8', 'solid'],
        title: 'FOFINHO', category: 'KAWAII POP', number: '24', subTitle: 'FEITO COM AMOR',
        backHeadline: 'MUNDO DOCE', backDesc: 'Peça artesanal exclusiva cheia de fofura para iluminar a sua estante!', badgeText: 'DIAMOND',
      },
      gift: {
        primary: '#1e3a8a', secondary: '#d97706', dark: '#0f172a', light: '#fffbeb', accent: '#fbbf24',
        pattern: 'confetti', patternColor: '#d97706', patternOpacity: 0.16,
        frontBg: ['#fffbeb', '#fef3c7', 'vertical'], sideBg: ['#1e3a8a', '#172554', 'vertical'],
        backBg: ['#1e3a8a', '#0f172a', 'vertical'], topBg: ['#fffbeb', '#fde68a', 'vertical'], botBg: ['#fffbeb', '#fef3c7', 'solid'],
        title: 'VOCÊ & EU', category: 'PRESENTE ESPECIAL', number: '10', subTitle: 'PARA SEMPRE',
        backHeadline: 'LEMBRANÇA ÚNICA', backDesc: 'Um presente personalizado eternizado em forma de boneco colecionável.', badgeText: 'COM AMOR',
      },
    };

    const t = themes[templateId] || themes.classic;
    const built = buildFromThemeSpec(t, dieline, templateId === 'anime');
    return { templateId, ...built };
  }

  function applyAiSuggestionToBox(s, dieline) {
    const t = {
      primary: s.primaryColor || '#1d4ed8',
      secondary: s.secondaryColor || '#facc15',
      dark: s.darkColor || '#0f172a',
      light: s.lightColor || '#ffffff',
      accent: s.secondaryColor || '#ef4444',
      pattern: s.pattern || 'halftone',
      patternColor: s.darkColor || '#0f172a',
      patternOpacity: 0.12,
      frontBg: [s.lightColor || '#ffffff', '#f8fafc', 'vertical'],
      sideBg: [s.primaryColor || '#1d4ed8', s.darkColor || '#0f172a', 'vertical'],
      backBg: [s.primaryColor || '#1d4ed8', s.darkColor || '#0f172a', 'vertical'],
      topBg: [s.lightColor || '#ffffff', s.secondaryColor || '#fef08a', 'vertical'],
      botBg: [s.lightColor || '#ffffff', '#f8fafc', 'solid'],
      title: s.title || 'MEU FUNKO',
      category: s.category || 'PERSONALIZADO',
      number: s.number || '01',
      subTitle: s.subTitle || 'EDIÇÃO EXCLUSIVA',
      backHeadline: s.backHeadline || 'COLEÇÃO PERSONALIZADA',
      backDesc: s.backDesc || 'Boneco exclusivo feito à mão sob encomenda.',
      badgeText: s.badgeText || 'EXCLUSIVO',
    };
    return buildFromThemeSpec(t, dieline, false);
  }

  return {
    PATTERN_LIST,
    FONT_CATALOG,
    TEXT_EFFECT_PRESETS,
    STAMP_ITEMS,
    SHAPE_ITEMS,
    TEXT_PRESETS,
    TEMPLATE_LIST,
    makeId,
    makeBackground,
    applyTemplate,
    applyAiSuggestionToBox,
  };
});
