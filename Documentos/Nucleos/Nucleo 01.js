import { escapeHtml, normalizeText } from '../utils/domSafe.js';
import { renderHeaderNucleo } from '../components/HeaderNucleo.js';
import { renderSubcategoryCard } from '../components/SubcategoryCard.js';
import { renderContentColumn } from '../components/ContentSection.js';
import { renderContextualAIPanel } from '../components/ContextualAIPanel.js';

function filterSubcategories(subcategories, query) {
  if (!query) return subcategories;
  return subcategories.filter(sub => {
    const text = normalizeText(`${sub.title} ${sub.summary} ${sub.slug}`);
    return text.includes(query);
  });
}

function filterItems(items, query, activeSubcategorySlug) {
  return items.filter(item => {
    const matchSub = !activeSubcategorySlug || item.subcategorySlug === activeSubcategorySlug;
    if (!matchSub) return false;
    if (!query) return true;
    const text = normalizeText(
      `${item.title} ${item.description} ${item.author} ${item.subcategoryName} ${(item.tags || []).join(' ')}`
    );
    return text.includes(query);
  });
}

function renderSubcategorySlotModal(subcategory) {
  if (!subcategory) return '';
  return `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
      data-action="close-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="n01-sub-modal-title"
    >
      <div class="n01-glass rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5 n01-fade-in">
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-1">
            <span class="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
              Rota Preparada · Subcategoria ${String(subcategory.order).padStart(2, '0')}
            </span>
            <h2 id="n01-sub-modal-title" class="font-editorial font-bold text-xl text-white pt-1">
              ${escapeHtml(subcategory.title)}
            </h2>
          </div>
          <button
            type="button"
            data-action="close-subcategory-modal"
            aria-label="Fechar modal"
            class="p-1.5 rounded-lg text-slate-400 hover:bg-white/10"
          >✕</button>
        </div>

        <p class="text-xs text-slate-300 leading-relaxed">
          ${escapeHtml(subcategory.summary)}
        </p>

        <div class="p-4 rounded-2xl bg-[#071028] border border-cyan-500/20 space-y-1.5 text-xs">
          <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Estrutura Modular Reservada</div>
          <div><span class="font-semibold text-slate-300">Slug:</span> <code class="text-cyan-300">${escapeHtml(subcategory.slug)}</code></div>
          <div><span class="font-semibold text-slate-300">Rota:</span> <code class="text-indigo-300">${escapeHtml(subcategory.route)}</code></div>
          <div class="text-[11px] text-slate-400 pt-1">
            A página interna desta subcategoria será acoplada aqui na próxima etapa, sem alterar o núcleo principal.
          </div>
        </div>

        <div class="flex flex-wrap justify-end gap-2 pt-1">
          <button
            type="button"
            data-action="filter-by-subcategory"
            data-slug="${escapeHtml(subcategory.slug)}"
            class="px-4 py-2 rounded-xl border border-cyan-500/30 hover:border-cyan-400 text-xs font-semibold text-slate-200 transition"
          >
            Filtrar conteúdos na página
          </button>
          <button
            type="button"
            data-action="open-ai-for-subcategory"
            data-slug="${escapeHtml(subcategory.slug)}"
            class="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white text-xs font-semibold transition"
          >
            Consultar Assistente IA
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderItemDetailModal(item) {
  if (!item) return '';
  return `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
      data-action="close-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="n01-item-modal-title"
    >
      <div class="n01-glass rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl space-y-4 n01-fade-in">
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300">
                ${escapeHtml(item.badge)}
              </span>
              <span class="text-xs font-semibold text-indigo-300">
                ${escapeHtml(item.subcategoryName)}
              </span>
            </div>
            <h2 id="n01-item-modal-title" class="font-editorial font-bold text-xl text-white pt-1">
              ${escapeHtml(item.title)}
            </h2>
          </div>
          <button
            type="button"
            data-action="close-item-modal"
            aria-label="Fechar detalhes do conteúdo"
            class="p-1.5 rounded-lg text-slate-400 hover:bg-white/10"
          >✕</button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-[#071028] border border-cyan-500/15 text-xs">
          <div>
            <span class="block text-[10px] uppercase font-bold text-slate-400">Autor / Origem</span>
            <span class="font-semibold text-white">${escapeHtml(item.author)}</span>
          </div>
          <div>
            <span class="block text-[10px] uppercase font-bold text-slate-400">Formato</span>
            <span class="font-semibold text-white">${escapeHtml(item.format)}</span>
          </div>
          <div>
            <span class="block text-[10px] uppercase font-bold text-slate-400">Extensão</span>
            <span class="font-semibold text-white">${escapeHtml(item.duration)}</span>
          </div>
        </div>

        <p class="text-sm text-slate-300 leading-relaxed">
          ${escapeHtml(item.description)}
        </p>

        <div class="flex flex-wrap gap-1.5">
          ${(item.tags || [])
            .map(
              tag => `
            <span class="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-300">
              #${escapeHtml(tag)}
            </span>
          `
            )
            .join('')}
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t border-white/10">
          <button
            type="button"
            data-action="open-ai-for-subcategory"
            data-slug="${escapeHtml(item.subcategorySlug)}"
            class="px-4 py-2 rounded-xl border border-cyan-500/30 hover:border-cyan-400 text-xs font-semibold text-slate-200 transition"
          >
            Estudar com IA Contextual
          </button>
          <button
            type="button"
            data-action="close-item-modal"
            class="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 text-xs font-bold"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderFilterableSections({ subcategories, sections, state }) {
  const normalizedQuery = normalizeText(state.searchQuery);
  const allItems = [
    ...sections.featured,
    ...sections.courses,
    ...sections.videos,
    ...sections.research,
    ...sections.projects
  ];

  const filteredSubcategories = filterSubcategories(subcategories, normalizedQuery);
  const filteredFeatured = filterItems(sections.featured, normalizedQuery, state.activeSubcategorySlug);
  const filteredCourses = filterItems(sections.courses, normalizedQuery, state.activeSubcategorySlug);
  const filteredVideos = filterItems(sections.videos, normalizedQuery, state.activeSubcategorySlug);
  const filteredResearch = filterItems(sections.research, normalizedQuery, state.activeSubcategorySlug);
  const filteredProjects = filterItems(sections.projects, normalizedQuery, state.activeSubcategorySlug);

  return {
    subcategoriesHtml: `
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-xs font-bold uppercase tracking-wider text-cyan-300">
          Subcategorias do Núcleo 01 (${filteredSubcategories.length} de ${subcategories.length})
        </h2>
        <span class="text-[11px] text-slate-400">Clique em uma subcategoria para explorar ou filtrar</span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
        ${
          filteredSubcategories.length > 0
            ? filteredSubcategories
                .map(sub => {
                  const count = allItems.filter(i => i.subcategorySlug === sub.slug).length;
                  return renderSubcategoryCard(sub, {
                    isActiveFilter: state.activeSubcategorySlug === sub.slug,
                    itemCount: count
                  });
                })
                .join('')
            : `<div class="col-span-full n01-glass rounded-2xl p-6 text-center text-xs text-slate-400">Nenhuma subcategoria encontrada para "${escapeHtml(state.searchQuery)}".</div>`
        }
      </div>
    `,
    contentGridHtml: `
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        ${renderContentColumn({
          id: 'sec-destaques',
          title: 'Destaques do Núcleo',
          iconSvg: `<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>`,
          items: filteredFeatured,
          actionLabel: 'Ler destaque'
        })}

        ${renderContentColumn({
          id: 'sec-cursos',
          title: 'Cursos e Aprendizagem',
          iconSvg: `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 14l9-5-9-5-9 5 9 5z"/><path stroke-linecap="round" stroke-linejoin="round" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/></svg>`,
          items: filteredCourses,
          actionLabel: 'Iniciar curso'
        })}

        ${renderContentColumn({
          id: 'sec-videos',
          title: 'Vídeos e Aulas',
          iconSvg: `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/><path stroke-linecap="round" stroke-linejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`,
          items: filteredVideos,
          actionLabel: 'Assistir agora'
        })}

        ${renderContentColumn({
          id: 'sec-pesquisas',
          title: 'Pesquisas e Publicações',
          iconSvg: `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>`,
          items: filteredResearch,
          variant: 'compact-list'
        })}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div class="lg:col-span-5">
          ${renderContentColumn({
            id: 'sec-projetos',
            title: 'Projetos e Inovação',
            iconSvg: `<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/></svg>`,
            items: filteredProjects,
            variant: 'compact-list'
          })}
        </div>

        <div class="lg:col-span-7 n01-hero-bg rounded-3xl border border-cyan-500/25 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div class="space-y-1.5">
            <span class="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
              Prática & Colaboração
            </span>
            <h2 class="font-editorial font-bold text-xl text-white">
              Transforme conhecimento em soluções.
            </h2>
            <p class="text-xs text-slate-300 leading-relaxed max-w-md">
              Estruture ideias, valide protótipos e utilize a IA Contextual no modo Resolver para planejar seu próximo projeto de engenharia.
            </p>
          </div>
          <button
            type="button"
            data-action="open-ai-mode"
            data-mode="resolver"
            class="px-5 py-2.5 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 hover:from-cyan-300 hover:to-indigo-400 text-slate-950 text-xs font-bold shadow-lg shadow-cyan-500/20 transition shrink-0"
          >
            Planejar Projeto →
          </button>
        </div>
      </div>
    `
  };
}

export function renderNucleo01Page({ meta, subcategories, sections, state }) {
  const allItems = [
    ...sections.featured,
    ...sections.courses,
    ...sections.videos,
    ...sections.research,
    ...sections.projects
  ];

  const { subcategoriesHtml, contentGridHtml } = renderFilterableSections({
    subcategories,
    sections,
    state
  });

  const activeSubObj = subcategories.find(s => s.slug === state.activeSubcategorySlug) || null;
  const modalSubObj = subcategories.find(s => s.slug === state.modalSubcategorySlug) || null;
  const modalItemObj = allItems.find(i => i.id === state.modalItemId) || null;

  return `
    ${renderHeaderNucleo({
      meta,
      searchQuery: state.searchQuery,
      activeSubcategorySlug: state.activeSubcategorySlug
    })}

    <main class="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <section class="n01-hero-bg rounded-3xl border border-cyan-500/25 p-6 sm:p-9 lg:p-10 relative overflow-hidden shadow-2xl">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative z-10">
          <div class="lg:col-span-7 space-y-4">
            <span class="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
              <span class="w-2 h-2 rounded-full bg-cyan-400"></span>
              ${escapeHtml(meta.code)}
            </span>

            <h1 class="font-editorial text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight">
              ${escapeHtml(meta.title)}
            </h1>

            <p class="text-sm sm:text-base text-slate-200/90 max-w-2xl leading-relaxed">
              ${escapeHtml(meta.description)}
            </p>

            <div class="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#sec-subcategorias"
                class="px-5 py-2.5 rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-slate-950 text-xs sm:text-sm font-bold shadow-lg shadow-cyan-500/25 transition inline-flex items-center gap-2"
              >
                <span>Explorar este núcleo</span>
                <span aria-hidden="true">→</span>
              </a>
              ${
                activeSubObj
                  ? `
                    <span class="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-semibold">
                      Filtro: ${escapeHtml(activeSubObj.title)}
                      <button type="button" data-action="clear-subcategory-filter" aria-label="Remover filtro" class="hover:text-white">✕</button>
                    </span>
                  `
                  : ''
              }
            </div>
          </div>

          <div class="lg:col-span-5 flex flex-col items-end justify-between gap-4">
            <div class="w-full max-w-xs mx-auto lg:ml-auto lg:mr-0 opacity-90">
              <svg viewBox="0 0 320 180" class="w-full h-auto drop-shadow-[0_0_24px_rgba(34,211,238,0.35)]" fill="none">
                <circle cx="195" cy="90" r="72" stroke="#22d3ee" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="5 5"/>
                <circle cx="195" cy="90" r="54" stroke="#38bdf8" stroke-opacity="0.55" stroke-width="1.5"/>
                <ellipse cx="195" cy="90" rx="54" ry="22" stroke="#22d3ee" stroke-opacity="0.45" stroke-width="1.2"/>
                <ellipse cx="195" cy="90" rx="22" ry="54" stroke="#818cf8" stroke-opacity="0.45" stroke-width="1.2"/>
                <path d="M40 90h62l18-24h24" stroke="#22d3ee" stroke-width="2" stroke-linecap="round"/>
                <path d="M55 122h48l16 18h28" stroke="#818cf8" stroke-width="2" stroke-linecap="round"/>
                <circle cx="195" cy="90" r="8" fill="#22d3ee"/>
                <circle cx="144" cy="66" r="4" fill="#38bdf8"/>
                <circle cx="147" cy="140" r="4" fill="#818cf8"/>
                <circle cx="242" cy="65" r="4" fill="#22d3ee"/>
                <circle cx="235" cy="122" r="4" fill="#38bdf8"/>
              </svg>
            </div>
            <p class="font-editorial italic text-xs sm:text-sm text-cyan-100/90 text-right max-w-xs">
              “Conhecimento é a chave para um futuro melhor.”
            </p>
          </div>
        </div>
      </section>

      <section id="sec-subcategorias" class="space-y-3 scroll-mt-20">
        ${subcategoriesHtml}
      </section>

      <div class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div id="n01-content-grid" class="xl:col-span-9 space-y-5">
          ${contentGridHtml}
        </div>

        <div class="xl:col-span-3">
          ${renderContextualAIPanel({ aiState: state.ai, subcategories })}
        </div>
      </div>
    </main>

    <footer class="border-t border-white/10 py-5 px-6 text-center text-xs text-slate-400">
      Elolumi · Núcleo 01 — Tecnologia, Engenharia e Inovação (Módulo Independente)
    </footer>

    ${renderSubcategorySlotModal(modalSubObj)}
    ${renderItemDetailModal(modalItemObj)}
  `;
}
