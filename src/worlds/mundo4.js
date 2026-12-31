import { escapeText } from '../core/sanitize.js';
import { showToast } from '../components/toast.js';
import { openAuthModal } from '../components/authModal.js';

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
      posts = await services.db.listPosts({ world: activeFilter });
    } catch (err) {
      showToast(err?.message || 'Não foi possível carregar as publicações.', 'error');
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
        ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50';
      return `<button type="button" data-filter="${f.slug}" class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer">${escapeText(f.label)}</button>`.replace(
        'class="',
        `class="${cls} `
      );
    }).join('');

    const worldOptions = WORLD_FILTERS.filter((f) => f.slug !== 'todos')
      .map((f) => `<option value="${f.slug}">${escapeText(f.label)}</option>`)
      .join('');

    let feedHtml = '';
    if (!user) {
      feedHtml = `
        <div class="p-8 rounded-2xl border border-violet-200 bg-white text-center space-y-3 shadow-sm">
          <p class="text-sm font-bold text-slate-900">Entre na sua conta para participar da Comunidade EloLume</p>
          <p class="text-xs text-slate-500 max-w-md mx-auto">Compartilhe ideias, dúvidas e descobertas com estudantes e criadores de todos os mundos.</p>
          <button
            type="button"
            id="social-login-btn"
            class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition cursor-pointer"
          >Entrar na EloLume</button>
        </div>
      `;
    } else if (loading) {
      feedHtml = `<div class="p-8 rounded-2xl border border-slate-200 bg-white text-center text-sm text-slate-500">Carregando publicações...</div>`;
    } else if (posts.length === 0) {
      feedHtml = `
        <div class="p-8 rounded-2xl border border-slate-200 bg-white text-center text-sm text-slate-500">
          Nenhuma publicação neste filtro ainda. Seja o primeiro a compartilhar algo!
        </div>
      `;
    } else {
      feedHtml = posts
        .map((post) => {
          const authorName = post.author?.full_name || post.profiles?.full_name || 'Membro EloLume';
          const avatarUrl = post.author?.avatar_url || '';
          const worldKey = post.world || post.world_slug || 'social';
          const worldName = WORLD_LABELS[worldKey] || worldKey;
          const postText = post.content ?? post.body ?? '';
          const isMine = user && post.author_id === user.id;

          return `
            <article class="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  ${
                    avatarUrl
                      ? `<img src="${escapeText(avatarUrl)}" alt="${escapeText(authorName)}" class="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0" />`
                      : `<span class="w-8 h-8 rounded-full bg-violet-100 border border-violet-200 flex items-center justify-center text-xs font-bold text-violet-700 shrink-0">
                          ${escapeText(authorName.slice(0, 1).toUpperCase())}
                        </span>`
                  }
                  <div class="min-w-0">
                    <p class="text-sm font-bold text-slate-900 truncate">${escapeText(authorName)}</p>
                    <p class="text-[11px] text-slate-400">${escapeText(formatDate(post.created_at))}</p>
                  </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-violet-50 border border-violet-200 text-violet-700">${escapeText(worldName)}</span>
                  ${
                    isMine
                      ? `<button type="button" data-delete-post="${escapeText(post.id)}" class="text-xs text-slate-400 hover:text-rose-600 px-2 py-1 rounded-lg hover:bg-rose-50 transition cursor-pointer">Excluir</button>`
                      : ''
                  }
                </div>
              </div>
              <p class="text-sm text-slate-700 whitespace-pre-line leading-relaxed">${escapeText(postText)}</p>
            </article>
          `;
        })
        .join('');
    }

    container.innerHTML = `
      <section class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <header class="rounded-2xl bg-gradient-to-r from-[#F5F3FF] to-[#FAF5FF] border border-violet-200/80 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div class="space-y-1">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-violet-200 text-violet-700 text-[11px] font-bold uppercase tracking-wider">
              Mundo Social
            </span>
            <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Comunidade EloLume</h1>
            <p class="text-xs sm:text-sm text-slate-600">Troque ideias, dúvidas e descobertas entre os mundos do ecossistema.</p>
          </div>
        </header>

        ${
          user
            ? `
          <form id="social-post-form" class="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3">
            <textarea
              id="social-post-body"
              rows="3"
              required
              maxlength="1000"
              placeholder="Compartilhe uma ideia, dúvida ou descoberta com a comunidade..."
              class="w-full rounded-xl bg-slate-50 focus:bg-white border border-slate-200 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
            ></textarea>
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2">
                <label for="social-post-world" class="text-xs font-medium text-slate-500">Mundo:</label>
                <select id="social-post-world" class="rounded-xl bg-slate-50 border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-violet-500">
                  ${worldOptions}
                </select>
              </div>
              <button type="submit" class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-xs shadow-sm transition cursor-pointer">
                Publicar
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
      if (event.target.closest('#social-login-btn')) {
        openAuthModal('login');
        return;
      }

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
          showToast(err?.message || 'Erro ao excluir publicação.', 'error');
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
      const content = bodyInput.value.trim();
      if (!content) return;

      try {
        const created = await services.db.createPost({
          authorId: user.id,
          world: worldSelect.value,
          content,
        });
        posts = [created, ...posts];
        bodyInput.value = '';
        showToast('Publicação enviada!', 'success');
        render();
      } catch (err) {
        showToast(err?.message || 'Erro ao publicar.', 'error');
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
