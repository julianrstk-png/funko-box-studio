# FunkoBox Studio Pro

Criador profissional de caixas personalizadas estilo Funko Pop (estilo Canva), com escala exata **1:1 mm** para impressão em folhas **A4** e **A3**, laminação BOPP, molde de visor em acetato e **Berço Interno**.

O arquivo `index.html` na raiz do repositório já está compilado de forma autossuficiente e pronto para funcionar diretamente no **GitHub Pages** ou offline no navegador (Windows, Mac e Chromebook).

## Principais Recursos

- **Tamanhos Livres e Mosaico Automático (até 5×+):** suporte a medidas customizadas (`40–700 × 50–900 × 30–500 mm`) em papel **A4** ou **A3**, com divisão automática em grade **Mosaico**, faixa de colagem de `12 mm` e cruzetas de alinhamento `⊕`.
- **Molde de Acetato + Berço Interno:** gera automaticamente o molde do visor transparente e o suporte interno (`Berço Interno`) sob medida para o boneco.
- **42+ Stickers Vetoriais + QR Code Real:** biblioteca categorizada com gerador nativo ISO/IEC 18004 de QR Code escaneável (Instagram, WhatsApp, loja).
- **Texto e Fontes Estilo Canva:** 14 presets de fontes + upload de `.ttf/.otf/.woff2`, preenchimento sólido/gradiente, duplo contorno, profundidade 3D HQ, sombra e texto em arco.
- **Tratamento de Imagens e Logos:** **Varinha Mágica** (flood-fill externo para remover fundo), remoção global de branco e **Contorno Sticker** colorido ao redor do PNG.
- **Gemini IA Integrada + Modo Offline:** geração automática de tema, paleta e textos da caixa sem precisar de chave, ou conexão opcional com sua chave do Google AI Studio (`gemini-2.5-flash` e `gemini-2.5-flash-image`).
- **Exportação Profissional 1:1 mm:** **PDF multipágina**, **PNG 300 DPI** e **SVG em camadas** (Corte, Vinco, Visor, Emenda e marcas opcionais de registro **Silhouette / Cricut**), além de régua de conferência de `50 mm` e Preview 3D.

## Estrutura do Projeto

- `index.html`: versão autossuficiente pronta para GitHub Pages (cópia de `dist/funko-box-studio.html`).
- `src/`: código-fonte modular (`dieline.js`, `renderer.js`, `pdf-exporter.js`, `stickers.js`, `qrcode.js`, `templates.js`, `gemini-ai.js`, `preview3d.js`, `editor.js`, `index.html`, `styles.css`).
- `build.mjs`: gera o bundle único em `dist/funko-box-studio.html`.
- `tests/verify.mjs`: suíte de testes automatizados.

## Build e Testes Locais

Requer Node.js 18+:

```bash
node build.mjs
node tests/verify.mjs
```
