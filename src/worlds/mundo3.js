import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { openAuthModal } from '../components/authModal.js';
import { showToast } from '../components/toast.js';
import { getSession } from '../services/auth.js';
import { supabase } from '../services/supabase.js';

const OFFICIAL_TRACKS = [
  {
    id: 'matematica',
    slug: 'matematica',
    title: 'Matemática pela Raiz',
    area: 'Matemática',
    level: 'Iniciante',
    summary: 'Entenda frações, funções e taxas de variação pela intuição antes de decorar qualquer fórmula.',
    authorDisplayName: 'EloLume Oficial',
    isOfficial: true,
    isVerified: true,
    institutionId: null,
    institutionName: null,
    visibility: 'public',
    status: 'published',
    source: 'official',
    nodes: [
      {
        id: 'proporcao',
        step: 'Base 01',
        title: 'Proporção e Frações como Partes Reais',
        prereqId: null,
        summary:
          'Antes de fórmulas, fração é simplesmente dividir algo inteiro em partes iguais e contar quantas você pegou. Regra de três é apenas manter essa proporção intacta.',
        example:
          'Se 2 litros de tinta pintam 18 m², cada 1 litro pinta 9 m² — logo 5 litros pintam 45 m². É proporção direta, sem decoreba.',
        videoUrl: '',
        feynmanPrompt: 'Explique com suas palavras por que a regra de três funciona usando a ideia de proporção.',
        keywords: ['fração', 'parte', 'dividir', 'proporção', 'mesma', 'razão', 'regra', 'inteiro'],
        linkedBookId: null,
        linkedBookTitle: '',
        linkedPageNumber: null,
        linkedBookNote: '',
      },
      {
        id: 'funcao',
        step: 'Aula 02',
        title: 'Funções como Máquinas de Entrada e Saída',
        prereqId: 'proporcao',
        summary:
          'Uma função é uma regra clara que transforma cada entrada (x) em uma única saída (y). Ela modela qualquer relação de causa e efeito no mundo real.',
        example:
          'Em f(x) = 2x + 5, entra x = 3 e sai 11. O "2" diz o quanto a saída cresce a cada passo; o "+5" é o ponto de partida.',
        videoUrl: '',
        feynmanPrompt: 'Explique por que numa função uma mesma entrada (x) não pode gerar duas saídas diferentes.',
        keywords: ['entrada', 'saída', 'regra', 'máquina', 'transforma', 'única', 'x', 'y', 'causa'],
        linkedBookId: null,
        linkedBookTitle: '',
        linkedPageNumber: null,
        linkedBookNote: '',
      },
      {
        id: 'derivada',
        step: 'Aula 03',
        title: 'Taxa de Variação (A Intuição da Derivada)',
        prereqId: 'funcao',
        summary:
          'A derivada mede a velocidade exata com que uma função está mudando num instante específico — é a inclinação da curva naquele ponto.',
        example:
          'O velocímetro do carro mostra a derivada da posição no tempo: não a média da viagem inteira, mas o quão rápido você muda agora.',
        videoUrl: '',
        feynmanPrompt: 'Use o exemplo do velocímetro do carro para explicar a diferença entre velocidade média e derivada.',
        keywords: ['velocidade', 'mudança', 'taxa', 'instante', 'inclinação', 'curva', 'variação', 'ponto'],
        linkedBookId: null,
        linkedBookTitle: '',
        linkedPageNumber: null,
        linkedBookNote: '',
      },
    ],
  },
  {
    id: 'aprender',
    slug: 'aprender',
    title: 'Como Aprender Qualquer Coisa',
    area: 'Métodos de Estudo',
    level: 'Todos os níveis',
    summary: 'Substitua releitura passiva por recuperação ativa, Técnica Feynman e revisão espaçada 1/7/30 dias.',
    authorDisplayName: 'EloLume Oficial',
    isOfficial: true,
    isVerified: true,
    institutionId: null,
    institutionName: null,
    visibility: 'public',
    status: 'published',
    source: 'official',
    nodes: [
      {
        id: 'ativo',
        step: 'Base 01',
        title: 'Lembrança Ativa vs. Releitura Passiva',
        prereqId: null,
        summary:
          'Reler grifos cria a ilusão de domínio. O cérebro só fortalece uma trilha neural quando faz esforço real para puxar a resposta sem olhar a cola.',
        example:
          'Fechar o livro após 10 minutos e escrever 3 ideias de cabeça gera muito mais retenção do que reler o capítulo três vezes.',
        videoUrl: '',
        feynmanPrompt: 'Por que fechar o caderno e tentar lembrar de cabeça funciona melhor do que reler o texto?',
        keywords: ['esforço', 'lembrar', 'puxar', 'cabeça', 'memória', 'ilusão', 'reler', 'ativo', 'fechar'],
        linkedBookId: null,
        linkedBookTitle: '',
        linkedPageNumber: null,
        linkedBookNote: '',
      },
      {
        id: 'feynman-metodo',
        step: 'Aula 02',
        title: 'Técnica Feynman (Explicar Simples)',
        prereqId: 'ativo',
        summary:
          'Se você não consegue explicar um conceito em linguagem simples para alguém leigo, encontrou exatamente o ponto onde ainda há uma lacuna.',
        example:
          'Ao tentar explicar "memória RAM" sem usar siglas técnicas, você descobre na hora se entendeu de verdade ou se só decorou a frase.',
        videoUrl: '',
        feynmanPrompt: 'Como a Técnica Feynman ajuda você a descobrir exatamente onde está sua dúvida real?',
        keywords: ['simples', 'explicar', 'lacuna', 'buraco', 'próprias palavras', 'entendeu', 'decorou'],
        linkedBookId: null,
        linkedBookTitle: '',
        linkedPageNumber: null,
        linkedBookNote: '',
      },
      {
        id: 'espacada',
        step: 'Aula 03',
        title: 'Revisão Espaçada (1 · 7 · 30 dias)',
        prereqId: 'feynman-metodo',
        summary:
          'Revisar logo antes de esquecer — em intervalos crescentes de 1, 7 e 30 dias — move o conhecimento da memória curta para a memória de longo prazo.',
        example:
          'Em vez de estudar 4 horas na véspera da prova, 15 minutos no dia seguinte, na semana seguinte e no mês seguinte fixam o tema por anos.',
        videoUrl: '',
        feynmanPrompt: 'Por que revisar em intervalos crescentes (1, 7 e 30 dias) fixa mais do que estudar tudo de uma vez?',
        keywords: ['intervalo', 'esquecer', 'longo prazo', 'dias', 'revisar', 'memória', 'crescente'],
        linkedBookId: null,
        linkedBookTitle: '',
        linkedPageNumber: null,
        linkedBookNote: '',
      },
    ],
  },
];

const AREAS = ['Todas', 'Matemática', 'Física', 'Ciências', 'Redação', 'Humanas', 'Idiomas', 'Métodos de Estudo', 'Engenharia', 'Outro'];

function slugify(str) {
  return (
    String(str || 'trilha')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) +
    '-' +
    Math.random().toString(36).slice(2, 6)
  );
}

function getYoutubeEmbedUrl(url) {
  if (!url) return '';
  try {
    const u = new URL(url.trim());
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : '';
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${encodeURIComponent(v)}`;
      if (u.pathname.startsWith('/embed/')) {
        const id = u.pathname.split('/embed/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${encodeURIComponent(id)}` : '';
      }
    }
  } catch {
    return '';
  }
  return '';
}

function roleLabel(role) {
  const map = {
    institution_admin: 'Admin da Instituição',
    institution_curator: 'Curador Institucional',
    professor: 'Professor',
    student: 'Aluno',
  };
  return map[role] || role;
}

function formatClock(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const m = String(Math.floor(s / 60)).padStart(2, '0');
  const rem = String(s % 60).padStart(2, '0');
  return `${m}:${rem}`;
}

function formatNextReviewLabel(isoDate) {
  if (!isoDate) return 'Revisar hoje';
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime())) return 'Revisar hoje';
  const diffDays = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Revisar hoje';
  if (diffDays === 1) return 'Em 1 dia';
  return `Em ${diffDays} dias`;
}

