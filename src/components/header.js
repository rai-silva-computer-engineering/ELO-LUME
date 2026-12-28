import { escapeText } from '../core/sanitize.js';
import { signOut } from '../services/auth.js';
import { openAuthModal } from './authModal.js';
import { showToast } from './toast.js';

function formatBreadcrumbHtml(breadcrumb, currentRoute) {
  if (!currentRoute || currentRoute === '/') {
    return `
      <span class="text-slate-500 font-medium">Universo</span>
      <span class="text-slate-300 mx-1.5">/</span>
      <span class="text-slate-900 font-semibold">Dashboard</span>
    `;
  }
  const parts = String(breadcrumb || 'Universo')
    .split(/[›/]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length <= 1) {
    return `<span class="text-slate-900 font-semibold">${escapeText(parts[0] || 'Universo')}</span>`;
  }
  return parts
    .map((part, idx) =>
      idx === parts.length - 1
        ? `<span class="text-slate-900 font-semibold">${escapeText(part)}</span>`
        : `<span class="text-slate-500 font-medium">${escapeText(part)}</span><span class="text-slate-300 mx-1.5">/</span>`
    )
    .join('');
}

export function initHeader(container, store) {
  if (!container) return;

  // Atalho ⌘K / Ctrl+K para focar a busca
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      const input = container.querySelector('#global-search-input');
      if (input) {
        e.preventDefault();
        input.focus();
      }
    }
  });

  function render(state) {
    const { breadcrumb, currentRoute, profile, user, unreadNotifications, hideHeader } = state;
    if (currentRoute === '/lumeai' || Boolean(hideHeader)) {
      container.classList.add('hidden');
      container.innerHTML = '';
      return;
    }
    container.classList.remove('hidden');
    const hasUnread = Number(unreadNotifications || 0) > 0;
    const firstName =
      (profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Conta')
        .trim()
        .split(/\s+/)[0];

    container.innerHTML = `
      <!-- Esquerda: Botão Mobile + Setas Voltar/Avançar + Breadcrumb -->
      <div class="flex items-center gap-2 min-w-0">
        <button
          type="button"
          id="mobile-menu-btn"
          aria-label="Abrir menu"
          class="lg:hidden w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center shrink-0"
        >
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>

        <div class="hidden sm:flex items-center gap-1 mr-1">
          <button
            type="button"
            id="nav-back-btn"
            aria-label="Voltar"
            title="Voltar"
            class="w-7 h-7 rounded-lg bg-white hover:bg-slate-100 border border-slate-200/80 text-slate-600 text-xs flex items-center justify-center transition"
          >←</button>
          <button
            type="button"
            id="nav-forward-btn"
            aria-label="Avançar"
            title="Avançar"
            class="w-7 h-7 rounded-lg bg-white hover:bg-slate-100 border border-slate-200/80 text-slate-600 text-xs flex items-center justify-center transition"
          >→</button>
        </div>

        <div class="text-[14px] truncate flex items-center">
          ${formatBreadcrumbHtml(breadcrumb, currentRoute)}
        </div>
      </div>

      <!-- Direita: Barra de Busca ⌘K + Sino + Salvos + Conta -->
      <div class="flex items-center gap-3 flex-1 justify-end max-w-2xl">
        <div class="relative flex-1 max-w-sm hidden md:block">
          <svg
            class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            id="global-search-input"
            type="search"
            placeholder="Pesquisar no EloLume..."
            class="w-full pl-10 pr-12 py-2 rounded-xl bg-white border border-slate-200/90 text-sm text-slate-800 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition"
          />
          <span class="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-400 pointer-events-none select-none">⌘K</span>
        </div>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            id="header-notif-btn"
            title="Notificações"
            class="relative w-9 h-9 rounded-xl hover:bg-white border border-transparent hover:border-slate-200 text-slate-600 flex items-center justify-center transition"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
            ${
              hasUnread
                ? `<span class="absolute top-2 right-2 w-2 h-2 rounded-full bg-slate-900 ring-2 ring-[#F4F7FB]"></span>`
                : `<span class="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-slate-700"></span>`
            }
          </button>

          <button
            type="button"
            id="header-bookmarks-btn"
            title="Itens salvos"
            class="w-9 h-9 rounded-xl hover:bg-white border border-transparent hover:border-slate-200 text-slate-600 flex items-center justify-center transition"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
            </svg>
          </button>

          ${
            user
              ? `<div class="flex items-center gap-1.5 pl-1">
                   <span class="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700">
                     <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                     ${escapeText(firstName)}
                   </span>
                   <button
                     type="button"
                     id="header-logout-btn"
                     title="Sair da conta"
                     class="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-medium text-slate-600 transition"
                   >Sair</button>
                 </div>`
              : `<button
                   type="button"
                   id="header-login-btn"
                   class="ml-1 px-3.5 py-1.5 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition"
                 >Entrar</button>`
          }
        </div>
      </div>
    `;

    container.querySelector('#mobile-menu-btn')?.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('elolume:toggle-mobile-sidebar'));
    });

    container.querySelector('#nav-back-btn')?.addEventListener('click', () => {
      window.history.back();
    });

    container.querySelector('#nav-forward-btn')?.addEventListener('click', () => {
      window.history.forward();
    });

    container.querySelector('#header-notif-btn')?.addEventListener('click', () => {
      showToast(
        hasUnread ? `Você tem ${unreadNotifications} notificação(ões) não lida(s).` : 'Nenhuma notificação nova no momento.',
        'info'
      );
    });

    container.querySelector('#header-bookmarks-btn')?.addEventListener('click', () => {
      showToast('Seus itens salvos aparecerão aqui.', 'info');
    });

    container.querySelector('#header-login-btn')?.addEventListener('click', () => {
      openAuthModal('login');
    });

    container.querySelector('#header-logout-btn')?.addEventListener('click', async () => {
      try {
        await signOut();
        showToast('Você saiu da sua conta.', 'info');
      } catch (err) {
        showToast(err.message || 'Erro ao sair.', 'error');
      }
    });

    container.querySelector('#global-search-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const q = e.target.value.trim();
        if (q) {
          showToast(`Busca global por "${q}" — disponível em breve em todos os mundos.`, 'info');
        }
      }
    });
  }

  store.subscribe(render);
  render(store.getState());
}
