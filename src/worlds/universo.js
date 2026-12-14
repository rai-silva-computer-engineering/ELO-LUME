import { navigate } from '../core/router.js';
import { isSupabaseConfigured } from '../services/supabase.js';

const WORLDS = [
  {
    path: '/editorial',
    name: 'Editorial',
    badge: 'Leitura & Escrita',
    desc: 'Livros, PDFs, estúdio de escrita por capítulos, busca por ISBN e citações.',
    accent: 'from-cyan-500/20 to-blue-600/10 border-cyan-500/30 hover:border-cyan-400',
    icon: '📚',
  },
  {
    path: '/tecnologia',
    name: 'Tecnologia',
    badge: 'Engenharia & Inovação',
    desc: 'Artigos técnicos, projetos de código, estudos de computação e laboratório de ideias.',
    accent: 'from-indigo-500/20 to-violet-600/10 border-indigo-500/30 hover:border-indigo-400',
    icon: '⚡',
  },
  {
    path: '/educacao',
    name: 'Educação',
    badge: 'Trilhas & Produtos',
    desc: 'Produtos educacionais, trilhas de aprendizagem, anotações e projetos guiados.',
    accent: 'from-emerald-500/20 to-teal-600/10 border-emerald-500/30 hover:border-emerald-400',
    icon: '🎓',
  },
  {
    path: '/social',
    name: 'Social',
    badge: 'Comunidade & Conexões',
    desc: 'Feed de ideias, grupos temáticos, discussões entre autores e leitores e mensagens.',
    accent: 'from-fuchsia-500/20 to-pink-600/10 border-fuchsia-500/30 hover:border-fuchsia-400',
    icon: '🌐',
  },
  {
    path: '/videos',
    name: 'Vídeos',
    badge: 'Audiovisual & Aulas',
    desc: 'Aulas, palestras, resenhas em vídeo e conteúdos interativos do ecossistema.',
    accent: 'from-amber-500/20 to-orange-600/10 border-amber-500/30 hover:border-amber-400',
    icon: '▶',
  },
];

export function mount(container) {
  const controller = new AbortController();
  const { signal } = controller;

  const envNotice = isSupabaseConfigured
    ? ''
    : `<div class="p-3.5 rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-200/90 text-xs flex items-center justify-between gap-3">
        <span>Modo local de visualização — conectaremos o banco Supabase e o login na próxima etapa.</span>
      </div>`;

  container.innerHTML = `
    <section class="space-y-8">
      ${envNotice}

      <div class="relative overflow-hidden rounded-3xl border border-cyan-500/25 bg-gradient-to-br from-slate-900 via-lume-card to-indigo-950/60 p-7 sm:p-9">
        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
          ✦ Hub Central do Ecossistema
        </span>
        <h1 class="text-3xl sm:text-4xl font-bold text-white mt-4 tracking-tight">
          Universo <span class="text-cyan-400">EloLume</span>
        </h1>
        <p class="text-slate-300 mt-2 max-w-2xl text-sm sm:text-base leading-relaxed">
          Onde o conhecimento ilumina ideias e conecta mundos. Escolha um dos 5 sub-ecossistemas abaixo para começar.
        </p>
      </div>

      <div>
        <h2 class="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4">Mundos do Ecossistema</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          ${WORLDS.map(
            (w) => `
            <button type="button" data-world="${w.path}" class="group text-left p-5 rounded-2xl bg-gradient-to-br ${w.accent} border transition duration-200 hover:-translate-y-0.5 flex flex-col justify-between min-h-[172px]">
              <div>
                <div class="flex items-center justify-between">
                  <span class="text-2xl">${w.icon}</span>
                  <span class="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-950/60 text-slate-300 border border-white/10">${w.badge}</span>
                </div>
                <h3 class="text-lg font-bold text-white mt-3 group-hover:text-cyan-300 transition">${w.name}</h3>
                <p class="text-xs sm:text-sm text-slate-300/90 mt-1.5 leading-relaxed">${w.desc}</p>
              </div>
              <span class="mt-4 text-xs font-semibold text-cyan-300 group-hover:translate-x-1 transition inline-block">Acessar Mundo →</span>
            </button>`
          ).join('')}
        </div>
      </div>
    </section>
  `;

  container.addEventListener(
    'click',
    (event) => {
      const card = event.target.closest('[data-world]');
      if (card) navigate(card.dataset.world);
    },
    { signal }
  );

  return function unmount() {
    controller.abort();
  };
}
