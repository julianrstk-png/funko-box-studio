import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(__dirname, 'src');
const distDir = path.join(__dirname, 'dist');

const html = fs.readFileSync(path.join(srcDir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(srcDir, 'styles.css'), 'utf8');

const scripts = [
  'qrcode.js',
  'stickers.js',
  'dieline.js',
  'templates.js',
  'gemini-ai.js',
  'renderer.js',
  'pdf-exporter.js',
  'preview3d.js',
  'editor.js',
];

const bundledJs = scripts
  .map((name) => `/* === ${name} === */\n` + fs.readFileSync(path.join(srcDir, name), 'utf8'))
  .join('\n\n');

let outHtml = html.replace(
  /<link\s+rel="stylesheet"\s+href="styles\.css"\s*\/?>/,
  () => `<style>\n${css}\n</style>`
);

const scriptTagBlockRegex = scripts
  .map((s) => `<script\\s+src="${s.replace('.', '\\.')}"><\\/script>`)
  .join('\\s*');

if (!new RegExp(scriptTagBlockRegex).test(outHtml)) {
  throw new Error('Bloco de scripts não encontrado em src/index.html');
}

outHtml = outHtml.replace(
  new RegExp(scriptTagBlockRegex),
  () => `<script>\n${bundledJs}\n</script>`
);

fs.mkdirSync(distDir, { recursive: true });
const outPath = path.join(distDir, 'funko-box-studio.html');
fs.writeFileSync(outPath, outHtml, 'utf8');

console.log(`Bundle gerado com sucesso: ${outPath} (${(Buffer.byteLength(outHtml) / 1024).toFixed(1)} KB)`);
