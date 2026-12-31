import { escapeText } from '../core/sanitize.js';
import { showToast } from '../components/toast.js';

const STORAGE_VIDEOS = 'elolume_videos_v1';

const INITIAL_VIDEOS = [
  {
    id: 'vid-1',
    title: 'Arquitetura de Software na Prática: Camadas e Módulos',
    topic: 'Engenharia',
    duration: '18 min',
    watched: false,
    description: 'Como organizar um sistema real separando apresentação, estado, serviços e segurança.',
  },
  {
    id: 'vid-2',
    title: 'Banco de Dados Relacional e Segurança com RLS',
    topic: 'Banco de Dados',
    duration: '22 min',
    watched: false,
    description: 'Entenda como chaves estrangeiras e Row Level Security protegem cada usuário.',
  },
  {
    id: 'vid-3',
    title: 'Leitura Ativa e Organização de Anotações Científicas',
    topic: 'Estudos',
    duration: '14 min',
    watched: true,
    description: 'Técnicas para transformar capítulos densos em notas reutilizáveis e citações.',
  },
];

function loadVideos() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_VIDEOS)) || INITIAL_VIDEOS;
  } catch {
    return INITIAL_VIDEOS;
  }
}

export function mount(container) {
  const controller = new AbortController();
  const { signal } = controller;

  let videos = loadVideos();
  let activeTopic = 'Todos';
  const topics = ['Todos', 'Engenharia', 'Banco de Dados', 'Estudos', 'IA'];

  function save() {
    localStorage.setItem(STORAGE_VIDEOS, JSON.stringify(videos));
  }

  function render() {
    const filtered = videos.filter((v) => activeTopic === 'Todos' || v.topic === activeTopic);

    container.innerHTML = `
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <header class="rounded-2xl bg-gradient-to-r from-[#FFF1F2] to-[#FFF7ED] border border-rose-200/80 p-5 sm:p-6 flex flex-wrap items-end justify-between gap-4">
          <div class="space-y-1">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-rose-200 text-rose-700 text-[11px] font-bold uppercase tracking-wider">
              Mundo Vídeos
            </span>
            <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Aulas, Palestras & Audiovisual</h1>
            <p class="text-xs sm:text-sm text-slate-600">Organize sua fila de aulas e marque o que já foi concluído.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            ${topics
              .map((t) => {
                const active = t === activeTopic;
                return `<button type="button" data-topic="${escapeText(t)}" class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }">${escapeText(t)}</button>`;
              })
              .join('')}
          </div>
        </header>

        <form id="video-form" class="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            id="video-title"
            type="text"
            required
            placeholder="Título da aula ou vídeo..."
            class="md:col-span-5 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
          />
          <select
            id="video-topic"
            class="md:col-span-2 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:border-rose-500"
          >
            <option value="Engenharia">Engenharia</option>
            <option value="Banco de Dados">Banco de Dados</option>
            <option value="Estudos">Estudos</option>
            <option value="IA">IA</option>
          </select>
          <input
            id="video-desc"
            type="text"
            required
            placeholder="Resumo rápido do conteúdo..."
            class="md:col-span-3 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500"
          />
          <button
            type="submit"
            class="md:col-span-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm px-4 py-2.5 shadow-sm transition cursor-pointer"
          >+ Adicionar</button>
        </form>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          ${filtered
            .map(
              (vid) => `
            <article class="rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-rose-300 transition overflow-hidden flex flex-col justify-between">
              <div class="h-32 bg-gradient-to-br from-rose-50 via-orange-50 to-amber-50 flex items-center justify-center relative border-b border-slate-100">
                <span class="w-12 h-12 rounded-full bg-white border border-rose-200 shadow-sm flex items-center justify-center text-rose-600 text-lg">▶</span>
                <span class="absolute bottom-2.5 right-3 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white/90 border border-slate-200 text-slate-700">${escapeText(vid.duration)}</span>
              </div>
              <div class="p-4 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <span class="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-[11px] text-rose-700 font-semibold">${escapeText(vid.topic)}</span>
                  <h2 class="text-base font-bold text-slate-900 mt-2 leading-snug">${escapeText(vid.title)}</h2>
                  <p class="text-xs text-slate-500 mt-1.5 leading-relaxed">${escapeText(vid.description)}</p>
                </div>
                <button type="button" data-toggle-watched="${escapeText(vid.id)}" class="w-full py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  vid.watched
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300 hover:bg-rose-50/40'
                }">
                  ${vid.watched ? '✓ Assistido' : 'Marcar como assistido'}
                </button>
              </div>
            </article>`
            )
            .join('')}
        </div>
      </section>
    `;
  }

  container.addEventListener(
    'click',
    (event) => {
      const topicBtn = event.target.closest('[data-topic]');
      if (topicBtn) {
        activeTopic = topicBtn.dataset.topic;
        render();
        return;
      }

      const watchBtn = event.target.closest('[data-toggle-watched]');
      if (watchBtn) {
        const vid = videos.find((v) => v.id === watchBtn.dataset.toggleWatched);
        if (vid) {
          vid.watched = !vid.watched;
          save();
          showToast(vid.watched ? 'Aula marcada como concluída!' : 'Aula desmarcada.', 'success');
          render();
        }
      }
    },
    { signal }
  );

  container.addEventListener(
    'submit',
    (event) => {
      if (event.target.id !== 'video-form') return;
      event.preventDefault();
      const title = container.querySelector('#video-title').value.trim();
      const topic = container.querySelector('#video-topic').value;
      const description = container.querySelector('#video-desc').value.trim();
      if (!title || !description) return;

      videos.unshift({
        id: `vid-${Date.now()}`,
        title,
        topic,
        duration: 'Novo',
        watched: false,
        description,
      });
      save();
      showToast('Vídeo adicionado à fila!', 'success');
      render();
    },
    { signal }
  );

  render();

  return function unmount() {
    controller.abort();
  };
}
