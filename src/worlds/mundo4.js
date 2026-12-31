import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { escapeText } from '../core/sanitize.js';
import { navigate } from '../core/router.js';
import { getSession } from '../services/auth.js';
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

const POST_TYPES = [
  {
    id: 'livre',
    label: 'Momento / Livre',
    shortLabel: 'Livre',
    icon: '💬',
    placeholder: 'Compartilhe um momento, ideia, foto ou novidade com a comunidade...',
    badgeCls: 'bg-violet-50 border-violet-200 text-violet-700',
  },
  {
    id: 'entendi',
    label: 'Hoje eu entendi',
    shortLabel: 'Hoje eu entendi',
    icon: '💡',
    placeholder: 'Explique com suas próprias palavras algo que acabou de destravar nos seus estudos...',
    badgeCls: 'bg-amber-50 border-amber-200 text-amber-800',
  },
  {
    id: 'duvida',
    label: 'Travei aqui',
    shortLabel: 'Travei aqui',
    icon: '🆘',
    placeholder: 'Conte exatamente onde você travou (capítulo, código, conta ou conceito) para a comunidade ajudar...',
    badgeCls: 'bg-rose-50 border-rose-200 text-rose-700',
  },
  {
    id: 'construindo',
    label: 'Construindo em público',
    shortLabel: 'Construindo',
    icon: '🛠️',
    placeholder: 'Mostre os bastidores de um livro, projeto do Raio-X Vivo ou ideia que você está criando...',
    badgeCls: 'bg-blue-50 border-blue-200 text-blue-700',
  },
  {
    id: 'debate',
    label: 'Indicação / Debate',
    shortLabel: 'Debate',
    icon: '🧭',
    placeholder: 'Puxe uma conversa sobre carreira, faculdade, ferramentas ou algum tema técnico...',
    badgeCls: 'bg-indigo-50 border-indigo-200 text-indigo-700',
  },
];

const POST_TYPE_MAP = Object.fromEntries(POST_TYPES.map((t) => [t.id, t]));

const NICHES = [
  { id: 'geral', label: 'Geral' },
  { id: 'exatas', label: 'Exatas pela Raiz' },
  { id: 'hardware', label: 'Hardware & Eletrônica' },
  { id: 'programacao', label: 'Programação & IA' },
  { id: 'livros', label: 'Livros & Escrita' },
  { id: 'carreira', label: 'Faculdade & Carreira' },
  { id: 'projetos', label: 'Projetos & Ideias' },
];

const NICHE_LABELS = Object.fromEntries(NICHES.map((n) => [n.id, n.label]));

const REACTIONS = [
  { id: 'iluminou', icon: '💡', label: 'Me iluminou' },
  { id: 'tambem_duvida', icon: '🙋', label: 'Também tinha essa dúvida' },
  { id: 'continua', icon: '🔥', label: 'Continua!' },
];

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

function renderMarkdownSafe(text) {
  const html = marked.parse(String(text || ''), { breaks: true });
  return DOMPurify.sanitize(html);
}

function sanitizeInternalOrHttpUrl(raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (val.startsWith('/')) return val;
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}

function readInitialQueryDraft() {
  const params = new URLSearchParams(window.location.search);
  const type = params.get('type');
  const world = params.get('world');
  const niche = params.get('niche');
  const refType = params.get('refType') || '';
  const refId = params.get('refId') || '';
  const refTitle = params.get('refTitle') || '';
  const refSubtitle = params.get('refSubtitle') || '';
  const refUrl = sanitizeInternalOrHttpUrl(params.get('refUrl') || '');
  const mention = params.get('mention') || '';

  return {
    postType: POST_TYPE_MAP[type] ? type : 'livre',
    world: WORLD_LABELS[world] ? world : 'social',
    niche: NICHE_LABELS[niche] ? niche : 'geral',
    ref: refTitle
      ? {
          type: refType || 'item',
          id: refId,
          title: refTitle,
          subtitle: refSubtitle,
          url: refUrl,
        }
      : null,
    mentionedAuthorName: mention,
  };
}

