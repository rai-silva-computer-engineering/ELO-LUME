import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';

const NAV_ITEMS = [
  { path: '/', label: 'Universo (Início)' },
  { path: '/mundo-1', label: 'Mundo 1' },
  { path: '/mundo-2', label: 'Mundo 2' },
  { path: '/mundo-3', label: 'Mundo 3' },
  { path: '/mundo-4', label: 'Mundo 4' },
  { path: '/mundo-5', label: 'Mundo 5' },
];

export function initSidebar(container, store) {
  function render(state) {
    const { currentRoute, profile } = state;
    const navButtons = NAV_ITEMS.map((item) => {
      const active = currentRoute === item.path;
      const cls = active
        ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
        : 'text-slate-300 hover:bg-slate-800/70 border border-transparent';
      return `<button type="button" data-route="${item.path}" class="w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition ${cls}">${escapeText(item.label)}</button>`;
    }).join('');

    container.innerHTML = `
      <div class="p-4 border-b border-slate-800/80">
        <div class="text-lg font-bold tracking-tight text-white">Elo<span class="text-cyan-400">Lume</span></div>
        <p class="text-xs text-slate-400 mt-0.5">Ecossistema do Conhecimento</p>
      </div>
      <nav class="flex-1 p-3 space-y-1" aria-label="Navegação principal">
        ${navButtons}
      </nav>
      <div class="p-4 m-3 rounded-xl bg-lume-card border border-slate-800">
        <div class="flex items-center justify-between text-xs text-slate-400">
          <span>Jornada do Conhecimento</span>
          <span>${Number(profile.streak_days || 0)} 🔥</span>
        </div>
        <div class="mt-2 flex items-baseline justify-between">
          <span class="text-sm font-semibold text-white">Nível ${Number(profile.level || 1)}</span>
          <span class="text-xs text-cyan-300">${Number(profile.xp_total || 0)} XP</span>
        </div>
      </div>
    `;
  }

  container.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-route]');
    if (!btn) return;
    navigate(btn.dataset.route);
  });

  render(store.getState());
  return store.subscribe(render);
}
