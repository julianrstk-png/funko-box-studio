(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./dieline.js'), require('./renderer.js'));
  } else {
    root.FunkoPreview3D = factory(root.FunkoDieline, root.FunkoRenderer);
  }
})(typeof window !== 'undefined' ? window : globalThis, function (Dieline, Renderer) {
  'use strict';

  function extractFaceTextures(state, dieline) {
    const m = dieline.master;
    const pxPerMm = Math.min(3.2, 1600 / Math.max(m.width, m.height)); // nítido e seguro até em caixas 5x
    const masterCanvas = document.createElement('canvas');
    masterCanvas.width = Math.ceil(m.width * pxPerMm);
    masterCanvas.height = Math.ceil(m.height * pxPerMm);
    const mCtx = masterCanvas.getContext('2d');
    Renderer.renderMasterArtwork(mCtx, state, dieline, pxPerMm, { forEditor: false });

    const textures = {};
    const win = m.window;

    m.panelList.forEach((p) => {
      const c = document.createElement('canvas');
      c.width = Math.max(2, Math.ceil(p.w * pxPerMm));
      c.height = Math.max(2, Math.ceil(p.h * pxPerMm));
      const ctx = c.getContext('2d');
      ctx.drawImage(
        masterCanvas,
        p.x * pxPerMm,
        p.y * pxPerMm,
        p.w * pxPerMm,
        p.h * pxPerMm,
        0,
        0,
        c.width,
        c.height
      );

      // Recortar o visor transparente na Frente e na Lateral Direita
      if (win && p.id === 'front') {
        const wx = (win.x - p.x) * pxPerMm;
        const wy = (win.y - p.y) * pxPerMm;
        const ww = win.frontW * pxPerMm;
        const wh = win.h * pxPerMm;
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        Dieline.traceWindowPath(ctx, wx, wy, ww, wh, win.radius * pxPerMm, win.style, {
          openRight: win.type === 'wrap',
        });
        ctx.fill();
        ctx.restore();

        // Película de acetato + reflexo
        ctx.save();
        Dieline.traceWindowPath(ctx, wx, wy, ww, wh, win.radius * pxPerMm, win.style, {
          openRight: win.type === 'wrap',
        });
        ctx.clip();
        const grad = ctx.createLinearGradient(wx, wy, wx + ww, wy + wh);
        grad.addColorStop(0, 'rgba(224, 247, 255, 0.24)');
        grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.42)');
        grad.addColorStop(0.55, 'rgba(186, 230, 253, 0.14)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0.28)');
        ctx.fillStyle = grad;
        ctx.fillRect(wx, wy, ww, wh);
        ctx.restore();
      } else if (win && p.id === 'right' && win.type === 'wrap') {
        const wx = 0;
        const wy = (win.y - p.y) * pxPerMm;
        const ww = win.sideW * pxPerMm;
        const wh = win.h * pxPerMm;
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        Dieline.traceWindowPath(ctx, wx, wy, ww, wh, win.radius * pxPerMm, 'rounded', {
          openLeft: true,
        });
        ctx.fill();
        ctx.restore();

        ctx.save();
        Dieline.traceWindowPath(ctx, wx, wy, ww, wh, win.radius * pxPerMm, 'rounded', {
          openLeft: true,
        });
        ctx.clip();
        ctx.fillStyle = 'rgba(205, 238, 255, 0.22)';
        ctx.fillRect(wx, wy, ww, wh);
        ctx.restore();
      }

      textures[p.id] = c.toDataURL('image/png');
    });

    return textures;
  }

  function createPreview3DController(containerEl) {
    let rotX = -14;
    let rotY = -28;
    let zoom = 1;
    let lidOpenDeg = 0;
    let boppFinish = 'gloss'; // 'gloss' | 'matte' | 'holo'
    let showPop = true;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let currentDieline = null;
    let currentTextures = null;

    containerEl.innerHTML = '';
    const scene = document.createElement('div');
    scene.className = 'fb-3d-scene';

    const pivot = document.createElement('div');
    pivot.className = 'fb-3d-pivot';
    scene.appendChild(pivot);
    containerEl.appendChild(scene);

    const faces = {};
    ['back', 'left', 'right', 'bottom', 'top', 'front'].forEach((id) => {
      const el = document.createElement('div');
      el.className = `fb-3d-face fb-3d-face-${id}`;
      const boppOverlay = document.createElement('div');
      boppOverlay.className = 'fb-3d-bopp-overlay';
      el.appendChild(boppOverlay);
      faces[id] = el;
      pivot.appendChild(el);
    });

    // Cartolina interna (fundo atrás do boneco para parecer caixa real por dentro)
    const innerBack = document.createElement('div');
    innerBack.className = 'fb-3d-inner-wall';
    pivot.appendChild(innerBack);

    // Boneco Funko estilizado em CSS/SVG dentro da caixa
    const figureEl = document.createElement('div');
    figureEl.className = 'fb-3d-figure';
    figureEl.innerHTML = `
      <svg viewBox="0 0 120 170" class="w-full h-full drop-shadow-md">
        <defs>
          <linearGradient id="popSkin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fde68a"/>
            <stop offset="100%" stop-color="#f59e0b"/>
          </linearGradient>
          <linearGradient id="popSuit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3b82f6"/>
            <stop offset="100%" stop-color="#1d4ed8"/>
          </linearGradient>
        </defs>
        <!-- Sombra na base -->
        <ellipse cx="60" cy="158" rx="28" ry="6" fill="rgba(15,23,42,0.22)"/>
        <!-- Pernas -->
        <rect x="43" y="132" width="12" height="22" rx="4" fill="#1e293b"/>
        <rect x="65" y="132" width="12" height="22" rx="4" fill="#1e293b"/>
        <!-- Corpo -->
        <rect x="38" y="96" width="44" height="40" rx="10" fill="url(#popSuit)" stroke="#0f172a" stroke-width="2.5"/>
        <rect x="30" y="100" width="10" height="24" rx="5" fill="#2563eb" stroke="#0f172a" stroke-width="2"/>
        <rect x="80" y="100" width="10" height="24" rx="5" fill="#2563eb" stroke="#0f172a" stroke-width="2"/>
        <!-- Cabeça quadrada arredondada estilo Funko -->
        <rect x="20" y="18" width="80" height="72" rx="22" fill="url(#popSkin)" stroke="#0f172a" stroke-width="3"/>
        <!-- Orelhas -->
        <circle cx="17" cy="56" r="8" fill="#fbbf24" stroke="#0f172a" stroke-width="2.5"/>
        <circle cx="103" cy="56" r="8" fill="#fbbf24" stroke="#0f172a" stroke-width="2.5"/>
        <!-- Cabelo topete -->
        <path d="M22 42 C24 14, 96 14, 98 42 C85 30, 35 30, 22 42 Z" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
        <!-- Olhos pretos icônicos Funko -->
        <circle cx="42" cy="58" r="8.5" fill="#0f172a"/>
        <circle cx="78" cy="58" r="8.5" fill="#0f172a"/>
        <circle cx="39.5" cy="55" r="2.6" fill="#ffffff"/>
        <circle cx="75.5" cy="55" r="2.6" fill="#ffffff"/>
        <!-- Nariz sutil -->
        <path d="M57 66 Q60 69 63 66" fill="none" stroke="#b45309" stroke-width="2.4" stroke-linecap="round"/>
      </svg>
    `;
    pivot.appendChild(figureEl);

    function applyTransforms() {
      if (!currentDieline) return;
      const cfg = currentDieline.config;
      const maxDim = Math.max(cfg.width, cfg.height, cfg.depth);
      const scale = Math.min(260 / maxDim, 2.2);
      const W = cfg.width * scale;
      const H = cfg.height * scale;
      const D = cfg.depth * scale;

      pivot.style.width = `${W}px`;
      pivot.style.height = `${H}px`;
      pivot.style.transform = `scale(${zoom}) rotateX(${rotX}deg) rotateY(${rotY}deg)`;

      faces.front.style.width = `${W}px`;
      faces.front.style.height = `${H}px`;
      faces.front.style.left = '0px';
      faces.front.style.top = '0px';
      faces.front.style.transform = `translateZ(${D / 2}px)`;

      faces.back.style.width = `${W}px`;
      faces.back.style.height = `${H}px`;
      faces.back.style.left = '0px';
      faces.back.style.top = '0px';
      faces.back.style.transform = `rotateY(180deg) translateZ(${D / 2}px)`;

      faces.left.style.width = `${D}px`;
      faces.left.style.height = `${H}px`;
      faces.left.style.left = `${(W - D) / 2}px`;
      faces.left.style.top = '0px';
      faces.left.style.transform = `rotateY(-90deg) translateZ(${W / 2}px)`;

      faces.right.style.width = `${D}px`;
      faces.right.style.height = `${H}px`;
      faces.right.style.left = `${(W - D) / 2}px`;
      faces.right.style.top = '0px';
      faces.right.style.transform = `rotateY(90deg) translateZ(${W / 2}px)`;

      faces.bottom.style.width = `${W}px`;
      faces.bottom.style.height = `${D}px`;
      faces.bottom.style.left = '0px';
      faces.bottom.style.top = `${(H - D) / 2}px`;
      faces.bottom.style.transform = `rotateX(-90deg) translateZ(${H / 2}px)`;

      // Tampa articulada na borda superior traseira
      faces.top.style.width = `${W}px`;
      faces.top.style.height = `${D}px`;
      faces.top.style.left = '0px';
      faces.top.style.top = '0px';
      faces.top.style.transformOrigin = 'center top';
      faces.top.style.transform = `translateZ(${-D / 2}px) rotateX(${90 + lidOpenDeg}deg)`;

      // Parede interna traseira sutil (para que pelo visor se veja o interior da caixa, não através dela)
      innerBack.style.width = `${W - 2}px`;
      innerBack.style.height = `${H - 2}px`;
      innerBack.style.left = '1px';
      innerBack.style.top = '1px';
      innerBack.style.transform = `translateZ(${-D / 2 + 1}px)`;

      // Boneco centralizado dentro da caixa
      figureEl.style.display = showPop ? 'block' : 'none';
      const figW = Math.min(W * 0.72, H * 0.56);
      const figH = figW * 1.4;
      figureEl.style.width = `${figW}px`;
      figureEl.style.height = `${figH}px`;
      figureEl.style.left = `${(W - figW) / 2}px`;
      figureEl.style.top = `${H - figH - H * 0.08}px`;
      figureEl.style.transform = 'translateZ(0px)';

      // Acabamento BOPP
      const holoAngle = Math.round((rotY * 2 + rotX) % 360);
      Object.values(faces).forEach((el) => {
        el.dataset.bopp = boppFinish;
        const ov = el.querySelector('.fb-3d-bopp-overlay');
        if (ov && boppFinish === 'holo') {
          ov.style.background = `linear-gradient(${holoAngle + 125}deg, rgba(255,0,150,0.16), rgba(0,229,255,0.18), rgba(255,235,59,0.16), rgba(168,85,247,0.18))`;
        } else if (ov) {
          ov.style.background = '';
        }
      });
    }

    function updateArtwork(state, dieline) {
      currentDieline = dieline;
      currentTextures = extractFaceTextures(state, dieline);
      Object.keys(faces).forEach((id) => {
        if (currentTextures[id]) {
          faces[id].style.backgroundImage = `url(${currentTextures[id]})`;
        }
      });
      applyTransforms();
    }

    function setCamera(preset) {
      if (preset === '3/4') { rotX = -14; rotY = -28; }
      else if (preset === 'front') { rotX = -4; rotY = 0; }
      else if (preset === 'right') { rotX = -6; rotY = -90; }
      else if (preset === 'left') { rotX = -6; rotY = 90; }
      else if (preset === 'back') { rotX = -6; rotY = 180; }
      else if (preset === 'top') { rotX = -72; rotY = -12; }
      applyTransforms();
    }

    function setOptions(opts) {
      if (opts.lidOpenDeg !== undefined) lidOpenDeg = Number(opts.lidOpenDeg);
      if (opts.boppFinish !== undefined) boppFinish = opts.boppFinish;
      if (opts.showPop !== undefined) showPop = !!opts.showPop;
      if (opts.zoom !== undefined) zoom = Number(opts.zoom);
      applyTransforms();
    }

    scene.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      scene.setPointerCapture(e.pointerId);
    });
    scene.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rotY += dx * 0.55;
      rotX = Math.max(-85, Math.min(85, rotX - dy * 0.45));
      applyTransforms();
    });
    scene.addEventListener('pointerup', (e) => {
      dragging = false;
      try { scene.releasePointerCapture(e.pointerId); } catch (_) {}
    });
    scene.addEventListener('wheel', (e) => {
      e.preventDefault();
      zoom = Math.max(0.55, Math.min(1.9, zoom - e.deltaY * 0.001));
      applyTransforms();
    }, { passive: false });

    return {
      updateArtwork,
      setCamera,
      setOptions,
      applyTransforms,
    };
  }

  return {
    extractFaceTextures,
    createPreview3DController,
  };
});
