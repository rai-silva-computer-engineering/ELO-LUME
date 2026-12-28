import { marked } from 'marked';
import DOMPurify from 'dompurify';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import mermaid from 'mermaid';

let stylesInjected = false;
let mermaidInitialized = false;
let mermaidCounter = 0;

marked.setOptions({
  gfm: true,
  breaks: true,
});

function ensureEditorialStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  stylesInjected = true;
  const style = document.createElement('style');
  style.id = 'elolume-editorial-prose-styles';
  style.textContent = `
    .elolume-rich-prose {
      color: #0f172a;
      font-size: 15px;
      line-height: 1.75;
      word-break: break-word;
    }
    .elolume-rich-prose h1 {
      font-size: 1.65rem;
      font-weight: 800;
      color: #0f172a;
      margin: 1.25rem 0 0.65rem;
      line-height: 1.25;
    }
    .elolume-rich-prose h2 {
      font-size: 1.3rem;
      font-weight: 700;
      color: #0f172a;
      margin: 1.15rem 0 0.55rem;
      padding-bottom: 0.3rem;
      border-bottom: 1px solid #e2e8f0;
    }
    .elolume-rich-prose h3 {
      font-size: 1.1rem;
      font-weight: 700;
      color: #1e293b;
      margin: 1rem 0 0.45rem;
    }
    .elolume-rich-prose p {
      margin: 0.65rem 0;
    }
    .elolume-rich-prose ul,
    .elolume-rich-prose ol {
      margin: 0.65rem 0;
      padding-left: 1.45rem;
    }
    .elolume-rich-prose ul {
      list-style-type: disc;
    }
    .elolume-rich-prose ol {
      list-style-type: decimal;
    }
    .elolume-rich-prose li {
      margin: 0.25rem 0;
    }
    .elolume-rich-prose blockquote {
      margin: 0.9rem 0;
      padding: 0.65rem 1rem;
      border-left: 3px solid #d97706;
      background: #fffdf7;
      color: #334155;
      border-radius: 0 0.75rem 0.75rem 0;
    }
    .elolume-rich-prose code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.88em;
      background: #f1f5f9;
      color: #0f172a;
      padding: 0.12rem 0.38rem;
      border-radius: 0.375rem;
      border: 1px solid #e2e8f0;
    }
    .elolume-rich-prose pre {
      margin: 0.9rem 0;
      padding: 0.9rem 1rem;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 0.85rem;
      overflow-x: auto;
    }
    .elolume-rich-prose pre code {
      background: transparent;
      border: none;
      padding: 0;
      font-size: 0.86rem;
      line-height: 1.55;
    }
    .elolume-rich-prose table {
      width: 100%;
      table-layout: auto;
      border-collapse: collapse;
      margin: 1.1rem 0;
      font-size: 0.9rem;
      border: 1px solid #cbd5e1;
      background: #ffffff;
    }
    .elolume-rich-prose th {
      background: #f8fafc;
      color: #0f172a;
      font-weight: 700;
      text-align: left;
      padding: 0.6rem 0.85rem;
      border: 1px solid #cbd5e1;
      vertical-align: middle;
      word-break: normal;
      overflow-wrap: normal;
    }
    .elolume-rich-prose td {
      padding: 0.6rem 0.85rem;
      border: 1px solid #e2e8f0;
      color: #334155;
      vertical-align: middle;
      word-break: normal;
      overflow-wrap: break-word;
    }
    .elolume-rich-prose th:first-child,
    .elolume-rich-prose td:first-child {
      white-space: nowrap;
      font-weight: 600;
    }
    .elolume-rich-prose th:nth-child(2),
    .elolume-rich-prose td:nth-child(2) {
      min-width: 7.5rem;
    }
    .elolume-rich-prose hr {
      border: 0;
      border-top: 1px solid #e2e8f0;
      margin: 1.2rem 0;
    }
    .elolume-math-block {
      margin: 1rem 0;
      padding: 0.85rem 1rem;
      background: #fffdf7;
      border: 1px solid #fde68a;
      border-radius: 0.85rem;
      overflow-x: auto;
      text-align: center;
    }
    .elolume-math-inline {
      display: inline-block;
      vertical-align: middle;
    }
    .elolume-figure {
      margin: 1.5rem auto;
      text-align: center;
      max-width: 100%;
    }
    .elolume-figure img {
      display: block;
      margin: 0 auto;
      max-width: 100%;
      max-height: 560px;
      height: auto;
      object-fit: contain;
      mix-blend-mode: multiply;
    }
    .elolume-figure figcaption {
      margin-top: 0.55rem;
      font-size: 0.85rem;
      line-height: 1.45;
      color: #475569;
      text-align: center;
      font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
    }
    .elolume-figure figcaption strong {
      color: #0f172a;
      font-weight: 700;
    }
    .elolume-mermaid-host {
      margin: 1rem 0;
      padding: 1rem;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 0.95rem;
      overflow-x: auto;
      display: flex;
      justify-content: center;
    }
    .elolume-mermaid-host svg {
      max-width: 100%;
      height: auto;
    }
    .elolume-mermaid-error {
      width: 100%;
      font-size: 0.78rem;
      color: #92400e;
      background: #fffbeb;
      border: 1px solid #fde68a;
      border-radius: 0.65rem;
      padding: 0.65rem 0.85rem;
    }
  `;
  document.head.appendChild(style);
}

