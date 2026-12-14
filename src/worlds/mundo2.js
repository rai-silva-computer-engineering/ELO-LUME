import { escapeText } from '../core/sanitize.js';
import { showToast } from '../components/toast.js';

const STORAGE_TECH = 'elolume_tech_labs_v1';

const INITIAL_LABS = [
  {
    id: 'tech-1',
    title: 'Arquitetura Modular com Vite + Vercel Serverless',
    track: 'Arquitetura',
    status: 'Publicado',
    summary: 'Separação entre frontend SPA, proxy seguro de IA (/api/lumi) e banco Postgres com RLS.',
  },
  {
    id: 'tech-2',
    title: 'Segurança de Dados com Row Level Security (RLS)',
    track: 'Banco de Dados',
    status: 'Em desenvolvimento',
    summary: 'Isolamento de leitura e escrita por auth.uid() e proteção de colunas sensíveis no Supabase.',
  },
  {
    id: 'tech-3',
    title: 'Assistentes Educacionais Contextuais com Gemini API',
    track: 'IA',
    status: 'Em pesquisa',
    summary: 'Controle de system prompt, histórico enxuto e rate limiting por usuário no servidor.',
  },
];

function loadLabs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_TECH)) || INITIAL_LABS;
  } catch {
    return INITIAL_LABS;
  }
}

export function mount(container) {
  const controller = new AbortController();
  const { signal } = controller;

  let labs = loadLabs();
  let activeTrack = 'Todas';
  const tracks = ['Todas', 'Arquitetura', 'IA', 'Banco de Dados', 'Web'];
  const statuses = ['Em pesquisa', 'Em desenvolvimento', 'Publicado'];

  function save() {
    localStorage.setItem(STORAGE_TECH, JSON.stringify(labs));
  }

  function render() {
    const filtered = labs.filter((item) => activeTrack === 'Todas' || item.track === activeTrack);

    container.innerHTML = `
      <section class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span class="text-xs uppercase tracking-wider text-indigo-400 font-semibold">Mundo Tecnologia</span>
            <h1 class="text-2xl sm:text-3xl font-bold text-white mt-1">Engenharia, Código & Laboratório</h1>
            <p class="text-sm text-slate-400 mt-1">Organize estudos técnicos, experimentos de engenharia e projetos de software.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            ${tracks
              .map((t) => {
                const active = t === activeTrack;
                return `<button type="button" data-track="${escapeText(t)}" class="px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                  active
                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-400/60'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                }">${escapeText(t)}</button>`;
              })
              .join('')}
          </div>
        </div>

        <form id="tech-form" class="p-5 rounded-2xl border border-slate-800 bg-lume-card grid grid-cols-1 md:grid-cols-12 gap-3">
          <input id="tech-title" type="text" required placeholder="Título do projeto ou estudo técnico..." class="md:col-span-5 rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400" />
          <select id="tech-track" class="md:col-span-2 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-400">
            <option value="Arquitetura">Arquitetura</option>
            <option value="IA">IA</option>
            <option value="Banco de Dados">Banco de Dados</option>
            <option value="Web">Web</option>
          </select>
          <input id="tech-summary" type="text" required placeholder="Resumo objetivo da ideia..." class="md:col-span-3 rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400" />
          <button type="submit" class="md:col-span-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold text-sm px-4 py-2 transition">+ Adicionar</button>
        </form>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          ${filtered
            .map(
              (item) => `
            <article class="p-5 rounded-2xl border border-slate-800 bg-lume-card flex flex-col justify-between gap-4">
              <div>
                <div class="flex items-center justify-between gap-2 text-xs">
                  <span class="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">${escapeText(item.track)}</span>
                  <span class="text-slate-400">${escapeText(item.status)}</span>
                </div>
                <h2 class="text-base font-bold text-white mt-3">${escapeText(item.title)}</h2>
                <p class="text-sm text-slate-400 mt-1.5 leading-relaxed">${escapeText(item.summary)}</p>
              </div>
              <div class="flex items-center justify-between pt-3 border-t border-slate-800/80">
                <button type="button" data-cycle-status="${item.id}" class="text-xs font-medium text-cyan-300 hover:text-cyan-200">Avançar status →</button>
                <button type="button" data-delete-tech="${item.id}" class="text-xs text-slate-500 hover:text-rose-400">Remover</button>
              </div>
            </article>`
            )
            .join('')}
        </div>
      </section>
    `;
  }

  container.addEventListener(
    'click',
    (event) => {
      const trackBtn = event.target.closest('[data-track]');
      if (trackBtn) {
        activeTrack = trackBtn.dataset.track;
        render();
        return;
      }

      const statusBtn = event.target.closest('[data-cycle-status]');
      if (statusBtn) {
        const item = labs.find((l) => l.id === statusBtn.dataset.cycleStatus);
        if (item) {
          const nextIdx = (statuses.indexOf(item.status) + 1) % statuses.length;
          item.status = statuses[nextIdx];
          save();
          showToast(`Status atualizado para "${item.status}".`, 'info');
          render();
        }
        return;
      }

      const delBtn = event.target.closest('[data-delete-tech]');
      if (delBtn) {
        labs = labs.filter((l) => l.id !== delBtn.dataset.deleteTech);
        save();
        showToast('Item removido do laboratório.', 'info');
        render();
      }
    },
    { signal }
  );

  container.addEventListener(
    'submit',
    (event) => {
      if (event.target.id !== 'tech-form') return;
      event.preventDefault();
      const title = container.querySelector('#tech-title').value.trim();
      const track = container.querySelector('#tech-track').value;
      const summary = container.querySelector('#tech-summary').value.trim();
      if (!title || !summary) return;

      labs.unshift({
        id: `tech-${Date.now()}`,
        title,
        track,
        status: 'Em pesquisa',
        summary,
      });
      save();
      showToast('Estudo técnico adicionado!', 'success');
      render();
    },
    { signal }
  );

  render();

  return function unmount() {
    controller.abort();
  };
}
