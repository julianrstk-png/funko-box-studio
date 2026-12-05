(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./qrcode.js'));
  } else {
    root.FunkoStickers = factory(root.FunkoQR);
  }
})(typeof window !== 'undefined' ? window : globalThis, function (QR) {
  'use strict';

  const CATEGORIES = [
    { id: 'all', name: 'Todos' },
    { id: 'colecionavel', name: 'Funko' },
    { id: 'hq_anime', name: 'HQ / Gamer' },
    { id: 'fofo_festas', name: 'Fofo / Festas' },
    { id: 'embalagem', name: 'Loja & QR' },
  ];

  const STICKERS = [
    // --- COLECIONÁVEL / FUNKO (14) ---
    {
      id: 'badge_pop', category: 'colecionavel', name: 'Logo POP!', defaultW: 36, defaultH: 20,
      props: { kind: 'badge_pop', label: 'POP!', fill: '#ffffff', secondaryFill: '#1d4ed8', stroke: '#0f172a', strokeWidth: 1.3, textColor: '#1d4ed8' },
    },
    {
      id: 'badge_number', category: 'colecionavel', name: 'Número #01', defaultW: 20, defaultH: 20,
      props: { kind: 'badge_number', label: '01', fill: '#ffffff', secondaryFill: '#1d4ed8', stroke: '#0f172a', strokeWidth: 1.2, textColor: '#0f172a' },
    },
    {
      id: 'badge_exclusive', category: 'colecionavel', name: 'Exclusivo', defaultW: 22, defaultH: 22,
      props: { kind: 'badge_exclusive', label: 'EXCLUSIVO', subLabel: 'EDIÇÃO', fill: '#dc2626', secondaryFill: '#fde047', stroke: '#ffffff', strokeWidth: 1, textColor: '#ffffff' },
    },
    {
      id: 'badge_limited', category: 'colecionavel', name: 'Ed. Limitada', defaultW: 24, defaultH: 24,
      props: { kind: 'badge_limited', label: 'LIMITADA', subLabel: 'EDIÇÃO', fill: '#f59e0b', secondaryFill: '#1e293b', stroke: '#78350f', strokeWidth: 0.9, textColor: '#ffffff' },
    },
    {
      id: 'badge_chase', category: 'colecionavel', name: 'Selo CHASE', defaultW: 23, defaultH: 23,
      props: { kind: 'badge_chase', label: 'CHASE', subLabel: 'EDIÇÃO RARA', fill: '#facc15', secondaryFill: '#0f172a', stroke: '#ffffff', strokeWidth: 1.1, textColor: '#facc15' },
    },
    {
      id: 'badge_glow', category: 'colecionavel', name: 'Brilha Escuro', defaultW: 24, defaultH: 24,
      props: { kind: 'badge_glow', label: 'BRILHA', subLabel: 'NO ESCURO', fill: '#10b981', secondaryFill: '#064e3b', stroke: '#a7f3d0', strokeWidth: 1, textColor: '#ecfdf5' },
    },
    {
      id: 'badge_special', category: 'colecionavel', name: 'Special Edition', defaultW: 24, defaultH: 24,
      props: { kind: 'badge_exclusive', label: 'SPECIAL', subLabel: 'EDITION', fill: '#2563eb', secondaryFill: '#facc15', stroke: '#ffffff', strokeWidth: 1, textColor: '#ffffff' },
    },
    {
      id: 'badge_metallic', category: 'colecionavel', name: 'Metálico', defaultW: 24, defaultH: 18,
      props: { kind: 'badge_pill_tag', label: 'METÁLICO', subLabel: '★ FINISH ★', fill: '#94a3b8', secondaryFill: '#334155', stroke: '#ffffff', strokeWidth: 0.9, textColor: '#ffffff' },
    },
    {
      id: 'badge_diamond', category: 'colecionavel', name: 'Diamond Glitter', defaultW: 24, defaultH: 24,
      props: { kind: 'badge_diamond', label: 'DIAMOND', subLabel: 'COLLECTION', fill: '#38bdf8', secondaryFill: '#0284c7', stroke: '#ffffff', strokeWidth: 1, textColor: '#ffffff' },
    },
    {
      id: 'badge_flocked', category: 'colecionavel', name: 'Aveludado', defaultW: 26, defaultH: 14,
      props: { kind: 'badge_pill_tag', label: 'AVELUDADO', subLabel: 'FLOCKED', fill: '#b45309', secondaryFill: '#fef3c7', stroke: '#ffffff', strokeWidth: 0.9, textColor: '#ffffff' },
    },
    {
      id: 'badge_handmade', category: 'colecionavel', name: 'Feito à Mão', defaultW: 32, defaultH: 13,
      props: { kind: 'badge_handmade', label: 'FEITO À MÃO', fill: '#0f172a', secondaryFill: '#fbbf24', stroke: '#fbbf24', strokeWidth: 0.8, textColor: '#ffffff' },
    },
    {
      id: 'badge_custom', category: 'colecionavel', name: 'Custom 1 de 1', defaultW: 26, defaultH: 26,
      props: { kind: 'badge_limited', label: '1 DE 1', subLabel: 'ÚNICO', fill: '#7c3aed', secondaryFill: '#fde047', stroke: '#ffffff', strokeWidth: 1, textColor: '#ffffff' },
    },
    {
      id: 'badge_gift', category: 'colecionavel', name: 'Presente Único', defaultW: 28, defaultH: 14,
      props: { kind: 'badge_handmade', label: 'COM CARINHO', fill: '#be123c', secondaryFill: '#fda4af', stroke: '#ffffff', strokeWidth: 0.8, textColor: '#ffffff' },
    },
    {
      id: 'badge_collector', category: 'colecionavel', name: 'Colecionável', defaultW: 24, defaultH: 24,
      props: { kind: 'badge_exclusive', label: 'OFICIAL', subLabel: 'CUSTOM', fill: '#0f172a', secondaryFill: '#38bdf8', stroke: '#ffffff', strokeWidth: 1, textColor: '#ffffff' },
    },

    // --- HQ / ANIME / GAMER (10) ---
    {
      id: 'stk_speech', category: 'hq_anime', name: 'Balão Fala', defaultW: 38, defaultH: 24,
      props: { kind: 'stk_speech', label: 'OLÁ!', fill: '#ffffff', secondaryFill: '#fef08a', stroke: '#0f172a', strokeWidth: 1.1, textColor: '#0f172a' },
    },
    {
      id: 'stk_thought', category: 'hq_anime', name: 'Pensamento', defaultW: 38, defaultH: 24,
      props: { kind: 'stk_thought', label: 'INCRÍVEL!', fill: '#ffffff', secondaryFill: '#e0f2fe', stroke: '#0f172a', strokeWidth: 1.0, textColor: '#0f172a' },
    },
    {
      id: 'stk_pow', category: 'hq_anime', name: 'Explosão POW!', defaultW: 34, defaultH: 28,
      props: { kind: 'stk_pow', label: 'POW!', fill: '#facc15', secondaryFill: '#ef4444', stroke: '#0f172a', strokeWidth: 1.1, textColor: '#ffffff' },
    },
    {
      id: 'stk_lightning', category: 'hq_anime', name: 'Raio Energia', defaultW: 20, defaultH: 28,
      props: { kind: 'stk_lightning', label: '', fill: '#facc15', secondaryFill: '#f97316', stroke: '#0f172a', strokeWidth: 1.0, textColor: '#0f172a' },
    },
    {
      id: 'stk_crown', category: 'hq_anime', name: 'Coroa Rei/Rainha', defaultW: 28, defaultH: 20,
      props: { kind: 'stk_crown', label: '', fill: '#f59e0b', secondaryFill: '#ef4444', stroke: '#0f172a', strokeWidth: 1.0, textColor: '#0f172a' },
    },
    {
      id: 'stk_trophy', category: 'hq_anime', name: 'Troféu #1', defaultW: 24, defaultH: 26,
      props: { kind: 'stk_trophy', label: '1', fill: '#f59e0b', secondaryFill: '#fef08a', stroke: '#78350f', strokeWidth: 0.9, textColor: '#78350f' },
    },
    {
      id: 'stk_gamepad', category: 'hq_anime', name: 'Controle Gamer', defaultW: 32, defaultH: 22,
      props: { kind: 'stk_gamepad', label: '', fill: '#1e293b', secondaryFill: '#3b82f6', stroke: '#0f172a', strokeWidth: 1.0, textColor: '#facc15' },
    },
    {
      id: 'stk_shield', category: 'hq_anime', name: 'Escudo Herói', defaultW: 24, defaultH: 28,
      props: { kind: 'stk_shield', label: '★', fill: '#2563eb', secondaryFill: '#dc2626', stroke: '#ffffff', strokeWidth: 1.1, textColor: '#ffffff' },
    },
    {
      id: 'stk_swords', category: 'hq_anime', name: 'Espadas Cruz.', defaultW: 28, defaultH: 26,
      props: { kind: 'stk_swords', label: '', fill: '#cbd5e1', secondaryFill: '#b45309', stroke: '#0f172a', strokeWidth: 0.9, textColor: '#0f172a' },
    },
    {
      id: 'stk_kanji_frame', category: 'hq_anime', name: 'Selo Anime', defaultW: 22, defaultH: 34,
      props: { kind: 'stk_kanji_frame', label: 'ANIME', subLabel: 'EDIÇÃO', fill: '#be123c', secondaryFill: '#f59e0b', stroke: '#09090b', strokeWidth: 1.0, textColor: '#ffffff' },
    },

    // --- FOFO / CASAL / FESTAS (11) ---
    {
      id: 'badge_portrait_frame', category: 'fofo_festas', name: 'Moldura Retrato', defaultW: 32, defaultH: 32,
      props: { kind: 'badge_portrait_frame', label: 'FOTO AQUI', fill: '#ffffff', secondaryFill: '#1d4ed8', stroke: '#0f172a', strokeWidth: 1.2, textColor: '#64748b' },
    },
    {
      id: 'stk_hearts', category: 'fofo_festas', name: 'Coração Duplo', defaultW: 28, defaultH: 24,
      props: { kind: 'stk_hearts', label: '', fill: '#ec4899', secondaryFill: '#f43f5e', stroke: '#ffffff', strokeWidth: 0.9, textColor: '#ffffff' },
    },
    {
      id: 'stk_rings', category: 'fofo_festas', name: 'Alianças Casal', defaultW: 30, defaultH: 20,
      props: { kind: 'stk_rings', label: '', fill: '#f59e0b', secondaryFill: '#fde047', stroke: '#78350f', strokeWidth: 0.9, textColor: '#ffffff' },
    },
    {
      id: 'stk_sparkles', category: 'fofo_festas', name: 'Brilhos Kawaii', defaultW: 26, defaultH: 26,
      props: { kind: 'stk_sparkles', label: '', fill: '#facc15', secondaryFill: '#f472b6', stroke: '#0f172a', strokeWidth: 0.7, textColor: '#0f172a' },
    },
    {
      id: 'stk_bow', category: 'fofo_festas', name: 'Laço Fofo', defaultW: 30, defaultH: 18,
      props: { kind: 'stk_bow', label: '', fill: '#ec4899', secondaryFill: '#fbcfe8', stroke: '#831843', strokeWidth: 0.9, textColor: '#ffffff' },
    },
    {
      id: 'stk_wreath', category: 'fofo_festas', name: 'Moldura Floral', defaultW: 32, defaultH: 32,
      props: { kind: 'stk_wreath', label: 'AMOR', fill: '#16a34a', secondaryFill: '#f43f5e', stroke: '#14532d', strokeWidth: 0.8, textColor: '#0f172a' },
    },
    {
      id: 'stk_paw', category: 'fofo_festas', name: 'Patinha Pet', defaultW: 24, defaultH: 24,
      props: { kind: 'stk_paw', label: '', fill: '#f97316', secondaryFill: '#ffedd5', stroke: '#7c2d12', strokeWidth: 0.9, textColor: '#ffffff' },
    },
    {
      id: 'stk_cake', category: 'fofo_festas', name: 'Bolo Festa', defaultW: 24, defaultH: 26,
      props: { kind: 'stk_cake', label: '', fill: '#f472b6', secondaryFill: '#fef08a', stroke: '#831843', strokeWidth: 0.9, textColor: '#ffffff' },
    },
    {
      id: 'stk_music', category: 'fofo_festas', name: 'Nota Musical', defaultW: 22, defaultH: 26,
      props: { kind: 'stk_music', label: '', fill: '#6366f1', secondaryFill: '#c7d2fe', stroke: '#1e1b4b', strokeWidth: 0.9, textColor: '#ffffff' },
    },
    {
      id: 'stk_gradcap', category: 'fofo_festas', name: 'Formatura', defaultW: 30, defaultH: 20,
      props: { kind: 'stk_gradcap', label: '', fill: '#1e293b', secondaryFill: '#f59e0b', stroke: '#0f172a', strokeWidth: 0.9, textColor: '#ffffff' },
    },
    {
      id: 'stk_ribbon_banner', category: 'fofo_festas', name: 'Faixa Nome', defaultW: 54, defaultH: 15,
      props: { kind: 'stk_ribbon_banner', label: 'PARABÉNS!', fill: '#2563eb', secondaryFill: '#1e40af', stroke: '#0f172a', strokeWidth: 0.8, textColor: '#ffffff' },
    },

    // --- EMBALAGEM & LOJA (7) ---
    {
      id: 'badge_barcode', category: 'embalagem', name: 'Código Barras', defaultW: 34, defaultH: 16,
      props: { kind: 'badge_barcode', label: '7890001002026', fill: '#ffffff', secondaryFill: '#0f172a', stroke: '#cbd5e1', strokeWidth: 0.5, textColor: '#0f172a' },
    },
    {
      id: 'stk_qrcode', category: 'embalagem', name: 'QR Code Loja', defaultW: 24, defaultH: 28,
      props: { kind: 'stk_qrcode', label: 'SIGA NOSSA LOJA', qrData: 'https://instagram.com/seuateliê', fill: '#ffffff', secondaryFill: '#0f172a', stroke: '#cbd5e1', strokeWidth: 0.6, textColor: '#0f172a' },
    },
    {
      id: 'stk_age_warning', category: 'embalagem', name: 'Aviso +3 Anos', defaultW: 26, defaultH: 14,
      props: { kind: 'stk_age_warning', label: 'IDADE 3+', subLabel: 'COLECIONÁVEL', fill: '#ffffff', secondaryFill: '#ef4444', stroke: '#0f172a', strokeWidth: 0.8, textColor: '#0f172a' },
    },
    {
      id: 'stk_bopp_seal', category: 'embalagem', name: 'Selo Premium', defaultW: 24, defaultH: 24,
      props: { kind: 'badge_limited', label: 'PREMIUM', subLabel: 'QUALIDADE', fill: '#0284c7', secondaryFill: '#0f172a', stroke: '#e0f2fe', strokeWidth: 0.9, textColor: '#ffffff' },
    },
    {
      id: 'stk_social_pill', category: 'embalagem', name: '@Instagram Loja', defaultW: 44, defaultH: 12,
      props: { kind: 'stk_social_pill', label: '@seuateliê', fill: '#ffffff', secondaryFill: '#e11d48', stroke: '#0f172a', strokeWidth: 0.8, textColor: '#0f172a' },
    },
    {
      id: 'stk_double_frame', category: 'embalagem', name: 'Moldura Dupla', defaultW: 48, defaultH: 26,
      props: { kind: 'stk_double_frame', label: 'CASAL ESPECIAL', fill: '#ffffff', secondaryFill: '#1d4ed8', stroke: '#0f172a', strokeWidth: 1.0, textColor: '#64748b' },
    },
    {
      id: 'stk_checklist', category: 'embalagem', name: 'Card Coleção', defaultW: 54, defaultH: 30,
      props: { kind: 'stk_checklist', label: 'COLECIONE TODOS!', subLabel: '01 • 02 • 03 • 04', fill: '#ffffff', secondaryFill: '#1d4ed8', stroke: '#0f172a', strokeWidth: 0.9, textColor: '#0f172a' },
    },
  ];

  function roundedRect(ctx, x, y, w, h, r) {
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

  function drawSticker(ctx, obj, w, h, pxPerMm) {
    const x = -w / 2;
    const y = -h / 2;
    const kind = obj.kind || 'badge_pop';
    const sw = (obj.strokeWidth ?? 1) * pxPerMm;

    if (kind === 'badge_pop') {
      const r = Math.min(w, h) * 0.24;
      ctx.fillStyle = obj.stroke || '#0f172a';
      roundedRect(ctx, x + 0.9 * pxPerMm, y + 0.9 * pxPerMm, w, h, r);
      ctx.fill();

      ctx.fillStyle = obj.fill || '#ffffff';
      roundedRect(ctx, x, y, w, h, r);
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, sw);
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.stroke();

      ctx.save();
      roundedRect(ctx, x + sw * 0.5, y + sw * 0.5, w - sw, h - sw, Math.max(2, r - sw * 0.5));
      ctx.clip();
      ctx.fillStyle = obj.secondaryFill || '#1d4ed8';
      ctx.fillRect(x, y + h * 0.78, w, h * 0.24);
      ctx.restore();

      const label = (obj.label || 'POP!').toString();
      const fSize = Math.min(h * 0.62, (w * 0.85) / Math.max(2.4, label.length * 0.58));
      ctx.font = `900 ${fSize}px Impact, "Arial Black", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1.5, fSize * 0.14);
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.strokeText(label, 0, -h * 0.03);
      ctx.fillStyle = obj.textColor || '#1d4ed8';
      ctx.fillText(label, 0, -h * 0.03);
    } else if (kind === 'badge_number') {
      const rad = Math.min(w, h) * 0.47;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fillStyle = obj.fill || '#ffffff';
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, sw);
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.82, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(1, rad * 0.09);
      ctx.strokeStyle = obj.secondaryFill || '#facc15';
      ctx.stroke();

      const label = (obj.label || '01').toString();
      const fSize = Math.min(rad * 1.02, (rad * 1.65) / Math.max(1.8, label.length * 0.62));
      ctx.font = `900 ${fSize}px Impact, "Arial Black", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = obj.textColor || '#0f172a';
      ctx.fillText(label, 0, fSize * 0.05);
    } else if (kind === 'badge_exclusive') {
      const rad = Math.min(w, h) * 0.48;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fillStyle = obj.fill || '#dc2626';
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, sw);
      ctx.strokeStyle = obj.stroke || '#ffffff';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.84, 0, Math.PI * 2);
      ctx.setLineDash([2 * pxPerMm, 1.4 * pxPerMm]);
      ctx.lineWidth = 0.7 * pxPerMm;
      ctx.strokeStyle = obj.secondaryFill || '#fde047';
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = obj.secondaryFill || '#fde047';
      roundedRect(ctx, -rad * 0.94, -rad * 0.25, rad * 1.88, rad * 0.5, rad * 0.14);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const sub = (obj.subLabel || 'EDIÇÃO').toString();
      ctx.font = `800 ${rad * 0.25}px system-ui, sans-serif`;
      ctx.fillStyle = obj.textColor || '#ffffff';
      ctx.fillText(sub, 0, -rad * 0.48);

      const lbl = (obj.label || 'EXCLUSIVO').toString();
      const fMain = Math.min(rad * 0.34, (rad * 1.7) / Math.max(3, lbl.length * 0.58));
      ctx.font = `900 ${fMain}px Impact, "Arial Black", sans-serif`;
      ctx.fillStyle = '#0f172a';
      ctx.fillText(lbl, 0, 0);

      ctx.font = `700 ${rad * 0.22}px system-ui, sans-serif`;
      ctx.fillStyle = obj.textColor || '#ffffff';
      ctx.fillText('★ FUNKO ★', 0, rad * 0.50);
    } else if (kind === 'badge_limited') {
      const rad = Math.min(w, h) * 0.49;
      traceStar(ctx, 0, 0, rad, rad * 0.76, 14);
      ctx.fillStyle = obj.fill || '#f59e0b';
      ctx.fill();
      ctx.lineWidth = Math.max(1, sw);
      ctx.strokeStyle = obj.stroke || '#78350f';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.65, 0, Math.PI * 2);
      ctx.fillStyle = obj.secondaryFill || '#1e293b';
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = obj.fill || '#f59e0b';
      ctx.font = `800 ${rad * 0.21}px system-ui, sans-serif`;
      ctx.fillText((obj.subLabel || 'EDIÇÃO').toString(), 0, -rad * 0.20);

      const lbl = (obj.label || 'LIMITADA').toString();
      const fMain = Math.min(rad * 0.28, (rad * 1.18) / Math.max(3, lbl.length * 0.56));
      ctx.fillStyle = obj.textColor || '#ffffff';
      ctx.font = `900 ${fMain}px Impact, "Arial Black", sans-serif`;
      ctx.fillText(lbl, 0, rad * 0.14);
    } else if (kind === 'badge_chase') {
      const rad = Math.min(w, h) * 0.48;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fillStyle = obj.secondaryFill || '#0f172a';
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, sw);
      ctx.strokeStyle = obj.stroke || '#ffffff';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.85, 0, Math.PI * 2);
      ctx.lineWidth = rad * 0.08;
      ctx.strokeStyle = obj.fill || '#facc15';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${rad * 0.22}px system-ui, sans-serif`;
      ctx.fillText((obj.subLabel || 'EDIÇÃO RARA').toString(), 0, -rad * 0.42);

      const lbl = (obj.label || 'CHASE').toString();
      ctx.fillStyle = obj.textColor || '#facc15';
      ctx.font = `900 ${rad * 0.48}px Impact, "Arial Black", sans-serif`;
      ctx.fillText(lbl, 0, rad * 0.06);

      ctx.fillStyle = obj.fill || '#facc15';
      ctx.font = `700 ${rad * 0.24}px system-ui, sans-serif`;
      ctx.fillText('★ ★ ★', 0, rad * 0.50);
    } else if (kind === 'badge_glow') {
      const rad = Math.min(w, h) * 0.48;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fillStyle = obj.secondaryFill || '#064e3b';
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, sw);
      ctx.strokeStyle = obj.stroke || '#a7f3d0';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.84, 0, Math.PI * 2);
      ctx.fillStyle = obj.fill || '#10b981';
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = obj.textColor || '#ecfdf5';
      ctx.font = `900 ${rad * 0.36}px Impact, "Arial Black", sans-serif`;
      ctx.fillText((obj.label || 'BRILHA').toString(), 0, -rad * 0.14);
      ctx.font = `800 ${rad * 0.23}px system-ui, sans-serif`;
      ctx.fillText((obj.subLabel || 'NO ESCURO').toString(), 0, rad * 0.26);
    } else if (kind === 'badge_diamond') {
      const rad = Math.min(w, h) * 0.48;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fillStyle = obj.secondaryFill || '#0284c7';
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, sw);
      ctx.strokeStyle = obj.stroke || '#ffffff';
      ctx.stroke();

      // Diamante central
      ctx.beginPath();
      ctx.moveTo(-rad * 0.32, -rad * 0.50);
      ctx.lineTo(rad * 0.32, -rad * 0.50);
      ctx.lineTo(rad * 0.52, -rad * 0.20);
      ctx.lineTo(0, rad * 0.25);
      ctx.lineTo(-rad * 0.52, -rad * 0.20);
      ctx.closePath();
      ctx.fillStyle = obj.fill || '#38bdf8';
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = obj.textColor || '#ffffff';
      ctx.font = `900 ${rad * 0.28}px Impact, sans-serif`;
      ctx.fillText((obj.label || 'DIAMOND').toString(), 0, rad * 0.46);
    } else if (kind === 'badge_pill_tag') {
      const r = h * 0.35;
      ctx.fillStyle = obj.fill || '#64748b';
      roundedRect(ctx, x, y, w, h, r);
      ctx.fill();
      ctx.lineWidth = Math.max(1, sw);
      ctx.strokeStyle = obj.stroke || '#ffffff';
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lbl = (obj.label || 'SPECIAL').toString();
      ctx.fillStyle = obj.textColor || '#ffffff';
      ctx.font = `900 ${Math.min(h * 0.42, (w * 0.84) / Math.max(3, lbl.length * 0.58))}px Impact, sans-serif`;
      ctx.fillText(lbl, 0, -h * 0.08);
      if (obj.subLabel) {
        ctx.fillStyle = obj.secondaryFill || '#fde047';
        ctx.font = `700 ${h * 0.22}px system-ui, sans-serif`;
        ctx.fillText(obj.subLabel, 0, h * 0.24);
      }
    } else if (kind === 'badge_handmade') {
      const r = h * 0.35;
      ctx.fillStyle = obj.fill || '#0f172a';
      roundedRect(ctx, x, y, w, h, r);
      ctx.fill();
      ctx.lineWidth = Math.max(1, sw);
      ctx.strokeStyle = obj.stroke || '#fbbf24';
      ctx.stroke();

      const lbl = (obj.label || 'FEITO À MÃO').toString();
      const fSize = Math.min(h * 0.52, (w * 0.78) / Math.max(3, lbl.length * 0.56));
      ctx.font = `800 ${fSize}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = obj.textColor || '#ffffff';
      ctx.fillText(`★ ${lbl} ★`, 0, 0);
    } else if (kind === 'badge_barcode') {
      ctx.fillStyle = obj.fill || '#ffffff';
      roundedRect(ctx, x, y, w, h, 1.2 * pxPerMm);
      ctx.fill();
      ctx.lineWidth = Math.max(0.6, sw);
      ctx.strokeStyle = obj.stroke || '#cbd5e1';
      ctx.stroke();

      const code = (obj.label || '7890001002026').toString();
      const padX = w * 0.08;
      const barTop = y + h * 0.12;
      const barH = h * 0.62;
      const barAreaW = w - 2 * padX;
      const barCount = 34;
      const unitW = barAreaW / (barCount * 1.45);
      ctx.fillStyle = obj.secondaryFill || '#0f172a';
      let cursor = x + padX;
      for (let i = 0; i < barCount; i++) {
        const ch = code.charCodeAt(i % code.length) + i * 7;
        const bw = ((ch % 3) + 1) * unitW * 0.62;
        const gap = (((ch >> 1) % 2) + 1) * unitW * 0.55;
        if (cursor + bw <= x + w - padX) {
          ctx.fillRect(cursor, barTop, bw, barH);
        }
        cursor += bw + gap;
      }
      ctx.fillStyle = obj.textColor || '#0f172a';
      ctx.font = `600 ${Math.max(5, h * 0.19)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(code, 0, y + h - h * 0.05);
    } else if (kind === 'badge_portrait_frame') {
      const rx = w * 0.48;
      const ry = h * 0.48;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = obj.fill || '#ffffff';
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, sw);
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(1, Math.min(rx, ry) * 0.08);
      ctx.strokeStyle = obj.secondaryFill || '#1d4ed8';
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.setLineDash([1.6 * pxPerMm, 1.4 * pxPerMm]);
      ctx.lineWidth = 0.5 * pxPerMm;
      ctx.strokeStyle = '#94a3b8';
      ctx.stroke();
      ctx.setLineDash([]);

      const lines = (obj.label || 'FOTO\nAQUI').toString().split('\n');
      const fSize = Math.min(rx, ry) * 0.25;
      ctx.font = `700 ${fSize}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = obj.textColor || '#64748b';
      const lh = fSize * 1.15;
      const startY = -((lines.length - 1) * lh) / 2;
      lines.forEach((ln, idx) => ctx.fillText(ln, 0, startY + idx * lh));
    } else if (kind === 'stk_speech') {
      const bh = h * 0.76;
      ctx.fillStyle = obj.fill || '#ffffff';
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.lineWidth = Math.max(1.1, sw);
      ctx.beginPath();
      const r = Math.min(w, bh) * 0.25;
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + bh - r);
      ctx.quadraticCurveTo(x + w, y + bh, x + w - r, y + bh);
      ctx.lineTo(x + w * 0.38, y + bh);
      ctx.lineTo(x + w * 0.20, y + h);
      ctx.lineTo(x + w * 0.24, y + bh);
      ctx.lineTo(x + r, y + bh);
      ctx.quadraticCurveTo(x, y + bh, x, y + bh - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const lbl = (obj.label || 'OLÁ!').toString();
      ctx.fillStyle = obj.textColor || '#0f172a';
      ctx.font = `900 ${Math.min(bh * 0.48, (w * 0.78) / Math.max(2, lbl.length * 0.56))}px Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, 0, y + bh * 0.5);
    } else if (kind === 'stk_thought') {
      ctx.fillStyle = obj.fill || '#ffffff';
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.lineWidth = Math.max(1, sw);
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.08, w * 0.45, h * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-w * 0.22, h * 0.34, Math.min(w, h) * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-w * 0.33, h * 0.44, Math.min(w, h) * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const lbl = (obj.label || 'INCRÍVEL!').toString();
      ctx.fillStyle = obj.textColor || '#0f172a';
      ctx.font = `800 ${Math.min(h * 0.24, (w * 0.65) / Math.max(2, lbl.length * 0.56))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, 0, -h * 0.08);
    } else if (kind === 'stk_pow') {
      const rad = Math.min(w, h) * 0.49;
      traceStar(ctx, 0, 0, rad, rad * 0.62, 12);
      ctx.fillStyle = obj.fill || '#facc15';
      ctx.fill();
      ctx.lineWidth = Math.max(1.1, sw);
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.stroke();

      traceStar(ctx, 0, 0, rad * 0.72, rad * 0.44, 12);
      ctx.fillStyle = obj.secondaryFill || '#ef4444';
      ctx.fill();

      const lbl = (obj.label || 'POW!').toString();
      ctx.fillStyle = obj.textColor || '#ffffff';
      ctx.font = `900 ${rad * 0.42}px Impact, "Arial Black", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = rad * 0.08;
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.strokeText(lbl, 0, 0);
      ctx.fillText(lbl, 0, 0);
    } else if (kind === 'stk_lightning') {
      ctx.beginPath();
      ctx.moveTo(w * 0.12, y);
      ctx.lineTo(-w * 0.36, h * 0.04);
      ctx.lineTo(-w * 0.02, h * 0.04);
      ctx.lineTo(-w * 0.18, y + h);
      ctx.lineTo(w * 0.36, -h * 0.06);
      ctx.lineTo(w * 0.02, -h * 0.06);
      ctx.closePath();
      ctx.fillStyle = obj.fill || '#facc15';
      ctx.fill();
      ctx.lineWidth = Math.max(1, sw);
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.stroke();
    } else if (kind === 'stk_crown') {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.1, y + h * 0.82);
      ctx.lineTo(x, y + h * 0.22);
      ctx.lineTo(x + w * 0.28, y + h * 0.52);
      ctx.lineTo(0, y + h * 0.08);
      ctx.lineTo(x + w * 0.72, y + h * 0.52);
      ctx.lineTo(x + w, y + h * 0.22);
      ctx.lineTo(x + w * 0.9, y + h * 0.82);
      ctx.closePath();
      ctx.fillStyle = obj.fill || '#f59e0b';
      ctx.fill();
      ctx.lineWidth = Math.max(1, sw);
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.stroke();
      ctx.fillStyle = obj.secondaryFill || '#ef4444';
      [0, -w * 0.35, w * 0.35].forEach((gx) => {
        ctx.beginPath();
        ctx.arc(gx, y + h * 0.66, Math.min(w, h) * 0.07, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (kind === 'stk_trophy') {
      ctx.fillStyle = obj.fill || '#f59e0b';
      ctx.strokeStyle = obj.stroke || '#78350f';
      ctx.lineWidth = Math.max(1, sw);
      ctx.beginPath();
      ctx.moveTo(x + w * 0.2, y + h * 0.1);
      ctx.lineTo(x + w * 0.8, y + h * 0.1);
      ctx.quadraticCurveTo(x + w * 0.78, y + h * 0.58, 0, y + h * 0.62);
      ctx.quadraticCurveTo(x + w * 0.22, y + h * 0.58, x + w * 0.2, y + h * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-w * 0.08, y + h * 0.60, w * 0.16, h * 0.22);
      ctx.fillRect(-w * 0.28, y + h * 0.80, w * 0.56, h * 0.12);
      ctx.strokeRect(-w * 0.28, y + h * 0.80, w * 0.56, h * 0.12);
      ctx.fillStyle = obj.textColor || '#78350f';
      ctx.font = `900 ${h * 0.26}px Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((obj.label || '1').toString(), 0, y + h * 0.33);
    } else if (kind === 'stk_gamepad') {
      ctx.fillStyle = obj.fill || '#1e293b';
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.lineWidth = Math.max(1, sw);
      roundedRect(ctx, x + w * 0.05, y + h * 0.15, w * 0.9, h * 0.68, h * 0.32);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = obj.secondaryFill || '#3b82f6';
      ctx.fillRect(x + w * 0.22, y + h * 0.42, w * 0.16, h * 0.12);
      ctx.fillRect(x + w * 0.27, y + h * 0.34, w * 0.06, h * 0.28);
      ctx.fillStyle = obj.textColor || '#facc15';
      ctx.beginPath();
      ctx.arc(x + w * 0.72, y + h * 0.40, h * 0.08, 0, Math.PI * 2);
      ctx.arc(x + w * 0.80, y + h * 0.52, h * 0.08, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'stk_shield') {
      ctx.beginPath();
      ctx.moveTo(x + w * 0.1, y + h * 0.08);
      ctx.lineTo(x + w * 0.9, y + h * 0.08);
      ctx.lineTo(x + w * 0.85, y + h * 0.56);
      ctx.quadraticCurveTo(0, y + h * 0.98, 0, y + h * 0.98);
      ctx.quadraticCurveTo(0, y + h * 0.98, x + w * 0.15, y + h * 0.56);
      ctx.closePath();
      ctx.fillStyle = obj.fill || '#2563eb';
      ctx.fill();
      ctx.lineWidth = Math.max(1.1, sw);
      ctx.strokeStyle = obj.stroke || '#ffffff';
      ctx.stroke();
      ctx.fillStyle = obj.textColor || '#ffffff';
      ctx.font = `900 ${Math.min(w, h) * 0.42}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(obj.label || '★', 0, -h * 0.04);
    } else if (kind === 'stk_swords') {
      ctx.lineWidth = Math.max(1, sw);
      ctx.strokeStyle = obj.stroke || '#0f172a';
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.rotate(dir * 0.65);
        ctx.fillStyle = obj.fill || '#cbd5e1';
        ctx.fillRect(-w * 0.06, -h * 0.46, w * 0.12, h * 0.66);
        ctx.strokeRect(-w * 0.06, -h * 0.46, w * 0.12, h * 0.66);
        ctx.fillStyle = obj.secondaryFill || '#b45309';
        ctx.fillRect(-w * 0.20, h * 0.18, w * 0.40, h * 0.08);
        ctx.fillRect(-w * 0.05, h * 0.26, w * 0.10, h * 0.18);
        ctx.restore();
      });
    } else if (kind === 'stk_kanji_frame') {
      ctx.fillStyle = obj.fill || '#be123c';
      roundedRect(ctx, x, y, w, h, 2 * pxPerMm);
      ctx.fill();
      ctx.lineWidth = Math.max(1, sw);
      ctx.strokeStyle = obj.secondaryFill || '#f59e0b';
      ctx.stroke();
      ctx.strokeRect(x + 1.5 * pxPerMm, y + 1.5 * pxPerMm, w - 3 * pxPerMm, h - 3 * pxPerMm);

      ctx.fillStyle = obj.textColor || '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 ${Math.min(w * 0.34, h * 0.2)}px Impact, sans-serif`;
      ctx.fillText((obj.label || 'ANIME').toString(), 0, -h * 0.12);
      ctx.fillStyle = obj.secondaryFill || '#f59e0b';
      ctx.font = `700 ${Math.min(w * 0.24, h * 0.12)}px system-ui, sans-serif`;
      ctx.fillText((obj.subLabel || 'EDIÇÃO').toString(), 0, h * 0.18);
    } else if (kind === 'stk_hearts') {
      ctx.lineWidth = Math.max(0.9, sw);
      ctx.strokeStyle = obj.stroke || '#ffffff';
      ctx.save();
      ctx.translate(-w * 0.12, -h * 0.06);
      ctx.rotate(-0.18);
      traceHeart(ctx, -w * 0.34, -h * 0.34, w * 0.68, h * 0.68);
      ctx.fillStyle = obj.fill || '#ec4899';
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(w * 0.18, h * 0.12);
      ctx.rotate(0.18);
      traceHeart(ctx, -w * 0.26, -h * 0.26, w * 0.52, h * 0.52);
      ctx.fillStyle = obj.secondaryFill || '#f43f5e';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'stk_rings') {
      const r = Math.min(w * 0.26, h * 0.38);
      ctx.lineWidth = Math.max(2, r * 0.26);
      ctx.beginPath();
      ctx.arc(-r * 0.55, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = obj.fill || '#f59e0b';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.55, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = obj.secondaryFill || '#fde047';
      ctx.stroke();
    } else if (kind === 'stk_sparkles') {
      ctx.lineWidth = Math.max(0.8, sw);
      ctx.strokeStyle = obj.stroke || '#0f172a';
      traceStar(ctx, -w * 0.08, -h * 0.06, Math.min(w, h) * 0.38, Math.min(w, h) * 0.11, 4);
      ctx.fillStyle = obj.fill || '#facc15';
      ctx.fill();
      ctx.stroke();
      traceStar(ctx, w * 0.26, h * 0.22, Math.min(w, h) * 0.20, Math.min(w, h) * 0.06, 4);
      ctx.fillStyle = obj.secondaryFill || '#f472b6';
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'stk_bow') {
      ctx.fillStyle = obj.fill || '#ec4899';
      ctx.strokeStyle = obj.stroke || '#831843';
      ctx.lineWidth = Math.max(1, sw);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(x, y + h * 0.12);
      ctx.lineTo(x, y + h * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(x + w, y + h * 0.12);
      ctx.lineTo(x + w, y + h * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(w, h) * 0.24, 0, Math.PI * 2);
      ctx.fillStyle = obj.secondaryFill || '#fbcfe8';
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'stk_wreath') {
      const rad = Math.min(w, h) * 0.44;
      ctx.strokeStyle = obj.fill || '#16a34a';
      ctx.lineWidth = Math.max(1.2, rad * 0.1);
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.save();
        ctx.translate(Math.cos(a) * rad, Math.sin(a) * rad);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, 0, rad * 0.14, rad * 0.07, 0, 0, Math.PI * 2);
        ctx.fillStyle = i % 3 === 0 ? (obj.secondaryFill || '#f43f5e') : (obj.fill || '#16a34a');
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = obj.textColor || '#0f172a';
      ctx.font = `800 ${rad * 0.32}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((obj.label || 'AMOR').toString(), 0, 0);
    } else if (kind === 'stk_paw') {
      ctx.fillStyle = obj.fill || '#f97316';
      ctx.strokeStyle = obj.stroke || '#7c2d12';
      ctx.lineWidth = Math.max(1, sw);
      ctx.beginPath();
      ctx.ellipse(0, h * 0.16, w * 0.27, h * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      [[-0.28, -0.10], [-0.10, -0.26], [0.10, -0.26], [0.28, -0.10]].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.ellipse(w * px, h * py, w * 0.095, h * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (kind === 'stk_cake') {
      ctx.strokeStyle = obj.stroke || '#831843';
      ctx.lineWidth = Math.max(1, sw);
      ctx.fillStyle = obj.fill || '#f472b6';
      roundedRect(ctx, x + w * 0.12, y + h * 0.50, w * 0.76, h * 0.42, 2 * pxPerMm);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = obj.secondaryFill || '#fef08a';
      roundedRect(ctx, x + w * 0.22, y + h * 0.28, w * 0.56, h * 0.24, 2 * pxPerMm);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-w * 0.04, y + h * 0.10, w * 0.08, h * 0.18);
      ctx.beginPath();
      ctx.arc(0, y + h * 0.07, w * 0.07, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
    } else if (kind === 'stk_music') {
      ctx.fillStyle = obj.fill || '#6366f1';
      ctx.strokeStyle = obj.stroke || '#1e1b4b';
      ctx.lineWidth = Math.max(1, sw);
      ctx.beginPath();
      ctx.ellipse(-w * 0.18, h * 0.26, w * 0.18, h * 0.14, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(w * 0.20, h * 0.20, w * 0.18, h * 0.14, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-w * 0.04, -h * 0.34, w * 0.09, h * 0.60);
      ctx.fillRect(w * 0.34, -h * 0.40, w * 0.09, h * 0.60);
      ctx.fillRect(-w * 0.04, -h * 0.40, w * 0.47, h * 0.12);
    } else if (kind === 'stk_gradcap') {
      ctx.fillStyle = obj.fill || '#1e293b';
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.lineWidth = Math.max(1, sw);
      ctx.beginPath();
      ctx.moveTo(0, y + h * 0.1);
      ctx.lineTo(x + w, y + h * 0.36);
      ctx.lineTo(0, y + h * 0.62);
      ctx.lineTo(x, y + h * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-w * 0.24, y + h * 0.56, w * 0.48, h * 0.26);
      ctx.strokeRect(-w * 0.24, y + h * 0.56, w * 0.48, h * 0.26);
      ctx.strokeStyle = obj.secondaryFill || '#f59e0b';
      ctx.lineWidth = Math.max(1.5, w * 0.04);
      ctx.beginPath();
      ctx.moveTo(x + w * 0.88, y + h * 0.36);
      ctx.lineTo(x + w * 0.88, y + h * 0.84);
      ctx.stroke();
    } else if (kind === 'stk_ribbon_banner') {
      const notch = Math.min(w * 0.12, h * 0.42);
      ctx.fillStyle = obj.fill || '#2563eb';
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.lineWidth = Math.max(1, sw);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w - notch, 0);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x + notch, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const lbl = (obj.label || 'PARABÉNS!').toString();
      ctx.fillStyle = obj.textColor || '#ffffff';
      ctx.font = `900 ${Math.min(h * 0.52, (w * 0.72) / Math.max(3, lbl.length * 0.56))}px Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, 0, 0);
    } else if (kind === 'stk_qrcode') {
      ctx.fillStyle = obj.fill || '#ffffff';
      roundedRect(ctx, x, y, w, h, 1.5 * pxPerMm);
      ctx.fill();
      ctx.lineWidth = Math.max(0.8, sw);
      ctx.strokeStyle = obj.stroke || '#cbd5e1';
      ctx.stroke();

      const hasLabel = !!(obj.label && String(obj.label).trim());
      const qrPad = Math.min(w, h) * 0.08;
      const qrAreaH = hasLabel ? h - qrPad * 2 - h * 0.16 : h - qrPad * 2;
      const qrSize = Math.max(8, Math.min(w - qrPad * 2, qrAreaH));
      if (QR && typeof QR.drawQrCanvas === 'function') {
        QR.drawQrCanvas(
          ctx,
          obj.qrData || 'https://instagram.com',
          -qrSize / 2,
          y + qrPad,
          qrSize,
          obj.secondaryFill || '#0f172a',
          obj.fill || '#ffffff'
        );
      }
      if (hasLabel) {
        ctx.fillStyle = obj.textColor || '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.font = `700 ${Math.max(5, h * 0.11)}px system-ui, sans-serif`;
        ctx.fillText(String(obj.label), 0, y + h - qrPad * 0.5, w * 0.88);
      }
    } else if (kind === 'stk_age_warning') {
      ctx.fillStyle = obj.fill || '#ffffff';
      roundedRect(ctx, x, y, w, h, 1.8 * pxPerMm);
      ctx.fill();
      ctx.lineWidth = Math.max(1, sw);
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.stroke();
      ctx.fillStyle = obj.secondaryFill || '#ef4444';
      roundedRect(ctx, x + 1 * pxPerMm, y + 1 * pxPerMm, w * 0.32, h - 2 * pxPerMm, 1.2 * pxPerMm);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 ${h * 0.38}px Impact, sans-serif`;
      ctx.fillText('3+', x + w * 0.16 + 0.5 * pxPerMm, 0);
      ctx.fillStyle = obj.textColor || '#0f172a';
      ctx.font = `800 ${h * 0.25}px system-ui, sans-serif`;
      ctx.fillText((obj.label || 'IDADE 3+').toString(), w * 0.16, -h * 0.14);
      ctx.font = `600 ${h * 0.18}px system-ui, sans-serif`;
      ctx.fillText((obj.subLabel || 'COLECIONÁVEL').toString(), w * 0.16, h * 0.18);
    } else if (kind === 'stk_social_pill') {
      const r = h * 0.45;
      ctx.fillStyle = obj.fill || '#ffffff';
      roundedRect(ctx, x, y, w, h, r);
      ctx.fill();
      ctx.lineWidth = Math.max(1, sw);
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.stroke();
      ctx.fillStyle = obj.secondaryFill || '#e11d48';
      ctx.beginPath();
      ctx.arc(x + h * 0.5, 0, h * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${h * 0.36}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('@', x + h * 0.5, 0);
      ctx.fillStyle = obj.textColor || '#0f172a';
      ctx.textAlign = 'left';
      const lbl = (obj.label || '@seuateliê').toString();
      ctx.font = `700 ${Math.min(h * 0.44, (w - h * 1.2) / Math.max(4, lbl.length * 0.52))}px system-ui, sans-serif`;
      ctx.fillText(lbl, x + h * 0.98, 0);
    } else if (kind === 'stk_double_frame') {
      ctx.fillStyle = obj.fill || '#ffffff';
      roundedRect(ctx, x, y, w, h, 3 * pxPerMm);
      ctx.fill();
      ctx.lineWidth = Math.max(1, sw);
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.stroke();
      const rad = Math.min(w * 0.20, h * 0.36);
      [-w * 0.22, w * 0.22].forEach((cx) => {
        ctx.beginPath();
        ctx.arc(cx, -h * 0.08, rad, 0, Math.PI * 2);
        ctx.strokeStyle = obj.secondaryFill || '#1d4ed8';
        ctx.lineWidth = Math.max(1, rad * 0.1);
        ctx.stroke();
      });
      ctx.fillStyle = obj.textColor || '#64748b';
      ctx.font = `700 ${h * 0.16}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText((obj.label || 'CASAL ESPECIAL').toString(), 0, y + h - h * 0.06);
    } else if (kind === 'stk_checklist') {
      ctx.fillStyle = obj.fill || '#ffffff';
      roundedRect(ctx, x, y, w, h, 2.5 * pxPerMm);
      ctx.fill();
      ctx.lineWidth = Math.max(1, sw);
      ctx.strokeStyle = obj.stroke || '#0f172a';
      ctx.stroke();
      ctx.fillStyle = obj.secondaryFill || '#1d4ed8';
      roundedRect(ctx, x, y, w, h * 0.28, 2.5 * pxPerMm);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${h * 0.15}px Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((obj.label || 'COLECIONE TODOS!').toString(), 0, y + h * 0.14);

      const boxW = w * 0.18;
      const boxH = h * 0.44;
      for (let i = 0; i < 4; i++) {
        const bx = x + w * (0.06 + i * 0.23);
        const by = y + h * 0.36;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.6 * pxPerMm;
        roundedRect(ctx, bx, by, boxW, boxH, 1 * pxPerMm);
        ctx.stroke();
        ctx.fillStyle = obj.textColor || '#0f172a';
        ctx.font = `700 ${h * 0.12}px monospace`;
        ctx.fillText(`#0${i + 1}`, bx + boxW / 2, by + boxH + h * 0.09);
      }
    }
  }

  return {
    CATEGORIES,
    STICKERS,
    drawSticker,
  };
});