function ensureMermaid() {
  if (mermaidInitialized) return;
  mermaidInitialized = true;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
    themeVariables: {
      primaryColor: '#FFFBEB',
      primaryBorderColor: '#D97706',
      primaryTextColor: '#0F172A',
      secondaryColor: '#EFF6FF',
      secondaryBorderColor: '#3B82F6',
      secondaryTextColor: '#0F172A',
      tertiaryColor: '#F8FAFC',
      lineColor: '#475569',
      textColor: '#0F172A',
      mainBkg: '#FFFDF7',
      nodeBorder: '#D97706',
    },
  });
}

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderEditorialHtml(rawText) {
  ensureEditorialStyles();
  const source = String(rawText || '');
  if (!source.trim()) {
    return '<p class="text-slate-400 italic text-sm">(Página sem conteúdo ainda)</p>';
  }

  const mermaidBlocks = [];
  const mathBlocks = [];
  const mathInlines = [];

  // 1. Proteger blocos ```mermaid ... ```
  let work = source.replace(/```mermaid[ \t]*\r?\n([\s\S]*?)```/gi, (_, code) => {
    const idx = mermaidBlocks.push(code.trim()) - 1;
    return `\n\nELOLUME_MERMAID_BLOCK_${idx}_TOKEN\n\n`;
  });

  // 2. Proteger fórmulas em bloco $$ ... $$
  work = work.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => {
    const idx = mathBlocks.push(expr.trim()) - 1;
    return `\n\nELOLUME_MATH_BLOCK_${idx}_TOKEN\n\n`;
  });

  // 3. Proteger fórmulas inline $ ... $ (evitando valores monetários como R$ 10 ou $50)
  work = work.replace(/(^|[^\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g, (full, prefix, expr) => {
    const cleaned = expr.trim();
    if (!cleaned || /^\d+([.,]\d+)?$/.test(cleaned)) {
      return full;
    }
    const idx = mathInlines.push(cleaned) - 1;
    return `${prefix}ELOLUME_MATH_INLINE_${idx}_TOKEN`;
  });

  // 4. Converter Markdown (GFM) e sanitizar com DOMPurify
  const rawHtml = marked.parse(work);
  let safeHtml = DOMPurify.sanitize(rawHtml, {
    USE_PROFILES: { html: true },
    FORBID_ATTR: ['class', 'id', 'style'],
    FORBID_TAGS: [
      'button',
      'input',
      'textarea',
      'select',
      'option',
      'form',
      'label',
      'iframe',
      'script',
      'style',
      'object',
      'embed',
    ],
  });

  // 5. Reinserir fórmulas em bloco via KaTeX
  safeHtml = safeHtml.replace(
    /(?:<p>)?ELOLUME_MATH_BLOCK_(\d+)_TOKEN(?:<\/p>)?/g,
    (_, idxStr) => {
      const expr = mathBlocks[Number(idxStr)] || '';
      try {
        const rendered = katex.renderToString(expr, {
          displayMode: true,
          throwOnError: false,
          strict: false,
        });
        return `<div class="elolume-math-block">${rendered}</div>`;
      } catch {
        return `<pre><code>$$${escapeAttr(expr)}$$</code></pre>`;
      }
    }
  );

  // 6. Reinserir fórmulas inline via KaTeX
  safeHtml = safeHtml.replace(/ELOLUME_MATH_INLINE_(\d+)_TOKEN/g, (_, idxStr) => {
    const expr = mathInlines[Number(idxStr)] || '';
    try {
      const rendered = katex.renderToString(expr, {
        displayMode: false,
        throwOnError: false,
        strict: false,
      });
      return `<span class="elolume-math-inline">${rendered}</span>`;
    } catch {
      return `<code>$${escapeAttr(expr)}$</code>`;
    }
  });

  // 7. Reinserir hosts de diagramas Mermaid para hidratação SVG
  safeHtml = safeHtml.replace(
    /(?:<p>)?ELOLUME_MERMAID_BLOCK_(\d+)_TOKEN(?:<\/p>)?/g,
    (_, idxStr) => {
      const code = mermaidBlocks[Number(idxStr)] || '';
      const encoded = encodeURIComponent(code);
      return `<div class="elolume-mermaid-host" data-mermaid-code="${escapeAttr(encoded)}"><span class="text-xs text-slate-400">Desenhando diagrama...</span></div>`;
    }
  );

  // Converter imagens em blocos <figure> de livro impresso (mescladas na página + legenda)
  safeHtml = safeHtml.replace(
    /<p>\s*(<img\s+[^>]*>)\s*<\/p>/gi,
    (_, imgTag) => {
      const altMatch = imgTag.match(/alt="([^"]*)"/i);
      const rawAlt = altMatch ? altMatch[1].trim() : '';
      let captionHtml = '';
      if (rawAlt) {
        const formattedAlt = rawAlt.replace(
          /^((?:Figura|Imagem|Quadro|Tabela|Ilustra[cç][aã]o)\s+[^:–-]+[:–-]?)/i,
          '<strong>$1</strong>'
        );
        captionHtml = `<figcaption>${formattedAlt}</figcaption>`;
      }
      return `<figure class="elolume-figure">${imgTag}${captionHtml}</figure>`;
    }
  );

  return safeHtml;
}

