import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';

const NAV_ITEMS = [
  { path: '/', label: 'Universo', icon: '✦' },
  { path: '/editorial', label: 'Editorial', icon: '📚' },
  { path: '/tecnologia', label: 'Tecnologia', icon: '⚡' },
  { path: '/educacao', label: 'Educação', icon: '🎓' },
  { path: '/social', label: 'Social', icon: '🌐' },
  { path: '/videos', label: 'Vídeos', icon: '▶' },
];

export function initSidebar(container, store) {
  function render(state) {
    const { currentRoute, profile } = state;
    const navButtons = NAV_ITEMS.map((item) => {
      const active = currentRoute === item.path;
      const cls = active
        ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 shadow-sm'
        : 'text-slate-300 hover:bg-slate-800/70 border border-transparent';
      return `
        <button type="button" data-route="${item.path}" class="w-full flex items-center gap-2.5 text-left px-3 py-2.5 rounded-xl text-sm font-medium transition ${cls}">
          <span class="text-base leading-none">${item.icon}</span>
          <span>${escapeText(item.label)}</span>
        </button>`;
    }).join('');

    container.innerHTML = `
      <div class="p-4 border-b border-slate-800/80">
        <div class="text-xl font-bold tracking-tight text-white">Elo<span class="text-cyan-400">Lume</span></div>
        <p class="text-xs text-slate-400 mt-0.5">Ecossistema do Conhecimento</p>
      </div>
      <nav class="flex-1 p-3 space-y-1.5" aria-label="Navegação principal">
        ${navButtons}
      </nav>
      <div class="p-4 m-3 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800/80 border border-cyan-500/20">
        <div class="flex items-center justify-between text-xs text-slate-400">
          <span>Jornada do Conhecimento</span>
          <span class="text-amber-300 font-semibold">${Number(profile.streak_days || 0)} 🔥</span>
        </div>
        <div class="mt-2 flex items-baseline justify-between">
          <span class="text-sm font-semibold text-white">Nível ${Number(profile.level || 1)}</span>
          <span class="text-xs text-cyan-300 font-medium">${Number(profile.xp_total || 0)} XP</span>
        </div>
        <div class="mt-2 h-1.5 rounded-full bg-slate-800 overflow-hidden">
          <div class="h-full bg-gradient-to-r from-cyan-400 to-indigo-500 rounded-full" style="width: ${Math.min(100, (Number(profile.xp_total || 0) % 1000) / 10)}%"></div>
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
