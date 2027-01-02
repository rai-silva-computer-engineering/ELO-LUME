import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { openAuthModal } from './authModal.js';
import { VISUAL_ASSETS } from '../assets/visualAssets.js';

const ICONS = {
  universo: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>`,
  editorial: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"/></svg>`,
  tecnologia: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>`,
  educacao: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
  social: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  videos: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`,
  jogos: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4"/><circle cx="15.5" cy="11" r="1"/><circle cx="17.5" cy="13" r="1"/></svg>`,
  salvos: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
  config: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  ajuda: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M4.93 4.93l4.24 4.24M14.83 14.83l4.24 4.24M14.83 9.17l4.24-4.24M4.93 19.07l4.24-4.24"/></svg>`,
  sobre: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
};

const WORLD_ITEMS = [
  { id: 'universo', label: 'Universo', icon: ICONS.universo, route: '/' },
  { id: 'editorial', label: 'Editorial', icon: ICONS.editorial, route: '/editorial' },
  { id: 'tecnologia', label: 'Tecnologia', icon: ICONS.tecnologia, route: '/tecnologia' },
  { id: 'educacao', label: 'Educação', icon: ICONS.educacao, route: '/educacao' },
  { id: 'social', label: 'Social', icon: ICONS.social, route: '/social' },
  { id: 'videos', label: 'Vídeos', icon: ICONS.videos, route: '/videos' },
  { id: 'jogos', label: 'Jogos', icon: ICONS.jogos, route: '/jogos' },
  { id: 'lumeai', label: 'LumeAI', imageIcon: VISUAL_ASSETS.lumeaiMenuIcon, route: '/lumeai' },
];

const SECONDARY_ITEMS = [
  { id: 'salvos', label: 'Salvos', icon: ICONS.salvos, route: '/perfil?tab=salvos' },
  { id: 'config', label: 'Configurações', icon: ICONS.config, modal: 'config' },
  { id: 'ajuda', label: 'Ajuda e Suporte', icon: ICONS.ajuda, modal: 'ajuda' },
  { id: 'sobre', label: 'Sobre a EloLume', icon: ICONS.sobre, route: '/sobre' },
];

const LEGACY_SIDEBAR_CLASSES = [
  'md:static',
  'lg:static',
  'xl:static',
  'md:translate-x-0',
  'lg:translate-x-0',
  'xl:translate-x-0',
  'md:block',
  'lg:block',
  'md:flex',
  'lg:flex',
  'static',
  'relative',
  'is-drawer-open',
  'is-mobile-open',
];

const LEGACY_MAIN_OFFSET_CLASSES = [
  'ml-64',
  'md:ml-64',
  'lg:ml-64',
  'pl-64',
  'md:pl-64',
  'lg:pl-64',
];

