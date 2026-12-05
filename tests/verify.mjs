import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const QR = require(path.join(rootDir, 'src/qrcode.js'));
const Stickers = require(path.join(rootDir, 'src/stickers.js'));
const Dieline = require(path.join(rootDir, 'src/dieline.js'));
const Templates = require(path.join(rootDir, 'src/templates.js'));
const GeminiAI = require(path.join(rootDir, 'src/gemini-ai.js'));
const Renderer = require(path.join(rootDir, 'src/renderer.js'));
const PdfExporter = require(path.join(rootDir, 'src/pdf-exporter.js'));

console.log('1. Testando presets (incluindo Jumbo 10" e Gigante 5x), custom sizes e A4 vs A3...');

const testCases = [
  { name: 'Custom Mini 50x70x40 (A4)', cfg: { width: 50, height: 70, depth: 40, paperSize: 'A4' }, expectMode: '1-sheet', expectBoxSheets: 1 },
  { name: 'Preset Mini (A4)', cfg: { ...Dieline.BOX_PRESETS.mini, paperSize: 'A4' }, expectMode: '1-sheet', expectBoxSheets: 1 },
  { name: 'Preset Pocket (A4)', cfg: { ...Dieline.BOX_PRESETS.pocket, paperSize: 'A4' }, expectMode: '2-sheets', expectBoxSheets: 2 },
  { name: 'Custom 80x115x65 (A4)', cfg: { width: 80, height: 115, depth: 65, paperSize: 'A4' }, expectMode: '2-sheets', expectBoxSheets: 2 },
  { name: 'Preset Padrão 115x160x90 (A4)', cfg: { ...Dieline.BOX_PRESETS.padrao, paperSize: 'A4' }, expectMode: '3-sheets', expectBoxSheets: 3 },
  { name: 'Custom 140x175x100 (A4)', cfg: { width: 140, height: 175, depth: 100, paperSize: 'A4' }, expectBoxSheets: 3 },
  { name: 'Custom 140x175x115 (A4)', cfg: { width: 140, height: 175, depth: 115, paperSize: 'A4' }, expectBoxSheets: 4 },
  { name: 'Preset Duplo 200x160x90 (A4)', cfg: { ...Dieline.BOX_PRESETS.duplo, paperSize: 'A4' }, expectBoxSheets: 6 },
  { name: 'Preset Super 6" 165x205x140 (A4)', cfg: { ...Dieline.BOX_PRESETS.super, paperSize: 'A4' }, expectBoxSheets: 6 },
  { name: 'Preset Jumbo 10" 230x330x215 (A4 Mosaico)', cfg: { ...Dieline.BOX_PRESETS.jumbo10, paperSize: 'A4' }, expectMode: 'mosaic', expectMosaic: true },
  { name: 'Preset Gigante 5x 575x800x450 (A4 Mosaico)', cfg: { ...Dieline.BOX_PRESETS.gigante5x, paperSize: 'A4' }, expectMode: 'mosaic', expectMosaic: true },
  { name: 'Preset Padrão em A3', cfg: { ...Dieline.BOX_PRESETS.padrao, paperSize: 'A3' } },
  { name: 'Preset Jumbo 10" em A3 Mosaico', cfg: { ...Dieline.BOX_PRESETS.jumbo10, paperSize: 'A3' }, expectMode: 'mosaic', expectMosaic: true },
  { name: 'Preset Gigante 5x em A3 Mosaico', cfg: { ...Dieline.BOX_PRESETS.gigante5x, paperSize: 'A3' }, expectMode: 'mosaic', expectMosaic: true },
];

