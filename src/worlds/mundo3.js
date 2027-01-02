import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { openAuthModal } from '../components/authModal.js';
import { showToast } from '../components/toast.js';
import { getSession } from '../services/auth.js';
import { supabase } from '../services/supabase.js';
import * as dbModule from '../services/db.js';
import {
  renderEditorialHtml,
  hydrateEditorialDiagrams,
  EDITORIAL_SNIPPETS,
} from '../services/editorialRenderer.js';

const EDU_RICH_TOOLBAR = [
  { key: 'formula_block', label: 'Σ Fórmula' },
  { key: 'formula_inline', label: 'x Inline' },
  { key: 'diagram', label: '◆ Diagrama' },
  { key: 'table', label: '⊞ Tabela' },
  { key: 'code', label: '</> Código' },
  { key: 'quote', label: '" Citação' },
  { key: 'heading', label: 'H2' },
  { key: 'bold', label: 'B' },
];

async function loadMundoVideosCatalog() {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('elolume_videos')
      .select('id, title, video_url, topic, author_name, institution_id, visibility')
      .order('created_at', { ascending: false })
      .limit(80);
    if (error || !Array.isArray(data)) return [];
    return data.map((row) => ({
      id: row.id,
      title: row.title || 'Vídeo EloLume',
      url: row.video_url || '',
      topic: row.topic || 'Educação',
      authorName: row.author_name || 'Membro EloLume',
      institutionId: row.institution_id || null,
      visibility: row.visibility || 'public',
    }));
  } catch {
    return [];
  }
}

async function registerVideoInMundoVideos({ title, url, area, authorName, userId, institutionId }) {
  if (!supabase || !userId || !url || !title) return false;
  try {
    const cleanUrl = url.trim();
    const { data: existing } = await supabase
      .from('elolume_videos')
      .select('id')
      .eq('video_url', cleanUrl)
      .limit(1);
    if (Array.isArray(existing) && existing.length > 0) return true;

    const { error } = await supabase.from('elolume_videos').insert({
      title: title.trim(),
      description: 'Aula publicada no Mundo Educação da EloLume.',
      topic: area || 'Educação',
      duration: 'Aula',
      video_url: cleanUrl,
      author_id: userId,
      author_name: authorName || 'Educador EloLume',
      institution_id: institutionId || null,
      visibility: institutionId ? 'institution_only' : 'public',
    });
    return !error;
  } catch {
    return false;
  }
}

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