function getInitials(name) {
  const parts = String(name || 'EL').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function initSidebar(container, store) {
  if (!container) return;

  // Garante remoção de qualquer classe legada que travava a sidebar aberta no desktop
  container.classList.remove(...LEGACY_SIDEBAR_CLASSES);
  container.setAttribute('aria-hidden', 'true');

  ['app-main', 'elolume-app', 'world-stage'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.remove(...LEGACY_MAIN_OFFSET_CLASSES);
  });

  function ensureBackdrop() {
    let backdrop = document.getElementById('sidebar-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'sidebar-backdrop';
      backdrop.className = 'fixed inset-0 z-[55] bg-slate-900/35 backdrop-blur-[2px] hidden transition-opacity';
      document.body.appendChild(backdrop);
    }
    return backdrop;
  }

  let activeInfoModal = null;

  function openDrawer() {
    const backdrop = ensureBackdrop();
    container.classList.remove('hidden');
    container.classList.add('is-drawer-open');
    container.setAttribute('aria-hidden', 'false');
    backdrop.classList.remove('hidden');
  }

  function closeDrawer() {
    const backdrop = document.getElementById('sidebar-backdrop');
    container.classList.remove('is-drawer-open', 'is-mobile-open');
    container.setAttribute('aria-hidden', 'true');
    if (backdrop) backdrop.classList.add('hidden');
  }

  function toggleDrawer() {
    if (container.classList.contains('is-drawer-open')) closeDrawer();
    else openDrawer();
  }

  // Inicia sempre fechada em mobile e desktop
  closeDrawer();

  window.addEventListener('elolume:toggle-drawer', toggleDrawer);
  window.addEventListener('elolume:toggle-mobile-sidebar', toggleDrawer);
  window.addEventListener('elolume:close-drawer', closeDrawer);

  ensureBackdrop().addEventListener('click', closeDrawer);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && container.classList.contains('is-drawer-open')) {
      closeDrawer();
    }
  });

  // Delegação única no container da gaveta: ✕, links, modais e perfil nunca perdem o listener
  container.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('#drawer-close-btn, [data-close-drawer]');
    if (closeBtn) {
      e.preventDefault();
      e.stopPropagation();
      closeDrawer();
      return;
    }

    const routeBtn = e.target.closest('[data-drawer-route]');
    if (routeBtn) {
      e.preventDefault();
      const target = routeBtn.getAttribute('data-drawer-route');
      closeDrawer();
      if (target) navigate(target);
      return;
    }

    const modalBtn = e.target.closest('[data-drawer-modal]');
    if (modalBtn) {
      e.preventDefault();
      const modal = modalBtn.getAttribute('data-drawer-modal');
      if (modal) openInfoModal(modal);
      return;
    }

    const profileBtn = e.target.closest('#drawer-profile-btn');
    if (profileBtn) {
      e.preventDefault();
      closeDrawer();
      const currentUser = store?.getState?.()?.user;
      if (!currentUser) {
        openAuthModal('login');
      } else {
        navigate('/perfil');
      }
    }
  });

  function openInfoModal(type) {
    activeInfoModal = type;
    closeDrawer();
    renderInfoModal();
  }

  function closeInfoModal() {
    activeInfoModal = null;
    document.getElementById('elolume-sidebar-info-modal')?.remove();
  }

  function renderInfoModal() {
    document.getElementById('elolume-sidebar-info-modal')?.remove();
    if (!activeInfoModal) return;

    const map = {
      config: {
        title: 'Configurações e Privacidade',
        body: 'Gerencie sua conta, privacidade de rascunhos (protegidos por RLS no Supabase) e preferências do ecossistema EloLume. Para editar seus dados de autor ou foto, acesse Meu Perfil.',
      },
      ajuda: {
        title: 'Ajuda e Suporte',
        body: 'Precisa de orientação para publicar livros, usar Markdown, LaTeX, diagramas ou configurar seu perfil de autor? Converse diretamente com a LumeAI no menu ou acesse Sobre a EloLume.',
      },
    };
    const content = map[activeInfoModal];
    if (!content) return;

    const overlay = document.createElement('div');
    overlay.id = 'elolume-sidebar-info-modal';
    overlay.className = 'fixed inset-0 z-[70] bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4';
    overlay.innerHTML = `
      <div class="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
        <div class="flex items-center justify-between gap-3">
          <h3 class="text-base font-bold text-slate-900">${escapeText(content.title)}</h3>
          <button type="button" data-close-info class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center">✕</button>
        </div>
        <p class="text-sm text-slate-600 leading-relaxed">${escapeText(content.body)}</p>
        <div class="flex justify-end">
          <button type="button" data-close-info class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition">Entendi</button>
        </div>
      </div>
    `;
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-close-info]')) {
        closeInfoModal();
      }
    });
    document.body.appendChild(overlay);
  }

  function render(state) {
    const { currentRoute, profile, user } = state;
    const displayName =
      profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Visitante';
    const isVerifiedAuthor = Boolean(
      profile?.author_verified || profile?.author_verification_status === 'verified'
    );
    const isAdminUser = Boolean(profile?.is_admin);
    const roleLabel = !user
      ? 'Entrar na EloLume'
      : profile?.is_author
      ? isVerifiedAuthor
        ? 'Autor Verificado'
        : profile?.author_verification_status === 'rejected'
        ? 'Autor • Ajuste pendente'
        : 'Autor • Em análise'
      : 'Leitor EloLume';
    const avatarUrl = profile?.avatar_url || '';

    container.innerHTML = `
      <div class="h-full flex flex-col bg-white border-r border-slate-200 shadow-2xl">
        <!-- Topo da Gaveta: Lumizinha + EloLume + ✕ -->
        <div class="h-14 px-4 flex items-center justify-between gap-2 border-b border-slate-100 shrink-0">
          <button type="button" data-drawer-route="/" class="flex items-center gap-2.5 text-left group">
            <img
              src="${VISUAL_ASSETS.logoElolume}"
              alt="EloLume"
              class="w-9 h-9 object-contain shrink-0"
            />
            <span class="text-base font-extrabold tracking-tight text-slate-900">EloLume</span>
          </button>
          <button
            type="button"
            id="drawer-close-btn"
            data-close-drawer
            aria-label="Fechar menu"
            class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 flex items-center justify-center text-sm transition cursor-pointer"
          >✕</button>
        </div>

        <!-- Links dos 5 Mundos + LumeAI + Secundários -->
        <nav class="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          <div class="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Ecossistema</div>
          ${WORLD_ITEMS.map((item) => {
            const isActive =
              item.route === '/'
                ? currentRoute === '/'
                : Boolean(currentRoute && currentRoute.startsWith(item.route));
            const iconHtml = item.imageIcon
              ? `<img src="${item.imageIcon}" alt="${escapeText(item.label)}" class="w-5 h-5 rounded-full object-cover shrink-0" />`
              : item.icon;
            return `
              <button
                type="button"
                data-drawer-route="${item.route}"
                class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? item.id === 'editorial'
                      ? 'bg-[#FEF6E4] text-amber-900 font-semibold border border-[#FDE68A]'
                      : 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-100/80'
                }"
              >
                ${iconHtml}
                <span class="truncate">${escapeText(item.label)}</span>
              </button>
            `;
          }).join('')}

          ${
            isAdminUser
              ? `
                <div class="my-3 border-t border-slate-100"></div>
                <div class="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-amber-700">Administração</div>
                <button
                  type="button"
                  data-drawer-route="/admin"
                  class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    currentRoute && currentRoute.startsWith('/admin')
                      ? 'bg-[#FEF6E4] text-amber-950 font-semibold border border-[#FDE68A]'
                      : 'text-amber-900 hover:bg-amber-50'
                  }"
                >
                  <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z"/></svg>
                  <span class="truncate">Painel de Revisão</span>
                </button>
              `
              : ''
          }

          <div class="my-3 border-t border-slate-100"></div>

          ${SECONDARY_ITEMS.map((item) => {
            const isActive = item.route && currentRoute === item.route.split('?')[0];
            return `
              <button
                type="button"
                ${item.route ? `data-drawer-route="${item.route}"` : `data-drawer-modal="${item.modal}"`}
                class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-slate-100 text-slate-900 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }"
              >
                ${item.icon}
                <span class="truncate">${escapeText(item.label)}</span>
              </button>
            `;
          }).join('')}
        </nav>

        <!-- Base: Bloco do Perfil -->
        <div class="p-3 border-t border-slate-100 shrink-0">
          <button
            type="button"
            id="drawer-profile-btn"
            class="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition text-left"
          >
            ${
              avatarUrl
                ? `<img src="${escapeText(avatarUrl)}" alt="${escapeText(displayName)}" class="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0" />`
                : `<span class="w-9 h-9 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0">${escapeText(getInitials(displayName))}</span>`
            }
            <div class="min-w-0 flex-1">
              <div class="text-sm font-semibold text-slate-900 truncate">${escapeText(displayName)}</div>
              <div class="text-[11px] text-slate-500 truncate">${escapeText(roleLabel)}</div>
            </div>
            <span class="text-slate-400 text-xs shrink-0">›</span>
          </button>
        </div>
      </div>
    `;
  }

  store.subscribe(render);
  render(store.getState());
}