for (const tc of testCases) {
  const dl = Dieline.computeDieline(tc.cfg);
  assert.equal(dl.overflowWarnings.length, 0, `${tc.name} não deve ter warnings de estouro: ${dl.overflowWarnings.join('; ')}`);
  if (tc.expectMode) {
    assert.equal(dl.mode, tc.expectMode, `${tc.name} esperava modo ${tc.expectMode}, obteve ${dl.mode}`);
  }
  if (tc.expectMosaic) {
    assert.equal(dl.isMosaic, true, `${tc.name} deveria ativar Mosaico (isMosaic === true)`);
  }
  if (tc.expectBoxSheets) {
    assert.equal(dl.boxSheetCount, tc.expectBoxSheets, `${tc.name} esperava ${tc.expectBoxSheets} folhas da caixa, obteve ${dl.boxSheetCount}`);
  }

  for (const sheet of dl.sheets) {
    const b = sheet.bounds;
    assert.ok(b.minX >= 5, `${tc.name} / ${sheet.title}: margem esquerda ${b.minX} < 5mm`);
    assert.ok(b.minY >= 5, `${tc.name} / ${sheet.title}: margem superior ${b.minY} < 5mm`);
    assert.ok(sheet.pageW - b.maxX >= 5, `${tc.name} / ${sheet.title}: margem direita ${sheet.pageW - b.maxX} < 5mm`);
    assert.ok(sheet.pageH - b.maxY >= 5, `${tc.name} / ${sheet.title}: margem inferior ${sheet.pageH - b.maxY} < 5mm`);

    const vec = Renderer.computeSheetVectors(sheet);
    const hasVectors = sheet.mosaic
      ? (vec.cutLines.length + vec.seamLines.length + vec.regCrosses.length) > 0
      : vec.cutLines.length > 0;
    assert.ok(vec && hasVectors, `${tc.name} / ${sheet.title}: deve possuir geometria vetorial de corte ou emenda`);
  }
  console.log(`   ✓ ${tc.name}: ${dl.modeLabel} (${dl.totalSheetCount} folhas totais)`);
}

console.log('2. Verificando caixa padrão 115x160x90 (Frente + Lat. Dir. juntas + Acetato + Berço Interno)...');
const std = Dieline.computeDieline(Dieline.BOX_PRESETS.padrao);
assert.equal(std.boxSheetCount, 3);
assert.equal(std.totalSheetCount, 5); // 3 da caixa + 1 molde acetato + 1 berço interno
const sheet1 = std.sheets[0];
assert.equal(sheet1.orientation, 'landscape');
const panelIdsOnSheet1 = sheet1.pieces[0].panels.map((p) => p.id);
assert.deepEqual(panelIdsOnSheet1, ['front', 'right']);
assert.ok(sheet1.pieces[0].windowLocal && !sheet1.pieces[0].windowLocal.openRight, 'Visor em L deve ser contínuo na Folha 1');
assert.ok(std.sheets.some((s) => s.kind === 'acetate'), 'Deve incluir folha de molde de acetato');
assert.ok(std.sheets.some((s) => s.kind === 'insert'), 'Deve incluir folha de Berço Interno');
console.log('   ✓ Padrão 3+1+1 = 5 folhas validadas com Berço Interno');

console.log('3. Testando gerador de QR Code ISO/IEC 18004 puro JS e 42+ Stickers...');
const qrShort = QR.generateMatrix('https://instagram.com/funko');
const qrLong = QR.generateMatrix('https://wa.me/5511999999999?text=orcamento-funko-personalizado');
for (const [label, qr] of [['Curto', qrShort], ['Longo', qrLong]]) {
  assert.ok(qr && qr.size >= 21, `QR ${label} deve ter size >= 21`);
  assert.equal(qr.modules.length, qr.size, `QR ${label} deve ser matriz quadrada`);
  assert.equal(qr.modules[0][0], true, `QR ${label} finder top-left`);
  assert.equal(qr.modules[0][qr.size - 1], true, `QR ${label} finder top-right`);
  assert.equal(qr.modules[qr.size - 1][0], true, `QR ${label} finder bottom-left`);
}
assert.ok(Stickers.STICKERS.length >= 42, `Deve haver >= 42 stickers (atual: ${Stickers.STICKERS.length})`);
assert.ok(Stickers.CATEGORIES.length >= 4, 'Deve haver pelo menos 4 categorias de stickers');
const coveredCats = new Set(Stickers.STICKERS.map((s) => s.category));
for (const cat of Stickers.CATEGORIES.filter((c) => c.id !== 'all')) {
  assert.ok(coveredCats.has(cat.id), `Categoria ${cat.id} deve possuir stickers`);
}
console.log(`   ✓ QR Code (v${qrShort.version} / v${qrLong.version}) e ${Stickers.STICKERS.length} stickers em ${coveredCats.size} categorias validados`);