export async function hydrateEditorialDiagrams(container) {
  if (!container) return;
  const hosts = container.querySelectorAll('.elolume-mermaid-host[data-mermaid-code]');
  if (!hosts.length) return;

  ensureMermaid();

  for (const host of hosts) {
    if (host.dataset.rendered === 'true') continue;
    const rawEncoded = host.dataset.mermaidCode || '';
    let code = '';
    try {
      code = decodeURIComponent(rawEncoded);
    } catch {
      code = rawEncoded;
    }
    if (!code.trim()) continue;

    const diagramId = `elolume-mmd-${++mermaidCounter}`;
    try {
      const { svg } = await mermaid.render(diagramId, code);
      host.innerHTML = svg;
      host.dataset.rendered = 'true';
    } catch (err) {
      // Remove elemento temporário que o Mermaid possa deixar no DOM em caso de erro de sintaxe
      const stale = document.getElementById(`d${diagramId}`);
      if (stale) stale.remove();
      host.innerHTML = `
        <div class="elolume-mermaid-error">
          <strong>Diagrama em edição:</strong> verifique a sintaxe Mermaid abaixo para desenhar o gráfico.
          <pre class="mt-2 text-xs text-slate-700 bg-white p-2 rounded border border-amber-200 overflow-x-auto">${escapeAttr(code)}</pre>
        </div>
      `;
    }
  }
}

export const EDITORIAL_SNIPPETS = {
  formula_block: {
    label: '∑ Fórmula',
    snippet: '\n$$\nE = mc^2\n$$\n',
  },
  formula_inline: {
    label: '$x$ Inline',
    snippet: ' $\\Delta S \\ge 0$ ',
  },
  diagram: {
    label: '◈ Diagrama',
    snippet:
      '\n```mermaid\nflowchart LR\n  A[Ideia Inicial] --> B[Estrutura e Método]\n  B --> C{Revisão}\n  C -->|Aprovado| D[Publicação na EloLume]\n```\n',
  },
  table: {
    label: '⊞ Tabela',
    snippet:
      '\n| Conceito | Descrição |\n| --- | --- |\n| Item 1 | Explicação objetiva |\n| Item 2 | Explicação objetiva |\n',
  },
  code: {
    label: '</> Código',
    snippet: '\n```javascript\n// Exemplo de código\nconst luz = "EloLume";\n```\n',
  },
  quote: {
    label: '❝ Citação',
    snippet: '\n> Digite aqui uma citação ou destaque importante.\n',
  },
  heading: {
    label: 'H2 Subtítulo',
    snippet: '\n## Subtítulo da seção\n',
  },
  bold: {
    label: 'B',
    snippet: '**texto em destaque**',
  },
};