export function mount(container, { store, services }) {
  const controller = new AbortController();
  const { signal } = controller;

  const initialDraft = readInitialQueryDraft();

  const state = {
    worldFilter: 'todos',
    typeFilter: 'todos',
    nicheFilter: 'todos',
    searchQuery: '',
    posts: [],
    loading: false,
    submitting: false,
    draftType: initialDraft.postType,
    draftWorld: initialDraft.world,
    draftNiche: initialDraft.niche,
    draftText: '',
    draftPhotoFile: null,
    draftPhotoPreview: '',
    draftRef: initialDraft.ref,
    draftMention: initialDraft.mentionedAuthorName,
    expandedCommentsPostId: null,
    commentsByPost: {},
    loadingCommentsPostId: null,
    commentDraftByPost: {},
    submittingCommentPostId: null,
    aiHintByPost: {},
    aiLoadingPostId: null,
    lightboxImageUrl: '',
    lastUserId: store.getState().user?.id || null,
  };

  function clearPhotoPreview() {
    if (state.draftPhotoPreview) {
      URL.revokeObjectURL(state.draftPhotoPreview);
    }
    state.draftPhotoFile = null;
    state.draftPhotoPreview = '';
  }

  async function loadFeed() {
    const user = store.getState().user;
    if (!user) {
      state.posts = [];
      render();
      return;
    }

    state.loading = true;
    render();
    try {
      state.posts = await services.db.listPosts({
        world: state.worldFilter,
        postType: state.typeFilter,
        niche: state.nicheFilter,
        limit: 40,
      });
    } catch (err) {
      showToast(err?.message || 'Não foi possível carregar as publicações.', 'error');
    } finally {
      state.loading = false;
      render();
    }
  }

  async function loadCommentsForPost(postId) {
    if (typeof services.db.listPostComments !== 'function') return;
    state.loadingCommentsPostId = postId;
    render();
    try {
      const list = await services.db.listPostComments(postId);
      state.commentsByPost[postId] = list;
    } catch (err) {
      showToast(err?.message || 'Não foi possível carregar as respostas.', 'error');
    } finally {
      state.loadingCommentsPostId = null;
      render();
    }
  }

  async function askLumeHintForPost(post) {
    if (state.aiLoadingPostId) return;
    let token = '';
    try {
      const session = await getSession();
      token = session?.access_token || '';
    } catch {
      token = '';
    }
    if (!token) {
      showToast('Entre na sua conta para pedir uma pista à LumeAI.', 'info');
      openAuthModal('login');
      return;
    }

    state.aiLoadingPostId = post.id;
    render();

    const refContext = post.ref_title
      ? `Contexto vinculado: "${post.ref_title}"${post.ref_subtitle ? ` (${post.ref_subtitle})` : ''}. `
      : '';

    const prompt = `Um membro da Comunidade EloLume postou uma dúvida ("Travei aqui") no nicho ${
      NICHE_LABELS[post.niche] || 'Geral'
    }. ${refContext}Dúvida: "${post.content}". Dê uma pista didática, clara e objetiva (máximo 5 linhas) para destravar o raciocínio dele passo a passo sem apenas jogar a resposta pronta.`;

    try {
      const res = await fetch('/api/lumi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: prompt,
          context: {
            world: 'social',
            niche: post.niche || 'geral',
          },
          history: [],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'Não foi possível consultar a LumeAI agora.');
      }
      state.aiHintByPost[post.id] = data.reply || data.answer || data.text || 'Sem resposta da LumeAI.';
    } catch (err) {
      showToast(err?.message || 'Erro ao consultar a LumeAI.', 'error');
    } finally {
      state.aiLoadingPostId = null;
      render();
    }
  }

  function getFilteredPosts() {
    const q = state.searchQuery.trim().toLowerCase();
    if (!q) return state.posts;
    return state.posts.filter((p) => {
      const hay = [
        p.content,
        p.author?.full_name,
        p.ref_title,
        p.ref_subtitle,
        p.mentioned_author_name,
        NICHE_LABELS[p.niche],
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  function renderConnectedCard(post) {
    if (!post.ref_title) return '';
    const safeUrl = sanitizeInternalOrHttpUrl(post.ref_url);
    const refIcon =
      post.ref_type === 'book'
        ? '📖'
        : post.ref_type === 'project'
        ? '🔬'
        : post.ref_type === 'challenge'
        ? '🚀'
        : '🔗';

    return `
      <div class="rounded-xl bg-[#F5F3FF]/80 border border-violet-200/80 px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="text-[11px] font-bold text-violet-700 uppercase tracking-wide">${refIcon} Conectado ao Ecossistema</p>
          <p class="text-xs font-bold text-slate-900 truncate">${escapeText(post.ref_title)}</p>
          ${
            post.ref_subtitle
              ? `<p class="text-[11px] text-slate-600 truncate">${escapeText(post.ref_subtitle)}</p>`
              : ''
          }
        </div>
        ${
          safeUrl
            ? `<button
                type="button"
                data-open-ref-url="${escapeText(safeUrl)}"
                class="px-3 py-1.5 rounded-lg bg-white hover:bg-violet-600 hover:text-white border border-violet-200 text-violet-700 text-[11px] font-semibold transition cursor-pointer shrink-0"
              >Abrir →</button>`
            : ''
        }
      </div>
    `;
  }

  function renderCommentsSection(post, user) {
    if (state.expandedCommentsPostId !== post.id) return '';
    const isLoading = state.loadingCommentsPostId === post.id;
    const rawComments = state.commentsByPost[post.id] || [];
    const sortedComments = [...rawComments].sort((a, b) => Number(Boolean(b.is_solution)) - Number(Boolean(a.is_solution)));
    const isPostAuthor = user && post.author_id === user.id;
    const isDoubt = (post.post_type || 'livre') === 'duvida';
    const draftVal = state.commentDraftByPost[post.id] || '';
    const aiHint = state.aiHintByPost[post.id] || '';
    const aiLoading = state.aiLoadingPostId === post.id;

    return `
      <div class="pt-3 mt-2 border-t border-slate-100 space-y-3">
        ${
          isDoubt
            ? `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-[11px] font-semibold text-slate-500">Respostas da comunidade</span>
            <button
              type="button"
              data-ask-lume-hint="${escapeText(post.id)}"
              ${aiLoading ? 'disabled' : ''}
              class="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-700 text-[11px] font-semibold transition cursor-pointer disabled:opacity-60"
            >${aiLoading ? 'Pensando...' : '✨ Pedir pista à LumeAI'}</button>
          </div>
        `
            : ''
        }

        ${
          aiHint
            ? `
          <div class="rounded-xl bg-[#F5F3FF] border border-violet-200 p-3.5 space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold text-violet-800">✨ Pista da LumeAI</span>
              <button type="button" data-clear-lume-hint="${escapeText(post.id)}" class="text-[11px] text-slate-400 hover:text-slate-700 cursor-pointer">Fechar</button>
            </div>
            <div class="text-xs text-slate-700 leading-relaxed prose prose-sm max-w-none">${renderMarkdownSafe(aiHint)}</div>
          </div>
        `
            : ''
        }

        ${
          isLoading
            ? `<p class="text-xs text-slate-400">Carregando respostas...</p>`
            : sortedComments.length === 0
            ? `<p class="text-xs text-slate-400">Nenhuma resposta ainda. Seja o primeiro a ajudar ou comentar!</p>`
            : `<div class="space-y-2">
                ${sortedComments
                  .map((c) => {
                    const cAuthor = c.author?.full_name || 'Membro EloLume';
                    const isMine = user && c.author_id === user.id;
                    return `
                      <div class="rounded-xl p-3 border ${
                        c.is_solution
                          ? 'bg-emerald-50/70 border-emerald-200'
                          : 'bg-slate-50 border-slate-200/70'
                      } space-y-1.5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                          <div class="flex items-center gap-2 min-w-0">
                            <span class="text-xs font-bold text-slate-900 truncate">${escapeText(cAuthor)}</span>
                            <span class="text-[10px] text-slate-400">${escapeText(formatDate(c.created_at))}</span>
                            ${
                              c.is_solution
                                ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-[10px] font-bold">✅ Solução que iluminou</span>`
                                : ''
                            }
                          </div>
                          <div class="flex items-center gap-1.5">
                            ${
                              isDoubt && isPostAuthor
                                ? `<button
                                    type="button"
                                    data-toggle-solution="${escapeText(c.id)}"
                                    data-post-id="${escapeText(post.id)}"
                                    data-is-solution="${c.is_solution ? '1' : '0'}"
                                    class="px-2 py-0.5 rounded-lg text-[10px] font-semibold border transition cursor-pointer ${
                                      c.is_solution
                                        ? 'bg-white border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                                        : 'bg-white border-slate-200 text-slate-600 hover:border-emerald-300 hover:text-emerald-700'
                                    }"
                                  >${c.is_solution ? 'Desmarcar solução' : '✅ Marcar como solução'}</button>`
                                : ''
                            }
                            ${
                              isMine
                                ? `<button type="button" data-delete-comment="${escapeText(c.id)}" data-post-id="${escapeText(post.id)}" class="text-[10px] text-slate-400 hover:text-rose-600 px-1.5 py-0.5 cursor-pointer">Excluir</button>`
                                : ''
                            }
                          </div>
                        </div>
                        <p class="text-xs text-slate-700 whitespace-pre-line leading-relaxed">${escapeText(c.content)}</p>
                      </div>
                    `;
                  })
                  .join('')}
              </div>`
        }

        <form data-comment-form="${escapeText(post.id)}" class="flex items-center gap-2">
          <input
            type="text"
            data-comment-input="${escapeText(post.id)}"
            value="${escapeText(draftVal)}"
            maxlength="800"
            placeholder="${isDoubt ? 'Escreva sua resposta ou dica para destravar...' : 'Escreva um comentário...'}"
            class="flex-1 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-500"
          />
          <button
            type="submit"
            ${state.submittingCommentPostId === post.id ? 'disabled' : ''}
            class="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60 shrink-0"
          >Responder</button>
        </form>
      </div>
    `;
  }

  function render() {
    const user = store.getState().user;
    const currentTypeMeta = POST_TYPE_MAP[state.draftType] || POST_TYPES[0];
    const visiblePosts = getFilteredPosts();

    const typeFilterBtns = [
      { id: 'todos', label: 'Tudo', icon: '✨' },
      ...POST_TYPES.map((t) => ({ id: t.id, label: t.shortLabel, icon: t.icon })),
    ]
      .map((t) => {
        const active = state.typeFilter === t.id;
        return `
          <button
            type="button"
            data-type-filter="${t.id}"
            class="px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
              active
                ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }"
          >${t.icon} ${escapeText(t.label)}</button>
        `;
      })
      .join('');

    const worldFilterBtns = WORLD_FILTERS.map((f) => {
      const active = state.worldFilter === f.slug;
      return `
        <button
          type="button"
          data-world-filter="${f.slug}"
          class="px-3 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
            active
              ? 'bg-violet-50 text-violet-800 border-violet-300'
              : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
          }"
        >${escapeText(f.label)}</button>
      `;
    }).join('');

    let feedHtml = '';
    if (!user) {
      feedHtml = `
        <div class="p-8 rounded-2xl border border-violet-200 bg-white text-center space-y-3 shadow-sm">
          <p class="text-sm font-bold text-slate-900">Entre na sua conta para participar do Mundo Social da EloLume</p>
          <p class="text-xs text-slate-500 max-w-md mx-auto">Compartilhe descobertas, tire dúvidas com autores e criadores, poste bastidores e conecte-se com quem aprende de verdade.</p>
          <button
            type="button"
            id="social-login-btn"
            class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition cursor-pointer"
          >Entrar na EloLume</button>
        </div>
      `;
    } else if (state.loading) {
      feedHtml = `<div class="p-8 rounded-2xl border border-slate-200 bg-white text-center text-sm text-slate-500">Carregando publicações da comunidade...</div>`;
    } else if (visiblePosts.length === 0) {
      feedHtml = `
        <div class="p-8 rounded-2xl border border-slate-200 bg-white text-center text-sm text-slate-500">
          Nenhuma publicação encontrada neste filtro ainda. Que tal inaugurar a conversa?
        </div>
      `;
    } else {
      feedHtml = visiblePosts
        .map((post) => {
          const authorName = post.author?.full_name || post.profiles?.full_name || 'Membro EloLume';
          const avatarUrl = post.author?.avatar_url || '';
          const worldKey = post.world || post.world_slug || 'social';
          const worldName = WORLD_LABELS[worldKey] || worldKey;
          const postTypeMeta = POST_TYPE_MAP[post.post_type] || POST_TYPE_MAP.livre;
          const nicheName = NICHE_LABELS[post.niche] || 'Geral';
          const postText = post.content ?? post.body ?? '';
          const isMine = user && post.author_id === user.id;
          const reactions = Array.isArray(post.reactions) ? post.reactions : [];
          const commentsCount =
            Array.isArray(state.commentsByPost[post.id])
              ? state.commentsByPost[post.id].length
              : Number(post.comments_count || 0);
          const hasSolved = Boolean(post.has_solution) ||
            (Array.isArray(state.commentsByPost[post.id]) &&
              state.commentsByPost[post.id].some((c) => c.is_solution));

          const reactionBtns = REACTIONS.map((r) => {
            const count = reactions.filter((x) => x.reaction_type === r.id).length;
            const active = user && reactions.some((x) => x.reaction_type === r.id && x.user_id === user.id);
            return `
              <button
                type="button"
                data-react-post="${escapeText(post.id)}"
                data-react-type="${r.id}"
                class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-violet-50 border-violet-300 text-violet-800'
                    : 'bg-slate-50 border-slate-200/80 text-slate-600 hover:bg-slate-100'
                }"
              >
                <span>${r.icon}</span>
                <span class="hidden sm:inline">${escapeText(r.label)}</span>
                ${count > 0 ? `<span class="font-bold">${count}</span>` : ''}
              </button>
            `;
          }).join('');

          return `
            <article class="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  ${
                    avatarUrl
                      ? `<img src="${escapeText(avatarUrl)}" alt="${escapeText(authorName)}" class="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0" />`
                      : `<span class="w-9 h-9 rounded-full bg-violet-100 border border-violet-200 flex items-center justify-center text-xs font-bold text-violet-700 shrink-0">
                          ${escapeText(authorName.slice(0, 1).toUpperCase())}
                        </span>`
                  }
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <p class="text-sm font-bold text-slate-900 truncate">${escapeText(authorName)}</p>
                      ${
                        post.mentioned_author_name
                          ? `<span class="text-[11px] font-semibold text-violet-700">→ @${escapeText(post.mentioned_author_name)}</span>`
                          : ''
                      }
                    </div>
                    <p class="text-[11px] text-slate-400">${escapeText(formatDate(post.created_at))} · ${escapeText(worldName)}${
                      post.niche && post.niche !== 'geral' ? ` · ${escapeText(nicheName)}` : ''
                    }</p>
                  </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${postTypeMeta.badgeCls}">
                    ${postTypeMeta.icon} ${escapeText(postTypeMeta.shortLabel)}
                  </span>
                  ${
                    hasSolved
                      ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 border border-emerald-200 text-emerald-700">✅ Resolvida</span>`
                      : ''
                  }
                  ${
                    isMine
                      ? `<button type="button" data-delete-post="${escapeText(post.id)}" class="text-xs text-slate-400 hover:text-rose-600 px-2 py-1 rounded-lg hover:bg-rose-50 transition cursor-pointer">Excluir</button>`
                      : ''
                  }
                </div>
              </div>

              <p class="text-sm text-slate-800 whitespace-pre-line leading-relaxed">${escapeText(postText)}</p>

              ${
                post.image_url
                  ? `
                <div class="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                  <img
                    src="${escapeText(post.image_url)}"
                    alt="Imagem da publicação"
                    data-lightbox-img="${escapeText(post.image_url)}"
                    class="w-full max-h-[420px] object-cover cursor-zoom-in hover:opacity-95 transition"
                    loading="lazy"
                  />
                </div>
              `
                  : ''
              }

              ${renderConnectedCard(post)}

              <div class="pt-1 flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-1.5">
                  ${reactionBtns}
                </div>
                <button
                  type="button"
                  data-toggle-comments="${escapeText(post.id)}"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                    state.expandedCommentsPostId === post.id
                      ? 'bg-violet-600 border-violet-600 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }"
                >💬 Respostas (${commentsCount})</button>
              </div>

              ${renderCommentsSection(post, user)}
            </article>
          `;
        })
        .join('');
    }

    container.innerHTML = `
      <section class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <header class="rounded-2xl bg-gradient-to-r from-[#F5F3FF] to-[#FAF5FF] border border-violet-200/80 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div class="space-y-1">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-violet-200 text-violet-700 text-[11px] font-bold uppercase tracking-wider">
              Mundo Social
            </span>
            <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Praça Viva da EloLume</h1>
            <p class="text-xs sm:text-sm text-slate-600">Conecte-se com leitores, autores, estudantes e criadores — compartilhe descobertas, dúvidas, bastidores e momentos reais.</p>
          </div>
        </header>

        ${
          user
            ? `
          <form id="social-post-form" class="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3.5">
            <div class="flex flex-wrap items-center gap-1.5">
              ${POST_TYPES.map((t) => {
                const active = state.draftType === t.id;
                return `
                  <button
                    type="button"
                    data-draft-type="${t.id}"
                    class="px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }"
                  >${t.icon} ${escapeText(t.label)}</button>
                `;
              }).join('')}
            </div>

            ${
              state.draftRef
                ? `
              <div class="rounded-xl bg-[#F5F3FF] border border-violet-200 px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-[11px] font-bold text-violet-700">🔗 Vinculado a: ${escapeText(state.draftRef.title)}</p>
                  ${
                    state.draftRef.subtitle
                      ? `<p class="text-[11px] text-slate-600 truncate">${escapeText(state.draftRef.subtitle)}</p>`
                      : ''
                  }
                  ${
                    state.draftMention
                      ? `<p class="text-[11px] font-semibold text-violet-800">Marcando: @${escapeText(state.draftMention)}</p>`
                      : ''
                  }
                </div>
                <button type="button" id="social-clear-ref" class="text-xs text-slate-400 hover:text-rose-600 cursor-pointer shrink-0">✕</button>
              </div>
            `
                : ''
            }

            <textarea
              id="social-post-body"
              rows="3"
              required
              maxlength="1200"
              placeholder="${escapeText(currentTypeMeta.placeholder)}"
              class="w-full rounded-xl bg-slate-50 focus:bg-white border border-slate-200 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
            >${escapeText(state.draftText)}</textarea>

            ${
              state.draftPhotoPreview
                ? `
              <div class="relative inline-block rounded-xl overflow-hidden border border-slate-200">
                <img src="${escapeText(state.draftPhotoPreview)}" alt="Prévia da foto" class="max-h-48 rounded-xl object-cover" />
                <button
                  type="button"
                  id="social-remove-photo"
                  class="absolute top-2 right-2 w-7 h-7 rounded-full bg-slate-900/75 hover:bg-rose-600 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
                >✕</button>
              </div>
            `
                : ''
            }

            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div class="flex flex-wrap items-center gap-2">
                <select id="social-post-world" class="rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-violet-500">
                  ${WORLD_FILTERS.filter((f) => f.slug !== 'todos')
                    .map(
                      (f) =>
                        `<option value="${f.slug}" ${state.draftWorld === f.slug ? 'selected' : ''}>Mundo: ${escapeText(
                          f.label
                        )}</option>`
                    )
                    .join('')}
                </select>
                <select id="social-post-niche" class="rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-violet-500">
                  ${NICHES.map(
                    (n) =>
                      `<option value="${n.id}" ${state.draftNiche === n.id ? 'selected' : ''}>Nicho: ${escapeText(
                        n.label
                      )}</option>`
                  ).join('')}
                </select>
                <label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer transition">
                  <span>📷 Foto</span>
                  <input type="file" id="social-photo-input" accept="image/png,image/jpeg,image/webp" class="hidden" />
                </label>
              </div>
              <button
                type="submit"
                ${state.submitting ? 'disabled' : ''}
                class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-xs shadow-sm transition cursor-pointer disabled:opacity-60"
              >${state.submitting ? 'Publicando...' : 'Publicar'}</button>
            </div>
          </form>
        `
            : ''
        }

        <!-- Filtros por Tipo, Mundo e Nicho -->
        <div class="space-y-2.5">
          <div class="flex flex-wrap gap-1.5">${typeFilterBtns}</div>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap gap-1.5">${worldFilterBtns}</div>
            <div class="flex items-center gap-2">
              <select id="social-niche-filter" class="rounded-xl bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-violet-500">
                <option value="todos" ${state.nicheFilter === 'todos' ? 'selected' : ''}>Todos os nichos</option>
                ${NICHES.map(
                  (n) =>
                    `<option value="${n.id}" ${state.nicheFilter === n.id ? 'selected' : ''}>${escapeText(
                      n.label
                    )}</option>`
                ).join('')}
              </select>
            </div>
          </div>
        </div>

        <div class="space-y-3.5">${feedHtml}</div>
      </section>

      ${
        state.lightboxImageUrl
          ? `
        <div id="social-lightbox" class="fixed inset-0 z-[80] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out">
          <img src="${escapeText(state.lightboxImageUrl)}" alt="Foto ampliada" class="max-w-full max-h-[90vh] rounded-2xl shadow-2xl object-contain" />
        </div>
      `
          : ''
      }
    `;
  }

  container.addEventListener(
    'input',
    (event) => {
      if (event.target.id === 'social-post-body') {
        state.draftText = event.target.value;
        return;
      }
      const commentPostId = event.target.getAttribute('data-comment-input');
      if (commentPostId) {
        state.commentDraftByPost[commentPostId] = event.target.value;
      }
    },
    { signal }
  );

  container.addEventListener(
    'change',
    async (event) => {
      if (event.target.id === 'social-post-world') {
        state.draftWorld = event.target.value;
        return;
      }
      if (event.target.id === 'social-post-niche') {
        state.draftNiche = event.target.value;
        return;
      }
      if (event.target.id === 'social-niche-filter') {
        state.nicheFilter = event.target.value;
        await loadFeed();
        return;
      }
      if (event.target.id === 'social-photo-input') {
        const file = event.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
          showToast('Escolha uma imagem válida (JPG, PNG ou WebP).', 'error');
          return;
        }
        if (file.size > 5 * 1024 * 1024) {
          showToast('A foto deve ter no máximo 5 MB.', 'error');
          return;
        }
        clearPhotoPreview();
        state.draftPhotoFile = file;
        state.draftPhotoPreview = URL.createObjectURL(file);
        render();
      }
    },
    { signal }
  );

  container.addEventListener(
    'click',
    async (event) => {
      if (event.target.closest('#social-lightbox')) {
        state.lightboxImageUrl = '';
        render();
        return;
      }

      const lbImg = event.target.closest('[data-lightbox-img]');
      if (lbImg) {
        state.lightboxImageUrl = lbImg.getAttribute('data-lightbox-img') || '';
        render();
        return;
      }

      if (event.target.closest('#social-login-btn')) {
        openAuthModal('login');
        return;
      }

      if (event.target.closest('#social-remove-photo')) {
        clearPhotoPreview();
        render();
        return;
      }

      if (event.target.closest('#social-clear-ref')) {
        state.draftRef = null;
        state.draftMention = '';
        window.history.replaceState({}, '', '/social');
        render();
        return;
      }

      const draftTypeBtn = event.target.closest('[data-draft-type]');
      if (draftTypeBtn) {
        state.draftType = draftTypeBtn.getAttribute('data-draft-type');
        render();
        return;
      }

      const typeFilterBtn = event.target.closest('[data-type-filter]');
      if (typeFilterBtn) {
        state.typeFilter = typeFilterBtn.getAttribute('data-type-filter');
        await loadFeed();
        return;
      }

      const worldFilterBtn = event.target.closest('[data-world-filter]');
      if (worldFilterBtn) {
        state.worldFilter = worldFilterBtn.getAttribute('data-world-filter');
        await loadFeed();
        return;
      }

      const openRefBtn = event.target.closest('[data-open-ref-url]');
      if (openRefBtn) {
        const url = openRefBtn.getAttribute('data-open-ref-url') || '';
        if (url.startsWith('/')) {
          navigate(url);
        } else if (url) {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
        return;
      }

      const reactBtn = event.target.closest('[data-react-post]');
      if (reactBtn) {
        const user = store.getState().user;
        if (!user) {
          openAuthModal('login');
          return;
        }
        const postId = reactBtn.getAttribute('data-react-post');
        const reactionType = reactBtn.getAttribute('data-react-type');
        if (typeof services.db.togglePostReaction !== 'function') return;
        try {
          const added = await services.db.togglePostReaction({
            postId,
            userId: user.id,
            reactionType,
          });
          const targetPost = state.posts.find((p) => p.id === postId);
          if (targetPost) {
            const list = Array.isArray(targetPost.reactions) ? [...targetPost.reactions] : [];
            if (added) {
              list.push({ post_id: postId, user_id: user.id, reaction_type: reactionType });
            } else {
              const idx = list.findIndex(
                (r) => r.user_id === user.id && r.reaction_type === reactionType
              );
              if (idx >= 0) list.splice(idx, 1);
            }
            targetPost.reactions = list;
            render();
          }
        } catch (err) {
          showToast(err?.message || 'Não foi possível registrar a reação.', 'error');
        }
        return;
      }

      const toggleCommentsBtn = event.target.closest('[data-toggle-comments]');
      if (toggleCommentsBtn) {
        const postId = toggleCommentsBtn.getAttribute('data-toggle-comments');
        if (state.expandedCommentsPostId === postId) {
          state.expandedCommentsPostId = null;
          render();
        } else {
          state.expandedCommentsPostId = postId;
          await loadCommentsForPost(postId);
        }
        return;
      }

      const hintBtn = event.target.closest('[data-ask-lume-hint]');
      if (hintBtn) {
        const postId = hintBtn.getAttribute('data-ask-lume-hint');
        const post = state.posts.find((p) => p.id === postId);
        if (post) await askLumeHintForPost(post);
        return;
      }

      const clearHintBtn = event.target.closest('[data-clear-lume-hint]');
      if (clearHintBtn) {
        const postId = clearHintBtn.getAttribute('data-clear-lume-hint');
        delete state.aiHintByPost[postId];
        render();
        return;
      }

      const solutionBtn = event.target.closest('[data-toggle-solution]');
      if (solutionBtn) {
        const commentId = solutionBtn.getAttribute('data-toggle-solution');
        const postId = solutionBtn.getAttribute('data-post-id');
        const currentlySolved = solutionBtn.getAttribute('data-is-solution') === '1';
        if (typeof services.db.markCommentAsSolution !== 'function') return;
        try {
          await services.db.markCommentAsSolution({
            postId,
            commentId,
            isSolution: !currentlySolved,
          });
          const list = state.commentsByPost[postId] || [];
          state.commentsByPost[postId] = list.map((c) => ({
            ...c,
            is_solution: c.id === commentId ? !currentlySolved : false,
          }));
          const post = state.posts.find((p) => p.id === postId);
          if (post) post.has_solution = !currentlySolved;
          showToast(
            !currentlySolved ? 'Resposta marcada como solução que iluminou!' : 'Marcação removida.',
            'success'
          );
          render();
        } catch (err) {
          showToast(err?.message || 'Não foi possível atualizar a solução.', 'error');
        }
        return;
      }

      const delCommentBtn = event.target.closest('[data-delete-comment]');
      if (delCommentBtn) {
        const commentId = delCommentBtn.getAttribute('data-delete-comment');
        const postId = delCommentBtn.getAttribute('data-post-id');
        if (typeof services.db.deletePostComment !== 'function') return;
        try {
          await services.db.deletePostComment(commentId);
          state.commentsByPost[postId] = (state.commentsByPost[postId] || []).filter(
            (c) => c.id !== commentId
          );
          const post = state.posts.find((p) => p.id === postId);
          if (post) {
            post.comments_count = Math.max(0, Number(post.comments_count || 1) - 1);
            post.has_solution = state.commentsByPost[postId].some((c) => c.is_solution);
          }
          showToast('Resposta removida.', 'info');
          render();
        } catch (err) {
          showToast(err?.message || 'Erro ao excluir resposta.', 'error');
        }
        return;
      }

      const deleteBtn = event.target.closest('[data-delete-post]');
      if (deleteBtn) {
        const postId = deleteBtn.dataset.deletePost;
        try {
          await services.db.deletePost(postId);
          state.posts = state.posts.filter((p) => p.id !== postId);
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
      const commentPostId = event.target.getAttribute('data-comment-form');
      if (commentPostId) {
        event.preventDefault();
        const user = store.getState().user;
        if (!user) {
          openAuthModal('login');
          return;
        }
        const text = (state.commentDraftByPost[commentPostId] || '').trim();
        if (!text || typeof services.db.createPostComment !== 'function') return;
        state.submittingCommentPostId = commentPostId;
        render();
        try {
          const created = await services.db.createPostComment({
            postId: commentPostId,
            authorId: user.id,
            content: text,
          });
          state.commentsByPost[commentPostId] = [
            ...(state.commentsByPost[commentPostId] || []),
            created,
          ];
          state.commentDraftByPost[commentPostId] = '';
          const post = state.posts.find((p) => p.id === commentPostId);
          if (post) post.comments_count = Number(post.comments_count || 0) + 1;
          showToast('Resposta publicada!', 'success');
        } catch (err) {
          showToast(err?.message || 'Erro ao enviar resposta.', 'error');
        } finally {
          state.submittingCommentPostId = null;
          render();
        }
        return;
      }

      if (event.target.id !== 'social-post-form') return;
      event.preventDefault();

      const user = store.getState().user;
      if (!user || state.submitting) return;

      const content = state.draftText.trim();
      if (!content) return;

      state.submitting = true;
      render();

      try {
        let imageUrl = null;
        if (state.draftPhotoFile && typeof services.db.uploadSocialImage === 'function') {
          imageUrl = await services.db.uploadSocialImage(user.id, state.draftPhotoFile);
        }

        const created = await services.db.createPost({
          authorId: user.id,
          world: state.draftWorld,
          content,
          postType: state.draftType,
          niche: state.draftNiche,
          imageUrl,
          refType: state.draftRef?.type || null,
          refId: state.draftRef?.id || null,
          refTitle: state.draftRef?.title || null,
          refSubtitle: state.draftRef?.subtitle || null,
          refUrl: state.draftRef?.url || null,
          mentionedAuthorName: state.draftMention || null,
        });

        state.posts = [created, ...state.posts];
        state.draftText = '';
        state.draftRef = null;
        state.draftMention = '';
        clearPhotoPreview();
        if (window.location.search) {
          window.history.replaceState({}, '', '/social');
        }
        showToast('Publicação enviada para a Praça Viva!', 'success');
      } catch (err) {
        showToast(err?.message || 'Erro ao publicar.', 'error');
      } finally {
        state.submitting = false;
        render();
      }
    },
    { signal }
  );

  document.addEventListener(
    'input',
    (e) => {
      if (e.target && e.target.id === 'global-search-input') {
        state.searchQuery = e.target.value;
        render();
      }
    },
    { signal }
  );

  const unsubscribe = store.subscribe((st) => {
    const currentUserId = st.user?.id || null;
    if (currentUserId !== state.lastUserId) {
      state.lastUserId = currentUserId;
      loadFeed();
    }
  });

  loadFeed();

  return function unmount() {
    clearPhotoPreview();
    controller.abort();
    unsubscribe();
  };
}
