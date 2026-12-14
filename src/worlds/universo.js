import { navigate } from '../core/router.js';
import { isSupabaseConfigured } from '../services/supabase.js';
import { showToast } from '../components/toast.js';

const WORLDS = [
  {
    route: '/editorial',
    title: 'Editorial',
    subtitle: 'Livros, PDFs e Estúdio • Leitura & Escrita',
    cta: 'Acessar Mundo →',
    img: '/assets/mundo-editorial.png',
    glow: 'from-amber-400/25 via-cyan-500/20 to-blue-900/50',
    icon: `<svg class="w-12 h-12 text-amber-200 drop-shadow-[0_0_16px_rgba(251,191,36,0.75)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 6s3-2 10 0c7-2 10 0 10 0v13s-3-2-10 0c-7-2-10 0-10 0V6z"/><path d="M12 6v13"/><path d="M8 2l1 2M16 2l-1 2M12 1v2"/></svg>`,
  },
  {
    route: '/tecnologia',
    title: 'Tecnologia',
    subtitle: 'Engenharia e Inovação • IA & Robótica',
    cta: 'Acessar Mundo →',
    img: '/assets/mundo-tecnologia.png',
    glow: 'from-cyan-400/30 via-blue-500/25 to-indigo-900/50',
    icon: `<svg class="w-12 h-12 text-cyan-200 drop-shadow-[0_0_16px_rgba(34,211,238,0.8)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1" fill="rgba(56,189,248,0.35)"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M18 9h4m-4 6h4M2 9h4m-4 6h4"/></svg>`,
  },
  {
    route: '/educacao',
    title: 'Educação',
    subtitle: 'Cursos, Trilhas e Projetos Guiados',
    cta: 'Acessar Mundo →',
    img: '/assets/mundo-educacao.png',
    glow: 'from-emerald-400/25 via-cyan-500/20 to-blue-900/50',
    icon: `<svg class="w-12 h-12 text-emerald-200 drop-shadow-[0_0_16px_rgba(52,211,153,0.75)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M22 10L12 5 2 10l10 5 10-5z" fill="rgba(52,211,153,0.2)"/><path d="M6 12v5c0 1.6 2.7 3 6 3s6-1.4 6-3v-5"/><path d="M22 10v6"/></svg>`,
  },
  {
    route: '/social',
    title: 'Social',
    subtitle: 'Feed, Grupos e Comunidade',
    cta: 'Acessar Mundo →',
    img: '/assets/mundo-social.png',
    glow: 'from-fuchsia-400/25 via-purple-500/25 to-indigo-900/50',
    icon: `<svg class="w-12 h-12 text-fuchsia-200 drop-shadow-[0_0_16px_rgba(232,121,249,0.75)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="8" r="2" fill="rgba(232,121,249,0.4)"/><circle cx="7.5" cy="15" r="2" fill="rgba(56,189,248,0.4)"/><circle cx="16.5" cy="15" r="2" fill="rgba(251,191,36,0.4)"/><path d="M10.8 9.6 8.7 13.4M13.2 9.6l2.1 3.8M9.5 15h5"/></svg>`,
  },
  {
    route: '/videos',
    title: 'Vídeos',
    subtitle: 'Canais, Aulas, Lives e Resenhas',
    cta: 'Assistir & Explorar →',
    img: '/assets/mundo-videos.png',
    glow: 'from-sky-400/25 via-indigo-500/25 to-purple-900/50',
    icon: `<svg class="w-12 h-12 text-sky-200 drop-shadow-[0_0_16px_rgba(56,189,248,0.8)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="5" width="20" height="14" rx="3" fill="rgba(56,189,248,0.18)"/><polygon points="10 9 16 12 10 15 10 9" fill="currentColor"/></svg>`,
  },
];

