import { escapeText } from '../core/sanitize.js';
import { showToast } from '../components/toast.js';

const STORAGE_POSTS = 'elolume_social_posts_v1';

const INITIAL_POSTS = [
  {
    id: 'post-1',
    author: 'Raí Silva',
    role: 'Engenharia da Computação',
    world: 'Tecnologia',
    body: 'Acabamos de estruturar o ecossistema EloLume em módulos independentes com Vite, Tailwind compilado e deploy contínuo na Vercel!',
    likes: 12,
    liked: false,
    createdAt: 'Agora mesmo',
  },
  {
    id: 'post-2',
    author: 'Comunidade Editorial',
    role: 'Curadoria EloLume',
    world: 'Editorial',
    body: 'Dica: experimente o leitor acessível no Mundo Editorial com ajuste de fonte, alto contraste e geração automática de citação ABNT.',
    likes: 8,
    liked: false,
    createdAt: 'Hoje',
  },
];

function loadPosts() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_POSTS)) || INITIAL_POSTS;
  } catch {
    return INITIAL_POSTS;
  }
}

export function mount(container, { store }) {
  const controller = new AbortController();
  const { signal } = controller;

  let posts = loadPosts();
  let filterWorld = 'Todos';
  const worlds = ['Todos', 'Editorial', 'Tecnologia', 'Educação', 'Vídeos'];

  function save() {
    localStorage.setItem(STORAGE_POSTS, JSON.stringify(posts));
  }

  function render() {
    const filtered = posts.filter((p) => filterWorld === 'Todos' || p.world === filterWorld);

    container.innerHTML = `
      <section class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span class="text-xs uppercase tracking-wider text-fuchsia-400 font-semibold">Mundo Social</span>
            <h1 class="text-2xl sm:text-3xl font-bold text-white mt-1">Comunidade & Conexões</h1>
            <p class="text-sm text-slate-400 mt-1">Compartilhe descobertas, resenhas e avanços com outros estudantes e autores.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            ${worlds
              .map((w) => {
                const active = w === filterWorld;
                return `<button type="button" data-filter-world="${escapeText(w)}" class="px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                  active
                    ? 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/60'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                }">${escapeText(w)}</button>`;
              })
              .join('')}
          </div>
        </div>

        <form id="social-post-form" class="p-5 rounded-2xl border border-slate-800 bg-lume-card space-y-3">
          <textarea
            id="social-body"
            rows="3"
            required
            placeholder="Compartilhe uma ideia, dúvida ou conquista com a comunidade EloLume..."
            class="w-full rounded-xl bg-slate-950 border border-slate-700 p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-fuchsia-400"
          ></textarea>
          <div class="flex flex-wrap items-center justify-between gap-3">
            <select id="social-world" class="rounded-xl bg-slate-950 border border-slate-700 px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-fuchsia-400">
              <option value="Editorial">Mundo Editorial</option>
              <option value="Tecnologia">Mundo Tecnologia</option>
              <option value="Educação">Mundo Educação</option>
              <option value="Vídeos">Mundo Vídeos</option>
            </select>
            <button type="submit" class="px-4 py-2 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-semibold text-xs transition">Publicar na Comunidade</button>
          </div>
        </form>

        <div class="space-y-4">
          ${filtered
            .map(
              (post) => `
            <article class="p-5 rounded-2xl border border-slate-800 bg-lume-card space-y-3">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <span class="text-sm font-semibold text-white">${escapeText(post.author)}</span>
                  <span class="text-xs text-slate-400 ml-2">${escapeText(post.role)} · ${escapeText(post.createdAt)}</span>
                </div>
                <span class="text-[11px] px-2.5 py-0.5 rounded-full bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30">${escapeText(post.world)}</span>
              </div>
              <p class="text-sm text-slate-200 leading-relaxed">${escapeText(post.body)}</p>
              <div class="pt-2 border-t border-slate-800/80 flex items-center gap-4">
                <button type="button" data-like-post="${post.id}" class="text-xs font-medium transition ${
                  post.liked ? 'text-fuchsia-300' : 'text-slate-400 hover:text-white'
                }">
                  ${post.liked ? '♥' : '♡'} ${Number(post.likes)} curtidas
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
      const fBtn = event.target.closest('[data-filter-world]');
      if (fBtn) {
        filterWorld = fBtn.dataset.filterWorld;
        render();
        return;
      }

      const likeBtn = event.target.closest('[data-like-post]');
      if (likeBtn) {
        const post = posts.find((p) => p.id === likeBtn.dataset.likePost);
        if (post) {
          post.liked = !post.liked;
          post.likes += post.liked ? 1 : -1;
          save();
          render();
        }
      }
    },
    { signal }
  );

  container.addEventListener(
    'submit',
    (event) => {
      if (event.target.id !== 'social-post-form') return;
      event.preventDefault();
      const body = container.querySelector('#social-body').value.trim();
      const world = container.querySelector('#social-world').value;
      if (!body) return;

      const profile = store.getState().profile;
      posts.unshift({
        id: `post-${Date.now()}`,
        author: profile.full_name || 'Visitante',
        role: profile.role || 'Estudante',
        world,
        body,
        likes: 0,
        liked: false,
        createdAt: 'Agora mesmo',
      });
      save();
      showToast('Publicação enviada!', 'success');
      render();
    },
    { signal }
  );

  render();

  return function unmount() {
    controller.abort();
  };
}
