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
      <section class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span class="text-xs uppercase tracking-wider text-amber-400 font-semibold">Mundo Vídeos</span>
            <h1 class="text-2xl sm:text-3xl font-bold text-white mt-1">Aulas, Palestras & Audiovisual</h1>
            <p class="text-sm text-slate-400 mt-1">Organize sua fila de aulas e marque o que já foi concluído.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            ${topics
              .map((t) => {
                const active = t === activeTopic;
                return `<button type="button" data-topic="${escapeText(t)}" class="px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                  active
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400/60'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                }">${escapeText(t)}</button>`;
              })
              .join('')}
          </div>
        </div>

        <form id="video-form" class="p-5 rounded-2xl border border-slate-800 bg-lume-card grid grid-cols-1 md:grid-cols-12 gap-3">
          <input id="video-title" type="text" required placeholder="Título da aula ou vídeo..." class="md:col-span-5 rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400" />
          <select id="video-topic" class="md:col-span-2 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-amber-400">
            <option value="Engenharia">Engenharia</option>
            <option value="Banco de Dados">Banco de Dados</option>
            <option value="Estudos">Estudos</option>
            <option value="IA">IA</option>
          </select>
          <input id="video-desc" type="text" required placeholder="Resumo rápido do conteúdo..." class="md:col-span-3 rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400" />
          <button type="submit" class="md:col-span-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm px-4 py-2 transition">+ Adicionar</button>
        </form>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          ${filtered
            .map(
              (vid) => `
            <article class="rounded-2xl border border-slate-800 bg-lume-card overflow-hidden flex flex-col justify-between">
              <div class="h-32 bg-gradient-to-br from-amber-500/20 via-slate-900 to-cyan-500/10 flex items-center justify-center relative border-b border-slate-800">
                <span class="w-12 h-12 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 text-lg">▶</span>
                <span class="absolute bottom-2 right-3 text-[11px] px-2 py-0.5 rounded bg-slate-950/80 text-slate-300">${escapeText(vid.duration)}</span>
              </div>
              <div class="p-4 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <span class="text-[11px] text-amber-300 font-medium">${escapeText(vid.topic)}</span>
                  <h2 class="text-base font-bold text-white mt-1">${escapeText(vid.title)}</h2>
                  <p class="text-xs text-slate-400 mt-1.5 leading-relaxed">${escapeText(vid.description)}</p>
                </div>
                <button type="button" data-toggle-watched="${vid.id}" class="w-full py-2 rounded-xl text-xs font-semibold border transition ${
                  vid.watched
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-400'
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
