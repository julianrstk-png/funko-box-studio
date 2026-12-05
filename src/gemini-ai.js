(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.FunkoGeminiAI = factory();
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const API_KEY_STORAGE = 'funkobox_gemini_apikey';

  function getStoredApiKey() {
    try {
      return localStorage.getItem(API_KEY_STORAGE) || '';
    } catch (_) {
      return '';
    }
  }

  function saveApiKey(key) {
    try {
      const clean = String(key || '').trim();
      if (clean) localStorage.setItem(API_KEY_STORAGE, clean);
      else localStorage.removeItem(API_KEY_STORAGE);
    } catch (_) {}
  }

  function extractJsonBlock(text) {
    const raw = String(text || '');
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenced ? fenced[1] : raw;
    const first = candidate.indexOf('{');
    const last = candidate.lastIndexOf('}');
    if (first < 0 || last <= first) throw new Error('Resposta sem JSON válido');
    return JSON.parse(candidate.slice(first, last + 1));
  }

  async function generateBriefingWithGemini(apiKey, promptText) {
    const key = String(apiKey || '').trim();
    if (!key) throw new Error('Informe sua chave API do Google Gemini primeiro.');
    const userPrompt = String(promptText || '').trim();
    if (!userPrompt) throw new Error('Descreva o boneco ou tema da caixa.');

    const sysPrompt =
      'Você é designer especialista em embalagens estilo Funko Pop em Português do Brasil. ' +
      'Dado o pedido do usuário, responda APENAS um objeto JSON válido com os campos:\n' +
      '{\n' +
      '  "title": "NOME CURTO DO PERSONAGEM EM MAIÚSCULAS (máx 18 caracteres)",\n' +
      '  "category": "CATEGORIA/LINHA CURTA (ex: PROFISSÕES, HERO SERIES, CASAL)",\n' +
      '  "number": "01 a 99",\n' +
      '  "subTitle": "SUBTÍTULO CURTO (ex: EDIÇÃO EXCLUSIVA)",\n' +
      '  "backHeadline": "TÍTULO DAS COSTAS (máx 26 caracteres)",\n' +
      '  "backDesc": "Texto de 1 a 2 frases curtas em português para as costas da caixa.",\n' +
      '  "primaryColor": "#hex cor principal vibrante",\n' +
      '  "secondaryColor": "#hex cor secundária de destaque",\n' +
      '  "darkColor": "#hex cor escura para contornos",\n' +
      '  "lightColor": "#hex cor clara de fundo frontal",\n' +
      '  "pattern": "um entre: halftone, stripes, stars, grid, sunburst, confetti, none",\n' +
      '  "badgeText": "EXCLUSIVO ou LIMITADA ou FEITO À MÃO"\n' +
      '}\nPedido do cliente: ' + userPrompt;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: sysPrompt }] }],
          generationConfig: { temperature: 0.7 },
        }),
      });
    } catch (netErr) {
      throw new Error(
        'Não foi possível acessar a API do Gemini aqui (verifique sua conexão ou abra o arquivo HTML baixado diretamente no Chrome/Edge).'
      );
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Erro HTTP ${res.status} na API Gemini.`);
    }
    const textPart = data?.candidates?.[0]?.content?.parts?.find((p) => p.text)?.text || '';
    const parsed = extractJsonBlock(textPart);
    return normalizeSuggestion(parsed);
  }

  async function generateArtWithGemini(apiKey, promptText, refImageDataUrl, mode) {
    const key = String(apiKey || '').trim();
    if (!key) throw new Error('Informe sua chave API do Google Gemini primeiro.');
    const userPrompt = String(promptText || '').trim();
    if (!userPrompt && !refImageDataUrl) {
      throw new Error('Descreva a arte desejada ou envie uma foto de referência do boneco.');
    }

    const instruction = mode === 'background'
      ? `Create a seamless vibrant 2D illustrated packaging background artwork (no text, no words, no letters, no box mockup) matching this theme: ${userPrompt}`
      : refImageDataUrl
        ? `Transform the custom toy figure in this reference photo into a clean 2D vector-style Funko Pop character portrait illustration on a pure solid white background (#FFFFFF), centered, crisp ink outlines, vibrant flat-shaded colors, no text. Extra details: ${userPrompt || 'keep pose and outfit faithful'}`
        : `Create a clean 2D vector-style Funko Pop character/emblem illustration on a pure solid white background (#FFFFFF), centered, bold ink outlines, vibrant colors, no text: ${userPrompt}`;

    const parts = [{ text: instruction }];
    if (refImageDataUrl && typeof refImageDataUrl === 'string' && refImageDataUrl.includes(',')) {
      const [header, b64] = refImageDataUrl.split(',');
      const mimeMatch = header.match(/data:([^;]+);base64/i);
      parts.push({
        inlineData: {
          mimeType: mimeMatch ? mimeMatch[1] : 'image/png',
          data: b64,
        },
      });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(key)}`;
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
        }),
      });
    } catch (_) {
      throw new Error(
        'Bloqueio de rede ou CORS no preview. Baixe o arquivo HTML (ou abra pelo Google Drive no navegador) para chamar o Gemini diretamente.'
      );
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Erro HTTP ${res.status} na geração de imagem.`);
    }
    const respParts = data?.candidates?.[0]?.content?.parts || [];
    const imgPart = respParts.find((p) => p.inlineData && p.inlineData.data);
    if (!imgPart) {
      throw new Error('O modelo não retornou imagem. Tente detalhar o pedido ou usar outro modelo.');
    }
    const mime = imgPart.inlineData.mimeType || 'image/png';
    return `data:${mime};base64,${imgPart.inlineData.data}`;
  }

  function normalizeSuggestion(raw) {
    const validPatterns = ['halftone', 'stripes', 'stars', 'grid', 'sunburst', 'confetti', 'none'];
    return {
      title: String(raw.title || 'MEU FUNKO').toUpperCase().slice(0, 24),
      category: String(raw.category || 'PERSONALIZADO').toUpperCase().slice(0, 22),
      number: String(raw.number || '01').slice(0, 4),
      subTitle: String(raw.subTitle || 'EDIÇÃO EXCLUSIVA').toUpperCase().slice(0, 26),
      backHeadline: String(raw.backHeadline || 'COLEÇÃO PERSONALIZADA').toUpperCase().slice(0, 28),
      backDesc: String(raw.backDesc || 'Boneco exclusivo feito à mão sob encomenda nos mínimos detalhes!'),
      primaryColor: /^#[0-9a-f]{6}$/i.test(raw.primaryColor || '') ? raw.primaryColor : '#1d4ed8',
      secondaryColor: /^#[0-9a-f]{6}$/i.test(raw.secondaryColor || '') ? raw.secondaryColor : '#facc15',
      darkColor: /^#[0-9a-f]{6}$/i.test(raw.darkColor || '') ? raw.darkColor : '#0f172a',
      lightColor: /^#[0-9a-f]{6}$/i.test(raw.lightColor || '') ? raw.lightColor : '#ffffff',
      pattern: validPatterns.includes(raw.pattern) ? raw.pattern : 'halftone',
      badgeText: String(raw.badgeText || 'EXCLUSIVO').toUpperCase().slice(0, 14),
    };
  }

  function generateOfflineSuggestion(promptText) {
    const txt = String(promptText || '').toLowerCase();
    const numMatch = txt.match(/#?(\d{1,3})/);
    const num = numMatch ? numMatch[1].padStart(2, '0') : '01';

    // Extrair possível nome próprio após "nome" ou último termo capitalizado
    let customName = '';
    const nomeMatch = String(promptText || '').match(/(?:nome|chamado|chamada|para)\s+([A-Za-zÀ-ÿ0-9 ]{2,18})/i);
    if (nomeMatch) customName = nomeMatch[1].trim().split(/[,.]/)[0].trim();

    if (/m[ée]dic|enferm|doutor|sa[úu]de|hospital|dentista|veterin/.test(txt)) {
      return normalizeSuggestion({
        title: customName || 'DOUTOR(A) POP',
        category: 'PROFISSÕES',
        number: num,
        subTitle: 'CUIDANDO COM AMOR',
        backHeadline: 'HERÓIS DA SAÚDE',
        backDesc: 'Homenagem artesanal exclusiva para quem dedica a vida a cuidar dos outros.',
        primaryColor: '#0284c7',
        secondaryColor: '#38bdf8',
        darkColor: '#0f172a',
        lightColor: '#f0f9ff',
        pattern: 'grid',
        badgeText: 'EXCLUSIVO',
      });
    }
    if (/futebol|time|flamengo|corinthians|palmeiras|s[ãa]o paulo|gol|esporte|basquete/.test(txt)) {
      return normalizeSuggestion({
        title: customName || 'CRAQUE #10',
        category: 'ESPORTE EDITION',
        number: num,
        subTitle: 'CAMPEÃO EM CAMPO',
        backHeadline: 'PAIXÃO PELO ESPORTE',
        backDesc: 'Edição especial colecionável feita à mão com as cores da vitória.',
        primaryColor: '#16a34a',
        secondaryColor: '#facc15',
        darkColor: '#052e16',
        lightColor: '#f0fdf4',
        pattern: 'stripes',
        badgeText: 'LIMITADA',
      });
    }
    if (/casal|noiv|casament|namorad|amor|anivers/.test(txt)) {
      return normalizeSuggestion({
        title: customName || 'NOSSO AMOR',
        category: 'CASAL ESPECIAL',
        number: num,
        subTitle: 'PARA SEMPRE',
        backHeadline: 'HISTÓRIA DE AMOR',
        backDesc: 'Um momento inesquecível eternizado em bonecos personalizados feitos à mão.',
        primaryColor: '#be123c',
        secondaryColor: '#fbbf24',
        darkColor: '#4c0519',
        lightColor: '#fff1f2',
        pattern: 'confetti',
        badgeText: 'COM CARINHO',
      });
    }
    if (/formatura|formand|diploma|univers|faculdade/.test(txt)) {
      return normalizeSuggestion({
        title: customName || 'FORMANDO(A)',
        category: 'FORMATURA',
        number: num,
        subTitle: 'CONQUISTA ÚNICA',
        backHeadline: 'PARABÉNS PELA VITÓRIA',
        backDesc: 'Celebre anos de dedicação e sonhos realizados com esta peça exclusiva.',
        primaryColor: '#1e3a8a',
        secondaryColor: '#f59e0b',
        darkColor: '#0f172a',
        lightColor: '#fffbeb',
        pattern: 'stars',
        badgeText: 'EXCLUSIVO',
      });
    }
    if (/anime|naruto|goku|dragon|one piece|ninja|mang[áa]|samurai/.test(txt)) {
      return normalizeSuggestion({
        title: customName || 'GUERREIRO Z',
        category: 'ANIME SERIES',
        number: num,
        subTitle: 'PODER LENDÁRIO',
        backHeadline: 'SAGA ÉPICA',
        backDesc: 'Esculpido artesanalmente em edição única para verdadeiros fãs de anime.',
        primaryColor: '#dc2626',
        secondaryColor: '#facc15',
        darkColor: '#09090b',
        lightColor: '#fef2f2',
        pattern: 'sunburst',
        badgeText: 'CHASE',
      });
    }
    if (/gamer|jogo|playstation|xbox|nintendo|minecraft|roblox|streamer/.test(txt)) {
      return normalizeSuggestion({
        title: customName || 'PLAYER ONE',
        category: 'GAMER EDITION',
        number: num,
        subTitle: 'LEVEL MÁXIMO',
        backHeadline: 'MODO LENDÁRIO',
        backDesc: 'Pronto para dominar a estante gamer! Peça personalizada feita à mão.',
        primaryColor: '#7c3aed',
        secondaryColor: '#22d3ee',
        darkColor: '#0f172a',
        lightColor: '#f5f3ff',
        pattern: 'grid',
        badgeText: 'SPECIAL',
      });
    }
    if (/pet|cachorr|gat|dog|cat|bichinh/.test(txt)) {
      return normalizeSuggestion({
        title: customName || 'MELHOR AMIGO',
        category: 'POP PETS',
        number: num,
        subTitle: 'FOFURA PURA',
        backHeadline: 'COMPANHEIRO FIEL',
        backDesc: 'Retrato artesanal do seu pet querido em caixa colecionável exclusiva.',
        primaryColor: '#ea580c',
        secondaryColor: '#fde047',
        darkColor: '#431407',
        lightColor: '#fff7ed',
        pattern: 'stars',
        badgeText: 'EXCLUSIVO',
      });
    }
    if (/kawaii|princesa|fofo|fofa|rosa|unicorn|barbie/.test(txt)) {
      return normalizeSuggestion({
        title: customName || 'PRINCESA POP',
        category: 'KAWAII POP',
        number: num,
        subTitle: 'DOCE ENCANTO',
        backHeadline: 'MUNDO MÁGICO',
        backDesc: 'Peça artesanal cheia de brilho e delicadeza feita especialmente para você.',
        primaryColor: '#ec4899',
        secondaryColor: '#c084fc',
        darkColor: '#831843',
        lightColor: '#fdf2f8',
        pattern: 'stars',
        badgeText: 'DIAMOND',
      });
    }
    if (/m[úu]sic|rock|cantor|banda|viol[ãa]o|guitar/.test(txt)) {
      return normalizeSuggestion({
        title: customName || 'ROCKSTAR',
        category: 'POP ROCKS',
        number: num,
        subTitle: 'SHOW EXCLUSIVO',
        backHeadline: 'TURNÊ MUNDIAL',
        backDesc: 'Edição colecionável inspirada na música e nos palcos.',
        primaryColor: '#e11d48',
        secondaryColor: '#facc15',
        darkColor: '#18181b',
        lightColor: '#fff1f2',
        pattern: 'halftone',
        badgeText: 'LIMITADA',
      });
    }

    return normalizeSuggestion({
      title: customName || 'MEU PERSONAGEM',
      category: 'EDIÇÃO CUSTOM',
      number: num,
      subTitle: 'PEÇA EXCLUSIVA',
      backHeadline: 'FEITO SOB ENCOMENDA',
      backDesc: 'Boneco colecionável artesanal produzido especialmente sob medida.',
      primaryColor: '#2563eb',
      secondaryColor: '#facc15',
      darkColor: '#0f172a',
      lightColor: '#eff6ff',
      pattern: 'halftone',
      badgeText: 'EXCLUSIVO',
    });
  }

  return {
    getStoredApiKey,
    saveApiKey,
    generateBriefingWithGemini,
    generateArtWithGemini,
    generateOfflineSuggestion,
  };
});
