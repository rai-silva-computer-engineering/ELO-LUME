import { navigate } from '../core/router.js';
import { isSupabaseConfigured } from '../services/supabase.js';

export function mount(container) {
  const controller = new AbortController();
  const { signal } = controller;

  const envNotice = isSupabaseConfigured
    ? ''
    : `<div class="mb-6 p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-sm">
        Supabase ainda não configurado neste ambiente. Configure as variáveis na Vercel para ativar login e nuvem.
      </div>`;

  container.innerHTML = `
    ${envNotice}
    <section class="space-y-6">
      <div>
        <h1 class="text-2xl font-bold text-white">Universo EloLume</h1>
        <p class="text-slate-400 mt-1">Hub central conectado aos 5 Mundos independentes do ecossistema.</p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        ${[1, 2, 3, 4, 5]
          .map(
            (n) => `
          <button type="button" data-world="/mundo-${n}" class="text-left p-5 rounded-2xl bg-lume-card border border-slate-800 hover:border-cyan-500/50 transition">
            <span class="text-xs uppercase tracking-wider text-cyan-400">Sub-ecossistema</span>
            <h2 class="text-lg font-semibold text-white mt-1">Mundo ${n}</h2>
            <p class="text-sm text-slate-400 mt-1">Módulo independente pronto para receber suas regras e telas.</p>
          </button>`
          )
          .join('')}
      </div>
    </section>
  `;

  container.addEventListener(
    'click',
    (event) => {
      const card = event.target.closest('[data-world]');
      if (card) navigate(card.dataset.world);
    },
    { signal }
  );

  return function unmount() {
    controller.abort();
  };
}
