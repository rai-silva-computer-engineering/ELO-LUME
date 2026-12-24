import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { openAuthModal } from './authModal.js';
import { showToast } from './toast.js';
import { VISUAL_ASSETS } from '../assets/visualAssets.js';

const COLLAPSE_STORAGE_KEY = 'elolume_sidebar_collapsed';

const ICONS = {
  universo: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="6.5"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-24 12 12)"/><circle cx="15" cy="9" r="0.8" fill="currentColor"/></svg>`,
  lumeai: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2v2"/><path d="M4.93 4.93l1.41 1.41"/><path d="M19.07 4.93l-1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M12 6a5 5 0 0 0-3 9v1a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-1a5 5 0 0 0-3-9z"/></svg>`,
  feeds: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1.5" fill="currentColor"/></svg>`,
  amigos: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  grupos: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="3"/><circle cx="5" cy="9" r="2.2"/><circle cx="19" cy="9" r="2.2"/><path d="M7.5 20v-1.5a4.5 4.5 0 0 1 9 0V20"/><path d="M2 20v-1a3 3 0 0 1 3-3"/><path d="M22 20v-1a3 3 0 0 0-3-3"/></svg>`,
  lembrancas: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>`,
  assinaturas: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18h18"/><path d="M4 15l2-9 6 4 6-4 2 9H4z"/></svg>`,
  config: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  ajuda: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M4.93 4.93l4.24 4.24"/><path d="M14.83 14.83l4.24 4.24"/><path d="M14.83 9.17l4.24-4.24"/><path d="M4.93 19.07l4.24-4.24"/></svg>`,
  sobre: `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
};

const PRIMARY_ITEMS = [
  { id: 'universo', label: 'Universo', icon: ICONS.universo, route: '/' },
  { id: 'lumeai', label: 'LumeAI', imageIcon: VISUAL_ASSETS.lumeaiMenuIcon, route: '/lumeai' },
  { id: 'feeds', label: 'Feeds', icon: ICONS.feeds, route: '/social', hint: 'Mundo Social • Feeds' },
  { id: 'amigos', label: 'Amigos', icon: ICONS.amigos, route: '/social', hint: 'Mundo Social • Amigos' },
  { id: 'grupos', label: 'Grupos', icon: ICONS.grupos, route: '/social', hint: 'Mundo Social • Grupos' },
  { id: 'lembrancas', label: 'Lembranças', icon: ICONS.lembrancas, route: '/social', hint: 'Mundo Social • Lembranças' },
];

const SECONDARY_ITEMS = [
  { id: 'assinaturas', label: 'Assinaturas', icon: ICONS.assinaturas, modal: 'assinaturas' },
  { id: 'config', label: 'Configurações e Privacidade', icon: ICONS.config, modal: 'config' },
  { id: 'ajuda', label: 'Ajuda e Suporte', icon: ICONS.ajuda, modal: 'ajuda' },
  { id: 'sobre', label: 'Sobre a EloLume', icon: ICONS.sobre, route: '/sobre' },
];

function getInitials(name) {
  const parts = String(name || 'EL').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function initSidebar(container, store) {
  if (!container) return;

  let isCollapsed = false;
  let activeInfoModal = null;
  let activeShortcut = 'universo';

  try {
    isCollapsed = localStorage.getItem(COLLAPSE_STORAGE_KEY) === 'true';
  } catch {
    isCollapsed = false;
  }

  function syncDrawerClasses() {
    container.classList.toggle('is-collapsed', isCollapsed);
  }

  function closeMobileDrawer() {
    container.classList.remove('is-mobile-open');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (backdrop) backdrop.classList.add('hidden');
  }

  function openMobileDrawer() {
    container.classList.add('is-mobile-open');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (backdrop) backdrop.classList.remove('hidden');
  }

  const backdrop = document.getElementById('sidebar-backdrop');
  if (backdrop) {
    backdrop.addEventListener('click', closeMobileDrawer);
  }

  window.addEventListener('elolume:toggle-mobile-sidebar', () => {
    if (container.classList.contains('is-mobile-open')) closeMobileDrawer();
    else openMobileDrawer();
  });

  function renderInfoModal(state) {
    if (!activeInfoModal) return '';
    const userEmail = state.user?.email || 'Não conectado';
    const userName = state.profile?.full_name || 'Visitante';

    const contentMap = {
      assinaturas: {
        badge: 'Ecossistema EloLume',
        title: 'Assinaturas e Planos',
        body: `
          <div class="space-y-3 text-sm text-slate-600">
            <p>Você está no plano <strong>Explorador Gratuito</strong> com acesso ao Universo, Biblioteca Viva e ativação de Perfil de Autor.</p>
            <div class="rounded-2xl bg-blue-50/80 border border-blue-200 p-4 space-y-1">
              <div class="font-bold text-slate-900">EloLume Institucional & Plus (em breve)</div>
              <p class="text-xs text-slate-600">Bibliotecas exclusivas para escolas e universidades, recursos avançados da LumiAI e ferramentas ampliadas de publicação.</p>
            </div>
          </div>
        `,
      },
      config: {
        badge: 'Conta & Segurança',
        title: 'Configurações e Privacidade',
        body: `
          <div class="space-y-3 text-sm text-slate-600">
            <div class="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
              <div class="text-xs text-slate-500">Nome na plataforma</div>
              <div class="font-semibold text-slate-900">${escapeText(userName)}</div>
              <div class="text-xs text-slate-500 pt-1">E-mail da conta</div>
              <div class="font-medium text-slate-800">${escapeText(userEmail)}</div>
            </div>
            <p class="text-xs text-slate-500">Seus documentos de verificação de autor ficam em armazenamento privado protegidos por políticas de segurança (RLS).</p>
          </div>
        `,
      },
      ajuda: {
        badge: 'Suporte EloLume',
        title: 'Ajuda e Suporte',
        body: `
          <div class="space-y-3 text-sm text-slate-600">
            <p>Precisa de ajuda para publicar um livro, ativar seu perfil de autor ou navegar pelos mundos?</p>
            <div class="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
              <div><strong>• Publicar obra:</strong> entre no Mundo <strong>Editorial</strong> e clique em <strong>Quero Publicar</strong>.</div>
              <div><strong>• Assistente inteligente:</strong> clique em <strong>LumeAI</strong> no menu lateral para abrir o chat dedicado.</div>
            </div>
          </div>
        `,
      },
    };

    const modal = contentMap[activeInfoModal];
    if (!modal) return '';

    return `
      <div class="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4" data-close-info="true">
        <div class="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <span class="text-[11px] uppercase tracking-wider font-semibold text-blue-600">${modal.badge}</span>
              <h3 class="text-lg font-bold text-slate-900 mt-0.5">${modal.title}</h3>
            </div>
            <button type="button" data-close-info="true" class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center">✕</button>
          </div>
          ${modal.body}
          <div class="flex justify-end pt-2">
            <button type="button" data-close-info="true" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition">Entendi</button>
          </div>
        </div>
      </div>
    `;
  }

  function render(state) {
    syncDrawerClasses();
    const currentRoute = state.currentRoute || '/';
    const user = state.user;
    const profile = state.profile || {};
    const displayName = user
      ? profile.full_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Explorador'
      : 'Entrar / Criar conta';
    const roleLabel = user ? (profile.is_author ? 'Autor EloLume' : 'Explorador') : 'Acesse sua conta';

    if (currentRoute === '/') {
      activeShortcut = 'universo';
    } else if (currentRoute === '/lumeai') {
      activeShortcut = 'lumeai';
    } else if (currentRoute === '/sobre') {
      activeShortcut = 'sobre';
    } else if (currentRoute !== '/social') {
      activeShortcut = '';
    }

    const renderNavButton = (item) => {
      const isActive =
        (item.id === 'universo' && currentRoute === '/') ||
        (item.id === 'lumeai' && currentRoute === '/lumeai') ||
        (item.id === 'sobre' && currentRoute === '/sobre') ||
        (item.route === '/social' && currentRoute === '/social' && activeShortcut === item.id);

      return `
        <button
          type="button"
          title="${escapeText(item.label)}"
          data-nav-id="${item.id}"
          ${item.route ? `data-route="${item.route}"` : ''}
          ${item.action ? `data-action="${item.action}"` : ''}
          ${item.modal ? `data-modal="${item.modal}"` : ''}
          ${item.hint ? `data-hint="${escapeText(item.hint)}"` : ''}
          class="sidebar-nav-btn relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] transition-all duration-150 ${
            isActive
              ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold'
              : 'text-[#1E293B] hover:bg-slate-100/80 font-medium'
          }"
        >
          ${
            isActive
              ? `<span class="absolute left-0 top-1/2 -translate-y-1/2 w-[3.5px] h-6 rounded-r-full bg-[#1D4ED8]"></span>`
              : ''
          }
          ${
            item.imageIcon
              ? `<img src="${item.imageIcon}" alt="${escapeText(item.label)}" class="w-6 h-6 rounded-full object-contain shrink-0 ${
                  isActive ? 'ring-2 ring-cyan-300/80 shadow-[0_0_12px_rgba(56,189,248,0.55)]' : 'drop-shadow-[0_1px_4px_rgba(56,189,248,0.3)]'
                }" />`
              : `<span class="${isActive ? 'text-[#1D4ED8]' : 'text-[#334155]'}">${item.icon}</span>`
          }
          <span class="sidebar-label truncate text-left leading-snug">${escapeText(item.label)}</span>
        </button>
      `;
    };

    container.innerHTML = `
      <div class="h-full bg-white lg:rounded-[26px] border-r lg:border border-slate-200/85 shadow-[0_8px_30px_rgba(15,23,42,0.05)] flex flex-col overflow-hidden">
        <!-- Topo da Sidebar: Logo + Botão Encolher Drawer -->
        <div class="sidebar-header-row px-4 pt-5 pb-4 flex items-center justify-between gap-2 border-b border-slate-100">
          <button type="button" data-route="/" data-nav-id="universo" class="flex items-center gap-2.5 min-w-0 text-left">
            <img
              src="${VISUAL_ASSETS.logoElolume}"
              alt="EloLume"
              class="w-10 h-10 object-contain shrink-0 mix-blend-multiply"
            />
            <span class="sidebar-brand-text font-display text-[21px] font-extrabold tracking-tight text-[#0B1324] truncate">
              EloLume
            </span>
          </button>

          <button
            type="button"
            id="sidebar-collapse-btn"
            title="${isCollapsed ? 'Expandir menu' : 'Recolher menu'}"
            aria-label="${isCollapsed ? 'Expandir menu' : 'Recolher menu'}"
            class="hidden lg:flex w-8 h-8 rounded-lg border border-slate-200/90 hover:bg-slate-100 text-slate-600 items-center justify-center text-sm font-semibold transition shrink-0"
          >
            ${isCollapsed ? '»' : '«'}
          </button>
        </div>

        <!-- Navegação Principal -->
        <nav class="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          ${PRIMARY_ITEMS.map(renderNavButton).join('')}

          <div class="my-4 border-t border-slate-100"></div>

          ${SECONDARY_ITEMS.map(renderNavButton).join('')}
        </nav>

        <!-- Rodapé: Perfil do Usuário -->
        <div class="px-3 py-3.5 border-t border-slate-100 bg-white">
          <div class="sidebar-profile-row flex items-center justify-between gap-2.5 px-1.5 py-1 rounded-xl hover:bg-slate-50 transition">
            <button
              type="button"
              id="sidebar-profile-btn"
              class="flex items-center gap-2.5 min-w-0 text-left flex-1"
            >
              <div class="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
                ${escapeText(getInitials(user ? displayName : 'EL'))}
              </div>
              <div class="sidebar-profile-meta min-w-0">
                <div class="text-[13px] font-bold text-slate-900 truncate leading-tight">${escapeText(displayName)}</div>
                <div class="text-[11px] text-slate-500 truncate">${escapeText(roleLabel)}</div>
              </div>
            </button>

            <button
              type="button"
              data-modal="config"
              title="Configurações"
              class="sidebar-profile-action w-8 h-8 rounded-lg hover:bg-slate-200/70 text-slate-600 flex items-center justify-center shrink-0 transition"
            >
              ${ICONS.config}
            </button>
          </div>
        </div>
      </div>

      ${renderInfoModal(state)}
    `;

    const collapseBtn = container.querySelector('#sidebar-collapse-btn');
    if (collapseBtn) {
      collapseBtn.addEventListener('click', () => {
        isCollapsed = !isCollapsed;
        try {
          localStorage.setItem(COLLAPSE_STORAGE_KEY, String(isCollapsed));
        } catch {
          // ignore
        }
        render(store.getState());
      });
    }

    const profileBtn = container.querySelector('#sidebar-profile-btn');
    if (profileBtn) {
      profileBtn.addEventListener('click', () => {
        closeMobileDrawer();
        if (!store.getState().user) {
          openAuthModal('login');
        } else {
          activeInfoModal = 'config';
          render(store.getState());
        }
      });
    }

    container.querySelectorAll('[data-route], [data-action], [data-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const navId = btn.dataset.navId;
        const route = btn.dataset.route;
        const action = btn.dataset.action;
        const modal = btn.dataset.modal;
        const hint = btn.dataset.hint;

        if (navId) activeShortcut = navId;
        closeMobileDrawer();

        if (action === 'open-lumi') {
          window.dispatchEvent(new CustomEvent('elolume:open-lumi'));
          return;
        }
        if (modal) {
          activeInfoModal = modal;
          render(store.getState());
          return;
        }
        if (route) {
          navigate(route);
          if (hint) showToast(hint, 'info');
        }
      });
    });

    container.querySelectorAll('[data-close-info="true"]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target === el || el.tagName === 'BUTTON') {
          activeInfoModal = null;
          render(store.getState());
        }
      });
    });
  }

  store.subscribe(render);
  render(store.getState());
}