function generateInviteCode(slug) {
  const prefix = String(slug || 'INST')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4);
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix || 'ELOL'}-${rand}`;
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
    institution_admin: 'Coordenação / Admin',
    institution_curator: 'Curadoria Institucional',
    professor: 'Professor',
    student: 'Aluno',
  };
  return map[role] || role;
}

function statusLabel(status) {
  const map = {
    draft: 'Rascunho (Ajuste)',
    pending_institution_review: 'Em Curadoria',
    published: 'Publicada',
    archived: 'Arquivada',
  };
  return map[status] || status;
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
  if (document.getElementById('elolume-edu-v3-styles')) return;
  const style = document.createElement('style');
  style.id = 'elolume-edu-v3-styles';
  style.textContent = `
    .edu3-wrap { max-width: 1120px; margin: 0 auto; padding: 12px 0 48px; color: #0f172a; }
    .edu3-ctx-bar {
      display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;
      background: #fff; border: 1px solid #dce3ee; border-radius: 14px; padding: 10px 14px; margin-bottom: 14px;
    }
    .edu3-ctx-switch { display: inline-flex; background: #edf1f7; padding: 4px; border-radius: 11px; gap: 4px; }
    .edu3-ctx-btn {
      border: none; background: transparent; color: #475569; font-weight: 700; font-size: 13px;
      padding: 7px 14px; border-radius: 8px; cursor: pointer;
    }
    .edu3-ctx-btn.active { background: #fff; color: #0f172a; box-shadow: 0 1px 4px rgba(15,23,42,0.1); }
    .edu3-banner {
      background: #fff; border: 1px solid #dce3ee; border-radius: 18px; padding: 22px 24px; margin-bottom: 16px;
    }
    .edu3-banner-campus {
      background: linear-gradient(135deg, #f8fafc 0%, #eef3fb 100%); border: 1px solid #cddae9;
    }
    .edu3-badge {
      display: inline-flex; align-items: center; gap: 7px; padding: 4px 11px; border-radius: 999px;
      font-size: 11.5px; font-weight: 700; background: #eef6f4; color: #1a544b; border: 1px solid #c2dfd8;
    }
    .edu3-badge-inst { background: #eaf0f9; color: #1f3659; border-color: #c5d5ec; }
    .edu3-dot { width: 7px; height: 7px; border-radius: 50%; background: #236c5e; display: inline-block; }
    .edu3-dot-inst { background: #2d4d7c; }
    .edu3-banner h1 { font-size: clamp(20px, 2.6vw, 26px); margin: 10px 0 6px; font-weight: 800; letter-spacing: -0.02em; }
    .edu3-banner p { margin: 0; color: #475569; max-width: 720px; font-size: 14px; line-height: 1.5; }
    .edu3-tabs {
      display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;
      background: #fff; border: 1px solid #dce3ee; border-radius: 14px; padding: 7px 10px; margin-bottom: 16px;
    }
    .edu3-tabs-left { display: flex; gap: 6px; flex-wrap: wrap; }
    .edu3-tab {
      border: none; background: transparent; color: #475569; font-weight: 700; font-size: 13px;
      padding: 8px 13px; border-radius: 9px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
    }
    .edu3-tab.active { background: #eef6f4; color: #1a544b; box-shadow: inset 0 0 0 1px #c2dfd8; }
    .edu3-pill { font-size: 11px; padding: 1px 7px; border-radius: 999px; background: #e8edf4; color: #475569; }
    .edu3-tab.active .edu3-pill { background: #1e5c55; color: #fff; }
    .edu3-bridge {
      background: #f5f7fc; border: 1px solid #d5e0ef; border-radius: 14px; padding: 13px 16px;
      display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px;
    }
    .edu3-bridge h3 { margin: 0; font-size: 14px; color: #1f3659; }
    .edu3-bridge p { margin: 2px 0 0; font-size: 12.5px; color: #475569; }
    .edu3-btn {
      border: none; border-radius: 10px; padding: 8px 14px; font-weight: 700; font-size: 13px;
      cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
    }
    .edu3-btn-primary { background: linear-gradient(135deg, #236c5e 0%, #184e49 100%); color: #fff; }
    .edu3-btn-inst { background: linear-gradient(135deg, #335584 0%, #1f3659 100%); color: #fff; }
    .edu3-btn-outline { background: #fff; color: #0f172a; border: 1px solid #cfd8e5; }
    .edu3-filters { display: flex; gap: 7px; flex-wrap: wrap; margin-bottom: 16px; }
    .edu3-chip {
      border: 1px solid #dce3ee; background: #fff; color: #475569; padding: 6px 12px;
      border-radius: 999px; font-size: 12.5px; font-weight: 600; cursor: pointer;
    }
    .edu3-chip.active { background: #1e293b; color: #fff; border-color: #1e293b; }
    .edu3-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 14px; }
    .edu3-card {
      background: #fff; border: 1px solid #dce3ee; border-radius: 15px; padding: 18px;
      display: flex; flex-direction: column; gap: 10px;
    }
    .edu3-card h2 { margin: 0; font-size: 16.5px; line-height: 1.3; }
    .edu3-card p { margin: 0; font-size: 13.5px; color: #475569; flex: 1; }
    .edu3-meta { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
    .edu3-tag {
      font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em;
      padding: 3px 9px; border-radius: 999px; background: #f1f5f9; color: #334155; border: 1px solid #dce3ee;
    }
    .edu3-origin { font-size: 11.5px; font-weight: 700; padding: 3px 9px; border-radius: 999px; }
    .edu3-origin-official { background: #fdf8eb; color: #7c5617; border: 1px solid #e9d5a1; }
    .edu3-origin-inst { background: #eef3fb; color: #1f3659; border: 1px solid #c7d6ec; }
    .edu3-origin-indep { background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; }
    .edu3-detail { display: grid; grid-template-columns: 315px 1fr; gap: 16px; align-items: start; }
    @media (max-width: 860px) { .edu3-detail { grid-template-columns: 1fr; } }
    .edu3-panel { background: #fff; border: 1px solid #dce3ee; border-radius: 15px; padding: 18px; }
    .edu3-node {
      border: 1px solid #dce3ee; border-radius: 11px; padding: 11px 13px; cursor: pointer;
      background: #f8fafc; margin-bottom: 8px;
    }
    .edu3-node.active { background: #eef6f4; border-color: #236c5e; }
    .edu3-node.done { border-color: #6ab5a4; }
    .edu3-video { margin: 14px 0; border-radius: 12px; overflow: hidden; border: 1px solid #dce3ee; background: #0f172a; }
    .edu3-video iframe { width: 100%; aspect-ratio: 16 / 9; border: 0; display: block; }
    .edu3-book-card {
      margin: 14px 0; padding: 13px 15px; border-radius: 12px;
      background: #fdfaf2; border: 1px solid #e5d5ad;
      display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;
    }
    .edu3-feynman { background: #f3f8f6; border: 1px solid #cfe3dd; border-radius: 13px; padding: 15px; margin-top: 16px; }
    .edu3-field { margin-bottom: 11px; }
    .edu3-field label { display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 4px; }
    .edu3-field input, .edu3-field textarea, .edu3-field select {
      width: 100%; border: 1px solid #cfd8e5; border-radius: 10px; padding: 9px 11px;
      font-family: inherit; font-size: 13.5px; background: #fff; color: #0f172a;
    }
    .edu3-two-col { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 16px; align-items: start; }
    @media (max-width: 860px) { .edu3-two-col { grid-template-columns: 1fr; } }
    .edu3-fb { margin-top: 10px; padding: 10px 12px; border-radius: 10px; font-size: 13.5px; }
    .edu3-fb-ok { background: #e6f4ef; color: #164e44; border: 1px solid #a8d5c8; }
    .edu3-fb-warn { background: #fdf6e7; color: #7c5617; border: 1px solid #e9d5a1; }
    .edu3-toolbar {
      display: flex; flex-wrap: wrap; gap: 5px; align-items: center;
      padding: 6px 8px; background: #f8fafc; border: 1px solid #cfd8e5;
      border-bottom: none; border-radius: 10px 10px 0 0;
    }
    .edu3-tool-btn {
      border: 1px solid #dce3ee; background: #fff; color: #334155;
      font-size: 11.5px; font-weight: 700; padding: 4px 8px; border-radius: 7px; cursor: pointer;
    }
    .edu3-tool-btn:hover { background: #eef6f4; border-color: #9ecfc3; color: #164e44; }
    .edu3-rich-preview {
      border: 1px solid #cfd8e5; border-radius: 0 0 10px 10px; padding: 14px;
      background: #fff; min-height: 120px; font-size: 14px; line-height: 1.6;
    }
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
  const initialModeParam = urlParams.get('mode') === 'campus' ? 'campus' : 'open';

  const state = {
    // Duas Portas Claras: 'open' (Universo Aberto) | 'campus' (Minha Instituição)
    portalMode: initialModeParam,
    openTab: 'vitrine', // 'vitrine' | 'caderno' | 'salas' | 'indep_studio'
    selectedArea: 'Todas',
    openedTrackId: initialTrackParam || null,
    selectedNodeId: initialLessonParam || null,

    // Campus Institucional (seleção de instituição ativa)
    activeInstitutionId: null,
    showJoinMoreForm: false,

    // Dados reais do Supabase
    dbTracks: [],
    myMemberships: [],
    availableBooks: [],
    instInvites: [],
    loadingCloud: false,

    // Progresso & Feynman
    masteredMap: {},
    feynmanText: '',
    feynmanLoading: false,
    feynmanFeedback: null,

    // Formulário de Estúdio (reutilizado em 2 contextos isolados: Independente OU Mesa do Professor)
    stTitle: '',
    stArea: 'Matemática',
    stLevel: 'Iniciante',
    stSummary: '',
    stDraftLessons: [],
    stLTitle: '',
    stLVideo: '',
    stLBody: '',
    stLFeynman: '',
    stLBookId: '',
    stLPageNum: '',
    stLBookNote: '',
    stLPreview: false,
    stLUploadingImg: false,
    stLSyncToVideos: false,
    mundoVideos: [],
    stSaving: false,

    // Convite Institucional (entrar / gerar)
    inviteCode: '',
    redeemingInvite: false,
    newInviteRole: 'student',
    newInviteMaxUses: '50',
    creatingInvite: false,

    // Caderno Vivo
    flashcards: [],
    savingCard: false,
    newFront: '',
    newBack: '',
    flippedIds: new Set(),

    // Salas de Foco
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

  function getActiveMembership() {
    if (!state.myMemberships.length) return null;
    return (
      state.myMemberships.find((m) => m.institution_id === state.activeInstitutionId) ||
      state.myMemberships[0]
    );
  }

  function getCurriculumTerm(mem) {
    return mem?.institutions?.curriculum_term || 'Disciplina';
  }

  function getPublicTracks() {
    const publishedPublic = state.dbTracks.filter((t) => t.status === 'published' && t.visibility === 'public');
    return [...publishedPublic, ...OFFICIAL_TRACKS];
  }

  function getInstitutionPublishedTracks(instId) {
    return state.dbTracks.filter((t) => t.institutionId === instId && t.status === 'published');
  }

  function getOpenedTrack() {
    if (!state.openedTrackId) return null;
    return (
      state.dbTracks.find((t) => t.id === state.openedTrackId || t.slug === state.openedTrackId) ||
      OFFICIAL_TRACKS.find((t) => t.id === state.openedTrackId || t.slug === state.openedTrackId) ||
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

  async function loadCloudData() {
    if (!supabase) return;
    const user = getUser();
    state.loadingCloud = true;

    try {
      const [tracksRes, booksRes, roomsRes, cloudVideos] = await Promise.all([
        supabase
          .from('edu_tracks')
          .select(
            'id, slug, title, area, level, summary, author_id, author_display_name, is_official_elolume, is_verified_educator, institution_id, visibility, status, published_at, institutions(id, name, slug, institution_type, curriculum_term), edu_lessons(id, position, prerequisite_lesson_id, title, summary, body_markdown, video_url, feynman_prompt, linked_book_id, linked_book_title, linked_chapter_id, linked_page_number, linked_book_note)'
          )
          .order('created_at', { ascending: false })
          .limit(80),
        supabase.from('books').select('id, title').eq('status', 'published').order('title', { ascending: true }).limit(80),
        supabase
          .from('edu_study_rooms')
          .select('id, creator_id, creator_name, title, topic, focus_minutes, created_at')
          .order('created_at', { ascending: false })
          .limit(12),
        loadMundoVideosCatalog(),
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
            publishedAt: row.published_at || null,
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
      if (Array.isArray(cloudVideos)) {
        state.mundoVideos = cloudVideos;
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
            .select('id, institution_id, role, status, verification_method, institutions(id, name, slug, institution_type, curriculum_term)')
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
          if (!state.activeInstitutionId && state.myMemberships.length) {
            state.activeInstitutionId = state.myMemberships[0].institution_id;
          }
        }

        const activeMem = getActiveMembership();
        if (activeMem && (activeMem.role === 'institution_admin' || activeMem.role === 'institution_curator')) {
          const invRes = await supabase
            .from('institution_invites')
            .select('id, code, role, max_uses, uses_count, is_active, created_at')
            .eq('institution_id', activeMem.institution_id)
            .order('created_at', { ascending: false })
            .limit(12);
          state.instInvites = !invRes.error && Array.isArray(invRes.data) ? invRes.data : [];
        } else {
          state.instInvites = [];
        }
      } else {
        state.myMemberships = [];
        state.instInvites = [];
      }
    } catch {
      // mantém estado seguro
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
            message: `Avalie esta explicação no Método Feynman sobre a aula "${node.title}" (Trilha: ${track.title}).\nPergunta: ${node.feynmanPrompt}\nResposta do aluno: "${answer}"\nResponda começando com [DOMINADO] se o aluno demonstrou entendimento real, ou [REVISAR] se houver lacuna conceitual, seguido de um feedback curto em português (máx. 3 linhas).`,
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
      // fallback local
    }

    if (!feedbackText) {
      const lower = answer.toLowerCase();
      const hits = (node.keywords || []).filter((k) => lower.includes(k)).length;
      passed = answer.length >= 45 && (node.keywords?.length ? hits >= 1 : true);
      feedbackText = passed
        ? 'Boa explicação! Você conectou a ideia com suas próprias palavras. Aula marcada como dominada.'
        : 'Ainda ficou curto ou vago. Tente explicar o porquê com um exemplo concreto.';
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
      return `<span class="edu3-origin edu3-origin-official">● EloLume Oficial</span>`;
    }
    if (track.institutionName) {
      const excl = track.visibility === 'institution_only' ? ' · Exclusivo do Campus' : '';
      return `<span class="edu3-origin edu3-origin-inst">${escapeText(track.institutionName)}${excl}</span>`;
    }
    if (track.isVerified) {
      return `<span class="edu3-origin edu3-origin-official">✓ Educador Verificado</span>`;
    }
    return `<span class="edu3-origin edu3-origin-indep">Educador Independente</span>`;
  }

  function renderTrackDetail(track) {
    const node = getSelectedNode(track);
    if (!node) {
      return `<div class="edu3-panel"><button class="edu3-btn edu3-btn-outline" data-edu-close-track>← Voltar</button><p style="margin-top:12px;">Esta trilha ainda não possui aulas.</p></div>`;
    }

    const embedUrl = getYoutubeEmbedUrl(node.videoUrl);
    const hasPrereq = Boolean(node.prereqId);
    const returnUrl = `/educacao?mode=${encodeURIComponent(state.portalMode)}&track=${encodeURIComponent(track.id)}&lesson=${encodeURIComponent(node.id)}`;
    const bookHref = node.linkedBookId
      ? `/editorial?view=reader&book=${encodeURIComponent(node.linkedBookId)}&returnTo=${encodeURIComponent(returnUrl)}&returnLabel=${encodeURIComponent(node.title)}${node.linkedPageNumber ? `&page=${encodeURIComponent(node.linkedPageNumber)}` : ''}`
      : '';

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
        <button class="edu3-btn edu3-btn-outline" data-edu-close-track>← Voltar</button>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span style="font-size:13px; color:#475569;">Por <strong>${escapeText(track.authorDisplayName)}</strong></span>
          ${renderOriginBadge(track)}
        </div>
      </div>

      <div class="edu3-detail">
        <div class="edu3-panel">
          <div style="font-size:11.5px; font-weight:800; color:#1a544b; text-transform:uppercase;">Mapa pela Raiz</div>
          <h3 style="margin:4px 0 6px; font-size:17px;">${escapeText(track.title)}</h3>
          <p style="margin:0 0 12px; font-size:12.5px; color:#64748b;">Clique na aula para estudar. Travou? Volte para a base.</p>
          ${track.nodes
            .map((n) => {
              const done = isMastered(track.id, n.id);
              return `
              <div class="edu3-node ${n.id === node.id ? 'active' : ''} ${done ? 'done' : ''}" data-edu-select-node="${escapeText(n.id)}">
                <div style="display:flex; justify-content:space-between; font-size:11px; font-weight:800; color:#1a544b;">
                  <span>${escapeText(n.step)}</span>
                  <span>${done ? '✓ Dominada' : n.prereqId ? 'Requer base anterior' : 'Raiz'}</span>
                </div>
                <div style="font-size:14px; font-weight:700; margin-top:2px;">${escapeText(n.title)}</div>
              </div>
            `;
            })
            .join('')}
        </div>

        <div class="edu3-panel">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
            <span class="edu3-tag">${escapeText(node.step)}</span>
            ${
              hasPrereq
                ? `<button class="edu3-btn edu3-btn-outline" data-edu-select-node="${escapeText(node.prereqId)}">← Travou? Voltar para a base</button>`
                : ''
            }
          </div>

          <h2 style="margin:10px 0 8px; font-size:21px;">${escapeText(node.title)}</h2>

          ${
            embedUrl
              ? `<div class="edu3-video"><iframe src="${embedUrl}" title="${escapeText(node.title)}" allowfullscreen loading="lazy"></iframe></div>
                 <div style="display:flex; justify-content:flex-end; margin:-6px 0 12px;">
                   <button class="edu3-btn edu3-btn-outline" data-edu-nav="/videos" style="padding:5px 10px; font-size:12px;">Abrir Mundo Vídeos da EloLume →</button>
                 </div>`
              : node.videoUrl
                ? `<div style="margin:10px 0; display:flex; gap:8px; flex-wrap:wrap;">
                     <a href="${escapeText(node.videoUrl)}" target="_blank" rel="noopener noreferrer" class="edu3-btn edu3-btn-outline">▶ Abrir vídeo da aula</a>
                     <button class="edu3-btn edu3-btn-outline" data-edu-nav="/videos">Mundo Vídeos →</button>
                   </div>`
                : ''
          }

          <div class="elolume-rich-prose" style="font-size:14.5px; color:#1e293b; line-height:1.65;">${renderEditorialHtml(node.summary || '')}</div>
          ${
            node.example
              ? `<div style="margin-top:12px; padding:12px 14px; border-radius:11px; background:#f8fafc; border:1px solid #e2e8f0; font-size:13.5px; color:#334155;"><strong>Exemplo concreto:</strong> ${escapeText(node.example)}</div>`
              : ''
          }

          ${
            node.linkedBookId
              ? `
            <div class="edu3-book-card">
              <div>
                <div style="font-size:11px; font-weight:800; color:#7c5617; text-transform:uppercase;">Leitura indicada na Biblioteca Viva</div>
                <div style="font-size:14.5px; font-weight:700; color:#0f172a; margin-top:2px;">
                  ${escapeText(node.linkedBookTitle || 'Livro vinculado na Biblioteca Viva')}${node.linkedPageNumber ? ` · Página ${escapeText(String(node.linkedPageNumber))}` : ''}
                </div>
                ${node.linkedBookNote ? `<div style="font-size:12.5px; color:#475569; margin-top:2px;">${escapeText(node.linkedBookNote)}</div>` : ''}
              </div>
              <button class="edu3-btn edu3-btn-primary" data-edu-nav="${escapeText(bookHref)}">Abrir livro na Biblioteca →</button>
            </div>
          `
              : ''
          }

          <div class="edu3-feynman">
            <h4 style="margin:0 0 6px; font-size:15px; color:#1a544b;">Teste Feynman · LumeAI</h4>
            <p style="margin:0 0 10px; font-size:13.5px; color:#334155;">${escapeText(node.feynmanPrompt)}</p>
            <textarea id="edu-feynman-input" rows="3" placeholder="Explique com suas próprias palavras...">${escapeText(state.feynmanText)}</textarea>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-top:10px;">
              <button class="edu3-btn edu3-btn-primary" id="edu-feynman-submit" ${state.feynmanLoading ? 'disabled' : ''}>
                ${state.feynmanLoading ? 'LumeAI avaliando...' : 'Validar entendimento com LumeAI'}
              </button>
              <button class="edu3-btn edu3-btn-outline" data-edu-nav="/social?type=duvida&world=educacao&draft=${encodeURIComponent(`Dúvida na aula "${node.title}" (${track.title}): `)}">
                Tirar dúvida no Mundo Social
              </button>
            </div>
            ${
              state.feynmanFeedback
                ? `<div class="edu3-fb ${state.feynmanFeedback.ok ? 'edu3-fb-ok' : 'edu3-fb-warn'}">${escapeText(state.feynmanFeedback.text)}</div>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderStudioBuilder({ mode, institutionName, curriculumTerm = 'Disciplina' }) {
    const isInstitutional = mode === 'institution';
    const term = curriculumTerm || 'Disciplina';
    return `
      <div class="edu3-two-col">
        <div class="edu3-panel">
          <span class="edu3-tag">${isInstitutional ? `Mesa do Professor · ${escapeText(institutionName)}` : 'Estúdio Independente'}</span>
          <h2 style="margin:8px 0 12px; font-size:18.5px;">
            ${isInstitutional ? `Preparar ${escapeText(term)} para curadoria` : 'Publicar trilha como Educador Independente'}
          </h2>
          ${
            isInstitutional
              ? `<p style="font-size:13px; color:#475569; margin:0 0 12px;">Ao terminar, você envia sua trilha para a <strong>Curadoria da ${escapeText(institutionName)}</strong> revisar e publicar oficialmente para os alunos.</p>`
              : `<p style="font-size:13px; color:#475569; margin:0 0 12px;">Sua trilha entra direto na vitrine aberta da EloLume como <strong>Educador Independente</strong> (e pode receber o selo de Educador Verificado).</p>`
          }

          <div class="edu3-field">
            <label>${isInstitutional ? `Qual é a sua ${escapeText(term)}?` : 'Título da Trilha'}</label>
            <input id="st-title" value="${escapeText(state.stTitle)}" placeholder="${isInstitutional ? `Ex.: Nome oficial da ${escapeText(term)}` : 'Ex.: Resistência dos Materiais pela Raiz'}" />
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="edu3-field">
              <label>${isInstitutional ? 'Área / Curso vinculado' : 'Área'}</label>
              <select id="st-area">
                ${AREAS.filter((a) => a !== 'Todas')
                  .map((a) => `<option value="${escapeText(a)}" ${state.stArea === a ? 'selected' : ''}>${escapeText(a)}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="edu3-field">
              <label>Nível</label>
              <select id="st-level">
                ${['Iniciante', 'Intermediário', 'Avançado', 'Universitário']
                  .map((lv) => `<option value="${lv}" ${state.stLevel === lv ? 'selected' : ''}>${lv}</option>`)
                  .join('')}
              </select>
            </div>
          </div>

          <div class="edu3-field">
            <label>Resumo curto</label>
            <textarea id="st-summary" rows="2" placeholder="O que o aluno vai aprender nesta trilha?">${escapeText(state.stSummary)}</textarea>
          </div>

          <div style="border-top:1px solid #e2e8f0; margin-top:14px; padding-top:14px;">
            <h3 style="margin:0 0 10px; font-size:15px;">Adicionar Aula</h3>
            <div class="edu3-field">
              <label>Título da Aula</label>
              <input id="st-l-title" value="${escapeText(state.stLTitle)}" placeholder="Ex.: Aula 01 — Fundamentos e Exemplos" />
            </div>
            <div class="edu3-field">
              <label>Vídeo da Aula — Mundo Vídeos da EloLume ou link externo (opcional)</label>
              ${
                state.mundoVideos.length
                  ? `<select id="st-l-video-pick" style="margin-bottom:6px;">
                      <option value="">Escolher vídeo já publicado no Mundo Vídeos...</option>
                      ${state.mundoVideos
                        .map(
                          (v) =>
                            `<option value="${escapeText(v.url || '')}" ${state.stLVideo === v.url ? 'selected' : ''}>${escapeText(v.title || 'Vídeo EloLume')}</option>`
                        )
                        .join('')}
                    </select>`
                  : ''
              }
              <input id="st-l-video" value="${escapeText(state.stLVideo)}" placeholder="Cole o link do vídeo (YouTube ou URL do Mundo Vídeos)" />
              <label style="display:flex; align-items:center; gap:7px; margin-top:6px; font-weight:600; font-size:12px; color:#475569; cursor:pointer;">
                <input type="checkbox" id="st-l-sync-videos" ${state.stLSyncToVideos ? 'checked' : ''} style="width:auto;" />
                Também listar este vídeo no Mundo Vídeos da EloLume
              </label>
            </div>

            <div class="edu3-field">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <label style="margin:0;">Conteúdo da Aula (Editor Rico — Fórmulas, Diagramas, Código e Imagens)</label>
                <button type="button" class="edu3-tool-btn" id="st-l-toggle-preview">
                  ${state.stLPreview ? '✎ Voltar a editar' : '👁 Pré-visualizar'}
                </button>
              </div>
              <div class="edu3-toolbar">
                ${EDU_RICH_TOOLBAR.map(
                  (btn) => `<button type="button" class="edu3-tool-btn" data-edu-snippet="${btn.key}">${btn.label}</button>`
                ).join('')}
                <button type="button" class="edu3-tool-btn" id="st-l-upload-img-btn" ${state.stLUploadingImg ? 'disabled' : ''}>
                  ${state.stLUploadingImg ? 'Enviando...' : '🖼 Subir Imagem'}
                </button>
                <input id="st-l-img-file" type="file" accept="image/*" style="display:none;" />
              </div>
              ${
                state.stLPreview
                  ? `<div class="edu3-rich-preview elolume-rich-prose">${renderEditorialHtml(state.stLBody || '*Digite o conteúdo da aula para pré-visualizar fórmulas, diagramas e imagens.*')}</div>`
                  : `<textarea id="st-l-body" rows="6" style="border-radius:0 0 10px 10px;" placeholder="Use a barra acima para inserir fórmulas matemáticas (LaTeX), diagramas, tabelas, blocos de código e imagens...">${escapeText(state.stLBody)}</textarea>`
              }
            </div>
            <div class="edu3-field">
              <label>Pergunta do Teste Feynman (LumeAI)</label>
              <input id="st-l-feynman" value="${escapeText(state.stLFeynman)}" placeholder="O que o aluno precisa explicar com as próprias palavras?" />
            </div>
            <div style="display:grid; grid-template-columns:1.4fr 0.6fr; gap:10px;">
              <div class="edu3-field">
                <label>Livro da Biblioteca Viva (opcional)</label>
                <select id="st-l-book">
                  <option value="">Nenhum livro vinculado</option>
                  ${state.availableBooks
                    .map(
                      (b) => `<option value="${escapeText(b.id)}" ${state.stLBookId === b.id ? 'selected' : ''}>${escapeText(b.title)}</option>`
                    )
                    .join('')}
                </select>
              </div>
              <div class="edu3-field">
                <label>Página</label>
                <input id="st-l-page" type="number" min="1" value="${escapeText(state.stLPageNum)}" placeholder="Ex.: 14" />
              </div>
            </div>
            <div class="edu3-field">
              <label>Orientação de pesquisa no livro (opcional)</label>
              <input id="st-l-book-note" value="${escapeText(state.stLBookNote)}" placeholder="Ex.: Ler o capítulo 2 antes do exercício." />
            </div>
            <button class="edu3-btn edu3-btn-outline" id="st-add-lesson" style="width:100%; justify-content:center;">+ Adicionar Aula à Lista</button>
          </div>
        </div>

        <div class="edu3-panel">
          <h3 style="margin:0 0 6px; font-size:16.5px;">Aulas preparadas (${state.stDraftLessons.length})</h3>
          <p style="margin:0 0 12px; font-size:12.5px; color:#64748b;">As aulas entram encadeadas na ordem de pré-requisito.</p>

          ${
            state.stDraftLessons.length
              ? state.stDraftLessons
                  .map(
                    (l, idx) => `
              <div style="border:1px solid #dce3ee; border-radius:11px; padding:10px 12px; margin-bottom:8px; background:#f8fafc;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <strong style="font-size:13.5px;">Aula ${idx + 1}: ${escapeText(l.title)}</strong>
                  <button class="edu3-btn edu3-btn-outline" data-st-del-lesson="${idx}" style="padding:3px 8px; font-size:11.5px;">Remover</button>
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

          <div style="margin-top:14px; display:flex; flex-direction:column; gap:8px;">
            ${
              isInstitutional
                ? `<button class="edu3-btn edu3-btn-inst" id="st-submit-review" ${state.stSaving ? 'disabled' : ''} style="justify-content:center;">
                    ${state.stSaving ? 'Enviando...' : 'Enviar para Curadoria da Instituição'}
                  </button>`
                : `<button class="edu3-btn edu3-btn-primary" id="st-publish-indep" ${state.stSaving ? 'disabled' : ''} style="justify-content:center;">
                    ${state.stSaving ? 'Publicando...' : 'Publicar na Vitrine Aberta'}
                  </button>`
            }
            <button class="edu3-btn edu3-btn-outline" id="st-save-draft" data-draft-mode="${mode}" ${state.stSaving ? 'disabled' : ''} style="justify-content:center;">
              Salvar Rascunho Privado
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // ============================================================================
  // PORTA 1: UNIVERSO ABERTO (EDUCAÇÃO PÚBLICA)
  // ============================================================================
  function renderOpenWorld() {
    const publicTracks = getPublicTracks();
    const filtered =
      state.selectedArea === 'Todas'
        ? publicTracks
        : publicTracks.filter((t) => (t.area || '').toLowerCase() === state.selectedArea.toLowerCase());

    let content = '';
    if (state.openTab === 'vitrine') {
      content = `
        <div class="edu3-bridge">
          <div>
            <h3>Procurando o Curso Completo de Computação (87 aulas + Laboratórios)?</h3>
            <p>Ele mora no <strong>Mundo Tecnologia</strong>, junto com o Raio-X Vivo, portas lógicas e simuladores práticos.</p>
          </div>
          <button class="edu3-btn edu3-btn-inst" data-edu-nav="/tecnologia">Ir para Mundo Tecnologia →</button>
        </div>

        <div class="edu3-filters">
          ${AREAS.map(
            (area) => `
            <button class="edu3-chip ${state.selectedArea === area ? 'active' : ''}" data-edu-area="${escapeText(area)}">${escapeText(area)}</button>
          `
          ).join('')}
        </div>

        <div class="edu3-grid">
          ${
            filtered.length
              ? filtered
                  .map(
                    (t) => `
              <article class="edu3-card">
                <div class="edu3-meta">
                  <span class="edu3-tag">${escapeText(t.area)} · ${escapeText(t.level)}</span>
                  ${renderOriginBadge(t)}
                </div>
                <h2>${escapeText(t.title)}</h2>
                <p>${escapeText(t.summary || 'Trilha pela raiz com validação Feynman.')}</p>
                <div style="font-size:12.5px; color:#475569; border-top:1px solid #eef2f7; padding-top:8px;">
                  Por <strong>${escapeText(t.authorDisplayName)}</strong> · ${t.nodes.length} aula(s)
                </div>
                <div style="display:flex; justify-content:flex-end;">
                  <button class="edu3-btn edu3-btn-primary" data-edu-open-track="${escapeText(t.id)}">Abrir trilha →</button>
                </div>
              </article>
            `
                  )
                  .join('')
              : `<div class="edu3-panel" style="grid-column:1/-1; text-align:center; color:#64748b;">Nenhuma trilha pública nesta área ainda.</div>`
          }
        </div>
      `;
    } else if (state.openTab === 'caderno') {
      content = `
        <div class="edu3-two-col">
          <div class="edu3-panel">
            <span class="edu3-tag">Caderno Vivo · 1 / 7 / 30 dias</span>
            <h2 style="margin:8px 0 12px; font-size:18px;">Criar cartão de revisão espaçada</h2>
            <form id="edu-card-form">
              <div class="edu3-field">
                <label>Pergunta / Conceito (Frente)</label>
                <input id="edu-fc-front" value="${escapeText(state.newFront)}" placeholder="Ex.: O que é uma função?" />
              </div>
              <div class="edu3-field">
                <label>Explicação com suas palavras (Verso)</label>
                <textarea id="edu-fc-back" rows="3" placeholder="Regra que transforma cada entrada em uma única saída...">${escapeText(state.newBack)}</textarea>
              </div>
              <button type="submit" class="edu3-btn edu3-btn-primary" ${state.savingCard ? 'disabled' : ''}>
                ${state.savingCard ? 'Salvando...' : '+ Salvar cartão'}
              </button>
            </form>
          </div>

          <div class="edu3-panel">
            <h3 style="margin:0 0 10px; font-size:16.5px;">Meus cartões (${state.flashcards.length})</h3>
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
                        <button class="edu3-btn edu3-btn-outline" data-edu-flip="${escapeText(fc.id)}" style="padding:5px 10px; font-size:12px;">${flipped ? 'Ocultar' : 'Ver resposta'}</button>
                        <button class="edu3-btn edu3-btn-outline" data-edu-review="${escapeText(fc.id)}" data-edu-days="1" style="padding:5px 9px; font-size:12px;">1d</button>
                        <button class="edu3-btn edu3-btn-outline" data-edu-review="${escapeText(fc.id)}" data-edu-days="7" style="padding:5px 9px; font-size:12px;">7d</button>
                        <button class="edu3-btn edu3-btn-outline" data-edu-review="${escapeText(fc.id)}" data-edu-days="30" style="padding:5px 9px; font-size:12px;">30d</button>
                        <button class="edu3-btn edu3-btn-outline" data-edu-del-fc="${escapeText(fc.id)}" style="padding:5px 9px; font-size:12px; color:#991b1b;">Excluir</button>
                      </div>
                    </div>
                  `;
                    })
                    .join('')
                : `<p style="font-size:13.5px; color:#64748b; margin:0;">Nenhum cartão salvo ainda.</p>`
            }
          </div>
        </div>
      `;
    } else if (state.openTab === 'salas') {
      content = `
        <div class="edu3-two-col">
          <div class="edu3-panel">
            <span class="edu3-tag">Pomodoro · Foco 25/5</span>
            <div id="edu-pomo-clock" style="font-size:42px; font-weight:800; margin:12px 0 8px;">${formatClock(state.pomodoroSeconds)}</div>
            <div class="edu3-field">
              <label>Meta deste bloco</label>
              <input id="edu-pomo-goal" value="${escapeText(state.pomodoroGoal)}" />
            </div>
            <div style="display:flex; gap:8px;">
              <button class="edu3-btn edu3-btn-primary" id="edu-pomo-toggle">${state.pomodoroRunning ? 'Pausar' : 'Iniciar 25 min'}</button>
              <button class="edu3-btn edu3-btn-outline" id="edu-pomo-reset">Reiniciar</button>
            </div>
          </div>

          <div class="edu3-panel">
            <h3 style="margin:0 0 10px; font-size:16.5px;">Salas de Estudo da Comunidade</h3>
            <form id="edu-room-form" style="display:flex; gap:8px; margin-bottom:14px;">
              <input id="edu-room-title" value="${escapeText(state.newRoomTitle)}" placeholder="Ex.: Revisão de Cálculo I — 25 min" style="flex:1; border:1px solid #cfd8e5; border-radius:10px; padding:8px 11px;" />
              <button type="submit" class="edu3-btn edu3-btn-primary" ${state.creatingRoom ? 'disabled' : ''}>Abrir sala</button>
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
                    <button class="edu3-btn edu3-btn-outline" data-edu-join-room="${escapeText(r.title)}" style="padding:5px 10px; font-size:12px;">Entrar</button>
                  </div>
                `
                    )
                    .join('')
                : `<p style="font-size:13px; color:#64748b; margin:0;">Nenhuma sala aberta agora.</p>`
            }
          </div>
        </div>
      `;
    } else if (state.openTab === 'indep_studio') {
      const user = getUser();
      content = !user
        ? `<div class="edu3-panel" style="text-align:center; padding:32px;">
             <h2 style="margin:0 0 8px;">Educador Independente</h2>
             <p style="color:#475569; margin:0 0 16px;">Entre na sua conta EloLume para publicar trilhas públicas como educador independente.</p>
             <button class="edu3-btn edu3-btn-primary" id="edu-open-auth">Entrar / Criar Conta</button>
           </div>`
        : renderStudioBuilder({ mode: 'independent', institutionName: null });
    }

    const activeMem = getActiveMembership();
    return `
      <section class="edu3-banner">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <span class="edu3-badge"><span class="edu3-dot"></span> Mundo Educação · Universo Aberto</span>
          <button class="edu3-btn edu3-btn-inst" data-portal-mode="campus">
            ${activeMem ? `Entrar no Campus · ${escapeText(activeMem.institutions?.name || 'Minha Instituição')} →` : 'Entrar na Minha Instituição →'}
          </button>
        </div>
        <h1>Aprender pela raiz, em um ecossistema de verdade.</h1>
        <p>Trilhas da EloLume, de educadores independentes e cursos abertos de instituições parceiras — com vídeo, Teste Feynman pela LumeAI e livros abertos direto na Biblioteca Viva.</p>
      </section>

      <nav class="edu3-tabs">
        <div class="edu3-tabs-left">
          <button class="edu3-tab ${state.openTab === 'vitrine' ? 'active' : ''}" data-open-tab="vitrine">Trilhas Públicas <span class="edu3-pill">${publicTracks.length}</span></button>
          <button class="edu3-tab ${state.openTab === 'caderno' ? 'active' : ''}" data-open-tab="caderno">Caderno &amp; Revisão <span class="edu3-pill">${state.flashcards.length}</span></button>
          <button class="edu3-tab ${state.openTab === 'salas' ? 'active' : ''}" data-open-tab="salas">Salas de Foco</button>
        </div>
        <button class="edu3-btn ${state.openTab === 'indep_studio' ? 'edu3-btn-primary' : 'edu3-btn-outline'}" data-open-tab="indep_studio">
          + Educador Independente
        </button>
      </nav>

      ${content}
    `;
  }

  // ============================================================================
  // PORTA 2: MINHA INSTITUIÇÃO (CAMPUS DIGITAL SEPARADO POR PAPEL — RBAC)
  // ============================================================================
  function renderCampusGate() {
    const user = getUser();
    if (!user) {
      return `
        <div class="edu3-panel" style="max-width:560px; margin:20px auto; text-align:center; padding:30px;">
          <span class="edu3-badge edu3-badge-inst"><span class="edu3-dot edu3-dot-inst"></span> Acesso Institucional</span>
          <h2 style="margin:12px 0 8px;">Entre na sua conta EloLume</h2>
          <p style="font-size:13.5px; color:#475569; margin:0 0 18px;">
            O acesso ao Campus da sua escola ou universidade usa o seu login único EloLume + o código de autenticação fornecido pela instituição.
          </p>
          <button class="edu3-btn edu3-btn-inst" id="edu-open-auth">Entrar / Criar Conta</button>
        </div>
      `;
    }

    return `
      <div style="max-width:580px; margin:0 auto 10px;">
        <button class="edu3-btn edu3-btn-outline" data-portal-mode="open">← Voltar ao Mundo Educação aberto</button>
      </div>
      <div class="edu3-panel" style="max-width:580px; margin:0 auto; padding:26px;">
        <span class="edu3-badge edu3-badge-inst"><span class="edu3-dot edu3-dot-inst"></span> Autenticação de Campus</span>
        <h2 style="margin:10px 0 6px; font-size:20px;">Entrar na sua Escola ou Universidade</h2>
        <p style="font-size:13.5px; color:#475569; margin:0 0 16px;">
          Digite o código de autenticação fornecido pela sua instituição (Aluno/RA, Professor ou Coordenação). O ambiente do Campus será liberado automaticamente conforme o seu papel.
        </p>
        <form id="edu-invite-form" style="display:flex; gap:8px; flex-wrap:wrap;">
          <input id="edu-invite-code" value="${escapeText(state.inviteCode)}" placeholder="Ex.: FEA-A9K2" style="flex:1; min-width:200px; border:1px solid #cfd8e5; border-radius:10px; padding:10px 12px; font-size:14px;" />
          <button type="submit" class="edu3-btn edu3-btn-inst" ${state.redeemingInvite ? 'disabled' : ''}>
            ${state.redeemingInvite ? 'Autenticando...' : 'Entrar no Campus'}
          </button>
        </form>
      </div>
    `;
  }

  function renderCampusStudentView(mem) {
    const instId = mem.institution_id;
    const instName = mem.institutions?.name || 'Minha Instituição';
    const term = getCurriculumTerm(mem);
    const instTracks = getInstitutionPublishedTracks(instId);

    return `
      <div style="margin-bottom:12px;">
        <h2 style="margin:0 0 4px; font-size:18px;">${escapeText(term)}s · ${escapeText(instName)}</h2>
        <p style="margin:0; font-size:13px; color:#475569;">Conteúdo oficial disponibilizado pela sua instituição. Livros indicados abrem direto na Biblioteca Viva sem novo login.</p>
      </div>
      <div class="edu3-grid">
        ${
          instTracks.length
            ? instTracks
                .map(
                  (t) => `
            <article class="edu3-card">
              <div class="edu3-meta">
                <span class="edu3-tag">${escapeText(t.area)} · ${escapeText(t.level)}</span>
                ${renderOriginBadge(t)}
              </div>
              <h2>${escapeText(t.title)}</h2>
              <p>${escapeText(t.summary || 'Disciplina oficial da instituição.')}</p>
              <div style="font-size:12.5px; color:#475569; border-top:1px solid #eef2f7; padding-top:8px;">
                Prof. <strong>${escapeText(t.authorDisplayName)}</strong> · ${t.nodes.length} aula(s)
              </div>
              <div style="display:flex; justify-content:flex-end;">
                <button class="edu3-btn edu3-btn-inst" data-edu-open-track="${escapeText(t.id)}">Estudar disciplina →</button>
              </div>
            </article>
          `
                )
                .join('')
            : `<div class="edu3-panel" style="grid-column:1/-1; color:#64748b; font-size:13.5px;">A curadoria de ${escapeText(instName)} ainda não publicou disciplinas neste campus.</div>`
        }
      </div>
    `;
  }

  function renderCampusProfessorView(mem) {
    const user = getUser();
    const instId = mem.institution_id;
    const instName = mem.institutions?.name || 'Minha Instituição';
    const mySubmissions = state.dbTracks.filter((t) => t.institutionId === instId && t.authorId === user?.id);

    return `
      ${renderStudioBuilder({ mode: 'institution', institutionName: instName, curriculumTerm: getCurriculumTerm(mem) })}

      <div class="edu3-panel" style="margin-top:16px;">
        <h3 style="margin:0 0 8px; font-size:16.5px;">Meus envios para ${escapeText(instName)} (${mySubmissions.length})</h3>
        ${
          mySubmissions.length
            ? mySubmissions
                .map(
                  (t) => `
              <div style="border:1px solid #dce3ee; border-radius:11px; padding:11px 13px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; background:#f8fafc;">
                <div>
                  <strong style="font-size:14px;">${escapeText(t.title)}</strong>
                  <div style="font-size:12px; color:#475569;">${t.nodes.length} aula(s) · Status: <strong>${escapeText(statusLabel(t.status))}</strong></div>
                </div>
                <div style="display:flex; gap:8px;">
                  ${
                    t.status === 'draft'
                      ? `<button class="edu3-btn edu3-btn-inst" data-prof-resubmit="${escapeText(t.id)}" style="padding:6px 11px; font-size:12px;">Enviar para Curadoria</button>`
                      : ''
                  }
                  <button class="edu3-btn edu3-btn-outline" data-edu-open-track="${escapeText(t.id)}" style="padding:6px 11px; font-size:12px;">Visualizar</button>
                </div>
              </div>
            `
                )
                .join('')
            : `<p style="font-size:13px; color:#64748b; margin:0;">Você ainda não preparou nenhuma disciplina para esta instituição.</p>`
        }
      </div>
    `;
  }

  function renderCampusCuratorView(mem) {
    const instId = mem.institution_id;
    const instName = mem.institutions?.name || 'Minha Instituição';
    const instSlug = mem.institutions?.slug || 'INST';
    const pending = state.dbTracks.filter((t) => t.institutionId === instId && t.status === 'pending_institution_review');
    const published = getInstitutionPublishedTracks(instId);

    return `
      <div class="edu3-two-col">
        <div class="edu3-panel">
          <span class="edu3-tag">Painel da Curadoria · ${escapeText(instName)}</span>
          <h2 style="margin:8px 0 6px; font-size:18px;">Fila de Revisão dos Professores (${pending.length})</h2>
          <p style="margin:0 0 12px; font-size:13px; color:#64748b;">
            Revise as aulas enviadas pelos professores. Você pode publicar no Campus, publicar na vitrine aberta ou devolver para ajuste.
          </p>
          ${
            pending.length
              ? pending
                  .map(
                    (t) => `
                <div style="border:1px solid #dce3ee; border-radius:12px; padding:12px; margin-bottom:10px; background:#f8fafc;">
                  <strong>${escapeText(t.title)}</strong>
                  <div style="font-size:12.5px; color:#475569; margin:3px 0 10px;">
                    Prof. ${escapeText(t.authorDisplayName)} · ${t.nodes.length} aula(s) · ${escapeText(t.area)}
                  </div>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button class="edu3-btn edu3-btn-outline" data-edu-open-track="${escapeText(t.id)}" style="padding:6px 10px; font-size:12px;">Revisar aulas</button>
                    <button class="edu3-btn edu3-btn-inst" data-inst-approve="${escapeText(t.id)}" data-inst-vis="institution_only" style="padding:6px 10px; font-size:12px;">Publicar (Exclusiva)</button>
                    <button class="edu3-btn edu3-btn-primary" data-inst-approve="${escapeText(t.id)}" data-inst-vis="public" style="padding:6px 10px; font-size:12px;">Publicar (Pública)</button>
                    <button class="edu3-btn edu3-btn-outline" data-inst-return="${escapeText(t.id)}" style="padding:6px 10px; font-size:12px; color:#92400e;">Devolver p/ ajuste</button>
                  </div>
                </div>
              `
                  )
                  .join('')
              : `<div style="padding:16px; border:1px dashed #cbd5e1; border-radius:12px; color:#64748b; font-size:13px;">Nenhuma trilha aguardando curadoria agora.</div>`
          }

          <div style="margin-top:16px; border-top:1px solid #e2e8f0; padding-top:12px;">
            <h3 style="margin:0 0 8px; font-size:15px;">Já publicadas neste Campus (${published.length})</h3>
            ${
              published.length
                ? published
                    .map(
                      (t) => `
                  <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 10px; border:1px solid #e2e8f0; border-radius:10px; margin-bottom:6px; font-size:13px;">
                    <span><strong>${escapeText(t.title)}</strong> (${t.visibility === 'institution_only' ? 'Exclusiva' : 'Pública'})</span>
                    <button class="edu3-btn edu3-btn-outline" data-edu-open-track="${escapeText(t.id)}" style="padding:4px 9px; font-size:11.5px;">Abrir</button>
                  </div>
                `
                    )
                    .join('')
                : `<p style="font-size:12.5px; color:#64748b; margin:0;">Nenhuma disciplina publicada ainda.</p>`
            }
          </div>
        </div>

        <div class="edu3-panel">
          ${
            mem.role === 'institution_admin'
              ? `
            <div style="margin-bottom:16px; padding-bottom:14px; border-bottom:1px solid #e2e8f0;">
              <span class="edu3-tag">Padrão da Instituição</span>
              <h2 style="margin:8px 0 6px; font-size:16.5px;">Como sua instituição chama as matérias?</h2>
              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                <select id="inst-curriculum-term" style="flex:1; min-width:190px; border:1px solid #cfd8e5; border-radius:9px; padding:8px 10px; font-size:13px;">
                  ${['Unidade Curricular (UC)', 'Disciplina', 'Matéria', 'Módulo']
                    .map((opt) => `<option value="${opt}" ${getCurriculumTerm(mem) === opt ? 'selected' : ''}>${opt}</option>`)
                    .join('')}
                </select>
                <button type="button" class="edu3-btn edu3-btn-inst" id="inst-save-term" style="padding:8px 12px; font-size:12.5px;">Salvar padrão</button>
              </div>
            </div>
          `
              : ''
          }
          <span class="edu3-tag">Autenticação &amp; Convites</span>
          <h2 style="margin:8px 0 6px; font-size:18px;">Gerar Código de Acesso do Campus</h2>
          <p style="margin:0 0 12px; font-size:13px; color:#64748b;">
            Gere códigos separados por papel para alunos (RA), professores ou equipe de curadoria entrarem autenticados.
          </p>
          <form id="inst-create-invite-form">
            <div style="display:grid; grid-template-columns:1.2fr 0.8fr; gap:10px;">
              <div class="edu3-field">
                <label>Papel do código</label>
                <select id="inst-inv-role">
                  <option value="student" ${state.newInviteRole === 'student' ? 'selected' : ''}>Aluno</option>
                  <option value="professor" ${state.newInviteRole === 'professor' ? 'selected' : ''}>Professor</option>
                  <option value="institution_curator" ${state.newInviteRole === 'institution_curator' ? 'selected' : ''}>Curador</option>
                </select>
              </div>
              <div class="edu3-field">
                <label>Limite de usos</label>
                <input id="inst-inv-max" type="number" min="1" max="5000" value="${escapeText(state.newInviteMaxUses)}" />
              </div>
            </div>
            <button type="submit" class="edu3-btn edu3-btn-inst" data-inst-slug="${escapeText(instSlug)}" ${state.creatingInvite ? 'disabled' : ''}>
              ${state.creatingInvite ? 'Gerando...' : '+ Gerar novo código'}
            </button>
          </form>

          <div style="margin-top:14px; border-top:1px solid #e2e8f0; padding-top:12px;">
            <h3 style="margin:0 0 8px; font-size:14.5px;">Códigos ativos (${state.instInvites.length})</h3>
            ${
              state.instInvites.length
                ? state.instInvites
                    .map(
                      (inv) => `
                  <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 10px; border:1px solid #dce3ee; border-radius:9px; margin-bottom:6px; background:#f8fafc; font-size:12.5px;">
                    <div>
                      <strong style="font-family:monospace; font-size:13.5px;">${escapeText(inv.code)}</strong>
                      <span style="color:#475569; margin-left:6px;">${escapeText(roleLabel(inv.role))}</span>
                    </div>
                    <span style="color:#64748b;">${inv.uses_count}/${inv.max_uses} usos</span>
                  </div>
                `
                    )
                    .join('')
                : `<p style="font-size:12.5px; color:#64748b; margin:0;">Nenhum código gerado ainda.</p>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderCampusWorld() {
    const activeMem = getActiveMembership();
    if (!activeMem || state.showJoinMoreForm) {
      return `
        ${
          activeMem
            ? `<div style="margin-bottom:10px;"><button class="edu3-btn edu3-btn-outline" id="campus-cancel-join">← Voltar ao meu Campus</button></div>`
            : ''
        }
        ${renderCampusGate()}
      `;
    }

    const instName = activeMem.institutions?.name || 'Minha Instituição';
    let roleBody = '';
    if (activeMem.role === 'student') {
      roleBody = renderCampusStudentView(activeMem);
    } else if (activeMem.role === 'professor') {
      roleBody = renderCampusProfessorView(activeMem);
    } else {
      roleBody = renderCampusCuratorView(activeMem);
    }

    return `
      <section class="edu3-banner edu3-banner-campus">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <span class="edu3-badge edu3-badge-inst"><span class="edu3-dot edu3-dot-inst"></span> Ambiente Fechado do Campus · ${escapeText(roleLabel(activeMem.role))}</span>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            ${
              state.myMemberships.length > 1
                ? `<select id="campus-switch-inst" style="border:1px solid #c5d5ec; border-radius:9px; padding:6px 10px; font-size:12.5px; background:#fff;">
                    ${state.myMemberships
                      .map(
                        (m) =>
                          `<option value="${escapeText(m.institution_id)}" ${m.institution_id === activeMem.institution_id ? 'selected' : ''}>${escapeText(m.institutions?.name || 'Instituição')} (${escapeText(roleLabel(m.role))})</option>`
                      )
                      .join('')}
                  </select>`
                : ''
            }
            <button class="edu3-btn edu3-btn-outline" id="campus-add-another" style="padding:6px 11px; font-size:12px;">+ Trocar / Novo código</button>
            <button class="edu3-btn edu3-btn-outline" data-portal-mode="open" style="padding:6px 11px; font-size:12px; color:#991b1b; border-color:#fecaca; background:#fff5f5;">Sair do Campus</button>
          </div>
        </div>
        <h1>${escapeText(instName)}</h1>
        <p>Você está dentro do campus exclusivo da <strong>${escapeText(instName)}</strong> como <strong>${escapeText(roleLabel(activeMem.role))}</strong> (padrão curricular: <strong>${escapeText(getCurriculumTerm(activeMem))}</strong>). Tudo o que você fizer aqui pertence exclusivamente a esta instituição.</p>
      </section>

      ${roleBody}
    `;
  }

  function render() {
    const openedTrack = getOpenedTrack();

    stageElement.innerHTML = `
      <div class="edu3-wrap">
        ${openedTrack ? renderTrackDetail(openedTrack) : state.portalMode === 'campus' ? renderCampusWorld() : renderOpenWorld()}
      </div>
    `;
    hydrateEditorialDiagrams(stageElement).catch(() => {});
  }

  async function saveTrack({ mode, targetStatus }) {
    const user = getUser();
    if (!user) {
      openAuthModal('signup');
      return;
    }
    if (!state.stTitle.trim() || !state.stDraftLessons.length) {
      showToast('Preencha o título e adicione pelo menos 1 aula.', 'error');
      return;
    }

    const activeMem = mode === 'institution' ? getActiveMembership() : null;
    const instId = activeMem ? activeMem.institution_id : null;
    const visibility = instId ? 'institution_only' : 'public';

    state.stSaving = true;
    render();

    try {
      const { data: trackRow, error: trackErr } = await supabase
        .from('edu_tracks')
        .insert({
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
        })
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
          ? 'Trilha publicada na vitrine aberta!'
          : targetStatus === 'pending_institution_review'
            ? 'Trilha enviada para a Curadoria da Instituição!'
            : 'Rascunho privado salvo!',
        'success'
      );
      if (mode === 'independent') state.openTab = 'vitrine';
      await loadCloudData();
    } catch (err) {
      showToast(err?.message || 'Erro ao salvar trilha.', 'error');
    } finally {
      state.stSaving = false;
      render();
    }
  }

  stageElement.addEventListener(
    'click',
    async (e) => {
      const portalBtn = e.target.closest('[data-portal-mode]');
      if (portalBtn) {
        state.portalMode = portalBtn.getAttribute('data-portal-mode');
        state.openedTrackId = null;
        state.showJoinMoreForm = false;
        render();
        return;
      }

      const openTabBtn = e.target.closest('[data-open-tab]');
      if (openTabBtn) {
        state.openTab = openTabBtn.getAttribute('data-open-tab');
        state.openedTrackId = null;
        render();
        return;
      }

      if (e.target.closest('#campus-add-another')) {
        state.showJoinMoreForm = true;
        render();
        return;
      }
      if (e.target.closest('#inst-save-term') && supabase) {
        const activeMem = getActiveMembership();
        const sel = stageElement.querySelector('#inst-curriculum-term');
        if (!activeMem || !sel) return;
        const nextTerm = sel.value;
        const { error } = await supabase
          .from('institutions')
          .update({ curriculum_term: nextTerm })
          .eq('id', activeMem.institution_id);
        if (error) {
          showToast(error.message || 'Erro ao salvar padrão curricular.', 'error');
        } else {
          showToast(`Padrão da instituição atualizado para: ${nextTerm}`, 'success');
          await loadCloudData();
        }
        return;
      }

      if (e.target.closest('#campus-cancel-join')) {
        state.showJoinMoreForm = false;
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

      const snipBtn = e.target.closest('[data-edu-snippet]');
      if (snipBtn) {
        const key = snipBtn.getAttribute('data-edu-snippet');
        const snip = EDITORIAL_SNIPPETS?.[key];
        const textToInsert = typeof snip === 'string' ? snip : snip?.template || snip?.snippet || '';
        if (textToInsert) {
          const ta = stageElement.querySelector('#st-l-body');
          if (ta && !state.stLPreview) {
            const start = ta.selectionStart ?? state.stLBody.length;
            const end = ta.selectionEnd ?? state.stLBody.length;
            state.stLBody = state.stLBody.slice(0, start) + textToInsert + state.stLBody.slice(end);
          } else {
            state.stLBody = (state.stLBody ? state.stLBody + '\n\n' : '') + textToInsert;
            state.stLPreview = false;
          }
          render();
        }
        return;
      }

      if (e.target.closest('#st-l-toggle-preview')) {
        state.stLPreview = !state.stLPreview;
        render();
        return;
      }

      if (e.target.closest('#st-l-upload-img-btn')) {
        const input = stageElement.querySelector('#st-l-img-file');
        if (input) input.click();
        return;
      }

      if (e.target.closest('#st-add-lesson')) {
        if (!state.stLTitle.trim() || !state.stLBody.trim()) {
          showToast('Preencha o título e o conteúdo da aula.', 'error');
          return;
        }
        const selectedBook = state.availableBooks.find((b) => b.id === state.stLBookId);
        const lessonTitle = state.stLTitle.trim();
        const lessonVideoUrl = state.stLVideo.trim();
        const shouldSyncVideo = Boolean(state.stLSyncToVideos && lessonVideoUrl);
        state.stDraftLessons.push({
          title: lessonTitle,
          videoUrl: lessonVideoUrl,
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
        if (shouldSyncVideo) {
          const currentUser = getUser();
          const targetInstId = state.door === 'instituicao' ? state.activeInstitutionId || null : null;
          await registerVideoInMundoVideos({
            title: lessonTitle,
            url: lessonVideoUrl,
            area: state.stArea,
            authorName: getProfile()?.full_name || 'Educador EloLume',
            userId: currentUser?.id || null,
            institutionId: targetInstId,
          });
          state.mundoVideos = await loadMundoVideosCatalog();
        }
        state.stLPreview = false;
        state.stLSyncToVideos = false;
        showToast('Aula adicionada!', 'success');
        render();
        return;
      }

      const delDraftBtn = e.target.closest('[data-st-del-lesson]');
      if (delDraftBtn) {
        state.stDraftLessons.splice(Number(delDraftBtn.getAttribute('data-st-del-lesson')), 1);
        render();
        return;
      }

      if (e.target.closest('#st-publish-indep')) {
        await saveTrack({ mode: 'independent', targetStatus: 'published' });
        return;
      }
      if (e.target.closest('#st-submit-review')) {
        await saveTrack({ mode: 'institution', targetStatus: 'pending_institution_review' });
        return;
      }
      const saveDraftBtn = e.target.closest('#st-save-draft');
      if (saveDraftBtn) {
        await saveTrack({
          mode: saveDraftBtn.getAttribute('data-draft-mode') || 'independent',
          targetStatus: 'draft',
        });
        return;
      }

      const resubmitBtn = e.target.closest('[data-prof-resubmit]');
      if (resubmitBtn && supabase) {
        const id = resubmitBtn.getAttribute('data-prof-resubmit');
        const { error } = await supabase.from('edu_tracks').update({ status: 'pending_institution_review' }).eq('id', id);
        if (error) showToast(error.message || 'Erro ao reenviar.', 'error');
        else {
          showToast('Enviada novamente para a Curadoria!', 'success');
          await loadCloudData();
        }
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
        if (error) showToast(error.message || 'Erro ao publicar.', 'error');
        else {
          showToast('Disciplina publicada oficialmente pela instituição!', 'success');
          await loadCloudData();
        }
        return;
      }

      const returnBtn = e.target.closest('[data-inst-return]');
      if (returnBtn && supabase) {
        const id = returnBtn.getAttribute('data-inst-return');
        const { error } = await supabase.from('edu_tracks').update({ status: 'draft' }).eq('id', id);
        if (error) showToast(error.message || 'Erro ao devolver.', 'error');
        else {
          showToast('Trilha devolvida para ajuste na Mesa do Professor.', 'info');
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
      if (id === 'inst-inv-max') state.newInviteMaxUses = e.target.value;
      if (id === 'edu-fc-front') state.newFront = e.target.value;
      if (id === 'edu-fc-back') state.newBack = e.target.value;
      if (id === 'edu-pomo-goal') state.pomodoroGoal = e.target.value;
      if (id === 'edu-room-title') state.newRoomTitle = e.target.value;
    },
    { signal }
  );

  stageElement.addEventListener(
    'change',
    async (e) => {
      const id = e.target.id;
      if (id === 'st-area') state.stArea = e.target.value;
      if (id === 'st-level') state.stLevel = e.target.value;
      if (id === 'st-l-book') state.stLBookId = e.target.value;
      if (id === 'st-l-video-pick' && e.target.value) {
        state.stLVideo = e.target.value;
        render();
      }
      if (id === 'st-l-sync-videos') {
        state.stLSyncToVideos = Boolean(e.target.checked);
      }
      if (id === 'st-l-img-file') {
        const file = e.target.files?.[0];
        if (!file) return;
        const user = getUser();
        if (!user) {
          openAuthModal('login');
          return;
        }
        state.stLUploadingImg = true;
        render();
        try {
          const db = dbModule?.default || dbModule;
          const folderKey = state.activeInstitutionId || 'educacao-aulas';
          const url = db?.uploadBookImage
            ? await db.uploadBookImage(user.id, folderKey, file)
            : '';
          if (url) {
            state.stLBody = `${state.stLBody ? state.stLBody + '\n\n' : ''}![${file.name.replace(/\.[^.]+$/, '')}](${url})\n`;
            state.stLPreview = false;
            showToast('Imagem inserida na aula!', 'success');
          } else {
            state.stLBody = `${state.stLBody ? state.stLBody + '\n\n' : ''}![Descrição da imagem](https://)\n`;
            showToast('Modelo de imagem inserido no texto.', 'info');
          }
        } catch (err) {
          showToast(err?.message || 'Não foi possível enviar a imagem agora.', 'error');
        } finally {
          state.stLUploadingImg = false;
          render();
        }
      }
      if (id === 'inst-inv-role') state.newInviteRole = e.target.value;
      if (id === 'campus-switch-inst') {
        state.activeInstitutionId = e.target.value;
        await loadCloudData();
      }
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
            state.activeInstitutionId = data.institution_id;
            state.showJoinMoreForm = false;
            showToast(`Bem-vindo(a) ao Campus ${data.institution_name} (${roleLabel(data.role)})!`, 'success');
            await loadCloudData();
          }
        } catch (err) {
          showToast(err?.message || 'Erro ao validar código.', 'error');
        } finally {
          state.redeemingInvite = false;
          render();
        }
        return;
      }

      if (e.target.id === 'inst-create-invite-form') {
        e.preventDefault();
        const activeMem = getActiveMembership();
        const user = getUser();
        if (!activeMem || !user || !supabase || state.creatingInvite) return;
        state.creatingInvite = true;
        render();
        try {
          const code = generateInviteCode(activeMem.institutions?.slug);
          const maxUses = Math.max(1, Number(state.newInviteMaxUses) || 50);
          const { error } = await supabase.from('institution_invites').insert({
            institution_id: activeMem.institution_id,
            code,
            role: state.newInviteRole,
            max_uses: maxUses,
            created_by: user.id,
          });
          if (error) throw error;
          showToast(`Código ${code} gerado com sucesso!`, 'success');
          await loadCloudData();
        } catch (err) {
          showToast(err?.message || 'Erro ao gerar código.', 'error');
        } finally {
          state.creatingInvite = false;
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
