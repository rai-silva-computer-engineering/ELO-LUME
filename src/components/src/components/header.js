import { escapeText } from '../core/sanitize.js';

export function initHeader(container, store) {
  function render(state) {
    const { breadcrumb, profile, user } = state;
    const statusLabel = user ? escapeText(profile.full_name) : 'Modo Visitante';

    container.innerHTML = `
      <div class="flex items-center gap-2">
        <button type="button" id="nav-back-btn" class="px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-200" aria-label="Voltar">←</button>
        <button type="button" id="nav-forward-btn" class="px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-200" aria-label="Avançar">→</button>
        <span class="text-sm text-slate-300 ml-2">${escapeText(breadcrumb)}</span>
      </div>
      <div class="flex-1 max-w-md mx-auto">
        <input
          id="global-search-input"
          type="search"
          placeholder="Buscar no ecossistema EloLume..."
          class="w-full rounded-lg bg-slate-900/90 border border-slate-700/80 px-3 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
        />
      </div>
      <div class="flex items-center gap-3 text-xs text-slate-300">
        <span class="px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700">${statusLabel}</span>
      </div>
    `;
  }

  container.addEventListener('click', (event) => {
    if (event.target.id === 'nav-back-btn') window.history.back();
    if (event.target.id === 'nav-forward-btn') window.history.forward();
  });

  render(store.getState());
  return store.subscribe(render);
}
