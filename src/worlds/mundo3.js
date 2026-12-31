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
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <header class="rounded-2xl bg-gradient-to-r from-[#ECFDF5] to-[#F0FDF4] border border-emerald-200/80 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div class="space-y-1 min-w-0">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-700 text-[11px] font-bold uppercase tracking-wider">
              Mundo Educação
            </span>
            <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Trilhas & Produtos Educacionais</h1>
            <p class="text-xs sm:text-sm text-slate-600">Crie trilhas de estudo, marque etapas concluídas e acompanhe sua evolução na prática.</p>
          </div>
        </header>

        <form id="edu-form" class="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            id="edu-title"
            type="text"
            required
            placeholder="Nome da nova trilha ou produto educacional..."
            class="md:col-span-6 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
          <input
            id="edu-category"
            type="text"
            placeholder="Categoria (ex.: Curso, Mentoria, Guia)"
            class="md:col-span-4 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
          <button
            type="submit"
            class="md:col-span-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-4 py-2.5 shadow-sm transition cursor-pointer"
          >+ Criar</button>
        </form>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          ${products
            .map((prod) => {
              const pct = calcPercent(prod.modules);
              return `
              <article class="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-emerald-300 transition space-y-4">
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <span class="inline-flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      ${escapeText(prod.category)}
                    </span>
                    <h2 class="text-base sm:text-lg font-bold text-slate-900 mt-2">${escapeText(prod.title)}</h2>
                  </div>
                  <span class="text-sm font-extrabold text-emerald-700 shrink-0">${pct}%</span>
                </div>

                <div class="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div class="h-full bg-emerald-500 rounded-full transition-all duration-300" style="width: ${pct}%"></div>
                </div>

                <ul class="space-y-2.5">
                  ${prod.modules
                    .map(
                      (mod) => `
                    <li>
                      <label class="flex items-center gap-2.5 text-sm cursor-pointer ${
                        mod.done ? 'text-slate-400 line-through' : 'text-slate-700 hover:text-slate-900'
                      }">
                        <input
                          type="checkbox"
                          data-prod="${escapeText(prod.id)}"
                          data-mod="${escapeText(mod.id)}"
                          ${mod.done ? 'checked' : ''}
                          class="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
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
      showToast('Trilha educacional criada!', 'success');
      render();
    },
    { signal }
  );

  render();

  return function unmount() {
    controller.abort();
  };
}
