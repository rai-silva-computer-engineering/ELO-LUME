import { escapeText } from '../core/sanitize.js';
import { signOut } from '../services/auth.js';
import { openAuthModal } from './authModal.js';
import { showToast } from './toast.js';

export function initHeader(container, store) {
  function render(state) {
    const { breadcrumb, profile, user } = state;

    const authControl = user
      ? `<div class="flex items-center gap-2">
          <span class="px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">${escapeText(profile.full_name)}</span>
          <button type="button" id="header-logout-btn" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition">Sair</button>
        </div>`
      : `<button type="button" id="header-login-btn" class="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold transition">
          Entrar / Criar conta
        </button>`;

    container.innerHTML = `
      <div class="flex items-center gap-2">
        <button type="button" id="nav-back-btn" class="px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-200" aria-label="Voltar">←</button>
        <button type="button" id="nav-forward-btn" class="px-2 py-1 rounded bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-200" aria-label="Avançar">→</button>
        <span class="text-sm text-slate-300 ml-2 hidden sm:inline">${escapeText(breadcrumb)}</span>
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
        ${authControl}
      </div>
    `;
  }

  container.addEventListener('click', async (event) => {
    if (event.target.id === 'nav-back-btn') window.history.back();
    if (event.target.id === 'nav-forward-btn') window.history.forward();
    if (event.target.id === 'header-login-btn') openAuthModal('login');
    if (event.target.id === 'header-logout-btn') {
      try {
        await signOut();
        showToast('Sessão encerrada.', 'info');
      } catch (err) {
        showToast(err.message || 'Erro ao sair.', 'error');
      }
    }
  });

  render(store.getState());
  return store.subscribe(render);
}
