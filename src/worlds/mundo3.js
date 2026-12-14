import { escapeText } from '../core/sanitize.js';
import { showToast } from '../components/toast.js';

const STORAGE_EDU = 'elolume_edu_products_v1';

const INITIAL_PRODUCTS = [
  {
    id: 'edu-1',
    title: 'Trilha de Modelagem de Software',
    category: 'Trilha Guiada',
    modules: [
      { id: 'm1', label: 'Engenharia de Requisitos e MoSCoW', done: true },
      { id: 'm2', label: 'Casos de Uso e Arquitetura C4', done: true },
      { id: 'm3', label: 'DER, SQL e Políticas RLS', done: false },
    ],
  },
  {
    id: 'edu-2',
    title: 'Oficina de Engenharia Web na Prática',
    category: 'Produto Educacional',
    modules: [
      { id: 'm4', label: 'Modularização com Vite e ES Modules', done: true },
      { id: 'm5', label: 'Autenticação Real e Proteção XSS', done: false },
      { id: 'm6', label: 'CI/CD com GitHub Flow e Vercel', done: false },
    ],
  },
];

function loadProducts() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_EDU)) || INITIAL_PRODUCTS;
  } catch {
    return INITIAL_PRODUCTS;
  }
}

export function mount(container) {
  const controller = new AbortController();
  const { signal } = controller;

  let products = loadProducts();

  function save() {
    localStorage.setItem(STORAGE_EDU, JSON.stringify(products));
  }

  function calcPercent(modules) {
    if (!modules.length) return 0;
    const done = modules.filter((m) => m.done).length;
    return Math.round((done / modules.length) * 100);
  }

  function render() {
    container.innerHTML = `
      <section class="space-y-6">
        <div>
          <span class="text-xs uppercase tracking-wider text-emerald-400 font-semibold">Mundo Educação</span>
          <h1 class="text-2xl sm:text-3xl font-bold text-white mt-1">Trilhas & Produtos Educacionais</h1>
          <p class="text-sm text-slate-400 mt-1">Crie produtos educacionais, acompanhe etapas concluídas e evolua sua jornada.</p>
        </div>

        <form id="edu-form" class="p-5 rounded-2xl border border-slate-800 bg-lume-card grid grid-cols-1 md:grid-cols-12 gap-3">
          <input id="edu-title" type="text" required placeholder="Nome do novo produto ou trilha educacional..." class="md:col-span-6 rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400" />
          <input id="edu-category" type="text" placeholder="Categoria (ex.: Curso, Mentoria, Guia)" class="md:col-span-4 rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400" />
          <button type="submit" class="md:col-span-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm px-4 py-2 transition">+ Criar</button>
        </form>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          ${products
            .map((prod) => {
              const pct = calcPercent(prod.modules);
              return `
              <article class="p-5 rounded-2xl border border-slate-800 bg-lume-card space-y-4">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <span class="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">${escapeText(prod.category)}</span>
                    <h2 class="text-lg font-bold text-white mt-2">${escapeText(prod.title)}</h2>
                  </div>
                  <span class="text-sm font-bold text-emerald-300">${pct}%</span>
                </div>

                <div class="h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div class="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300" style="width: ${pct}%"></div>
                </div>

                <ul class="space-y-2">
                  ${prod.modules
                    .map(
                      (mod) => `
                    <li>
                      <label class="flex items-center gap-2.5 text-sm cursor-pointer ${mod.done ? 'text-slate-400 line-through' : 'text-slate-200'}">
                        <input type="checkbox" data-prod="${prod.id}" data-mod="${mod.id}" ${mod.done ? 'checked' : ''} class="rounded border-slate-600 bg-slate-900 text-emerald-500 focus:ring-emerald-400" />
                        <span>${escapeText(mod.label)}</span>
                      </label>
                    </li>`
                    )
                    .join('')}
                </ul>
              </article>`;
            })
            .join('')}
        </div>
      </section>
    `;
  }

  container.addEventListener(
    'change',
    (event) => {
      const cb = event.target.closest('input[data-prod][data-mod]');
      if (!cb) return;
      const prod = products.find((p) => p.id === cb.dataset.prod);
      const mod = prod?.modules.find((m) => m.id === cb.dataset.mod);
      if (mod) {
        mod.done = cb.checked;
        save();
        render();
      }
    },
    { signal }
  );

  container.addEventListener(
    'submit',
    (event) => {
      if (event.target.id !== 'edu-form') return;
      event.preventDefault();
      const title = container.querySelector('#edu-title').value.trim();
      const category = container.querySelector('#edu-category').value.trim() || 'Produto Educacional';
      if (!title) return;

      products.unshift({
        id: `edu-${Date.now()}`,
        title,
        category,
        modules: [
          { id: `m-${Date.now()}-1`, label: 'Módulo 1 — Fundamentos', done: false },
          { id: `m-${Date.now()}-2`, label: 'Módulo 2 — Prática Guiada', done: false },
          { id: `m-${Date.now()}-3`, label: 'Módulo 3 — Projeto Final', done: false },
        ],
      });
      save();
      showToast('Produto educacional criado!', 'success');
      render();
    },
    { signal }
  );

  render();

  return function unmount() {
    controller.abort();
  };
}
