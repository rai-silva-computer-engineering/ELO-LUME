import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { openAuthModal } from './authModal.js';
import { showToast } from './toast.js';
import { VISUAL_ASSETS } from '../assets/visualAssets.js';

function getInitials(name) {
  const parts = String(name || 'EL').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatBreadcrumbHtml(breadcrumb, currentRoute) {
  if (!currentRoute || currentRoute === '/') {
    return `
      <span class="text-slate-500 font-medium">Universo</span>
      <span class="text-slate-300 mx-1.5">›</span>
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
        : `<span class="text-slate-500 font-medium">${escapeText(part)}</span><span class="text-slate-300 mx-1.5">›</span>`
    )
    .join('');
}

export function initHeader(container, store) {
  if (!container) return;

  // Atalho ⌘K / Ctrl+K para focar a busca global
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
    const {
      breadcrumb,
      currentRoute,
      profile,
      user,
      unreadNotifications,
      hideHeader,
      editorialSearchQuery,
    } = state;

    if (currentRoute === '/lumeai' || Boolean(hideHeader)) {
      container.classList.add('hidden');
      container.innerHTML = '';
      return;
    }
    container.classList.remove('hidden');

    const activeInput = document.activeElement;
    const preserveFocus = activeInput && activeInput.id === 'global-search-input';
    const selStart = preserveFocus ? activeInput.selectionStart : null;
    const selEnd = preserveFocus ? activeInput.selectionEnd : null;

    const isEditorial = Boolean(currentRoute && currentRoute.startsWith('/editorial'));
    const isTecnologia = Boolean(currentRoute && currentRoute.startsWith('/tecnologia'));
    const isUniverso = !currentRoute || currentRoute === '/';
    const hasUnread = Number(unreadNotifications || 0) > 0;
    const displayName =
      profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Conta';
    const avatarUrl = profile?.avatar_url || '';
    const searchPlaceholder = isEditorial
      ? 'Pesquisar livros na Biblioteca Viva...'
      : isTecnologia
      ? 'Pesquisar projetos, laboratórios ou desafios...'
      : 'Pesquisar na EloLume...';
    const searchVal = isEditorial ? String(editorialSearchQuery || '') : '';

    container.innerHTML = `
      <!-- Esquerda: Botão ☰ (Desktop + Mobile) + Breadcrumb -->
      <div class="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          id="global-drawer-btn"
          aria-label="Abrir menu"
          title="Menu EloLume"
          class="w-9 h-9 rounded-xl bg-white hover:bg-slate-100 border border-slate-200/90 text-slate-700 flex items-center justify-center shrink-0 transition"
        >
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>

        <div class="text-[13.5px] truncate flex items-center">
          ${formatBreadcrumbHtml(breadcrumb, currentRoute)}
        </div>
      </div>

      <!-- Centro/Direita: Busca Única + 5 Atalhos Horizontais -->
      <div class="flex items-center gap-2.5 sm:gap-3 flex-1 justify-end">
        <div class="relative flex-1 max-w-md hidden sm:block">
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
            value="${escapeText(searchVal)}"
            placeholder="${escapeText(searchPlaceholder)}"
            class="w-full pl-10 pr-4 py-1.5 rounded-xl bg-slate-50/90 hover:bg-white focus:bg-white border border-slate-200/90 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition"
          />
        </div>

        <!-- 5 Atalhos Horizontais: Universo, Editorial, LumeAI (oficial), Notificações, Avatar -->
        <div class="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            data-header-route="/"
            title="Universo"
            aria-label="Universo"
            class="w-9 h-9 rounded-xl flex items-center justify-center transition ${
              isUniverso
                ? 'bg-blue-50 text-blue-700 border border-blue-200/80'
                : 'text-slate-600 hover:bg-slate-100 border border-transparent'
            }"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>
          </button>

          <button
            type="button"
            data-header-route="/editorial"
            title="Editorial • Biblioteca Viva"
            aria-label="Editorial"
            class="w-9 h-9 rounded-xl flex items-center justify-center transition ${
              isEditorial
                ? 'bg-[#FEF3C7] text-amber-800 border border-amber-300/80'
                : 'text-slate-600 hover:bg-slate-100 border border-transparent'
            }"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"/></svg>
          </button>

          <button
            type="button"
            data-header-route="/lumeai"
            title="LumeAI"
            aria-label="LumeAI"
            class="w-9 h-9 rounded-xl hover:bg-slate-100 flex items-center justify-center transition"
          >
            <img
              src="${VISUAL_ASSETS.lumeaiMenuIcon}"
              alt="LumeAI"
              class="w-6 h-6 rounded-full object-cover shadow-sm"
            />
          </button>

          <button
            type="button"
            id="header-notif-btn"
            title="Notificações"
            aria-label="Notificações"
            class="relative w-9 h-9 rounded-xl hover:bg-slate-100 text-slate-600 flex items-center justify-center transition"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
            ${
              hasUnread
                ? `<span class="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white"></span>`
                : ''
            }
          </button>

          ${
            user
              ? `<button
                   type="button"
                   id="header-profile-btn"
                   title="Meu Perfil (${escapeText(displayName)})"
                   aria-label="Meu Perfil"
                   class="ml-0.5 w-9 h-9 rounded-full overflow-hidden border-2 border-slate-200 hover:border-amber-400 flex items-center justify-center bg-blue-600 text-white text-xs font-bold shrink-0 transition shadow-sm"
                 >
                   ${
                     avatarUrl
                       ? `<img src="${escapeText(avatarUrl)}" alt="${escapeText(displayName)}" class="w-full h-full object-cover" />`
                       : escapeText(getInitials(displayName))
                   }
                 </button>`
              : `<button
                   type="button"
                   id="header-login-btn"
                   class="ml-1 px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-sm transition"
                 >Entrar</button>`
          }
        </div>
      </div>
    `;

    const inputEl = container.querySelector('#global-search-input');
    if (preserveFocus && inputEl) {
      inputEl.focus();
      if (selStart !== null && selEnd !== null) {
        try {
          inputEl.setSelectionRange(selStart, selEnd);
        } catch (_) {}
      }
    }

    container.querySelector('#global-drawer-btn')?.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('elolume:toggle-drawer'));
    });

    container.querySelectorAll('[data-header-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-header-route');
        if (target) navigate(target);
      });
    });

    container.querySelector('#header-notif-btn')?.addEventListener('click', () => {
      showToast(
        hasUnread
          ? `Você tem ${unreadNotifications} notificação(ões) não lida(s).`
          : 'Nenhuma notificação nova no momento.',
        'info'
      );
    });

    container.querySelector('#header-profile-btn')?.addEventListener('click', () => {
      navigate('/perfil');
    });

    container.querySelector('#header-login-btn')?.addEventListener('click', () => {
      openAuthModal('login');
    });

    inputEl?.addEventListener('input', (e) => {
      const q = e.target.value;
      if (isEditorial) {
        window.dispatchEvent(new CustomEvent('elolume:editorial-search', { detail: { query: q } }));
      }
    });

    inputEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !isEditorial && !isTecnologia) {
        const q = e.target.value.trim();
        if (q) {
          store.setState({ editorialSearchQuery: q });
          navigate('/editorial');
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('elolume:editorial-search', { detail: { query: q } }));
          }, 120);
        }
      }
    });
  }

  store.subscribe(render);
  render(store.getState());
}