function ensureEduStyles() {
  if (document.getElementById('elolume-edu-v2-styles')) return;
  const style = document.createElement('style');
  style.id = 'elolume-edu-v2-styles';
  style.textContent = `
    .edu2-wrap { max-width: 1120px; margin: 0 auto; padding: 12px 0 48px; color: #0f172a; }
    .edu2-hero {
      background: linear-gradient(135deg, #102422 0%, #163331 52%, #182a3d 100%);
      color: #f8fafc; border-radius: 20px; padding: 24px 26px; margin-bottom: 16px;
      border: 1px solid rgba(255,255,255,0.08); box-shadow: 0 12px 28px rgba(15,23,42,0.14);
    }
    .edu2-hero-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 12px; }
    .edu2-badge {
      display: inline-flex; align-items: center; gap: 8px; padding: 5px 12px; border-radius: 999px;
      font-size: 12px; font-weight: 700; background: rgba(255,255,255,0.09); border: 1px solid rgba(255,255,255,0.16); color: #e2f2ee;
    }
    .edu2-dot { width: 8px; height: 8px; border-radius: 50%; background: #6ee7c8; box-shadow: 0 0 8px rgba(110,231,200,0.8); display: inline-block; }
    .edu2-hero h1 { font-size: clamp(21px, 2.8vw, 28px); margin: 0 0 6px; font-weight: 800; letter-spacing: -0.02em; }
    .edu2-hero p { margin: 0; color: rgba(226,236,240,0.85); max-width: 720px; font-size: 14.5px; line-height: 1.5; }
    .edu2-tabs {
      display: flex; gap: 8px; flex-wrap: wrap; background: #fff; border: 1px solid #dce3ee;
      border-radius: 14px; padding: 7px; margin-bottom: 16px;
    }
    .edu2-tab {
      border: none; background: transparent; color: #475569; font-weight: 700; font-size: 13.5px;
      padding: 8px 14px; border-radius: 10px; cursor: pointer; display: inline-flex; align-items: center; gap: 7px;
    }
    .edu2-tab.active { background: #eef6f4; color: #1a544b; box-shadow: inset 0 0 0 1px #c2dfd8; }
    .edu2-pill { font-size: 11px; padding: 1px 7px; border-radius: 999px; background: #e8edf4; color: #475569; }
    .edu2-tab.active .edu2-pill { background: #1e5c55; color: #fff; }
    .edu2-bridge {
      background: linear-gradient(125deg, #f5f7fc 0%, #ebf1f9 100%); border: 1px solid #d2deee;
      border-radius: 14px; padding: 14px 16px; display: flex; justify-content: space-between; align-items: center;
      gap: 12px; flex-wrap: wrap; margin-bottom: 16px;
    }
    .edu2-bridge h3 { margin: 0; font-size: 14.5px; color: #1f3659; }
    .edu2-bridge p { margin: 2px 0 0; font-size: 13px; color: #475569; }
    .edu2-btn {
      border: none; border-radius: 10px; padding: 9px 14px; font-weight: 700; font-size: 13px;
      cursor: pointer; display: inline-flex; align-items: center; gap: 7px;
    }
    .edu2-btn-primary { background: linear-gradient(135deg, #236c5e 0%, #184e49 100%); color: #fff; }
    .edu2-btn-tech { background: linear-gradient(135deg, #335584 0%, #1f3659 100%); color: #fff; }
    .edu2-btn-outline { background: #fff; color: #0f172a; border: 1px solid #d4dce8; }
    .edu2-btn-ghost { background: rgba(255,255,255,0.1); color: #fff; border: 1px solid rgba(255,255,255,0.2); }
    .edu2-filters { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
    .edu2-chip {
      border: 1px solid #dce3ee; background: #fff; color: #475569; padding: 6px 13px;
      border-radius: 999px; font-size: 12.5px; font-weight: 600; cursor: pointer;
    }
    .edu2-chip.active { background: #1e293b; color: #fff; border-color: #1e293b; }
    .edu2-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 14px; }
    .edu2-card {
      background: #fff; border: 1px solid #dce3ee; border-radius: 16px; padding: 18px;
      display: flex; flex-direction: column; gap: 10px; box-shadow: 0 2px 10px rgba(15,23,42,0.04);
    }
    .edu2-card h2 { margin: 0; font-size: 17px; line-height: 1.3; }
    .edu2-card p { margin: 0; font-size: 13.5px; color: #475569; flex: 1; }
    .edu2-meta { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
    .edu2-tag {
      font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em;
      padding: 3px 9px; border-radius: 999px; background: #eef6f4; color: #1a544b; border: 1px solid #c2dfd8;
    }
    .edu2-origin { font-size: 11.5px; font-weight: 700; padding: 3px 9px; border-radius: 999px; }
    .edu2-origin-official { background: #fdf8eb; color: #7c5617; border: 1px solid #e9d5a1; }
    .edu2-origin-inst { background: #eef3fb; color: #1f3659; border: 1px solid #c7d6ec; }
    .edu2-origin-indep { background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; }
    .edu2-detail { display: grid; grid-template-columns: 320px 1fr; gap: 16px; align-items: start; }
    @media (max-width: 860px) { .edu2-detail { grid-template-columns: 1fr; } }
    .edu2-panel { background: #fff; border: 1px solid #dce3ee; border-radius: 16px; padding: 18px; }
    .edu2-node {
      border: 1px solid #dce3ee; border-radius: 12px; padding: 11px 13px; cursor: pointer;
      background: #f8fafc; margin-bottom: 8px;
    }
    .edu2-node.active { background: #eef6f4; border-color: #236c5e; }
    .edu2-node.done { border-color: #6ab5a4; }
    .edu2-video { margin: 14px 0; border-radius: 12px; overflow: hidden; border: 1px solid #dce3ee; background: #0f172a; }
    .edu2-video iframe { width: 100%; aspect-ratio: 16 / 9; border: 0; display: block; }
    .edu2-book-card {
      margin: 14px 0; padding: 14px 16px; border-radius: 12px;
      background: linear-gradient(135deg, #fdfaf2 0%, #f7f0df 100%); border: 1px solid #e5d5ad;
      display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;
    }
    .edu2-feynman { background: #f2f8f6; border: 1px solid #c9e2dc; border-radius: 14px; padding: 16px; margin-top: 16px; }
    .edu2-field { margin-bottom: 11px; }
    .edu2-field label { display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 4px; }
    .edu2-field input, .edu2-field textarea, .edu2-field select {
      width: 100%; border: 1px solid #cfd8e5; border-radius: 10px; padding: 9px 11px;
      font-family: inherit; font-size: 13.5px; background: #fff; color: #0f172a;
    }
    .edu2-two-col { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 16px; align-items: start; }
    @media (max-width: 860px) { .edu2-two-col { grid-template-columns: 1fr; } }
    .edu2-fb { margin-top: 10px; padding: 10px 12px; border-radius: 10px; font-size: 13.5px; }
    .edu2-fb-ok { background: #e6f4ef; color: #164e44; border: 1px solid #a8d5c8; }
    .edu2-fb-warn { background: #fdf6e7; color: #7c5617; border: 1px solid #e9d5a1; }
  `;
  document.head.appendChild(style);
}