console.log('4. Testando templates, efeitos de texto, Gemini offline IA e detector de colisão com o visor...');
for (const tplInfo of Templates.TEMPLATE_LIST) {
  const res = Templates.applyTemplate(tplInfo.id, std);
  assert.ok(res.panelBackgrounds.front && res.panelBackgrounds.back, `Template ${tplInfo.id} faltando fundos`);
  if (tplInfo.id !== 'blank') {
    assert.ok(res.objects.length >= 12, `Template ${tplInfo.id} deve gerar objetos em todas as faces`);
  }
}
assert.ok(Templates.FONT_CATALOG.length >= 14, 'Catálogo deve ter >= 14 fontes');
assert.ok(Templates.TEXT_EFFECT_PRESETS.length >= 6, 'Deve ter >= 6 presets de efeito de texto');

const offlineAi = GeminiAI.generateOfflineSuggestion('Enfermeira Ana #12');
const aiApplied = Templates.applyAiSuggestionToBox(offlineAi, std);
assert.ok(aiApplied.panelBackgrounds.front && aiApplied.objects.length >= 8, 'Sugestão IA offline deve popular fundos e objetos');

assert.equal(typeof Renderer.detectWindowCollisions, 'function', 'Renderer.detectWindowCollisions deve existir');
const cleanTemplate = Templates.applyTemplate('heroi', std);
const cleanCollisions = Renderer.detectWindowCollisions({ objects: cleanTemplate.objects }, std);
assert.equal(cleanCollisions.length, 0, `Template limpo não deveria colidir com o visor, mas retornou ${cleanCollisions.length}`);

// Colocar um objeto propositalmente no centro do visor frontal para testar detecção
const frontWin = std.master.window;
const collidingObj = {
  id: 'test_win_collide',
  type: 'sticker',
  name: 'Sticker no Visor',
  x: frontWin.x + frontWin.w / 2,
  y: frontWin.y + frontWin.h / 2,
  w: 25,
  h: 25,
  rotation: 0,
};
const hitCollisions = Renderer.detectWindowCollisions({ objects: [collidingObj] }, std);
assert.ok(hitCollisions.length >= 1, 'Deveria detectar colisão quando um objeto invade a área de recorte do visor');
console.log('   ✓ Templates, IA offline e detector de colisão com visor validados');

console.log('5. Testando geração binária de PDF 1.4 A4 e A3 + Marcas Silhouette + Berço + Mosaico...');
const dummyJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);

const a3Dl = Dieline.computeDieline({ ...Dieline.BOX_PRESETS.jumbo10, paperSize: 'A3' });
const mixedSheets = [...std.sheets, a3Dl.sheets[0]]; // inclui A4 padrão + berço + acetato + A3 mosaico
const pageInputs = mixedSheets.map((sheet) => ({
  kind: sheet.kind,
  pageWmm: sheet.pageW,
  pageHmm: sheet.pageH,
  footerMode: sheet.footerMode,
  guidesMode: 'full',
  silhouetteMarks: true,
  jpegBytes: dummyJpeg,
  jpegW: 100,
  jpegH: 100,
  vectors: Renderer.computeSheetVectors(sheet),
}));
const pdfBytes = PdfExporter.buildPdfFromPages(pageInputs);
const pdfStr = Buffer.from(pdfBytes).toString('latin1');

assert.ok(pdfStr.startsWith('%PDF-1.4\n'), 'PDF deve iniciar com %PDF-1.4');
assert.ok(pdfStr.includes(`/Count ${mixedSheets.length}`), 'PDF deve declarar contagem exata de páginas');
assert.ok(pdfStr.includes('/MediaBox [0 0 841.89 595.276]'), 'Deve conter MediaBox A4 Paisagem exato em pontos');
assert.ok(pdfStr.includes('/MediaBox [0 0 595.276 841.89]'), 'Deve conter MediaBox A4 Retrato exato em pontos');
assert.ok(
  pdfStr.includes('/MediaBox [0 0 841.89 1190.551]') || pdfStr.includes('/MediaBox [0 0 1190.551 841.89]'),
  'Deve conter MediaBox A3 exato em pontos'
);
assert.ok(pdfStr.endsWith('%%EOF\n'), 'PDF deve finalizar com %%EOF');