const FEATURED_VIDEOS = [
  {
    title: 'IA na Educação',
    channel: 'Canal EloLume Tech',
    views: '25K',
    duration: '12:45',
    gradient: 'from-cyan-500/40 via-blue-700/50 to-indigo-950',
  },
  {
    title: 'Mundo Editorial',
    channel: 'Estúdio de Autores',
    views: '64K',
    duration: '08:20',
    gradient: 'from-amber-500/35 via-orange-700/40 to-slate-950',
  },
  {
    title: 'Próxima Geração de Vídeo',
    channel: 'Streaming & Inovação',
    views: '18K',
    duration: '22:15',
    gradient: 'from-purple-500/40 via-indigo-700/45 to-slate-950',
  },
];

export function mount(container) {
  const controller = new AbortController();
  const { signal } = controller;

  const envNotice = isSupabaseConfigured
    ? ''
    : `<div class="mb-5 p-3.5 rounded-xl border border-amber-400/35 bg-amber-500/10 text-amber-200 text-xs">
        Supabase ainda não configurado neste ambiente.
      </div>`;

  const worldCards = WORLDS.map(
    (w) => `
      <article class="lume-world-card rounded-2xl p-3.5 flex flex-col justify-between group">
        <div>
          <div class="relative h-32 rounded-xl overflow-hidden bg-gradient-to-br ${w.glow} border border-white/10 flex items-center justify-center">
            <img data-asset-img src="${w.img}" alt="${w.title}" class="w-full h-full object-cover hidden group-hover:scale-105 transition duration-500" />
            <div class="flex flex-col items-center justify-center">
              ${w.icon}
            </div>
            <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#091733]/70 via-transparent to-transparent"></div>
          </div>

          <h3 class="mt-3 text-base font-bold text-white">${w.title}</h3>
          <p class="mt-0.5 text-[11px] leading-relaxed text-slate-300/90">${w.subtitle}</p>
        </div>

        <button type="button" data-world="${w.route}" class="mt-3.5 w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-cyan-400/20 border border-cyan-300/25 hover:border-cyan-300/60 text-xs font-semibold text-cyan-100 transition">
          ${w.cta}
        </button>
      </article>
    `
  ).join('');

  const videoCards = FEATURED_VIDEOS.map(
    (v) => `
      <button type="button" data-world="/videos" class="text-left group rounded-xl overflow-hidden border border-cyan-400/20 bg-slate-950/60 hover:border-cyan-300/60 transition">
        <div class="relative h-24 bg-gradient-to-br ${v.gradient} flex items-center justify-center">
          <span class="w-9 h-9 rounded-full bg-white/20 backdrop-blur border border-white/40 flex items-center justify-center text-white group-hover:scale-110 transition">
            <svg class="w-4 h-4 ml-0.5" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
          </span>
          <span class="absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded bg-black/60 text-[10px] text-slate-200">${v.views}</span>
          <span class="absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-medium text-white">${v.duration}</span>
        </div>
        <div class="p-2.5">
          <p class="text-xs font-bold text-white truncate">${v.title}</p>
          <p class="text-[11px] text-slate-400 truncate">${v.channel}</p>
        </div>
      </button>
    `
  ).join('');

  container.innerHTML = `
    ${envNotice}
    <div class="space-y-6 pb-16">
      <section class="lume-hero-banner relative rounded-3xl p-6 lg:p-8 overflow-hidden">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center relative z-10">
          <div class="lg:col-span-6 space-y-4">
            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-400/15 border border-cyan-300/35 text-[11px] font-semibold text-cyan-200">
              <span class="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-pulse"></span>
              Universo • Hub Central do Ecossistema
            </span>
            <h1 class="text-4xl lg:text-5xl font-extrabold tracking-tight text-white">
              Elo<span class="text-cyan-400">Lume</span>
            </h1>
            <p class="text-sm lg:text-base text-slate-200/90 max-w-md leading-relaxed">
              Onde o conhecimento ilumina ideias e conecta mundos. Explore os 5 sub-ecossistemas integrados.
            </p>
            <div class="pt-1 flex flex-wrap gap-3">
              <button type="button" id="explore-worlds-btn" class="lume-btn-primary px-6 py-2.5 rounded-full text-sm font-bold text-slate-950">
                Explorar Mundos →
              </button>
              <button type="button" data-world="/editorial" class="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-sm font-semibold text-white transition">
                Abrir Editorial
              </button>
            </div>
          </div>

          <div class="lg:col-span-6 flex items-center justify-center lg:justify-end">
            <img data-asset-img src="/assets/hero-universo.png" alt="Universo EloLume" class="max-h-56 w-auto rounded-2xl hidden object-contain drop-shadow-[0_0_30px_rgba(56,189,248,0.4)]" />
            <div class="relative w-64 h-48 flex items-center justify-center lume-float">
              <div class="absolute w-44 h-44 rounded-full bg-cyan-400/20 blur-2xl"></div>
              <svg class="w-56 h-48 relative z-10" viewBox="0 0 260 210" fill="none">
                <ellipse cx="130" cy="92" rx="74" ry="24" stroke="rgba(56,189,248,0.55)" stroke-width="1.5" transform="rotate(-18 130 92)"/>
                <ellipse cx="130" cy="92" rx="74" ry="24" stroke="rgba(251,191,36,0.55)" stroke-width="1.5" transform="rotate(18 130 92)"/>
                <circle cx="130" cy="90" r="46" fill="url(#lumeGlobe)" stroke="rgba(186,230,253,0.75)" stroke-width="1.5"/>
                <path d="M90 90h80M130 44a32 46 0 0 0 0 92M130 44a32 46 0 0 1 0 92" stroke="rgba(186,230,253,0.4)" stroke-width="1.2"/>
                <path d="M48 168c28-14 56-14 82 2 26-16 54-16 82-2l-10 18c-24-10-48-10-72 4-24-14-48-14-72-4l-10-18z" fill="url(#lumeBook)" stroke="rgba(253,224,71,0.75)" stroke-width="1.4"/>
                <circle cx="208" cy="54" r="4" fill="#38bdf8"/>
                <circle cx="54" cy="64" r="3" fill="#fde047"/>
                <circle cx="216" cy="120" r="2.5" fill="#c084fc"/>
                <defs>
                  <radialGradient id="lumeGlobe" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(115 74) rotate(50) scale(64)">
                    <stop stop-color="#67e8f9"/>
                    <stop offset="0.5" stop-color="#2563eb"/>
                    <stop offset="1" stop-color="#0f172a"/>
                  </radialGradient>
                  <linearGradient id="lumeBook" x1="48" y1="162" x2="212" y2="188" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#fef08a"/>
                    <stop offset="0.5" stop-color="#f59e0b"/>
                    <stop offset="1" stop-color="#fde68a"/>
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </div>
        </div>
      </section>

      <section id="mundos-section" class="space-y-3.5">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-bold tracking-wide text-white flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#38bdf8]"></span>
            Mundos do Ecossistema
          </h2>
          <span class="text-xs text-cyan-300/90">5 sub-ecossistemas ativos</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          ${worldCards}
        </div>
      </section>

      <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-7 space-y-5">
          <div class="lume-glass rounded-2xl p-5">
            <div class="flex items-center justify-between mb-3">
              <h2 class="text-sm font-bold text-white flex items-center gap-2">
                <span class="text-amber-300">✦</span> Destaques do Universo
              </h2>
              <button type="button" data-world="/editorial" class="text-xs text-cyan-300 hover:text-cyan-200 transition">Ver biblioteca →</button>
            </div>

            <div class="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3.5 rounded-xl bg-slate-950/55 border border-cyan-400/15">
              <div class="w-24 h-16 shrink-0 rounded-lg bg-gradient-to-br from-cyan-400/35 to-indigo-700/60 border border-cyan-300/30 flex items-center justify-center text-cyan-200 font-bold text-xs">
                IA & Ed
              </div>
              <div class="flex-1 min-w-0">
                <h3 class="text-sm font-bold text-white">O Impacto da Inteligência Artificial no Aprendizado</h3>
                <p class="text-xs text-slate-400 mt-0.5">Tecnologia • 15 min • Por Equipe EloLume</p>
                <div class="mt-2.5 flex flex-wrap gap-2">
                  <button type="button" data-world="/tecnologia" class="px-3 py-1 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold transition">
                    Ler agora →
                  </button>
                  <button type="button" data-world="/videos" class="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs text-slate-100 transition">
                    Ver aulas relacionadas
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="lume-glass rounded-2xl p-5">
            <div class="flex items-center justify-between mb-3">
              <h2 class="text-sm font-bold text-white flex items-center gap-2">
                <span class="text-cyan-400">▶</span> Vídeos & Canais Recomendados
              </h2>
              <button type="button" data-world="/videos" class="text-xs text-cyan-300 hover:text-cyan-200 transition">Ver canal completo →</button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              ${videoCards}
            </div>
          </div>
        </div>

        <div class="lg:col-span-5">
          <div class="lume-glass rounded-2xl p-5 h-full flex flex-col justify-between space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="text-sm font-bold text-white flex items-center gap-2">
                <span class="text-amber-300">★</span> Desafios & Projetos
              </h2>
              <button type="button" data-world="/educacao" class="text-xs text-cyan-300 hover:text-cyan-200 transition">Ver todos →</button>
            </div>

            <div class="rounded-xl p-4 bg-gradient-to-br from-indigo-600/45 via-blue-700/40 to-cyan-600/30 border border-cyan-300/30 space-y-3">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <h3 class="text-sm font-bold text-white">Construindo o amanhã</h3>
                  <p class="text-[11px] text-cyan-100/80">Em andamento • 3 dias restantes</p>
                </div>
                <button type="button" data-challenge="Construindo o amanhã" class="px-3 py-1 rounded-lg bg-white text-slate-950 text-xs font-bold hover:bg-cyan-100 transition shrink-0">
                  Participar →
                </button>
              </div>
              <div>
                <div class="flex justify-between text-[11px] text-cyan-100 mb-1">
                  <span>Progresso da comunidade</span>
                  <span class="font-bold">82%</span>
                </div>
                <div class="h-1.5 rounded-full bg-slate-950/60 overflow-hidden">
                  <div class="h-full rounded-full bg-gradient-to-r from-cyan-300 to-sky-400" style="width: 82%"></div>
                </div>
              </div>
              <p class="text-[11px] text-slate-200/85">840 participantes ativos</p>
            </div>

            <div class="space-y-2.5">
              <div class="flex items-center justify-between p-3 rounded-xl bg-slate-950/55 border border-cyan-400/15">
                <div>
                  <p class="text-xs font-bold text-white">Maratona IA & Inovação</p>
                  <p class="text-[11px] text-slate-400">35 equipes ativas</p>
                </div>
                <span class="px-2.5 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-[11px] font-bold text-cyan-200">
                  Novo • +1500 XP
                </span>
              </div>

              <div class="flex items-center justify-between p-3 rounded-xl bg-slate-950/55 border border-cyan-400/15">
                <div>
                  <p class="text-xs font-bold text-white">Desafio Literário</p>
                  <p class="text-[11px] text-slate-400">7/12 concluídos</p>
                </div>
                <span class="px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-[11px] font-bold text-amber-200">
                  +500 XP
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;

  container.querySelectorAll('[data-asset-img]').forEach((img) => {
    const reveal = () => {
      if (img.naturalWidth > 0) {
        img.classList.remove('hidden');
        img.nextElementSibling?.classList.add('hidden');
      }
    };
    if (img.complete) reveal();
    else img.addEventListener('load', reveal, { once: true, signal });
  });

  container.addEventListener(
    'click',
    (event) => {
      const worldBtn = event.target.closest('[data-world]');
      if (worldBtn) {
        navigate(worldBtn.dataset.world);
        return;
      }
      if (event.target.closest('#explore-worlds-btn')) {
        container.querySelector('#mundos-section')?.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      const challengeBtn = event.target.closest('[data-challenge]');
      if (challengeBtn) {
        showToast(`Você abriu o desafio "${challengeBtn.dataset.challenge}" — indo para Educação.`, 'success');
        navigate('/educacao');
      }
    },
    { signal }
  );

  return function unmount() {
    controller.abort();
  };
}