export function mount(stageElement, context = {}) {
  ensureEduStyles();

  const store = context?.store;
  const controller = new AbortController();
  const { signal } = controller;

  const urlParams = new URLSearchParams(window.location.search);
  const initialTrackParam = urlParams.get('track');
  const initialLessonParam = urlParams.get('lesson');

  const state = {
    activeTab: 'vitrine', // 'vitrine' | 'studio' | 'instituicao' | 'caderno' | 'salas'
    selectedArea: 'Todas',
    openedTrackId: initialTrackParam || null,
    selectedNodeId: initialLessonParam || null,

    // Dados reais do Supabase
    dbTracks: [],
    myMemberships: [], // [{ institution_id, role, status, institution: { id, name, slug, institution_type } }]
    pendingInstTracks: [],
    availableBooks: [], // livros publicados da Biblioteca Viva para vincular na aula
    loadingCloud: false,

    // Progresso & Feynman
    masteredMap: {},
    feynmanText: '',
    feynmanLoading: false,
    feynmanFeedback: null,

    // Estúdio do Educador
    stTitle: '',
    stArea: 'Matemática',
    stLevel: 'Iniciante',
    stSummary: '',
    stInstitutionId: '', // '' = Educador Independente
    stVisibility: 'public',
    stDraftLessons: [],
    stLTitle: '',
    stLVideo: '',
    stLBody: '',
    stLFeynman: '',
    stLBookId: '',
    stLPageNum: '',
    stLBookNote: '',
    stSaving: false,

    // Convite Institucional
    inviteCode: '',
    redeemingInvite: false,

    // Caderno Vivo (Supabase)
    flashcards: [],
    savingCard: false,
    newFront: '',
    newBack: '',
    flippedIds: new Set(),

    // Salas de Foco (Supabase)
    rooms: [],
    creatingRoom: false,
    newRoomTitle: '',
    pomodoroSeconds: 25 * 60,
    pomodoroRunning: false,
    pomodoroGoal: 'Estudar pela raiz e validar no Teste Feynman',
    pomodoroInterval: null,
  };

  function getUser() {
    return store?.getState ? store.getState().user : null;
  }

  function getProfile() {
    return store?.getState ? store.getState().profile : null;
  }

  function getAllTracks() {
    const publishedDb = state.dbTracks.filter((t) => t.status === 'published');
    return [...publishedDb, ...OFFICIAL_TRACKS];
  }

  function getOpenedTrack() {
    if (!state.openedTrackId) return null;
    return (
      getAllTracks().find((t) => t.id === state.openedTrackId || t.slug === state.openedTrackId) ||
      state.dbTracks.find((t) => t.id === state.openedTrackId) ||
      null
    );
  }

  function getSelectedNode(track) {
    if (!track || !track.nodes?.length) return null;
    return track.nodes.find((n) => n.id === state.selectedNodeId) || track.nodes[0];
  }

  function isMastered(trackId, nodeId) {
    return Boolean(state.masteredMap[`${trackId}:${nodeId}`]);
  }

  function getCuratorInstitutionIds() {
    return state.myMemberships
      .filter((m) => m.status === 'active' && (m.role === 'institution_admin' || m.role === 'institution_curator'))
      .map((m) => m.institution_id);
  }

  function getEducatorMemberships() {
    return state.myMemberships.filter(
      (m) =>
        m.status === 'active' &&
        (m.role === 'professor' || m.role === 'institution_admin' || m.role === 'institution_curator')
    );
  }

  async function loadCloudData() {
    if (!supabase) return;
    const user = getUser();
    state.loadingCloud = true;

    try {
      const [tracksRes, booksRes, roomsRes] = await Promise.all([
        supabase
          .from('edu_tracks')
          .select(
            'id, slug, title, area, level, summary, author_id, author_display_name, is_official_elolume, is_verified_educator, institution_id, visibility, status, institutions(id, name, slug, institution_type), edu_lessons(id, position, prerequisite_lesson_id, title, summary, body_markdown, video_url, feynman_prompt, linked_book_id, linked_book_title, linked_chapter_id, linked_page_number, linked_book_note)'
          )
          .order('created_at', { ascending: false })
          .limit(60),
        supabase
          .from('books')
          .select('id, title')
          .eq('status', 'published')
          .order('title', { ascending: true })
          .limit(80),
        supabase
          .from('edu_study_rooms')
          .select('id, creator_id, creator_name, title, topic, focus_minutes, created_at')
          .order('created_at', { ascending: false })
          .limit(12),
      ]);

      if (!tracksRes.error && Array.isArray(tracksRes.data)) {
        state.dbTracks = tracksRes.data.map((row) => {
          const sortedLessons = (row.edu_lessons || [])
            .slice()
            .sort((a, b) => (a.position || 0) - (b.position || 0));
          return {
            id: row.id,
            slug: row.slug,
            title: row.title,
            area: row.area,
            level: row.level || 'Iniciante',
            summary: row.summary || '',
            authorId: row.author_id,
            authorDisplayName: row.author_display_name || 'Educador EloLume',
            isOfficial: Boolean(row.is_official_elolume),
            isVerified: Boolean(row.is_verified_educator),
            institutionId: row.institution_id || null,
            institutionName: row.institutions?.name || null,
            visibility: row.visibility || 'public',
            status: row.status || 'published',
            source: 'db',
            nodes: sortedLessons.map((l, idx) => ({
              id: l.id,
              step: `Aula ${String(idx + 1).padStart(2, '0')}`,
              title: l.title,
              prereqId: l.prerequisite_lesson_id || (idx > 0 ? sortedLessons[idx - 1].id : null),
              summary: l.body_markdown || l.summary || '',
              example: '',
              videoUrl: l.video_url || '',
              feynmanPrompt: l.feynman_prompt || 'Explique com suas próprias palavras o conceito principal desta aula.',
              keywords: [],
              linkedBookId: l.linked_book_id || null,
              linkedBookTitle: l.linked_book_title || '',
              linkedPageNumber: l.linked_page_number || null,
              linkedBookNote: l.linked_book_note || '',
            })),
          };
        });
      }

      if (!booksRes.error && Array.isArray(booksRes.data)) {
        state.availableBooks = booksRes.data;
      }

      if (!roomsRes.error && Array.isArray(roomsRes.data)) {
        state.rooms = roomsRes.data;
      }

      if (user) {
        const [progRes, fcRes, memRes] = await Promise.all([
          supabase.from('edu_node_progress').select('track_id, node_id, mastered').eq('user_id', user.id),
          supabase
            .from('edu_flashcards')
            .select('id, track_title, front, back, interval_days, next_review_at, created_at')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false }),
          supabase
            .from('institution_members')
            .select('id, institution_id, role, status, verification_method, institutions(id, name, slug, institution_type)')
            .eq('user_id', user.id)
            .eq('status', 'active'),
        ]);

        if (!progRes.error && Array.isArray(progRes.data)) {
          const map = {};
          progRes.data.forEach((p) => {
            if (p.mastered) map[`${p.track_id}:${p.node_id}`] = true;
          });
          state.masteredMap = map;
        }
        if (!fcRes.error && Array.isArray(fcRes.data)) {
          state.flashcards = fcRes.data;
        }
        if (!memRes.error && Array.isArray(memRes.data)) {
          state.myMemberships = memRes.data;
        }

        const curatorIds = getCuratorInstitutionIds();
        state.pendingInstTracks = state.dbTracks.filter(
          (t) => t.status === 'pending_institution_review' && t.institutionId && curatorIds.includes(t.institutionId)
        );
      } else {
        state.myMemberships = [];
        state.pendingInstTracks = [];
      }
    } catch {
      // mantém estado local seguro
    } finally {
      state.loadingCloud = false;
      render();
    }
  }

  async function evaluateFeynman(track, node) {
    const answer = state.feynmanText.trim();
    if (answer.length < 20) {
      state.feynmanFeedback = {
        ok: false,
        text: 'Escreva um pouco mais com suas próprias palavras (pelo menos uma frase completa explicando o porquê).',
      };
      render();
      return;
    }

    state.feynmanLoading = true;
    state.feynmanFeedback = null;
    render();

    let passed = false;
    let feedbackText = '';

    try {
      const session = await getSession();
      const token = session?.access_token;
      if (token) {
        const res = await fetch('/api/lumi', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: `Avalie esta explicação no Método Feynman sobre a aula "${node.title}" (Trilha: ${track.title}).\nPergunta da aula: ${node.feynmanPrompt}\nResposta do aluno: "${answer}"\nResponda começando com [DOMINADO] se o aluno demonstrou entendimento real com as próprias palavras, ou [REVISAR] se houver lacuna conceitual, seguido de um feedback curto e direto em português (máx. 3 linhas).`,
            history: [],
            context: { world: 'educacao', userName: getProfile()?.full_name || 'Estudante' },
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const reply = String(data?.reply || data?.message || '').trim();
          if (reply) {
            passed = reply.toUpperCase().includes('[DOMINADO]');
            feedbackText = reply.replace(/\[DOMINADO\]|\[REVISAR\]/gi, '').trim();
          }
        }
      }
    } catch {
      // fallback pedagógico local abaixo
    }

    if (!feedbackText) {
      const lower = answer.toLowerCase();
      const hits = (node.keywords || []).filter((k) => lower.includes(k)).length;
      passed = answer.length >= 45 && (node.keywords?.length ? hits >= 1 : true);
      feedbackText = passed
        ? 'Boa explicação! Você conectou a ideia com suas próprias palavras. Aula marcada como dominada.'
        : 'Ainda ficou curto ou vago. Tente explicar o porquê com um exemplo concreto do dia a dia.';
    }

    state.feynmanLoading = false;
    state.feynmanFeedback = { ok: passed, text: feedbackText };

    if (passed) {
      state.masteredMap[`${track.id}:${node.id}`] = true;
      const user = getUser();
      if (user && supabase) {
        supabase
          .from('edu_node_progress')
          .upsert(
            {
              user_id: user.id,
              track_id: track.id,
              node_id: node.id,
              mastered: true,
              feynman_answer: answer,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,track_id,node_id' }
          )
          .catch(() => {});
      }
      showToast('Aula marcada como Dominada no Mapa pela Raiz!', 'success');
    }
    render();
  }

  function renderOriginBadge(track) {
    if (track.isOfficial) {
      return `<span class="edu2-origin edu2-origin-official">● EloLume Oficial</span>`;
    }
    if (track.institutionName) {
      const excl = track.visibility === 'institution_only' ? ' · Exclusivo' : '';
      return `<span class="edu2-origin edu2-origin-inst">${escapeText(track.institutionName)}${excl}</span>`;
    }
    if (track.isVerified) {
      return `<span class="edu2-origin edu2-origin-official">✓ Educador Verificado</span>`;
    }
    return `<span class="edu2-origin edu2-origin-indep">Educador Independente</span>`;
  }

  function renderVitrine() {
    const allTracks = getAllTracks();
    const filtered =
      state.selectedArea === 'Todas'
        ? allTracks
        : allTracks.filter((t) => (t.area || '').toLowerCase() === state.selectedArea.toLowerCase());

    return `
      <div class="edu2-bridge">
        <div>
          <h3>Procurando o Curso Completo de Computação (87 aulas + Laboratórios)?</h3>
          <p>Ele mora no <strong>Mundo Tecnologia</strong>, junto com o Raio-X Vivo, portas lógicas e simuladores práticos.</p>
        </div>
        <button class="edu2-btn edu2-btn-tech" data-edu-nav="/tecnologia">Ir para Mundo Tecnologia →</button>
      </div>

      <div class="edu2-filters">
        ${AREAS.map(
          (area) => `
          <button class="edu2-chip ${state.selectedArea === area ? 'active' : ''}" data-edu-area="${escapeText(area)}">${escapeText(area)}</button>
        `
        ).join('')}
      </div>

      <div class="edu2-grid">
        ${
          filtered.length
            ? filtered
                .map(
                  (t) => `
          <article class="edu2-card">
            <div class="edu2-meta">
              <span class="edu2-tag">${escapeText(t.area)} · ${escapeText(t.level)}</span>
              ${renderOriginBadge(t)}
            </div>
            <h2>${escapeText(t.title)}</h2>
            <p>${escapeText(t.summary || 'Trilha estruturada pela raiz com validação Feynman.')}</p>
            <div style="font-size:12.5px; color:#475569; border-top:1px solid #eef2f7; padding-top:8px;">
              Por <strong>${escapeText(t.authorDisplayName)}</strong> · ${t.nodes.length} aula(s)
            </div>
            <div style="display:flex; justify-content:flex-end;">
              <button class="edu2-btn edu2-btn-primary" data-edu-open-track="${escapeText(t.id)}">Abrir trilha →</button>
            </div>
          </article>
        `
                )
                .join('')
            : `<div class="edu2-panel" style="grid-column:1/-1; text-align:center; color:#64748b;">Nenhuma trilha publicada nesta área ainda. Crie a primeira no Estúdio do Educador!</div>`
        }
      </div>
    `;
  }

  function renderTrackDetail(track) {
    const node = getSelectedNode(track);
    if (!node) {
      return `<div class="edu2-panel"><button class="edu2-btn edu2-btn-outline" data-edu-close-track>← Voltar</button><p style="margin-top:12px;">Esta trilha ainda não possui aulas.</p></div>`;
    }

    const embedUrl = getYoutubeEmbedUrl(node.videoUrl);
    const hasPrereq = Boolean(node.prereqId);
    const returnUrl = `/educacao?track=${encodeURIComponent(track.id)}&lesson=${encodeURIComponent(node.id)}`;
    const bookHref = node.linkedBookId
      ? `/editorial?view=reader&book=${encodeURIComponent(node.linkedBookId)}&returnTo=${encodeURIComponent(returnUrl)}&returnLabel=${encodeURIComponent(node.title)}${node.linkedPageNumber ? `&page=${encodeURIComponent(node.linkedPageNumber)}` : ''}`
      : '';

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
        <button class="edu2-btn edu2-btn-outline" data-edu-close-track>← Voltar para Trilhas</button>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span style="font-size:13px; color:#475569;">Por <strong>${escapeText(track.authorDisplayName)}</strong></span>
          ${renderOriginBadge(track)}
        </div>
      </div>

      <div class="edu2-detail">
        <div class="edu2-panel">
          <div style="font-size:11.5px; font-weight:800; color:#1a544b; text-transform:uppercase;">Mapa pela Raiz</div>
          <h3 style="margin:4px 0 6px; font-size:17px;">${escapeText(track.title)}</h3>
          <p style="margin:0 0 12px; font-size:12.5px; color:#64748b;">Selecione uma aula. Se travar, volte para a base anterior.</p>
          ${track.nodes
            .map((n) => {
              const done = isMastered(track.id, n.id);
              return `
              <div class="edu2-node ${n.id === node.id ? 'active' : ''} ${done ? 'done' : ''}" data-edu-select-node="${escapeText(n.id)}">
                <div style="display:flex; justify-content:space-between; font-size:11px; font-weight:800; color:#1a544b;">
                  <span>${escapeText(n.step)}</span>
                  <span>${done ? '✓ Dominada' : n.prereqId ? 'Com base anterior' : 'Raiz'}</span>
                </div>
                <div style="font-size:14px; font-weight:700; margin-top:2px;">${escapeText(n.title)}</div>
              </div>
            `;
            })
            .join('')}
        </div>

        <div class="edu2-panel">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
            <span class="edu2-tag">${escapeText(node.step)}</span>
            ${
              hasPrereq
                ? `<button class="edu2-btn edu2-btn-outline" data-edu-select-node="${escapeText(node.prereqId)}">← Travou? Voltar para a base</button>`
                : ''
            }
          </div>

          <h2 style="margin:10px 0 8px; font-size:21px;">${escapeText(node.title)}</h2>

          ${
            embedUrl
              ? `<div class="edu2-video"><iframe src="${embedUrl}" title="${escapeText(node.title)}" allowfullscreen loading="lazy"></iframe></div>`
              : node.videoUrl
                ? `<div style="margin:10px 0;"><a href="${escapeText(node.videoUrl)}" target="_blank" rel="noopener noreferrer" class="edu2-btn edu2-btn-outline">▶ Abrir vídeo da aula</a></div>`
                : ''
          }

          <div style="font-size:14.5px; color:#1e293b; line-height:1.65; white-space:pre-line;">${escapeText(node.summary)}</div>
          ${
            node.example
              ? `<div style="margin-top:12px; padding:12px 14px; border-radius:11px; background:#f8fafc; border:1px solid #e2e8f0; font-size:13.5px; color:#334155;"><strong>Exemplo concreto:</strong> ${escapeText(node.example)}</div>`
              : ''
          }

          ${
            node.linkedBookId
              ? `
            <div class="edu2-book-card">
              <div>
                <div style="font-size:11px; font-weight:800; color:#7c5617; text-transform:uppercase;">Leitura indicada na Biblioteca Viva</div>
                <div style="font-size:14.5px; font-weight:700; color:#0f172a; margin-top:2px;">
                  ${escapeText(node.linkedBookTitle || 'Livro vinculado na Biblioteca Viva')}${node.linkedPageNumber ? ` · Página ${escapeText(String(node.linkedPageNumber))}` : ''}
                </div>
                ${node.linkedBookNote ? `<div style="font-size:12.5px; color:#475569; margin-top:2px;">${escapeText(node.linkedBookNote)}</div>` : ''}
              </div>
              <button class="edu2-btn edu2-btn-primary" data-edu-nav="${escapeText(bookHref)}">Abrir livro direto na Biblioteca →</button>
            </div>
          `
              : ''
          }

          <div class="edu2-feynman">
            <h4 style="margin:0 0 6px; font-size:15px; color:#1a544b;">Teste Feynman · LumeAI</h4>
            <p style="margin:0 0 10px; font-size:13.5px; color:#334155;">${escapeText(node.feynmanPrompt)}</p>
            <textarea id="edu-feynman-input" rows="3" placeholder="Explique com suas próprias palavras, como se estivesse ensinando alguém...">${escapeText(state.feynmanText)}</textarea>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-top:10px;">
              <button class="edu2-btn edu2-btn-primary" id="edu-feynman-submit" ${state.feynmanLoading ? 'disabled' : ''}>
                ${state.feynmanLoading ? 'LumeAI avaliando...' : 'Validar entendimento com LumeAI'}
              </button>
              <button class="edu2-btn edu2-btn-outline" data-edu-nav="/social?type=duvida&world=educacao&draft=${encodeURIComponent(`Dúvida na aula "${node.title}" (${track.title}): `)}">
                Tirar dúvida no Mundo Social
              </button>
            </div>
            ${
              state.feynmanFeedback
                ? `<div class="edu2-fb ${state.feynmanFeedback.ok ? 'edu2-fb-ok' : 'edu2-fb-warn'}">${escapeText(state.feynmanFeedback.text)}</div>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderStudio() {
    const user = getUser();
    if (!user) {
      return `
        <div class="edu2-panel" style="text-align:center; padding:32px;">
          <h2 style="margin:0 0 8px;">Estúdio do Educador</h2>
          <p style="color:#475569; margin:0 0 16px;">Entre na sua conta EloLume para criar trilhas independentes ou enviar aulas para sua instituição.</p>
          <button class="edu2-btn edu2-btn-primary" id="edu-open-auth">Entrar / Criar Conta</button>
        </div>
      `;
    }

    const eduMemberships = getEducatorMemberships();
    const selectedMem = eduMemberships.find((m) => m.institution_id === state.stInstitutionId) || null;
    const isInstCurator =
      selectedMem && (selectedMem.role === 'institution_admin' || selectedMem.role === 'institution_curator');

    return `
      <div class="edu2-two-col">
        <div class="edu2-panel">
          <span class="edu2-tag">Estúdio do Educador</span>
          <h2 style="margin:6px 0 12px; font-size:19px;">Criar nova Trilha de Aulas</h2>

          <div class="edu2-field">
            <label>Origem da publicação</label>
            <select id="st-institution">
              <option value="" ${!state.stInstitutionId ? 'selected' : ''}>Educador Independente (publicação direta na vitrine pública)</option>
              ${eduMemberships
                .map(
                  (m) => `
                <option value="${escapeText(m.institution_id)}" ${state.stInstitutionId === m.institution_id ? 'selected' : ''}>
                  ${escapeText(m.institutions?.name || 'Instituição')} · ${escapeText(roleLabel(m.role))}
                </option>
              `
                )
                .join('')}
            </select>
          </div>

          ${
            state.stInstitutionId
              ? `
            <div class="edu2-field">
              <label>Visibilidade institucional</label>
              <select id="st-visibility">
                <option value="institution_only" ${state.stVisibility === 'institution_only' ? 'selected' : ''}>Exclusivo para membros da instituição</option>
                <option value="public" ${state.stVisibility === 'public' ? 'selected' : ''}>Público na EloLume (com selo da instituição)</option>
              </select>
            </div>
          `
              : ''
          }

          <div class="edu2-field">
            <label>Título da Trilha</label>
            <input id="st-title" value="${escapeText(state.stTitle)}" placeholder="Ex.: Resistência dos Materiais pela Raiz" />
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="edu2-field">
              <label>Área</label>
              <select id="st-area">
                ${AREAS.filter((a) => a !== 'Todas')
                  .map((a) => `<option value="${escapeText(a)}" ${state.stArea === a ? 'selected' : ''}>${escapeText(a)}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="edu2-field">
              <label>Nível</label>
              <select id="st-level">
                ${['Iniciante', 'Intermediário', 'Avançado', 'Universitário']
                  .map((lv) => `<option value="${lv}" ${state.stLevel === lv ? 'selected' : ''}>${lv}</option>`)
                  .join('')}
              </select>
            </div>
          </div>

          <div class="edu2-field">
            <label>Resumo curto da trilha</label>
            <textarea id="st-summary" rows="2" placeholder="O que o aluno vai dominar de verdade nesta trilha?">${escapeText(state.stSummary)}</textarea>
          </div>

          <div style="border-top:1px solid #e2e8f0; margin-top:14px; padding-top:14px;">
            <h3 style="margin:0 0 10px; font-size:15px;">Adicionar Aula na Trilha</h3>
            <div class="edu2-field">
              <label>Título da Aula</label>
              <input id="st-l-title" value="${escapeText(state.stLTitle)}" placeholder="Ex.: Aula 1 — Equilíbrio de Forças" />
            </div>
            <div class="edu2-field">
              <label>Link de Vídeo YouTube (opcional)</label>
              <input id="st-l-video" value="${escapeText(state.stLVideo)}" placeholder="https://youtube.com/watch?v=..." />
            </div>
            <div class="edu2-field">
              <label>Conteúdo da Aula</label>
              <textarea id="st-l-body" rows="3" placeholder="Explique o conceito pela raiz, passo a passo...">${escapeText(state.stLBody)}</textarea>
            </div>
            <div class="edu2-field">
              <label>Pergunta do Teste Feynman (para a LumeAI avaliar o aluno)</label>
              <input id="st-l-feynman" value="${escapeText(state.stLFeynman)}" placeholder="Ex.: Explique com suas palavras o que garante o equilíbrio estático." />
            </div>
            <div style="display:grid; grid-template-columns:1.4fr 0.6fr; gap:10px;">
              <div class="edu2-field">
                <label>Livro da Biblioteca Viva (opcional — abre em 1 clique)</label>
                <select id="st-l-book">
                  <option value="">Nenhum livro vinculado</option>
                  ${state.availableBooks
                    .map(
                      (b) => `<option value="${escapeText(b.id)}" ${state.stLBookId === b.id ? 'selected' : ''}>${escapeText(b.title)}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="edu2-field">
                <label>Página (opcional)</label>
                <input id="st-l-page" type="number" min="1" value="${escapeText(state.stLPageNum)}" placeholder="Ex.: 12" />
              </div>
            </div>
            <div class="edu2-field">
              <label>Orientação de pesquisa no livro (opcional)</label>
              <input id="st-l-book-note" value="${escapeText(state.stLBookNote)}" placeholder="Ex.: Leia a seção de exemplos resolvidos antes do teste." />
            </div>
            <button class="edu2-btn edu2-btn-outline" id="st-add-lesson" style="width:100%; justify-content:center;">+ Adicionar Aula à Lista</button>
          </div>
        </div>

        <div class="edu2-panel">
          <h3 style="margin:0 0 6px; font-size:17px;">Aulas desta Trilha (${state.stDraftLessons.length})</h3>
          <p style="margin:0 0 12px; font-size:13px; color:#64748b;">Cada aula entra encadeada na sequência de pré-requisito do Mapa pela Raiz.</p>

          ${
            state.stDraftLessons.length
              ? state.stDraftLessons
                  .map(
                    (l, idx) => `
              <div style="border:1px solid #dce3ee; border-radius:11px; padding:10px 12px; margin-bottom:8px; background:#f8fafc;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <strong style="font-size:13.5px;">Aula ${idx + 1}: ${escapeText(l.title)}</strong>
                  <button class="edu2-btn edu2-btn-outline" data-st-del-lesson="${idx}" style="padding:3px 8px; font-size:11.5px;">Remover</button>
                </div>
                <div style="font-size:12px; color:#64748b; margin-top:4px;">
                  ${l.videoUrl ? '▶ Vídeo YouTube' : 'Texto'} ${l.linkedBookTitle ? `· Livro: ${escapeText(l.linkedBookTitle)}` : ''}
                </div>
              </div>
            `
                  )
                  .join('')
              : `<div style="padding:18px; border:1px dashed #cbd5e1; border-radius:12px; text-align:center; color:#64748b; font-size:13px;">Adicione pelo menos 1 aula à esquerda.</div>`
          }

          <div style="margin-top:16px; display:flex; flex-direction:column; gap:8px;">
            ${
              state.stInstitutionId && !isInstCurator
                ? `<button class="edu2-btn edu2-btn-primary" id="st-submit-review" ${state.stSaving ? 'disabled' : ''} style="justify-content:center;">
                    ${state.stSaving ? 'Enviando...' : 'Enviar para Curadoria da Instituição'}
                  </button>`
                : `<button class="edu2-btn edu2-btn-primary" id="st-publish-now" ${state.stSaving ? 'disabled' : ''} style="justify-content:center;">
                    ${state.stSaving ? 'Publicando...' : state.stInstitutionId ? 'Publicar pela Instituição' : 'Publicar Trilha na Vitrine'}
                  </button>`
            }
            <button class="edu2-btn edu2-btn-outline" id="st-save-draft" ${state.stSaving ? 'disabled' : ''} style="justify-content:center;">
              Salvar como Rascunho Privado
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderInstituicao() {
    const user = getUser();
    if (!user) {
      return `
        <div class="edu2-panel" style="text-align:center; padding:32px;">
          <h2 style="margin:0 0 8px;">Vínculo Institucional</h2>
          <p style="color:#475569; margin:0 0 16px;">Faça login para ativar seu código de convite de escola ou universidade parceira.</p>
          <button class="edu2-btn edu2-btn-primary" id="edu-open-auth">Entrar / Criar Conta</button>
        </div>
      `;
    }

    return `
      <div class="edu2-two-col">
        <div class="edu2-panel">
          <span class="edu2-tag">Autenticação Institucional</span>
          <h2 style="margin:6px 0 8px; font-size:19px;">Ativar código da sua Escola ou Universidade</h2>
          <p style="font-size:13.5px; color:#475569; margin:0 0 14px;">
            Recebeu um código de convite da coordenação? Ative aqui para liberar o acesso único às trilhas e bibliotecas exclusivas da sua instituição.
          </p>
          <form id="edu-invite-form" style="display:flex; gap:8px; flex-wrap:wrap;">
            <input id="edu-invite-code" value="${escapeText(state.inviteCode)}" placeholder="Ex.: FEA-ENG-2027" style="flex:1; min-width:180px; border:1px solid #cfd8e5; border-radius:10px; padding:9px 12px;" />
            <button type="submit" class="edu2-btn edu2-btn-primary" ${state.redeemingInvite ? 'disabled' : ''}>
              ${state.redeemingInvite ? 'Validando...' : 'Ativar vínculo'}
            </button>
          </form>

          <div style="margin-top:18px; border-top:1px solid #e2e8f0; padding-top:14px;">
            <h3 style="margin:0 0 10px; font-size:15px;">Meus vínculos ativos (${state.myMemberships.length})</h3>
            ${
              state.myMemberships.length
                ? state.myMemberships
                    .map(
                      (m) => `
                  <div style="padding:10px 12px; border:1px solid #dce3ee; border-radius:11px; margin-bottom:8px; background:#f8fafc;">
                    <strong>${escapeText(m.institutions?.name || 'Instituição')}</strong>
                    <div style="font-size:12.5px; color:#475569;">Papel: ${escapeText(roleLabel(m.role))} · Status: Ativo</div>
                  </div>
                `
                    )
                    .join('')
                : `<p style="font-size:13px; color:#64748b; margin:0;">Você ainda não possui vínculo institucional ativo. Continua podendo estudar todas as trilhas públicas e publicar como Educador Independente.</p>`
            }
          </div>
        </div>

        <div class="edu2-panel">
          <span class="edu2-tag">Curadoria Institucional</span>
          <h2 style="margin:6px 0 8px; font-size:19px;">Trilhas aguardando publicação (${state.pendingInstTracks.length})</h2>
          <p style="font-size:13px; color:#64748b; margin:0 0 12px;">
            Quando um professor envia uma trilha institucional, a equipe da instituição revisa e publica por aqui.
          </p>
          ${
            state.pendingInstTracks.length
              ? state.pendingInstTracks
                  .map(
                    (t) => `
                <div style="border:1px solid #dce3ee; border-radius:12px; padding:12px; margin-bottom:10px; background:#f8fafc;">
                  <strong>${escapeText(t.title)}</strong>
                  <div style="font-size:12.5px; color:#475569; margin:3px 0 8px;">
                    Enviada por ${escapeText(t.authorDisplayName)} · ${escapeText(t.institutionName || '')} · ${t.nodes.length} aula(s)
                  </div>
                  <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button class="edu2-btn edu2-btn-primary" data-inst-approve="${escapeText(t.id)}" data-inst-vis="institution_only">Publicar (Exclusiva)</button>
                    <button class="edu2-btn edu2-btn-outline" data-inst-approve="${escapeText(t.id)}" data-inst-vis="public">Publicar (Pública)</button>
                  </div>
                </div>
              `
                  )
                  .join('')
              : `<div style="padding:16px; border:1px dashed #cbd5e1; border-radius:12px; color:#64748b; font-size:13px;">Nenhuma trilha pendente de curadoria institucional no momento.</div>`
          }
        </div>
      </div>
    `;
  }

  function renderCaderno() {
    return `
      <div class="edu2-two-col">
        <div class="edu2-panel">
          <span class="edu2-tag">Caderno Vivo · 1 / 7 / 30 dias</span>
          <h2 style="margin:6px 0 12px; font-size:19px;">Criar cartão de revisão espaçada</h2>
          <form id="edu-card-form">
            <div class="edu2-field">
              <label>Pergunta / Conceito (Frente)</label>
              <input id="edu-fc-front" value="${escapeText(state.newFront)}" placeholder="Ex.: O que é uma função?" />
            </div>
            <div class="edu2-field">
              <label>Explicação com suas palavras (Verso)</label>
              <textarea id="edu-fc-back" rows="3" placeholder="Regra que transforma cada entrada em uma única saída...">${escapeText(state.newBack)}</textarea>
            </div>
            <button type="submit" class="edu2-btn edu2-btn-primary" ${state.savingCard ? 'disabled' : ''}>
              ${state.savingCard ? 'Salvando...' : '+ Salvar cartão no Caderno'}
            </button>
          </form>
        </div>

        <div class="edu2-panel">
          <h3 style="margin:0 0 10px; font-size:17px;">Meus cartões (${state.flashcards.length})</h3>
          ${
            state.flashcards.length
              ? state.flashcards
                  .map((fc) => {
                    const flipped = state.flippedIds.has(fc.id);
                    return `
                  <div style="border:1px solid #dce3ee; border-radius:12px; padding:12px; margin-bottom:10px; background:#f8fafc;">
                    <div style="display:flex; justify-content:space-between; font-size:11.5px; color:#64748b; margin-bottom:4px;">
                      <span>${escapeText(fc.track_title || 'Estudo')}</span>
                      <span>${escapeText(formatNextReviewLabel(fc.next_review_at))}</span>
                    </div>
                    <div style="font-weight:700; font-size:14px;">${escapeText(fc.front)}</div>
                    ${flipped ? `<div style="margin-top:8px; padding-top:8px; border-top:1px solid #e2e8f0; font-size:13.5px; color:#334155;">${escapeText(fc.back)}</div>` : ''}
                    <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:10px;">
                      <button class="edu2-btn edu2-btn-outline" data-edu-flip="${escapeText(fc.id)}" style="padding:5px 10px; font-size:12px;">${flipped ? 'Ocultar resposta' : 'Ver resposta'}</button>
                      <button class="edu2-btn edu2-btn-outline" data-edu-review="${escapeText(fc.id)}" data-edu-days="1" style="padding:5px 9px; font-size:12px;">1d</button>
                      <button class="edu2-btn edu2-btn-outline" data-edu-review="${escapeText(fc.id)}" data-edu-days="7" style="padding:5px 9px; font-size:12px;">7d</button>
                      <button class="edu2-btn edu2-btn-outline" data-edu-review="${escapeText(fc.id)}" data-edu-days="30" style="padding:5px 9px; font-size:12px;">30d</button>
                      <button class="edu2-btn edu2-btn-outline" data-edu-del-fc="${escapeText(fc.id)}" style="padding:5px 9px; font-size:12px; color:#991b1b;">Excluir</button>
                    </div>
                  </div>
                `;
                  })
                  .join('')
              : `<p style="font-size:13.5px; color:#64748b; margin:0;">Nenhum cartão salvo ainda. Crie seu primeiro cartão ao lado!</p>`
          }
        </div>
      </div>
    `;
  }

  function renderSalas() {
    return `
      <div class="edu2-two-col">
        <div class="edu2-panel">
          <span class="edu2-tag">Pomodoro · Foco 25/5</span>
          <div id="edu-pomo-clock" style="font-size:44px; font-weight:800; letter-spacing:-0.03em; margin:12px 0 8px; color:#102422;">
            ${formatClock(state.pomodoroSeconds)}
          </div>
          <div class="edu2-field">
            <label>Meta deste bloco de foco</label>
            <input id="edu-pomo-goal" value="${escapeText(state.pomodoroGoal)}" />
          </div>
          <div style="display:flex; gap:8px;">
            <button class="edu2-btn edu2-btn-primary" id="edu-pomo-toggle">${state.pomodoroRunning ? 'Pausar' : 'Iniciar 25 min'}</button>
            <button class="edu2-btn edu2-btn-outline" id="edu-pomo-reset">Reiniciar</button>
          </div>
        </div>

        <div class="edu2-panel">
          <h3 style="margin:0 0 10px; font-size:17px;">Salas de Estudo da Comunidade</h3>
          <form id="edu-room-form" style="display:flex; gap:8px; margin-bottom:14px;">
            <input id="edu-room-title" value="${escapeText(state.newRoomTitle)}" placeholder="Ex.: Revisão de Cálculo I — 25 min" style="flex:1; border:1px solid #cfd8e5; border-radius:10px; padding:8px 11px;" />
            <button type="submit" class="edu2-btn edu2-btn-primary" ${state.creatingRoom ? 'disabled' : ''}>Abrir sala</button>
          </form>
          ${
            state.rooms.length
              ? state.rooms
                  .map(
                    (r) => `
                <div style="border:1px solid #dce3ee; border-radius:11px; padding:10px 12px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                  <div>
                    <strong style="font-size:13.5px;">${escapeText(r.title)}</strong>
                    <div style="font-size:12px; color:#64748b;">Por ${escapeText(r.creator_name || 'Membro EloLume')}</div>
                  </div>
                  <button class="edu2-btn edu2-btn-outline" data-edu-join-room="${escapeText(r.title)}" style="padding:5px 10px; font-size:12px;">Entrar</button>
                </div>
              `
                  )
                  .join('')
              : `<p style="font-size:13px; color:#64748b; margin:0;">Nenhuma sala aberta agora. Crie a primeira acima!</p>`
          }
        </div>
      </div>
    `;
  }

  function render() {
    const openedTrack = getOpenedTrack();
    const totalTracks = getAllTracks().length;

    let bodyHtml = '';
    if (state.activeTab === 'vitrine') {
      bodyHtml = openedTrack ? renderTrackDetail(openedTrack) : renderVitrine();
    } else if (state.activeTab === 'studio') {
      bodyHtml = renderStudio();
    } else if (state.activeTab === 'instituicao') {
      bodyHtml = renderInstituicao();
    } else if (state.activeTab === 'caderno') {
      bodyHtml = renderCaderno();
    } else if (state.activeTab === 'salas') {
      bodyHtml = renderSalas();
    }

    stageElement.innerHTML = `
      <div class="edu2-wrap">
        <section class="edu2-hero">
          <div class="edu2-hero-top">
            <span class="edu2-badge"><span class="edu2-dot"></span> Mundo Educação · Escola Aberta &amp; Institucional</span>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="edu2-btn edu2-btn-primary" data-edu-tab="studio">+ Estúdio do Educador</button>
              <button class="edu2-btn edu2-btn-ghost" data-edu-tab="instituicao">Minha Instituição</button>
            </div>
          </div>
          <h1>Aprender pela raiz, em um ecossistema de verdade.</h1>
          <p>Trilhas da EloLume, de educadores independentes e de escolas ou universidades parceiras — com vídeo, Teste Feynman pela LumeAI e livros abertos direto na Biblioteca Viva sem sair da aula.</p>
        </section>

        <nav class="edu2-tabs">
          <button class="edu2-tab ${state.activeTab === 'vitrine' ? 'active' : ''}" data-edu-tab="vitrine">Trilhas <span class="edu2-pill">${totalTracks}</span></button>
          <button class="edu2-tab ${state.activeTab === 'studio' ? 'active' : ''}" data-edu-tab="studio">Estúdio do Educador</button>
          <button class="edu2-tab ${state.activeTab === 'instituicao' ? 'active' : ''}" data-edu-tab="instituicao">Minha Instituição <span class="edu2-pill">${state.myMemberships.length}</span></button>
          <button class="edu2-tab ${state.activeTab === 'caderno' ? 'active' : ''}" data-edu-tab="caderno">Caderno &amp; Revisão <span class="edu2-pill">${state.flashcards.length}</span></button>
          <button class="edu2-tab ${state.activeTab === 'salas' ? 'active' : ''}" data-edu-tab="salas">Salas de Foco</button>
        </nav>

        ${bodyHtml}
      </div>
    `;
  }

  async function saveTrackToSupabase(targetStatus) {
    const user = getUser();
    if (!user) {
      openAuthModal('signup');
      return;
    }
    if (!state.stTitle.trim() || !state.stDraftLessons.length) {
      showToast('Preencha o título da trilha e adicione pelo menos 1 aula.', 'error');
      return;
    }

    state.stSaving = true;
    render();

    try {
      const instId = state.stInstitutionId || null;
      const visibility = instId ? state.stVisibility : 'public';
      const payload = {
        slug: slugify(state.stTitle),
        title: state.stTitle.trim(),
        area: state.stArea,
        level: state.stLevel,
        summary: state.stSummary.trim(),
        author_id: user.id,
        author_display_name: getProfile()?.full_name || user.email?.split('@')[0] || 'Educador EloLume',
        institution_id: instId,
        visibility,
        status: targetStatus,
        published_by: targetStatus === 'published' ? user.id : null,
        published_at: targetStatus === 'published' ? new Date().toISOString() : null,
      };

      const { data: trackRow, error: trackErr } = await supabase
        .from('edu_tracks')
        .insert(payload)
        .select('id')
        .single();
      if (trackErr) throw trackErr;

      let prevLessonId = null;
      for (let i = 0; i < state.stDraftLessons.length; i += 1) {
        const l = state.stDraftLessons[i];
        const { data: lessonRow, error: lErr } = await supabase
          .from('edu_lessons')
          .insert({
            track_id: trackRow.id,
            position: i + 1,
            prerequisite_lesson_id: prevLessonId,
            title: l.title,
            body_markdown: l.body,
            video_url: l.videoUrl || null,
            feynman_prompt: l.feynmanPrompt,
            linked_book_id: l.linkedBookId || null,
            linked_book_title: l.linkedBookTitle || null,
            linked_page_number: l.linkedPageNumber ? Number(l.linkedPageNumber) : null,
            linked_book_note: l.linkedBookNote || null,
          })
          .select('id')
          .single();
        if (lErr) throw lErr;
        prevLessonId = lessonRow.id;
      }

      state.stTitle = '';
      state.stSummary = '';
      state.stDraftLessons = [];
      showToast(
        targetStatus === 'published'
          ? 'Trilha publicada com sucesso!'
          : targetStatus === 'pending_institution_review'
            ? 'Trilha enviada para a curadoria da instituição!'
            : 'Rascunho salvo com sucesso!',
        'success'
      );
      state.activeTab = 'vitrine';
      await loadCloudData();
    } catch (err) {
      showToast(err?.message || 'Erro ao salvar trilha. Verifique se o SQL institucional foi rodado no Supabase.', 'error');
    } finally {
      state.stSaving = false;
      render();
    }
  }

  stageElement.addEventListener(
    'click',
    async (e) => {
      const tabBtn = e.target.closest('[data-edu-tab]');
      if (tabBtn) {
        state.activeTab = tabBtn.getAttribute('data-edu-tab');
        if (state.activeTab !== 'vitrine') state.openedTrackId = null;
        render();
        return;
      }

      const navBtn = e.target.closest('[data-edu-nav]');
      if (navBtn) {
        navigate(navBtn.getAttribute('data-edu-nav'));
        return;
      }

      const areaBtn = e.target.closest('[data-edu-area]');
      if (areaBtn) {
        state.selectedArea = areaBtn.getAttribute('data-edu-area');
        render();
        return;
      }

      const openTrackBtn = e.target.closest('[data-edu-open-track]');
      if (openTrackBtn) {
        state.openedTrackId = openTrackBtn.getAttribute('data-edu-open-track');
        const tr = getOpenedTrack();
        state.selectedNodeId = tr?.nodes?.[0]?.id || null;
        state.feynmanText = '';
        state.feynmanFeedback = null;
        render();
        return;
      }

      if (e.target.closest('[data-edu-close-track]')) {
        state.openedTrackId = null;
        state.selectedNodeId = null;
        render();
        return;
      }

      const nodeBtn = e.target.closest('[data-edu-select-node]');
      if (nodeBtn) {
        state.selectedNodeId = nodeBtn.getAttribute('data-edu-select-node');
        state.feynmanText = '';
        state.feynmanFeedback = null;
        render();
        return;
      }

      if (e.target.closest('#edu-feynman-submit')) {
        const tr = getOpenedTrack();
        const nd = getSelectedNode(tr);
        if (tr && nd) await evaluateFeynman(tr, nd);
        return;
      }

      if (e.target.closest('#edu-open-auth')) {
        openAuthModal('login');
        return;
      }

      if (e.target.closest('#st-add-lesson')) {
        if (!state.stLTitle.trim() || !state.stLBody.trim()) {
          showToast('Preencha o título e o conteúdo da aula.', 'error');
          return;
        }
        const selectedBook = state.availableBooks.find((b) => b.id === state.stLBookId);
        state.stDraftLessons.push({
          title: state.stLTitle.trim(),
          videoUrl: state.stLVideo.trim(),
          body: state.stLBody.trim(),
          feynmanPrompt: state.stLFeynman.trim() || 'Explique com suas próprias palavras a ideia central desta aula.',
          linkedBookId: state.stLBookId || null,
          linkedBookTitle: selectedBook?.title || '',
          linkedPageNumber: state.stLPageNum || '',
          linkedBookNote: state.stLBookNote.trim(),
        });
        state.stLTitle = '';
        state.stLVideo = '';
        state.stLBody = '';
        state.stLFeynman = '';
        state.stLBookId = '';
        state.stLPageNum = '';
        state.stLBookNote = '';
        showToast('Aula adicionada à trilha!', 'success');
        render();
        return;
      }

      const delDraftBtn = e.target.closest('[data-st-del-lesson]');
      if (delDraftBtn) {
        const idx = Number(delDraftBtn.getAttribute('data-st-del-lesson'));
        state.stDraftLessons.splice(idx, 1);
        render();
        return;
      }

      if (e.target.closest('#st-publish-now')) {
        await saveTrackToSupabase('published');
        return;
      }
      if (e.target.closest('#st-submit-review')) {
        await saveTrackToSupabase('pending_institution_review');
        return;
      }
      if (e.target.closest('#st-save-draft')) {
        await saveTrackToSupabase('draft');
        return;
      }

      const approveBtn = e.target.closest('[data-inst-approve]');
      if (approveBtn && supabase) {
        const id = approveBtn.getAttribute('data-inst-approve');
        const vis = approveBtn.getAttribute('data-inst-vis') || 'institution_only';
        const user = getUser();
        const { error } = await supabase
          .from('edu_tracks')
          .update({
            status: 'published',
            visibility: vis,
            published_by: user?.id || null,
            published_at: new Date().toISOString(),
          })
          .eq('id', id);
        if (error) {
          showToast(error.message || 'Erro ao aprovar trilha.', 'error');
        } else {
          showToast('Trilha aprovada e publicada pela instituição!', 'success');
          await loadCloudData();
        }
        return;
      }

      const flipBtn = e.target.closest('[data-edu-flip]');
      if (flipBtn) {
        const id = flipBtn.getAttribute('data-edu-flip');
        if (state.flippedIds.has(id)) state.flippedIds.delete(id);
        else state.flippedIds.add(id);
        render();
        return;
      }

      const revBtn = e.target.closest('[data-edu-review]');
      if (revBtn) {
        const id = revBtn.getAttribute('data-edu-review');
        const days = Number(revBtn.getAttribute('data-edu-days')) || 1;
        const nextDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
        state.flashcards = state.flashcards.map((fc) =>
          fc.id === id ? { ...fc, interval_days: days, next_review_at: nextDate } : fc
        );
        render();
        if (supabase && getUser()) {
          supabase
            .from('edu_flashcards')
            .update({ interval_days: days, next_review_at: nextDate })
            .eq('id', id)
            .then(() => showToast(`Revisão agendada para daqui a ${days} dia(s).`, 'success'))
            .catch(() => {});
        }
        return;
      }

      const delFcBtn = e.target.closest('[data-edu-del-fc]');
      if (delFcBtn) {
        const id = delFcBtn.getAttribute('data-edu-del-fc');
        state.flashcards = state.flashcards.filter((fc) => fc.id !== id);
        render();
        if (supabase && getUser()) {
          supabase.from('edu_flashcards').delete().eq('id', id).catch(() => {});
        }
        return;
      }

      const joinBtn = e.target.closest('[data-edu-join-room]');
      if (joinBtn) {
        state.pomodoroGoal = joinBtn.getAttribute('data-edu-join-room');
        state.pomodoroSeconds = 25 * 60;
        showToast(`Foco configurado para: ${state.pomodoroGoal}`, 'info');
        render();
        return;
      }

      if (e.target.closest('#edu-pomo-toggle')) {
        state.pomodoroRunning = !state.pomodoroRunning;
        if (state.pomodoroRunning) {
          state.pomodoroInterval = setInterval(() => {
            if (state.pomodoroSeconds > 0) {
              state.pomodoroSeconds -= 1;
              const clock = stageElement.querySelector('#edu-pomo-clock');
              if (clock) clock.textContent = formatClock(state.pomodoroSeconds);
            } else {
              clearInterval(state.pomodoroInterval);
              state.pomodoroRunning = false;
              showToast('Sessão de 25 min concluída! Pausa de 5 min.', 'success');
              render();
            }
          }, 1000);
        } else {
          clearInterval(state.pomodoroInterval);
        }
        render();
        return;
      }

      if (e.target.closest('#edu-pomo-reset')) {
        clearInterval(state.pomodoroInterval);
        state.pomodoroRunning = false;
        state.pomodoroSeconds = 25 * 60;
        render();
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'input',
    (e) => {
      const id = e.target.id;
      if (id === 'edu-feynman-input') state.feynmanText = e.target.value;
      if (id === 'st-title') state.stTitle = e.target.value;
      if (id === 'st-summary') state.stSummary = e.target.value;
      if (id === 'st-l-title') state.stLTitle = e.target.value;
      if (id === 'st-l-video') state.stLVideo = e.target.value;
      if (id === 'st-l-body') state.stLBody = e.target.value;
      if (id === 'st-l-feynman') state.stLFeynman = e.target.value;
      if (id === 'st-l-page') state.stLPageNum = e.target.value;
      if (id === 'st-l-book-note') state.stLBookNote = e.target.value;
      if (id === 'edu-invite-code') state.inviteCode = e.target.value;
      if (id === 'edu-fc-front') state.newFront = e.target.value;
      if (id === 'edu-fc-back') state.newBack = e.target.value;
      if (id === 'edu-pomo-goal') state.pomodoroGoal = e.target.value;
      if (id === 'edu-room-title') state.newRoomTitle = e.target.value;
    },
    { signal }
  );

  stageElement.addEventListener(
    'change',
    (e) => {
      const id = e.target.id;
      if (id === 'st-institution') {
        state.stInstitutionId = e.target.value;
        state.stVisibility = state.stInstitutionId ? 'institution_only' : 'public';
        render();
      }
      if (id === 'st-visibility') state.stVisibility = e.target.value;
      if (id === 'st-area') state.stArea = e.target.value;
      if (id === 'st-level') state.stLevel = e.target.value;
      if (id === 'st-l-book') state.stLBookId = e.target.value;
    },
    { signal }
  );

  stageElement.addEventListener(
    'submit',
    async (e) => {
      if (e.target.id === 'edu-invite-form') {
        e.preventDefault();
        if (!state.inviteCode.trim() || state.redeemingInvite || !supabase) return;
        state.redeemingInvite = true;
        render();
        try {
          const { data, error } = await supabase.rpc('redeem_institution_invite', {
            p_code: state.inviteCode.trim(),
          });
          if (error) throw error;
          if (!data?.ok) {
            showToast(data?.error || 'Código inválido.', 'error');
          } else {
            state.inviteCode = '';
            showToast(`Vínculo ativado em ${data.institution_name} (${roleLabel(data.role)})!`, 'success');
            await loadCloudData();
          }
        } catch (err) {
          showToast(err?.message || 'Erro ao validar código de convite.', 'error');
        } finally {
          state.redeemingInvite = false;
          render();
        }
        return;
      }

      if (e.target.id === 'edu-card-form') {
        e.preventDefault();
        const user = getUser();
        if (!user) {
          openAuthModal('signup');
          return;
        }
        if (!state.newFront.trim() || !state.newBack.trim() || state.savingCard) return;
        state.savingCard = true;
        render();
        try {
          const { data, error } = await supabase
            .from('edu_flashcards')
            .insert({
              user_id: user.id,
              track_title: getOpenedTrack()?.title || 'Mundo Educação',
              front: state.newFront.trim(),
              back: state.newBack.trim(),
              interval_days: 1,
              next_review_at: new Date().toISOString(),
            })
            .select('id, track_title, front, back, interval_days, next_review_at, created_at')
            .single();
          if (error) throw error;
          state.flashcards = [data, ...state.flashcards];
          state.newFront = '';
          state.newBack = '';
          showToast('Cartão salvo no Caderno Vivo!', 'success');
        } catch (err) {
          showToast(err?.message || 'Erro ao salvar cartão.', 'error');
        } finally {
          state.savingCard = false;
          render();
        }
        return;
      }

      if (e.target.id === 'edu-room-form') {
        e.preventDefault();
        const user = getUser();
        if (!user) {
          openAuthModal('signup');
          return;
        }
        if (!state.newRoomTitle.trim() || state.creatingRoom) return;
        state.creatingRoom = true;
        render();
        try {
          const { data, error } = await supabase
            .from('edu_study_rooms')
            .insert({
              creator_id: user.id,
              creator_name: getProfile()?.full_name || 'Membro EloLume',
              title: state.newRoomTitle.trim(),
              topic: 'Foco 25/5 · Sala aberta',
              focus_minutes: 25,
            })
            .select('id, creator_id, creator_name, title, topic, focus_minutes, created_at')
            .single();
          if (error) throw error;
          state.rooms = [data, ...state.rooms];
          state.newRoomTitle = '';
          showToast('Sala de estudo aberta!', 'success');
        } catch (err) {
          showToast(err?.message || 'Erro ao criar sala.', 'error');
        } finally {
          state.creatingRoom = false;
          render();
        }
      }
    },
    { signal }
  );

  const unsubscribe = store?.subscribe
    ? store.subscribe((next, prev) => {
        if (next.user?.id !== prev.user?.id) {
          loadCloudData();
        }
      })
    : () => {};

  render();
  loadCloudData();

  return () => {
    controller.abort();
    clearInterval(state.pomodoroInterval);
    unsubscribe();
  };
}
