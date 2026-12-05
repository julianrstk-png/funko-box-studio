(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(
      require('./dieline.js'),
      require('./templates.js'),
      require('./stickers.js'),
      require('./gemini-ai.js'),
      require('./renderer.js'),
      require('./pdf-exporter.js'),
      require('./preview3d.js')
    );
  } else {
    root.FunkoEditor = factory(
      root.FunkoDieline,
      root.FunkoTemplates,
      root.FunkoStickers,
      root.FunkoGeminiAI,
      root.FunkoRenderer,
      root.FunkoPdfExporter,
      root.FunkoPreview3D
    );
  }
})(typeof window !== 'undefined' ? window : globalThis, function (Dieline, Templates, Stickers, GeminiAI, Renderer, PdfExporter, Preview3D) {
  'use strict';

  const STORAGE_KEY = 'funkobox_studio_project_v2';
  const CUSTOM_TPL_KEY = 'funkobox_custom_templates_v1';
  const MAX_HISTORY = 40;

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatMeasure(mm, unit) {
    if (unit === 'mm') return `${Math.round(mm * 10) / 10} mm`;
    return `${(mm / 10).toFixed(1).replace('.', ',')} cm`;
  }

  function createInitialState() {
    const cfg = Dieline.normalizeConfig(Dieline.BOX_PRESETS.padrao);
    const dieline = Dieline.computeDieline(cfg);
    const tpl = Templates.applyTemplate('classic', dieline);
    return {
      projectName: 'Meu Funko Personalizado',
      unit: 'cm',
      presetId: 'padrao',
      boxConfig: cfg,
      panelBackgrounds: tpl.panelBackgrounds,
      objects: tpl.objects,
      customFonts: [],
      guides: {
        showCutLines: true,
        showCreaseLines: true,
        showWindow: true,
        showBleed: false,
        showLabels: true,
        snapEnabled: true,
      },
      ui: {
        activeMode: 'editor',
        activeTab: 'box',
        focusedPanel: 'all',
        bgTargetPanel: 'all',
        stickerCat: 'all',
        stickerSearch: '',
        qrInputDraft: 'https://instagram.com/seuateliê',
        aiPrompt: '',
        aiArtPrompt: '',
        aiRefImage: null,
        aiShowKey: false,
        aiBusy: false,
        showAllSheets: false,
        selectedIds: [],
        exportFormat: 'pdf',
      },
    };
  }

  function initApp() {
    if (typeof document === 'undefined') return;

    let state = loadSavedState() || createInitialState();
    let dieline = Dieline.computeDieline(state.boxConfig);
    registerCustomFonts(state.customFonts);

    const historyPast = [];
    const historyFuture = [];

    const view = {
      pxPerMm: 3.0,
      panX: 0,
      panY: 0,
      initialized: false,
    };

    const interact = {
      mode: null,
      handle: null,
      startMouse: null,
      startPan: null,
      startObjs: [],
      marqueeBox: null,
      snapLines: [],
      changed: false,
    };

    let preview3dCtrl = null;
    let inlineEditorEl = null;
    let toastTimer = null;
    let saveTimer = null;

    const dom = {
      projectNameInput: document.getElementById('projectNameInput'),
      saveStatusBadge: document.getElementById('saveStatusBadge'),
      btnUndo: document.getElementById('btnUndo'),
      btnRedo: document.getElementById('btnRedo'),
      btnModeEditor: document.getElementById('btnModeEditor'),
      btnMode3D: document.getElementById('btnMode3D'),
      btnModeSheets: document.getElementById('btnModeSheets'),
      summaryPill: document.getElementById('summaryPill'),
      btnSaveJson: document.getElementById('btnSaveJson'),
      btnLoadJson: document.getElementById('btnLoadJson'),
      btnOpenExport: document.getElementById('btnOpenExport'),
      btnOpenExportLabel: document.getElementById('btnOpenExportLabel'),
      leftPanel: document.getElementById('leftPanel'),
      leftPanelTitle: document.getElementById('leftPanelTitle'),
      leftPanelContent: document.getElementById('leftPanelContent'),
      btnCollapseLeft: document.getElementById('btnCollapseLeft'),
      rightPanelContent: document.getElementById('rightPanelContent'),
      rightPanelTitle: document.getElementById('rightPanelTitle'),
      viewEditor: document.getElementById('viewEditor'),
      view3D: document.getElementById('view3D'),
      viewSheets: document.getElementById('viewSheets'),
      focusPills: document.getElementById('focusPills'),
      windowCollisionAlert: document.getElementById('windowCollisionAlert'),
      zoomLabel: document.getElementById('zoomLabel'),
      btnZoomIn: document.getElementById('btnZoomIn'),
      btnZoomOut: document.getElementById('btnZoomOut'),
      btnZoomFit: document.getElementById('btnZoomFit'),
      canvasViewport: document.getElementById('canvasViewport'),
      editorCanvas: document.getElementById('editorCanvas'),
      preview3dStage: document.getElementById('preview3dStage'),
      preview3dDims: document.getElementById('preview3dDims'),
      lidSlider: document.getElementById('lidSlider'),
      lidAngleLabel: document.getElementById('lidAngleLabel'),
      boppSelect: document.getElementById('boppSelect'),
      togglePopFigure: document.getElementById('togglePopFigure'),
      sheetsGallery: document.getElementById('sheetsGallery'),
      sheetsHeaderInfo: document.getElementById('sheetsHeaderInfo'),
      sheetPreviewGuides: document.getElementById('sheetPreviewGuides'),
      btnQuickExportPdf: document.getElementById('btnQuickExportPdf'),
      hiddenImageInput: document.getElementById('hiddenImageInput'),
      hiddenBgImageInput: document.getElementById('hiddenBgImageInput'),
      hiddenAiRefInput: document.getElementById('hiddenAiRefInput'),
      hiddenFontInput: document.getElementById('hiddenFontInput'),
      hiddenJsonInput: document.getElementById('hiddenJsonInput'),
      exportModal: document.getElementById('exportModal'),
      btnCloseExportModal: document.getElementById('btnCloseExportModal'),
      btnCancelExport: document.getElementById('btnCancelExport'),
      btnRunExport: document.getElementById('btnRunExport'),
      exportDpiSelect: document.getElementById('exportDpiSelect'),
      exportGuidesSelect: document.getElementById('exportGuidesSelect'),
      exportIncludeAcetate: document.getElementById('exportIncludeAcetate'),
      exportIncludeInsert: document.getElementById('exportIncludeInsert'),
      exportSilhouetteMarks: document.getElementById('exportSilhouetteMarks'),
      exportProgressWrap: document.getElementById('exportProgressWrap'),
      exportProgressText: document.getElementById('exportProgressText'),
      exportProgressPct: document.getElementById('exportProgressPct'),
      exportProgressBar: document.getElementById('exportProgressBar'),
      toastBox: document.getElementById('toastBox'),
    };

    // ------------------- Persistência & Meus Modelos -------------------
    function loadCustomTemplates() {
      try {
        const raw = localStorage.getItem(CUSTOM_TPL_KEY);
        const list = JSON.parse(raw || '[]');
        return Array.isArray(list) ? list : [];
      } catch (_) {
        return [];
      }
    }

    function saveCustomTemplatesList(list) {
      try {
        localStorage.setItem(CUSTOM_TPL_KEY, JSON.stringify(list));
      } catch (_) {}
    }

    function saveCurrentAsCustomTemplate(name) {
      const cleanName = String(name || state.projectName || 'Meu Modelo').trim().slice(0, 32) || 'Meu Modelo';
      const panels = dieline.master.panels;
      const normalizedObjects = state.objects.map((o) => {
        const pid = o.panelId || findContainingPanelId(o.x + o.w / 2, o.y + o.h / 2);
        const p = panels[pid] || panels.front;
        return {
          ...deepClone(o),
          panelId: pid,
          rx: (o.x - p.x) / p.w,
          ry: (o.y - p.y) / p.h,
          rw: o.w / p.w,
          rh: o.h / p.h,
          basePanelW: p.w,
          basePanelH: p.h,
        };
      });
      const list = loadCustomTemplates();
      list.unshift({
        id: Templates.makeId('mytpl'),
        name: cleanName,
        createdAt: Date.now(),
        panelBackgrounds: deepClone(state.panelBackgrounds),
        objects: normalizedObjects,
      });
      saveCustomTemplatesList(list.slice(0, 15));
      renderLeftPanel();
      showToast(`Modelo "${cleanName}" salvo na sua loja!`);
    }

    function applyCustomTemplate(tpl) {
      if (!tpl) return;
      pushHistory();
      const panels = dieline.master.panels;
      state.panelBackgrounds = deepClone(tpl.panelBackgrounds);
      state.objects = (tpl.objects || []).map((o) => {
        const p = panels[o.panelId] || panels.front;
        const clone = deepClone(o);
        clone.id = Templates.makeId('el');
        clone.x = Dieline.round1(p.x + p.w * (o.rx ?? 0.1));
        clone.y = Dieline.round1(p.y + p.h * (o.ry ?? 0.1));
        clone.w = Math.max(2, Dieline.round1(p.w * (o.rw ?? 0.3)));
        clone.h = Math.max(2, Dieline.round1(p.h * (o.rh ?? 0.1)));
        if (clone.type === 'text' && o.basePanelW && o.basePanelH) {
          const ratio = Math.min(p.w / o.basePanelW, p.h / o.basePanelH);
          clone.fontSizeMm = Math.max(2, Dieline.round1((clone.fontSizeMm || 6) * ratio));
        }
        delete clone.rx; delete clone.ry; delete clone.rw; delete clone.rh;
        delete clone.basePanelW; delete clone.basePanelH;
        return clone;
      });
      state.ui.selectedIds = [];
      recomputeDielineAndRefresh(false);
      showToast(`Modelo "${tpl.name}" aplicado!`);
    }

    function snapshotForHistory() {
      return deepClone({
        presetId: state.presetId,
        boxConfig: state.boxConfig,
        panelBackgrounds: state.panelBackgrounds,
        objects: state.objects,
      });
    }

    function pushHistory() {
      historyPast.push(snapshotForHistory());
      if (historyPast.length > MAX_HISTORY) historyPast.shift();
      historyFuture.length = 0;
      updateUndoRedoButtons();
    }

    function undo() {
      if (historyPast.length === 0) return;
      historyFuture.push(snapshotForHistory());
      const prev = historyPast.pop();
      state.presetId = prev.presetId;
      state.boxConfig = prev.boxConfig;
      state.panelBackgrounds = prev.panelBackgrounds;
      state.objects = prev.objects;
      state.ui.selectedIds = [];
      recomputeDielineAndRefresh(true);
      showToast('Ação desfeita');
    }

    function redo() {
      if (historyFuture.length === 0) return;
      historyPast.push(snapshotForHistory());
      const next = historyFuture.pop();
      state.presetId = next.presetId;
      state.boxConfig = next.boxConfig;
      state.panelBackgrounds = next.panelBackgrounds;
      state.objects = next.objects;
      state.ui.selectedIds = [];
      recomputeDielineAndRefresh(true);
      showToast('Ação refeita');
    }

    function updateUndoRedoButtons() {
      if (dom.btnUndo) dom.btnUndo.disabled = historyPast.length === 0;
      if (dom.btnRedo) dom.btnRedo.disabled = historyFuture.length === 0;
    }

    function scheduleAutoSave() {
      if (dom.saveStatusBadge) dom.saveStatusBadge.textContent = 'Salvando...';
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({
            projectName: state.projectName,
            unit: state.unit,
            presetId: state.presetId,
            boxConfig: state.boxConfig,
            panelBackgrounds: state.panelBackgrounds,
            objects: state.objects,
            customFonts: state.customFonts,
            guides: state.guides,
          }));
          if (dom.saveStatusBadge) dom.saveStatusBadge.textContent = 'Salvo';
        } catch (_) {
          if (dom.saveStatusBadge) dom.saveStatusBadge.textContent = 'Memória cheia';
        }
      }, 350);
    }

    function loadSavedState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('funkobox_studio_project_v1');
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.boxConfig || !parsed.panelBackgrounds) return null;
        const fresh = createInitialState();
        return {
          ...fresh,
          ...parsed,
          boxConfig: Dieline.normalizeConfig(parsed.boxConfig),
          guides: { ...fresh.guides, ...(parsed.guides || {}) },
          ui: fresh.ui,
        };
      } catch (_) {
        return null;
      }
    }

    function showToast(msg) {
      if (!dom.toastBox) return;
      dom.toastBox.textContent = msg;
      dom.toastBox.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        dom.toastBox.classList.add('hidden');
      }, 2600);
    }

    async function registerCustomFonts(fonts) {
      if (!Array.isArray(fonts) || typeof FontFace === 'undefined') return;
      for (const f of fonts) {
        try {
          if (!f.name || !f.dataUrl) continue;
          const ff = new FontFace(f.name, `url(${f.dataUrl})`);
          await ff.load();
          document.fonts.add(ff);
        } catch (_) {}
      }
    }

    // ------------------- Geometria & Atualização -------------------
    function adaptObjectsToNewDieline(oldDieline, newDieline) {
      const oldPanels = oldDieline.master.panels;
      const newPanels = newDieline.master.panels;
      state.objects.forEach((obj) => {
        const pid = obj.panelId || findContainingPanelId(obj.x + obj.w / 2, obj.y + obj.h / 2, oldDieline);
        const op = oldPanels[pid];
        const np = newPanels[pid];
        if (!op || !np) return;
        obj.panelId = pid;
        const rx = (obj.x - op.x) / op.w;
        const ry = (obj.y - op.y) / op.h;
        const rw = obj.w / op.w;
        const rh = obj.h / op.h;
        obj.x = Dieline.round1(np.x + np.w * rx);
        obj.y = Dieline.round1(np.y + np.h * ry);
        obj.w = Math.max(2, Dieline.round1(np.w * rw));
        obj.h = Math.max(1.5, Dieline.round1(np.h * rh));
        if (obj.type === 'text') {
          const ratio = Math.min(np.w / op.w, np.h / op.h);
          obj.fontSizeMm = Math.max(2, Dieline.round1((obj.fontSizeMm || 6) * ratio));
        }
      });
    }

    function updateBoxConfig(patch, presetIdOverride, recordHistory = true) {
      if (recordHistory) pushHistory();
      const oldDieline = dieline;
      const sizeChanged = patch.width !== undefined || patch.height !== undefined || patch.depth !== undefined;
      const nextCfg = Dieline.normalizeConfig({
        ...state.boxConfig,
        ...patch,
        windowConfig: {
          ...state.boxConfig.windowConfig,
          ...(patch.windowConfig || {}),
        },
      });
      state.boxConfig = nextCfg;
      state.presetId = presetIdOverride !== undefined ? presetIdOverride : 'custom';
      state.ui.showAllSheets = false;
      const newDieline = Dieline.computeDieline(nextCfg);
      adaptObjectsToNewDieline(oldDieline, newDieline);
      dieline = newDieline;
      if (sizeChanged && state.ui.activeMode === 'editor') {
        view.initialized = false;
      }
      recomputeDielineAndRefresh(true);
    }

    function updateWindowCollisionAlert() {
      if (!dom.windowCollisionAlert) return;
      const hits = Renderer.detectWindowCollisions(state, dieline);
      if (hits.length === 0) {
        dom.windowCollisionAlert.classList.add('hidden');
      } else {
        dom.windowCollisionAlert.textContent = `⚠ ${hits.length} ${hits.length === 1 ? 'item sobre o visor' : 'itens sobre o visor'}`;
        dom.windowCollisionAlert.classList.remove('hidden');
        dom.windowCollisionAlert.dataset.firstHitId = hits[0].id;
      }
    }

    function recomputeDielineAndRefresh(refreshLeft) {
      dieline = Dieline.computeDieline(state.boxConfig);
      updateSummaryBar();
      updateUndoRedoButtons();
      updateWindowCollisionAlert();
      renderCanvas2D();
      renderRightPanel();
      if (refreshLeft) renderLeftPanel();
      if (state.ui.activeMode === '3d') render3DView();
      if (state.ui.activeMode === 'sheets') renderSheetsView();
      scheduleAutoSave();
    }

    function updateSummaryBar() {
      const c = state.boxConfig;
      const wStr = (c.width / 10).toFixed(1).replace('.', ',');
      const hStr = (c.height / 10).toFixed(1).replace('.', ',');
      const dStr = (c.depth / 10).toFixed(1).replace('.', ',');
      const txt = `${wStr} × ${hStr} × ${dStr} cm • ${dieline.modeLabel}`;
      if (dom.summaryPill) dom.summaryPill.textContent = txt;
      if (dom.btnOpenExportLabel) dom.btnOpenExportLabel.textContent = `Exportar PDF ${c.paperSize || 'A4'}`;
      if (dom.preview3dDims) dom.preview3dDims.textContent = `Tamanho real: ${wStr} × ${hStr} × ${dStr} cm`;
      if (dom.sheetsHeaderInfo) {
        dom.sheetsHeaderInfo.textContent = `${dieline.totalSheetCount} folha${dieline.totalSheetCount > 1 ? 's' : ''} ${c.paperSize || 'A4'} • Escala 1:1 (${wStr} × ${hStr} × ${dStr} cm)`;
      }
      if (dom.projectNameInput && dom.projectNameInput.value !== state.projectName) {
        dom.projectNameInput.value = state.projectName;
      }
    }

    function findContainingPanelId(mmX, mmY, dl) {
      const list = (dl || dieline).master.panelList;
      for (const p of list) {
        if (mmX >= p.x && mmX <= p.x + p.w && mmY >= p.y && mmY <= p.y + p.h) {
          return p.id;
        }
      }
      let best = 'front';
      let bestDist = Infinity;
      list.forEach((p) => {
        const dist = Math.hypot(mmX - (p.x + p.w / 2), mmY - (p.y + p.h / 2));
        if (dist < bestDist) {
          bestDist = dist;
          best = p.id;
        }
      });
      return best;
    }

    // ------------------- Canvas 2D & Câmera -------------------
    function getWorkspaceBgColor() {
      const cs = getComputedStyle(document.documentElement);
      const val = cs.getPropertyValue('--background').trim();
      return val || '#e9eef4';
    }

    function fitViewToRect(rectX, rectY, rectW, rectH, paddingPx) {
      if (!dom.canvasViewport) return;
      const vw = dom.canvasViewport.clientWidth || 800;
      const vh = dom.canvasViewport.clientHeight || 600;
      const pad = paddingPx ?? 36;
      const scaleX = (vw - pad * 2) / rectW;
      const scaleY = (vh - pad * 2) / rectH;
      view.pxPerMm = Math.max(0.2, Math.min(12, Math.min(scaleX, scaleY)));
      const cx = rectX + rectW / 2;
      const cy = rectY + rectH / 2;
      view.panX = vw / 2 - cx * view.pxPerMm;
      view.panY = vh / 2 - cy * view.pxPerMm;
      view.initialized = true;
      updateZoomLabel();
    }

    function focusPanel(panelId) {
      state.ui.focusedPanel = panelId;
      document.querySelectorAll('#focusPills .fb-pill-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.focus === panelId);
      });
      if (panelId === 'all') {
        fitViewToRect(0, 0, dieline.master.width, dieline.master.height, 26);
      } else {
        const p = dieline.master.panels[panelId];
        if (p) fitViewToRect(p.x - 10, p.y - 10, p.w + 20, p.h + 20, 32);
      }
      renderCanvas2D();
    }

    function updateZoomLabel() {
      if (!dom.zoomLabel) return;
      const pct = Math.round((view.pxPerMm / 3.78) * 100);
      dom.zoomLabel.textContent = `${pct}%`;
    }

    function zoomAtScreenPoint(factor, screenX, screenY) {
      const oldScale = view.pxPerMm;
      const newScale = Math.max(0.2, Math.min(18, oldScale * factor));
      const mmX = (screenX - view.panX) / oldScale;
      const mmY = (screenY - view.panY) / oldScale;
      view.pxPerMm = newScale;
      view.panX = screenX - mmX * newScale;
      view.panY = screenY - mmY * newScale;
      updateZoomLabel();
      renderCanvas2D();
    }

    function renderCanvas2D() {
      const canvas = dom.editorCanvas;
      const vp = dom.canvasViewport;
      if (!canvas || !vp) return;
      const vw = vp.clientWidth;
      const vh = vp.clientHeight;
      if (vw < 10 || vh < 10) return;

      if (!view.initialized) {
        fitViewToRect(0, 0, dieline.master.width, dieline.master.height, 26);
      }

      const dpr = window.devicePixelRatio || 1;
      const targetW = Math.round(vw * dpr);
      const targetH = Math.round(vh * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const wsBg = getWorkspaceBgColor();
      ctx.fillStyle = wsBg;
      ctx.fillRect(0, 0, vw, vh);

      ctx.save();
      ctx.translate(view.panX, view.panY);
      Renderer.renderMasterArtwork(ctx, state, dieline, view.pxPerMm, {
        forEditor: true,
        workspaceBg: wsBg,
        focusedPanel: state.ui.focusedPanel,
        selectedIds: state.ui.selectedIds,
        marqueeBox: interact.marqueeBox,
        snapLines: interact.snapLines,
        onAssetLoad: () => renderCanvas2D(),
      });
      ctx.restore();

      drawViewportRulers(ctx, vw, vh);
      ctx.restore();
    }

    function drawViewportRulers(ctx, vw, vh) {
      const rSize = 18;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.84)';
      ctx.fillRect(0, 0, vw, rSize);
      ctx.fillRect(0, 0, rSize, vh);
      ctx.strokeStyle = 'rgba(148,163,184,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, rSize);
      ctx.lineTo(vw, rSize);
      ctx.moveTo(rSize, 0);
      ctx.lineTo(rSize, vh);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.font = '600 9px monospace';
      const stepMm = view.pxPerMm > 4 ? 10 : view.pxPerMm > 1.8 ? 20 : view.pxPerMm > 0.7 ? 50 : 100;
      const startMmX = Math.floor(-view.panX / view.pxPerMm / stepMm) * stepMm;
      const endMmX = Math.ceil((vw - view.panX) / view.pxPerMm);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      for (let m = startMmX; m <= endMmX; m += stepMm) {
        const sx = view.panX + m * view.pxPerMm;
        if (sx < rSize || sx > vw) continue;
        ctx.beginPath();
        ctx.moveTo(sx, rSize - 5);
        ctx.lineTo(sx, rSize);
        ctx.stroke();
        const label = state.unit === 'mm' ? `${m}` : `${(m / 10).toFixed(0)}cm`;
        ctx.fillText(label, sx + 2, 2);
      }

      const startMmY = Math.floor(-view.panY / view.pxPerMm / stepMm) * stepMm;
      const endMmY = Math.ceil((vh - view.panY) / view.pxPerMm);
      for (let m = startMmY; m <= endMmY; m += stepMm) {
        const sy = view.panY + m * view.pxPerMm;
        if (sy < rSize || sy > vh) continue;
        ctx.beginPath();
        ctx.moveTo(rSize - 5, sy);
        ctx.lineTo(rSize, sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // ------------------- Hit-testing & Transformações -------------------
    function screenToMm(clientX, clientY) {
      const rect = dom.editorCanvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        sx,
        sy,
        x: (sx - view.panX) / view.pxPerMm,
        y: (sy - view.panY) / view.pxPerMm,
      };
    }

    function toObjLocal(obj, mmX, mmY) {
      const cx = obj.x + obj.w / 2;
      const cy = obj.y + obj.h / 2;
      const dx = mmX - cx;
      const dy = mmY - cy;
      const rad = -((obj.rotation || 0) * Math.PI) / 180;
      return {
        lx: dx * Math.cos(rad) - dy * Math.sin(rad),
        ly: dx * Math.sin(rad) + dy * Math.cos(rad),
      };
    }

    function hitTestHandle(obj, mmX, mmY) {
      if (!obj || obj.locked) return null;
      const { lx, ly } = toObjLocal(obj, mmX, mmY);
      const hw = obj.w / 2;
      const hh = obj.h / 2;
      const tol = 7 / view.pxPerMm;
      const rotY = -hh - 22 / view.pxPerMm;
      if (Math.hypot(lx, ly - rotY) <= tol * 1.25) return 'rotate';

      const handles = [
        ['nw', -hw, -hh], ['n', 0, -hh], ['ne', hw, -hh],
        ['e', hw, 0], ['se', hw, hh], ['s', 0, hh],
        ['sw', -hw, hh], ['w', -hw, 0],
      ];
      for (const [name, hx, hy] of handles) {
        if (Math.abs(lx - hx) <= tol && Math.abs(ly - hy) <= tol) return name;
      }
      return null;
    }

    function hitTestObject(mmX, mmY) {
      for (let i = state.objects.length - 1; i >= 0; i--) {
        const obj = state.objects[i];
        if (obj.visible === false) continue;
        const { lx, ly } = toObjLocal(obj, mmX, mmY);
        const pad = 2 / view.pxPerMm;
        if (Math.abs(lx) <= obj.w / 2 + pad && Math.abs(ly) <= obj.h / 2 + pad) {
          return obj;
        }
      }
      return null;
    }

    function computeSnap(movingObj, rawX, rawY) {
      if (!state.guides.snapEnabled) return { x: rawX, y: rawY, lines: [] };
      const tol = Math.max(2.0, dieline.config.width * 0.015);
      const lines = [];
      let x = rawX;
      let y = rawY;
      const targetsX = [];
      const targetsY = [];

      dieline.master.panelList.forEach((p) => {
        targetsX.push(p.x, p.x + p.w / 2, p.x + p.w);
        targetsY.push(p.y, p.y + p.h / 2, p.y + p.h);
      });

      const objXs = [
        { offset: 0, val: rawX },
        { offset: movingObj.w / 2, val: rawX + movingObj.w / 2 },
        { offset: movingObj.w, val: rawX + movingObj.w },
      ];
      let bestDx = tol + 0.01;
      let snapPosX = null;
      objXs.forEach((ox) => {
        targetsX.forEach((tx) => {
          const d = Math.abs(ox.val - tx);
          if (d < bestDx) { bestDx = d; x = tx - ox.offset; snapPosX = tx; }
        });
      });
      if (snapPosX !== null) lines.push({ axis: 'x', pos: snapPosX });

      const objYs = [
        { offset: 0, val: rawY },
        { offset: movingObj.h / 2, val: rawY + movingObj.h / 2 },
        { offset: movingObj.h, val: rawY + movingObj.h },
      ];
      let bestDy = tol + 0.01;
      let snapPosY = null;
      objYs.forEach((oy) => {
        targetsY.forEach((ty) => {
          const d = Math.abs(oy.val - ty);
          if (d < bestDy) { bestDy = d; y = ty - oy.offset; snapPosY = ty; }
        });
      });
      if (snapPosY !== null) lines.push({ axis: 'y', pos: snapPosY });

      return { x: Dieline.round1(x), y: Dieline.round1(y), lines };
    }

    function startInlineTextEdit(obj) {
      if (!obj || obj.type !== 'text' || obj.locked) return;
      finishInlineTextEdit(true);

      const ta = document.createElement('textarea');
      ta.className = 'fb-inline-textarea';
      ta.style.left = `${view.panX + obj.x * view.pxPerMm}px`;
      ta.style.top = `${view.panY + obj.y * view.pxPerMm}px`;
      ta.style.width = `${Math.max(80, obj.w * view.pxPerMm)}px`;
      ta.style.height = `${Math.max(34, obj.h * view.pxPerMm)}px`;
      ta.style.fontFamily = obj.fontFamily || 'sans-serif';
      ta.style.fontSize = `${Math.max(11, (obj.fontSizeMm || 6) * view.pxPerMm)}px`;
      ta.style.fontWeight = obj.fontWeight || 'bold';
      ta.value = obj.text || '';

      inlineEditorEl = { el: ta, objId: obj.id, original: obj.text };
      dom.canvasViewport.appendChild(ta);
      ta.focus();
      ta.select();

      ta.addEventListener('blur', () => finishInlineTextEdit(true));
      ta.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') { ev.preventDefault(); finishInlineTextEdit(false); }
        else if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); finishInlineTextEdit(true); }
      });
    }

    function finishInlineTextEdit(commit) {
      if (!inlineEditorEl) return;
      const { el, objId, original } = inlineEditorEl;
      inlineEditorEl = null;
      const val = el.value;
      if (el.parentNode) el.parentNode.removeChild(el);
      const obj = state.objects.find((o) => o.id === objId);
      if (obj && commit && val !== original) {
        pushHistory();
        obj.text = val;
        obj.name = val.split('\n')[0].slice(0, 26) || 'Texto';
        renderCanvas2D();
        renderRightPanel();
        if (state.ui.activeTab === 'layers') renderLeftPanel();
        scheduleAutoSave();
      }
    }

    function setupCanvasEvents() {
      const canvas = dom.editorCanvas;
      if (!canvas) return;
      let spaceDown = false;

      window.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
          spaceDown = true;
          canvas.style.cursor = 'grab';
        }
        if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA' || document.activeElement.tagName === 'SELECT') {
          return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) redo();
          else undo();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          redo();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
          e.preventDefault();
          duplicateSelected();
        } else if (e.key === 'Delete' || e.key === 'Backspace') {
          if (state.ui.selectedIds.length > 0) { e.preventDefault(); deleteSelected(); }
        } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          if (state.ui.selectedIds.length > 0) {
            e.preventDefault();
            const step = e.shiftKey ? 2.5 : 0.5;
            const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
            const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
            pushHistory();
            getSelectedObjects().forEach((o) => {
              if (o.locked) return;
              o.x = Dieline.round1(o.x + dx);
              o.y = Dieline.round1(o.y + dy);
              o.panelId = findContainingPanelId(o.x + o.w / 2, o.y + o.h / 2);
            });
            updateWindowCollisionAlert();
            renderCanvas2D();
            renderRightPanel();
            scheduleAutoSave();
          }
        }
      });

      window.addEventListener('keyup', (e) => {
        if (e.code === 'Space') { spaceDown = false; canvas.style.cursor = 'default'; }
      });

      canvas.addEventListener('pointerdown', (e) => {
        finishInlineTextEdit(true);
        const pt = screenToMm(e.clientX, e.clientY);

        if (e.button === 1 || spaceDown) {
          interact.mode = 'pan';
          interact.startMouse = { x: e.clientX, y: e.clientY };
          interact.startPan = { x: view.panX, y: view.panY };
          canvas.setPointerCapture(e.pointerId);
          canvas.style.cursor = 'grabbing';
          return;
        }

        const selected = getSelectedObjects();
        if (selected.length === 1) {
          const handle = hitTestHandle(selected[0], pt.x, pt.y);
          if (handle) {
            interact.mode = handle === 'rotate' ? 'rotate' : 'resize';
            interact.handle = handle;
            interact.startMouse = pt;
            interact.startObjs = [deepClone(selected[0])];
            interact.changed = false;
            canvas.setPointerCapture(e.pointerId);
            return;
          }
        }

        const hit = hitTestObject(pt.x, pt.y);
        if (hit) {
          if (e.shiftKey) {
            if (state.ui.selectedIds.includes(hit.id)) state.ui.selectedIds = state.ui.selectedIds.filter((id) => id !== hit.id);
            else state.ui.selectedIds = [...state.ui.selectedIds, hit.id];
          } else if (!state.ui.selectedIds.includes(hit.id)) {
            state.ui.selectedIds = [hit.id];
          }
          const selNow = getSelectedObjects().filter((o) => !o.locked);
          if (selNow.length > 0 && !hit.locked) {
            interact.mode = 'drag';
            interact.startMouse = pt;
            interact.startObjs = selNow.map((o) => deepClone(o));
            interact.changed = false;
            canvas.setPointerCapture(e.pointerId);
          }
          renderCanvas2D();
          renderRightPanel();
          if (state.ui.activeTab === 'layers') renderLeftPanel();
          return;
        }

        if (!e.shiftKey) state.ui.selectedIds = [];
        interact.mode = 'marquee';
        interact.startMouse = pt;
        interact.marqueeBox = { x: pt.x, y: pt.y, w: 0, h: 0 };
        canvas.setPointerCapture(e.pointerId);
        renderCanvas2D();
        renderRightPanel();
        if (state.ui.activeTab === 'layers') renderLeftPanel();
      });

      canvas.addEventListener('pointermove', (e) => {
        if (!interact.mode) {
          const pt = screenToMm(e.clientX, e.clientY);
          const sel = getSelectedObjects();
          if (sel.length === 1) {
            const h = hitTestHandle(sel[0], pt.x, pt.y);
            if (h === 'rotate') { canvas.style.cursor = 'grab'; return; }
            if (h) { canvas.style.cursor = 'nwse-resize'; return; }
          }
          const hit = hitTestObject(pt.x, pt.y);
          canvas.style.cursor = hit ? 'move' : spaceDown ? 'grab' : 'default';
          return;
        }

        if (interact.mode === 'pan') {
          view.panX = interact.startPan.x + (e.clientX - interact.startMouse.x);
          view.panY = interact.startPan.y + (e.clientY - interact.startMouse.y);
          renderCanvas2D();
          return;
        }

        const pt = screenToMm(e.clientX, e.clientY);

        if (interact.mode === 'drag') {
          const dx = pt.x - interact.startMouse.x;
          const dy = pt.y - interact.startMouse.y;
          if (!interact.changed && (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2)) {
            pushHistory();
            interact.changed = true;
          }
          interact.snapLines = [];
          if (interact.startObjs.length === 1) {
            const base = interact.startObjs[0];
            const obj = state.objects.find((o) => o.id === base.id);
            if (obj) {
              const snapped = computeSnap(base, base.x + dx, base.y + dy);
              obj.x = snapped.x;
              obj.y = snapped.y;
              obj.panelId = findContainingPanelId(obj.x + obj.w / 2, obj.y + obj.h / 2);
              interact.snapLines = snapped.lines;
            }
          } else {
            interact.startObjs.forEach((base) => {
              const obj = state.objects.find((o) => o.id === base.id);
              if (obj) {
                obj.x = Dieline.round1(base.x + dx);
                obj.y = Dieline.round1(base.y + dy);
                obj.panelId = findContainingPanelId(obj.x + obj.w / 2, obj.y + obj.h / 2);
              }
            });
          }
          renderCanvas2D();
        } else if (interact.mode === 'resize') {
          const base = interact.startObjs[0];
          const obj = state.objects.find((o) => o.id === base.id);
          if (!obj) return;
          if (!interact.changed) { pushHistory(); interact.changed = true; }
          const h = interact.handle;
          const dx = pt.x - interact.startMouse.x;
          const dy = pt.y - interact.startMouse.y;
          let nx = base.x, ny = base.y, nw = base.w, nh = base.h;
          const minSize = 4;

          if (h.includes('e')) nw = Math.max(minSize, base.w + dx);
          if (h.includes('s')) nh = Math.max(minSize, base.h + dy);
          if (h.includes('w')) { const newW = Math.max(minSize, base.w - dx); nx = base.x + (base.w - newW); nw = newW; }
          if (h.includes('n')) { const newH = Math.max(minSize, base.h - dy); ny = base.y + (base.h - newH); nh = newH; }
          if (e.shiftKey && base.h > 0) {
            const aspect = base.w / base.h;
            if (h === 'n' || h === 's') nw = nh * aspect;
            else nh = nw / aspect;
          }
          obj.x = Dieline.round1(nx); obj.y = Dieline.round1(ny);
          obj.w = Dieline.round1(nw); obj.h = Dieline.round1(nh);
          renderCanvas2D();
        } else if (interact.mode === 'rotate') {
          const base = interact.startObjs[0];
          const obj = state.objects.find((o) => o.id === base.id);
          if (!obj) return;
          if (!interact.changed) { pushHistory(); interact.changed = true; }
          const cx = base.x + base.w / 2;
          const cy = base.y + base.h / 2;
          let deg = (Math.atan2(pt.y - cy, pt.x - cx) * 180) / Math.PI + 90;
          if (e.shiftKey) deg = Math.round(deg / 15) * 15;
          obj.rotation = Math.round(deg);
          renderCanvas2D();
        } else if (interact.mode === 'marquee') {
          interact.marqueeBox = {
            x: Math.min(interact.startMouse.x, pt.x),
            y: Math.min(interact.startMouse.y, pt.y),
            w: Math.abs(pt.x - interact.startMouse.x),
            h: Math.abs(pt.y - interact.startMouse.y),
          };
          renderCanvas2D();
        }
      });

      canvas.addEventListener('pointerup', (e) => {
        if (interact.mode === 'marquee' && interact.marqueeBox) {
          const mb = interact.marqueeBox;
          if (mb.w > 2 || mb.h > 2) {
            state.ui.selectedIds = state.objects
              .filter((o) => o.visible !== false && o.x + o.w >= mb.x && o.x <= mb.x + mb.w && o.y + o.h >= mb.y && o.y <= mb.y + mb.h)
              .map((o) => o.id);
          }
        }
        const didChange = interact.changed;
        interact.mode = null; interact.handle = null; interact.marqueeBox = null; interact.snapLines = []; interact.changed = false;
        canvas.style.cursor = spaceDown ? 'grab' : 'default';
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
        updateWindowCollisionAlert();
        renderCanvas2D();
        if (didChange || state.ui.selectedIds.length > 0) {
          renderRightPanel();
          if (didChange) scheduleAutoSave();
        }
      });

      canvas.addEventListener('dblclick', (e) => {
        const pt = screenToMm(e.clientX, e.clientY);
        const hit = hitTestObject(pt.x, pt.y);
        if (hit && hit.type === 'text') {
          state.ui.selectedIds = [hit.id];
          startInlineTextEdit(hit);
        }
      });

      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        zoomAtScreenPoint(factor, e.clientX - rect.left, e.clientY - rect.top);
      }, { passive: false });

      canvas.addEventListener('dragover', (e) => { e.preventDefault(); });
      canvas.addEventListener('drop', (e) => {
        e.preventDefault();
        if (e.dataTransfer && e.dataTransfer.files) {
          const pt = screenToMm(e.clientX, e.clientY);
          handleImageFiles(e.dataTransfer.files, pt.x, pt.y);
        }
      });

      window.addEventListener('paste', (e) => {
        if (!e.clipboardData || !e.clipboardData.items) return;
        const files = [];
        for (const item of e.clipboardData.items) {
          if (item.type && item.type.startsWith('image/')) {
            const f = item.getAsFile();
            if (f) files.push(f);
          }
        }
        if (files.length > 0) { e.preventDefault(); handleImageFiles(files); }
      });
    }

    // ------------------- Operações de Objetos & Remoção de Fundo -------------------
    function getSelectedObjects() {
      return state.objects.filter((o) => state.ui.selectedIds.includes(o.id));
    }

    function getTargetPanelForInsert() {
      const fid = state.ui.focusedPanel;
      return fid && fid !== 'all' ? dieline.master.panels[fid] : dieline.master.panels.front;
    }

    function findSafeInsertPos(panel, w, h) {
      let x = panel.x + (panel.w - w) / 2;
      let y = panel.y + (panel.h - h) / 2;
      const win = dieline.master.window;
      if (!win) return { x: Dieline.round1(x), y: Dieline.round1(y) };

      if (panel.id === 'front') {
        const topSpace = win.y - panel.y;
        const botSpace = (panel.y + panel.h) - (win.y + win.h);
        if (botSpace >= h + 2) y = win.y + win.h + (botSpace - h) / 2;
        else if (topSpace >= h + 2) y = panel.y + (topSpace - h) / 2;
        else y = Math.min(panel.y + panel.h - h - 2, win.y + win.h + 1);
      } else if (panel.id === 'right' && win.type === 'wrap') {
        const rightSpace = panel.w - win.sideW;
        if (rightSpace >= w + 2) x = panel.x + win.sideW + (rightSpace - w) / 2;
        else {
          const topSpace = win.y - panel.y;
          const botSpace = (panel.y + panel.h) - (win.y + win.h);
          if (topSpace >= h + 2) y = panel.y + (topSpace - h) / 2;
          else if (botSpace >= h + 2) y = win.y + win.h + (botSpace - h) / 2;
        }
      }
      return { x: Dieline.round1(x), y: Dieline.round1(y) };
    }

    function addObject(obj) {
      pushHistory();
      state.objects.push(obj);
      state.ui.selectedIds = [obj.id];
      if (state.ui.activeMode !== 'editor') switchMode('editor');
      updateWindowCollisionAlert();
      renderCanvas2D();
      renderRightPanel();
      if (state.ui.activeTab === 'layers') renderLeftPanel();
      scheduleAutoSave();
    }

    function duplicateSelected() {
      const sel = getSelectedObjects();
      if (sel.length === 0) return;
      pushHistory();
      const newIds = [];
      sel.forEach((o) => {
        const clone = deepClone(o);
        clone.id = Templates.makeId('el');
        clone.x = Dieline.round1(clone.x + 5);
        clone.y = Dieline.round1(clone.y + 5);
        clone.name = `${clone.name} (cópia)`;
        state.objects.push(clone);
        newIds.push(clone.id);
      });
      state.ui.selectedIds = newIds;
      updateWindowCollisionAlert();
      renderCanvas2D();
      renderRightPanel();
      if (state.ui.activeTab === 'layers') renderLeftPanel();
      scheduleAutoSave();
      showToast('Elemento duplicado');
    }

    function deleteSelected() {
      if (state.ui.selectedIds.length === 0) return;
      pushHistory();
      state.objects = state.objects.filter((o) => !state.ui.selectedIds.includes(o.id));
      state.ui.selectedIds = [];
      updateWindowCollisionAlert();
      renderCanvas2D();
      renderRightPanel();
      if (state.ui.activeTab === 'layers') renderLeftPanel();
      scheduleAutoSave();
      showToast('Elemento removido');
    }

    function insertImageDataUrl(dataUrl, label, dropX, dropY) {
      const targetPanel = dropX !== undefined
        ? dieline.master.panels[findContainingPanelId(dropX, dropY)]
        : getTargetPanelForInsert();
      const img = new Image();
      img.onload = () => {
        const aspect = (img.naturalWidth || 100) / (img.naturalHeight || 100);
        const maxW = Math.min(targetPanel.w * 0.68, Math.max(60, targetPanel.w * 0.55));
        let w = maxW;
        let h = w / aspect;
        if (h > targetPanel.h * 0.68) { h = targetPanel.h * 0.68; w = h * aspect; }
        const safePos = findSafeInsertPos(targetPanel, w, h);
        const cx = dropX !== undefined ? dropX - w / 2 : safePos.x;
        const cy = dropY !== undefined ? dropY - h / 2 : safePos.y;

        addObject({
          id: Templates.makeId('img'),
          type: 'image',
          panelId: targetPanel.id,
          name: label || 'Figura',
          src: dataUrl,
          processedDataUrl: null,
          bgRemoveMode: 'magic',
          bgRemoveTolerance: 34,
          bgRemoveColor: 'auto',
          stickerOutlineWidthMm: 0,
          stickerOutlineColor: '#ffffff',
          frameBorderWidthMm: 0,
          frameBorderColor: '#0f172a',
          shadowColor: '',
          shadowBlur: 0,
          x: Dieline.round1(cx),
          y: Dieline.round1(cy),
          w: Dieline.round1(w),
          h: Dieline.round1(h),
          rotation: 0,
          opacity: 1,
          locked: false,
          visible: true,
          flipH: false,
          flipV: false,
          mask: 'rect',
          radiusMm: 4,
          fit: 'contain',
          brightness: 100,
          contrast: 100,
          saturate: 100,
        });
        showToast('Figura adicionada à caixa!');
      };
      img.src = dataUrl;
    }

    function handleImageFiles(fileList, dropX, dropY) {
      const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
      if (files.length === 0) return;
      files.forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => insertImageDataUrl(reader.result, file.name.replace(/\.[^.]+$/, '') || 'Figura', dropX, dropY);
        reader.readAsDataURL(file);
      });
    }

    function hexToRgb(hex) {
      const h = String(hex || '#ffffff').replace('#', '');
      if (h.length !== 6) return [255, 255, 255];
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }

    function removeImageBackground(obj, mode, tolerance, targetColorHex) {
      if (!obj || obj.type !== 'image' || !obj.src) return;
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        const W = img.naturalWidth || img.width;
        const H = img.naturalHeight || img.height;
        c.width = W;
        c.height = H;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, W, H);
        const d = imgData.data;

        if (mode === 'magic') {
          // Determinar cor de referência pelos 4 cantos se 'auto'
          let tr, tg, tb;
          if (!targetColorHex || targetColorHex === 'auto') {
            const corners = [0, (W - 1) * 4, ((H - 1) * W) * 4, ((H - 1) * W + (W - 1)) * 4];
            let sr = 0, sg = 0, sb = 0, cnt = 0;
            corners.forEach((idx) => {
              if (d[idx + 3] > 20) { sr += d[idx]; sg += d[idx + 1]; sb += d[idx + 2]; cnt++; }
            });
            if (cnt > 0) { tr = sr / cnt; tg = sg / cnt; tb = sb / cnt; }
            else { tr = 255; tg = 255; tb = 255; }
          } else {
            [tr, tg, tb] = hexToRgb(targetColorHex);
          }

          const distMax = tolerance * 2.6;
          const distSoft = distMax + 26;
          const visited = new Uint8Array(W * H);
          const removed = new Uint8Array(W * H);
          const stack = new Int32Array(W * H);
          let sp = 0;

          const pushSeed = (x, y) => {
            const p = y * W + x;
            if (visited[p]) return;
            const i = p * 4;
            if (d[i + 3] <= 10) { visited[p] = 1; removed[p] = 1; stack[sp++] = p; return; }
            const dist = Math.hypot(d[i] - tr, d[i + 1] - tg, d[i + 2] - tb);
            if (dist <= distMax) {
              visited[p] = 1;
              removed[p] = 1;
              d[i + 3] = 0;
              stack[sp++] = p;
            }
          };

          for (let x = 0; x < W; x++) { pushSeed(x, 0); pushSeed(x, H - 1); }
          for (let y = 0; y < H; y++) { pushSeed(0, y); pushSeed(W - 1, y); }

          while (sp > 0) {
            const p = stack[--sp];
            const px = p % W;
            const py = (p / W) | 0;
            const neighbors = [
              px > 0 ? p - 1 : -1,
              px < W - 1 ? p + 1 : -1,
              py > 0 ? p - W : -1,
              py < H - 1 ? p + W : -1,
            ];
            for (let k = 0; k < 4; k++) {
              const np = neighbors[k];
              if (np < 0 || visited[np]) continue;
              visited[np] = 1;
              const ni = np * 4;
              if (d[ni + 3] <= 10) { removed[np] = 1; stack[sp++] = np; continue; }
              const dist = Math.hypot(d[ni] - tr, d[ni + 1] - tg, d[ni + 2] - tb);
              if (dist <= distMax) {
                removed[np] = 1;
                d[ni + 3] = 0;
                stack[sp++] = np;
              } else if (dist <= distSoft) {
                const factor = (dist - distMax) / (distSoft - distMax);
                d[ni + 3] = Math.round(d[ni + 3] * factor);
              }
            }
          }
        } else {
          // Remoção global de branco
          const threshold = 255 - tolerance * 1.45;
          const soft = 22;
          for (let i = 0; i < d.length; i += 4) {
            const minC = Math.min(d[i], d[i + 1], d[i + 2]);
            const sat = Math.max(d[i], d[i + 1], d[i + 2]) - minC;
            if (minC >= threshold && sat < 35) d[i + 3] = 0;
            else if (minC >= threshold - soft && sat < 45) {
              const alphaFactor = 1 - (minC - (threshold - soft)) / soft;
              d[i + 3] = Math.round(d[i + 3] * Math.max(0, Math.min(1, alphaFactor)));
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
        pushHistory();
        obj.processedDataUrl = c.toDataURL('image/png');
        obj.bgRemoveMode = mode;
        obj.bgRemoveTolerance = tolerance;
        renderCanvas2D();
        renderRightPanel();
        scheduleAutoSave();
        showToast(mode === 'magic' ? 'Fundo externo removido (Varinha Mágica)!' : 'Fundo branco removido!');
      };
      img.src = obj.src;
    }

    // ------------------- Painel Esquerdo (8 Abas) -------------------
    function renderLeftPanel() {
      const tab = state.ui.activeTab;
      document.querySelectorAll('.fb-rail-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
      });

      const titles = {
        box: 'Tamanho, Papel & Berço',
        templates: 'Modelos & Meus Modelos',
        bg: 'Fundo & Padrões',
        text: 'Textos, Efeitos & Fontes',
        elements: 'Figuras, Stickers & QR',
        ai: 'Assistente IA (Gemini)',
        layers: 'Camadas da Arte',
        guides: 'Corte, BOPP & Montagem',
      };
      dom.leftPanelTitle.textContent = titles[tab] || 'Ferramentas';
      const el = dom.leftPanelContent;
      const u = state.unit;
      const c = state.boxConfig;

      if (tab === 'box') {
        const toDisp = (mm) => u === 'mm' ? Math.round(mm) : Number((mm / 10).toFixed(1));
        const step = u === 'mm' ? '1' : '0.1';

        el.innerHTML = `
          <div class="fb-section space-y-2">
            <div class="flex items-center justify-between">
              <span class="fb-section-title !mb-0">Papel de Impressão</span>
              <div class="inline-flex rounded-md border border-[var(--border,#cbd5e1)] overflow-hidden text-[11px]">
                <button type="button" data-unit="cm" class="fb-unit-btn ${u === 'cm' ? 'active' : ''}">cm</button>
                <button type="button" data-unit="mm" class="fb-unit-btn ${u === 'mm' ? 'active' : ''}">mm</button>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button" data-paper="A4" class="fb-btn !py-1.5 text-[11px] ${c.paperSize === 'A4' ? 'fb-btn-primary' : ''}">A4 (21×29,7)</button>
              <button type="button" data-paper="A3" class="fb-btn !py-1.5 text-[11px] ${c.paperSize === 'A3' ? 'fb-btn-primary' : ''}">A3 (29,7×42)</button>
            </div>
          </div>

          <div class="fb-section">
            <div class="fb-section-title">Tamanhos Prontos</div>
            <div class="space-y-1.5">
              ${Object.values(Dieline.BOX_PRESETS).map((p) => `
                <button type="button" data-preset="${p.id}" class="fb-preset-btn text-xs ${state.presetId === p.id ? 'active' : ''}">
                  <div class="flex items-center justify-between font-bold">
                    <span>${escapeHtml(p.name)}</span>
                    <span class="text-[10px] px-1.5 py-0.5 rounded bg-[var(--background,#f1f5f9)] border border-[var(--border,#e2e8f0)]">${escapeHtml(p.badge)}</span>
                  </div>
                  <div class="text-[11px] text-[var(--muted-foreground,#64748b)] mt-0.5">${escapeHtml(p.desc)}</div>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="fb-section space-y-2.5">
            <div class="fb-section-title">Medidas Livres (${u}) — até 70×90 cm</div>
            <div class="grid grid-cols-3 gap-2">
              <div>
                <label class="fb-label">Largura (W)</label>
                <input id="inpBoxW" type="number" step="${step}" min="${toDisp(40)}" max="${toDisp(700)}" value="${toDisp(c.width)}" class="fb-input font-mono" />
              </div>
              <div>
                <label class="fb-label">Altura (H)</label>
                <input id="inpBoxH" type="number" step="${step}" min="${toDisp(50)}" max="${toDisp(900)}" value="${toDisp(c.height)}" class="fb-input font-mono" />
              </div>
              <div>
                <label class="fb-label">Profund. (D)</label>
                <input id="inpBoxD" type="number" step="${step}" min="${toDisp(30)}" max="${toDisp(500)}" value="${toDisp(c.depth)}" class="fb-input font-mono" />
              </div>
            </div>
            <div class="p-2.5 rounded-lg bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] text-[11px] space-y-1">
              <div class="flex justify-between font-bold">
                <span>Paginação ${c.paperSize}:</span>
                <span class="text-[var(--primary,#2563eb)]">${escapeHtml(dieline.modeLabel)}</span>
              </div>
              <div class="text-[var(--muted-foreground,#64748b)]">
                Total: <strong>${dieline.totalSheetCount} folhas</strong>${dieline.isMosaic ? ' (com emenda automática de 12mm e cruzetas ⊕)' : ''}.
              </div>
            </div>
          </div>

          <div class="fb-section space-y-2.5">
            <div class="fb-section-title">Berço Interno (Suporte do Boneco)</div>
            <label class="flex items-center justify-between p-2 rounded-lg bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] cursor-pointer text-xs">
              <span>Gerar Molde do Berço</span>
              <input id="chkInsertEnabled" type="checkbox" ${c.insertEnabled ? 'checked' : ''} class="accent-[var(--primary,#2563eb)]" />
            </label>
            ${c.insertEnabled ? `
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="fb-label">Altura Pés (mm)</label>
                  <input id="inpInsertStand" type="number" min="10" max="80" value="${c.insertStandMm}" class="fb-input font-mono" />
                </div>
                <div>
                  <label class="fb-label">Furo Base Ø (mm)</label>
                  <input id="inpInsertHole" type="number" min="0" max="${Math.floor(Math.min(c.width, c.depth) - 14)}" value="${c.insertHoleDiaMm}" class="fb-input font-mono" title="0 = plataforma lisa sem furo" />
                </div>
              </div>
            ` : ''}
          </div>

          <div class="fb-section space-y-2.5">
            <div class="fb-section-title">Visor de Acetato</div>
            <div>
              <label class="fb-label">Tipo de Visor</label>
              <select id="selWinType" class="fb-select">
                <option value="wrap" ${c.windowType === 'wrap' ? 'selected' : ''}>Envolvente Clássico (Frente + Lat. Dir.)</option>
                <option value="front" ${c.windowType === 'front' ? 'selected' : ''}>Apenas Frontal</option>
                <option value="none" ${c.windowType === 'none' ? 'selected' : ''}>Sem Visor (Caixa Fechada)</option>
              </select>
            </div>
            ${c.windowType !== 'none' ? `
              <div>
                <label class="fb-label">Formato do Recorte</label>
                <select id="selWinStyle" class="fb-select">
                  <option value="funko_curve" ${c.windowStyle === 'funko_curve' ? 'selected' : ''}>Curva Clássica Funko</option>
                  <option value="rounded" ${c.windowStyle === 'rounded' ? 'selected' : ''}>Retangular Arredondado</option>
                </select>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div><label class="fb-label">Topo (${c.windowConfig.topPct}%)</label><input id="rngWinTop" type="range" min="14" max="40" value="${c.windowConfig.topPct}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
                <div><label class="fb-label">Base (${c.windowConfig.bottomPct}%)</label><input id="rngWinBot" type="range" min="10" max="32" value="${c.windowConfig.bottomPct}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
                <div><label class="fb-label">Esq. (${c.windowConfig.leftPct}%)</label><input id="rngWinLeft" type="range" min="6" max="24" value="${c.windowConfig.leftPct}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
                <div><label class="fb-label">${c.windowType === 'wrap' ? `Lat. Dir. (${c.windowConfig.sideDepthPct}%)` : `Dir. (${c.windowConfig.rightPct}%)`}</label><input id="rngWinSide" type="range" min="${c.windowType === 'wrap' ? 25 : 6}" max="${c.windowType === 'wrap' ? 75 : 24}" value="${c.windowType === 'wrap' ? c.windowConfig.sideDepthPct : c.windowConfig.rightPct}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
              </div>
              <div>
                <label class="fb-label">Margem de Cola do Acetato (${c.acetateMargin} mm)</label>
                <input id="rngAcetateMargin" type="range" min="6" max="20" value="${c.acetateMargin}" class="w-full accent-[var(--primary,#2563eb)]" />
              </div>
            ` : ''}
          </div>

          <div class="fb-section space-y-2">
            <div class="fb-section-title">Abas & Sangria (mm)</div>
            <div class="grid grid-cols-3 gap-2">
              <div><label class="fb-label">Aba Cola</label><input id="inpGlueTab" type="number" min="10" max="24" value="${c.glueTab}" class="fb-input font-mono" /></div>
              <div><label class="fb-label">Encaixe</label><input id="inpTuckTab" type="number" min="12" max="28" value="${c.tuckTab}" class="fb-input font-mono" /></div>
              <div><label class="fb-label">Sangria</label><input id="inpBleed" type="number" min="0" max="5" value="${c.bleed}" class="fb-input font-mono" /></div>
            </div>
          </div>
        `;

        el.querySelectorAll('[data-unit]').forEach((b) => {
          b.addEventListener('click', () => { state.unit = b.dataset.unit; renderLeftPanel(); renderRightPanel(); renderCanvas2D(); scheduleAutoSave(); });
        });
        el.querySelectorAll('[data-paper]').forEach((b) => {
          b.addEventListener('click', () => { updateBoxConfig({ paperSize: b.dataset.paper }, state.presetId); showToast(`Folha alterada para ${b.dataset.paper}`); });
        });
        el.querySelectorAll('[data-preset]').forEach((b) => {
          b.addEventListener('click', () => {
            const p = Dieline.BOX_PRESETS[b.dataset.preset];
            if (p) { updateBoxConfig(p, p.id); showToast(`Tamanho alterado para ${p.name}`); }
          });
        });

        const parseInputMm = (val) => state.unit === 'mm' ? Number(val) : Number(val) * 10;
        el.querySelector('#inpBoxW')?.addEventListener('change', (e) => updateBoxConfig({ width: parseInputMm(e.target.value) }));
        el.querySelector('#inpBoxH')?.addEventListener('change', (e) => updateBoxConfig({ height: parseInputMm(e.target.value) }));
        el.querySelector('#inpBoxD')?.addEventListener('change', (e) => updateBoxConfig({ depth: parseInputMm(e.target.value) }));
        el.querySelector('#chkInsertEnabled')?.addEventListener('change', (e) => updateBoxConfig({ insertEnabled: e.target.checked }, state.presetId));
        el.querySelector('#inpInsertStand')?.addEventListener('change', (e) => updateBoxConfig({ insertStandMm: Number(e.target.value) }, state.presetId));
        el.querySelector('#inpInsertHole')?.addEventListener('change', (e) => updateBoxConfig({ insertHoleDiaMm: Number(e.target.value) }, state.presetId));
        el.querySelector('#selWinType')?.addEventListener('change', (e) => updateBoxConfig({ windowType: e.target.value }, state.presetId));
        el.querySelector('#selWinStyle')?.addEventListener('change', (e) => updateBoxConfig({ windowStyle: e.target.value }, state.presetId));
        el.querySelector('#rngWinTop')?.addEventListener('input', (e) => updateBoxConfig({ windowConfig: { topPct: Number(e.target.value) } }, state.presetId, false));
        el.querySelector('#rngWinBot')?.addEventListener('input', (e) => updateBoxConfig({ windowConfig: { bottomPct: Number(e.target.value) } }, state.presetId, false));
        el.querySelector('#rngWinLeft')?.addEventListener('input', (e) => updateBoxConfig({ windowConfig: { leftPct: Number(e.target.value) } }, state.presetId, false));
        el.querySelector('#rngWinSide')?.addEventListener('input', (e) => {
          const val = Number(e.target.value);
          updateBoxConfig({ windowConfig: c.windowType === 'wrap' ? { sideDepthPct: val } : { rightPct: val } }, state.presetId, false);
        });
        el.querySelector('#rngAcetateMargin')?.addEventListener('input', (e) => updateBoxConfig({ acetateMargin: Number(e.target.value) }, state.presetId, false));
        el.querySelector('#inpGlueTab')?.addEventListener('change', (e) => updateBoxConfig({ glueTab: Number(e.target.value) }, state.presetId));
        el.querySelector('#inpTuckTab')?.addEventListener('change', (e) => updateBoxConfig({ tuckTab: Number(e.target.value) }, state.presetId));
        el.querySelector('#inpBleed')?.addEventListener('change', (e) => updateBoxConfig({ bleed: Number(e.target.value) }, state.presetId));
      } else if (tab === 'templates') {
        const myTpls = loadCustomTemplates();
        el.innerHTML = `
          <div class="space-y-4 text-xs">
            <div class="space-y-2 pb-3 border-b border-[var(--border,#e2e8f0)]">
              <div class="fb-section-title">Meus Modelos da Loja</div>
              <div class="flex gap-1.5">
                <input id="inpNewTplName" type="text" placeholder="Nome do modelo..." value="${escapeHtml(state.projectName)}" class="fb-input flex-1" />
                <button type="button" id="btnSaveMyTpl" class="fb-btn fb-btn-primary shrink-0">+ Salvar</button>
              </div>
              ${myTpls.length > 0 ? `
                <div class="space-y-1.5">
                  ${myTpls.map((mt) => `
                    <div class="fb-preset-btn !p-2 flex items-center justify-between gap-2">
                      <button type="button" data-mytpl-load="${mt.id}" class="flex-1 text-left font-bold truncate bg-transparent border-0 p-0 cursor-pointer text-inherit">${escapeHtml(mt.name)}</button>
                      <button type="button" data-mytpl-del="${mt.id}" class="fb-icon-btn !w-6 !h-6 text-rose-600" title="Excluir modelo">✕</button>
                    </div>
                  `).join('')}
                </div>
              ` : '<div class="text-[11px] text-[var(--muted-foreground,#64748b)]">Salve sua caixa pronta com sua logo/QR Code para reutilizar em novas encomendas!</div>'}
            </div>

            <div class="space-y-2">
              <div class="fb-section-title">Modelos Prontos</div>
              ${Templates.TEMPLATE_LIST.map((tpl) => `
                <button type="button" data-tpl="${tpl.id}" class="fb-preset-btn">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold">${escapeHtml(tpl.name)}</span>
                    <div class="flex gap-1">
                      ${tpl.swatches.map((sw) => `<span class="w-3.5 h-3.5 rounded-full border border-black/15" style="background:${sw}"></span>`).join('')}
                    </div>
                  </div>
                  <div class="text-[11px] text-[var(--muted-foreground,#64748b)] mt-1">${escapeHtml(tpl.subtitle)}</div>
                </button>
              `).join('')}
            </div>
          </div>
        `;

        el.querySelector('#btnSaveMyTpl')?.addEventListener('click', () => {
          const name = el.querySelector('#inpNewTplName')?.value || state.projectName;
          saveCurrentAsCustomTemplate(name);
        });
        el.querySelectorAll('[data-mytpl-load]').forEach((b) => {
          b.addEventListener('click', () => {
            const tpl = loadCustomTemplates().find((x) => x.id === b.dataset.mytplLoad);
            applyCustomTemplate(tpl);
          });
        });
        el.querySelectorAll('[data-mytpl-del]').forEach((b) => {
          b.addEventListener('click', () => {
            const list = loadCustomTemplates().filter((x) => x.id !== b.dataset.mytplDel);
            saveCustomTemplatesList(list);
            renderLeftPanel();
            showToast('Modelo excluído.');
          });
        });
        el.querySelectorAll('[data-tpl]').forEach((b) => {
          b.addEventListener('click', () => {
            pushHistory();
            const res = Templates.applyTemplate(b.dataset.tpl, dieline);
            state.panelBackgrounds = res.panelBackgrounds;
            state.objects = res.objects;
            state.ui.selectedIds = [];
            recomputeDielineAndRefresh(false);
            showToast('Modelo aplicado!');
          });
        });
      } else if (tab === 'bg') {
        const target = state.ui.bgTargetPanel || 'all';
        const sampleBg = state.panelBackgrounds[target === 'all' ? 'front' : target] || Templates.makeBackground('#ffffff');
        el.innerHTML = `
          <div class="space-y-3 text-xs">
            <div>
              <label class="fb-label">Aplicar fundo em:</label>
              <select id="selBgTarget" class="fb-select">
                <option value="all" ${target === 'all' ? 'selected' : ''}>Todas as 6 faces</option>
                <option value="front" ${target === 'front' ? 'selected' : ''}>Frente</option>
                <option value="left" ${target === 'left' ? 'selected' : ''}>Lateral Esquerda</option>
                <option value="right" ${target === 'right' ? 'selected' : ''}>Lateral Direita</option>
                <option value="back" ${target === 'back' ? 'selected' : ''}>Costas</option>
                <option value="top" ${target === 'top' ? 'selected' : ''}>Tampa Superior</option>
                <option value="bottom" ${target === 'bottom' ? 'selected' : ''}>Base Inferior</option>
              </select>
            </div>
            <div>
              <label class="fb-label">Tipo de Preenchimento</label>
              <div class="grid grid-cols-2 gap-2">
                <button type="button" data-bgmode="solid" class="fb-btn ${sampleBg.mode === 'solid' ? 'fb-btn-primary' : ''}">Cor Sólida</button>
                <button type="button" data-bgmode="gradient" class="fb-btn ${sampleBg.mode === 'gradient' ? 'fb-btn-primary' : ''}">Gradiente</button>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div><label class="fb-label">Cor Principal</label><input id="inpBgColor1" type="color" value="${sampleBg.color || '#ffffff'}" class="w-full h-9 rounded cursor-pointer border border-[var(--border,#cbd5e1)]" /></div>
              ${sampleBg.mode === 'gradient' ? `<div><label class="fb-label">Cor Secundária</label><input id="inpBgColor2" type="color" value="${sampleBg.color2 || '#1d4ed8'}" class="w-full h-9 rounded cursor-pointer border border-[var(--border,#cbd5e1)]" /></div>` : '<div></div>'}
            </div>
            ${sampleBg.mode === 'gradient' ? `
              <div>
                <label class="fb-label">Direção do Gradiente</label>
                <select id="selBgGradType" class="fb-select">
                  <option value="vertical" ${sampleBg.gradientType === 'vertical' ? 'selected' : ''}>Vertical</option>
                  <option value="diagonal" ${sampleBg.gradientType === 'diagonal' ? 'selected' : ''}>Diagonal</option>
                  <option value="radial" ${sampleBg.gradientType === 'radial' ? 'selected' : ''}>Radial (Centro)</option>
                </select>
              </div>
            ` : ''}
            <div class="pt-2 border-t border-[var(--border,#e2e8f0)] space-y-2">
              <label class="fb-label">Padrão Decorativo</label>
              <select id="selBgPattern" class="fb-select">
                ${Templates.PATTERN_LIST.map((p) => `<option value="${p.id}" ${sampleBg.pattern === p.id ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
              </select>
              ${sampleBg.pattern !== 'none' ? `
                <div class="grid grid-cols-2 gap-2">
                  <div><label class="fb-label">Cor do Padrão</label><input id="inpBgPatColor" type="color" value="${sampleBg.patternColor || '#000000'}" class="w-full h-8 rounded border border-[var(--border,#cbd5e1)]" /></div>
                  <div><label class="fb-label">Intensidade (${Math.round((sampleBg.patternOpacity ?? 0.12) * 100)}%)</label><input id="rngBgPatOp" type="range" min="3" max="45" value="${Math.round((sampleBg.patternOpacity ?? 0.12) * 100)}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
                </div>
              ` : ''}
            </div>
            <div class="pt-2 border-t border-[var(--border,#e2e8f0)] space-y-2">
              <label class="fb-label">Imagem de Fundo (Textura / Cenário)</label>
              <button type="button" id="btnUploadBgImg" class="fb-btn w-full">Enviar Imagem de Fundo</button>
              ${sampleBg.imageDataUrl ? `
                <div class="flex gap-2">
                  <select id="selBgImgFit" class="fb-select flex-1">
                    <option value="cover" ${sampleBg.imageFit === 'cover' ? 'selected' : ''}>Preencher Face</option>
                    <option value="contain" ${sampleBg.imageFit === 'contain' ? 'selected' : ''}>Ajustar Inteira</option>
                  </select>
                  <button type="button" id="btnClearBgImg" class="fb-btn fb-btn-danger">Remover</button>
                </div>
              ` : ''}
            </div>
          </div>
        `;
        const applyBgPatch = (patch, record = true) => {
          if (record) pushHistory();
          const ids = target === 'all' ? ['front', 'left', 'right', 'back', 'top', 'bottom'] : [target];
          ids.forEach((pid) => { state.panelBackgrounds[pid] = { ...state.panelBackgrounds[pid], ...patch }; });
          recomputeDielineAndRefresh(false);
        };
        el.querySelector('#selBgTarget')?.addEventListener('change', (e) => { state.ui.bgTargetPanel = e.target.value; renderLeftPanel(); });
        el.querySelectorAll('[data-bgmode]').forEach((b) => b.addEventListener('click', () => { applyBgPatch({ mode: b.dataset.bgmode }); renderLeftPanel(); }));
        el.querySelector('#inpBgColor1')?.addEventListener('input', (e) => applyBgPatch({ color: e.target.value }, false));
        el.querySelector('#inpBgColor2')?.addEventListener('input', (e) => applyBgPatch({ color2: e.target.value }, false));
        el.querySelector('#selBgGradType')?.addEventListener('change', (e) => applyBgPatch({ gradientType: e.target.value }));
        el.querySelector('#selBgPattern')?.addEventListener('change', (e) => { applyBgPatch({ pattern: e.target.value }); renderLeftPanel(); });
        el.querySelector('#inpBgPatColor')?.addEventListener('input', (e) => applyBgPatch({ patternColor: e.target.value }, false));
        el.querySelector('#rngBgPatOp')?.addEventListener('input', (e) => applyBgPatch({ patternOpacity: Number(e.target.value) / 100 }, false));
        el.querySelector('#btnUploadBgImg')?.addEventListener('click', () => dom.hiddenBgImageInput.click());
        el.querySelector('#selBgImgFit')?.addEventListener('change', (e) => applyBgPatch({ imageFit: e.target.value }));
        el.querySelector('#btnClearBgImg')?.addEventListener('click', () => { applyBgPatch({ imageDataUrl: null }); renderLeftPanel(); });
      } else if (tab === 'text') {
        el.innerHTML = `
          <div class="space-y-4 text-xs">
            <div class="space-y-2">
              <div class="fb-section-title">Adicionar Texto</div>
              ${Templates.TEXT_PRESETS.map((tp) => `
                <button type="button" data-addtext="${tp.id}" class="fb-preset-btn">
                  <div class="font-bold text-[12px]">+ ${escapeHtml(tp.name)}</div>
                  <div class="text-[11px] text-[var(--muted-foreground,#64748b)] truncate mt-0.5">${escapeHtml(tp.text)}</div>
                </button>
              `).join('')}
            </div>

            <div class="pt-3 border-t border-[var(--border,#e2e8f0)] space-y-2">
              <div class="fb-section-title">Efeitos Prontos (1 clique)</div>
              <p class="text-[11px] text-[var(--muted-foreground,#64748b)] m-0">Aplica no texto selecionado ou cria um novo título com o efeito.</p>
              <div class="grid grid-cols-2 gap-1.5">
                ${Templates.TEXT_EFFECT_PRESETS.map((fx) => `
                  <button type="button" data-textfx="${fx.id}" class="fb-preset-btn !p-2 text-left">
                    <div class="font-bold text-[11px]">${escapeHtml(fx.name)}</div>
                    <div class="text-[10px] text-[var(--muted-foreground,#64748b)] truncate">${escapeHtml(fx.desc)}</div>
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="pt-3 border-t border-[var(--border,#e2e8f0)] space-y-2">
              <div class="fb-section-title">Suas Fontes (.ttf / .otf / .woff2)</div>
              <button type="button" id="btnUploadFont" class="fb-btn w-full">+ Carregar Fonte do Computador</button>
              ${state.customFonts.length > 0 ? `
                <div class="space-y-1">
                  ${state.customFonts.map((f) => `<div class="text-[11px] px-2 py-1 rounded bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] font-semibold">✓ ${escapeHtml(f.name)}</div>`).join('')}
                </div>
              ` : '<div class="text-[11px] text-[var(--muted-foreground,#64748b)]">14 estilos inclusos + suporte a qualquer fonte baixada.</div>'}
            </div>
          </div>
        `;

        const createTextObj = (preset, extraPatch) => {
          const panel = getTargetPanelForInsert();
          const scale = Math.max(1, Math.min(panel.w / 115, panel.h / 160));
          const w = Math.min(panel.w * 0.8, 70 * scale);
          const fSize = Dieline.round1((preset.fontSizeMm || 8) * scale);
          const h = Math.max(12, fSize * 2.1);
          const pos = findSafeInsertPos(panel, w, h);
          addObject({
            id: Templates.makeId('txt'),
            type: 'text',
            panelId: panel.id,
            name: preset.name || 'Texto',
            text: preset.text || 'MEU FUNKO',
            fontFamily: preset.fontFamily || Templates.FONT_CATALOG[0].css,
            fontSizeMm: fSize,
            fontWeight: preset.fontWeight || 'bold',
            fontStyle: 'normal',
            uppercase: preset.uppercase ?? true,
            align: 'center',
            valign: 'middle',
            fillMode: 'solid',
            color: preset.color || '#ffffff',
            color2: '#facc15',
            strokeColor: preset.strokeColor || '',
            strokeWidthMm: preset.strokeWidthMm ?? 0,
            outerStrokeColor: '',
            outerStrokeWidthMm: 0,
            effect3dDepthMm: 0,
            curveAmount: 0,
            shadowColor: '',
            shadowBlur: 0,
            bgColor: '',
            bgPaddingMm: 1.5,
            bgRadiusMm: 2,
            letterSpacing: preset.letterSpacing ?? 0.5,
            lineHeight: 1.15,
            x: pos.x,
            y: pos.y,
            w: Dieline.round1(w),
            h: Dieline.round1(h),
            rotation: 0,
            opacity: 1,
            locked: false,
            visible: true,
            flipH: false,
            flipV: false,
            ...(extraPatch || {}),
          });
        };

        el.querySelectorAll('[data-addtext]').forEach((b) => {
          b.addEventListener('click', () => {
            const preset = Templates.TEXT_PRESETS.find((t) => t.id === b.dataset.addtext);
            if (preset) createTextObj(preset);
          });
        });
        el.querySelectorAll('[data-textfx]').forEach((b) => {
          b.addEventListener('click', () => {
            const fx = Templates.TEXT_EFFECT_PRESETS.find((x) => x.id === b.dataset.textfx);
            if (!fx) return;
            const selText = getSelectedObjects().find((o) => o.type === 'text');
            if (selText) {
              pushHistory();
              Object.assign(selText, deepClone(fx.patch));
              renderCanvas2D();
              renderRightPanel();
              scheduleAutoSave();
              showToast(`Efeito "${fx.name}" aplicado!`);
            } else {
              createTextObj(Templates.TEXT_PRESETS[0], { ...deepClone(fx.patch), name: fx.name });
            }
          });
        });
        el.querySelector('#btnUploadFont')?.addEventListener('click', () => dom.hiddenFontInput.click());
      } else if (tab === 'elements') {
        const cat = state.ui.stickerCat || 'all';
        const q = (state.ui.stickerSearch || '').toLowerCase().trim();
        const filteredStickers = Stickers.STICKERS.filter((st) => {
          if (cat !== 'all' && st.category !== cat) return false;
          if (q && !st.name.toLowerCase().includes(q)) return false;
          return true;
        });

        el.innerHTML = `
          <div class="space-y-4 text-xs">
            <div class="space-y-2">
              <div class="fb-section-title">Suas Figuras, Logos & Fotos</div>
              <button type="button" id="btnUploadImages" class="fb-btn fb-btn-primary w-full">+ Enviar Imagem / Logo PNG</button>
              <div class="p-2 rounded-lg bg-[var(--background,#f8fafc)] border border-dashed border-[var(--border,#cbd5e1)] text-[11px] text-[var(--muted-foreground,#64748b)] text-center">
                Arraste arquivos ou cole com <strong>Ctrl+V</strong>
              </div>
            </div>

            <div class="p-2.5 rounded-lg bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] space-y-2">
              <div class="fb-section-title !mb-0">QR Code da Sua Loja / Insta</div>
              <input id="inpQuickQr" type="text" value="${escapeHtml(state.ui.qrInputDraft)}" placeholder="https://instagram.com/seuateliê" class="fb-input" />
              <button type="button" id="btnInsertQr" class="fb-btn w-full">+ Inserir QR Code Real</button>
            </div>

            <div class="space-y-2">
              <div class="fb-section-title">Stickers Vetoriais (${Stickers.STICKERS.length})</div>
              <input id="inpStickerSearch" type="search" value="${escapeHtml(state.ui.stickerSearch)}" placeholder="Buscar sticker (ex: chase, casal, anime)..." class="fb-input" />
              <div class="flex flex-wrap gap-1">
                ${Stickers.CATEGORIES.map((ct) => `
                  <button type="button" data-stcat="${ct.id}" class="fb-pill-btn ${cat === ct.id ? 'active' : ''}">${escapeHtml(ct.name)}</button>
                `).join('')}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                ${filteredStickers.map((st) => `
                  <button type="button" data-stamp="${st.id}" class="fb-preset-btn !p-2 font-semibold text-[11px] truncate">
                    + ${escapeHtml(st.name)}
                  </button>
                `).join('')}
                ${filteredStickers.length === 0 ? '<div class="col-span-2 text-center text-[var(--muted-foreground,#64748b)] py-2">Nenhum sticker encontrado.</div>' : ''}
              </div>
            </div>

            <div class="space-y-2">
              <div class="fb-section-title">Formas Geométricas</div>
              <div class="grid grid-cols-2 gap-1.5">
                ${Templates.SHAPE_ITEMS.map((sh) => `
                  <button type="button" data-shape="${sh.id}" class="fb-preset-btn !p-2 font-semibold text-[11px]">
                    + ${escapeHtml(sh.name)}
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        `;

        el.querySelector('#btnUploadImages')?.addEventListener('click', () => dom.hiddenImageInput.click());
        el.querySelector('#inpQuickQr')?.addEventListener('input', (e) => { state.ui.qrInputDraft = e.target.value; });
        el.querySelector('#btnInsertQr')?.addEventListener('click', () => {
          const qrSticker = Stickers.STICKERS.find((s) => s.id === 'stk_qrcode');
          if (!qrSticker) return;
          const panel = getTargetPanelForInsert();
          const scale = Math.max(1, Math.min(panel.w / 115, panel.h / 160));
          const w = Math.min(qrSticker.defaultW * scale, panel.w * 0.72);
          const h = w * (qrSticker.defaultH / qrSticker.defaultW);
          const pos = findSafeInsertPos(panel, w, h);
          const qrData = (el.querySelector('#inpQuickQr')?.value || '').trim() || 'https://instagram.com';
          addObject({
            id: Templates.makeId('qr'),
            type: 'badge',
            panelId: panel.id,
            name: 'QR Code Loja',
            ...deepClone(qrSticker.props),
            qrData,
            x: pos.x,
            y: pos.y,
            w: Dieline.round1(w),
            h: Dieline.round1(h),
            rotation: 0,
            opacity: 1,
            locked: false,
            visible: true,
            flipH: false,
            flipV: false,
          });
          showToast('QR Code real inserido!');
        });

        el.querySelector('#inpStickerSearch')?.addEventListener('input', (e) => {
          state.ui.stickerSearch = e.target.value;
          const pos = e.target.selectionStart;
          renderLeftPanel();
          const newInp = dom.leftPanelContent.querySelector('#inpStickerSearch');
          if (newInp) { newInp.focus(); try { newInp.setSelectionRange(pos, pos); } catch (_) {} }
        });
        el.querySelectorAll('[data-stcat]').forEach((b) => {
          b.addEventListener('click', () => { state.ui.stickerCat = b.dataset.stcat; renderLeftPanel(); });
        });
        el.querySelectorAll('[data-stamp]').forEach((b) => {
          b.addEventListener('click', () => {
            const st = Stickers.STICKERS.find((i) => i.id === b.dataset.stamp);
            if (!st) return;
            const panel = getTargetPanelForInsert();
            const scale = Math.max(1, Math.min(panel.w / 115, panel.h / 160));
            const w = Math.min(st.defaultW * scale, panel.w * 0.78);
            const h = w * (st.defaultH / st.defaultW);
            const pos = findSafeInsertPos(panel, w, h);
            addObject({
              id: Templates.makeId('bdg'),
              type: 'badge',
              panelId: panel.id,
              name: st.name,
              ...deepClone(st.props),
              x: pos.x,
              y: pos.y,
              w: Dieline.round1(w),
              h: Dieline.round1(h),
              rotation: 0,
              opacity: 1,
              locked: false,
              visible: true,
              flipH: false,
              flipV: false,
            });
          });
        });
        el.querySelectorAll('[data-shape]').forEach((b) => {
          b.addEventListener('click', () => {
            const sh = Templates.SHAPE_ITEMS.find((i) => i.id === b.dataset.shape);
            if (!sh) return;
            const panel = getTargetPanelForInsert();
            const scale = Math.max(1, Math.min(panel.w / 115, panel.h / 160));
            const w = Math.min(sh.defaultW * scale, panel.w * 0.75);
            const h = w * (sh.defaultH / sh.defaultW);
            const pos = findSafeInsertPos(panel, w, h);
            addObject({
              id: Templates.makeId('shp'),
              type: 'shape',
              panelId: panel.id,
              name: sh.name,
              kind: sh.kind,
              fill: '#2563eb',
              stroke: '#0f172a',
              strokeWidth: 0.6,
              radiusMm: 3,
              x: pos.x,
              y: pos.y,
              w: Dieline.round1(w),
              h: Dieline.round1(h),
              rotation: 0,
              opacity: 1,
              locked: false,
              visible: true,
              flipH: false,
              flipV: false,
            });
          });
        });
      } else if (tab === 'ai') {
        const storedKey = GeminiAI.getStoredApiKey();
        const busy = !!state.ui.aiBusy;
        el.innerHTML = `
          <div class="space-y-4 text-xs">
            <div class="p-2.5 rounded-lg bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] space-y-2">
              <div class="flex items-center justify-between">
                <span class="fb-section-title !mb-0">Chave API Gemini</span>
                <span class="text-[10px] font-semibold ${storedKey ? 'text-emerald-600' : 'text-[var(--muted-foreground,#64748b)]'}">${storedKey ? '✓ Configurada' : 'Opcional'}</span>
              </div>
              <div class="flex gap-1">
                <input id="inpGeminiKey" type="${state.ui.aiShowKey ? 'text' : 'password'}" value="${escapeHtml(storedKey)}" placeholder="Cole sua API Key (AIza...)" class="fb-input flex-1 font-mono" />
                <button type="button" id="btnToggleKeyVis" class="fb-btn !px-2">${state.ui.aiShowKey ? 'Ocultar' : 'Ver'}</button>
              </div>
              <div class="text-[10px] text-[var(--muted-foreground,#64748b)]">Salva apenas no seu navegador. Crie grátis no Google AI Studio.</div>
            </div>

            <div class="space-y-2 pt-1 border-t border-[var(--border,#e2e8f0)]">
              <div class="fb-section-title">1. Montar Caixa por Descrição</div>
              <textarea id="inpAiBriefing" rows="3" placeholder="Ex: Enfermeira Ana apaixonada por gatos, #12, tema delicado..." class="fb-textarea">${escapeHtml(state.ui.aiPrompt)}</textarea>
              <div class="grid grid-cols-1 gap-1.5">
                <button type="button" id="btnAiBriefing" ${busy ? 'disabled' : ''} class="fb-btn fb-btn-primary w-full">
                  ${busy ? 'Gerando...' : '✨ Montar Caixa com Gemini'}
                </button>
                <button type="button" id="btnOfflineBriefing" class="fb-btn w-full">
                  ⚡ Sugestão Inteligente (Sem Chave)
                </button>
              </div>
            </div>

            <div class="space-y-2 pt-3 border-t border-[var(--border,#e2e8f0)]">
              <div class="fb-section-title">2. Foto → Ilustração / Fundo IA</div>
              <button type="button" id="btnAiPickRef" class="fb-btn w-full">
                ${state.ui.aiRefImage ? '✓ Trocar Foto do Boneco' : '+ Anexar Foto do Boneco (Opcional)'}
              </button>
              ${state.ui.aiRefImage ? `
                <div class="flex items-center gap-2 p-1.5 rounded bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)]">
                  <img src="${state.ui.aiRefImage}" class="w-10 h-10 object-cover rounded" alt="Referência" />
                  <span class="text-[11px] flex-1 truncate">Foto anexada</span>
                  <button type="button" id="btnAiClearRef" class="fb-icon-btn !w-6 !h-6 text-rose-600">✕</button>
                </div>
              ` : ''}
              <textarea id="inpAiArtPrompt" rows="2" placeholder="Ex: Ilustração 2D estilo desenho Funko do boneco, ou cenário espacial..." class="fb-textarea">${escapeHtml(state.ui.aiArtPrompt)}</textarea>
              <div class="grid grid-cols-2 gap-1.5">
                <button type="button" id="btnAiGenFigure" ${busy ? 'disabled' : ''} class="fb-btn fb-btn-primary !px-2">Gerar Figura</button>
                <button type="button" id="btnAiGenBg" ${busy ? 'disabled' : ''} class="fb-btn !px-2">Gerar Fundo</button>
              </div>
            </div>
          </div>
        `;

        el.querySelector('#inpGeminiKey')?.addEventListener('input', (e) => GeminiAI.saveApiKey(e.target.value));
        el.querySelector('#btnToggleKeyVis')?.addEventListener('click', () => { state.ui.aiShowKey = !state.ui.aiShowKey; renderLeftPanel(); });
        el.querySelector('#inpAiBriefing')?.addEventListener('input', (e) => { state.ui.aiPrompt = e.target.value; });
        el.querySelector('#inpAiArtPrompt')?.addEventListener('input', (e) => { state.ui.aiArtPrompt = e.target.value; });

        el.querySelector('#btnOfflineBriefing')?.addEventListener('click', () => {
          const prompt = state.ui.aiPrompt || state.projectName;
          const sug = GeminiAI.generateOfflineSuggestion(prompt);
          pushHistory();
          const built = Templates.applyAiSuggestionToBox(sug, dieline);
          state.panelBackgrounds = built.panelBackgrounds;
          state.objects = built.objects;
          state.ui.selectedIds = [];
          recomputeDielineAndRefresh(false);
          showToast(`Tema "${sug.title}" aplicado!`);
        });

        el.querySelector('#btnAiBriefing')?.addEventListener('click', async () => {
          const key = el.querySelector('#inpGeminiKey')?.value || GeminiAI.getStoredApiKey();
          state.ui.aiBusy = true;
          renderLeftPanel();
          try {
            const sug = await GeminiAI.generateBriefingWithGemini(key, state.ui.aiPrompt);
            pushHistory();
            const built = Templates.applyAiSuggestionToBox(sug, dieline);
            state.panelBackgrounds = built.panelBackgrounds;
            state.objects = built.objects;
            state.ui.selectedIds = [];
            recomputeDielineAndRefresh(false);
            showToast(`Gemini montou a caixa "${sug.title}"!`);
          } catch (err) {
            showToast(err.message || 'Erro ao chamar Gemini.');
          } finally {
            state.ui.aiBusy = false;
            renderLeftPanel();
          }
        });

        el.querySelector('#btnAiPickRef')?.addEventListener('click', () => dom.hiddenAiRefInput.click());
        el.querySelector('#btnAiClearRef')?.addEventListener('click', () => { state.ui.aiRefImage = null; renderLeftPanel(); });

        const runArt = async (mode) => {
          const key = el.querySelector('#inpGeminiKey')?.value || GeminiAI.getStoredApiKey();
          state.ui.aiBusy = true;
          renderLeftPanel();
          try {
            const dataUrl = await GeminiAI.generateArtWithGemini(key, state.ui.aiArtPrompt, state.ui.aiRefImage, mode);
            if (mode === 'background') {
              pushHistory();
              ['front', 'left', 'right', 'back', 'top', 'bottom'].forEach((pid) => {
                state.panelBackgrounds[pid] = { ...state.panelBackgrounds[pid], imageDataUrl: dataUrl };
              });
              recomputeDielineAndRefresh(false);
              showToast('Fundo gerado pelo Gemini aplicado!');
            } else {
              insertImageDataUrl(dataUrl, 'Arte Gemini');
            }
          } catch (err) {
            showToast(err.message || 'Erro ao gerar imagem.');
          } finally {
            state.ui.aiBusy = false;
            renderLeftPanel();
          }
        };

        el.querySelector('#btnAiGenFigure')?.addEventListener('click', () => runArt('figure'));
        el.querySelector('#btnAiGenBg')?.addEventListener('click', () => runArt('background'));
      } else if (tab === 'layers') {
        const rev = state.objects.slice().reverse();
        el.innerHTML = `
          <div class="space-y-2 text-xs">
            <div class="text-[11px] text-[var(--muted-foreground,#64748b)]">Ordem de cima para baixo (${rev.length} elementos):</div>
            ${rev.length === 0 ? '<div class="p-3 rounded-lg bg-[var(--background,#f8fafc)] text-center text-[var(--muted-foreground,#64748b)]">Nenhum elemento na caixa ainda.</div>' : ''}
            <div class="space-y-1.5">
              ${rev.map((o) => {
                const isSel = state.ui.selectedIds.includes(o.id);
                const pLabel = dieline.master.panels[o.panelId]?.shortLabel || '';
                return `
                  <div data-layer-id="${o.id}" class="fb-preset-btn !p-2 flex items-center justify-between gap-1.5 ${isSel ? 'active' : ''}">
                    <div class="min-w-0 flex-1">
                      <div class="font-semibold truncate">${escapeHtml(o.name || o.type)}</div>
                      <div class="text-[10px] text-[var(--muted-foreground,#64748b)]">${escapeHtml(pLabel)} • ${escapeHtml(o.type)}</div>
                    </div>
                    <div class="flex items-center gap-0.5 shrink-0">
                      <button type="button" data-layer-act="up" data-id="${o.id}" class="fb-icon-btn !w-6 !h-6 text-[11px]" title="Subir camada">↑</button>
                      <button type="button" data-layer-act="down" data-id="${o.id}" class="fb-icon-btn !w-6 !h-6 text-[11px]" title="Descer camada">↓</button>
                      <button type="button" data-layer-act="vis" data-id="${o.id}" class="fb-icon-btn !w-6 !h-6 text-[11px]" title="Mostrar/Ocultar">${o.visible === false ? '🚫' : '👁'}</button>
                      <button type="button" data-layer-act="lock" data-id="${o.id}" class="fb-icon-btn !w-6 !h-6 text-[11px]" title="Travar/Destravar">${o.locked ? '🔒' : '🔓'}</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
        el.querySelectorAll('[data-layer-id]').forEach((row) => {
          row.addEventListener('click', (ev) => {
            if (ev.target.closest('[data-layer-act]')) return;
            state.ui.selectedIds = [row.dataset.layerId];
            renderCanvas2D(); renderRightPanel(); renderLeftPanel();
          });
        });
        el.querySelectorAll('[data-layer-act]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.dataset.id, act = btn.dataset.layerAct;
            const idx = state.objects.findIndex((o) => o.id === id);
            if (idx < 0) return;
            pushHistory();
            if (act === 'up' && idx < state.objects.length - 1) {
              const [item] = state.objects.splice(idx, 1); state.objects.splice(idx + 1, 0, item);
            } else if (act === 'down' && idx > 0) {
              const [item] = state.objects.splice(idx, 1); state.objects.splice(idx - 1, 0, item);
            } else if (act === 'vis') {
              state.objects[idx].visible = state.objects[idx].visible === false ? true : false;
            } else if (act === 'lock') {
              state.objects[idx].locked = !state.objects[idx].locked;
            }
            renderCanvas2D(); renderLeftPanel(); renderRightPanel(); scheduleAutoSave();
          });
        });
      } else if (tab === 'guides') {
        const g = state.guides;
        el.innerHTML = `
          <div class="space-y-4 text-xs">
            <div class="space-y-2">
              <div class="fb-section-title">Visualização no Editor 2D</div>
              <label class="flex items-center justify-between p-2 rounded-lg bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] cursor-pointer"><span>Linhas de Corte (Sólidas)</span><input id="chkCut" type="checkbox" ${g.showCutLines ? 'checked' : ''} class="accent-[var(--primary,#2563eb)]" /></label>
              <label class="flex items-center justify-between p-2 rounded-lg bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] cursor-pointer"><span>Vincos / Dobras (Pontilhadas)</span><input id="chkCrease" type="checkbox" ${g.showCreaseLines ? 'checked' : ''} class="accent-[var(--primary,#2563eb)]" /></label>
              <label class="flex items-center justify-between p-2 rounded-lg bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] cursor-pointer"><span>Simular Visor de Acetato</span><input id="chkWindow" type="checkbox" ${g.showWindow ? 'checked' : ''} class="accent-[var(--primary,#2563eb)]" /></label>
              <label class="flex items-center justify-between p-2 rounded-lg bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] cursor-pointer"><span>Mostrar Margem de Sangria</span><input id="chkBleed" type="checkbox" ${g.showBleed ? 'checked' : ''} class="accent-[var(--primary,#2563eb)]" /></label>
              <label class="flex items-center justify-between p-2 rounded-lg bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] cursor-pointer"><span>Rótulos das Faces</span><input id="chkLabels" type="checkbox" ${g.showLabels ? 'checked' : ''} class="accent-[var(--primary,#2563eb)]" /></label>
              <label class="flex items-center justify-between p-2 rounded-lg bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] cursor-pointer"><span>Alinhamento Magnético (Snap)</span><input id="chkSnap" type="checkbox" ${g.snapEnabled ? 'checked' : ''} class="accent-[var(--primary,#2563eb)]" /></label>
            </div>
            <div class="pt-3 border-t border-[var(--border,#e2e8f0)] space-y-2">
              <div class="fb-section-title">Fluxo Profissional (A4/A3 + BOPP + Acetato)</div>
              <ol class="m-0 pl-4 space-y-1.5 text-[11px] text-[var(--muted-foreground,#64748b)]">
                <li><strong>Impressão:</strong> Papel 180g–240g em <strong>Escala 100%</strong>. Se for Mosaico, alinhe as cruzetas <strong>⊕</strong> nos 12mm de emenda.</li>
                <li><strong>Laminação BOPP:</strong> Lamine as folhas antes de cortar para dar acabamento de gráfica.</li>
                <li><strong>Acetato & Berço:</strong> Use o Molde do Acetato para o visor e o Berço Interno para sustentar o boneco firme no centro.</li>
              </ol>
            </div>
          </div>
        `;
        const bindChk = (sel, key) => {
          el.querySelector(sel)?.addEventListener('change', (e) => { state.guides[key] = e.target.checked; renderCanvas2D(); scheduleAutoSave(); });
        };
        bindChk('#chkCut', 'showCutLines'); bindChk('#chkCrease', 'showCreaseLines');
        bindChk('#chkWindow', 'showWindow'); bindChk('#chkBleed', 'showBleed');
        bindChk('#chkLabels', 'showLabels'); bindChk('#chkSnap', 'snapEnabled');
      }
    }

    // ------------------- Inspetor Direito -------------------
    function renderRightPanel() {
      const el = dom.rightPanelContent;
      if (!el) return;
      const sel = getSelectedObjects();
      const u = state.unit;

      if (sel.length === 0) {
        dom.rightPanelTitle.textContent = 'Resumo & Atalhos';
        el.innerHTML = `
          <div class="space-y-3 text-xs">
            <div class="p-3 rounded-xl bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] space-y-1.5">
              <div class="font-bold">Dimensões Atuais</div>
              <div class="text-[var(--muted-foreground,#64748b)]">
                Largura: <strong>${formatMeasure(state.boxConfig.width, u)}</strong><br/>
                Altura: <strong>${formatMeasure(state.boxConfig.height, u)}</strong><br/>
                Profundidade: <strong>${formatMeasure(state.boxConfig.depth, u)}</strong><br/>
                Impressão: <strong>${escapeHtml(dieline.modeLabel)}</strong>
              </div>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] space-y-1.5">
              <div class="font-bold">Atalhos & Dicas</div>
              <ul class="m-0 pl-4 space-y-1 text-[11px] text-[var(--muted-foreground,#64748b)]">
                <li><strong>Duplo clique</strong> no texto edita direto na caixa.</li>
                <li><strong>Ctrl+V</strong> cola fotos ou logos PNG na hora.</li>
                <li><strong>Varinha Mágica + Borda Adesivo</strong> ao selecionar imagens.</li>
                <li><strong>Delete</strong> apaga • <strong>Ctrl+Z</strong> desfaz.</li>
              </ul>
            </div>
          </div>
        `;
        return;
      }

      if (sel.length > 1) {
        dom.rightPanelTitle.textContent = `${sel.length} itens selecionados`;
        el.innerHTML = `
          <div class="space-y-3 text-xs">
            <div class="grid grid-cols-2 gap-2">
              <button type="button" id="btnMultiDup" class="fb-btn">Duplicar Tudo</button>
              <button type="button" id="btnMultiDel" class="fb-btn fb-btn-danger">Excluir Tudo</button>
            </div>
          </div>
        `;
        el.querySelector('#btnMultiDup')?.addEventListener('click', duplicateSelected);
        el.querySelector('#btnMultiDel')?.addEventListener('click', deleteSelected);
        return;
      }

      const obj = sel[0];
      dom.rightPanelTitle.textContent = obj.name || 'Propriedades';

      const toDisp = (mm) => u === 'mm' ? Dieline.round1(mm) : Number((mm / 10).toFixed(2));
      const parseInp = (val) => u === 'mm' ? Number(val) : Number(val) * 10;

      const allFonts = [
        ...Templates.FONT_CATALOG,
        ...state.customFonts.map((f) => ({ name: `${f.name} (Sua Fonte)`, css: `"${f.name}", sans-serif` })),
      ];

      let specificHtml = '';
      if (obj.type === 'text') {
        specificHtml = `
          <div class="fb-section space-y-2.5">
            <div class="fb-section-title">Texto & Efeitos Canva</div>
            <div><label class="fb-label">Conteúdo</label><textarea id="propTxtContent" rows="2" class="fb-textarea">${escapeHtml(obj.text)}</textarea></div>
            <div>
              <label class="fb-label">Fonte</label>
              <select id="propTxtFont" class="fb-select">
                ${allFonts.map((f) => `<option value="${escapeHtml(f.css)}" ${obj.fontFamily === f.css ? 'selected' : ''}>${escapeHtml(f.name)}</option>`).join('')}
              </select>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div><label class="fb-label">Tamanho (mm)</label><input id="propTxtSize" type="number" step="0.3" min="2" max="150" value="${obj.fontSizeMm || 6}" class="fb-input font-mono" /></div>
              <div><label class="fb-label">Espaçamento</label><input id="propTxtLS" type="number" step="0.1" min="-1" max="10" value="${obj.letterSpacing ?? 0}" class="fb-input font-mono" /></div>
            </div>
            <div class="grid grid-cols-4 gap-1">
              <button type="button" id="propTxtBold" class="fb-btn !px-1 ${obj.fontWeight === 'bold' ? 'fb-btn-primary' : ''}"><strong>B</strong></button>
              <button type="button" id="propTxtItalic" class="fb-btn !px-1 ${obj.fontStyle === 'italic' ? 'fb-btn-primary' : ''}"><em>I</em></button>
              <button type="button" id="propTxtUpper" class="fb-btn !px-1 ${obj.uppercase ? 'fb-btn-primary' : ''}">AA</button>
              <select id="propTxtAlign" class="fb-select !px-1 text-center">
                <option value="left" ${obj.align === 'left' ? 'selected' : ''}>Esq</option>
                <option value="center" ${obj.align === 'center' ? 'selected' : ''}>Cen</option>
                <option value="right" ${obj.align === 'right' ? 'selected' : ''}>Dir</option>
              </select>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="fb-label">Preenchimento</label>
                <select id="propTxtFillMode" class="fb-select">
                  <option value="solid" ${obj.fillMode !== 'gradient' ? 'selected' : ''}>Sólido</option>
                  <option value="gradient" ${obj.fillMode === 'gradient' ? 'selected' : ''}>Gradiente</option>
                </select>
              </div>
              <div class="grid grid-cols-2 gap-1">
                <div><label class="fb-label">Cor 1</label><input id="propTxtColor" type="color" value="${obj.color || '#0f172a'}" class="w-full h-8 rounded border border-[var(--border,#cbd5e1)]" /></div>
                <div><label class="fb-label">Cor 2</label><input id="propTxtColor2" type="color" value="${obj.color2 || '#facc15'}" class="w-full h-8 rounded border border-[var(--border,#cbd5e1)]" /></div>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div><label class="fb-label">Contorno Interno</label><input id="propTxtStrokeColor" type="color" value="${obj.strokeColor || '#000000'}" class="w-full h-7 rounded border border-[var(--border,#cbd5e1)]" /></div>
              <div><label class="fb-label">Espess. (${obj.strokeWidthMm ?? 0}mm)</label><input id="propTxtStrokeW" type="range" min="0" max="3" step="0.1" value="${obj.strokeWidthMm ?? 0}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div><label class="fb-label">Contorno Duplo</label><input id="propTxtOuterStrokeColor" type="color" value="${obj.outerStrokeColor || '#1d4ed8'}" class="w-full h-7 rounded border border-[var(--border,#cbd5e1)]" /></div>
              <div><label class="fb-label">Espess. (${obj.outerStrokeWidthMm ?? 0}mm)</label><input id="propTxtOuterStrokeW" type="range" min="0" max="4" step="0.1" value="${obj.outerStrokeWidthMm ?? 0}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div><label class="fb-label">Sombra / 3D HQ (${obj.effect3dDepthMm ?? 0}mm)</label><input id="propTxt3d" type="range" min="0" max="4" step="0.2" value="${obj.effect3dDepthMm ?? 0}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
              <div><label class="fb-label">Cor Sombra</label><input id="propTxtShadowColor" type="color" value="${obj.shadowColor || '#0f172a'}" class="w-full h-7 rounded border border-[var(--border,#cbd5e1)]" /></div>
            </div>

            <div>
              <label class="fb-label">Curvatura / Texto em Arco (${obj.curveAmount ?? 0}%)</label>
              <input id="propTxtCurve" type="range" min="-100" max="100" step="2" value="${obj.curveAmount ?? 0}" class="w-full accent-[var(--primary,#2563eb)]" />
            </div>

            <div class="flex items-center justify-between gap-2">
              <label class="fb-label !mb-0">Fundo Etiqueta:</label>
              <div class="flex items-center gap-1">
                <input id="propTxtBg" type="color" value="${obj.bgColor || '#ffffff'}" class="w-8 h-7 rounded border border-[var(--border,#cbd5e1)]" />
                <button type="button" id="propTxtBgToggle" class="fb-btn !py-1 !px-2 text-[11px]">${obj.bgColor ? 'Remover' : 'Ativar'}</button>
              </div>
            </div>
          </div>
        `;
      } else if (obj.type === 'image') {
        const bgMode = obj.bgRemoveMode || 'magic';
        specificHtml = `
          <div class="fb-section space-y-2.5">
            <div class="fb-section-title">Imagem, Fundo & Borda</div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="fb-label">Formato</label>
                <select id="propImgMask" class="fb-select">
                  <option value="rect" ${obj.mask === 'rect' ? 'selected' : ''}>Retangular</option>
                  <option value="rounded" ${obj.mask === 'rounded' ? 'selected' : ''}>Arredondado</option>
                  <option value="circle" ${obj.mask === 'circle' ? 'selected' : ''}>Circular</option>
                </select>
              </div>
              <div>
                <label class="fb-label">Ajuste</label>
                <select id="propImgFit" class="fb-select">
                  <option value="contain" ${obj.fit === 'contain' ? 'selected' : ''}>Proporcional</option>
                  <option value="cover" ${obj.fit === 'cover' ? 'selected' : ''}>Preencher Corte</option>
                </select>
              </div>
            </div>

            <div class="p-2.5 rounded-lg bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] space-y-2">
              <div class="font-bold text-[11px]">Remover Fundo da Logo / Foto</div>
              <select id="propImgBgMode" class="fb-select">
                <option value="magic" ${bgMode === 'magic' ? 'selected' : ''}>Varinha Mágica (Só Externo)</option>
                <option value="global" ${bgMode === 'global' ? 'selected' : ''}>Global (Todo Branco)</option>
              </select>
              <div>
                <label class="fb-label">Tolerância (<span id="tolVal">${obj.bgRemoveTolerance || 34}</span>)</label>
                <input id="propImgTol" type="range" min="10" max="85" value="${obj.bgRemoveTolerance || 34}" class="w-full accent-[var(--primary,#2563eb)]" />
              </div>
              <div class="flex gap-1.5">
                <button type="button" id="btnRemoveBg" class="fb-btn fb-btn-primary flex-1 !py-1">Aplicar Recorte</button>
                ${obj.processedDataUrl ? '<button type="button" id="btnRestoreOrigImg" class="fb-btn !py-1">Original</button>' : ''}
              </div>
            </div>

            <div class="p-2.5 rounded-lg bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)] space-y-2">
              <div class="font-bold text-[11px]">Borda de Adesivo (Contorno Silhueta)</div>
              <div class="grid grid-cols-2 gap-2 items-center">
                <div><label class="fb-label">Cor Borda</label><input id="propStickCol" type="color" value="${obj.stickerOutlineColor || '#ffffff'}" class="w-full h-7 rounded border border-[var(--border,#cbd5e1)]" /></div>
                <div><label class="fb-label">Espess. (${obj.stickerOutlineWidthMm ?? 0}mm)</label><input id="propStickW" type="range" min="0" max="6" step="0.3" value="${obj.stickerOutlineWidthMm ?? 0}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
              </div>
              <div class="grid grid-cols-2 gap-2 items-center">
                <div><label class="fb-label">Moldura</label><input id="propFrameCol" type="color" value="${obj.frameBorderColor || '#0f172a'}" class="w-full h-7 rounded border border-[var(--border,#cbd5e1)]" /></div>
                <div><label class="fb-label">Espess. (${obj.frameBorderWidthMm ?? 0}mm)</label><input id="propFrameW" type="range" min="0" max="4" step="0.2" value="${obj.frameBorderWidthMm ?? 0}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div><label class="fb-label">Brilho (${obj.brightness ?? 100}%)</label><input id="propImgBright" type="range" min="50" max="150" value="${obj.brightness ?? 100}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
              <div><label class="fb-label">Contraste (${obj.contrast ?? 100}%)</label><input id="propImgContrast" type="range" min="50" max="150" value="${obj.contrast ?? 100}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
            </div>
          </div>
        `;
      } else if (obj.type === 'shape') {
        specificHtml = `
          <div class="fb-section space-y-2.5">
            <div class="fb-section-title">Cores da Forma</div>
            <div class="grid grid-cols-2 gap-2">
              <div><label class="fb-label">Preenchimento</label><input id="propShpFill" type="color" value="${obj.fill && obj.fill.startsWith('#') ? obj.fill : '#2563eb'}" class="w-full h-8 rounded border border-[var(--border,#cbd5e1)]" /></div>
              <div><label class="fb-label">Borda</label><input id="propShpStroke" type="color" value="${obj.stroke && obj.stroke.startsWith('#') ? obj.stroke : '#0f172a'}" class="w-full h-8 rounded border border-[var(--border,#cbd5e1)]" /></div>
            </div>
            <div><label class="fb-label">Espessura Borda (${obj.strokeWidth ?? 0} mm)</label><input id="propShpStrokeW" type="range" min="0" max="3" step="0.2" value="${obj.strokeWidth ?? 0.6}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
          </div>
        `;
      } else if (obj.type === 'badge') {
        specificHtml = `
          <div class="fb-section space-y-2.5">
            <div class="fb-section-title">Personalizar Sticker / Selo</div>
            ${obj.kind === 'stk_qrcode' ? `
              <div>
                <label class="fb-label">Link / Texto do QR Code</label>
                <input id="propBdgQr" type="text" value="${escapeHtml(obj.qrData || '')}" class="fb-input font-mono" />
              </div>
            ` : ''}
            <div><label class="fb-label">Texto Principal</label><input id="propBdgLabel" type="text" value="${escapeHtml(obj.label)}" class="fb-input" /></div>
            ${obj.subLabel !== undefined ? `<div><label class="fb-label">Subtexto</label><input id="propBdgSub" type="text" value="${escapeHtml(obj.subLabel)}" class="fb-input" /></div>` : ''}
            <div class="grid grid-cols-2 gap-2">
              <div><label class="fb-label">Fundo</label><input id="propBdgFill" type="color" value="${obj.fill || '#ffffff'}" class="w-full h-8 rounded border border-[var(--border,#cbd5e1)]" /></div>
              <div><label class="fb-label">Destaque</label><input id="propBdgSec" type="color" value="${obj.secondaryFill || '#1d4ed8'}" class="w-full h-8 rounded border border-[var(--border,#cbd5e1)]" /></div>
              <div><label class="fb-label">Borda</label><input id="propBdgStroke" type="color" value="${obj.stroke || '#0f172a'}" class="w-full h-8 rounded border border-[var(--border,#cbd5e1)]" /></div>
              <div><label class="fb-label">Cor Texto</label><input id="propBdgText" type="color" value="${obj.textColor || '#0f172a'}" class="w-full h-8 rounded border border-[var(--border,#cbd5e1)]" /></div>
            </div>
          </div>
        `;
      }

      el.innerHTML = `
        <div class="text-xs">
          ${specificHtml}
          <div class="fb-section space-y-2">
            <div class="fb-section-title">Posição & Tamanho (${u})</div>
            <div class="grid grid-cols-2 gap-2">
              <div><label class="fb-label">X</label><input id="propX" type="number" step="0.1" value="${toDisp(obj.x)}" class="fb-input font-mono" /></div>
              <div><label class="fb-label">Y</label><input id="propY" type="number" step="0.1" value="${toDisp(obj.y)}" class="fb-input font-mono" /></div>
              <div><label class="fb-label">Largura</label><input id="propW" type="number" step="0.1" value="${toDisp(obj.w)}" class="fb-input font-mono" /></div>
              <div><label class="fb-label">Altura</label><input id="propH" type="number" step="0.1" value="${toDisp(obj.h)}" class="fb-input font-mono" /></div>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div><label class="fb-label">Rotação (${obj.rotation || 0}°)</label><input id="propRot" type="range" min="-180" max="180" value="${obj.rotation || 0}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
              <div><label class="fb-label">Opacidade (${Math.round((obj.opacity ?? 1) * 100)}%)</label><input id="propOp" type="range" min="10" max="100" value="${Math.round((obj.opacity ?? 1) * 100)}" class="w-full accent-[var(--primary,#2563eb)]" /></div>
            </div>
          </div>

          <div class="fb-section space-y-2">
            <div class="fb-section-title">Alinhar na Face</div>
            <div class="grid grid-cols-3 gap-1">
              <button type="button" data-align="left" class="fb-btn !py-1 !px-1 text-[11px]">Esquerda</button>
              <button type="button" data-align="cx" class="fb-btn !py-1 !px-1 text-[11px]">Centro H</button>
              <button type="button" data-align="right" class="fb-btn !py-1 !px-1 text-[11px]">Direita</button>
              <button type="button" data-align="top" class="fb-btn !py-1 !px-1 text-[11px]">Topo</button>
              <button type="button" data-align="cy" class="fb-btn !py-1 !px-1 text-[11px]">Meio V</button>
              <button type="button" data-align="bottom" class="fb-btn !py-1 !px-1 text-[11px]">Base</button>
            </div>
          </div>

          <div class="space-y-2">
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button" id="btnObjFront" class="fb-btn !py-1.5">Trazer p/ Frente</button>
              <button type="button" id="btnObjBack" class="fb-btn !py-1.5">Enviar p/ Trás</button>
              <button type="button" id="btnObjFlipH" class="fb-btn !py-1.5">Inverter H</button>
              <button type="button" id="btnObjLock" class="fb-btn !py-1.5">${obj.locked ? 'Destravar' : 'Travar'}</button>
              <button type="button" id="btnObjDup" class="fb-btn !py-1.5">Duplicar</button>
              <button type="button" id="btnObjDel" class="fb-btn fb-btn-danger !py-1.5">Excluir</button>
            </div>
          </div>
        </div>
      `;

      const commitProp = (fn, record = true) => {
        if (record) pushHistory();
        fn(obj);
        updateWindowCollisionAlert();
        renderCanvas2D();
        scheduleAutoSave();
      };

      el.querySelector('#propTxtContent')?.addEventListener('input', (e) => commitProp((o) => { o.text = e.target.value; o.name = e.target.value.slice(0, 24) || 'Texto'; }, false));
      el.querySelector('#propTxtFont')?.addEventListener('change', (e) => commitProp((o) => { o.fontFamily = e.target.value; }));
      el.querySelector('#propTxtSize')?.addEventListener('change', (e) => commitProp((o) => { o.fontSizeMm = Math.max(2, Number(e.target.value)); }));
      el.querySelector('#propTxtLS')?.addEventListener('change', (e) => commitProp((o) => { o.letterSpacing = Number(e.target.value); }));
      el.querySelector('#propTxtBold')?.addEventListener('click', () => { commitProp((o) => { o.fontWeight = o.fontWeight === 'bold' ? 'normal' : 'bold'; }); renderRightPanel(); });
      el.querySelector('#propTxtItalic')?.addEventListener('click', () => { commitProp((o) => { o.fontStyle = o.fontStyle === 'italic' ? 'normal' : 'italic'; }); renderRightPanel(); });
      el.querySelector('#propTxtUpper')?.addEventListener('click', () => { commitProp((o) => { o.uppercase = !o.uppercase; }); renderRightPanel(); });
      el.querySelector('#propTxtAlign')?.addEventListener('change', (e) => commitProp((o) => { o.align = e.target.value; }));
      el.querySelector('#propTxtFillMode')?.addEventListener('change', (e) => commitProp((o) => { o.fillMode = e.target.value; }));
      el.querySelector('#propTxtColor')?.addEventListener('input', (e) => commitProp((o) => { o.color = e.target.value; }, false));
      el.querySelector('#propTxtColor2')?.addEventListener('input', (e) => commitProp((o) => { o.color2 = e.target.value; }, false));
      el.querySelector('#propTxtStrokeColor')?.addEventListener('input', (e) => commitProp((o) => { o.strokeColor = e.target.value; }, false));
      el.querySelector('#propTxtStrokeW')?.addEventListener('input', (e) => commitProp((o) => { o.strokeWidthMm = Number(e.target.value); }, false));
      el.querySelector('#propTxtOuterStrokeColor')?.addEventListener('input', (e) => commitProp((o) => { o.outerStrokeColor = e.target.value; }, false));
      el.querySelector('#propTxtOuterStrokeW')?.addEventListener('input', (e) => commitProp((o) => { o.outerStrokeWidthMm = Number(e.target.value); }, false));
      el.querySelector('#propTxt3d')?.addEventListener('input', (e) => commitProp((o) => { o.effect3dDepthMm = Number(e.target.value); }, false));
      el.querySelector('#propTxtShadowColor')?.addEventListener('input', (e) => commitProp((o) => { o.shadowColor = e.target.value; }, false));
      el.querySelector('#propTxtCurve')?.addEventListener('input', (e) => commitProp((o) => { o.curveAmount = Number(e.target.value); }, false));
      el.querySelector('#propTxtBg')?.addEventListener('input', (e) => commitProp((o) => { o.bgColor = e.target.value; }, false));
      el.querySelector('#propTxtBgToggle')?.addEventListener('click', () => { commitProp((o) => { o.bgColor = o.bgColor ? '' : '#1d4ed8'; }); renderRightPanel(); });

      el.querySelector('#propImgMask')?.addEventListener('change', (e) => commitProp((o) => { o.mask = e.target.value; }));
      el.querySelector('#propImgFit')?.addEventListener('change', (e) => commitProp((o) => { o.fit = e.target.value; }));
      el.querySelector('#propImgBgMode')?.addEventListener('change', (e) => { obj.bgRemoveMode = e.target.value; });
      el.querySelector('#propImgTol')?.addEventListener('input', (e) => { const s = el.querySelector('#tolVal'); if (s) s.textContent = e.target.value; });
      el.querySelector('#btnRemoveBg')?.addEventListener('click', () => {
        const mode = el.querySelector('#propImgBgMode')?.value || 'magic';
        const tol = Number(el.querySelector('#propImgTol')?.value || 34);
        removeImageBackground(obj, mode, tol, 'auto');
      });
      el.querySelector('#btnRestoreOrigImg')?.addEventListener('click', () => {
        commitProp((o) => { o.processedDataUrl = null; o.bgRemoveTolerance = 0; });
        renderRightPanel();
      });
      el.querySelector('#propStickCol')?.addEventListener('input', (e) => commitProp((o) => { o.stickerOutlineColor = e.target.value; }, false));
      el.querySelector('#propStickW')?.addEventListener('input', (e) => commitProp((o) => { o.stickerOutlineWidthMm = Number(e.target.value); }, false));
      el.querySelector('#propFrameCol')?.addEventListener('input', (e) => commitProp((o) => { o.frameBorderColor = e.target.value; }, false));
      el.querySelector('#propFrameW')?.addEventListener('input', (e) => commitProp((o) => { o.frameBorderWidthMm = Number(e.target.value); }, false));
      el.querySelector('#propImgBright')?.addEventListener('input', (e) => commitProp((o) => { o.brightness = Number(e.target.value); }, false));
      el.querySelector('#propImgContrast')?.addEventListener('input', (e) => commitProp((o) => { o.contrast = Number(e.target.value); }, false));

      el.querySelector('#propShpFill')?.addEventListener('input', (e) => commitProp((o) => { o.fill = e.target.value; }, false));
      el.querySelector('#propShpStroke')?.addEventListener('input', (e) => commitProp((o) => { o.stroke = e.target.value; }, false));
      el.querySelector('#propShpStrokeW')?.addEventListener('input', (e) => commitProp((o) => { o.strokeWidth = Number(e.target.value); }, false));

      el.querySelector('#propBdgQr')?.addEventListener('input', (e) => commitProp((o) => { o.qrData = e.target.value; }, false));
      el.querySelector('#propBdgLabel')?.addEventListener('input', (e) => commitProp((o) => { o.label = e.target.value; }, false));
      el.querySelector('#propBdgSub')?.addEventListener('input', (e) => commitProp((o) => { o.subLabel = e.target.value; }, false));
      el.querySelector('#propBdgFill')?.addEventListener('input', (e) => commitProp((o) => { o.fill = e.target.value; }, false));
      el.querySelector('#propBdgSec')?.addEventListener('input', (e) => commitProp((o) => { o.secondaryFill = e.target.value; }, false));
      el.querySelector('#propBdgStroke')?.addEventListener('input', (e) => commitProp((o) => { o.stroke = e.target.value; }, false));
      el.querySelector('#propBdgText')?.addEventListener('input', (e) => commitProp((o) => { o.textColor = e.target.value; }, false));

      el.querySelector('#propX')?.addEventListener('change', (e) => commitProp((o) => { o.x = Dieline.round1(parseInp(e.target.value)); }));
      el.querySelector('#propY')?.addEventListener('change', (e) => commitProp((o) => { o.y = Dieline.round1(parseInp(e.target.value)); }));
      el.querySelector('#propW')?.addEventListener('change', (e) => commitProp((o) => { o.w = Math.max(2, Dieline.round1(parseInp(e.target.value))); }));
      el.querySelector('#propH')?.addEventListener('change', (e) => commitProp((o) => { o.h = Math.max(2, Dieline.round1(parseInp(e.target.value))); }));
      el.querySelector('#propRot')?.addEventListener('input', (e) => commitProp((o) => { o.rotation = Number(e.target.value); }, false));
      el.querySelector('#propOp')?.addEventListener('input', (e) => commitProp((o) => { o.opacity = Number(e.target.value) / 100; }, false));

      el.querySelectorAll('[data-align]').forEach((b) => {
        b.addEventListener('click', () => {
          const panel = dieline.master.panels[obj.panelId || findContainingPanelId(obj.x + obj.w / 2, obj.y + obj.h / 2)];
          if (!panel) return;
          commitProp((o) => {
            const a = b.dataset.align;
            if (a === 'left') o.x = panel.x;
            else if (a === 'cx') o.x = Dieline.round1(panel.x + (panel.w - o.w) / 2);
            else if (a === 'right') o.x = Dieline.round1(panel.x + panel.w - o.w);
            else if (a === 'top') o.y = panel.y;
            else if (a === 'cy') o.y = Dieline.round1(panel.y + (panel.h - o.h) / 2);
            else if (a === 'bottom') o.y = Dieline.round1(panel.y + panel.h - o.h);
          });
          renderRightPanel();
        });
      });

      el.querySelector('#btnObjFront')?.addEventListener('click', () => {
        pushHistory(); state.objects = state.objects.filter((o) => o.id !== obj.id); state.objects.push(obj);
        renderCanvas2D(); if (state.ui.activeTab === 'layers') renderLeftPanel(); scheduleAutoSave();
      });
      el.querySelector('#btnObjBack')?.addEventListener('click', () => {
        pushHistory(); state.objects = state.objects.filter((o) => o.id !== obj.id); state.objects.unshift(obj);
        renderCanvas2D(); if (state.ui.activeTab === 'layers') renderLeftPanel(); scheduleAutoSave();
      });
      el.querySelector('#btnObjFlipH')?.addEventListener('click', () => commitProp((o) => { o.flipH = !o.flipH; }));
      el.querySelector('#btnObjLock')?.addEventListener('click', () => { commitProp((o) => { o.locked = !o.locked; }); renderRightPanel(); });
      el.querySelector('#btnObjDup')?.addEventListener('click', duplicateSelected);
      el.querySelector('#btnObjDel')?.addEventListener('click', deleteSelected);
    }

    // ------------------- Modos 3D & Folhas A4/A3 -------------------
    function switchMode(mode) {
      state.ui.activeMode = mode;
      dom.btnModeEditor.classList.toggle('active', mode === 'editor');
      dom.btnMode3D.classList.toggle('active', mode === '3d');
      dom.btnModeSheets.classList.toggle('active', mode === 'sheets');

      dom.viewEditor.classList.toggle('hidden', mode !== 'editor');
      dom.view3D.classList.toggle('hidden', mode !== '3d');
      dom.viewSheets.classList.toggle('hidden', mode !== 'sheets');

      if (mode === 'editor') setTimeout(() => renderCanvas2D(), 20);
      else if (mode === '3d') render3DView();
      else if (mode === 'sheets') renderSheetsView();
    }

    function render3DView() {
      if (!preview3dCtrl) preview3dCtrl = Preview3D.createPreview3DController(dom.preview3dStage);
      preview3dCtrl.updateArtwork(state, dieline);
      updateSummaryBar();
    }

    function renderSheetsView() {
      const container = dom.sheetsGallery;
      if (!container) return;
      const guidesMode = dom.sheetPreviewGuides ? dom.sheetPreviewGuides.value : 'full';
      const pxPerMmPreview = state.boxConfig.paperSize === 'A3' ? 2.6 : 3.4;

      const stepsHtml = dieline.assemblySteps
        .map((st, i) => `<li><strong>${i + 1}.</strong> ${escapeHtml(st)}</li>`)
        .join('');

      const limit = state.ui.showAllSheets ? dieline.sheets.length : 12;
      const visibleSheets = dieline.sheets.slice(0, limit);
      const remaining = dieline.sheets.length - visibleSheets.length;

      container.innerHTML = `
        <div class="max-w-[1280px] mx-auto mb-5 p-4 rounded-xl bg-[var(--card,#ffffff)] border border-[var(--border,#e2e8f0)] flex flex-col md:flex-row gap-4 justify-between">
          <div class="space-y-1.5">
            <div class="text-sm font-bold">Mapa de Impressão & Montagem (${escapeHtml(dieline.modeLabel)} • ${dieline.totalSheetCount} folhas totais)</div>
            <ol class="m-0 pl-0 list-none space-y-1 text-xs text-[var(--muted-foreground,#64748b)]">${stepsHtml}</ol>
          </div>
          <div class="shrink-0 flex flex-col justify-center gap-1.5 text-xs p-3 rounded-lg bg-[var(--background,#f8fafc)] border border-[var(--border,#e2e8f0)]">
            <div class="font-bold">Legenda das Linhas:</div>
            <div class="text-rose-600 font-semibold">━━━ Cortar com estilete/tesoura</div>
            <div class="text-sky-600 font-semibold">╌╌╌ Vincular/dobrar com régua</div>
            ${dieline.isMosaic ? '<div class="text-emerald-600 font-semibold">╌╌╌ Emenda 12 mm + cruzetas ⊕</div>' : ''}
            <div class="text-[var(--muted-foreground,#64748b)]">Meça a régua de 5 cm impressa no rodapé!</div>
          </div>
        </div>
        <div class="fb-sheets-grid" id="sheetsGridInner"></div>
        ${remaining > 0 ? `
          <div class="text-center mt-6">
            <button type="button" id="btnShowAllSheets" class="fb-btn fb-btn-primary">Mostrar todas as ${dieline.sheets.length} folhas (mais ${remaining} ocultas na prévia)</button>
          </div>
        ` : ''}
      `;

      const grid = container.querySelector('#sheetsGridInner');
      visibleSheets.forEach((sheet) => {
        const card = document.createElement('div');
        card.className = 'fb-sheet-card';
        card.innerHTML = `
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="text-xs font-bold">${escapeHtml(sheet.title)}</div>
              <div class="text-[11px] text-[var(--muted-foreground,#64748b)]">${escapeHtml(sheet.subtitle)}</div>
            </div>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--background,#f1f5f9)] border border-[var(--border,#e2e8f0)] shrink-0">
              ${sheet.paperSize || 'A4'} ${sheet.orientation === 'landscape' ? 'Paisagem' : 'Retrato'}
            </span>
          </div>
          <div class="fb-sheet-canvas-box"></div>
        `;
        const c = PdfExporter.renderSheetToCanvas(sheet, null, state, dieline, pxPerMmPreview, {
          guides: guidesMode,
          drawOverlayVectors: true,
        });
        card.querySelector('.fb-sheet-canvas-box').appendChild(c);
        grid.appendChild(card);
      });

      container.querySelector('#btnShowAllSheets')?.addEventListener('click', () => {
        state.ui.showAllSheets = true;
        renderSheetsView();
      });
    }

    // ------------------- Exportação & Projeto JSON -------------------
    function openExportModal() {
      dom.exportProgressWrap.classList.add('hidden');
      dom.btnRunExport.disabled = false;
      dom.exportModal.classList.remove('hidden');
    }

    function closeExportModal() {
      dom.exportModal.classList.add('hidden');
    }

    async function runExport() {
      const fmt = state.ui.exportFormat || 'pdf';
      const dpi = Number(dom.exportDpiSelect.value || 300);
      const guides = dom.exportGuidesSelect.value || 'full';
      const includeAcetate = !!dom.exportIncludeAcetate.checked;
      const includeInsert = dom.exportIncludeInsert ? !!dom.exportIncludeInsert.checked : true;
      const silhouetteMarks = dom.exportSilhouetteMarks ? !!dom.exportSilhouetteMarks.checked : false;

      dom.btnRunExport.disabled = true;
      dom.exportProgressWrap.classList.remove('hidden');
      dom.exportProgressBar.style.width = '5%';
      dom.exportProgressPct.textContent = '5%';
      dom.exportProgressText.textContent = 'Renderizando folhas em alta resolução...';

      const onProgress = (done, total) => {
        const pct = Math.round((done / total) * 100);
        dom.exportProgressBar.style.width = `${pct}%`;
        dom.exportProgressPct.textContent = `${pct}%`;
        dom.exportProgressText.textContent = `Processando folha ${done} de ${total}...`;
      };

      const exportOpts = { dpi, guides, includeAcetate, includeInsert, silhouetteMarks, onProgress };

      try {
        if (fmt === 'pdf') {
          await PdfExporter.exportPdf(dieline.sheets, state, dieline, exportOpts);
          showToast(`PDF ${state.boxConfig.paperSize || 'A4'} (escala 1:1) baixado com sucesso!`);
        } else if (fmt === 'png') {
          await PdfExporter.exportPngSheets(dieline.sheets, state, dieline, exportOpts);
          showToast('Arquivos PNG baixados!');
        } else {
          await PdfExporter.exportSvgSheets(dieline.sheets, state, dieline, exportOpts);
          showToast('Arquivos SVG vetoriais baixados!');
        }
        closeExportModal();
      } catch (err) {
        console.error(err);
        showToast('Erro ao gerar arquivo. Para caixas 5x, experimente 150 DPI.');
      } finally {
        dom.btnRunExport.disabled = false;
      }
    }

    function saveProjectJson() {
      const payload = {
        app: 'FunkoBox Studio Pro',
        version: 2,
        projectName: state.projectName,
        unit: state.unit,
        presetId: state.presetId,
        boxConfig: state.boxConfig,
        panelBackgrounds: state.panelBackgrounds,
        objects: state.objects,
        customFonts: state.customFonts,
        guides: state.guides,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${PdfExporter.sanitizeFilename(state.projectName)}.funkobox.json`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 800);
      showToast('Projeto salvo (.funkobox.json)');
    }

    // ------------------- Eventos Gerais -------------------
    dom.projectNameInput?.addEventListener('input', (e) => { state.projectName = e.target.value || 'Minha Caixa Funko'; scheduleAutoSave(); });
    dom.btnUndo?.addEventListener('click', undo);
    dom.btnRedo?.addEventListener('click', redo);
    dom.btnModeEditor?.addEventListener('click', () => switchMode('editor'));
    dom.btnMode3D?.addEventListener('click', () => switchMode('3d'));
    dom.btnModeSheets?.addEventListener('click', () => switchMode('sheets'));
    dom.btnSaveJson?.addEventListener('click', saveProjectJson);
    dom.btnLoadJson?.addEventListener('click', () => dom.hiddenJsonInput.click());
    dom.btnOpenExport?.addEventListener('click', openExportModal);
    dom.btnQuickExportPdf?.addEventListener('click', openExportModal);
    dom.btnCloseExportModal?.addEventListener('click', closeExportModal);
    dom.btnCancelExport?.addEventListener('click', closeExportModal);
    dom.btnRunExport?.addEventListener('click', runExport);

    dom.windowCollisionAlert?.addEventListener('click', () => {
      const id = dom.windowCollisionAlert.dataset.firstHitId;
      if (id) {
        state.ui.selectedIds = [id];
        focusPanel('front');
        renderRightPanel();
        showToast('Selecione e arraste o item para fora da área azul do visor!');
      }
    });

    document.querySelectorAll('.export-fmt-btn').forEach((b) => {
      b.addEventListener('click', () => {
        state.ui.exportFormat = b.dataset.fmt;
        document.querySelectorAll('.export-fmt-btn').forEach((other) => other.classList.toggle('fb-btn-primary', other === b));
      });
    });

    document.querySelectorAll('.fb-rail-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ui.activeTab = btn.dataset.tab;
        dom.leftPanel.classList.remove('collapsed');
        renderLeftPanel();
      });
    });
    dom.btnCollapseLeft?.addEventListener('click', () => dom.leftPanel.classList.add('collapsed'));

    dom.focusPills?.querySelectorAll('.fb-pill-btn').forEach((btn) => btn.addEventListener('click', () => focusPanel(btn.dataset.focus)));
    dom.btnZoomIn?.addEventListener('click', () => zoomAtScreenPoint(1.18, dom.canvasViewport.clientWidth / 2, dom.canvasViewport.clientHeight / 2));
    dom.btnZoomOut?.addEventListener('click', () => zoomAtScreenPoint(0.84, dom.canvasViewport.clientWidth / 2, dom.canvasViewport.clientHeight / 2));
    dom.btnZoomFit?.addEventListener('click', () => focusPanel(state.ui.focusedPanel || 'all'));

    document.querySelectorAll('#view3D [data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#view3D [data-cam]').forEach((b) => b.classList.toggle('active', b === btn));
        preview3dCtrl?.setCamera(btn.dataset.cam);
      });
    });
    dom.lidSlider?.addEventListener('input', (e) => {
      const deg = Number(e.target.value);
      dom.lidAngleLabel.textContent = `${deg}°`;
      preview3dCtrl?.setOptions({ lidOpenDeg: deg });
    });
    dom.boppSelect?.addEventListener('change', (e) => preview3dCtrl?.setOptions({ boppFinish: e.target.value }));
    dom.togglePopFigure?.addEventListener('change', (e) => preview3dCtrl?.setOptions({ showPop: e.target.checked }));
    dom.sheetPreviewGuides?.addEventListener('change', () => renderSheetsView());

    dom.hiddenImageInput?.addEventListener('change', (e) => { handleImageFiles(e.target.files); e.target.value = ''; });
    dom.hiddenBgImageInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        pushHistory();
        const target = state.ui.bgTargetPanel || 'all';
        const ids = target === 'all' ? ['front', 'left', 'right', 'back', 'top', 'bottom'] : [target];
        ids.forEach((pid) => { state.panelBackgrounds[pid] = { ...state.panelBackgrounds[pid], imageDataUrl: reader.result }; });
        recomputeDielineAndRefresh(true);
        showToast('Imagem de fundo aplicada!');
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });
    dom.hiddenAiRefInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = () => { state.ui.aiRefImage = reader.result; renderLeftPanel(); showToast('Foto de referência anexada!'); };
      reader.readAsDataURL(file);
      e.target.value = '';
    });
    dom.hiddenFontInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0]; if (!file) return;
      const fontName = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
      const reader = new FileReader();
      reader.onload = async () => {
        const fontEntry = { name: fontName, dataUrl: reader.result };
        await registerCustomFonts([fontEntry]);
        state.customFonts.push(fontEntry);
        renderLeftPanel(); renderRightPanel(); scheduleAutoSave();
        showToast(`Fonte "${fontName}" carregada!`);
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });
    dom.hiddenJsonInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed.boxConfig || !parsed.panelBackgrounds) throw new Error('inválido');
          pushHistory();
          state.projectName = parsed.projectName || 'Projeto Importado';
          state.unit = parsed.unit || 'cm';
          state.presetId = parsed.presetId || 'custom';
          state.boxConfig = Dieline.normalizeConfig(parsed.boxConfig);
          state.panelBackgrounds = parsed.panelBackgrounds;
          state.objects = parsed.objects || [];
          state.customFonts = parsed.customFonts || [];
          if (parsed.guides) state.guides = { ...state.guides, ...parsed.guides };
          state.ui.selectedIds = [];
          await registerCustomFonts(state.customFonts);
          recomputeDielineAndRefresh(true);
          focusPanel('all');
          showToast('Projeto carregado!');
        } catch (_) {
          showToast('Arquivo de projeto inválido.');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    window.addEventListener('resize', () => { if (state.ui.activeMode === 'editor') renderCanvas2D(); });
    window.addEventListener('themechange', () => renderCanvas2D());

    setupCanvasEvents();
    recomputeDielineAndRefresh(true);
    setTimeout(() => focusPanel('all'), 40);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp);
    else initApp();
  }

  return { createInitialState, initApp };
});
