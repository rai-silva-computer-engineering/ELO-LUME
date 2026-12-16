import { navigate } from '../core/router.js';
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

export function mount(stageElement) {
  const controller = new AbortController();
  const { signal } = controller;

  stageElement.innerHTML = `
    <div class="space-y-7">
      <!-- Banner Hero Principal do Universo EloLume -->
      <section class="elolume-hero-banner relative rounded-[28px] overflow-hidden px-6 sm:px-10 lg:px-12 py-8 sm:py-10 min-h-[270px] sm:min-h-[320px] flex flex-col lg:flex-row items-center justify-between gap-6">
        <!-- Texto Principal -->
        <div class="relative z-10 max-w-md text-center lg:text-left space-y-3">
          <h1 class="font-display text-4xl sm:text-5xl lg:text-[58px] font-black tracking-tight text-[#0B1324] leading-none">
            EloLume
          </h1>
          <p class="text-base sm:text-lg lg:text-[21px] text-[#334155] font-medium leading-snug">
            Onde o conhecimento ilumina ideias e conecta mundos
          </p>
        </div>

        <!-- Ilustração Central: Globo + Livro Aberto -->
        <div class="relative z-10 flex items-center justify-center lg:mr-20">
          <img
            src="${VISUAL_ASSETS.heroGlobeBook}"
            alt="Universo EloLume — globo sobre livro aberto"
            class="w-[260px] sm:w-[340px] lg:w-[390px] max-w-full h-auto object-contain mix-blend-multiply select-none pointer-events-none"
          />
        </div>

        <!-- Mascote LumiAI Voando no Canto Superior Direito -->
        <img
          src="${VISUAL_ASSETS.lumiVoando}"
          alt="LumiAI"
          class="elolume-lumi-float hidden sm:block absolute top-4 right-4 lg:top-6 lg:right-7 w-28 lg:w-36 h-auto object-contain select-none pointer-events-none drop-shadow-[0_12px_18px_rgba(37,99,235,0.18)]"
        />
      </section>

      <!-- Grade dos 5 Mundos do Ecossistema -->
      <section aria-label="Mundos do Ecossistema EloLume">
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
          ${WORLDS.map(
            (world) => `
              <button
                type="button"
                data-world-route="${world.route}"
                class="elolume-world-card group rounded-[22px] p-2 text-center focus:outline-none focus:ring-2 focus:ring-blue-400"
              >
                <div
                  class="rounded-[16px] pt-5 pb-4 px-3 h-full flex flex-col items-center justify-between"
                  style="background: ${world.gradient};"
                >
                  <div class="w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center mb-3">
                    <img
                      src="${world.image}"
                      alt="${world.title}"
                      class="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-200 select-none"
                    />
                  </div>
                  <div class="space-y-0.5">
                    <h2 class="font-display text-[17px] font-extrabold text-[#0F172A] tracking-tight">
                      ${world.title}
                    </h2>
                    <p class="text-[12.5px] text-slate-500 font-medium">
                      ${world.subtitle}
                    </p>
                  </div>
                </div>
              </button>
            `
          ).join('')}
        </div>
      </section>
    </div>
  `;

  stageElement.addEventListener(
    'click',
    (e) => {
      const card = e.target.closest('[data-world-route]');
      if (!card) return;
      navigate(card.dataset.worldRoute);
    },
    { signal }
  );

  return () => {
    controller.abort();
  };
}
