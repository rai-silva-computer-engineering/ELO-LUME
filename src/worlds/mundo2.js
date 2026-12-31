import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { openAuthModal } from '../components/authModal.js';
import { showToast } from '../components/toast.js';
import { mountTechLabs } from './techLabs.js';
import { mountTechXray } from './techXray.js';

const AREAS = ['Todos', 'Web', 'Sistemas', 'IA', 'Eletrônica / IoT', 'Algoritmos'];
const DIFFICULTIES = ['Iniciante', 'Intermediário', 'Avançado'];

function getInitials(name) {
  const parts = String(name || 'EL').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getQueryParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    tab: params.get('tab') || 'projetos',
    lab: params.get('lab') || 'logic',
    project: params.get('project') || '',
    view: params.get('view') || '',
  };
}

function renderMiniDiagram(project) {
  const area = String(project?.area || '');
  const isLogic =
    area === 'Eletrônica / IoT' ||
    String(project?.slug || '').includes('portas-logicas') ||
    String(project?.title || '').toLowerCase().includes('portas lógicas');

  if (isLogic) {
    return `
      <div class="h-32 rounded-xl bg-[#0F172A] border border-slate-800 p-3 flex items-center justify-center overflow-hidden">
        <svg viewBox="0 0 280 100" class="w-full h-full" aria-hidden="true">
          <defs>
            <pattern id="miniGrid" width="14" height="14" patternUnits="userSpaceOnUse">
              <path d="M 14 0 L 0 0 0 14" fill="none" stroke="rgba(148,163,184,0.12)" stroke-width="1"/>
            </pattern>
          </defs>
          <rect width="280" height="100" fill="url(#miniGrid)"/>
          <line x1="22" y1="30" x2="62" y2="30" stroke="#38BDF8" stroke-width="2"/>
          <line x1="22" y1="50" x2="62" y2="50" stroke="#64748B" stroke-width="2"/>
          <path d="M 62 22 L 84 22 A 18 18 0 0 1 84 58 L 62 58 Z" fill="#1E293B" stroke="#93C5FD" stroke-width="1.8"/>
          <line x1="102" y1="40" x2="128" y2="40" stroke="#38BDF8" stroke-width="2"/>
          <line x1="22" y1="74" x2="128" y2="74" stroke="#38BDF8" stroke-width="2"/>
          <path d="M 126 32 Q 138 56 126 80 L 150 80 Q 170 80 180 56 Q 170 32 150 32 Z" fill="#1E293B" stroke="#93C5FD" stroke-width="1.8"/>
          <line x1="180" y1="56" x2="202" y2="56" stroke="#38BDF8" stroke-width="2"/>
          <polygon points="202,42 202,70 226,56" fill="#1E293B" stroke="#93C5FD" stroke-width="1.8"/>
          <circle cx="231" cy="56" r="4" fill="#1E293B" stroke="#93C5FD" stroke-width="1.8"/>
          <line x1="235" y1="56" x2="254" y2="56" stroke="#38BDF8" stroke-width="2"/>
          <circle cx="260" cy="56" r="7" fill="#38BDF8" stroke="#BAE6FD" stroke-width="1.5"/>
        </svg>
      </div>
    `;
  }

  const blocks = Array.isArray(project?.architecture_blocks) ? project.architecture_blocks.slice(0, 4) : [];
  const labels =
    blocks.length > 0
      ? blocks.map((b) => String(b?.title || 'Bloco').split('(')[0].trim().slice(0, 14))
      : ['Cliente', 'API', 'Banco'];

  return `
    <div class="h-32 rounded-xl bg-[#F8FBFF] border border-slate-200/90 px-3 py-3 flex items-center justify-center overflow-hidden">
      <div class="flex items-center justify-center gap-1.5 w-full">
        ${labels
          .map(
            (lbl, i) => `
              <div class="flex-1 min-w-0 max-w-[74px] rounded-lg bg-white border border-slate-200 shadow-xs px-1.5 py-2 text-center">
                <div class="w-5 h-5 mx-auto mb-1 rounded-md ${
                  i === 0
                    ? 'bg-blue-50 text-blue-600'
                    : i === 1
                    ? 'bg-indigo-50 text-indigo-600'
                    : i === 2
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'bg-sky-50 text-sky-600'
                } text-[10px] font-bold flex items-center justify-center">${i + 1}</div>
                <div class="text-[10px] font-semibold text-slate-700 truncate">${escapeText(lbl)}</div>
              </div>
              ${
                i < labels.length - 1
                  ? `<span class="text-slate-400 text-xs shrink-0">→</span>`
                  : ''
              }
            `
          )
          .join('')}
      </div>
    </div>
  `;
}

