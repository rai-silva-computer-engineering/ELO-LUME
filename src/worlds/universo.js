import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { openAuthModal } from '../components/authModal.js';
import { VISUAL_ASSETS } from '../assets/visualAssets.js';

const WORLDS = [
  {
    id: 'editorial',
    title: 'Editorial',
    subtitle: 'Livros e obras',
    route: '/editorial',
    image: VISUAL_ASSETS.mundoEditorial,
    gradient: 'linear-gradient(180deg, #FDECC8 0%, #FFF7E8 58%, #FFFFFF 100%)',
  },
  {
    id: 'tecnologia',
    title: 'Tecnologia',
    subtitle: 'Código e inovação',
    route: '/tecnologia',
    image: VISUAL_ASSETS.mundoTecnologia,
    gradient: 'linear-gradient(180deg, #D8ECFF 0%, #EFF7FF 58%, #FFFFFF 100%)',
  },
  {
    id: 'educacao',
    title: 'Educação',
    subtitle: 'Estudos e cursos',
    route: '/educacao',
    image: VISUAL_ASSETS.mundoEducacao,
    gradient: 'linear-gradient(180deg, #CCF5EC 0%, #ECFCF8 58%, #FFFFFF 100%)',
  },
  {
    id: 'social',
    title: 'Social',
    subtitle: 'Pessoas e grupos',
    route: '/social',
    image: VISUAL_ASSETS.mundoSocial,
    gradient: 'linear-gradient(180deg, #E2DCFF 0%, #F3F0FF 58%, #FFFFFF 100%)',
  },
  {
    id: 'videos',
    title: 'Vídeos',
    subtitle: 'Aulas e mídia',
    route: '/videos',
    image: VISUAL_ASSETS.mundoVideos,
    gradient: 'linear-gradient(180deg, #FFD9CE 0%, #FFF1EC 58%, #FFFFFF 100%)',
  },
];

function formatReads(count) {
  const n = Number(count) || 0;
  return n === 1 ? '1 leitura' : `${n.toLocaleString('pt-BR')} leituras`;
}

