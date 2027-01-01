import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { openAuthModal } from './authModal.js';
import { showToast } from './toast.js';
import { VISUAL_ASSETS } from '../assets/visualAssets.js';
import { db } from '../services/db.js';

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
      <span class="text-slate-900 font-semibold">Início</span>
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

function formatNotifTime(iso) {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function initHeader(container, store) {
  if (!container) return;

  let notifOpen = false;
  let notifItems = [];
  let notifLoading = false;
  let lastNotifUserId = null;

  async function refreshUnreadCount() {
    const user = store.getState().user;
    if (!user) return;
    try {
      const count = await db.fetchUnreadNotificationsCount(user.id);
      if (Number(store.getState().unreadNotifications || 0) !== count) {
        store.setState({ unreadNotifications: count });
      }
    } catch (_) {}
  }

  async function openNotifPopover() {
    const user = store.getState().user;
    if (!user) {
      openAuthModal('login');
      return;
    }
    notifOpen = !notifOpen;
    if (!notifOpen) {
      render(store.getState());
      return;
    }
    notifLoading = true;
    render(store.getState());
    try {
      notifItems = await db.listNotifications(user.id, 20);
      const unread = notifItems.filter((n) => !n.is_read).length;
      store.setState({ unreadNotifications: unread });
    } catch {
      notifItems = [];
    } finally {
      notifLoading = false;
      render(store.getState());
    }
  }

  document.addEventListener('click', (e) => {
    if (!notifOpen) return;
    if (!e.target.closest('#header-notif-wrap')) {
      notifOpen = false;
      render(store.getState());
    }
  });

  setInterval(refreshUnreadCount, 30000);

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
    if (user?.id && user.id !== lastNotifUserId) {
      lastNotifUserId = user.id;
      refreshUnreadCount();
    } else if (!user) {
      lastNotifUserId = null;
      notifOpen = false;
      notifItems = [];
    }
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

          <div id="header-notif-wrap" class="relative">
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
            notifOpen
              ? `
            <div class="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-xl z-[90] overflow-hidden">
              <div class="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
                <span class="text-xs font-bold text-slate-900">Notificações</span>
                ${
                  notifItems.some((n) => !n.is_read)
                    ? `<button type="button" id="header-notif-read-all" class="text-[11px] font-semibold text-violet-700 hover:underline cursor-pointer">Marcar todas como lidas</button>`
                    : ''
                }
              </div>
              <div class="max-h-80 overflow-y-auto divide-y divide-slate-100">
                ${
                  notifLoading
                    ? `<p class="p-4 text-xs text-slate-400 text-center">Carregando...</p>`
                    : notifItems.length === 0
                    ? `<p class="p-5 text-xs text-slate-400 text-center">Nenhuma notificação nova no momento.</p>`
                    : notifItems
                        .map((n) => {
                          const icon =
                            n.type === 'dm'
                              ? '💬'
                              : n.type === 'solution'
                              ? '✅'
                              : n.type === 'follow'
                              ? '👥'
                              : '💡';
                          return `
                            <button
                              type="button"
                              data-notif-item="${escapeText(n.id)}"
                              data-notif-link="${escapeText(n.link_url || '/social')}"
                              class="w-full px-4 py-3 text-left hover:bg-slate-50 transition flex items-start gap-2.5 cursor-pointer ${
                                n.is_read ? 'opacity-70' : 'bg-[#F5F3FF]/45'
                              }"
                            >
                              <span class="text-sm shrink-0 mt-0.5">${icon}</span>
                              <div class="min-w-0 flex-1">
                                <p class="text-xs font-bold text-slate-900 leading-snug">${escapeText(n.title || 'Nova atualização')}</p>
                                ${
                                  n.body
                                    ? `<p class="text-[11px] text-slate-600 line-clamp-2 mt-0.5">${escapeText(n.body)}</p>`
                                    : ''
                                }
                                <p class="text-[10px] text-slate-400 mt-1">${escapeText(formatNotifTime(n.created_at))}</p>
                              </div>
                              ${!n.is_read ? `<span class="w-2 h-2 rounded-full bg-violet-600 shrink-0 mt-1.5"></span>` : ''}
                            </button>
                          `;
                        })
                        .join('')
                }
              </div>
            </div>
          `
              : ''
          }
          </div>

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

    container.querySelector('#header-notif-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openNotifPopover();
    });

    container.querySelector('#header-notif-read-all')?.addEventListener('click', async (e) => {
      e.stopPropagation();
      const u = store.getState().user;
      if (!u || typeof db.markAllNotificationsRead !== 'function') return;
      try {
        await db.markAllNotificationsRead(u.id);
        notifItems = notifItems.map((n) => ({ ...n, is_read: true }));
        store.setState({ unreadNotifications: 0 });
        render(store.getState());
      } catch (_) {}
    });

    container.querySelectorAll('[data-notif-item]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-notif-item');
        const link = btn.getAttribute('data-notif-link') || '/social';
        notifOpen = false;
        const target = notifItems.find((n) => n.id === id);
        if (target && !target.is_read) {
          target.is_read = true;
          db.markNotificationRead(id).catch(() => {});
          const unread = notifItems.filter((n) => !n.is_read).length;
          store.setState({ unreadNotifications: unread });
        }
        render(store.getState());
        navigate(link);
      });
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
            renderMobileBottomNav(state);
  }, 120);
          renderMobileBottomNav(state);
  }
        renderMobileBottomNav(state);
  }
      renderMobileBottomNav(state);
  });
    renderMobileBottomNav(state);
  }

  function renderMobileBottomNav(state) {
    let navEl = document.getElementById('elolume-mobile-nav');
    if (!navEl) {
      navEl = document.createElement('nav');
      navEl.id = 'elolume-mobile-nav';
      navEl.setAttribute('aria-label', 'Navegação principal no celular');
      document.body.appendChild(navEl);
    }

    const route = state.currentRoute || '/';
    const user = state.user;
    const items = [
      {
        route: '/',
        label: 'Início',
        active: route === '/',
        icon: '<svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>',
      },
      {
        route: '/editorial',
        label: 'Editorial',
        active: route.startsWith('/editorial'),
        icon: '<svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v18H4.5A2.5 2.5 0 0 1 2 18.5z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v18h7.5a2.5 2.5 0 0 0 2.5-2.5z"/></svg>',
      },
      {
        route: '/tecnologia',
        label: 'Tecnologia',
        active: route.startsWith('/tecnologia'),
        icon: '<svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
      },
      {
        route: '/social',
        label: 'Social',
        active: route.startsWith('/social'),
        icon: '<svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
      },
      {
        route: user ? '/perfil' : '__login__',
        label: user ? 'Perfil' : 'Entrar',
        active: route.startsWith('/perfil'),
        icon: '<svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
      },
    ];

    navEl.innerHTML = items
      .map(
        (item) => `
        <button
          type="button"
          data-mobile-nav-route="${item.route}"
          class="flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition cursor-pointer ${
            item.active
              ? 'text-blue-700 font-bold'
              : 'text-slate-500 hover:text-slate-800 font-medium'
          }"
        >
          <span class="px-3 py-1 rounded-full transition ${
            item.active ? 'bg-blue-50 text-blue-700' : ''
          }">${item.icon}</span>
          <span class="text-[10px] leading-tight">${item.label}</span>
        </button>
      `
      )
      .join('');

    navEl.querySelectorAll('[data-mobile-nav-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-mobile-nav-route');
        if (target === '__login__') {
          openAuthModal('login');
          return;
        }
        if (target) navigate(target);
      });
    });
  }

  store.subscribe(render);
  render(store.getState());
}
