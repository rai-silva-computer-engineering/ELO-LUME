import { marked } from 'marked';
import { elolumeConfirm } from '../components/dialogModal.js';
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

const GENDER_OPTIONS = ['Masculino', 'Feminino'];
const MARITAL_OPTIONS = ['Solteiro(a)', 'Namorando', 'Noivo(a)', 'Casado(a)'];
const RELIGION_OPTIONS = [
  'Sem religião',
  'Católico',
  'Adventista',
  'Batista',
  'Presbiteriano',
  'Messiânico',
  'Mórmon',
  'Outros',
];

function formatDate(iso) {
  try {
    const d = new Date(iso);
    const diffMs = Date.now() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'agora';
    if (diffMin < 60) return `há ${diffMin} min`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `há ${diffH} h`;
    return d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  } catch {
    return '';
  }
}

function getInitials(name) {
  const parts = String(name || 'EL').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function renderMarkdownSafe(text) {
  const rawHtml = marked.parse(String(text || ''), { breaks: true, gfm: true });
  return DOMPurify.sanitize(rawHtml);
}

function sanitizeInternalOrHttpUrl(raw) {
  const s = String(raw || '').trim();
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

function readLocalSet(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function writeLocalSet(key, setObj) {
  try {
    localStorage.setItem(key, JSON.stringify([...setObj]));
  } catch {}
}

function normalizeStr(val) {
  return String(val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function computeAffinityMatches(myProfile, otherMember) {
  if (!myProfile || !otherMember) return [];
  if (!myProfile.allow_affinity_matching || !otherMember.allow_affinity_matching) return [];
  const reasons = [];
  if (myProfile.religion && otherMember.religion && normalizeStr(myProfile.religion) === normalizeStr(otherMember.religion)) {
    reasons.push(`Mesma denominação (${otherMember.religion})`);
  }
  if (myProfile.city_state && otherMember.city_state) {
    const myCity = normalizeStr(myProfile.city_state).split('-')[0].trim();
    const otherCity = normalizeStr(otherMember.city_state).split('-')[0].trim();
    if (myCity && otherCity && (myCity === otherCity || normalizeStr(myProfile.city_state) === normalizeStr(otherMember.city_state))) {
      reasons.push(`Mesma região (${otherMember.city_state})`);
    }
  }
  if (myProfile.author_area && otherMember.author_area && normalizeStr(myProfile.author_area) === normalizeStr(otherMember.author_area)) {
    reasons.push(`Mesma área (${otherMember.author_area})`);
  }
  if (
    myProfile.marital_status &&
    otherMember.marital_status &&
    normalizeStr(myProfile.marital_status) === normalizeStr(otherMember.marital_status)
  ) {
    reasons.push(otherMember.marital_status);
  }
  return reasons;
}

function readInitialQueryDraft() {
  try {
    const params = new URLSearchParams(window.location.search);
    const type = params.get('type');
    const world = params.get('world');
    const niche = params.get('niche');
    const refType = params.get('refType');
    const refId = params.get('refId');
    const refTitle = params.get('refTitle');
    const refSubtitle = params.get('refSubtitle');
    const refUrl = params.get('refUrl');
    const mention = params.get('mention');
    const tab = params.get('tab');
    const dmWith = params.get('dmWith');
    const dmName = params.get('dmName');
    const focusPostId = params.get('post');

    const hasPrefill = Boolean(refTitle || mention || (type && POST_TYPE_MAP[type]));
    return {
      hasPrefill,
      tab: ['feed', 'following', 'discover', 'saved', 'dm'].includes(tab) ? tab : 'feed',
      dmWith: dmWith || '',
      dmName: dmName || '',
      focusPostId: focusPostId || '',
      postType: type && POST_TYPE_MAP[type] ? type : 'livre',
      world: world && WORLD_LABELS[world] ? world : 'social',
      niche: niche && NICHE_LABELS[niche] ? niche : 'geral',
      mention: mention || '',
      ref: refTitle
        ? {
            type: refType || 'link',
            id: refId || '',
            title: refTitle,
            subtitle: refSubtitle || '',
            url: sanitizeInternalOrHttpUrl(refUrl),
          }
        : null,
      draftText: mention
        ? `@${mention} Travei aqui em "${refTitle || 'este conteúdo'}"${refSubtitle ? ` (${refSubtitle})` : ''}: `
        : refTitle
        ? `Sobre "${refTitle}"${refSubtitle ? ` (${refSubtitle})` : ''}: `
        : '',
    };
  } catch {
    return {
      hasPrefill: false,
      tab: 'feed',
      dmWith: '',
      dmName: '',
      focusPostId: '',
      postType: 'livre',
      world: 'social',
      niche: 'geral',
      mention: '',
      ref: null,
      draftText: '',
    };
  }
}

export async function mount(container, { store, services }) {
  const db = services.db;
  const controller = new AbortController();
  const { signal } = controller;
  const initialDraft = readInitialQueryDraft();

  const currentUser = store.getState().user;
  const savedKey = (uid) => `elolume_social_saved_${uid || 'anon'}`;
  const hiddenKey = (uid) => `elolume_social_hidden_${uid || 'anon'}`;

  const state = {
    activeTab: initialDraft.tab, // 'feed' | 'following' | 'discover' | 'saved' | 'dm'
    posts: [],
    loading: true,
    submitting: false,
    // Filtros do feed
    searchQuery: '',
    worldFilter: 'todos',
    typeFilter: 'todos',
    nicheFilter: 'todos',
    showMoreFilters: false,
    // Compositor
    composerExpanded: Boolean(initialDraft.draftText || initialDraft.ref),
    draftType: initialDraft.postType,
    draftWorld: initialDraft.world,
    draftNiche: initialDraft.niche,
    draftText: initialDraft.draftText,
    draftRef: initialDraft.ref,
    draftMention: initialDraft.mention,
    draftPhotoFile: null,
    draftPhotoPreview: '',
    // Edição de post
    editingPostId: null,
    editingPostText: '',
    savingEdit: false,
    // Salvos / Ocultos (local)
    savedPostIds: readLocalSet(savedKey(currentUser?.id)),
    hiddenPostIds: readLocalSet(hiddenKey(currentUser?.id)),
    // Comentários & IA
    expandedCommentsPostId: initialDraft.focusPostId || null,
    commentsByPost: {},
    loadingCommentsPostId: null,
    commentDraftByPost: {},
    aiHintByPost: {},
    aiLoadingPostId: null,
    // Lightbox
    lightboxUrl: '',
    // Rede de Seguidores & Diretório de Pessoas (LGPD)
    followingIds: new Set(),
    togglingFollowId: null,
    members: [],
    loadingMembers: false,
    discoverSearch: '',
    discoverReligion: '',
    discoverMarital: '',
    discoverGender: '',
    discoverCity: '',
    discoverOnlyMatches: false,
    // Modal de Perfil Público
    publicMemberModal: null, // { loading, memberId, summary }
    // Mensagens Privadas (DM)
    dmMessages: [],
    dmLoading: false,
    dmSending: false,
    dmSelectedPeer: initialDraft.dmWith
      ? { id: initialDraft.dmWith, full_name: initialDraft.dmName || 'Membro EloLume', avatar_url: '' }
      : null,
    dmDraft: '',
    dmSearchQuery: '',
    dmSearchResults: [],
    dmSearching: false,
  };

  let dmPollTimer = null;

  function clearPhotoPreview() {
    if (state.draftPhotoPreview && state.draftPhotoPreview.startsWith('blob:')) {
      URL.revokeObjectURL(state.draftPhotoPreview);
    }
    state.draftPhotoFile = null;
    state.draftPhotoPreview = '';
  }

  function getMyProfile() {
    const s = store.getState();
    const p = s.profile || {};
    const u = s.user || {};
    return {
      ...p,
      full_name: p.full_name || u.user_metadata?.full_name || u.email?.split('@')[0] || 'Membro EloLume',
      gender: p.gender ?? u.user_metadata?.gender ?? null,
      city_state: p.city_state ?? u.user_metadata?.city_state ?? null,
      marital_status: p.marital_status ?? u.user_metadata?.marital_status ?? null,
      religion: p.religion ?? u.user_metadata?.religion ?? null,
      allow_affinity_matching: Boolean(p.allow_affinity_matching ?? u.user_metadata?.allow_affinity_matching ?? false),
    };
  }

  async function loadFeed() {
    const user = store.getState().user;
    if (!user) {
      state.posts = [];
      state.loading = false;
      render();
      return;
    }
    state.loading = true;
    render();
    try {
      const data = await db.listPosts({ limit: 60 });
      if (signal.aborted) return;
      state.posts = Array.isArray(data) ? data : [];
      if (initialDraft.focusPostId && state.posts.some((p) => p.id === initialDraft.focusPostId)) {
        loadCommentsForPost(initialDraft.focusPostId);
      }
    } catch (err) {
      if (!signal.aborted) {
        showToast(err?.message || 'Erro ao carregar o Mundo Social.', 'error');
      }
    } finally {
      if (!signal.aborted) {
        state.loading = false;
        render();
      }
    }
  }

  async function loadNetworkData() {
    const user = store.getState().user;
    if (!user) {
      state.followingIds = new Set();
      state.members = [];
      return;
    }
    state.loadingMembers = true;
    try {
      const [followList, membersList] = await Promise.all([
        typeof db.listMyFollowingIds === 'function' ? db.listMyFollowingIds(user.id).catch(() => []) : [],
        typeof db.listCommunityMembers === 'function'
          ? db.listCommunityMembers({ excludeUserId: user.id, limit: 80 }).catch(() => [])
          : typeof db.searchProfiles === 'function'
          ? db.searchProfiles('', user.id, 40).catch(() => [])
          : [],
      ]);
      if (signal.aborted) return;
      state.followingIds = new Set(Array.isArray(followList) ? followList : []);
      state.members = Array.isArray(membersList) ? membersList : [];
    } catch {
      // Silencioso para não interromper o feed
    } finally {
      if (!signal.aborted) {
        state.loadingMembers = false;
        render();
      }
    }
  }

  async function openPublicProfile(memberId) {
    const user = store.getState().user;
    if (!user) {
      openAuthModal('signup');
      return;
    }
    if (!memberId) return;
    if (memberId === user.id) {
      navigate('/perfil');
      return;
    }
    state.publicMemberModal = { loading: true, memberId, summary: null };
    render();
    try {
      const summary =
        typeof db.getPublicMemberSummary === 'function'
          ? await db.getPublicMemberSummary(memberId)
          : null;
      if (signal.aborted) return;
      state.publicMemberModal = { loading: false, memberId, summary };
      render();
    } catch (err) {
      if (!signal.aborted) {
        state.publicMemberModal = null;
        showToast(err?.message || 'Não foi possível abrir o perfil deste membro.', 'error');
        render();
      }
    }
  }

  async function handleToggleFollow(targetUserId) {
    const user = store.getState().user;
    if (!user) {
      openAuthModal('signup');
      return;
    }
    if (!targetUserId || targetUserId === user.id || state.togglingFollowId) return;
    state.togglingFollowId = targetUserId;
    render();
    try {
      const myName = getMyProfile().full_name || 'Alguém';
      const nowFollowing = await db.toggleFollow({
        followerId: user.id,
        followingId: targetUserId,
        followerName: myName,
      });
      if (nowFollowing) {
        state.followingIds.add(targetUserId);
        showToast('Agora você está seguindo este membro!', 'success');
      } else {
        state.followingIds.delete(targetUserId);
        showToast('Você deixou de seguir este membro.', 'info');
      }
      if (state.publicMemberModal?.summary && state.publicMemberModal.memberId === targetUserId) {
        state.publicMemberModal.summary.followersCount = Math.max(
          0,
          (state.publicMemberModal.summary.followersCount || 0) + (nowFollowing ? 1 : -1)
        );
      }
    } catch (err) {
      showToast(err?.message || 'Não foi possível atualizar o seguir.', 'error');
    } finally {
      state.togglingFollowId = null;
      render();
    }
  }

  async function loadDirectMessages({ silent = false } = {}) {
    const user = store.getState().user;
    if (!user || typeof db.listDirectMessages !== 'function') {
      state.dmMessages = [];
      state.dmLoading = false;
      return;
    }
    if (!silent) {
      state.dmLoading = true;
      render();
    }
    try {
      const msgs = await db.listDirectMessages(user.id, 300);
      if (signal.aborted) return;
      state.dmMessages = Array.isArray(msgs) ? msgs : [];

      if (state.dmSelectedPeer?.id) {
        const peerMsgs = state.dmMessages.filter(
          (m) => m.sender_id === state.dmSelectedPeer.id && m.receiver_id === user.id && !m.read_at
        );
        if (peerMsgs.length > 0 && state.activeTab === 'dm') {
          await db.markConversationRead({ userId: user.id, peerId: state.dmSelectedPeer.id }).catch(() => {});
          state.dmMessages = state.dmMessages.map((m) =>
            m.sender_id === state.dmSelectedPeer.id && m.receiver_id === user.id && !m.read_at
              ? { ...m, read_at: new Date().toISOString() }
              : m
          );
        }
      }
    } catch (err) {
      if (!silent && !signal.aborted) {
        showToast(err?.message || 'Não foi possível carregar as mensagens privadas.', 'error');
      }
    } finally {
      if (!signal.aborted) {
        state.dmLoading = false;
        render();
      }
    }
  }

  function getUnreadDmCount(user) {
    if (!user) return 0;
    return state.dmMessages.filter((m) => m.receiver_id === user.id && !m.read_at).length;
  }

  function buildConversationList(user) {
    if (!user) return [];
    const map = new Map();
    for (const msg of state.dmMessages) {
      const isMine = msg.sender_id === user.id;
      const peerId = isMine ? msg.receiver_id : msg.sender_id;
      if (!peerId) continue;
      const peerObj = isMine ? msg.receiver : msg.sender;
      const prev = map.get(peerId) || {
        peer: {
          id: peerId,
          full_name: peerObj?.full_name || 'Membro EloLume',
          avatar_url: peerObj?.avatar_url || '',
        },
        lastMessage: msg,
        unreadCount: 0,
      };
      if (peerObj?.full_name) prev.peer.full_name = peerObj.full_name;
      if (peerObj?.avatar_url) prev.peer.avatar_url = peerObj.avatar_url;
      prev.lastMessage = msg;
      if (!isMine && !msg.read_at) {
        prev.unreadCount += 1;
      }
      map.set(peerId, prev);
    }
    return [...map.values()].sort(
      (a, b) => new Date(b.lastMessage.created_at).getTime() - new Date(a.lastMessage.created_at).getTime()
    );
  }

  async function openDirectChatWith(peer) {
    const user = store.getState().user;
    if (!user) {
      openAuthModal('signup');
      return;
    }
    if (!peer?.id || peer.id === user.id) return;
    state.publicMemberModal = null;
    state.activeTab = 'dm';
    state.dmSelectedPeer = {
      id: peer.id,
      full_name: peer.full_name || 'Membro EloLume',
      avatar_url: peer.avatar_url || '',
    };
    render();
    if (typeof db.markConversationRead === 'function') {
      await db.markConversationRead({ userId: user.id, peerId: peer.id }).catch(() => {});
      state.dmMessages = state.dmMessages.map((m) =>
        m.sender_id === peer.id && m.receiver_id === user.id && !m.read_at
          ? { ...m, read_at: new Date().toISOString() }
          : m
      );
      render();
    }
    const threadEl = container.querySelector('#dm-messages-scroll');
    if (threadEl) threadEl.scrollTop = threadEl.scrollHeight;
  }

  async function loadCommentsForPost(postId) {
    if (!postId) return;
    state.loadingCommentsPostId = postId;
    render();
    try {
      const comments = await db.listPostComments(postId);
      if (signal.aborted) return;
      state.commentsByPost[postId] = Array.isArray(comments) ? comments : [];
    } catch (err) {
      if (!signal.aborted) {
        showToast(err?.message || 'Erro ao carregar comentários.', 'error');
      }
    } finally {
      if (!signal.aborted) {
        state.loadingCommentsPostId = null;
        render();
      }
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
    const q = normalizeStr(state.searchQuery);
    return state.posts.filter((p) => {
      if (state.hiddenPostIds.has(p.id)) return false;
      if (state.activeTab === 'following' && !state.followingIds.has(p.author_id)) return false;
      if (state.activeTab === 'saved' && !state.savedPostIds.has(p.id)) return false;

      const worldKey = p.world || p.world_slug || 'social';
      if (state.worldFilter !== 'todos' && worldKey !== state.worldFilter) return false;
      const typeKey = p.post_type || 'livre';
      if (state.typeFilter !== 'todos' && typeKey !== state.typeFilter) return false;
      const nicheKey = p.niche || 'geral';
      if (state.nicheFilter !== 'todos' && nicheKey !== state.nicheFilter) return false;

      if (q) {
        const hay = normalizeStr(
          `${p.content || p.body || ''} ${p.author?.full_name || ''} ${p.mentioned_author_name || ''} ${p.ref_title || ''} ${NICHE_LABELS[nicheKey] || ''}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function getFilteredMembers() {
    const myProfile = getMyProfile();
    const q = normalizeStr(state.discoverSearch);
    const cityQ = normalizeStr(state.discoverCity);

    const enriched = state.members.map((m) => {
      const reasons = computeAffinityMatches(myProfile, m);
      return { ...m, _matchReasons: reasons, _matchScore: reasons.length };
    });

    const filtered = enriched.filter((m) => {
      if (state.discoverOnlyMatches && m._matchScore === 0) return false;
      if (state.discoverReligion) {
        if (!m.allow_affinity_matching || normalizeStr(m.religion) !== normalizeStr(state.discoverReligion)) return false;
      }
      if (state.discoverMarital) {
        if (!m.allow_affinity_matching || normalizeStr(m.marital_status) !== normalizeStr(state.discoverMarital)) return false;
      }
      if (state.discoverGender) {
        if (!m.allow_affinity_matching || normalizeStr(m.gender) !== normalizeStr(state.discoverGender)) return false;
      }
      if (cityQ) {
        if (!m.allow_affinity_matching || !normalizeStr(m.city_state).includes(cityQ)) return false;
      }
      if (q) {
        const hay = normalizeStr(
          `${m.full_name || ''} ${m.bio || ''} ${m.author_area || ''} ${m.allow_affinity_matching ? `${m.city_state || ''} ${m.religion || ''}` : ''}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (b._matchScore !== a._matchScore) return b._matchScore - a._matchScore;
      const aOpt = a.allow_affinity_matching ? 1 : 0;
      const bOpt = b.allow_affinity_matching ? 1 : 0;
      if (bOpt !== aOpt) return bOpt - aOpt;
      return String(a.full_name || '').localeCompare(String(b.full_name || ''), 'pt-BR');
    });
  }

  function renderConnectedCard(post) {
    if (!post.ref_title) return '';
    const refUrl = sanitizeInternalOrHttpUrl(post.ref_url);
    const refBadge =
      post.ref_type === 'book'
        ? '📚 Livro na Biblioteca Viva'
        : post.ref_type === 'project'
        ? '⚡ Projeto no Raio-X Vivo'
        : post.ref_type === 'challenge'
        ? '🏆 Desafio do Mundo Tecnologia'
        : '🔗 Conteúdo vinculado';

    return `
      <div class="rounded-xl bg-[#F5F3FF]/80 border border-violet-200/80 p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div class="min-w-0">
          <p class="text-[10px] font-bold uppercase tracking-wider text-violet-700">${refBadge}</p>
          <p class="text-xs font-bold text-slate-900 truncate">${escapeText(post.ref_title)}</p>
          ${
            post.ref_subtitle
              ? `<p class="text-[11px] text-slate-500 truncate">${escapeText(post.ref_subtitle)}</p>`
              : ''
          }
        </div>
        ${
          refUrl
            ? `<button
                type="button"
                data-open-ref-url="${escapeText(refUrl)}"
                class="px-3 py-1.5 rounded-lg bg-white hover:bg-violet-600 hover:text-white border border-violet-200 text-violet-700 text-[11px] font-semibold transition cursor-pointer shrink-0"
              >Abrir →</button>`
            : ''
        }
      </div>
    `;
  }

  function renderCommentsSection(post, user) {
    const isExpanded = state.expandedCommentsPostId === post.id;
    if (!isExpanded) return '';

    const comments = state.commentsByPost[post.id] || [];
    const loadingThis = state.loadingCommentsPostId === post.id;
    const isPostAuthor = user && post.author_id === user.id;
    const isDoubt = post.post_type === 'duvida';
    const aiHint = state.aiHintByPost[post.id];
    const aiLoading = state.aiLoadingPostId === post.id;

    return `
      <div class="pt-3 border-t border-slate-100 space-y-3">
        ${
          isDoubt
            ? `
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-[11px] font-semibold text-slate-500">Respostas da comunidade</span>
            <button
              type="button"
              data-ask-lume-post="${escapeText(post.id)}"
              ${aiLoading ? 'disabled' : ''}
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-[11px] font-semibold transition cursor-pointer disabled:opacity-60"
            >
              ${aiLoading ? '⏳ LumeAI pensando...' : '✨ Pedir pista à LumeAI'}
            </button>
          </div>
        `
            : ''
        }

        ${
          aiHint
            ? `
          <div class="rounded-xl bg-amber-50/80 border border-amber-200 p-3.5 space-y-1.5">
            <p class="text-[11px] font-bold text-amber-900">✨ Pista da LumeAI</p>
            <div class="text-xs text-slate-800 leading-relaxed prose prose-sm max-w-none">${renderMarkdownSafe(aiHint)}</div>
          </div>
        `
            : ''
        }

        ${
          loadingThis
            ? `<p class="text-xs text-slate-400 py-2">Carregando respostas...</p>`
            : comments.length === 0
            ? `<p class="text-xs text-slate-400 py-1">Nenhuma resposta ainda. Seja o primeiro a contribuir!</p>`
            : `
          <div class="space-y-2.5">
            ${comments
              .map((c) => {
                const cAuthor = c.author?.full_name || 'Membro EloLume';
                const cAvatar = c.author?.avatar_url || '';
                const isMine = user && c.author_id === user.id;
                return `
                  <div class="rounded-xl p-3 border ${
                    c.is_solution
                      ? 'bg-emerald-50/80 border-emerald-300'
                      : 'bg-slate-50 border-slate-200/80'
                  } space-y-1.5">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        data-open-member-profile="${escapeText(c.author_id || '')}"
                        class="flex items-center gap-2 text-left hover:opacity-80 transition cursor-pointer"
                      >
                        ${
                          cAvatar
                            ? `<img src="${escapeText(cAvatar)}" alt="${escapeText(cAuthor)}" class="w-6 h-6 rounded-full object-cover border border-slate-200" />`
                            : `<span class="w-6 h-6 rounded-full bg-violet-100 text-violet-700 text-[10px] font-bold flex items-center justify-center">${escapeText(
                                getInitials(cAuthor)
                              )}</span>`
                        }
                        <span class="text-xs font-bold text-slate-900 hover:text-violet-700">${escapeText(cAuthor)}</span>
                        <span class="text-[11px] text-slate-400">${escapeText(formatDate(c.created_at))}</span>
                        ${
                          c.is_solution
                            ? `<span class="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">✅ Solução que iluminou</span>`
                            : ''
                        }
                      </button>
                      <div class="flex items-center gap-2">
                        ${
                          isPostAuthor && isDoubt
                            ? `<button
                                type="button"
                                data-mark-solution="${escapeText(c.id)}"
                                data-post-id="${escapeText(post.id)}"
                                data-current-solution="${c.is_solution ? '1' : '0'}"
                                class="text-[11px] font-semibold ${
                                  c.is_solution ? 'text-emerald-700 hover:text-slate-600' : 'text-violet-700 hover:text-emerald-700'
                                } cursor-pointer"
                              >${c.is_solution ? 'Desmarcar solução' : '✅ Marcar como solução'}</button>`
                            : ''
                        }
                        ${
                          isMine
                            ? `<button
                                type="button"
                                data-delete-comment="${escapeText(c.id)}"
                                data-post-id="${escapeText(post.id)}"
                                class="text-[11px] text-slate-400 hover:text-rose-600 cursor-pointer"
                              >Excluir</button>`
                            : ''
                        }
                      </div>
                    </div>
                    <p class="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">${escapeText(c.content)}</p>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
        }

        ${
          user
            ? `
          <form data-comment-form="${escapeText(post.id)}" class="flex items-center gap-2 pt-1">
            <input
              type="text"
              name="comment"
              maxlength="800"
              value="${escapeText(state.commentDraftByPost[post.id] || '')}"
              placeholder="Escreva uma resposta para ajudar ou continuar a conversa..."
              class="flex-1 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-500"
            />
            <button
              type="submit"
              class="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition cursor-pointer shrink-0"
            >Responder</button>
          </form>
        `
            : ''
        }
      </div>
    `;
  }

  function renderDiscoverPeopleTab(user) {
    const myProfile = getMyProfile();
    const members = getFilteredMembers();

    return `
      <div class="space-y-4">
        <div class="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 sm:p-5 space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-base font-bold text-slate-900">Descobrir Pessoas na EloLume</h2>
              <p class="text-xs text-slate-500">Conecte-se por área de estudo, cidade ou afinidades — respeitando quem autorizou na LGPD.</p>
            </div>
            <span class="px-2.5 py-1 rounded-full bg-violet-50 border border-violet-200 text-violet-700 text-[11px] font-semibold">
              ${members.length} ${members.length === 1 ? 'membro' : 'membros'}
            </span>
          </div>

          ${
            !myProfile.allow_affinity_matching
              ? `<div class="rounded-xl bg-amber-50/80 border border-amber-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                   <p class="text-xs text-amber-900">
                     <strong>Suas afinidades estão privadas.</strong> Ative no seu Perfil para destacar pessoas com valores parecidos com os seus.
                   </p>
                   <button type="button" data-go-route="/perfil" class="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold transition cursor-pointer shrink-0">
                     Configurar no Perfil →
                   </button>
                 </div>`
              : ''
          }

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              id="discover-search-input"
              value="${escapeText(state.discoverSearch)}"
              placeholder="Buscar por nome, bio ou área..."
              class="w-full rounded-xl bg-slate-50 focus:bg-white border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-violet-500"
            />
            <input
              type="text"
              id="discover-city-input"
              value="${escapeText(state.discoverCity)}"
              placeholder="Filtrar por Cidade / Estado (ex: SP)"
              class="w-full rounded-xl bg-slate-50 focus:bg-white border border-slate-200 px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select id="discover-religion-select" class="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-violet-500">
              <option value="">Todas as denominações</option>
              ${RELIGION_OPTIONS.map((r) => `<option value="${escapeText(r)}" ${state.discoverReligion === r ? 'selected' : ''}>${escapeText(r)}</option>`).join('')}
            </select>
            <select id="discover-marital-select" class="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-violet-500">
              <option value="">Todos os estados civis</option>
              ${MARITAL_OPTIONS.map((m) => `<option value="${escapeText(m)}" ${state.discoverMarital === m ? 'selected' : ''}>${escapeText(m)}</option>`).join('')}
            </select>
            <select id="discover-gender-select" class="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-violet-500">
              <option value="">Todos os gêneros</option>
              ${GENDER_OPTIONS.map((g) => `<option value="${escapeText(g)}" ${state.discoverGender === g ? 'selected' : ''}>${escapeText(g)}</option>`).join('')}
            </select>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <label class="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                id="discover-only-matches"
                ${state.discoverOnlyMatches ? 'checked' : ''}
                class="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
              />
              <span>✨ Mostrar apenas quem tem afinidades em comum comigo</span>
            </label>
            ${
              state.discoverSearch || state.discoverCity || state.discoverReligion || state.discoverMarital || state.discoverGender || state.discoverOnlyMatches
                ? `<button type="button" id="discover-clear-filters" class="text-xs font-semibold text-violet-700 hover:underline cursor-pointer">Limpar filtros</button>`
                : ''
            }
          </div>
        </div>

        ${
          state.loadingMembers
            ? `<div class="p-8 rounded-2xl bg-white border border-slate-200 text-center text-sm text-slate-500">Carregando membros da comunidade...</div>`
            : members.length === 0
            ? `<div class="p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-2">
                 <p class="text-sm font-semibold text-slate-700">Nenhum membro encontrado com esses filtros.</p>
                 <p class="text-xs text-slate-500">Lembre que dados de afinidade só aparecem para membros que autorizaram a exibição no Perfil.</p>
               </div>`
            : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                 ${members
                   .map((m) => {
                     const isFollowing = state.followingIds.has(m.id);
                     const busy = state.togglingFollowId === m.id;
                     const pills = [];
                     if (m.allow_affinity_matching) {
                       if (m.religion) pills.push(`🕊️ ${m.religion}`);
                       if (m.city_state) pills.push(`📍 ${m.city_state}`);
                       if (m.marital_status) pills.push(`💍 ${m.marital_status}`);
                       if (m.gender) pills.push(m.gender);
                     }
                     return `
                       <article class="rounded-2xl bg-white border ${
                         m._matchScore > 0 ? 'border-violet-300 ring-1 ring-violet-100' : 'border-slate-200'
                       } p-4 shadow-sm flex flex-col justify-between gap-3">
                         <div class="space-y-2.5">
                           <div class="flex items-start gap-3">
                             <button
                               type="button"
                               data-open-member-profile="${escapeText(m.id)}"
                               class="shrink-0 cursor-pointer"
                             >
                               ${
                                 m.avatar_url
                                   ? `<img src="${escapeText(m.avatar_url)}" alt="${escapeText(m.full_name)}" class="w-11 h-11 rounded-full object-cover border border-slate-200" />`
                                   : `<span class="w-11 h-11 rounded-full bg-violet-100 border border-violet-200 text-violet-700 text-sm font-bold flex items-center justify-center">${escapeText(
                                       getInitials(m.full_name)
                                     )}</span>`
                               }
                             </button>
                             <div class="min-w-0 flex-1">
                               <button
                                 type="button"
                                 data-open-member-profile="${escapeText(m.id)}"
                                 class="text-sm font-bold text-slate-900 hover:text-violet-700 truncate block text-left cursor-pointer"
                               >${escapeText(m.full_name || 'Membro EloLume')}</button>
                               <p class="text-[11px] text-slate-500 truncate">
                                 ${escapeText(m.author_area || 'Membro da Comunidade')}${
                                   m.author_verification_status === 'verified' ? ' · ✓ Verificado' : ''
                                 }
                               </p>
                             </div>
                           </div>

                           ${
                             m._matchReasons.length > 0
                               ? `<div class="flex flex-wrap gap-1">
                                    ${m._matchReasons
                                      .slice(0, 2)
                                      .map(
                                        (r) =>
                                          `<span class="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">✨ ${escapeText(r)}</span>`
                                      )
                                      .join('')}
                                  </div>`
                               : ''
                           }

                           ${
                             m.bio
                               ? `<p class="text-xs text-slate-600 line-clamp-2 leading-relaxed">${escapeText(m.bio)}</p>`
                               : ''
                           }

                           ${
                             pills.length > 0
                               ? `<div class="flex flex-wrap gap-1">
                                    ${pills
                                      .map(
                                        (p) =>
                                          `<span class="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 text-[10px] font-medium">${escapeText(p)}</span>`
                                      )
                                      .join('')}
                                  </div>`
                               : ''
                           }
                         </div>

                         <div class="pt-2.5 border-t border-slate-100 flex items-center gap-2">
                           <button
                             type="button"
                             data-toggle-follow="${escapeText(m.id)}"
                             ${busy ? 'disabled' : ''}
                             class="flex-1 py-1.5 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                               isFollowing
                                 ? 'bg-violet-50 border-violet-300 text-violet-700 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700'
                                 : 'bg-violet-600 border-violet-600 text-white hover:bg-violet-700'
                             }"
                           >${busy ? '...' : isFollowing ? '✓ Seguindo' : '+ Seguir'}</button>
                           <button
                             type="button"
                             data-dm-pick-peer="${escapeText(m.id)}"
                             data-dm-peer-name="${escapeText(m.full_name || 'Membro EloLume')}"
                             data-dm-peer-avatar="${escapeText(m.avatar_url || '')}"
                             class="py-1.5 px-3 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                           >✉️</button>
                         </div>
                       </article>
                     `;
                   })
                   .join('')}
               </div>`
        }
      </div>
    `;
  }

  function renderDirectMessagesTab(user) {
    const conversations = buildConversationList(user);
    const activePeer = state.dmSelectedPeer;
    const activeMessages = activePeer
      ? state.dmMessages.filter(
          (m) =>
            (m.sender_id === user.id && m.receiver_id === activePeer.id) ||
            (m.sender_id === activePeer.id && m.receiver_id === user.id)
        )
      : [];

    return `
      <div class="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px]">
        <!-- Lista de Conversas + Busca de Pessoas -->
        <aside class="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 bg-slate-50/60 flex flex-col">
          <div class="p-3.5 border-b border-slate-200 space-y-2 bg-white">
            <div class="flex items-center justify-between gap-2">
              <p class="text-xs font-bold text-slate-800 uppercase tracking-wider">Conversas</p>
              <span class="text-[11px] text-slate-400">${conversations.length} ativas</span>
            </div>
            <input
              type="text"
              id="dm-search-input"
              value="${escapeText(state.dmSearchQuery)}"
              placeholder="Buscar membro para conversar..."
              class="w-full rounded-xl bg-slate-50 focus:bg-white border border-slate-200 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div class="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[460px]">
            ${
              state.dmSearchQuery.trim().length > 0
                ? state.dmSearching
                  ? `<p class="p-4 text-xs text-slate-400 text-center">Buscando membros...</p>`
                  : state.dmSearchResults.length === 0
                  ? `<p class="p-4 text-xs text-slate-400 text-center">Nenhum membro encontrado com "${escapeText(state.dmSearchQuery)}".</p>`
                  : state.dmSearchResults
                      .map(
                        (p) => `
                    <button
                      type="button"
                      data-dm-pick-peer="${escapeText(p.id)}"
                      data-dm-peer-name="${escapeText(p.full_name || 'Membro EloLume')}"
                      data-dm-peer-avatar="${escapeText(p.avatar_url || '')}"
                      class="w-full text-left px-3.5 py-3 hover:bg-violet-50/70 transition flex items-center gap-2.5 cursor-pointer"
                    >
                      ${
                        p.avatar_url
                          ? `<img src="${escapeText(p.avatar_url)}" alt="${escapeText(p.full_name)}" class="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0" />`
                          : `<span class="w-9 h-9 rounded-full bg-violet-100 border border-violet-200 text-violet-700 text-xs font-bold flex items-center justify-center shrink-0">${escapeText(
                              getInitials(p.full_name)
                            )}</span>`
                      }
                      <div class="min-w-0">
                        <p class="text-xs font-bold text-slate-900 truncate">${escapeText(p.full_name || 'Membro EloLume')}</p>
                        <p class="text-[11px] text-violet-600 font-medium">Iniciar conversa →</p>
                      </div>
                    </button>
                  `
                      )
                      .join('')
                : state.dmLoading && conversations.length === 0
                ? `<p class="p-5 text-xs text-slate-400 text-center">Carregando conversas...</p>`
                : conversations.length === 0
                ? `
                  <div class="p-5 text-center space-y-2">
                    <p class="text-xs font-semibold text-slate-600">Nenhuma conversa ainda</p>
                    <p class="text-[11px] text-slate-400 leading-relaxed">Busque um membro acima ou clique em "✉️ Mensagem" em qualquer post ou perfil.</p>
                  </div>
                `
                : conversations
                    .map((c) => {
                      const isSelected = activePeer?.id === c.peer.id;
                      return `
                        <button
                          type="button"
                          data-dm-pick-peer="${escapeText(c.peer.id)}"
                          data-dm-peer-name="${escapeText(c.peer.full_name)}"
                          data-dm-peer-avatar="${escapeText(c.peer.avatar_url || '')}"
                          class="w-full text-left px-3.5 py-3 transition flex items-center gap-2.5 cursor-pointer ${
                            isSelected ? 'bg-violet-50 border-l-2 border-violet-600' : 'hover:bg-white'
                          }"
                        >
                          ${
                            c.peer.avatar_url
                              ? `<img src="${escapeText(c.peer.avatar_url)}" alt="${escapeText(c.peer.full_name)}" class="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0" />`
                              : `<span class="w-9 h-9 rounded-full bg-violet-100 border border-violet-200 text-violet-700 text-xs font-bold flex items-center justify-center shrink-0">${escapeText(
                                  getInitials(c.peer.full_name)
                                )}</span>`
                          }
                          <div class="min-w-0 flex-1">
                            <div class="flex items-center justify-between gap-1">
                              <p class="text-xs font-bold text-slate-900 truncate">${escapeText(c.peer.full_name)}</p>
                              <span class="text-[10px] text-slate-400 shrink-0">${escapeText(formatDate(c.lastMessage.created_at))}</span>
                            </div>
                            <div class="flex items-center justify-between gap-2 mt-0.5">
                              <p class="text-[11px] text-slate-500 truncate">${escapeText(c.lastMessage.content)}</p>
                              ${
                                c.unreadCount > 0
                                  ? `<span class="px-1.5 py-0.5 rounded-full bg-violet-600 text-white text-[10px] font-bold shrink-0">${c.unreadCount}</span>`
                                  : ''
                              }
                            </div>
                          </div>
                        </button>
                      `;
                    })
                    .join('')
            }
          </div>
        </aside>

        <!-- Área da Conversa Ativa -->
        <div class="md:col-span-8 flex flex-col bg-white min-h-[460px]">
          ${
            !activePeer
              ? `
            <div class="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2.5">
              <div class="w-12 h-12 rounded-2xl bg-violet-50 border border-violet-200 flex items-center justify-center text-xl">💬</div>
              <p class="text-sm font-bold text-slate-900">Mensagens Privadas da EloLume</p>
              <p class="text-xs text-slate-500 max-w-sm leading-relaxed">
                Escolha uma conversa à esquerda ou busque um membro pelo nome para trocar ideias, tirar dúvidas ou combinar projetos no privado.
              </p>
            </div>
          `
              : `
            <div class="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
              <button
                type="button"
                data-open-member-profile="${escapeText(activePeer.id)}"
                class="flex items-center gap-2.5 min-w-0 text-left hover:opacity-80 transition cursor-pointer"
              >
                ${
                  activePeer.avatar_url
                    ? `<img src="${escapeText(activePeer.avatar_url)}" alt="${escapeText(activePeer.full_name)}" class="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0" />`
                    : `<span class="w-9 h-9 rounded-full bg-violet-100 border border-violet-200 text-violet-700 text-xs font-bold flex items-center justify-center shrink-0">${escapeText(
                        getInitials(activePeer.full_name)
                      )}</span>`
                }
                <div class="min-w-0">
                  <p class="text-sm font-bold text-slate-900 truncate">${escapeText(activePeer.full_name)}</p>
                  <p class="text-[11px] text-violet-700 font-medium">Ver perfil público →</p>
                </div>
              </button>
              <button
                type="button"
                id="dm-refresh-btn"
                class="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600 cursor-pointer"
              >↻ Atualizar</button>
            </div>

            <div id="dm-messages-scroll" class="flex-1 overflow-y-auto p-4 space-y-2.5 max-h-[380px] bg-[#FAF9FF]/50">
              ${
                activeMessages.length === 0
                  ? `<p class="text-xs text-slate-400 text-center py-8">Inicie a conversa enviando a primeira mensagem abaixo.</p>`
                  : activeMessages
                      .map((m) => {
                        const isMine = m.sender_id === user.id;
                        return `
                          <div class="flex ${isMine ? 'justify-end' : 'justify-start'}">
                            <div class="max-w-[80%] rounded-2xl px-3.5 py-2.5 shadow-sm ${
                              isMine
                                ? 'bg-violet-600 text-white rounded-br-sm'
                                : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                            }">
                              <p class="text-xs sm:text-sm whitespace-pre-line leading-relaxed">${escapeText(m.content)}</p>
                              <div class="mt-1 flex items-center justify-end gap-2">
                                <span class="text-[10px] ${isMine ? 'text-violet-200' : 'text-slate-400'}">${escapeText(
                                  formatDate(m.created_at)
                                )}</span>
                                ${
                                  isMine
                                    ? `<button type="button" data-dm-delete="${escapeText(m.id)}" title="Apagar mensagem" class="text-[10px] text-violet-200 hover:text-white cursor-pointer">✕</button>`
                                    : ''
                                }
                              </div>
                            </div>
                          </div>
                        `;
                      })
                      .join('')
              }
            </div>

            <form id="dm-send-form" class="p-3 border-t border-slate-200 bg-white flex items-center gap-2">
              <input
                type="text"
                id="dm-message-input"
                maxlength="2000"
                required
                value="${escapeText(state.dmDraft)}"
                placeholder="Escreva uma mensagem privada (Enter para enviar)..."
                class="flex-1 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-500"
              />
              <button
                type="submit"
                ${state.dmSending ? 'disabled' : ''}
                class="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-60 shrink-0"
              >${state.dmSending ? 'Enviando...' : 'Enviar'}</button>
            </form>
          `
          }
        </div>
      </div>
    `;
  }

  function renderPublicMemberModal(user) {
    const modal = state.publicMemberModal;
    if (!modal) return '';

    if (modal.loading || !modal.summary) {
      return `
        <div id="social-member-backdrop" class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500 shadow-2xl">
            Carregando perfil do membro...
          </div>
        </div>
      `;
    }

    const { profile, books, projects, followersCount, followingCount, solutionsCount } = modal.summary;
    const isFollowing = state.followingIds.has(profile.id);
    const busy = state.togglingFollowId === profile.id;
    const myProfile = getMyProfile();
    const matchReasons = computeAffinityMatches(myProfile, profile);
    const affinityPills = [];
    if (profile.allow_affinity_matching) {
      if (profile.religion) affinityPills.push(`🕊️ ${profile.religion}`);
      if (profile.city_state) affinityPills.push(`📍 ${profile.city_state}`);
      if (profile.marital_status) affinityPills.push(`💍 ${profile.marital_status}`);
      if (profile.gender) affinityPills.push(profile.gender);
    }

    return `
      <div id="social-member-backdrop" class="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
        <div class="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto">
          <div class="h-20 bg-gradient-to-r from-[#EDE9FE] via-[#F5F3FF] to-[#EFF6FF] relative">
            <button
              type="button"
              id="close-member-modal"
              class="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-600 flex items-center justify-center text-sm shadow-sm cursor-pointer"
            >✕</button>
          </div>

          <div class="px-6 pb-6 -mt-9 space-y-4 max-h-[75vh] overflow-y-auto">
            <div class="flex items-end justify-between gap-3">
              ${
                profile.avatar_url
                  ? `<img src="${escapeText(profile.avatar_url)}" alt="${escapeText(profile.full_name)}" class="w-18 h-18 rounded-2xl object-cover border-4 border-white shadow-md bg-white" />`
                  : `<span class="w-18 h-18 rounded-2xl bg-violet-100 border-4 border-white shadow-md text-violet-700 text-xl font-extrabold flex items-center justify-center">${escapeText(
                      getInitials(profile.full_name)
                    )}</span>`
              }
              <div class="flex items-center gap-2 pb-1">
                <button
                  type="button"
                  data-toggle-follow="${escapeText(profile.id)}"
                  ${busy ? 'disabled' : ''}
                  class="px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    isFollowing
                      ? 'bg-violet-50 border-violet-300 text-violet-700 hover:bg-rose-50 hover:text-rose-700'
                      : 'bg-violet-600 border-violet-600 text-white hover:bg-violet-700'
                  }"
                >${busy ? '...' : isFollowing ? '✓ Seguindo' : '+ Seguir'}</button>
                <button
                  type="button"
                  data-dm-pick-peer="${escapeText(profile.id)}"
                  data-dm-peer-name="${escapeText(profile.full_name || 'Membro EloLume')}"
                  data-dm-peer-avatar="${escapeText(profile.avatar_url || '')}"
                  class="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition cursor-pointer"
                >✉️ Mensagem</button>
              </div>
            </div>

            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="text-lg font-extrabold text-slate-900">${escapeText(profile.full_name || 'Membro EloLume')}</h3>
                ${
                  profile.author_verification_status === 'verified'
                    ? `<span class="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">✓ Autor Verificado</span>`
                    : ''
                }
              </div>
              <p class="text-xs text-slate-500 mt-0.5">${escapeText(profile.author_area || 'Membro da Comunidade EloLume')}</p>
              ${
                profile.bio
                  ? `<p class="text-xs sm:text-sm text-slate-700 mt-2 leading-relaxed">${escapeText(profile.bio)}</p>`
                  : ''
              }
            </div>

            ${
              matchReasons.length > 0
                ? `<div class="rounded-xl bg-emerald-50/80 border border-emerald-200 p-3 space-y-1">
                     <p class="text-[11px] font-bold text-emerald-800">✨ Afinidades em comum com você</p>
                     <div class="flex flex-wrap gap-1.5">
                       ${matchReasons
                         .map((r) => `<span class="px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-700 text-[11px] font-semibold">${escapeText(r)}</span>`)
                         .join('')}
                     </div>
                   </div>`
                : ''
            }

            ${
              affinityPills.length > 0
                ? `<div class="flex flex-wrap gap-1.5">
                     ${affinityPills
                       .map((pill) => `<span class="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-medium">${escapeText(pill)}</span>`)
                       .join('')}
                   </div>`
                : ''
            }

            <div class="grid grid-cols-3 gap-2 text-center">
              <div class="rounded-xl bg-slate-50 border border-slate-200/80 py-2.5">
                <div class="text-base font-extrabold text-slate-900">${followersCount}</div>
                <div class="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Seguidores</div>
              </div>
              <div class="rounded-xl bg-slate-50 border border-slate-200/80 py-2.5">
                <div class="text-base font-extrabold text-slate-900">${followingCount}</div>
                <div class="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Seguindo</div>
              </div>
              <div class="rounded-xl bg-slate-50 border border-slate-200/80 py-2.5">
                <div class="text-base font-extrabold text-emerald-700">${solutionsCount}</div>
                <div class="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Soluções</div>
              </div>
            </div>

            ${
              books.length > 0
                ? `<div class="space-y-2">
                     <p class="text-xs font-bold text-slate-800">📚 Obras na Biblioteca Viva</p>
                     <div class="space-y-1.5">
                       ${books
                         .slice(0, 4)
                         .map(
                           (b) => `
                         <button type="button" data-open-ref-url="/editorial?tab=biblioteca&book=${encodeURIComponent(b.id)}&view=reader" class="w-full text-left px-3 py-2 rounded-xl bg-amber-50/70 hover:bg-amber-100/70 border border-amber-200/80 flex items-center justify-between gap-2 cursor-pointer transition">
                           <span class="text-xs font-semibold text-slate-900 truncate">${escapeText(b.title)}</span>
                           <span class="text-[11px] font-semibold text-amber-800 shrink-0">Ler →</span>
                         </button>
                       `
                         )
                         .join('')}
                     </div>
                   </div>`
                : ''
            }

            ${
              projects.length > 0
                ? `<div class="space-y-2">
                     <p class="text-xs font-bold text-slate-800">⚡ Projetos no Raio-X Vivo</p>
                     <div class="space-y-1.5">
                       ${projects
                         .slice(0, 4)
                         .map(
                           (pr) => `
                         <button type="button" data-open-ref-url="/tecnologia?project=${encodeURIComponent(pr.id)}&view=xray" class="w-full text-left px-3 py-2 rounded-xl bg-blue-50/70 hover:bg-blue-100/70 border border-blue-200/80 flex items-center justify-between gap-2 cursor-pointer transition">
                           <span class="text-xs font-semibold text-slate-900 truncate">${escapeText(pr.title)}</span>
                           <span class="text-[11px] font-semibold text-blue-700 shrink-0">Abrir →</span>
                         </button>
                       `
                         )
                         .join('')}
                     </div>
                   </div>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderLeftSidebar(user) {
    const myProfile = getMyProfile();
    const myPostsCount = state.posts.filter((p) => p.author_id === user.id).length;
    const unreadDms = getUnreadDmCount(user);

    const navItems = [
      { id: 'feed', icon: '🌐', label: 'Praça Viva', badge: 0 },
      { id: 'following', icon: '👥', label: 'Seguindo', badge: state.followingIds.size },
      { id: 'discover', icon: '🧭', label: 'Descobrir Pessoas', badge: 0 },
      { id: 'saved', icon: '🔖', label: 'Salvos', badge: state.savedPostIds.size },
      { id: 'dm', icon: '💬', label: 'Mensagens Privadas', badge: unreadDms, highlightBadge: unreadDms > 0 },
    ];

    return `
      <aside class="lg:col-span-3 space-y-4">
        <!-- Mini-cartão do Perfil (desktop) -->
        <div class="hidden lg:block rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div class="h-14 bg-gradient-to-r from-[#EDE9FE] via-[#F5F3FF] to-[#EFF6FF]"></div>
          <div class="px-4 pb-4 -mt-7 space-y-3">
            <div class="flex items-end justify-between">
              ${
                myProfile.avatar_url
                  ? `<img src="${escapeText(myProfile.avatar_url)}" alt="${escapeText(myProfile.full_name)}" class="w-14 h-14 rounded-2xl object-cover border-4 border-white shadow-sm bg-white" />`
                  : `<span class="w-14 h-14 rounded-2xl bg-violet-600 border-4 border-white shadow-sm text-white text-base font-extrabold flex items-center justify-center">${escapeText(
                      getInitials(myProfile.full_name)
                    )}</span>`
              }
              <button type="button" data-go-route="/perfil" class="text-[11px] font-semibold text-violet-700 hover:underline cursor-pointer">
                Meu Perfil →
              </button>
            </div>
            <div>
              <p class="text-sm font-extrabold text-slate-900 truncate">${escapeText(myProfile.full_name)}</p>
              <p class="text-[11px] text-slate-500 truncate">${escapeText(myProfile.author_area || 'Membro da EloLume')}</p>
            </div>
            <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100 text-center">
              <div class="rounded-xl bg-slate-50 py-1.5">
                <div class="text-xs font-extrabold text-slate-900">${state.followingIds.size}</div>
                <div class="text-[10px] text-slate-500">Seguindo</div>
              </div>
              <div class="rounded-xl bg-slate-50 py-1.5">
                <div class="text-xs font-extrabold text-slate-900">${myPostsCount}</div>
                <div class="text-[10px] text-slate-500">Posts</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Menu de Navegação Social -->
        <nav class="rounded-2xl bg-white border border-slate-200 shadow-sm p-2 flex lg:flex-col gap-1 overflow-x-auto lg:sticky lg:top-20">
          ${navItems
            .map((item) => {
              const active = state.activeTab === item.id;
              return `
                <button
                  type="button"
                  data-social-tab="${item.id}"
                  class="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-violet-600 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-violet-50 hover:text-violet-800'
                  }"
                >
                  <span class="flex items-center gap-2">
                    <span>${item.icon}</span>
                    <span>${escapeText(item.label)}</span>
                  </span>
                  ${
                    item.badge > 0
                      ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                          active
                            ? 'bg-white/20 text-white'
                            : item.highlightBadge
                            ? 'bg-violet-600 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }">${item.badge}</span>`
                      : ''
                  }
                </button>
              `;
            })
            .join('')}
        </nav>
      </aside>
    `;
  }

  function renderRightSidebar(user) {
    const myProfile = getMyProfile();
    const suggested = state.members
      .filter((m) => !state.followingIds.has(m.id))
      .map((m) => {
        const reasons = computeAffinityMatches(myProfile, m);
        return { ...m, _matchReasons: reasons, _matchScore: reasons.length };
      })
      .sort((a, b) => b._matchScore - a._matchScore)
      .slice(0, 4);

    const openDoubts = state.posts
      .filter((p) => p.post_type === 'duvida' && !p.has_solution && !state.hiddenPostIds.has(p.id))
      .slice(0, 3);

    if (suggested.length === 0 && openDoubts.length === 0) {
      return '';
    }

    return `
      <aside class="hidden lg:block lg:col-span-3 space-y-4">
        ${
          suggested.length > 0
            ? `
          <!-- Sugestões de Pessoas por Afinidade -->
          <div class="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-800">Pessoas para Conectar</h3>
              <button type="button" data-social-tab="discover" class="text-[11px] font-semibold text-violet-700 hover:underline cursor-pointer">
                Ver todos →
              </button>
            </div>
            <div class="space-y-2.5">
              ${suggested
                .map((m) => {
                  const busy = state.togglingFollowId === m.id;
                  const reason =
                    m._matchReasons[0] ||
                    (m.allow_affinity_matching && m.religion) ||
                    m.author_area ||
                    'Membro EloLume';
                  return `
                    <div class="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        data-open-member-profile="${escapeText(m.id)}"
                        class="flex items-center gap-2 min-w-0 text-left group cursor-pointer"
                      >
                        ${
                          m.avatar_url
                            ? `<img src="${escapeText(m.avatar_url)}" alt="${escapeText(m.full_name)}" class="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0" />`
                            : `<span class="w-8 h-8 rounded-full bg-violet-100 text-violet-700 text-[11px] font-bold flex items-center justify-center shrink-0">${escapeText(
                                getInitials(m.full_name)
                              )}</span>`
                        }
                        <div class="min-w-0">
                          <p class="text-xs font-bold text-slate-900 group-hover:text-violet-700 truncate">${escapeText(m.full_name || 'Membro')}</p>
                          <p class="text-[10px] ${m._matchScore > 0 ? 'text-emerald-700 font-semibold' : 'text-slate-500'} truncate">
                            ${m._matchScore > 0 ? '✨ ' : ''}${escapeText(reason)}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        data-toggle-follow="${escapeText(m.id)}"
                        ${busy ? 'disabled' : ''}
                        class="px-2.5 py-1 rounded-lg bg-violet-50 hover:bg-violet-600 text-violet-700 hover:text-white border border-violet-200 text-[11px] font-semibold transition cursor-pointer shrink-0"
                      >${busy ? '...' : '+ Seguir'}</button>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        `
            : ''
        }

        ${
          openDoubts.length > 0
            ? `
          <!-- Dúvidas em Aberto -->
          <div class="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 space-y-3">
            <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-800">🆘 Dúvidas em Aberto</h3>
            <div class="space-y-2">
              ${openDoubts
                .map(
                  (d) => `
                <button
                  type="button"
                  data-jump-post="${escapeText(d.id)}"
                  class="w-full text-left p-2.5 rounded-xl bg-rose-50/60 hover:bg-rose-50 border border-rose-200/70 transition space-y-1 cursor-pointer"
                >
                  <p class="text-xs font-semibold text-slate-800 line-clamp-2">${escapeText(d.content || d.body || '')}</p>
                  <p class="text-[10px] text-rose-700 font-semibold">por ${escapeText(d.author?.full_name || 'Membro')} · Ajudar →</p>
                </button>
              `
                )
                .join('')}
            </div>
          </div>
        `
            : ''
        }
      </aside>
    `;
  }

  function renderPostCard(post, user) {
    const authorName = post.author?.full_name || post.profiles?.full_name || 'Membro EloLume';
    const avatarUrl = post.author?.avatar_url || '';
    const worldKey = post.world || post.world_slug || 'social';
    const worldName = WORLD_LABELS[worldKey] || worldKey;
    const postTypeMeta = POST_TYPE_MAP[post.post_type] || POST_TYPE_MAP.livre;
    const nicheName = NICHE_LABELS[post.niche] || 'Geral';
    const postText = post.content ?? post.body ?? '';
    const isMine = user && post.author_id === user.id;
    const isFollowing = !isMine && post.author_id && state.followingIds.has(post.author_id);
    const isSaved = state.savedPostIds.has(post.id);
    const isEditing = state.editingPostId === post.id;
    const reactions = Array.isArray(post.reactions) ? post.reactions : [];
    const commentsCount = Array.isArray(state.commentsByPost[post.id])
      ? state.commentsByPost[post.id].length
      : Number(post.comments_count || 0);
    const hasSolved =
      Boolean(post.has_solution) ||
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
      <article id="social-post-${escapeText(post.id)}" class="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              data-open-member-profile="${escapeText(post.author_id || '')}"
              class="shrink-0 cursor-pointer"
            >
              ${
                avatarUrl
                  ? `<img src="${escapeText(avatarUrl)}" alt="${escapeText(authorName)}" class="w-10 h-10 rounded-full object-cover border border-slate-200" />`
                  : `<span class="w-10 h-10 rounded-full bg-violet-100 border border-violet-200 flex items-center justify-center text-xs font-bold text-violet-700">${escapeText(
                      getInitials(authorName)
                    )}</span>`
              }
            </button>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-open-member-profile="${escapeText(post.author_id || '')}"
                  class="text-sm font-bold text-slate-900 hover:text-violet-700 truncate cursor-pointer"
                >${escapeText(authorName)}</button>
                ${
                  post.mentioned_author_name
                    ? `<span class="text-[11px] font-semibold text-violet-700">→ @${escapeText(post.mentioned_author_name)}</span>`
                    : ''
                }
                ${
                  !isMine && post.author_id
                    ? `<button
                        type="button"
                        data-toggle-follow="${escapeText(post.author_id)}"
                        class="text-[11px] font-semibold px-2 py-0.5 rounded-full border transition cursor-pointer ${
                          isFollowing
                            ? 'bg-slate-50 border-slate-200 text-slate-500 hover:text-rose-600'
                            : 'bg-violet-50 border-violet-200 text-violet-700 hover:bg-violet-600 hover:text-white'
                        }"
                      >${isFollowing ? 'Seguindo' : '+ Seguir'}</button>`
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
          </div>
        </div>

        ${
          isEditing
            ? `<form data-edit-post-form="${escapeText(post.id)}" class="space-y-2">
                 <textarea
                   name="editContent"
                   rows="3"
                   maxlength="1200"
                   required
                   class="w-full rounded-xl bg-slate-50 focus:bg-white border border-violet-300 p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                 >${escapeText(state.editingPostText)}</textarea>
                 <div class="flex items-center justify-end gap-2">
                   <button type="button" data-cancel-edit-post class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-600 cursor-pointer">Cancelar</button>
                   <button type="submit" ${state.savingEdit ? 'disabled' : ''} class="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60">${state.savingEdit ? 'Salvando...' : 'Salvar edição'}</button>
                 </div>
               </form>`
            : `<p class="text-sm text-slate-800 whitespace-pre-line leading-relaxed">${escapeText(postText)}</p>`
        }

        ${
          post.image_url
            ? `<div class="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                 <img
                   src="${escapeText(post.image_url)}"
                   alt="Imagem da publicação"
                   data-lightbox-img="${escapeText(post.image_url)}"
                   class="w-full max-h-[420px] object-cover cursor-zoom-in hover:opacity-95 transition"
                   loading="lazy"
                 />
               </div>`
            : ''
        }

        ${renderConnectedCard(post)}

        <!-- Barra de Ações do Post -->
        <div class="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            ${reactionBtns}
            <button
              type="button"
              data-toggle-comments="${escapeText(post.id)}"
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                state.expandedCommentsPostId === post.id
                  ? 'bg-violet-600 border-violet-600 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }"
            >💬 ${commentsCount}</button>
          </div>

          <div class="flex items-center gap-1">
            <button
              type="button"
              data-toggle-save-post="${escapeText(post.id)}"
              title="${isSaved ? 'Remover dos salvos' : 'Salvar publicação'}"
              class="px-2 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                isSaved ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
              }"
            >${isSaved ? '🔖 Salvo' : '🔖'}</button>
            <button
              type="button"
              data-copy-post-link="${escapeText(post.id)}"
              title="Copiar link da publicação"
              class="px-2 py-1 rounded-lg text-[11px] text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >🔗</button>
            ${
              !isMine && post.author_id
                ? `<button
                    type="button"
                    data-dm-pick-peer="${escapeText(post.author_id)}"
                    data-dm-peer-name="${escapeText(authorName)}"
                    data-dm-peer-avatar="${escapeText(avatarUrl)}"
                    title="Enviar mensagem privada"
                    class="px-2 py-1 rounded-lg text-[11px] text-slate-400 hover:text-violet-700 hover:bg-violet-50 transition cursor-pointer"
                  >✉️</button>
                  <button
                    type="button"
                    data-report-post="${escapeText(post.id)}"
                    title="Denunciar e ocultar"
                    class="px-2 py-1 rounded-lg text-[11px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                  >🚩</button>`
                : ''
            }
            ${
              isMine
                ? `<button
                    type="button"
                    data-start-edit-post="${escapeText(post.id)}"
                    title="Editar publicação"
                    class="px-2 py-1 rounded-lg text-[11px] text-slate-500 hover:text-violet-700 hover:bg-violet-50 transition cursor-pointer"
                  >Editar</button>
                  <button
                    type="button"
                    data-delete-post="${escapeText(post.id)}"
                    title="Excluir publicação"
                    class="px-2 py-1 rounded-lg text-[11px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                  >Excluir</button>`
                : ''
            }
          </div>
        </div>

        ${renderCommentsSection(post, user)}
      </article>
    `;
  }

  function render() {
    const user = store.getState().user;
    const currentTypeMeta = POST_TYPE_MAP[state.draftType] || POST_TYPES[0];
    const visiblePosts = getFilteredPosts();

    if (!user) {
      container.innerHTML = `
        <section class="max-w-4xl mx-auto px-4 sm:px-6 py-10">
          <div class="rounded-3xl bg-white border border-violet-200/80 shadow-sm overflow-hidden">
            <div class="p-8 sm:p-10 bg-gradient-to-br from-[#F5F3FF] via-white to-[#EFF6FF] text-center space-y-4">
              <span class="inline-flex items-center px-3 py-1 rounded-full bg-white border border-violet-200 text-violet-700 text-[11px] font-bold uppercase tracking-wider">
                Mundo Social · EloLume
              </span>
              <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Praça Viva da Comunidade EloLume
              </h1>
              <p class="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
                Conecte-se com leitores, autores, estudantes e criadores. Tire dúvidas direto com quem construiu, descubra pessoas com valores e afinidades parecidos e converse no privado.
              </p>
              <div class="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  id="social-signup-btn"
                  class="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
                >Criar conta gratuita</button>
                <button
                  type="button"
                  id="social-login-btn"
                  class="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-sm font-semibold transition cursor-pointer"
                >Já tenho conta · Entrar</button>
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 bg-white text-center">
              <div class="p-5 space-y-1">
                <div class="text-lg">💡</div>
                <p class="text-xs font-bold text-slate-900">Aprendizado em Comunidade</p>
                <p class="text-[11px] text-slate-500">Compartilhe descobertas, destrave dúvidas e marque soluções que iluminaram.</p>
              </div>
              <div class="p-5 space-y-1">
                <div class="text-lg">🧭</div>
                <p class="text-xs font-bold text-slate-900">Conexão por Afinidades</p>
                <p class="text-[11px] text-slate-500">Descubra pessoas com interesses e valores parecidos com total controle de privacidade (LGPD).</p>
              </div>
              <div class="p-5 space-y-1">
                <div class="text-lg">💬</div>
                <p class="text-xs font-bold text-slate-900">Mensagens Privadas</p>
                <p class="text-[11px] text-slate-500">Converse direto com autores, colegas de estudo e parceiros de projeto.</p>
              </div>
            </div>
          </div>
        </section>
      `;
      return;
    }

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
            class="px-3 py-1.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
              active
                ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }"
          >${t.icon} ${escapeText(t.label)}</button>
        `;
      })
      .join('');

    const isDmTab = state.activeTab === 'dm';
    const isDiscoverTab = state.activeTab === 'discover';

    let centerHtml = '';
    if (isDmTab) {
      centerHtml = renderDirectMessagesTab(user);
    } else if (isDiscoverTab) {
      centerHtml = renderDiscoverPeopleTab(user);
    } else {
      const feedBody = state.loading
        ? `<div class="p-8 rounded-2xl border border-slate-200 bg-white text-center text-sm text-slate-500">Carregando publicações da comunidade...</div>`
        : visiblePosts.length === 0
        ? `<div class="p-8 rounded-2xl border border-slate-200 bg-white text-center space-y-2">
             <p class="text-sm font-semibold text-slate-700">${
               state.activeTab === 'following'
                 ? 'Nenhuma publicação de quem você segue ainda.'
                 : state.activeTab === 'saved'
                 ? 'Você ainda não salvou nenhuma publicação.'
                 : 'Nenhuma publicação encontrada neste filtro.'
             }</p>
             ${
               state.activeTab === 'following'
                 ? `<button type="button" data-social-tab="discover" class="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer">Descobrir Pessoas →</button>`
                 : ''
             }
           </div>`
        : visiblePosts.map((p) => renderPostCard(p, user)).join('');

      centerHtml = `
        <div class="space-y-4">
          ${
            state.activeTab === 'feed'
              ? !state.composerExpanded
                ? `
            <div class="p-3.5 rounded-2xl border border-slate-200 bg-white shadow-sm flex items-center gap-3">
              ${
                getMyProfile().avatar_url
                  ? `<img src="${escapeText(getMyProfile().avatar_url)}" alt="${escapeText(getMyProfile().full_name || 'Você')}" class="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0" />`
                  : `<span class="w-9 h-9 rounded-full bg-violet-100 text-violet-700 text-xs font-bold flex items-center justify-center shrink-0">${escapeText(
                      getInitials(getMyProfile().full_name || user?.email || 'E')
                    )}</span>`
              }
              <button
                type="button"
                id="social-expand-composer"
                class="flex-1 text-left px-4 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/90 text-xs sm:text-sm text-slate-500 transition cursor-pointer"
              >No que você está pensando?</button>
              <button
                type="button"
                id="social-expand-composer-photo"
                class="px-3 py-2 rounded-xl bg-slate-50 hover:bg-violet-50 border border-slate-200 hover:border-violet-200 text-xs font-semibold text-slate-600 hover:text-violet-700 transition cursor-pointer shrink-0"
              >📷 Foto</button>
            </div>
          `
                : `
            <form id="social-post-form" class="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3">
              <div class="flex items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-1.5">
                  ${POST_TYPES.map((t) => {
                    const active = state.draftType === t.id;
                    return `
                      <button
                        type="button"
                        data-draft-type="${t.id}"
                        class="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }"
                      >${t.icon} ${escapeText(t.shortLabel)}</button>
                    `;
                  }).join('')}
                </div>
                <button
                  type="button"
                  id="social-collapse-composer"
                  title="Recolher"
                  class="px-2 py-1 rounded-lg text-xs font-semibold text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
                >✕</button>
              </div>

              ${
                state.draftRef
                  ? `
                <div class="rounded-xl bg-[#F5F3FF] border border-violet-200 px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div class="min-w-0">
                    <p class="text-[11px] font-bold text-violet-700">🔗 Vinculado a: ${escapeText(state.draftRef.title)}</p>
                    ${state.draftRef.subtitle ? `<p class="text-[11px] text-slate-600 truncate">${escapeText(state.draftRef.subtitle)}</p>` : ''}
                    ${state.draftMention ? `<p class="text-[11px] font-semibold text-violet-800">Marcando: @${escapeText(state.draftMention)}</p>` : ''}
                  </div>
                  <button type="button" id="social-clear-ref" class="text-xs text-slate-400 hover:text-rose-600 cursor-pointer shrink-0">✕</button>
                </div>
              `
                  : ''
              }

              <div class="relative">
                <textarea
                  id="social-post-body"
                  rows="3"
                  required
                  maxlength="1200"
                  placeholder="${escapeText(currentTypeMeta.placeholder)}"
                  class="w-full rounded-xl bg-slate-50 focus:bg-white border border-slate-200 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
                >${escapeText(state.draftText)}</textarea>
                <span id="social-char-counter" class="absolute bottom-2.5 right-3 text-[10px] text-slate-400">${state.draftText.length}/1200</span>
              </div>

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

              <div class="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <div class="flex flex-wrap items-center gap-2">
                  <select id="social-post-world" class="rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-violet-500">
                    ${WORLD_FILTERS.filter((f) => f.slug !== 'todos')
                      .map((f) => `<option value="${f.slug}" ${state.draftWorld === f.slug ? 'selected' : ''}>Mundo: ${escapeText(f.label)}</option>`)
                      .join('')}
                  </select>
                  <select id="social-post-niche" class="rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-violet-500">
                    ${NICHES.map((n) => `<option value="${n.id}" ${state.draftNiche === n.id ? 'selected' : ''}>Nicho: ${escapeText(n.label)}</option>`).join('')}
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

          <!-- Filtros limpos do Feed (sem barra de busca duplicada) -->
          <div class="rounded-2xl bg-white border border-slate-200 shadow-sm p-3 space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap gap-1.5">${typeFilterBtns}</div>
              <button
                type="button"
                id="social-toggle-more-filters"
                class="px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer shrink-0 ${
                  state.showMoreFilters || state.worldFilter !== 'todos' || state.nicheFilter !== 'todos'
                    ? 'bg-violet-50 border-violet-300 text-violet-700'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }"
              >Filtros ▾</button>
            </div>

            ${
              state.showMoreFilters
                ? `<div class="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                     <select id="social-world-filter-select" class="rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-violet-500">
                       ${WORLD_FILTERS.map((f) => `<option value="${f.slug}" ${state.worldFilter === f.slug ? 'selected' : ''}>${escapeText(f.label)}</option>`).join('')}
                     </select>
                     <select id="social-niche-filter" class="rounded-xl bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:border-violet-500">
                       <option value="todos" ${state.nicheFilter === 'todos' ? 'selected' : ''}>Todos os nichos</option>
                       ${NICHES.map((n) => `<option value="${n.id}" ${state.nicheFilter === n.id ? 'selected' : ''}>${escapeText(n.label)}</option>`).join('')}
                     </select>
                   </div>`
                : ''
            }
          </div>

          <div class="space-y-4">${feedBody}</div>
        </div>
      `;
    }

    const rightRailHtml = isDmTab ? '' : renderRightSidebar(user);
    const hasRightRail = Boolean(rightRailHtml);

    container.innerHTML = `
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          ${renderLeftSidebar(user)}
          <main class="${hasRightRail ? 'lg:col-span-6' : 'lg:col-span-9 max-w-3xl w-full'} min-w-0">
            ${centerHtml}
          </main>
          ${rightRailHtml}
        </div>
      </section>

      ${renderPublicMemberModal(user)}

      ${
        state.lightboxUrl
          ? `
        <div id="social-lightbox" class="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <button
            type="button"
            id="social-lightbox-close"
            class="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white text-lg font-bold flex items-center justify-center cursor-pointer"
          >✕</button>
          <img src="${escapeText(state.lightboxUrl)}" alt="Imagem ampliada" class="max-w-full max-h-[88vh] rounded-2xl shadow-2xl object-contain" />
        </div>
      `
          : ''
      }
    `;
  }

  // ===== EVENT DELEGATION =====
  container.addEventListener(
    'click',
    async (event) => {
      const user = store.getState().user;

      if (event.target.closest('#social-signup-btn')) {
        openAuthModal('signup');
        return;
      }
      if (event.target.closest('#social-login-btn')) {
        openAuthModal('login');
        return;
      }

      const routeBtn = event.target.closest('[data-go-route]');
      if (routeBtn) {
        navigate(routeBtn.getAttribute('data-go-route'));
        return;
      }

      if (event.target.id === 'social-lightbox' || event.target.closest('#social-lightbox-close')) {
        state.lightboxUrl = '';
        render();
        return;
      }

      if (event.target.id === 'social-member-backdrop' || event.target.closest('#close-member-modal')) {
        state.publicMemberModal = null;
        render();
        return;
      }

      const memberBtn = event.target.closest('[data-open-member-profile]');
      if (memberBtn) {
        const memberId = memberBtn.getAttribute('data-open-member-profile');
        if (memberId) await openPublicProfile(memberId);
        return;
      }

      const followBtn = event.target.closest('[data-toggle-follow]');
      if (followBtn) {
        const targetId = followBtn.getAttribute('data-toggle-follow');
        await handleToggleFollow(targetId);
        return;
      }

      const socialTabBtn = event.target.closest('[data-social-tab]');
      if (socialTabBtn) {
        const nextTab = socialTabBtn.getAttribute('data-social-tab');
        state.activeTab = nextTab;
        render();
        if (nextTab === 'dm') {
          loadDirectMessages({ silent: state.dmMessages.length > 0 });
        } else if (nextTab === 'discover' && state.members.length === 0) {
          loadNetworkData();
        }
        return;
      }

      if (event.target.closest('#social-expand-composer')) {
        state.composerExpanded = true;
        render();
        setTimeout(() => {
          const area = container.querySelector('#social-post-body');
          if (area) area.focus();
        }, 30);
        return;
      }

      if (event.target.closest('#social-expand-composer-photo')) {
        state.composerExpanded = true;
        render();
        setTimeout(() => {
          const fileInput = container.querySelector('#social-photo-input');
          if (fileInput) fileInput.click();
        }, 40);
        return;
      }

      if (event.target.closest('#social-collapse-composer')) {
        state.composerExpanded = false;
        render();
        return;
      }

      if (event.target.closest('#social-toggle-more-filters')) {
        state.showMoreFilters = !state.showMoreFilters;
        render();
        return;
      }

      if (event.target.closest('#discover-clear-filters')) {
        state.discoverSearch = '';
        state.discoverCity = '';
        state.discoverReligion = '';
        state.discoverMarital = '';
        state.discoverGender = '';
        state.discoverOnlyMatches = false;
        render();
        return;
      }

      const jumpPostBtn = event.target.closest('[data-jump-post]');
      if (jumpPostBtn) {
        const postId = jumpPostBtn.getAttribute('data-jump-post');
        state.activeTab = 'feed';
        state.expandedCommentsPostId = postId;
        render();
        loadCommentsForPost(postId);
        setTimeout(() => {
          const el = container.querySelector(`#social-post-${CSS.escape(postId)}`);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 60);
        return;
      }

      const pickPeerBtn = event.target.closest('[data-dm-pick-peer]');
      if (pickPeerBtn) {
        const peerId = pickPeerBtn.getAttribute('data-dm-pick-peer');
        const peerName = pickPeerBtn.getAttribute('data-dm-peer-name') || 'Membro EloLume';
        const peerAvatar = pickPeerBtn.getAttribute('data-dm-peer-avatar') || '';
        state.dmSearchQuery = '';
        state.dmSearchResults = [];
        await openDirectChatWith({ id: peerId, full_name: peerName, avatar_url: peerAvatar });
        return;
      }

      if (event.target.closest('#dm-refresh-btn')) {
        await loadDirectMessages({ silent: false });
        return;
      }

      const dmDelBtn = event.target.closest('[data-dm-delete]');
      if (dmDelBtn) {
        const msgId = dmDelBtn.getAttribute('data-dm-delete');
        if (!(await elolumeConfirm('Apagar esta mensagem privada?', { title: 'Apagar mensagem', confirmLabel: 'Apagar', danger: true }))) return;
        try {
          await db.deleteDirectMessage(msgId);
          state.dmMessages = state.dmMessages.filter((m) => m.id !== msgId);
          render();
        } catch (err) {
          showToast(err?.message || 'Erro ao apagar mensagem.', 'error');
        }
        return;
      }

      const lightboxImg = event.target.closest('[data-lightbox-img]');
      if (lightboxImg) {
        state.lightboxUrl = lightboxImg.getAttribute('data-lightbox-img') || '';
        render();
        return;
      }

      const draftTypeBtn = event.target.closest('[data-draft-type]');
      if (draftTypeBtn) {
        state.draftType = draftTypeBtn.getAttribute('data-draft-type') || 'livre';
        render();
        return;
      }

      if (event.target.closest('#social-clear-ref')) {
        state.draftRef = null;
        state.draftMention = '';
        render();
        return;
      }

      if (event.target.closest('#social-remove-photo')) {
        clearPhotoPreview();
        render();
        return;
      }

      const typeFilterBtn = event.target.closest('[data-type-filter]');
      if (typeFilterBtn) {
        state.typeFilter = typeFilterBtn.getAttribute('data-type-filter') || 'todos';
        render();
        return;
      }

      const refUrlBtn = event.target.closest('[data-open-ref-url]');
      if (refUrlBtn) {
        const url = sanitizeInternalOrHttpUrl(refUrlBtn.getAttribute('data-open-ref-url'));
        if (!url) return;
        state.publicMemberModal = null;
        if (url.startsWith('/')) navigate(url);
        else window.open(url, '_blank', 'noopener,noreferrer');
        return;
      }

      // Salvar / Favoritar post
      const savePostBtn = event.target.closest('[data-toggle-save-post]');
      if (savePostBtn && user) {
        const postId = savePostBtn.getAttribute('data-toggle-save-post');
        if (state.savedPostIds.has(postId)) {
          state.savedPostIds.delete(postId);
          showToast('Publicação removida dos salvos.', 'info');
        } else {
          state.savedPostIds.add(postId);
          showToast('Publicação salva em Salvos!', 'success');
        }
        writeLocalSet(savedKey(user.id), state.savedPostIds);
        render();
        return;
      }

      // Copiar link do post
      const copyLinkBtn = event.target.closest('[data-copy-post-link]');
      if (copyLinkBtn) {
        const postId = copyLinkBtn.getAttribute('data-copy-post-link');
        const link = `${window.location.origin}/social?post=${encodeURIComponent(postId)}`;
        try {
          await navigator.clipboard.writeText(link);
          showToast('Link da publicação copiado!', 'success');
        } catch {
          showToast('Link pronto na barra de endereços.', 'info');
        }
        return;
      }

      // Denunciar / Ocultar post
      const reportBtn = event.target.closest('[data-report-post]');
      if (reportBtn && user) {
        const postId = reportBtn.getAttribute('data-report-post');
        if (!(await elolumeConfirm('Deseja denunciar e ocultar esta publicação do seu feed?', { title: 'Denunciar publicação', confirmLabel: 'Denunciar e ocultar', danger: true }))) return;
        state.hiddenPostIds.add(postId);
        writeLocalSet(hiddenKey(user.id), state.hiddenPostIds);
        showToast('Publicação ocultada e registrada para moderação.', 'info');
        render();
        return;
      }

      // Iniciar edição de post
      const startEditBtn = event.target.closest('[data-start-edit-post]');
      if (startEditBtn) {
        const postId = startEditBtn.getAttribute('data-start-edit-post');
        const post = state.posts.find((p) => p.id === postId);
        if (post) {
          state.editingPostId = postId;
          state.editingPostText = post.content ?? post.body ?? '';
          render();
        }
        return;
      }

      if (event.target.closest('[data-cancel-edit-post]')) {
        state.editingPostId = null;
        state.editingPostText = '';
        render();
        return;
      }

      const reactBtn = event.target.closest('[data-react-post]');
      if (reactBtn) {
        if (!user) {
          openAuthModal('login');
          return;
        }
        const postId = reactBtn.getAttribute('data-react-post');
        const reactionType = reactBtn.getAttribute('data-react-type');
        try {
          const added = await db.togglePostReaction({ postId, userId: user.id, reactionType });
          state.posts = state.posts.map((p) => {
            if (p.id !== postId) return p;
            const current = Array.isArray(p.reactions) ? [...p.reactions] : [];
            const next = added
              ? [...current, { post_id: postId, user_id: user.id, reaction_type: reactionType }]
              : current.filter((r) => !(r.user_id === user.id && r.reaction_type === reactionType));
            return { ...p, reactions: next };
          });
          render();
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
          render();
          if (!state.commentsByPost[postId]) {
            await loadCommentsForPost(postId);
          }
        }
        return;
      }

      const askLumeBtn = event.target.closest('[data-ask-lume-post]');
      if (askLumeBtn) {
        const postId = askLumeBtn.getAttribute('data-ask-lume-post');
        const post = state.posts.find((p) => p.id === postId);
        if (post) await askLumeHintForPost(post);
        return;
      }

      const markSolBtn = event.target.closest('[data-mark-solution]');
      if (markSolBtn) {
        const commentId = markSolBtn.getAttribute('data-mark-solution');
        const postId = markSolBtn.getAttribute('data-post-id');
        const currentlySolved = markSolBtn.getAttribute('data-current-solution') === '1';
        try {
          await db.markCommentAsSolution({ postId, commentId, isSolution: !currentlySolved });
          state.commentsByPost[postId] = (state.commentsByPost[postId] || []).map((c) => ({
            ...c,
            is_solution: !currentlySolved && c.id === commentId,
          }));
          state.posts = state.posts.map((p) =>
            p.id === postId ? { ...p, has_solution: !currentlySolved } : p
          );
          showToast(
            !currentlySolved ? 'Resposta marcada como Solução que iluminou!' : 'Marcação removida.',
            'success'
          );
          render();
        } catch (err) {
          showToast(err?.message || 'Erro ao marcar solução.', 'error');
        }
        return;
      }

      const delCommentBtn = event.target.closest('[data-delete-comment]');
      if (delCommentBtn) {
        const commentId = delCommentBtn.getAttribute('data-delete-comment');
        const postId = delCommentBtn.getAttribute('data-post-id');
        if (!(await elolumeConfirm('Excluir esta resposta?', { title: 'Excluir resposta', confirmLabel: 'Excluir', danger: true }))) return;
        try {
          await db.deletePostComment(commentId);
          state.commentsByPost[postId] = (state.commentsByPost[postId] || []).filter((c) => c.id !== commentId);
          state.posts = state.posts.map((p) =>
            p.id === postId ? { ...p, comments_count: Math.max(0, Number(p.comments_count || 1) - 1) } : p
          );
          render();
        } catch (err) {
          showToast(err?.message || 'Erro ao excluir resposta.', 'error');
        }
        return;
      }

      const delPostBtn = event.target.closest('[data-delete-post]');
      if (delPostBtn) {
        const id = delPostBtn.getAttribute('data-delete-post');
        if (!(await elolumeConfirm('Excluir esta publicação do Mundo Social?', { title: 'Excluir publicação', confirmLabel: 'Excluir', danger: true }))) return;
        try {
          await db.deletePost(id);
          state.posts = state.posts.filter((p) => p.id !== id);
          showToast('Publicação removida.', 'info');
          render();
        } catch (err) {
          showToast(err?.message || 'Erro ao remover publicação.', 'error');
        }
      }
    },
    { signal }
  );

  // Inputs & Selects
  let dmSearchTimeout = null;
  let searchDebounce = null;

  container.addEventListener(
    'input',
    (event) => {
      if (event.target.id === 'social-post-body') {
        state.draftText = event.target.value;
        const counter = container.querySelector('#social-char-counter');
        if (counter) counter.textContent = `${state.draftText.length}/1200`;
        return;
      }
      if (event.target.name === 'editContent') {
        state.editingPostText = event.target.value;
        return;
      }
      if (event.target.id === 'social-feed-search') {
        state.searchQuery = event.target.value;
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(() => {
          render();
          const inp = container.querySelector('#social-feed-search');
          if (inp) {
            inp.focus();
            inp.setSelectionRange(inp.value.length, inp.value.length);
          }
        }, 180);
        return;
      }
      if (event.target.id === 'discover-search-input' || event.target.id === 'discover-city-input') {
        const targetId = event.target.id;
        if (targetId === 'discover-search-input') state.discoverSearch = event.target.value;
        else state.discoverCity = event.target.value;
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(() => {
          render();
          const inp = container.querySelector(`#${targetId}`);
          if (inp) {
            inp.focus();
            inp.setSelectionRange(inp.value.length, inp.value.length);
          }
        }, 180);
        return;
      }
      if (event.target.id === 'dm-message-input') {
        state.dmDraft = event.target.value;
        return;
      }
      if (event.target.id === 'dm-search-input') {
        state.dmSearchQuery = event.target.value;
        clearTimeout(dmSearchTimeout);
        const q = state.dmSearchQuery.trim();
        if (!q) {
          state.dmSearchResults = [];
          state.dmSearching = false;
          render();
          const inp = container.querySelector('#dm-search-input');
          if (inp) inp.focus();
          return;
        }
        state.dmSearching = true;
        dmSearchTimeout = setTimeout(async () => {
          const user = store.getState().user;
          try {
            const results = await db.searchProfiles(q, user?.id || null, 15);
            if (signal.aborted) return;
            state.dmSearchResults = Array.isArray(results) ? results : [];
          } catch {
            state.dmSearchResults = [];
          } finally {
            if (!signal.aborted) {
              state.dmSearching = false;
              render();
              const inp = container.querySelector('#dm-search-input');
              if (inp) {
                inp.focus();
                inp.setSelectionRange(inp.value.length, inp.value.length);
              }
            }
          }
        }, 280);
        return;
      }
      const commentForm = event.target.closest('[data-comment-form]');
      if (commentForm) {
        const postId = commentForm.getAttribute('data-comment-form');
        state.commentDraftByPost[postId] = event.target.value;
      }
    },
    { signal }
  );

  container.addEventListener(
    'change',
    (event) => {
      if (event.target.id === 'social-post-world') {
        state.draftWorld = event.target.value;
        return;
      }
      if (event.target.id === 'social-post-niche') {
        state.draftNiche = event.target.value;
        return;
      }
      if (event.target.id === 'social-world-filter-select') {
        state.worldFilter = event.target.value;
        render();
        return;
      }
      if (event.target.id === 'social-niche-filter') {
        state.nicheFilter = event.target.value;
        render();
        return;
      }
      if (event.target.id === 'discover-religion-select') {
        state.discoverReligion = event.target.value;
        render();
        return;
      }
      if (event.target.id === 'discover-marital-select') {
        state.discoverMarital = event.target.value;
        render();
        return;
      }
      if (event.target.id === 'discover-gender-select') {
        state.discoverGender = event.target.value;
        render();
        return;
      }
      if (event.target.id === 'discover-only-matches') {
        state.discoverOnlyMatches = event.target.checked;
        render();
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
          showToast('A imagem deve ter no máximo 5 MB.', 'error');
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

  // Submits (Novo Post, Editar Post, Novo Comentário e Nova DM)
  container.addEventListener(
    'submit',
    async (event) => {
      // 1. Enviar DM
      if (event.target.id === 'dm-send-form') {
        event.preventDefault();
        const user = store.getState().user;
        const peer = state.dmSelectedPeer;
        if (!user || !peer?.id || state.dmSending) return;
        const content = String(state.dmDraft || '').trim();
        if (!content) return;

        state.dmSending = true;
        render();
        try {
          const sent = await db.sendDirectMessage({
            senderId: user.id,
            receiverId: peer.id,
            content,
          });
          state.dmDraft = '';
          state.dmMessages = [...state.dmMessages, sent];
        } catch (err) {
          showToast(err?.message || 'Erro ao enviar mensagem privada.', 'error');
        } finally {
          state.dmSending = false;
          render();
          const threadEl = container.querySelector('#dm-messages-scroll');
          if (threadEl) threadEl.scrollTop = threadEl.scrollHeight;
          const inp = container.querySelector('#dm-message-input');
          if (inp) inp.focus();
        }
        return;
      }

      // 2. Salvar edição de post
      const editForm = event.target.closest('[data-edit-post-form]');
      if (editForm) {
        event.preventDefault();
        const postId = editForm.getAttribute('data-edit-post-form');
        const cleanText = String(state.editingPostText || '').trim();
        if (!cleanText || state.savingEdit) return;
        state.savingEdit = true;
        render();
        try {
          if (typeof db.updatePost !== 'function') {
            throw new Error('Atualize o arquivo db.js para habilitar a edição de publicações.');
          }
          await db.updatePost(postId, cleanText);
          state.posts = state.posts.map((p) =>
            p.id === postId ? { ...p, content: cleanText, body: cleanText } : p
          );
          state.editingPostId = null;
          state.editingPostText = '';
          showToast('Publicação atualizada!', 'success');
        } catch (err) {
          showToast(err?.message || 'Erro ao atualizar publicação.', 'error');
        } finally {
          state.savingEdit = false;
          render();
        }
        return;
      }

      // 3. Novo Post
      if (event.target.id === 'social-post-form') {
        event.preventDefault();
        const user = store.getState().user;
        if (!user) {
          openAuthModal('login');
          return;
        }
        const content = String(state.draftText || '').trim();
        if (!content || state.submitting) return;

        state.submitting = true;
        render();
        try {
          let imageUrl = null;
          if (state.draftPhotoFile) {
            imageUrl = await db.uploadSocialImage(user.id, state.draftPhotoFile);
          }
          const created = await db.createPost({
            authorId: user.id,
            world: state.draftWorld,
            postType: state.draftType,
            niche: state.draftNiche,
            content,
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
          state.composerExpanded = false;
          clearPhotoPreview();
          if (window.location.search) {
            window.history.replaceState({}, '', '/social');
          }
          showToast('Publicado na Praça Viva da EloLume!', 'success');
        } catch (err) {
          showToast(err?.message || 'Erro ao publicar no Mundo Social.', 'error');
        } finally {
          state.submitting = false;
          render();
        }
        return;
      }

      // 4. Novo Comentário
      const commentForm = event.target.closest('[data-comment-form]');
      if (commentForm) {
        event.preventDefault();
        const user = store.getState().user;
        if (!user) {
          openAuthModal('login');
          return;
        }
        const postId = commentForm.getAttribute('data-comment-form');
        const content = String(state.commentDraftByPost[postId] || '').trim();
        if (!content) return;

        try {
          const created = await db.createPostComment({ postId, authorId: user.id, content });
          state.commentsByPost[postId] = [...(state.commentsByPost[postId] || []), created];
          state.commentDraftByPost[postId] = '';
          state.posts = state.posts.map((p) =>
            p.id === postId ? { ...p, comments_count: Number(p.comments_count || 0) + 1 } : p
          );
          showToast('Resposta enviada!', 'success');
          render();
        } catch (err) {
          showToast(err?.message || 'Erro ao enviar resposta.', 'error');
        }
      }
    },
    { signal }
  );

  // Escape fecha modais
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        if (state.lightboxUrl) {
          state.lightboxUrl = '';
          render();
        } else if (state.publicMemberModal) {
          state.publicMemberModal = null;
          render();
        }
      }
    },
    { signal }
  );

  const unsubscribe = store.subscribe((next, prev) => {
    if (next.user?.id !== prev.user?.id) {
      state.savedPostIds = readLocalSet(savedKey(next.user?.id));
      state.hiddenPostIds = readLocalSet(hiddenKey(next.user?.id));
      loadFeed();
      loadNetworkData();
      loadDirectMessages({ silent: true });
    }
  });

  render();
  await Promise.all([loadFeed(), loadNetworkData(), loadDirectMessages({ silent: true })]);

  dmPollTimer = setInterval(() => {
    if (signal.aborted) return;
    if (store.getState().user) {
      loadDirectMessages({ silent: true });
    }
  }, 8000);

  return () => {
    clearPhotoPreview();
    clearTimeout(dmSearchTimeout);
    clearTimeout(searchDebounce);
    if (dmPollTimer) clearInterval(dmPollTimer);
    controller.abort();
    unsubscribe();
  };
}
