import { escapeText } from '../core/sanitize.js';
import { showToast } from '../components/toast.js';

const WORLD_FILTERS = [
  { slug: 'todos', label: 'Todos os Mundos' },
  { slug: 'social', label: 'Social' },
  { slug: 'editorial', label: 'Editorial' },
  { slug: 'tecnologia', label: 'Tecnologia' },
  { slug: 'educacao', label: 'Educação' },
  { slug: 'videos', label: 'Vídeos' },
];

const WORLD_LABELS = {
  social: 'Social',
  editorial: 'Editorial',
  tecnologia: 'Tecnologia',
  educacao: 'Educação',
  videos: 'Vídeos',
};

function formatDate(iso) {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function mount(container, { store, services }) {
  const controller = new AbortController();
  const { signal } = controller;

  let activeFilter = 'todos';
  let posts = [];
  let loading = false;
  let lastUserId = store.getState().user?.id || null;

  async function loadFeed() {
    const user = store.getState().user;
    if (!user) {
      posts = [];
      render();
      return;
    }

    loading = true;
    render();
    try {
      posts = await services.db.listPosts(activeFilter);
    } catch (err) {
      showToast(`Erro ao carregar feed: ${err.message}`, 'error');
    } finally {
      loading = false;
      render();
    }
  }

  function render() {
    const user = store.getState().user;

    const filterButtons = WORLD_FILTERS.map((f) => {
      const active = activeFilter === f.slug;
      const cls = active
        ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50'
        : 'bg-slate-900/70 text-slate-300 border-slate-700/80 hover:border-slate-500';
      return `<button type="button" data-filter="${f.slug}" class="px-3 py-1.5 rounded-full text-xs font-medium border transition ${cls}">${escapeText(f.label)}</button>`;
    }).join('');

    const worldOptions = WORLD_FILTERS.filter((f) => f.slug !== 'todos')
      .map((f) => `<option value="${f.slug}">${escapeText(f.label)}</option>`)
      .join('');

    let feedHtml = '';
    if (!user) {
      feedHtml = `
        <div class="p-6 rounded-2xl border border-cyan-500/30 bg-slate-900/70 text-center space-y-2">
          <p class="text-sm font-semibold text-white">Entre na sua conta para acessar o feed na nuvem</p>
          <p class="text-xs text-slate-400">As publicações são protegidas por RLS no Supabase e sincronizadas entre seus dispositivos.</p>
        </div>
      `;
    } else if (loading) {
      feedHtml = `<div class="p-6 text-center text-sm text-slate-400">Carregando publicações do Supabase...</div>`;
    } else if (posts.length === 0) {
      feedHtml = `
        <div class="p-6 rounded-2xl border border-slate-800 bg-slate-900/50 text-center text-sm text-slate-400">
          Nenhuma publicação neste filtro ainda. Seja o primeiro a publicar!
        </div>
      `;
    } else {
      feedHtml = posts
        .map((post) => {
          const authorName = post.profiles?.full_name || 'Membro EloLume';
          const authorLevel = Number(post.profiles?.level || 1);
          const worldName = WORLD_LABELS[post.world_slug] || post.world_slug;
          const isMine = user && post.author_id === user.id;

          return `
            <article class="p-4 rounded-2xl border border-slate-800 bg-slate-900/75 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-xs font-bold text-cyan-200 shrink-0">
                    ${escapeText(authorName.slice(0, 1).toUpperCase())}
                  </span>
                  <div class="min-w-0">
                    <p class="text-sm font-semibold text-white truncate">${escapeText(authorName)}</p>
                    <p class="text-[11px] text-slate-400">Nível ${authorLevel} • ${escapeText(formatDate(post.created_at))}</p>
                  </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span class="px-2.5 py-0.5 rounded-full text-[11px] bg-indigo-500/20 border border-indigo-400/30 text-indigo-200">${escapeText(worldName)}</span>
                  ${
                    isMine
                      ? `<button type="button" data-delete-post="${post.id}" class="text-xs text-rose-400 hover:text-rose-300 px-2 py-1 rounded hover:bg-rose-500/10 transition">Excluir</button>`
                      : ''
                  }
                </div>
              </div>
              <p class="text-sm text-slate-200 whitespace-pre-line leading-relaxed">${escapeText(post.body)}</p>
            </article>
          `;
        })
        .join('');
    }

    container.innerHTML = `
      <section class="space-y-6">
        <header class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span class="text-xs uppercase tracking-wider text-cyan-400 font-semibold">Mundo Social</span>
            <h1 class="text-2xl font-bold text-white mt-0.5">Comunidade EloLume</h1>
            <p class="text-sm text-slate-400">Publicações reais sincronizadas no Supabase PostgreSQL.</p>
          </div>
          <span class="text-xs px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 self-start sm:self-auto">
            Nuvem ativa
          </span>
        </header>

        ${
          user
            ? `
          <form id="social-post-form" class="p-4 rounded-2xl border border-slate-800 bg-slate-900/80 space-y-3">
            <textarea
              id="social-post-body"
              rows="3"
              required
              maxlength="1000"
              placeholder="Compartilhe uma ideia, dúvida ou descoberta com o ecossistema..."
              class="w-full rounded-xl bg-slate-950/90 border border-slate-700/80 p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            ></textarea>
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2">
                <label for="social-post-world" class="text-xs text-slate-400">Mundo:</label>
                <select id="social-post-world" class="rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-400">
                  ${worldOptions}
                </select>
              </div>
              <button type="submit" class="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition">
                Publicar na nuvem
              </button>
            </div>
          </form>
        `
            : ''
        }

        <div class="flex flex-wrap gap-2">${filterButtons}</div>
        <div class="space-y-3">${feedHtml}</div>
      </section>
    `;
  }

  container.addEventListener(
    'click',
    async (event) => {
      const filterBtn = event.target.closest('[data-filter]');
      if (filterBtn) {
        activeFilter = filterBtn.dataset.filter;
        await loadFeed();
        return;
      }

      const deleteBtn = event.target.closest('[data-delete-post]');
      if (deleteBtn) {
        const postId = deleteBtn.dataset.deletePost;
        try {
          await services.db.deletePost(postId);
          posts = posts.filter((p) => p.id !== postId);
          showToast('Publicação removida.', 'info');
          render();
        } catch (err) {
          showToast(`Erro ao excluir: ${err.message}`, 'error');
        }
      }
    },
    { signal }
  );

  container.addEventListener(
    'submit',
    async (event) => {
      if (event.target.id !== 'social-post-form') return;
      event.preventDefault();

      const user = store.getState().user;
      if (!user) return;

      const bodyInput = container.querySelector('#social-post-body');
      const worldSelect = container.querySelector('#social-post-world');
      const body = bodyInput.value.trim();
      if (!body) return;

      try {
        const created = await services.db.createPost({
          authorId: user.id,
          worldSlug: worldSelect.value,
          body,
        });
        posts = [created, ...posts];
        bodyInput.value = '';
        showToast('Publicação salva no Supabase!', 'success');
        render();
      } catch (err) {
        showToast(`Erro ao publicar: ${err.message}`, 'error');
      }
    },
    { signal }
  );

  const unsubscribe = store.subscribe((state) => {
    const currentUserId = state.user?.id || null;
    if (currentUserId !== lastUserId) {
      lastUserId = currentUserId;
      loadFeed();
    }
  });

  loadFeed();

  return function unmount() {
    controller.abort();
    unsubscribe();
  };
}
