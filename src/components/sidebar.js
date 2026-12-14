import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { showToast } from './toast.js';

const MAIN_NAV = [
  {
    path: '/',
    label: 'Universo',
    icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14.5 14.5 0 0 0 0 18M12 3a14.5 14.5 0 0 1 0 18"/></svg>`,
  },
  {
    path: '/editorial',
    label: 'Editorial',
    icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  },
  {
    path: '/tecnologia',
    label: 'Tecnologia',
    icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 1v3m6-3v3M9 20v3m6-3v3M20 9h3m-3 6h3M1 9h3m-3 6h3"/></svg>`,
  },
  {
    path: '/educacao',
    label: 'Educação',
    icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/></svg>`,
  },
  {
    path: '/social',
    label: 'Social',
    icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  },
  {
    path: '/videos',
    label: 'Vídeos',
    icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>`,
  },
];

const MY_SPACE = [
  {
    path: '/editorial',
    label: 'Estúdio & Biblioteca',
    icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  },
  {
    path: '/social',
    label: 'Comunidade',
    icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  },
];

const SUPPORT_LINKS = [
  {
    action: 'about',
    label: 'Quem Somos',
    icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>`,
  },
  {
    action: 'events',
    label: 'Eventos & Maratonas',
    icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`,
  },
  {
    action: 'help',
    label: 'Central de Ajuda',
    icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/></svg>`,
  },
];

function bindAssetFallback(root) {
  root.querySelectorAll('[data-asset-img]').forEach((img) => {
    const reveal = () => {
      if (img.naturalWidth > 0) {
        img.classList.remove('hidden');
        img.nextElementSibling?.classList.add('hidden');
      }
    };
    if (img.complete) reveal();
    else img.addEventListener('load', reveal, { once: true });
  });
}

export function initSidebar(container, store) {
  function render(state) {
    const { currentRoute, profile } = state;
    const level = Number(profile?.level || 1);
    const xp = Number(profile?.xp_total || 0);
    const streak = Number(profile?.streak_days || 0);
    const nextXp = level * 1000;
    const pct = Math.min(100, Math.max(8, Math.round((xp / nextXp) * 100)));

    const renderNav = (items, checkActive = true) =>
      items
        .map((item) => {
          const active = checkActive && currentRoute === item.path;
          const cls = active
            ? 'lume-pill-active text-cyan-200 font-semibold'
            : 'text-slate-300/90 hover:text-white hover:bg-cyan-400/10 border border-transparent';
          return `
            <button type="button" data-route="${item.path}" class="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition ${cls}">
              <span class="${active ? 'text-cyan-300' : 'text-slate-400'}">${item.icon}</span>
              <span class="truncate">${escapeText(item.label)}</span>
            </button>
          `;
        })
        .join('');

    const supportButtons = SUPPORT_LINKS.map(
      (item) => `
        <button type="button" data-support="${item.action}" class="w-full flex items-center gap-3 px-3 py-1.5 rounded-xl text-xs text-slate-400 hover:text-slate-100 hover:bg-cyan-400/10 transition">
          <span>${item.icon}</span>
          <span class="truncate">${escapeText(item.label)}</span>
        </button>
      `
    ).join('');

    container.innerHTML = `
      <div class="p-4 border-b border-cyan-400/15 text-center">
        <button type="button" data-route="/" class="group inline-flex flex-col items-center focus:outline-none">
          <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-400/30 via-blue-500/30 to-indigo-600/40 border border-cyan-300/40 shadow-[0_0_24px_rgba(56,189,248,0.35)] flex items-center justify-center overflow-hidden">
            <img data-asset-img src="/assets/logo.png" alt="Logo EloLume" class="w-full h-full object-cover hidden" />
            <svg class="w-7 h-7 text-cyan-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <circle cx="12" cy="10" r="5" fill="rgba(56,189,248,0.2)"/>
              <path d="M9 18h6M10 21h4M12 2v1M4.2 5.2l.7.7M19.8 5.2l-.7.7"/>
            </svg>
          </div>
          <div class="mt-2 text-lg font-extrabold tracking-tight text-white">
            Elo<span class="text-cyan-400">Lume</span>
          </div>
          <p class="text-[11px] leading-snug text-slate-400 mt-0.5 px-2">
            Onde o conhecimento ilumina ideias e conecta mundos.
          </p>
        </button>
      </div>

      <nav class="flex-1 overflow-y-auto px-3 py-3 space-y-4" aria-label="Navegação principal">
        <div>
          <p class="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">Seção Principal</p>
          <div class="space-y-1">${renderNav(MAIN_NAV, true)}</div>
        </div>

        <div>
          <p class="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">Meu Espaço</p>
          <div class="space-y-1">${renderNav(MY_SPACE, false)}</div>
        </div>

        <div>
          <p class="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">Institucional & Suporte</p>
          <div class="space-y-0.5">${supportButtons}</div>
        </div>
      </nav>

      <div class="p-3">
        <div class="rounded-2xl p-3.5 bg-gradient-to-br from-blue-600/35 via-indigo-700/30 to-cyan-600/25 border border-cyan-400/30 shadow-[0_8px_24px_rgba(14,165,233,0.18)]">
          <div class="flex items-center justify-between text-[11px]">
            <span class="px-2 py-0.5 rounded-full bg-blue-950/80 border border-cyan-400/30 text-cyan-200 font-semibold">Nível ${level}</span>
            <span class="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-200 font-semibold">${streak} dias</span>
          </div>
          <p class="mt-2.5 text-xs font-bold text-white">Jornada do Conhecimento</p>
          <div class="mt-1 flex items-center justify-between text-[11px] text-slate-300">
            <span>Explorador</span>
            <span class="text-cyan-300 font-medium">${xp} / ${nextXp} XP</span>
          </div>
          <div class="mt-1.5 h-1.5 rounded-full bg-slate-900/80 overflow-hidden">
            <div class="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-400" style="width: ${pct}%"></div>
          </div>
          <button type="button" data-support="journey" class="mt-2.5 w-full py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-white transition">
            Ver minha jornada →
          </button>
        </div>
      </div>
    `;

    bindAssetFallback(container);
  }

  container.addEventListener('click', (event) => {
    const routeBtn = event.target.closest('[data-route]');
    if (routeBtn) {
      navigate(routeBtn.dataset.route);
      return;
    }
    const supportBtn = event.target.closest('[data-support]');
    if (!supportBtn) return;

    const map = {
      about: 'EloLume: ecossistema digital que integra Editorial, Tecnologia, Educação, Social e Vídeos.',
      events: 'Eventos & Maratonas estarão integrados aos Desafios do Universo na próxima etapa.',
      help: 'Precisa de ajuda? Clique na LumiAI no canto inferior direito.',
      journey: 'Sua Jornada do Conhecimento evolui com leituras, trilhas e publicações nos 5 Mundos.',
    };
    showToast(map[supportBtn.dataset.support] || 'Em breve no EloLume.', 'info');
  });

  render(store.getState());
  return store.subscribe(render);
}