function defaultProjectBlocksDraft() {
  return [
    {
      title: 'Interface / Entrada',
      subtitle: 'Camada de interação com o usuário',
      what_it_does: '',
      why_it_exists: '',
      what_breaks: '',
      code_snippet: '',
    },
    {
      title: 'Lógica / Servidor',
      subtitle: 'Processamento principal e regras de negócio',
      what_it_does: '',
      why_it_exists: '',
      what_breaks: '',
      code_snippet: '',
    },
  ];
}

export async function mount(stage, context = {}) {
  const { store, services = {} } = context;
  const db = services.db;
  const controller = new AbortController();
  const { signal } = controller;

  const initialQuery = getQueryParams();

  const state = {
    tab: ['projetos', 'lab', 'desafios'].includes(initialQuery.tab) ? initialQuery.tab : 'projetos',
    activeLab: initialQuery.lab === 'sort' ? 'sort' : 'logic',
    selectedArea: 'Todos',
    searchQuery: '',
    loading: true,
    projects: [],
    challenges: [],
    activeXrayProject: null,
    xrayCleanup: null,
    labCleanup: null,
    showProjectModal: false,
    showChallengeModal: false,
    saving: false,
    draftBlocks: defaultProjectBlocksDraft(),
  };

  function getUser() {
    return store?.getState?.()?.user || null;
  }

  function updateHeaderSearchPlaceholder(isTechHub) {
    const input = document.getElementById('global-search-input');
    if (!input) return;
    if (isTechHub) {
      input.placeholder = 'Pesquisar projetos, laboratórios ou desafios...';
    } else {
      input.placeholder = 'Pesquisar no EloLume...';
    }
  }

  function teardownSubViews() {
    if (typeof state.xrayCleanup === 'function') {
      state.xrayCleanup();
      state.xrayCleanup = null;
    }
    if (typeof state.labCleanup === 'function') {
      state.labCleanup();
      state.labCleanup = null;
    }
  }

  async function loadData() {
    state.loading = true;
    render();
    try {
      const userId = getUser()?.id || null;
      const [projects, challenges] = await Promise.all([
        db.listTechProjects({ includeDraftsForUserId: userId }),
        db.listTechChallenges(),
      ]);
      state.projects = Array.isArray(projects) ? projects : [];
      state.challenges = Array.isArray(challenges) ? challenges : [];

      // Se abriu direto via URL ?project=<id>&view=xray
      const qp = getQueryParams();
      if (qp.view === 'xray' && qp.project) {
        let found = state.projects.find((p) => p.id === qp.project);
        if (!found) {
          found = await db.getTechProject(qp.project);
        }
        if (found) {
          openXray(found, false);
          return;
        }
      }
    } catch (err) {
      showToast(err?.message || 'Erro ao carregar dados do Mundo Tecnologia.', 'error');
    } finally {
      state.loading = false;
      if (!state.activeXrayProject) {
        render();
      }
    }
  }

  function openXray(project, pushHistory = true) {
    teardownSubViews();
    state.activeXrayProject = project;
    if (pushHistory) {
      const url = `/tecnologia?project=${encodeURIComponent(project.id)}&view=xray`;
      window.history.pushState({}, '', url);
    }
    state.xrayCleanup = mountTechXray({
      stage,
      store,
      project,
      onBack: () => {
        state.activeXrayProject = null;
        state.xrayCleanup = null;
        window.history.pushState({}, '', '/tecnologia');
        render();
      },
    });
  }

  function getFilteredProjects() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.projects.filter((p) => {
      if (state.selectedArea !== 'Todos' && p.area !== state.selectedArea) return false;
      if (!q) return true;
      const text = [p.title, p.summary, p.area, ...(Array.isArray(p.stack) ? p.stack : []), p.author?.full_name]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });
  }

  function getFilteredChallenges() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.challenges.filter((c) => {
      if (!q) return true;
      const text = [c.title, c.problem_statement, c.beneficiary, c.difficulty, c.status]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });
  }

  function renderProjectCard(project, idx) {
    const user = getUser();
    const isOwner = Boolean(user?.id && project.author_id === user.id);
    const authorName = project.author?.full_name || 'Comunidade EloLume';
    const authorAvatar = project.author?.avatar_url || '';
    const stack = Array.isArray(project.stack) ? project.stack.slice(0, 4) : [];
    const isLabDemo = typeof project.demo_url === 'string' && project.demo_url.startsWith('/tecnologia?tab=lab');

    const badgeLabel =
      idx === 0 && state.selectedArea === 'Todos' && !state.searchQuery
        ? `DESTAQUE • ${String(project.area || 'SISTEMAS').toUpperCase()}`
        : String(project.area || 'TECNOLOGIA').toUpperCase();

    return `
      <article class="rounded-2xl bg-white border border-slate-200 hover:border-blue-300 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between gap-4">
        <div class="space-y-3.5">
          <div class="flex items-center justify-between gap-2">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F0F8FF] border border-[#BFDBFE] text-blue-700 text-[10px] font-bold tracking-wide">
              ${escapeText(badgeLabel)}
            </span>
            ${
              isOwner
                ? `<button
                    type="button"
                    data-tech-delete-project="${escapeText(project.id)}"
                    title="Excluir projeto"
                    class="text-[11px] text-slate-400 hover:text-rose-600 transition cursor-pointer"
                  >Excluir</button>`
                : ''
            }
          </div>

          <div>
            <h3 class="text-base font-bold text-slate-900 leading-snug">${escapeText(project.title)}</h3>
            <p class="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">${escapeText(project.summary)}</p>
          </div>

          ${renderMiniDiagram(project)}

          ${
            stack.length > 0
              ? `<div class="flex flex-wrap gap-1.5">
                  ${stack
                    .map(
                      (tech) =>
                        `<span class="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium">${escapeText(
                          tech
                        )}</span>`
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>

        <div class="space-y-3 pt-2 border-t border-slate-100">
          <div class="flex items-center gap-2">
            ${
              authorAvatar
                ? `<img src="${escapeText(authorAvatar)}" alt="${escapeText(authorName)}" class="w-6 h-6 rounded-full object-cover border border-slate-200 shrink-0" />`
                : `<span class="w-6 h-6 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">${escapeText(
                    getInitials(authorName)
                  )}</span>`
            }
            <span class="text-xs font-medium text-slate-600 truncate">${escapeText(authorName)}</span>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-tech-open-xray="${escapeText(project.id)}"
              class="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer text-center"
            >⚡ Abrir Raio-X Vivo</button>

            ${
              isLabDemo
                ? `<button
                    type="button"
                    data-tech-open-lab="${escapeText(project.demo_url)}"
                    class="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer text-center"
                  >🧪 Testar Lab</button>`
                : project.repo_url
                ? `<a
                    href="${escapeText(project.repo_url)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition text-center"
                  >&lt;/&gt; Código</a>`
                : `<button
                    type="button"
                    data-tech-open-xray="${escapeText(project.id)}"
                    class="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer text-center"
                  >Detalhes</button>`
            }
          </div>
        </div>
      </article>
    `;
  }

  function renderChallengesTab() {
    const list = getFilteredChallenges();
    const user = getUser();

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-bold text-slate-900">Desafios Reais em Aberto</h2>
            <p class="text-xs text-slate-500">Problemas concretos de escolas, estudantes e comunidades aguardando solução aberta.</p>
          </div>
          <button
            type="button"
            id="tech-new-challenge-btn"
            class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer"
          >+ Propor Desafio</button>
        </div>

        ${
          list.length === 0
            ? `<div class="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
                Nenhum desafio encontrado para este filtro.
              </div>`
            : `<div class="space-y-3">
                ${list
                  .map((ch) => {
                    const isOwner = Boolean(user?.id && ch.author_id === user.id);
                    const statusClass =
                      ch.status === 'Resolvido'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : ch.status === 'Em desenvolvimento'
                        ? 'bg-[#FEF6E4] border-[#FDE68A] text-amber-900'
                        : 'bg-[#F0F8FF] border-[#BFDBFE] text-blue-800';
                    const diffClass =
                      ch.difficulty === 'Avançado'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : ch.difficulty === 'Iniciante'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200';

                    return `
                      <article class="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-3">
                        <div class="flex flex-wrap items-start justify-between gap-3">
                          <div class="space-y-1 min-w-0">
                            <div class="flex flex-wrap items-center gap-2">
                              <span class="px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${statusClass}">
                                ${escapeText(ch.status)}
                              </span>
                              <span class="px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${diffClass}">
                                ${escapeText(ch.difficulty)}
                              </span>
                            </div>
                            <h3 class="text-base font-bold text-slate-900">${escapeText(ch.title)}</h3>
                          </div>

                          ${
                            isOwner
                              ? `<div class="flex items-center gap-2 shrink-0">
                                  <select
                                    data-challenge-status-select="${escapeText(ch.id)}"
                                    class="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                                  >
                                    ${['Aberto', 'Em desenvolvimento', 'Resolvido']
                                      .map(
                                        (st) =>
                                          `<option value="${st}" ${ch.status === st ? 'selected' : ''}>${st}</option>`
                                      )
                                      .join('')}
                                  </select>
                                  <button
                                    type="button"
                                    data-challenge-delete="${escapeText(ch.id)}"
                                    class="text-xs text-slate-400 hover:text-rose-600 cursor-pointer"
                                  >Excluir</button>
                                </div>`
                              : ''
                          }
                        </div>

                        <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${escapeText(ch.problem_statement)}</p>

                        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
                          <span><strong>Quem se beneficia:</strong> ${escapeText(ch.beneficiary)}</span>
                          <span>Proposto por <strong>${escapeText(ch.author?.full_name || 'Comunidade EloLume')}</strong></span>
                        </div>
                      </article>
                    `;
                  })
                  .join('')}
              </div>`
        }
      </div>
    `;
  }

  function renderProjectModal() {
    if (!state.showProjectModal) return '';
    return `
      <div class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" data-modal-backdrop="project">
        <div class="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-5">
          <div class="flex items-center justify-between gap-3">
            <div>
              <h3 class="text-lg font-extrabold text-slate-900">Publicar Projeto no Mundo Tecnologia</h3>
              <p class="text-xs text-slate-500">Compartilhe a arquitetura do seu projeto para que outros aprendam no Raio-X Vivo.</p>
            </div>
            <button type="button" data-close-modal class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">✕</button>
          </div>

          <form id="tech-project-form" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold text-slate-700 mb-1">Título do projeto *</label>
                <input name="title" required placeholder="Ex.: Monitor de Umidade com ESP32" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Área *</label>
                <select name="area" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white">
                  ${AREAS.filter((a) => a !== 'Todos')
                    .map((a) => `<option value="${escapeText(a)}">${escapeText(a)}</option>`)
                    .join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Stack (separada por vírgula)</label>
                <input name="stack" placeholder="JavaScript, Node.js, PostgreSQL" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold text-slate-700 mb-1">Resumo do projeto *</label>
                <textarea name="summary" required rows="2" placeholder="Explique em 1 ou 2 frases o que este projeto resolve." class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Link do GitHub (opcional)</label>
                <input name="repo_url" type="url" placeholder="https://github.com/..." class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Link de Demo (opcional)</label>
                <input name="demo_url" type="url" placeholder="https://..." class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>

            <div class="space-y-3 pt-2 border-t border-slate-100">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold uppercase tracking-wider text-slate-600">Blocos do Raio-X Vivo</span>
                <button type="button" id="tech-add-block-btn" class="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer">+ Adicionar bloco</button>
              </div>

              ${state.draftBlocks
                .map(
                  (blk, i) => `
                    <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                      <div class="flex items-center justify-between">
                        <span class="text-xs font-bold text-slate-700">Bloco ${i + 1}</span>
                        ${
                          state.draftBlocks.length > 1
                            ? `<button type="button" data-remove-draft-block="${i}" class="text-[11px] text-rose-600 cursor-pointer">Remover</button>`
                            : ''
                        }
                      </div>
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input data-blk-idx="${i}" data-blk-field="title" value="${escapeText(blk.title)}" placeholder="Nome do bloco (ex.: API Serverless)" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs" />
                        <input data-blk-idx="${i}" data-blk-field="subtitle" value="${escapeText(blk.subtitle)}" placeholder="Subtítulo curto" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs" />
                        <input data-blk-idx="${i}" data-blk-field="what_it_does" value="${escapeText(blk.what_it_does)}" placeholder="O que faz?" class="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs" />
                        <input data-blk-idx="${i}" data-blk-field="why_it_exists" value="${escapeText(blk.why_it_exists)}" placeholder="Por que existe?" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs" />
                        <input data-blk-idx="${i}" data-blk-field="what_breaks" value="${escapeText(blk.what_breaks)}" placeholder="O que quebra se remover?" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs" />
                        <textarea data-blk-idx="${i}" data-blk-field="code_snippet" rows="2" placeholder="Trecho principal de código (opcional)" class="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono">${escapeText(blk.code_snippet)}</textarea>
                      </div>
                    </div>
                  `
                )
                .join('')}
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" data-close-modal class="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer">Cancelar</button>
              <button type="submit" ${state.saving ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer">
                ${state.saving ? 'Publicando...' : 'Publicar Projeto'}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  function renderChallengeModal() {
    if (!state.showChallengeModal) return '';
    return `
      <div class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" data-modal-backdrop="challenge">
        <div class="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
          <div class="flex items-center justify-between gap-3">
            <h3 class="text-lg font-extrabold text-slate-900">Propor Desafio Real</h3>
            <button type="button" data-close-modal class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer">✕</button>
          </div>

          <form id="tech-challenge-form" class="space-y-3.5">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Título do desafio *</label>
              <input name="title" required placeholder="Ex.: Ferramenta de legendas automáticas para aulas" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Dor real / Problema *</label>
              <textarea name="problem_statement" required rows="3" placeholder="Descreva qual problema real precisa ser resolvido." class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Quem se beneficia? *</label>
                <input name="beneficiary" required placeholder="Ex.: Professores e alunos" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Dificuldade</label>
                <select name="difficulty" class="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white">
                  ${DIFFICULTIES.map((d) => `<option value="${d}" ${d === 'Intermediário' ? 'selected' : ''}>${d}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" data-close-modal class="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer">Cancelar</button>
              <button type="submit" ${state.saving ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer">
                ${state.saving ? 'Salvando...' : 'Publicar Desafio'}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  function render() {
    if (state.activeXrayProject) return;

    if (typeof state.labCleanup === 'function') {
      state.labCleanup();
      state.labCleanup = null;
    }

    updateHeaderSearchPlaceholder(true);

    const filteredProjects = getFilteredProjects();
    const filteredChallenges = getFilteredChallenges();

    stage.innerHTML = `
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <!-- Banner Azul-Gelo (assinatura 10% do Mundo Tecnologia) -->
        <section class="tech-hero-banner rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-4 min-w-0">
            <div class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white border border-[#BFDBFE] shadow-sm flex items-center justify-center text-blue-600 shrink-0">
              <svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="1.7" viewBox="0 0 24 24">
                <rect x="7" y="7" width="10" height="10" rx="2"/>
                <path stroke-linecap="round" d="M9 3v4m6-4v4M9 17v4m6-4v4M3 9h4m-4 6h4m10-6h4m-4 6h4"/>
              </svg>
            </div>
            <div class="min-w-0">
              <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Mundo Tecnologia</h1>
              <p class="text-xs sm:text-sm text-slate-600 mt-0.5">
                Projetos reais, laboratórios interativos e arquitetura transparente com a LumeAI.
              </p>
            </div>
          </div>

          <button
            type="button"
            id="tech-publish-project-btn"
            class="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition cursor-pointer shrink-0"
          >+ Publicar Projeto</button>
        </section>

        <!-- 3 Abas Horizontais -->
        <div class="border-b border-slate-200 flex items-center gap-6 overflow-x-auto">
          <button
            type="button"
            data-tech-tab="projetos"
            class="pb-3 text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
              state.tab === 'projetos'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }"
          >Projetos (${state.projects.length})</button>
          <button
            type="button"
            data-tech-tab="lab"
            class="pb-3 text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
              state.tab === 'lab'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }"
          >Laboratório (2)</button>
          <button
            type="button"
            data-tech-tab="desafios"
            class="pb-3 text-sm font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
              state.tab === 'desafios'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }"
          >Desafios Reais (${state.challenges.length})</button>
        </div>

        <!-- Conteúdo da Aba Ativa -->
        ${
          state.tab === 'projetos'
            ? `
              <div class="space-y-5">
                <div class="flex flex-wrap items-center gap-2">
                  ${AREAS.map(
                    (area) => `
                      <button
                        type="button"
                        data-tech-area="${escapeText(area)}"
                        class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                          state.selectedArea === area
                            ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }"
                      >${escapeText(area)}</button>
                    `
                  ).join('')}
                </div>

                ${
                  state.loading
                    ? `<div class="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">Carregando projetos de tecnologia...</div>`
                    : filteredProjects.length === 0
                    ? `<div class="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-1">
                        <div class="text-sm font-semibold text-slate-800">Nenhum projeto encontrado</div>
                        <div class="text-xs text-slate-500">Tente outro filtro ou publique o primeiro projeto desta área.</div>
                      </div>`
                    : `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        ${filteredProjects.map((p, idx) => renderProjectCard(p, idx)).join('')}
                      </div>`
                }
              </div>
            `
            : state.tab === 'lab'
            ? `<div id="tech-labs-root"></div>`
            : renderChallengesTab()
        }
      </div>

      ${renderProjectModal()}
      ${renderChallengeModal()}
    `;

    if (state.tab === 'lab') {
      const labRoot = stage.querySelector('#tech-labs-root');
      if (labRoot) {
        state.labCleanup = mountTechLabs({
          container: labRoot,
          initialLab: state.activeLab,
          signal,
        });
      }
    }
  }

  // Escuta a busca global única do topo sem precisar modificar header.js
  document.addEventListener(
    'input',
    (e) => {
      if (e.target && e.target.id === 'global-search-input' && !state.activeXrayProject) {
        state.searchQuery = e.target.value;
        render();
      }
    },
    { signal }
  );

  // Edição dos blocos no modal de novo projeto
  stage.addEventListener(
    'input',
    (e) => {
      const idxAttr = e.target.getAttribute('data-blk-idx');
      const field = e.target.getAttribute('data-blk-field');
      if (idxAttr !== null && field) {
        const idx = Number(idxAttr);
        if (state.draftBlocks[idx]) {
          state.draftBlocks[idx][field] = e.target.value;
        }
      }
    },
    { signal }
  );

  stage.addEventListener(
    'change',
    async (e) => {
      const statusSel = e.target.closest('[data-challenge-status-select]');
      if (statusSel) {
        const id = statusSel.getAttribute('data-challenge-status-select');
        const nextStatus = statusSel.value;
        try {
          const updated = await db.updateTechChallenge(id, { status: nextStatus });
          state.challenges = state.challenges.map((c) => (c.id === id ? updated : c));
          showToast('Status do desafio atualizado!', 'success');
          render();
        } catch (err) {
          showToast(err?.message || 'Erro ao atualizar desafio.', 'error');
        }
      }
    },
    { signal }
  );

  stage.addEventListener(
    'click',
    async (e) => {
      if (e.target.closest('[data-close-modal]') || e.target.hasAttribute('data-modal-backdrop')) {
        state.showProjectModal = false;
        state.showChallengeModal = false;
        render();
        return;
      }

      const tabBtn = e.target.closest('[data-tech-tab]');
      if (tabBtn) {
        state.tab = tabBtn.getAttribute('data-tech-tab');
        render();
        return;
      }

      const areaBtn = e.target.closest('[data-tech-area]');
      if (areaBtn) {
        state.selectedArea = areaBtn.getAttribute('data-tech-area');
        render();
        return;
      }

      if (e.target.closest('#tech-publish-project-btn')) {
        if (!getUser()) {
          showToast('Entre na sua conta para publicar um projeto.', 'info');
          openAuthModal('login');
          return;
        }
        state.draftBlocks = defaultProjectBlocksDraft();
        state.showProjectModal = true;
        render();
        return;
      }

      if (e.target.closest('#tech-new-challenge-btn')) {
        if (!getUser()) {
          showToast('Entre na sua conta para propor um desafio real.', 'info');
          openAuthModal('login');
          return;
        }
        state.showChallengeModal = true;
        render();
        return;
      }

      if (e.target.closest('#tech-add-block-btn')) {
        state.draftBlocks.push({
          title: `Bloco ${state.draftBlocks.length + 1}`,
          subtitle: '',
          what_it_does: '',
          why_it_exists: '',
          what_breaks: '',
          code_snippet: '',
        });
        render();
        return;
      }

      const rmBlk = e.target.closest('[data-remove-draft-block]');
      if (rmBlk) {
        const idx = Number(rmBlk.getAttribute('data-remove-draft-block'));
        if (state.draftBlocks.length > 1) {
          state.draftBlocks.splice(idx, 1);
          render();
        }
        return;
      }

      const xrayBtn = e.target.closest('[data-tech-open-xray]');
      if (xrayBtn) {
        const id = xrayBtn.getAttribute('data-tech-open-xray');
        const proj = state.projects.find((p) => p.id === id);
        if (proj) openXray(proj, true);
        return;
      }

      const labBtn = e.target.closest('[data-tech-open-lab]');
      if (labBtn) {
        const url = labBtn.getAttribute('data-tech-open-lab') || '';
        state.tab = 'lab';
        state.activeLab = url.includes('lab=sort') ? 'sort' : 'logic';
        render();
        return;
      }

      const delProjBtn = e.target.closest('[data-tech-delete-project]');
      if (delProjBtn) {
        const id = delProjBtn.getAttribute('data-tech-delete-project');
        if (!window.confirm('Excluir este projeto do Mundo Tecnologia?')) return;
        try {
          await db.deleteTechProject(id);
          state.projects = state.projects.filter((p) => p.id !== id);
          showToast('Projeto excluído.', 'success');
          render();
        } catch (err) {
          showToast(err?.message || 'Erro ao excluir projeto.', 'error');
        }
        return;
      }

      const delChBtn = e.target.closest('[data-challenge-delete]');
      if (delChBtn) {
        const id = delChBtn.getAttribute('data-challenge-delete');
        if (!window.confirm('Excluir este desafio real?')) return;
        try {
          await db.deleteTechChallenge(id);
          state.challenges = state.challenges.filter((c) => c.id !== id);
          showToast('Desafio excluído.', 'success');
          render();
        } catch (err) {
          showToast(err?.message || 'Erro ao excluir desafio.', 'error');
        }
      }
    },
    { signal }
  );

  stage.addEventListener(
    'submit',
    async (e) => {
      if (e.target.id === 'tech-project-form') {
        e.preventDefault();
        const user = getUser();
        if (!user) return;
        const fd = new FormData(e.target);
        const title = String(fd.get('title') || '').trim();
        const summary = String(fd.get('summary') || '').trim();
        const area = String(fd.get('area') || 'Sistemas').trim();
        const stack = String(fd.get('stack') || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const repoUrl = String(fd.get('repo_url') || '').trim() || null;
        const demoUrl = String(fd.get('demo_url') || '').trim() || null;

        const blocks = state.draftBlocks
          .map((b, idx) => ({
            id: `bloco-${idx + 1}`,
            step: idx + 1,
            title: String(b.title || `Bloco ${idx + 1}`).trim(),
            subtitle: String(b.subtitle || 'Componente do projeto').trim(),
            icon: idx === 0 ? 'code' : idx === 1 ? 'api' : idx === 2 ? 'database' : 'ai',
            code_title: `${String(b.title || `Bloco ${idx + 1}`).trim()} — Trecho principal`,
            code_lang: 'JavaScript',
            code_snippet: String(b.code_snippet || '// Sem trecho de código informado.').trim(),
            what_it_does: String(b.what_it_does || 'Responsável por esta etapa do fluxo.').trim(),
            why_it_exists: String(b.why_it_exists || 'Organiza a arquitetura de forma modular.').trim(),
            what_breaks: String(b.what_breaks || 'O fluxo principal deixa de funcionar corretamente.').trim(),
            editorial_topic: area,
          }))
          .filter((b) => b.title);

        state.saving = true;
        render();
        try {
          const created = await db.createTechProject({
            authorId: user.id,
            title,
            summary,
            area,
            stack,
            repoUrl,
            demoUrl,
            architectureBlocks: blocks,
            status: 'published',
          });
          state.projects = [created, ...state.projects];
          state.showProjectModal = false;
          state.tab = 'projetos';
          showToast('Projeto publicado no Mundo Tecnologia!', 'success');
        } catch (err) {
          showToast(err?.message || 'Erro ao publicar projeto.', 'error');
        } finally {
          state.saving = false;
          render();
        }
        return;
      }

      if (e.target.id === 'tech-challenge-form') {
        e.preventDefault();
        const user = getUser();
        if (!user) return;
        const fd = new FormData(e.target);
        state.saving = true;
        render();
        try {
          const created = await db.createTechChallenge({
            authorId: user.id,
            title: String(fd.get('title') || '').trim(),
            problemStatement: String(fd.get('problem_statement') || '').trim(),
            beneficiary: String(fd.get('beneficiary') || '').trim(),
            difficulty: String(fd.get('difficulty') || 'Intermediário'),
            status: 'Aberto',
          });
          state.challenges = [created, ...state.challenges];
          state.showChallengeModal = false;
          state.tab = 'desafios';
          showToast('Desafio real publicado!', 'success');
        } catch (err) {
          showToast(err?.message || 'Erro ao publicar desafio.', 'error');
        } finally {
          state.saving = false;
          render();
        }
      }
    },
    { signal }
  );

  await loadData();

  return () => {
    controller.abort();
    teardownSubViews();
    updateHeaderSearchPlaceholder(false);
  };
}