export function mount(stageElement, context = {}) {
  const store = context?.store;
  const db = context?.services?.db;
  const controller = new AbortController();
  const { signal } = controller;

  const state = {
    loadingShowcase: true,
    books: [],
    projects: [],
    posts: [],
  };

  function getUser() {
    return store?.getState ? store.getState().user : null;
  }

  function renderShowcaseSection() {
    const user = getUser();

    const booksHtml = state.loadingShowcase
      ? `<div class="space-y-2.5">
           <div class="h-16 rounded-xl bg-slate-100 animate-pulse"></div>
           <div class="h-16 rounded-xl bg-slate-100 animate-pulse"></div>
         </div>`
      : state.books.length === 0
      ? `<p class="text-xs text-slate-500 py-3">Explore obras autorais e acadêmicas na Biblioteca Viva.</p>`
      : `<div class="space-y-2.5">
           ${state.books
             .slice(0, 3)
             .map(
               (book) => `
               <button
                 type="button"
                 data-world-route="/editorial?tab=biblioteca&book=${encodeURIComponent(book.id)}&view=reader"
                 class="w-full text-left p-2.5 rounded-xl bg-slate-50/90 hover:bg-amber-50/80 border border-slate-200/80 hover:border-amber-300 transition flex items-center gap-3 cursor-pointer group"
               >
                 <div class="w-10 h-14 rounded-lg overflow-hidden bg-slate-200 border border-slate-200 shrink-0">
                   ${
                     book.cover_url
                       ? `<img src="${escapeText(book.cover_url)}" alt="${escapeText(book.title)}" class="w-full h-full object-cover" loading="lazy" />`
                       : `<div class="w-full h-full bg-gradient-to-br from-slate-800 to-blue-950 flex items-center justify-center text-[9px] font-bold text-white p-1 text-center leading-tight">${escapeText(
                           String(book.title || '').slice(0, 18)
                         )}</div>`
                   }
                 </div>
                 <div class="min-w-0 flex-1">
                   <p class="text-xs font-bold text-slate-900 group-hover:text-amber-900 line-clamp-1">${escapeText(book.title)}</p>
                   <p class="text-[11px] text-slate-500 truncate mt-0.5">${escapeText(book.category || 'Editorial')} · ${escapeText(
                     formatReads(book.reads_count)
                   )}</p>
                 </div>
                 <span class="text-xs font-semibold text-amber-700 shrink-0">→</span>
               </button>
             `
             )
             .join('')}
         </div>`;

    const projectsHtml = state.loadingShowcase
      ? `<div class="space-y-2.5">
           <div class="h-16 rounded-xl bg-slate-100 animate-pulse"></div>
           <div class="h-16 rounded-xl bg-slate-100 animate-pulse"></div>
         </div>`
      : state.projects.length === 0
      ? `<p class="text-xs text-slate-500 py-3">Abra projetos reais por dentro no Raio-X Vivo e teste no Laboratório.</p>`
      : `<div class="space-y-2.5">
           ${state.projects
             .slice(0, 3)
             .map(
               (proj) => `
               <button
                 type="button"
                 data-world-route="/tecnologia?project=${encodeURIComponent(proj.id)}&view=xray"
                 class="w-full text-left p-3 rounded-xl bg-slate-50/90 hover:bg-blue-50/80 border border-slate-200/80 hover:border-blue-300 transition flex items-center justify-between gap-2.5 cursor-pointer group"
               >
                 <div class="min-w-0">
                   <span class="inline-block px-2 py-0.5 rounded-full bg-blue-100/80 text-blue-800 text-[10px] font-bold uppercase tracking-wide">
                     ${escapeText(proj.area || 'Tecnologia')}
                   </span>
                   <p class="text-xs font-bold text-slate-900 group-hover:text-blue-800 truncate mt-1">${escapeText(proj.title)}</p>
                   ${
                     proj.summary
                       ? `<p class="text-[11px] text-slate-500 line-clamp-1 mt-0.5">${escapeText(proj.summary)}</p>`
                       : ''
                   }
                 </div>
                 <span class="text-xs font-semibold text-blue-700 shrink-0">→</span>
               </button>
             `
             )
             .join('')}
         </div>`;

    const socialHtml = !user
      ? `<div class="p-4 rounded-xl bg-[#F5F3FF] border border-violet-200/90 space-y-2.5">
           <p class="text-xs font-bold text-slate-900">Conecte-se na Praça Viva</p>
           <p class="text-[11px] text-slate-600 leading-relaxed">
             Crie sua conta gratuita para tirar dúvidas com autores, descobrir pessoas com afinidades parecidas e trocar mensagens privadas.
           </p>
           <button
             type="button"
             data-universo-auth="signup"
             class="w-full py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
           >Criar conta gratuita</button>
         </div>`
      : state.loadingShowcase
      ? `<div class="space-y-2.5">
           <div class="h-16 rounded-xl bg-slate-100 animate-pulse"></div>
           <div class="h-16 rounded-xl bg-slate-100 animate-pulse"></div>
         </div>`
      : state.posts.length === 0
      ? `<div class="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
           <p class="text-xs text-slate-600">A Praça Viva está esperando sua primeira descoberta ou dúvida.</p>
           <button type="button" data-world-route="/social" class="text-xs font-bold text-violet-700 hover:underline cursor-pointer">Ir para o Mundo Social →</button>
         </div>`
      : `<div class="space-y-2.5">
           ${state.posts
             .slice(0, 3)
             .map((post) => {
               const author = post.author?.full_name || 'Membro EloLume';
               const text = post.content ?? post.body ?? '';
               return `
                 <button
                   type="button"
                   data-world-route="/social?post=${encodeURIComponent(post.id)}"
                   class="w-full text-left p-3 rounded-xl bg-slate-50/90 hover:bg-violet-50/80 border border-slate-200/80 hover:border-violet-300 transition space-y-1 cursor-pointer group"
                 >
                   <div class="flex items-center justify-between gap-2">
                     <span class="text-[11px] font-bold text-slate-900 group-hover:text-violet-800 truncate">${escapeText(author)}</span>
                     <span class="text-[10px] font-semibold text-violet-700 shrink-0">Ver →</span>
                   </div>
                   <p class="text-xs text-slate-600 line-clamp-2 leading-relaxed">${escapeText(text)}</p>
                 </button>
               `;
             })
             .join('')}
         </div>`;

    return `
      <section aria-label="Acontecendo agora na EloLume" class="space-y-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="font-display text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
              Acontecendo agora na EloLume
            </h2>
            <p class="text-xs text-slate-500">Destaques vivos dos mundos para você começar por onde fizer mais sentido.</p>
          </div>
          ${
            !user
              ? `<button type="button" data-universo-auth="signup" class="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer">
                   Criar conta gratuita
                 </button>`
              : ''
          }
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
          <!-- Destaques do Editorial -->
          <div class="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-3">
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-xs font-extrabold uppercase tracking-wider text-amber-800">Biblioteca Viva</h3>
                <button type="button" data-world-route="/editorial" class="text-[11px] font-semibold text-amber-700 hover:underline cursor-pointer">Ver todas →</button>
              </div>
              ${booksHtml}
            </div>
          </div>

          <!-- Destaques da Tecnologia -->
          <div class="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-3">
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-xs font-extrabold uppercase tracking-wider text-blue-800">Raio-X Vivo</h3>
                <button type="button" data-world-route="/tecnologia" class="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer">Explorar →</button>
              </div>
              ${projectsHtml}
            </div>
          </div>

          <!-- Pulso do Social -->
          <div class="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 flex flex-col justify-between gap-3">
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-xs font-extrabold uppercase tracking-wider text-violet-800">Praça Viva</h3>
                <button type="button" data-world-route="/social" class="text-[11px] font-semibold text-violet-700 hover:underline cursor-pointer">Abrir Social →</button>
              </div>
              ${socialHtml}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function render() {
    const user = getUser();

    stageElement.innerHTML = `
      <div class="space-y-6 sm:space-y-7 pb-4">
        <!-- Banner Hero Cósmico do Universo EloLume (fundo galáxia somente neste card) -->
        <section
          class="relative rounded-[28px] overflow-hidden border border-indigo-900/40 shadow-[0_18px_46px_rgba(15,23,42,0.22)] px-5 sm:px-9 lg:px-12 py-7 sm:py-9 lg:py-10 min-h-[260px] sm:min-h-[320px]"
          style="background: linear-gradient(118deg, #091126 0%, #122046 42%, #1D2D62 74%, #262454 100%);"
        >
          <!-- Camada Cósmica: Galáxia, Nebulosas, Órbitas e Estrelas -->
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 380"
            preserveAspectRatio="xMidYMid slice"
            class="absolute inset-0 w-full h-full pointer-events-none select-none"
          >
            <defs>
              <radialGradient id="elolume-cosmos-nebula-1" cx="16%" cy="20%" r="50%">
                <stop offset="0%" stop-color="#3B82F6" stop-opacity="0.32" />
                <stop offset="55%" stop-color="#6366F1" stop-opacity="0.14" />
                <stop offset="100%" stop-color="#6366F1" stop-opacity="0" />
              </radialGradient>
              <radialGradient id="elolume-cosmos-nebula-2" cx="85%" cy="28%" r="46%">
                <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.26" />
                <stop offset="50%" stop-color="#8B5CF6" stop-opacity="0.18" />
                <stop offset="100%" stop-color="#8B5CF6" stop-opacity="0" />
              </radialGradient>
              <radialGradient id="elolume-cosmos-core" cx="56%" cy="54%" r="30%">
                <stop offset="0%" stop-color="#FDE68A" stop-opacity="0.34" />
                <stop offset="52%" stop-color="#60A5FA" stop-opacity="0.16" />
                <stop offset="100%" stop-color="#60A5FA" stop-opacity="0" />
              </radialGradient>
            </defs>

            <rect width="1200" height="380" fill="url(#elolume-cosmos-nebula-1)" />
            <rect width="1200" height="380" fill="url(#elolume-cosmos-nebula-2)" />
            <rect width="1200" height="380" fill="url(#elolume-cosmos-core)" />

            <!-- Órbitas luminosas -->
            <ellipse cx="675" cy="195" rx="355" ry="122" fill="none" stroke="#93C5FD" stroke-opacity="0.20" stroke-width="1.2" transform="rotate(-7 675 195)" />
            <ellipse cx="675" cy="195" rx="485" ry="168" fill="none" stroke="#FDE68A" stroke-opacity="0.14" stroke-width="1" stroke-dasharray="5 9" transform="rotate(6 675 195)" />

            <!-- Estrelas brancas e azuladas -->
            <g fill="#FFFFFF">
              <circle cx="76" cy="46" r="1.6" fill-opacity="0.85" />
              <circle cx="154" cy="30" r="1.1" fill-opacity="0.65" />
              <circle cx="235" cy="64" r="1.5" fill-opacity="0.75" />
              <circle cx="378" cy="38" r="2" fill-opacity="0.9" />
              <circle cx="445" cy="84" r="1.2" fill-opacity="0.6" />
              <circle cx="525" cy="28" r="1.5" fill-opacity="0.8" />
              <circle cx="795" cy="42" r="1.8" fill-opacity="0.85" />
              <circle cx="905" cy="62" r="1.3" fill-opacity="0.7" />
              <circle cx="1012" cy="34" r="2" fill-opacity="0.9" />
              <circle cx="1120" cy="78" r="1.4" fill-opacity="0.75" />
              <circle cx="1085" cy="308" r="1.6" fill-opacity="0.75" />
              <circle cx="950" cy="336" r="1.2" fill-opacity="0.65" />
              <circle cx="330" cy="330" r="1.4" fill-opacity="0.7" />
              <circle cx="118" cy="316" r="1.7" fill-opacity="0.7" />
              <circle cx="272" cy="288" r="1.1" fill-opacity="0.55" />
              <circle cx="848" cy="304" r="1.3" fill-opacity="0.65" />
            </g>

            <!-- Estrelas douradas -->
            <g fill="#FCD34D">
              <circle cx="305" cy="54" r="2" fill-opacity="0.85" />
              <circle cx="484" cy="56" r="1.5" fill-opacity="0.75" />
              <circle cx="868" cy="92" r="2.2" fill-opacity="0.9" />
              <circle cx="1055" cy="142" r="1.7" fill-opacity="0.8" />
              <circle cx="185" cy="296" r="1.5" fill-opacity="0.7" />
              <circle cx="992" cy="280" r="1.8" fill-opacity="0.8" />
            </g>

            <!-- Brilhos em estrela de 4 pontas -->
            <path d="M378 30 L380 36 L386 38 L380 40 L378 46 L376 40 L370 38 L376 36 Z" fill="#FFFFFF" fill-opacity="0.85" />
            <path d="M868 83 L870 90 L877 92 L870 94 L868 101 L866 94 L859 92 L866 90 Z" fill="#FCD34D" fill-opacity="0.9" />
            <path d="M1012 26 L1014 32 L1020 34 L1014 36 L1012 42 L1010 36 L1004 34 L1010 32 Z" fill="#93C5FD" fill-opacity="0.85" />
          </svg>

          <!-- Grade interna do Hero: Texto (esquerda) | Globo (centro-direita) | Mascote Lumi (direita) -->
          <div class="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-5 lg:gap-4">
            <!-- Texto Principal -->
            <div class="lg:col-span-5 text-center lg:text-left space-y-3">
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-amber-200 backdrop-blur-xs">
                ✦ Ecossistema do Conhecimento
              </span>
              <h1 class="font-display text-4xl sm:text-5xl lg:text-[58px] font-black tracking-tight leading-none">
                <span class="text-white">Elo</span><span class="bg-gradient-to-r from-sky-300 via-amber-200 to-amber-400 bg-clip-text text-transparent">Lume</span>
              </h1>
              <p class="text-sm sm:text-base lg:text-[19px] text-slate-200 font-medium leading-snug max-w-md mx-auto lg:mx-0">
                Onde o conhecimento ilumina ideias e conecta mundos
              </p>
              <div class="pt-1 flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
                ${
                  user
                    ? `<button type="button" data-world-route="/lumeai" class="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-sm transition cursor-pointer">
                         Conversar com a LumeAI
                       </button>
                       <button type="button" data-world-route="/social" class="px-4 py-2 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold transition cursor-pointer">
                         Abrir Praça Viva →
                       </button>`
                    : `<button type="button" data-universo-auth="signup" class="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-sm transition cursor-pointer">
                         Criar conta gratuita
                       </button>
                       <button type="button" data-universo-auth="login" class="px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold transition cursor-pointer">
                         Entrar
                       </button>`
                }
              </div>
            </div>

            <!-- Ilustração Central: Globo + Livro dentro de Halo Luminoso (visível no celular e desktop) -->
            <div class="lg:col-span-4 flex items-center justify-center">
              <div
                class="relative rounded-full p-3 sm:p-4 flex items-center justify-center"
                style="background: radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(255,251,235,0.92) 52%, rgba(191,219,254,0.38) 74%, rgba(59,130,246,0) 100%); box-shadow: 0 0 65px rgba(251,191,36,0.28), 0 0 95px rgba(96,165,250,0.25);"
              >
                <img
                  src="${VISUAL_ASSETS.heroGlobeBook}"
                  alt="Universo EloLume — globo sobre livro aberto"
                  class="w-[195px] sm:w-[260px] lg:w-[300px] max-w-full h-auto object-contain mix-blend-multiply select-none pointer-events-none"
                  style="-webkit-mask-image: radial-gradient(ellipse 72% 72% at 50% 50%, #000 58%, transparent 100%); mask-image: radial-gradient(ellipse 72% 72% at 50% 50%, #000 58%, transparent 100%);"
                />
              </div>
            </div>

            <!-- Mascote LumiAI puxada para dentro na direita (visível no celular e desktop) -->
            <div class="lg:col-span-3 flex items-center justify-center">
              <img
                src="${VISUAL_ASSETS.lumiVoando}"
                alt="LumiAI"
                class="elolume-lumi-float w-20 sm:w-28 lg:w-36 h-auto object-contain select-none pointer-events-none drop-shadow-[0_14px_26px_rgba(251,191,36,0.30)]"
              />
            </div>
          </div>
        </section>

        <!-- Grade dos 5 Mundos do Ecossistema -->
        <section aria-label="Mundos do Ecossistema EloLume">
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-5">
            ${WORLDS.map(
              (world) => `
                <button
                  type="button"
                  data-world-route="${world.route}"
                  class="elolume-world-card group rounded-[22px] p-2 text-center focus:outline-none focus:ring-2 focus:ring-blue-400 cursor-pointer"
                >
                  <div
                    class="rounded-[16px] pt-4 sm:pt-5 pb-3.5 sm:pb-4 px-2.5 sm:px-3 h-full flex flex-col items-center justify-between"
                    style="background: ${world.gradient};"
                  >
                    <div class="w-20 h-20 sm:w-28 sm:h-28 flex items-center justify-center mb-2.5 sm:mb-3">
                      <img
                        src="${world.image}"
                        alt="${world.title}"
                        class="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-200 select-none"
                      />
                    </div>
                    <div class="space-y-0.5">
                      <h2 class="font-display text-[15px] sm:text-[17px] font-extrabold text-[#0F172A] tracking-tight">
                        ${world.title}
                      </h2>
                      <p class="text-[11.5px] sm:text-[12.5px] text-slate-500 font-medium">
                        ${world.subtitle}
                      </p>
                    </div>
                  </div>
                </button>
              `
            ).join('')}
          </div>
        </section>

        <!-- Vitrine Viva: Acontecendo agora na EloLume -->
        ${renderShowcaseSection()}
      </div>
    `;
  }

  async function loadShowcaseData() {
    if (!db) {
      state.loadingShowcase = false;
      render();
      return;
    }
    const user = getUser();
    try {
      const [books, projects, posts] = await Promise.all([
        typeof db.listPublishedBooks === 'function' ? db.listPublishedBooks().catch(() => []) : [],
        typeof db.listTechProjects === 'function' ? db.listTechProjects().catch(() => []) : [],
        user && typeof db.listPosts === 'function' ? db.listPosts({ limit: 4 }).catch(() => []) : [],
      ]);
      if (signal.aborted) return;
      state.books = Array.isArray(books) ? books : [];
      state.projects = Array.isArray(projects) ? projects : [];
      state.posts = Array.isArray(posts) ? posts : [];
    } catch {
      // Silencioso para manter o Universo sempre leve
    } finally {
      if (!signal.aborted) {
        state.loadingShowcase = false;
        render();
      }
    }
  }

  stageElement.addEventListener(
    'click',
    (e) => {
      const authBtn = e.target.closest('[data-universo-auth]');
      if (authBtn) {
        openAuthModal(authBtn.getAttribute('data-universo-auth') || 'signup');
        return;
      }
      const card = e.target.closest('[data-world-route]');
      if (!card) return;
      navigate(card.dataset.worldRoute);
    },
    { signal }
  );

  const unsubscribe = store?.subscribe
    ? store.subscribe((next, prev) => {
        if (next.user?.id !== prev.user?.id) {
          loadShowcaseData();
        }
      })
    : () => {};

  render();
  loadShowcaseData();

  return () => {
    controller.abort();
    unsubscribe();
  };
}
