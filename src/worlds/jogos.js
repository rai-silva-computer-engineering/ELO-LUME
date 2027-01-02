import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { openAuthModal } from '../components/authModal.js';
import { showToast } from '../components/toast.js';
import { supabase } from '../services/supabase.js';

const GAME_CATEGORIES = [
  'Todos',
  'Aventura & História',
  'Simulação & Engenharia',
  'Lógica & Quebra-Cabeça',
  'Educacional',
];

const STATUS_META = {
  playable: { label: 'Jogável', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  beta: { label: 'Beta Aberto', cls: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
  in_development: { label: 'Em Desenvolvimento', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500' },
};

function safeHttpUrl(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  if (s.startsWith('/')) return s;
  try {
    const u = new URL(s);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.href;
  } catch {
    return '';
  }
  return '';
}

function slugify(str) {
  return (
    String(str || 'jogo')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'jogo-' + Date.now()
  );
}

export async function mount(stageElement, { store } = {}) {
  const controller = new AbortController();
  const { signal } = controller;

  const state = {
    user: store?.getState?.()?.user || null,
    profile: store?.getState?.()?.profile || null,
    loading: true,
    games: [],
    sessionsByGame: {},
    category: 'Todos',
    search: '',
    activeGame: null,
    sessionNoteDraft: '',
    savingNote: false,
    modalOpen: false,
    editingGameId: null,
    savingGame: false,
    form: {
      title: '',
      tagline: '',
      description: '',
      category: 'Aventura & História',
      status: 'in_development',
      version: 'v0.1',
      embed_url: '',
      external_url: '',
      cover_url: '',
      controls_hint: '',
      featured: false,
    },
  };

  function syncUser() {
    const st = store?.getState?.() || {};
    state.user = st.user || null;
    state.profile = st.profile || null;
  }

  async function loadGames() {
    state.loading = true;
    render();
    try {
      const { data, error } = await supabase
        .from('elolume_games')
        .select('*')
        .order('featured', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      state.games = Array.isArray(data) ? data : [];

      if (state.user?.id && state.games.length) {
        const { data: sessData } = await supabase
          .from('game_sessions')
          .select('*')
          .eq('user_id', state.user.id);
        const map = {};
        for (const s of sessData || []) {
          map[s.game_id] = s;
        }
        state.sessionsByGame = map;
      } else {
        state.sessionsByGame = {};
      }

      if (state.activeGame) {
        const updated = state.games.find((g) => g.id === state.activeGame.id);
        if (updated) {
          state.activeGame = updated;
          state.sessionNoteDraft = state.sessionsByGame[updated.id]?.notes || '';
        }
      }
    } catch (err) {
      showToast(err?.message || 'Erro ao carregar a área de jogos.', 'error');
    } finally {
      state.loading = false;
      render();
    }
  }

  function openModal(game = null) {
    if (!state.user) {
      showToast('Entre na sua conta para cadastrar ou atualizar um jogo.', 'info');
      openAuthModal('login');
      return;
    }
    state.modalOpen = true;
    if (game) {
      state.editingGameId = game.id;
      state.form = {
        title: game.title || '',
        tagline: game.tagline || '',
        description: game.description || '',
        category: game.category || 'Aventura & História',
        status: game.status || 'in_development',
        version: game.version || 'v0.1',
        embed_url: game.embed_url || '',
        external_url: game.external_url || '',
        cover_url: game.cover_url || '',
        controls_hint: game.controls_hint || '',
        featured: Boolean(game.featured),
      };
    } else {
      state.editingGameId = null;
      state.form = {
        title: '',
        tagline: '',
        description: '',
        category: 'Aventura & História',
        status: 'playable',
        version: 'v0.1',
        embed_url: '',
        external_url: '',
        cover_url: '',
        controls_hint: '',
        featured: false,
      };
    }
    render();
  }

  async function saveGameForm() {
    if (!state.user?.id) return;
    const title = state.form.title.trim();
    if (!title) {
      showToast('Informe o título do jogo.', 'error');
      return;
    }
    const embedUrl = state.form.embed_url.trim();
    if (embedUrl && !safeHttpUrl(embedUrl)) {
      showToast('Use uma URL válida (https://... ou caminho /games/...) para o jogo.', 'error');
      return;
    }

    state.savingGame = true;
    render();
    try {
      const payload = {
        title,
        tagline: state.form.tagline.trim() || null,
        description: state.form.description.trim() || null,
        category: state.form.category || 'Aventura & História',
        status: state.form.status || 'in_development',
        version: state.form.version.trim() || 'v0.1',
        embed_url: embedUrl ? safeHttpUrl(embedUrl) : null,
        external_url: state.form.external_url.trim() ? safeHttpUrl(state.form.external_url.trim()) : null,
        cover_url: state.form.cover_url.trim() ? safeHttpUrl(state.form.cover_url.trim()) : null,
        controls_hint: state.form.controls_hint.trim() || null,
        featured: Boolean(state.form.featured),
        updated_at: new Date().toISOString(),
      };

      if (state.editingGameId) {
        const { error } = await supabase
          .from('elolume_games')
          .update({
            ...payload,
            author_id: state.user.id,
          })
          .eq('id', state.editingGameId);
        if (error) throw error;
        showToast('Jogo atualizado na EloLume!', 'success');
      } else {
        const { error } = await supabase.from('elolume_games').insert({
          ...payload,
          slug: `${slugify(title)}-${String(Date.now()).slice(-4)}`,
          author_id: state.user.id,
          author_name: state.profile?.full_name || state.user.user_metadata?.full_name || 'EloLume Studios',
        });
        if (error) throw error;
        showToast('Jogo cadastrado na Área de Jogos!', 'success');
      }

      state.modalOpen = false;
      state.editingGameId = null;
      await loadGames();
    } catch (err) {
      showToast(err?.message || 'Não foi possível salvar o jogo.', 'error');
    } finally {
      state.savingGame = false;
      render();
    }
  }

  async function toggleFavorite(gameId) {
    if (!state.user?.id) {
      showToast('Entre na sua conta para favoritar jogos.', 'info');
      openAuthModal('login');
      return;
    }
    const existing = state.sessionsByGame[gameId];
    const nextFav = !existing?.is_favorite;
    try {
      const { data, error } = await supabase
        .from('game_sessions')
        .upsert(
          {
            user_id: state.user.id,
            game_id: gameId,
            is_favorite: nextFav,
            notes: existing?.notes || '',
            last_played_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,game_id' }
        )
        .select()
        .single();
      if (error) throw error;
      state.sessionsByGame[gameId] = data;
      showToast(nextFav ? 'Adicionado aos seus jogos favoritos.' : 'Removido dos favoritos.', 'info');
      render();
    } catch (err) {
      showToast(err?.message || 'Erro ao atualizar favorito.', 'error');
    }
  }

  async function saveSessionNote() {
    if (!state.user?.id || !state.activeGame) {
      showToast('Entre na sua conta para salvar suas anotações.', 'info');
      openAuthModal('login');
      return;
    }
    state.savingNote = true;
    render();
    try {
      const existing = state.sessionsByGame[state.activeGame.id];
      const { data, error } = await supabase
        .from('game_sessions')
        .upsert(
          {
            user_id: state.user.id,
            game_id: state.activeGame.id,
            is_favorite: Boolean(existing?.is_favorite),
            notes: state.sessionNoteDraft,
            last_played_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,game_id' }
        )
        .select()
        .single();
      if (error) throw error;
      state.sessionsByGame[state.activeGame.id] = data;
      showToast('Anotações salvas na nuvem!', 'success');
    } catch (err) {
      showToast(err?.message || 'Erro ao salvar anotações.', 'error');
    } finally {
      state.savingNote = false;
      render();
    }
  }

  function canEditGame(game) {
    if (!state.user?.id || !game) return false;
    return !game.author_id || game.author_id === state.user.id;
  }

  function renderStatusBadge(status) {
    const meta = STATUS_META[status] || STATUS_META.in_development;
    return `
      <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.cls}">
        <span class="w-1.5 h-1.5 rounded-full ${meta.dot}"></span>
        ${escapeText(meta.label)}
      </span>
    `;
  }

  function renderGamePlayerView(game) {
    const embedSrc = safeHttpUrl(game.embed_url);
    const extSrc = safeHttpUrl(game.external_url);
    const isFav = Boolean(state.sessionsByGame[game.id]?.is_favorite);
    const editable = canEditGame(game);

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <button type="button" data-action="close-game" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 text-xs font-semibold transition shadow-sm">
            ← Voltar para Jogos
          </button>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" data-action="toggle-fav" data-game-id="${escapeText(game.id)}" class="px-3 py-2 rounded-xl border text-xs font-semibold transition ${
              isFav
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-white border-slate-200 text-slate-600 hover:border-amber-300'
            }">
              ${isFav ? '★ Favorito' : '☆ Favoritar'}
            </button>
            ${
              editable
                ? `<button type="button" data-action="edit-game" data-game-id="${escapeText(game.id)}" class="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-semibold transition">
                     Editar / Configurar build
                   </button>`
                : ''
            }
            <button type="button" data-action="share-game-social" class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition">
              Comentar no Mundo Social →
            </button>
          </div>
        </div>

        <section class="rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden shadow-xl">
          <div class="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2.5">
              <h2 class="text-base sm:text-lg font-bold text-white">${escapeText(game.title)}</h2>
              ${renderStatusBadge(game.status)}
              <span class="text-xs text-slate-400 font-mono">${escapeText(game.version || 'v0.1')}</span>
            </div>
            ${
              embedSrc
                ? `<button type="button" data-action="fullscreen-game" class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition">
                     Tela cheia ⛶
                   </button>`
                : ''
            }
          </div>

          ${
            embedSrc
              ? `<div id="elolume-game-stage-frame" class="w-full aspect-video bg-black">
                   <iframe
                     src="${escapeText(embedSrc)}"
                     title="${escapeText(game.title)}"
                     class="w-full h-full border-0"
                     allow="fullscreen; gamepad; autoplay"
                     allowfullscreen
                   ></iframe>
                 </div>`
              : `<div class="p-8 sm:p-12 text-center space-y-4 bg-gradient-to-br from-slate-900 via-indigo-950/80 to-slate-950">
                   <div class="w-14 h-14 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center mx-auto">
                     <svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4"/><circle cx="15.5" cy="11" r="1"/><circle cx="17.5" cy="13" r="1"/></svg>
                   </div>
                   <div class="space-y-1.5 max-w-lg mx-auto">
                     <h3 class="text-lg font-bold text-white">Palco nativo pronto para receber a build</h3>
                     <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
                       Este jogo ainda não tem um link WebGL/HTML5 conectado. Quando você exportar sua build (Three.js, Godot, Unity WebGL ou HTML5), basta colar a URL no botão abaixo para jogar direto aqui em tela cheia.
                     </p>
                   </div>
                   <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                     ${
                       editable
                         ? `<button type="button" data-action="edit-game" data-game-id="${escapeText(game.id)}" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-sm">
                              Conectar link jogável (WebGL / HTML5)
                            </button>`
                         : ''
                     }
                     ${
                       extSrc
                         ? `<a href="${escapeText(extSrc)}" target="_blank" rel="noopener noreferrer" class="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition">
                              Abrir página externa ↗
                            </a>`
                         : ''
                     }
                   </div>
                 </div>`
          }
        </section>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div class="lg:col-span-2 rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-sm">
            <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span class="font-semibold text-indigo-700">${escapeText(game.category || 'Aventura & História')}</span>
              <span>·</span>
              <span>Por ${escapeText(game.author_name || 'EloLume Studios')}</span>
            </div>
            ${game.tagline ? `<p class="text-sm font-semibold text-slate-800">${escapeText(game.tagline)}</p>` : ''}
            <p class="text-sm text-slate-600 leading-relaxed whitespace-pre-line">${escapeText(game.description || 'Sem descrição detalhada ainda.')}</p>
            ${
              game.controls_hint
                ? `<div class="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-700">
                     <strong class="text-slate-900">Controles:</strong> ${escapeText(game.controls_hint)}
                   </div>`
                : ''
            }
          </div>

          <div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-sm">
            <h3 class="text-sm font-bold text-slate-900">Diário / Anotações de Jogo</h3>
            <p class="text-xs text-slate-500">Salve ideias, bugs para ajustar ou seu progresso pessoal neste título.</p>
            <textarea
              id="game-session-notes"
              rows="5"
              placeholder="Escreva suas anotações sobre este jogo..."
              class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-400"
            >${escapeText(state.sessionNoteDraft)}</textarea>
            <button
              type="button"
              data-action="save-session-note"
              ${state.savingNote ? 'disabled' : ''}
              class="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition"
            >
              ${state.savingNote ? 'Salvando...' : 'Salvar anotações na nuvem'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderCatalogView() {
    const q = state.search.trim().toLowerCase();
    const filtered = state.games.filter((g) => {
      const catOk = state.category === 'Todos' || g.category === state.category;
      const qOk =
        !q ||
        String(g.title || '').toLowerCase().includes(q) ||
        String(g.tagline || '').toLowerCase().includes(q) ||
        String(g.description || '').toLowerCase().includes(q);
      return catOk && qOk;
    });

    const featuredGame = state.games.find((g) => g.featured) || state.games[0] || null;

    return `
      <div class="space-y-6">
        <header class="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
          <div class="space-y-1.5">
            <div class="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-[11px] font-semibold text-indigo-200">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              EloLume Studios & Jogos Interativos
            </div>
            <h1 class="text-xl sm:text-2xl font-serif font-bold tracking-tight">Mundo Jogos</h1>
            <p class="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Experiências interativas, simulações e jogos originais rodando direto dentro da EloLume.
            </p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button type="button" data-action="open-new-game" class="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm transition shadow-sm">
              + Cadastrar jogo
            </button>
          </div>
        </header>

        ${
          featuredGame && state.category === 'Todos' && !q
            ? `<section class="rounded-2xl bg-white border border-indigo-200/80 overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12">
                 <div class="lg:col-span-5 bg-gradient-to-br from-slate-900 via-indigo-950 to-amber-950/70 p-6 flex flex-col justify-between min-h-[210px] text-white relative">
                   <div class="flex items-center justify-between gap-2">
                     <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15">
                       <span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                       Destaque Oficial
                     </span>
                     <span class="text-xs font-mono text-indigo-200">${escapeText(featuredGame.version || 'v0.1')}</span>
                   </div>
                   <div class="mt-6 space-y-1">
                     <p class="text-[11px] uppercase tracking-wider text-amber-300 font-bold">${escapeText(featuredGame.category || 'Aventura & História')}</p>
                     <h2 class="text-2xl font-serif font-bold">${escapeText(featuredGame.title)}</h2>
                   </div>
                 </div>
                 <div class="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                   <div class="space-y-2">
                     <div class="flex flex-wrap items-center gap-2">
                       ${renderStatusBadge(featuredGame.status)}
                       <span class="text-xs text-slate-500">Por ${escapeText(featuredGame.author_name || 'EloLume Studios')}</span>
                     </div>
                     <p class="text-sm font-semibold text-slate-900">${escapeText(featuredGame.tagline || '')}</p>
                     <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${escapeText(featuredGame.description || '')}</p>
                   </div>
                   <div class="flex flex-wrap items-center gap-2.5">
                     <button type="button" data-action="open-game" data-game-id="${escapeText(featuredGame.id)}" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-sm">
                       ${featuredGame.embed_url ? '▶ Jogar agora' : 'Abrir página do jogo →'}
                     </button>
                     ${
                       canEditGame(featuredGame)
                         ? `<button type="button" data-action="edit-game" data-game-id="${escapeText(featuredGame.id)}" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition">
                              Configurar build / link
                            </button>`
                         : ''
                     }
                   </div>
                 </div>
               </section>`
            : ''
        }

        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            ${GAME_CATEGORIES.map(
              (cat) => `
                <button type="button" data-action="filter-cat" data-category="${escapeText(cat)}" class="px-3.5 py-1.5 rounded-full text-xs border transition ${
                  state.category === cat
                    ? 'bg-indigo-600 text-white border-indigo-600 font-semibold shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-800'
                }">
                  ${escapeText(cat)}
                </button>
              `
            ).join('')}
          </div>
          <input
            type="text"
            id="games-search-input"
            value="${escapeText(state.search)}"
            placeholder="Buscar jogo..."
            class="w-full sm:w-60 px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-indigo-400"
          />
        </div>

        ${
          state.loading
            ? `<div class="text-center py-12 text-slate-500 text-sm">Carregando Mundo Jogos...</div>`
            : filtered.length
            ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                 ${filtered
                   .map((g) => {
                     const isFav = Boolean(state.sessionsByGame[g.id]?.is_favorite);
                     const cover = safeHttpUrl(g.cover_url);
                     return `
                       <article class="rounded-2xl bg-white border border-slate-200 overflow-hidden flex flex-col shadow-sm hover:border-indigo-300 hover:shadow-md transition">
                         <div data-action="open-game" data-game-id="${escapeText(g.id)}" class="h-36 cursor-pointer relative ${
                           cover ? 'bg-slate-900' : 'bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-800'
                         } flex items-end p-4">
                           ${cover ? `<img src="${escapeText(cover)}" alt="${escapeText(g.title)}" class="absolute inset-0 w-full h-full object-cover opacity-80" />` : ''}
                           <div class="relative z-10 flex items-center justify-between w-full gap-2">
                             <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-black/60 text-amber-300 backdrop-blur-sm">${escapeText(g.category || 'Jogo')}</span>
                             <span class="text-[11px] font-mono px-2 py-0.5 rounded-md bg-black/60 text-white backdrop-blur-sm">${escapeText(g.version || 'v0.1')}</span>
                           </div>
                         </div>
                         <div class="p-4 flex-1 flex flex-col gap-2">
                           <div class="flex items-start justify-between gap-2">
                             <h3 class="text-base font-bold text-slate-900 leading-snug">
                               <button type="button" data-action="open-game" data-game-id="${escapeText(g.id)}" class="text-left hover:text-indigo-700 transition">${escapeText(g.title)}</button>
                             </h3>
                             <button type="button" data-action="toggle-fav" data-game-id="${escapeText(g.id)}" title="Favoritar" class="text-sm ${isFav ? 'text-amber-500' : 'text-slate-300 hover:text-amber-500'}">
                               ${isFav ? '★' : '☆'}
                             </button>
                           </div>
                           <div>${renderStatusBadge(g.status)}</div>
                           <p class="text-xs text-slate-600 line-clamp-2">${escapeText(g.tagline || g.description || '')}</p>
                           <div class="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                             <span class="text-[11px] text-slate-500 truncate">${escapeText(g.author_name || 'EloLume Studios')}</span>
                             <button type="button" data-action="open-game" data-game-id="${escapeText(g.id)}" class="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-semibold transition">
                               ${g.embed_url ? '▶ Jogar' : 'Abrir'}
                             </button>
                           </div>
                         </div>
                       </article>
                     `;
                   })
                   .join('')}
               </div>`
            : `<div class="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-2 shadow-sm">
                 <p class="text-sm font-semibold text-slate-800">Nenhum jogo encontrado nesse filtro.</p>
                 <button type="button" data-action="filter-cat" data-category="Todos" class="text-xs text-indigo-600 font-semibold hover:underline">Ver todos os jogos</button>
               </div>`
        }
      </div>
    `;
  }

  function renderGameModal() {
    if (!state.modalOpen) return '';
    const f = state.form;
    return `
      <div data-action="close-modal" class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div data-action="noop-modal" class="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
          <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 class="text-base font-bold text-slate-900">${state.editingGameId ? 'Editar / Configurar build do jogo' : 'Cadastrar jogo na EloLume'}</h3>
            <button type="button" data-action="close-modal" class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center">✕</button>
          </div>

          <div class="p-5 overflow-y-auto space-y-3.5 text-xs">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div class="sm:col-span-2 space-y-1">
                <label class="font-semibold text-slate-700">Título do jogo *</label>
                <input data-game-field="title" value="${escapeText(f.title)}" placeholder="Ex.: Logos Canon" class="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-400" />
              </div>
              <div class="space-y-1">
                <label class="font-semibold text-slate-700">Versão</label>
                <input data-game-field="version" value="${escapeText(f.version)}" placeholder="v0.1" class="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-400" />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="space-y-1">
                <label class="font-semibold text-slate-700">Categoria</label>
                <select data-game-field="category" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                  ${GAME_CATEGORIES.filter((c) => c !== 'Todos')
                    .map((c) => `<option value="${escapeText(c)}" ${f.category === c ? 'selected' : ''}>${escapeText(c)}</option>`)
                    .join('')}
                </select>
              </div>
              <div class="space-y-1">
                <label class="font-semibold text-slate-700">Status</label>
                <select data-game-field="status" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white">
                  <option value="in_development" ${f.status === 'in_development' ? 'selected' : ''}>Em Desenvolvimento</option>
                  <option value="beta" ${f.status === 'beta' ? 'selected' : ''}>Beta Aberto</option>
                  <option value="playable" ${f.status === 'playable' ? 'selected' : ''}>Jogável</option>
                </select>
              </div>
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-slate-700">Frase de impacto (Tagline)</label>
              <input data-game-field="tagline" value="${escapeText(f.tagline)}" placeholder="Uma linha curta sobre a experiência..." class="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-400" />
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-slate-700">Descrição</label>
              <textarea data-game-field="description" rows="3" placeholder="Conte sobre o mundo, mecânicas e objetivo do jogo..." class="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-400">${escapeText(f.description)}</textarea>
            </div>

            <div class="space-y-1">
              <label class="font-semibold text-slate-700">Link jogável (HTML5 / WebGL / Three.js / Godot / Unity)</label>
              <input data-game-field="embed_url" value="${escapeText(f.embed_url)}" placeholder="https://... ou /games/logos-canon/index.html" class="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-400" />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="space-y-1">
                <label class="font-semibold text-slate-700">URL da capa (opcional)</label>
                <input data-game-field="cover_url" value="${escapeText(f.cover_url)}" placeholder="https://..." class="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-400" />
              </div>
              <div class="space-y-1">
                <label class="font-semibold text-slate-700">Controles</label>
                <input data-game-field="controls_hint" value="${escapeText(f.controls_hint)}" placeholder="WASD · Mouse · Espaço" class="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-400" />
              </div>
            </div>

            <label class="inline-flex items-center gap-2 pt-1 cursor-pointer">
              <input type="checkbox" data-game-field="featured" ${f.featured ? 'checked' : ''} class="rounded border-slate-300" />
              <span class="font-semibold text-slate-700">Fixar como Destaque Oficial no topo</span>
            </label>
          </div>

          <div class="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
            <button type="button" data-action="close-modal" class="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70">Cancelar</button>
            <button type="button" data-action="submit-game" ${state.savingGame ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition">
              ${state.savingGame ? 'Salvando...' : 'Salvar jogo'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    stageElement.innerHTML = `
      <div class="w-full max-w-[1320px] mx-auto px-4 sm:px-6 py-5">
        ${state.activeGame ? renderGamePlayerView(state.activeGame) : renderCatalogView()}
      </div>
      ${renderGameModal()}
    `;
  }

  stageElement.addEventListener(
    'click',
    async (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;

      if (action === 'noop-modal') {
        e.stopPropagation();
        return;
      }
      if (action === 'open-new-game') {
        openModal(null);
        return;
      }
      if (action === 'edit-game') {
        const g = state.games.find((x) => x.id === btn.dataset.gameId) || state.activeGame;
        if (g) openModal(g);
        return;
      }
      if (action === 'close-modal') {
        state.modalOpen = false;
        render();
        return;
      }
      if (action === 'submit-game') {
        await saveGameForm();
        return;
      }
      if (action === 'filter-cat') {
        state.category = btn.dataset.category || 'Todos';
        render();
        return;
      }
      if (action === 'open-game') {
        const g = state.games.find((x) => x.id === btn.dataset.gameId);
        if (g) {
          state.activeGame = g;
          state.sessionNoteDraft = state.sessionsByGame[g.id]?.notes || '';
          render();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      if (action === 'close-game') {
        state.activeGame = null;
        render();
        return;
      }
      if (action === 'toggle-fav') {
        await toggleFavorite(btn.dataset.gameId);
        return;
      }
      if (action === 'save-session-note') {
        await saveSessionNote();
        return;
      }
      if (action === 'fullscreen-game') {
        const frameWrap = stageElement.querySelector('#elolume-game-stage-frame');
        if (frameWrap?.requestFullscreen) {
          frameWrap.requestFullscreen().catch(() => {});
        }
        return;
      }
      if (action === 'share-game-social' && state.activeGame) {
        const params = new URLSearchParams({
          type: 'projeto',
          world: 'jogos',
          refTitle: state.activeGame.title,
          refUrl: '/jogos',
        });
        navigate(`/social?${params.toString()}`);
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'input',
    (e) => {
      if (e.target.id === 'games-search-input') {
        state.search = e.target.value;
        render();
        const nextEl = stageElement.querySelector('#games-search-input');
        if (nextEl) {
          nextEl.focus();
          nextEl.setSelectionRange(nextEl.value.length, nextEl.value.length);
        }
        return;
      }
      if (e.target.id === 'game-session-notes') {
        state.sessionNoteDraft = e.target.value;
        return;
      }
      const field = e.target.dataset?.gameField;
      if (field && field in state.form) {
        state.form[field] = e.target.type === 'checkbox' ? Boolean(e.target.checked) : e.target.value;
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'change',
    (e) => {
      const field = e.target.dataset?.gameField;
      if (field && field in state.form) {
        state.form[field] = e.target.type === 'checkbox' ? Boolean(e.target.checked) : e.target.value;
      }
    },
    { signal }
  );

  const unsubscribe =
    typeof store?.subscribe === 'function'
      ? store.subscribe(() => {
          const prevId = state.user?.id;
          syncUser();
          if (state.user?.id !== prevId) {
            loadGames();
          }
        })
      : null;

  await loadGames();

  return () => {
    controller.abort();
    if (typeof unsubscribe === 'function') unsubscribe();
  };
}