const xrefPos = pdfStr.lastIndexOf('\nxref\n') + 1;
const startxrefMatch = pdfStr.match(/startxref\n(\d+)\n%%EOF/);
assert.ok(startxrefMatch, 'Deve conter startxref');
assert.equal(Number(startxrefMatch[1]), xrefPos, 'startxref deve apontar para o byte exato de xref');

const entryMatches = [...pdfStr.slice(xrefPos).matchAll(/^(\d{10}) 00000 n $/gm)];
assert.equal(entryMatches.length, 3 + mixedSheets.length * 3, 'Número de entradas n na tabela xref deve bater');
entryMatches.forEach((m, idx) => {
  const offset = Number(m[1]);
  const objNum = idx + 1;
  const slice = pdfStr.slice(offset, offset + 20);
  assert.ok(slice.startsWith(`${objNum} 0 obj\n`), `Offset xref do objeto ${objNum} inválido: "${slice}"`);
});
console.log(`   ✓ PDF 1.4 (${pdfBytes.length} bytes) com ${mixedSheets.length} páginas (A4 + A3 + Berço + Mosaico + Silhouette) e xref 100% exatos!`);

console.log('6. Verificando bundle dist/funko-box-studio.html...');
const bundlePath = path.join(rootDir, 'dist/funko-box-studio.html');
assert.ok(fs.existsSync(bundlePath), 'Bundle dist/funko-box-studio.html deve existir após build');
const html = fs.readFileSync(bundlePath, 'utf8');
const scriptMatches = [...html.matchAll(/<script(?:\s+src="([^"]+)")?>([\s\S]*?)<\/script>/g)];
const externalSrcs = scriptMatches.map((m) => m[1]).filter(Boolean);
assert.deepEqual(
  externalSrcs,
  ['https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js'],
  'Apenas o Tailwind allowlisted pode ser carregado externamente via <script src>'
);

// Verificar ausência de links/CSS externos de CDN (fontes, scripts, stylesheets)
const linkHrefMatches = [...html.matchAll(/<link[^>]+href="([^"]+)"/gi)].map((m) => m[1]);
assert.deepEqual(linkHrefMatches, [], `Não deve haver <link href> externo: ${linkHrefMatches.join(', ')}`);
assert.ok(!/@import\s+url\(/i.test(html), 'CSS não deve usar @import url()');

// Garantir que nenhuma URL externa indesejada de CDN exista no HTML (permitindo apenas endpoint Gemini API opcional, links do usuário ou placeholder de QR/svg xmlns)
const urls = [...html.matchAll(/https?:\/\/[^\s"'<>)]+/g)].map((m) => m[0]);
const allowedPrefixes = [
  'https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js',
  'http://www.w3.org/2000/svg',
  'https://generativelanguage.googleapis.com/',
  'https://aistudio.google.com',
  'https://instagram.com',
  'https://wa.me',
];
const forbiddenUrls = urls.filter((u) => !allowedPrefixes.some((p) => u.startsWith(p)));
assert.deepEqual(forbiddenUrls, [], `URLs externas não permitidas encontradas: ${forbiddenUrls.join(', ')}`);

// Garantir ausência de :root color overrides
assert.ok(!/:root\s*\{/.test(html), 'CSS não deve declarar overrides em :root');

// Validar sintaxe do script inlinado usando vm.Script
const inlineScript = scriptMatches.find((m) => !m[1])?.[2];
assert.ok(inlineScript && inlineScript.length > 5000, 'Script inlinado deve existir e conter todos os módulos');
new vm.Script(inlineScript, { filename: 'funko-box-studio.inline.js' });
console.log(`   ✓ Bundle HTML (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB) autossuficiente, sintaxe JS válida e CSP limpa!`);

console.log('\nTodos os testes v2 Pro passaram com sucesso!');
