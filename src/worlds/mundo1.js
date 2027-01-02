import * as dbModule from '../services/db.js';
import { elolumeConfirm, elolumePrompt } from '../components/dialogModal.js';
import { supabase } from '../services/supabase.js';
import { VISUAL_ASSETS } from '../assets/visualAssets.js';
import { navigate } from '../core/router.js';
import { openAuthModal } from '../components/authModal.js';
import {
  renderEditorialHtml,
  hydrateEditorialDiagrams,
  EDITORIAL_SNIPPETS,
} from '../services/editorialRenderer.js';

const FREE_CATEGORIES = [
  'Literatura / Ficção',
  'Biografia / Relato Pessoal',
  'Geral / Ensaio Livre',
];

const TECHNICAL_CATEGORIES = [
  'Engenharia',
  'Ciência',
  'Teologia',
  'Medicina',
  'Direito',
  'Tecnologia',
  'Educação',
];

const ALL_CATEGORIES = [...TECHNICAL_CATEGORIES, ...FREE_CATEGORIES];

const SHOWCASE_BOOKS = [
  {
    id: 'showcase-engenharia-sistemas',
    title: 'Arquitetura de Sistemas Inteligentes',
    subtitle: 'Do projeto lógico à tomada de decisão em engenharia moderna',
    category: 'Engenharia',
    cover_theme: 'cosmos',
    synopsis: 'Guia introdutório do catálogo EloLume sobre modelagem modular, confiabilidade e pensamento sistêmico aplicado.',
    status: 'published',
    is_featured: true,
    is_showcase: true,
    author: { full_name: 'Curadoria EloLume' },
    sample_pages: [
      {
        chapter: 'Introdução — Pensar em Sistemas',
        content: 'Todo grande projeto de engenharia nasce da clareza estrutural: entender como cada componente se comunica, onde estão os gargalos e quais regras mantêm o conjunto estável.\n\nEsta obra faz parte da vitrine inicial da Biblioteca Viva da EloLume para apresentar o formato de leitura imersiva da plataforma.',
      },
      {
        chapter: 'Capítulo 1 — Modularidade na Prática',
        content: 'Dividir um ecossistema em mundos independentes permite evoluir cada área sem quebrar o restante da plataforma. Quando o conhecimento é organizado com método, qualquer estudante ou pesquisador consegue aprender mais rápido.',
      },
    ],
  },
  {
    id: 'showcase-metodo-cientifico',
    title: 'Ciência, Evidência e Revisão por Pares',
    subtitle: 'Como construir obras técnicas confiáveis e verificáveis',
    category: 'Ciência',
    cover_theme: 'esmeralda',
    synopsis: 'Entenda por que a citação de fontes e o endosso de especialistas elevam a credibilidade de livros técnicos e acadêmicos.',
    status: 'published',
    is_featured: true,
    is_showcase: true,
    author: { full_name: 'Curadoria EloLume' },
    sample_pages: [
      {
        chapter: 'Introdução — O Valor das Fontes',
        content: 'Em áreas técnicas e científicas, afirmar um fato exige transparência: de onde veio o dado, qual estudo sustenta a tese e como outro especialista pode verificar a conclusão.\n\nNa EloLume, referências clicáveis conectam o leitor diretamente às fontes originais.',
      },
    ],
  },
  {
    id: 'showcase-arte-escrever',
    title: 'Guia do Autor Independente na EloLume',
    subtitle: 'Da primeira página ao Selo Editorial EloLume',
    category: 'Educação',
    cover_theme: 'ouro',
    synopsis: 'Um roteiro prático para estruturar prefácio, introdução, capítulos, referências e capa dentro do Estúdio do Autor.',
    status: 'published',
    is_featured: false,
    is_showcase: true,
    author: { full_name: 'Equipe Editorial EloLume' },
    sample_pages: [
      {
        chapter: 'Introdução — Publicando sua Primeira Obra',
        content: 'Qualquer leitor pode ativar seu Perfil de Autor na EloLume e transformar seus estudos, pesquisas ou histórias em livros organizados por capítulos ou em PDF.\n\nClique em "Quero Publicar" no topo da Biblioteca Viva para começar.',
      },
    ],
  },
];


const COPYRIGHT_LABELS = {
  original_author: 'Autor Original',
  licensed: 'Licenciado / Autorizado',
  public_domain: 'Domínio Público / CC',
};

const COVER_THEMES = {
  cosmos: {
    label: 'Cosmos',
    bg: 'linear-gradient(145deg, #0f172a 0%, #1e1b4b 50%, #0ea5e9 100%)',
    accent: '#38bdf8',
  },
  esmeralda: {
    label: 'Esmeralda',
    bg: 'linear-gradient(145deg, #052e16 0%, #065f46 55%, #10b981 100%)',
    accent: '#34d399',
  },
  ouro: {
    label: 'Ouro',
    bg: 'linear-gradient(145deg, #1c1917 0%, #78350f 55%, #d97706 100%)',
    accent: '#fbbf24',
  },
  rubi: {
    label: 'Rubi',
    bg: 'linear-gradient(145deg, #1f1024 0%, #7f1d1d 55%, #e11d48 100%)',
    accent: '#fb7185',
  },
  noite: {
    label: 'Noite',
    bg: 'linear-gradient(145deg, #020617 0%, #1e293b 60%, #475569 100%)',
    accent: '#94a3b8',
  },
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (!n) return '';
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function countWords(text) {
  const clean = String(text || '').trim();
  if (!clean) return 0;
  return clean.split(/\s+/).length;
}

const BOOK_FORMATS = [
  {
    key: 'bolso_12x18',
    label: 'Bolso (Pocket)',
    size: '12 × 18 cm',
    linesRange: '20–23 linhas (máx. 25)',
    targetLines: 25,
    targetWords: 220,
    charsPerLine: 44,
    hint: 'Livros curtos, devocionais, bolso',
  },
  {
    key: 'leitura_14x21',
    label: 'Leitura (Tradicional)',
    size: '14 × 21 cm',
    linesRange: '30–32 linhas (máx. 35)',
    targetLines: 35,
    targetWords: 320,
    charsPerLine: 56,
    hint: 'Literatura, teologia, psicologia, biografia',
  },
  {
    key: 'tecnico_a4',
    label: 'Técnico / Grande (A4)',
    size: '21 × 29,7 cm',
    linesRange: '45–50 linhas (máx. 55)',
    targetLines: 55,
    targetWords: 620,
    charsPerLine: 82,
    hint: 'Engenharia, manuais técnicos, cursos completos',
  },
];

function getBookFormatMeta(formatKey) {
  return BOOK_FORMATS.find((f) => f.key === formatKey) || BOOK_FORMATS[1];
}

function getBookSheetLayout(formatKey) {
  const fmt = getBookFormatMeta(formatKey);
  if (fmt.key === 'bolso_12x18') {
    return {
      fmt,
      sheetMaxW: '430px',
      minH: '640px',
      padClass: 'px-7 sm:px-9 py-8',
    };
  }
  if (fmt.key === 'tecnico_a4') {
    return {
      fmt,
      sheetMaxW: '760px',
      minH: '1040px',
      padClass: 'px-8 sm:px-14 py-10',
    };
  }
  return {
    fmt,
    sheetMaxW: '540px',
    minH: '790px',
    padClass: 'px-8 sm:px-11 py-9',
  };
}

function estimatePageMetrics(content, formatKey) {
  const fmt = getBookFormatMeta(formatKey);
  const raw = String(content || '');
  const words = countWords(raw);
  const chars = raw.length;
  if (!raw.trim()) {
    return {
      fmt,
      words: 0,
      chars,
      lines: 0,
      mediaCount: 0,
      pct: 0,
      status: 'ok',
    };
  }

  let lines = 0;
  let mediaCount = 0;
  const rawLines = raw.split(/\r?\n/);
  let inCode = false;
  let inMermaid = false;

  for (const line of rawLines) {
    const t = line.trim();
    if (t.startsWith('```')) {
      if (!inCode) {
        inCode = true;
        inMermaid = t.toLowerCase().includes('mermaid');
        if (inMermaid) {
          lines += 9;
          mediaCount += 1;
        } else {
          lines += 2;
        }
      } else {
        inCode = false;
        inMermaid = false;
      }
      continue;
    }
    if (inCode) {
      if (!inMermaid) lines += 1;
      continue;
    }
    if (!t) continue;
    if (/^!\[[^\]]*\]\([^)]+\)/.test(t)) {
      lines += 8;
      mediaCount += 1;
      continue;
    }
    if (t.startsWith('$$')) {
      lines += 2;
      continue;
    }
    if (/^#{1,3}\s+/.test(t)) {
      lines += 2;
      continue;
    }
    if (t.startsWith('|') && t.endsWith('|')) {
      lines += 1.2;
      continue;
    }
    const cleanText = t.replace(/[*_`~#>\[\]]/g, '');
    lines += Math.max(1, Math.ceil(cleanText.length / fmt.charsPerLine));
  }

  const estLines = Math.round(lines);
  const pct = Math.round((estLines / fmt.targetLines) * 100);
  const status = estLines > fmt.targetLines ? 'full' : pct >= 85 ? 'near' : 'ok';
  return { fmt, words, chars, lines: estLines, mediaCount, pct, status };
}

function renderPageMeterInnerHtml(content, formatKey) {
  const m = estimatePageMetrics(content, formatKey);
  const tone =
    m.status === 'full'
      ? {
          wrap: 'bg-rose-50 border-rose-300 text-rose-800',
          bar: 'bg-rose-500',
          tip: 'Limite excedido — reduza para salvar',
        }
      : m.status === 'near'
      ? {
          wrap: 'bg-amber-50 border-amber-200 text-amber-900',
          bar: 'bg-amber-500',
          tip: 'Quase no limite da folha',
        }
      : {
          wrap: 'bg-emerald-50/80 border-emerald-200 text-emerald-900',
          bar: 'bg-emerald-500',
          tip: `${m.fmt.size}`,
        };
  const barW = Math.min(100, Math.max(0, m.pct));
  return `
    <div class="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border text-[11px] font-medium ${tone.wrap}" title="${escapeHtml(m.fmt.label)} (${escapeHtml(m.fmt.size)}) — ${escapeHtml(tone.tip)}">
      <span class="font-bold whitespace-nowrap">${m.lines}/${m.fmt.targetLines} linhas</span>
      <span class="opacity-60">•</span>
      <span class="whitespace-nowrap">${formatPtNumber(m.words)}/${m.fmt.targetWords} pal.</span>
      <span class="opacity-60">•</span>
      <span class="whitespace-nowrap">${formatPtNumber(m.chars || 0)} carac.</span>
      ${m.mediaCount ? `<span class="opacity-60">•</span><span class="whitespace-nowrap">${m.mediaCount} mídia</span>` : ''}
      <span class="hidden md:inline-block w-14 h-1.5 rounded-full bg-black/10 overflow-hidden">
        <span class="block h-full ${tone.bar} transition-all" style="width:${barW}%"></span>
      </span>
      <span class="hidden lg:inline text-[10px] font-semibold opacity-85 whitespace-nowrap">${escapeHtml(tone.tip)}</span>
    </div>
  `;
}

function sectionBadge(ch) {
  if (ch.section_type === 'preface' || ch.chapter_number === -1) return 'Prefácio';
  if (ch.section_type === 'introduction' || ch.chapter_number === 0) return 'Introdução';
  if (ch.section_type === 'conclusion' || ch.chapter_number === 9999) return 'Conclusão';
  return `Cap. ${ch.chapter_number}`;
}

function isTechnicalCategory(cat) {
  return TECHNICAL_CATEGORIES.includes(cat);
}

function renderBookCoverHtml(book, authorName, compact = false, opts = {}) {
  const theme = COVER_THEMES[book.cover_theme] || COVER_THEMES.cosmos;
  const titleSize = compact ? 'text-sm sm:text-base' : 'text-lg';
  const showFormatBadge = opts.showFormatBadge !== false;
  const formatBadge =
    book.source_type === 'pdf'
      ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white shadow-sm">PDF</span>`
      : `<span class="text-[10px] font-semibold tracking-wider text-white/75">ELOLUME</span>`;

  if (book.cover_url) {
    return `
      <div class="relative aspect-[2/3] w-full rounded-xl overflow-hidden shadow-md bg-slate-100 border border-slate-200/80">
        <img src="${escapeHtml(book.cover_url)}" alt="Capa de ${escapeHtml(book.title)}" class="w-full h-full object-cover block" />
        ${showFormatBadge && book.source_type === 'pdf' ? `<div class="absolute top-2.5 right-2.5">${formatBadge}</div>` : ''}
      </div>
    `;
  }

  return `
    <div class="relative aspect-[2/3] w-full rounded-xl overflow-hidden shadow-md p-4 flex flex-col justify-between border border-white/15" style="background: ${theme.bg};">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-black/35 text-white/90 border border-white/15 truncate max-w-[70%]">${escapeHtml(book.category || 'Editorial')}</span>
        ${showFormatBadge ? formatBadge : ''}
      </div>
      <div class="my-auto py-2">
        <h4 class="${titleSize} font-bold text-white leading-snug line-clamp-4">${escapeHtml(book.title)}</h4>
        ${book.subtitle ? `<p class="text-[11px] text-white/80 mt-1.5 line-clamp-2">${escapeHtml(book.subtitle)}</p>` : ''}
      </div>
      <div class="pt-2 border-t border-white/15 flex items-center justify-between text-[11px] text-white/85">
        <span class="truncate">${escapeHtml(authorName || 'Autor EloLume')}</span>
        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${theme.accent};"></span>
      </div>
    </div>
  `;
}

function formatReadsCount(count) {
  const n = Number(count) || 0;
  return n === 1 ? '1 leitura' : `${n.toLocaleString('pt-BR')} leituras`;
}

function formatPtNumber(count) {
  return Number(count || 0).toLocaleString('pt-BR');
}

function renderSealBadge(book, { compact = false } = {}) {
  const badges = [];
  if (book.status !== 'published') {
    badges.push(
      `<span class="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">Rascunho privado</span>`
    );
  } else {
    badges.push(
      `<span class="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Publicado</span>`
    );
    if (book.is_featured) {
      badges.push(
        `<span class="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300">★ Selo Editorial EloLume • Em Destaque</span>`
      );
    } else if (book.requires_endorsement) {
      const count = book.endorsements_count || 0;
      const req = book.required_endorsements || 5;
      badges.push(
        `<span class="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">${
          compact ? 'Publicação Independente' : `Publicação Independente (${count}/${req} endossos)`
        }</span>`
      );
    } else {
      badges.push(
        `<span class="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">Publicação Independente</span>`
      );
    }
  }
  if (book.source_type === 'pdf') {
    badges.push(
      `<span class="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">PDF</span>`
    );
  }
  return badges.join('');
}

export async function mount(stageElement, { store, services } = {}) {
  const db = dbModule;
  const controller = new AbortController();
  const { signal } = controller;

  const state = {
    tab: 'biblioteca',
    user: null,
    profile: null,
    loading: false,
    publishedBooks: [],
    filterCategory: 'Todas',
    searchQuery: '',
    readerMode: null, // null | { book, structure, flatPages, currentIndex, fromStudio, pdfPage, pdfFullscreen, bookmarks }
    lessonReturn: null, // null | { returnTo, returnLabel }
    myBooks: [],
    showCreateForm: false,
    createSourceType: 'studio', // 'studio' | 'pdf'
    createCategory: TECHNICAL_CATEGORIES[0],
    createCategories: [TECHNICAL_CATEGORIES[0]],
    createDraft: {
      title: '',
      subtitle: '',
      synopsis: '',
      bookFormat: '',
      copyrightDeclaration: 'original_author',
      allowDownload: false,
    },
    createStudyStatus: 'cursando',
    activeBook: null,
    structure: { chapters: [], pages: [], references: [] },
    studioView: 'overview',
    activeChapterId: null,
    activePageId: null,
    editorContent: '',
    editorMode: 'split', // 'write' | 'split' | 'preview'
    editorFullscreen: false,
    editorSplitPct: 50,
    editorChapterMenuOpen: false,
    editorPageMenuOpen: false,
    overviewTab: 'capitulos', // 'capitulos' | 'abertura' | 'referencias'
    showCoverModal: false,
    coverCropDataUrl: null,
    coverCropZoom: 1,
    coverCropX: 0,
    coverCropY: 0,
    coverCropUploading: false,
    isDirty: false,
    saving: false,
    showTermsModal: false,
    isAuthorActivated: false,
    showAuthorActivationModal: false,
    authorModalTrack: 'tecnico',
    authorModalStudyStatus: 'cursando',
    studioFilter: 'all', // 'all' | 'published' | 'drafts'
    studioBooksMenuOpen: false,
    studioActionsMenuOpen: false,
    expandedChapterId: null,
    coverLightboxBook: null,
    activeAuthorsCount: null,
    libraryScope: 'public', // 'public' | 'institution'
    memberships: [],
    activeInstitutionId: null,
    instLibraryItems: [],
    instShelfFilter: 'Todas',
    instLoading: false,
    showInstCuratorModal: false,
    instCuratorBusy: false,
    instCuratorSearch: '',
    instCuratorShelf: 'Acervo Geral',
    instCuratorNote: '',
    instCuratorSelectedBookId: '',
  };

  function showToast(message, type = 'info') {
    if (typeof services?.toast === 'function') {
      services.toast(message, type);
      return;
    }
    if (typeof window.showToast === 'function') {
      window.showToast(message, type);
      return;
    }
    let container = document.getElementById('elolume-editorial-toast');
    if (!container) {
      container = document.createElement('div');
      container.id = 'elolume-editorial-toast';
      container.className = 'fixed bottom-5 left-5 z-50 max-w-md';
      document.body.appendChild(container);
    }
    const colors =
      type === 'error'
        ? 'bg-rose-50 border-rose-200 text-rose-800'
        : type === 'success'
        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
        : 'bg-white border-amber-200 text-slate-800';
    container.innerHTML = `<div class="px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${colors}">${escapeHtml(message)}</div>`;
    clearTimeout(container._timer);
    container._timer = setTimeout(() => {
      if (container) container.innerHTML = '';
    }, 4500);
  }

  function syncUserFromStore() {
    const s = store?.getState ? store.getState() : store?.state || {};
    state.user = s.user || null;
    state.profile = s.profile || null;
    state.isAuthorActivated = checkAuthorActivated();
  }

  let isRestoringHistory = false;

  function buildEditorialUrl() {
    const params = new URLSearchParams();
    if (state.readerMode) {
      params.set('tab', state.readerMode.fromStudio ? 'estudio' : 'biblioteca');
      params.set('book', state.readerMode.book.id);
      params.set('view', 'reader');
      if (state.readerMode.fromStudio) params.set('from', 'studio');
      if (state.lessonReturn?.returnTo) {
        params.set('returnTo', state.lessonReturn.returnTo);
        if (state.lessonReturn.returnLabel) params.set('returnLabel', state.lessonReturn.returnLabel);
      }
    } else if (state.tab === 'estudio') {
      params.set('tab', 'estudio');
      if (state.activeBook) {
        params.set('book', state.activeBook.id);
        params.set('view', state.studioView || 'overview');
        if (state.studioView === 'editor' && state.activeChapterId) {
          params.set('ch', state.activeChapterId);
          if (state.activePageId) params.set('pg', state.activePageId);
        }
      }
    }
    const qs = params.toString();
    const basePath = window.location.pathname || '/editorial';
    return qs ? `${basePath}?${qs}` : basePath;
  }

  function pushEditorialHistory(replace = false) {
    if (isRestoringHistory) return;
    const nextUrl = buildEditorialUrl();
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl === currentUrl) return;
    try {
      if (replace) {
        window.history.replaceState({ elolumeEditorial: true }, '', nextUrl);
      } else {
        window.history.pushState({ elolumeEditorial: true }, '', nextUrl);
      }
    } catch {
      // ignore history errors in restricted frames
    }
  }

  let restoreSeq = 0;

  async function restoreFromUrl() {
    const mySeq = ++restoreSeq;
    isRestoringHistory = true;
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab') === 'estudio' ? 'estudio' : 'biblioteca';
      const bookId = params.get('book');
      const view = params.get('view') || 'overview';
      const chId = params.get('ch');
      const pgId = params.get('pg');
      const fromStudio = params.get('from') === 'studio';
      const rawReturnTo = params.get('returnTo') || '';
      const safeReturnTo = rawReturnTo.startsWith('/') && !rawReturnTo.startsWith('//') ? rawReturnTo : '';
      const returnLabel = (params.get('returnLabel') || '').trim();
      const targetPage = Math.max(0, parseInt(params.get('page') || '0', 10) || 0);
      state.lessonReturn = safeReturnTo ? { returnTo: safeReturnTo, returnLabel: returnLabel || 'Aula anterior' } : null;

      state.showTermsModal = false;
      state.showAuthorActivationModal = false;
      state.showCreateForm = false;

      if (view === 'reader' && bookId) {
        state.tab = fromStudio ? 'estudio' : 'biblioteca';
        let book =
          (state.activeBook?.id === bookId && state.activeBook) ||
          state.publishedBooks.find((b) => b.id === bookId) ||
          state.myBooks.find((b) => b.id === bookId);
        if (!book) {
          try {
            book = await db.getBook(bookId);
          } catch {
            book = null;
          }
        }
        if (book) {
          if (fromStudio) state.activeBook = book;
          await openReader(book, fromStudio, true, targetPage);
          return;
        }
      }

      state.readerMode = null;
      state.tab = tab;

      if (tab === 'estudio') {
        if (!state.user) {
          // Aguarda sessão inicial sem sobrescrever a URL (evita perder ?tab=estudio&book=... no Ctrl+R)
          state.tab = 'biblioteca';
          state.activeBook = null;
          state.myBooks = [];
          await loadBiblioteca();
          if (mySeq !== restoreSeq) return;
          return;
        }

        // 1. Garante perfil atualizado antes de verificar se é autor
        if (!checkAuthorActivated()) {
          const profileFetcher = db?.fetchMyProfile || db?.getProfile;
          if (typeof profileFetcher === 'function') {
            try {
              const freshProfile = await profileFetcher(state.user.id);
              if (mySeq !== restoreSeq) return;
              if (freshProfile) {
                state.profile = freshProfile;
                if (store?.setState) store.setState({ profile: freshProfile });
                state.isAuthorActivated = Boolean(freshProfile.is_author);
              }
            } catch {
              // segue para verificação pelo livro abaixo
            }
          }
        }

        // 2. Se já há um bookId na URL (ex.: Ctrl+R no editor), carrega o livro direto
        // Se o livro pertence ao usuário logado, abre direto sem nunca travar no modal de perfil
        let preloadedBook = null;
        if (bookId) {
          preloadedBook =
            (state.activeBook?.id === bookId && state.activeBook) ||
            state.myBooks.find((b) => b.id === bookId) ||
            null;
          if (!preloadedBook) {
            try {
              preloadedBook = await db.getBook(bookId);
              if (mySeq !== restoreSeq) return;
            } catch {
              preloadedBook = null;
            }
          }
          if (preloadedBook && preloadedBook.author_id === state.user.id) {
            state.isAuthorActivated = true;
          }
        }

        if (!checkAuthorActivated() && !(preloadedBook && preloadedBook.author_id === state.user.id)) {
          if (mySeq !== restoreSeq) return;
          state.tab = 'biblioteca';
          state.activeBook = null;
          state.authorModalTrack = 'tecnico';
          state.authorModalStudyStatus = state.profile?.author_study_status || 'cursando';
          state.showAuthorActivationModal = true;
          await loadBiblioteca();
          return;
        }

        if (bookId) {
          const book = preloadedBook;
          if (book) {
            if (state.activeBook?.id !== book.id) {
              state.activeBook = book;
              state.structure = await db.listBookStructure(book.id);
              if (mySeq !== restoreSeq) return;
            }
            if (state.myBooks.length === 0 && state.user) {
              db.listMyBooks(state.user.id)
                .then((books) => {
                  if (mySeq !== restoreSeq) return;
                  state.myBooks = books || [];
                  if (state.studioView !== 'editor') render();
                })
                .catch(() => {});
            }
            if (view === 'editor' && chId) {
              const ch = state.structure.chapters.find((c) => c.id === chId);
              const pg = ch?.pages.find((p) => p.id === pgId) || ch?.pages[0];
              if (ch && pg) {
                state.studioView = 'editor';
                state.activeChapterId = ch.id;
                state.activePageId = pg.id;
                state.editorContent = pg.content || '';
                state.isDirty = false;
                render();
                return;
              }
            }
            state.studioView = ['overview', 'references', 'editBook'].includes(view) ? view : 'overview';
            state.activeChapterId = null;
            state.activePageId = null;
            state.editorContent = '';
            state.isDirty = false;
            render();
            return;
          }
        }
        state.activeBook = null;
        state.activeChapterId = null;
        state.activePageId = null;
        state.isDirty = false;
        await loadMyBooks(true);
        return;
      }

      state.activeBook = null;
      await loadBiblioteca();
    } finally {
      if (mySeq === restoreSeq) {
        isRestoringHistory = false;
      }
    }
  }

  function checkAuthorActivated() {
    if (!state.user) return false;
    return Boolean(state.profile?.is_author);
  }

  function isValidCpf(rawCpf) {
    const cpf = String(rawCpf || '').replace(/\D/g, '');
    if (cpf.length !== 11) return false;
    if (/^(\d)\1{10}$/.test(cpf)) return false;

    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += Number(cpf[i]) * (10 - i);
    }
    let check1 = (sum * 10) % 11;
    if (check1 === 10) check1 = 0;
    if (check1 !== Number(cpf[9])) return false;

    sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += Number(cpf[i]) * (11 - i);
    }
    let check2 = (sum * 10) % 11;
    if (check2 === 10) check2 = 0;
    return check2 === Number(cpf[10]);
  }

  function formatCpfMask(value) {
    const digits = String(value || '').replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
  }

  function hasTechnicalFormationInProfile() {
    const p = state.profile || {};
    return Boolean(p.author_study_status && p.author_qualification && p.author_course && p.author_institution);
  }

  function formatAuthorFormationSummary(p) {
    if (!p) return '';
    const regLabel = p.author_study_status === 'cursando' ? 'RA' : 'Reg.';
    return [
      p.author_study_status === 'cursando' ? 'Cursando' : p.author_study_status === 'formado' ? 'Formado' : null,
      p.author_qualification,
      p.author_study_status === 'cursando' && p.author_semester ? p.author_semester : null,
      p.author_course,
      p.author_institution,
      p.author_registry ? `${regLabel}: ${p.author_registry}` : null,
    ]
      .filter(Boolean)
      .join(' • ');
  }

  function syncBreadcrumb() {
    if (!store?.setState) return;
    let label = 'Universo / Editorial / Biblioteca Viva';
    if (state.readerMode) {
      label = state.readerMode.fromStudio
        ? 'Universo / Editorial / Pré-visualização'
        : 'Universo / Editorial / Leitura';
    } else if (state.tab === 'estudio') {
      label = state.activeBook
        ? `Universo / Editorial / Estúdio do Autor / ${state.activeBook.title}`
        : 'Universo / Editorial / Estúdio do Autor';
    }
    const curr = store.getState?.()?.breadcrumb;
    if (curr !== label) {
      store.setState({ breadcrumb: label });
    }
  }

  function applySidebarVisibility(hidden) {
    if (typeof document === 'undefined') return;
    const sidebar = document.getElementById('app-sidebar');
    if (!sidebar) return;
    if (hidden) sidebar.classList.add('hidden');
    else sidebar.classList.remove('hidden');
  }

  function exitBrowserFullscreenIfActive() {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function syncEditorChrome(isFullEditor, isStudioScreen = false) {
    const shouldHideHeader = Boolean(isFullEditor || isStudioScreen);
    if (store?.setState && Boolean(store.getState?.()?.hideHeader) !== shouldHideHeader) {
      store.setState({ hideHeader: shouldHideHeader });
    }
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('elolume-editor-lock', Boolean(isFullEditor));
      document.body.classList.toggle('elolume-editor-lock', Boolean(isFullEditor));
    }
    if (stageElement) {
      stageElement.classList.toggle('is-editor-stage', Boolean(isFullEditor));
    }
    const shouldHideSidebar = Boolean(isFullEditor && state.editorFullscreen);
    applySidebarVisibility(shouldHideSidebar);
    if (!shouldHideSidebar && state.editorFullscreen) {
      state.editorFullscreen = false;
      exitBrowserFullscreenIfActive();
    }
  }

  let coverCropNaturalW = 0;
  let coverCropNaturalH = 0;
  let coverCropBaseScale = 1;
  let coverCropStageCleanup = null;

  function applyCoverCropTransform() {
    const stage = document.getElementById('cover-crop-stage');
    const img = document.getElementById('cover-crop-img');
    const zoomLabel = document.getElementById('cover-crop-zoom-label');
    if (!stage || !img || !coverCropNaturalW || !coverCropNaturalH) return;

    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    if (!sw || !sh) return;

    coverCropBaseScale = Math.max(sw / coverCropNaturalW, sh / coverCropNaturalH);
    const totalScale = coverCropBaseScale * state.coverCropZoom;
    const dispW = coverCropNaturalW * totalScale;
    const dispH = coverCropNaturalH * totalScale;

    const maxOffsetX = Math.max(0, (dispW - sw) / 2);
    const maxOffsetY = Math.max(0, (dispH - sh) / 2);
    state.coverCropX = Math.max(-maxOffsetX, Math.min(maxOffsetX, state.coverCropX));
    state.coverCropY = Math.max(-maxOffsetY, Math.min(maxOffsetY, state.coverCropY));

    img.style.width = `${dispW}px`;
    img.style.height = `${dispH}px`;
    img.style.transform = `translate(calc(-50% + ${state.coverCropX}px), calc(-50% + ${state.coverCropY}px))`;
    if (zoomLabel) zoomLabel.textContent = `${Number(state.coverCropZoom).toFixed(2)}×`;
  }

  function initCoverCropper() {
    if (typeof coverCropStageCleanup === 'function') {
      coverCropStageCleanup();
      coverCropStageCleanup = null;
    }
    const stage = document.getElementById('cover-crop-stage');
    const img = document.getElementById('cover-crop-img');
    const zoomInput = document.getElementById('cover-crop-zoom');
    if (!stage || !img) return;

    const onLoad = () => {
      coverCropNaturalW = img.naturalWidth || 1;
      coverCropNaturalH = img.naturalHeight || 1;
      applyCoverCropTransform();
    };
    if (img.complete && img.naturalWidth) onLoad();
    else img.addEventListener('load', onLoad, { once: true });

    let dragging = false;
    let activePointerId = null;
    let startX = 0;
    let startY = 0;
    let originX = 0;
    let originY = 0;

    const onPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      originX = state.coverCropX;
      originY = state.coverCropY;
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    };
    const onPointerMove = (e) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      state.coverCropX = originX + (e.clientX - startX);
      state.coverCropY = originY + (e.clientY - startY);
      applyCoverCropTransform();
      e.preventDefault();
    };
    const onPointerUp = (e) => {
      if (e.pointerId !== activePointerId) return;
      dragging = false;
      activePointerId = null;
      try { stage.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    const onZoom = (e) => {
      state.coverCropZoom = Number(e.target.value) || 1;
      applyCoverCropTransform();
    };

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', onPointerUp);
    if (zoomInput) zoomInput.addEventListener('input', onZoom);

    coverCropStageCleanup = () => {
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('pointercancel', onPointerUp);
      if (zoomInput) zoomInput.removeEventListener('input', onZoom);
    };
  }

  async function exportCroppedCoverFile() {
    const stage = document.getElementById('cover-crop-stage');
    const img = document.getElementById('cover-crop-img');
    if (!stage || !img || !coverCropNaturalW || !coverCropNaturalH) {
      throw new Error('Imagem ainda não carregou.');
    }
    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    const baseScale = Math.max(sw / coverCropNaturalW, sh / coverCropNaturalH);
    const totalScale = baseScale * state.coverCropZoom;
    const dispW = coverCropNaturalW * totalScale;
    const dispH = coverCropNaturalH * totalScale;

    const imgLeft = sw / 2 + state.coverCropX - dispW / 2;
    const imgTop = sh / 2 + state.coverCropY - dispH / 2;

    const sx = Math.max(0, -imgLeft / totalScale);
    const sy = Math.max(0, -imgTop / totalScale);
    const sWidth = Math.min(coverCropNaturalW - sx, sw / totalScale);
    const sHeight = Math.min(coverCropNaturalH - sy, sh / totalScale);

    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 600, 900);
    ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, 600, 900);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Falha ao gerar recorte da capa.'))),
        'image/jpeg',
        0.88
      );
    });
    if (blob.size > 3 * 1024 * 1024) {
      throw new Error('Imagem final ultrapassou 3 MB. Tente reduzir o zoom ou usar outra imagem.');
    }
    return new File([blob], 'capa-2x3.jpg', { type: 'image/jpeg' });
  }

  function markAuthorActivated() {
    if (!state.user) return;
    state.isAuthorActivated = Boolean(state.profile?.is_author);
  }

  function getAuthorDisplayName(book) {
    if (book?.author?.full_name) return book.author.full_name;
    if (state.user && book?.author_id === state.user.id) {
      return state.profile?.full_name || state.user.user_metadata?.full_name || state.user.email || 'Você';
    }
    return 'Autor EloLume';
  }

  async function loadBiblioteca() {
    state.loading = true;
    render();
    try {
      state.publishedBooks = await db.listPublishedBooks({
        category: state.filterCategory,
        search: state.searchQuery,
      });
    } catch (err) {
      showToast(err.message || 'Erro ao carregar Biblioteca Viva.', 'error');
    } finally {
      state.loading = false;
      render();
    }
  }

  function getActiveMembership() {
    if (!state.memberships.length) return null;
    return (
      state.memberships.find((m) => m.institution_id === state.activeInstitutionId) ||
      state.memberships[0]
    );
  }

  function canCurateActiveInstitution() {
    const m = getActiveMembership();
    return Boolean(m && ['institution_admin', 'institution_curator'].includes(m.role));
  }

  function formatInstRoleLabel(role) {
    const map = {
      institution_admin: 'Coordenação',
      institution_curator: 'Curadoria',
      teacher: 'Professor',
      student: 'Aluno',
    };
    return map[role] || 'Membro';
  }

  async function loadUserInstitutions() {
    if (!state.user?.id) {
      state.memberships = [];
      state.activeInstitutionId = null;
      state.instLibraryItems = [];
      return;
    }
    try {
      const { data, error } = await supabase
        .from('institution_members')
        .select('institution_id, role, status, institution:institutions(id, name, slug, type)')
        .eq('user_id', state.user.id)
        .eq('status', 'active');
      if (error) throw error;
      const valid = (data || []).filter((m) => m.institution && m.institution.id);
      state.memberships = valid;
      if (valid.length) {
        const stillValid = valid.some((m) => m.institution_id === state.activeInstitutionId);
        if (!stillValid) state.activeInstitutionId = valid[0].institution_id;
        if (state.libraryScope === 'institution') {
          await loadInstitutionLibrary();
        }
      } else {
        state.activeInstitutionId = null;
        state.instLibraryItems = [];
      }
      render();
    } catch (err) {
      console.warn('[Editorial] Falha ao carregar vínculos institucionais:', err?.message || err);
    }
  }

  async function loadInstitutionLibrary() {
    const membership = getActiveMembership();
    if (!membership?.institution_id) {
      state.instLibraryItems = [];
      render();
      return;
    }
    state.instLoading = true;
    render();
    try {
      const instId = membership.institution_id;
      const [shelfRes, directRes] = await Promise.all([
        supabase
          .from('institution_library_books')
          .select('id, institution_id, book_id, shelf_label, curator_note, created_at, book:books(*)')
          .eq('institution_id', instId)
          .order('created_at', { ascending: false }),
        supabase
          .from('books')
          .select('*')
          .eq('institution_id', instId)
          .eq('status', 'published')
          .order('created_at', { ascending: false }),
      ]);

      if (shelfRes.error) throw shelfRes.error;

      const byBookId = new Map();
      for (const row of shelfRes.data || []) {
        if (!row.book || !row.book.id) continue;
        byBookId.set(row.book.id, {
          shelfEntryId: row.id,
          shelf_label: row.shelf_label || 'Acervo Geral',
          curator_note: row.curator_note || '',
          created_at: row.created_at,
          book: row.book,
        });
      }
      for (const b of directRes.data || []) {
        if (!b?.id || byBookId.has(b.id)) continue;
        byBookId.set(b.id, {
          shelfEntryId: null,
          shelf_label: 'Produção Institucional',
          curator_note: '',
          created_at: b.created_at,
          book: b,
        });
      }

      const items = Array.from(byBookId.values());
      const authorIds = [...new Set(items.map((it) => it.book?.author_id).filter(Boolean))];
      if (authorIds.length) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', authorIds);
        const nameMap = new Map((profiles || []).map((p) => [p.id, p.full_name]));
        for (const it of items) {
          if (it.book?.author_id && nameMap.has(it.book.author_id) && !it.book.author) {
            it.book.author = { full_name: nameMap.get(it.book.author_id) };
          }
        }
      }

      state.instLibraryItems = items;
    } catch (err) {
      showToast(err?.message || 'Erro ao carregar a biblioteca da instituição.', 'error');
    } finally {
      state.instLoading = false;
      render();
    }
  }

  async function addBookToInstitutionLibrary() {
    const membership = getActiveMembership();
    if (!membership || !canCurateActiveInstitution()) {
      showToast('Apenas a Curadoria ou Coordenação pode gerenciar o acervo institucional.', 'error');
      return;
    }
    const bookId = state.instCuratorSelectedBookId;
    if (!bookId) {
      showToast('Selecione um livro para adicionar ao acervo.', 'info');
      return;
    }
    const shelfLabel = (state.instCuratorShelf || '').trim() || 'Acervo Geral';
    const curatorNote = (state.instCuratorNote || '').trim() || null;

    state.instCuratorBusy = true;
    render();
    try {
      const { error } = await supabase
        .from('institution_library_books')
        .upsert(
          {
            institution_id: membership.institution_id,
            book_id: bookId,
            shelf_label: shelfLabel,
            curator_note: curatorNote,
            added_by: state.user?.id || null,
          },
          { onConflict: 'institution_id,book_id' }
        );
      if (error) throw error;
      state.showInstCuratorModal = false;
      state.instCuratorSelectedBookId = '';
      state.instCuratorNote = '';
      showToast('Obra adicionada à Biblioteca da Instituição!', 'success');
      await loadInstitutionLibrary();
    } catch (err) {
      showToast(err?.message || 'Não foi possível adicionar a obra ao acervo.', 'error');
    } finally {
      state.instCuratorBusy = false;
      render();
    }
  }

  async function removeBookFromInstitutionLibrary(shelfEntryId) {
    if (!shelfEntryId || !canCurateActiveInstitution()) return;
    try {
      const { error } = await supabase
        .from('institution_library_books')
        .delete()
        .eq('id', shelfEntryId);
      if (error) throw error;
      showToast('Obra removida da prateleira institucional.', 'info');
      await loadInstitutionLibrary();
    } catch (err) {
      showToast(err?.message || 'Erro ao remover obra do acervo.', 'error');
    }
  }

  async function loadMyBooks(autoOpenFirst = true) {
    if (!state.user) {
      state.myBooks = [];
      render();
      return;
    }
    state.loading = true;
    render();
    try {
      const [books, authorsCount] = await Promise.all([
        db.listMyBooks(state.user.id),
        db.countActiveLibraryAuthors().catch(() => state.activeAuthorsCount ?? 0),
      ]);
      state.myBooks = books || [];
      state.activeAuthorsCount = authorsCount;

      if (autoOpenFirst && state.tab === 'estudio' && !state.activeBook && state.myBooks.length > 0) {
        const firstBook = state.myBooks[0];
        state.activeBook = firstBook;
        state.studioView = 'overview';
        state.activeChapterId = null;
        state.activePageId = null;
        state.editorContent = '';
        state.isDirty = false;
        state.structure = await db.listBookStructure(firstBook.id);
        pushEditorialHistory(true);
      } else if (state.tab === 'estudio' && !state.activeBook && state.myBooks.length === 0) {
        pushEditorialHistory(true);
      }
    } catch (err) {
      showToast(err.message || 'Erro ao carregar seus livros.', 'error');
    } finally {
      state.loading = false;
      render();
    }
  }

  async function openBookInStudio(book) {
    state.activeBook = book;
    state.studioView = 'overview';
    state.studioBooksMenuOpen = false;
    state.studioActionsMenuOpen = false;
    state.activeChapterId = null;
    state.activePageId = null;
    state.editorContent = '';
    state.isDirty = false;
    if (book && !state.myBooks.some((b) => b.id === book.id)) {
      state.myBooks = [book, ...state.myBooks];
    }
    pushEditorialHistory();
    state.loading = true;
    render();
    try {
      state.structure = await db.listBookStructure(book.id);
    } catch (err) {
      showToast(err.message || 'Erro ao abrir livro no estúdio.', 'error');
    } finally {
      state.loading = false;
      render();
    }
  }

  async function refreshActiveStructure() {
    if (!state.activeBook) return;
    state.structure = await db.listBookStructure(state.activeBook.id);
  }

  function getActiveChapter() {
    return state.structure.chapters.find((c) => c.id === state.activeChapterId) || null;
  }

  function getActivePage() {
    const ch = getActiveChapter();
    if (!ch) return null;
    return ch.pages.find((p) => p.id === state.activePageId) || null;
  }

  async function saveCurrentPageIfNeeded(silent = false) {
    if (!state.activePageId || !state.isDirty) return true;
    const metrics = estimatePageMetrics(state.editorContent, state.activeBook?.book_format);
    if (metrics.lines > metrics.fmt.targetLines) {
      showToast(
        `Página acima do limite (${metrics.lines}/${metrics.fmt.targetLines} linhas). Retire o excesso para salvar — o que passou não foi salvo.`,
        'error'
      );
      updateSaveIndicator();
      return false;
    }
    state.saving = true;
    updateSaveIndicator();
    try {
      const updated = await db.updatePage(state.activePageId, {
        content: state.editorContent,
      });
      const ch = getActiveChapter();
      if (ch) {
        const idx = ch.pages.findIndex((p) => p.id === state.activePageId);
        if (idx >= 0) ch.pages[idx] = updated;
      }
      state.isDirty = false;
      if (!silent) showToast('Página salva na nuvem.', 'success');
      return true;
    } catch (err) {
      showToast(err.message || 'Erro ao salvar página.', 'error');
      return false;
    } finally {
      state.saving = false;
      updateSaveIndicator();
    }
  }

  function updateSaveIndicator() {
    const badge = stageElement.querySelector('#editor-save-status');
    const nextBtn = stageElement.querySelector('#btn-next-or-create-page');
    const wordCounter = stageElement.querySelector('#editor-word-count');

    const liveMetrics = estimatePageMetrics(state.editorContent, state.activeBook?.book_format);
    const isOverLimit = liveMetrics.lines > liveMetrics.fmt.targetLines;

    if (badge) {
      if (isOverLimit) {
        badge.textContent = `Limite excedido (${liveMetrics.lines}/${liveMetrics.fmt.targetLines}) — não salvo`;
        badge.className = 'text-xs font-semibold text-rose-600 whitespace-nowrap';
      } else if (state.saving) {
        badge.textContent = 'Salvando...';
        badge.className = 'text-xs font-medium text-amber-700 whitespace-nowrap';
      } else if (state.isDirty) {
        badge.textContent = 'Alterações não salvas';
        badge.className = 'text-xs font-medium text-amber-700 whitespace-nowrap';
      } else {
        badge.textContent = 'Salvo na nuvem ✓';
        badge.className = 'text-xs font-medium text-emerald-700 whitespace-nowrap';
      }
    }

    if (wordCounter) {
      wordCounter.textContent = `${countWords(state.editorContent)} palavras`;
    }

    const pageMeter = stageElement.querySelector('#editor-page-meter');
    if (pageMeter) {
      pageMeter.innerHTML = renderPageMeterInnerHtml(
        state.editorContent,
        state.activeBook?.book_format
      );
    }

    if (nextBtn && nextBtn.dataset.mode === 'create') {
      const hasText = state.editorContent.trim().length > 0;
      nextBtn.disabled = !hasText;
      nextBtn.classList.toggle('opacity-45', !hasText);
      nextBtn.classList.toggle('cursor-not-allowed', !hasText);
    }
  }

  async function openPageInEditor(chapterId, pageId) {
    const saved = await saveCurrentPageIfNeeded(true);
    if (!saved) return;

    const wasAlreadyEditingSameChapter =
      state.studioView === 'editor' && state.activeChapterId === chapterId;
    state.studioView = 'editor';
    state.activeChapterId = chapterId;
    state.activePageId = pageId;
    const ch = state.structure.chapters.find((c) => c.id === chapterId);
    const pg = ch?.pages.find((p) => p.id === pageId);
    state.editorContent = pg?.content || '';
    state.isDirty = false;
    pushEditorialHistory(wasAlreadyEditingSameChapter);
    render();
  }

  async function createSectionWithFirstPage({ sectionType, title, chapterNumber }) {
    const saved = await saveCurrentPageIfNeeded(true);
    if (!saved || !state.activeBook) return;
    try {
      const chapter = await db.createChapter({
        bookId: state.activeBook.id,
        title,
        chapterNumber,
        sectionType,
      });
      const page1 = await db.createPage({
        chapterId: chapter.id,
        pageNumber: 1,
        content: '',
      });
      await refreshActiveStructure();
      await openPageInEditor(chapter.id, page1.id);
      showToast(`${title} criada — Página 1 pronta para escrever.`, 'success');
    } catch (err) {
      showToast(err.message || 'Erro ao criar seção.', 'error');
    }
  }

  function buildFlatReaderPages(structure) {
    const list = [];
    for (const ch of structure.chapters) {
      for (const pg of ch.pages) {
        list.push({ type: 'page', chapter: ch, page: pg });
      }
    }
    if (structure.references && structure.references.length > 0) {
      list.push({ type: 'references', references: structure.references });
    }
    return list;
  }

  async function openReader(book, fromStudio = false, skipPush = false, initialPage = 0) {
    if (!state.user) {
      showToast('Crie sua conta gratuita ou entre na EloLume para ler as obras da Biblioteca Viva.', 'info');
      openAuthModal('signup');
      return;
    }
    if (fromStudio && !skipPush) {
      const saved = await saveCurrentPageIfNeeded(true);
      if (!saved) return;
    }
    try {
      const structure = fromStudio && state.structure?.chapters?.length
        ? state.structure
        : await db.listBookStructure(book.id);
      const flatPages = buildFlatReaderPages(structure);
      let bookmarks = [];
      if (book.source_type === 'pdf' && state.user) {
        try {
          bookmarks = await db.listPdfBookmarks(state.user.id, book.id);
        } catch {
          bookmarks = [];
        }
      }
      const resolvedIndex =
        initialPage > 0 && flatPages.length > 0
          ? Math.min(flatPages.length - 1, initialPage - 1)
          : -1;
      const resolvedPdfPage = initialPage > 0 ? initialPage : (bookmarks[0]?.page_number || 1);
      state.readerMode = {
        book,
        structure,
        flatPages,
        currentIndex: resolvedIndex,
        fromStudio,
        pdfPage: resolvedPdfPage,
        pdfFullscreen: false,
        bookmarks,
      };
      if (!skipPush) pushEditorialHistory();
      render();
      if (
        book.status === 'published' &&
        !book.is_showcase &&
        (!state.user || book.author_id !== state.user.id)
      ) {
        db.registerBookRead(book.id)
          .then((newCount) => {
            if (typeof newCount === 'number' && newCount >= 0) {
              book.reads_count = newCount;
            }
          })
          .catch(() => {});
      }
    } catch (err) {
      showToast(err.message || 'Erro ao abrir leitor.', 'error');
    }
  }

  /* ===========================
     BIBLIOTECA VIVA
     =========================== */

  function renderBibliotecaView() {
    const cards = state.publishedBooks
      .map((book) => {
        const authorName = getAuthorDisplayName(book);
        const readsLabel = formatReadsCount(book.reads_count);
        const catLabel = String(book.category || 'Editorial').toUpperCase();
        return `
          <article class="rounded-2xl bg-white border border-slate-200 p-3.5 flex flex-col gap-2.5 shadow-sm hover:border-amber-300 hover:shadow-md transition group">
            <div class="relative w-full max-w-[172px] mx-auto group/cover">
              <div data-action="read-published" data-book-id="${book.id}" class="cursor-pointer">
                ${renderBookCoverHtml(book, authorName, true)}
              </div>
              <button
                type="button"
                data-action="open-cover-lightbox"
                data-book-id="${book.id}"
                data-book-source="published"
                title="Ampliar capa em tela cheia"
                aria-label="Ampliar capa em tela cheia"
                class="absolute bottom-2 right-2 w-7 h-7 rounded-lg bg-slate-900/75 hover:bg-slate-900 text-white backdrop-blur-sm flex items-center justify-center opacity-0 group-hover/cover:opacity-100 focus:opacity-100 transition shadow-md"
              >
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                </svg>
              </button>
            </div>
            <div class="space-y-1 min-w-0">
              <span class="block text-[10px] font-bold tracking-wider uppercase text-amber-700 truncate">${escapeHtml(catLabel)}</span>
              <h3 class="text-sm font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-amber-800 transition">
                <button type="button" data-action="read-published" data-book-id="${book.id}" class="text-left hover:underline">${escapeHtml(book.title)}</button>
              </h3>
              <p class="text-xs text-slate-500 truncate">${escapeHtml(authorName)}</p>
            </div>
            <div class="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <span class="inline-flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                <svg class="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>${readsLabel}</span>
              </span>
              <button data-action="read-published" data-book-id="${book.id}" class="px-3 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-semibold transition">
                ${book.source_type === 'pdf' ? 'Abrir PDF' : 'Ler obra'}
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    const term = state.searchQuery.trim().toLowerCase();
    const filteredShowcase = SHOWCASE_BOOKS.filter((b) => {
      const catOk = state.filterCategory === 'Todas' || b.category === state.filterCategory;
      const searchOk =
        !term ||
        b.title.toLowerCase().includes(term) ||
        b.subtitle.toLowerCase().includes(term) ||
        b.synopsis.toLowerCase().includes(term) ||
        b.category.toLowerCase().includes(term);
      return catOk && searchOk;
    });

    const showcaseCards = filteredShowcase
      .map(
        (book) => `
          <article class="rounded-2xl bg-white border border-slate-200 p-3.5 flex flex-col gap-2.5 shadow-sm hover:border-amber-300 hover:shadow-md transition group">
            <div class="relative w-full max-w-[172px] mx-auto group/cover">
              <div data-action="read-showcase" data-book-id="${book.id}" class="cursor-pointer">
                ${renderBookCoverHtml(book, book.author.full_name, true)}
              </div>
              <button
                type="button"
                data-action="open-cover-lightbox"
                data-book-id="${book.id}"
                data-book-source="showcase"
                title="Ampliar capa em tela cheia"
                aria-label="Ampliar capa em tela cheia"
                class="absolute bottom-2 right-2 w-7 h-7 rounded-lg bg-slate-900/75 hover:bg-slate-900 text-white backdrop-blur-sm flex items-center justify-center opacity-0 group-hover/cover:opacity-100 focus:opacity-100 transition shadow-md"
              >
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                </svg>
              </button>
            </div>
            <div class="space-y-1 min-w-0">
              <span class="block text-[10px] font-bold tracking-wider uppercase text-amber-700 truncate">${escapeHtml(book.category)}</span>
              <h3 class="text-sm font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-amber-800 transition">
                <button type="button" data-action="read-showcase" data-book-id="${book.id}" class="text-left hover:underline">${escapeHtml(book.title)}</button>
              </h3>
              <p class="text-xs text-slate-500 truncate">${escapeHtml(book.author.full_name)}</p>
            </div>
            <div class="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <span class="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">Vitrine Lume</span>
              <button data-action="read-showcase" data-book-id="${book.id}" class="px-3 py-1 rounded-lg bg-slate-100 hover:bg-amber-50 text-slate-800 hover:text-amber-800 border border-slate-200 hover:border-amber-200 text-[11px] font-semibold transition">
                Ler amostra
              </button>
            </div>
          </article>
        `
      )
      .join('');

    const quickChips = [
      { value: 'Todas', label: 'Todos' },
      { value: 'Engenharia', label: 'Engenharia' },
      { value: 'Tecnologia', label: 'Tecnologia' },
      { value: 'Ciência', label: 'Ciência' },
      { value: 'Teologia', label: 'Teologia' },
      { value: 'Educação', label: 'Educação' },
      { value: 'Literatura / Ficção', label: 'Literatura / Ficção' },
    ];

    const activeMembership = getActiveMembership();
    const activeInstName = activeMembership?.institution?.name || '';
    const isInstScope = state.libraryScope === 'institution';

    const scopeBarHtml = `
      <div class="flex flex-wrap items-center justify-between gap-3 pb-1 border-b border-slate-200/80">
        <div class="inline-flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
          <button
            type="button"
            data-action="set-library-scope"
            data-scope="public"
            class="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              !isInstScope
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200/70'
                : 'text-slate-600 hover:text-slate-900'
            }"
          >
            Biblioteca Viva
          </button>
          <button
            type="button"
            data-action="set-library-scope"
            data-scope="institution"
            class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              isInstScope
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-indigo-700'
            }"
          >
            <span class="w-2 h-2 rounded-full ${isInstScope ? 'bg-emerald-300' : activeMembership ? 'bg-emerald-500' : 'bg-slate-400'}"></span>
            <span>Biblioteca da Minha Instituição</span>
            ${activeInstName ? `<span class="hidden sm:inline opacity-80 font-normal">· ${escapeHtml(activeInstName)}</span>` : ''}
          </button>
        </div>
        ${
          isInstScope && activeMembership && state.memberships.length > 1
            ? `<select data-action="change-active-institution" class="text-xs px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium">
                 ${state.memberships
                   .map(
                     (m) =>
                       `<option value="${escapeHtml(m.institution_id)}" ${m.institution_id === activeMembership.institution_id ? 'selected' : ''}>${escapeHtml(m.institution?.name || 'Instituição')}</option>`
                   )
                   .join('')}
               </select>`
            : ''
        }
      </div>
    `;

    if (isInstScope) {
      if (!state.user || !activeMembership) {
        return `
          <div class="space-y-5">
            ${scopeBarHtml}
            <div class="rounded-2xl bg-white border border-slate-200 p-8 text-center max-w-xl mx-auto space-y-3 shadow-sm">
              <div class="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center mx-auto">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18" />
                </svg>
              </div>
              <h2 class="text-base font-bold text-slate-900">Conecte-se à sua escola ou universidade</h2>
              <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">
                O acervo institucional da EloLume usa o mesmo acesso único do <strong>Mundo Educação</strong>.
                Entre com o código da sua instituição lá e todas as obras adotadas e exclusivas aparecerão automaticamente aqui.
              </p>
              <div class="pt-1 flex flex-wrap items-center justify-center gap-2">
                ${
                  !state.user
                    ? `<button type="button" data-action="open-auth-for-inst" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition shadow-sm">Entrar na minha conta</button>`
                    : `<button type="button" data-action="go-to-edu-inst" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-sm">Acessar Minha Instituição no Mundo Educação →</button>`
                }
              </div>
            </div>
          </div>
        `;
      }

      const canCurate = canCurateActiveInstitution();
      const shelfLabels = ['Todas', ...new Set(state.instLibraryItems.map((it) => it.shelf_label || 'Acervo Geral'))];
      const filteredInstItems = state.instLibraryItems.filter((it) => {
        const shelfOk = state.instShelfFilter === 'Todas' || (it.shelf_label || 'Acervo Geral') === state.instShelfFilter;
        const b = it.book || {};
        const searchOk =
          !term ||
          String(b.title || '').toLowerCase().includes(term) ||
          String(b.subtitle || '').toLowerCase().includes(term) ||
          String(b.category || '').toLowerCase().includes(term) ||
          String(it.shelf_label || '').toLowerCase().includes(term) ||
          String(it.curator_note || '').toLowerCase().includes(term);
        return shelfOk && searchOk;
      });

      const instCards = filteredInstItems
        .map((it) => {
          const book = it.book;
          const authorName = getAuthorDisplayName(book);
          const readsLabel = formatReadsCount(book.reads_count);
          return `
            <article class="rounded-2xl bg-white border border-indigo-100 p-3.5 flex flex-col gap-2.5 shadow-sm hover:border-indigo-300 hover:shadow-md transition group">
              <div class="relative w-full max-w-[172px] mx-auto group/cover">
                <div data-action="read-published" data-book-id="${book.id}" class="cursor-pointer">
                  ${renderBookCoverHtml(book, authorName, true)}
                </div>
                <button
                  type="button"
                  data-action="open-cover-lightbox"
                  data-book-id="${book.id}"
                  data-book-source="institution"
                  title="Ampliar capa em tela cheia"
                  aria-label="Ampliar capa em tela cheia"
                  class="absolute bottom-2 right-2 w-7 h-7 rounded-lg bg-slate-900/75 hover:bg-slate-900 text-white backdrop-blur-sm flex items-center justify-center opacity-0 group-hover/cover:opacity-100 focus:opacity-100 transition shadow-md"
                >
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                  </svg>
                </button>
              </div>
              <div class="space-y-1 min-w-0">
                <div class="flex flex-wrap items-center gap-1">
                  <span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 truncate max-w-full">${escapeHtml(it.shelf_label || 'Acervo Geral')}</span>
                  ${book.library_visibility === 'institution_only' ? `<span class="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">Exclusivo</span>` : ''}
                </div>
                <h3 class="text-sm font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-indigo-800 transition">
                  <button type="button" data-action="read-published" data-book-id="${book.id}" class="text-left hover:underline">${escapeHtml(book.title)}</button>
                </h3>
                <p class="text-xs text-slate-500 truncate">${escapeHtml(authorName)}</p>
                ${
                  it.curator_note
                    ? `<p class="text-[11px] text-indigo-900/80 bg-indigo-50/70 border border-indigo-100 rounded-lg px-2 py-1 line-clamp-2">${escapeHtml(it.curator_note)}</p>`
                    : ''
                }
              </div>
              <div class="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                <span class="text-[11px] text-slate-500 font-medium">${readsLabel}</span>
                <div class="flex items-center gap-1.5">
                  ${
                    canCurate && it.shelfEntryId
                      ? `<button type="button" data-action="remove-inst-book" data-entry-id="${escapeHtml(it.shelfEntryId)}" title="Remover da prateleira" class="px-2 py-1 rounded-lg text-[11px] font-medium text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition">Remover</button>`
                      : ''
                  }
                  <button type="button" data-action="read-published" data-book-id="${book.id}" class="px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-semibold transition">
                    ${book.source_type === 'pdf' ? 'Abrir PDF' : 'Ler obra'}
                  </button>
                </div>
              </div>
            </article>
          `;
        })
        .join('');

      return `
        <div class="space-y-5">
          ${scopeBarHtml}

          <div class="rounded-2xl bg-gradient-to-r from-indigo-50 via-white to-amber-50/60 border border-indigo-200/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  ${escapeHtml(activeInstName)}
                </span>
                <span class="text-[11px] font-semibold text-slate-500">${escapeHtml(formatInstRoleLabel(activeMembership.role))}</span>
              </div>
              <p class="text-xs sm:text-sm text-slate-600">
                Acervo integrado de todas as unidades da instituição — leitura direta sem login extra.
              </p>
            </div>
            ${
              canCurate
                ? `<button type="button" data-action="open-inst-curator-modal" class="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-sm shrink-0">
                     + Adicionar livro ao acervo
                   </button>`
                : ''
            }
          </div>

          <div class="flex flex-wrap items-center gap-2">
            ${shelfLabels
              .map(
                (shelf) => `
                  <button type="button" data-action="filter-inst-shelf" data-shelf="${escapeHtml(shelf)}" class="px-3.5 py-1.5 rounded-full text-xs border transition ${
                    state.instShelfFilter === shelf
                      ? 'bg-indigo-600 text-white border-indigo-600 font-semibold shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-800'
                  }">
                    ${escapeHtml(shelf)}
                  </button>
                `
              )
              .join('')}
          </div>

          ${
            state.instLoading
              ? `<div class="text-center py-12 text-slate-500 text-sm">Carregando acervo institucional...</div>`
              : filteredInstItems.length > 0
              ? `<section class="space-y-3">
                   <div class="flex items-center justify-between">
                     <h2 class="text-sm font-bold text-slate-900">Prateleira Institucional</h2>
                     <span class="text-xs text-slate-500">${filteredInstItems.length} obra(s)</span>
                   </div>
                   <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${instCards}</div>
                 </section>`
              : `<div class="text-center py-12 rounded-2xl bg-white border border-slate-200 space-y-2.5 shadow-sm">
                   <p class="text-slate-800 font-medium text-sm">Nenhuma obra nesta prateleira ainda.</p>
                   <p class="text-xs text-slate-500 max-w-md mx-auto">
                     ${
                       canCurate
                         ? 'Use o botão "+ Adicionar livro ao acervo" para adotar obras da Biblioteca Viva ou organizar as prateleiras da sua instituição.'
                         : 'A Curadoria da sua instituição ainda está montando esta prateleira.'
                     }
                   </p>
                 </div>`
          }
        </div>
      `;
    }

    return `
      <div class="space-y-5">
        ${scopeBarHtml}
        <div class="flex flex-wrap items-center gap-2">
          ${quickChips
            .map(
              (chip) => `
                <button data-action="filter-chip" data-category="${escapeHtml(chip.value)}" class="px-3.5 py-1.5 rounded-full text-xs border transition ${
                  state.filterCategory === chip.value
                    ? 'bg-amber-600 text-white border-amber-600 font-semibold shadow-sm'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-amber-300 hover:text-amber-800'
                }">
                  ${escapeHtml(chip.label)}
                </button>
              `
            )
            .join('')}
        </div>

        ${
          state.loading
            ? `<div class="text-center py-12 text-slate-500 text-sm">Carregando Biblioteca Viva...</div>`
            : state.publishedBooks.length > 0
            ? `<section class="space-y-3">
                 <div class="flex items-center justify-between">
                   <div>
                     <h2 class="text-sm font-bold text-slate-900">Obras Publicadas</h2>
                     <p class="text-xs text-slate-500">Destaques recentes da Biblioteca Viva</p>
                   </div>
                   <span class="text-xs text-slate-500">${state.publishedBooks.length} obra(s)</span>
                 </div>
                 <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${cards}</div>
               </section>`
            : ''
        }

        ${
          state.publishedBooks.length === 0 && !state.loading && showcaseCards
            ? `<section class="space-y-3">
                 <div class="flex items-center justify-between">
                   <div>
                     <h2 class="text-sm font-bold text-slate-900">Vitrine Lume</h2>
                     <p class="text-xs text-slate-500">Destaques recentes</p>
                   </div>
                 </div>
                 <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${showcaseCards}</div>
               </section>`
            : state.publishedBooks.length === 0 && !state.loading
            ? `<div class="text-center py-12 rounded-2xl bg-white border border-slate-200 space-y-2 shadow-sm">
                 <p class="text-slate-800 font-medium">Nenhuma obra encontrada para essa busca.</p>
                 <button data-action="filter-chip" data-category="Todas" class="text-xs text-amber-700 font-semibold hover:underline">Ver todas as áreas</button>
               </div>`
            : ''
        }
      </div>
    `;
  }

  /* ===========================
     LEITOR DE PDF INTEGRADO
     =========================== */

  function renderLessonReturnBanner() {
    if (!state.lessonReturn?.returnTo) return '';
    return `
      <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950">
        <div class="text-xs sm:text-sm">
          <span class="font-bold text-emerald-800">Leitura vinculada à aula:</span>
          <span class="ml-1 font-medium">${escapeHtml(state.lessonReturn.returnLabel || 'Aula no Mundo Educação')}</span>
        </div>
        <button data-action="return-to-lesson" class="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition cursor-pointer">
          ← Voltar para a aula
        </button>
      </div>
    `;
  }

  function renderPdfReaderView() {
    const { book, structure, fromStudio, pdfPage, pdfFullscreen, bookmarks } = state.readerMode;
    const authorName = getAuthorDisplayName(book);
    const pdfSafe = safeUrl(book.pdf_url);
    const viewerUrl = pdfSafe
      ? `${pdfSafe}#page=${pdfPage}&toolbar=${book.allow_download ? 1 : 0}&navpanes=0`
      : '';

    return `
      <div class="${pdfFullscreen ? 'fixed inset-0 z-50 bg-slate-50 p-4 overflow-y-auto' : 'rounded-2xl bg-white border border-slate-200 p-5 md:p-6'} space-y-5">
        ${renderLessonReturnBanner()}
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div class="flex flex-wrap items-center gap-3">
            <button data-action="close-reader" class="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium transition">
              ← ${fromStudio ? 'Voltar ao Estúdio' : 'Voltar à Biblioteca'}
            </button>
            <div>
              <h2 class="text-base md:text-lg font-bold text-slate-900">${escapeHtml(book.title)}</h2>
              <p class="text-xs text-slate-400">${escapeHtml(authorName)} • ${escapeHtml(book.category || 'Editorial')}</p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button data-action="ask-author-social" class="px-3.5 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-semibold transition cursor-pointer">
              🆘 Travei aqui / Perguntar ao autor
            </button>
            <button data-action="toggle-pdf-fullscreen" class="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium border border-slate-200 transition">
              ${pdfFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia'}
            </button>
            ${
              book.allow_download && pdfSafe
                ? `<a href="${escapeHtml(pdfSafe)}" target="_blank" rel="noopener noreferrer" download class="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition">
                     Baixar PDF
                   </a>`
                : `<span class="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">Leitura online</span>`
            }
          </div>
        </div>

        <div class="flex flex-wrap gap-2">${renderSealBadge(book)}</div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div class="lg:col-span-8">
            ${
              viewerUrl
                ? `<div class="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 shadow-xl">
                     <iframe
                       src="${escapeHtml(viewerUrl)}"
                       title="Leitor de PDF — ${escapeHtml(book.title)}"
                       class="w-full ${pdfFullscreen ? 'h-[78vh]' : 'h-[620px]'} bg-slate-50"
                     ></iframe>
                   </div>`
                : `<div class="rounded-2xl bg-slate-50 border border-slate-200 p-10 text-center text-sm text-slate-400">
                     Nenhum arquivo PDF vinculado a esta obra ainda.
                   </div>`
            }
          </div>

          <aside class="lg:col-span-4 space-y-4">
            <div class="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
              <h3 class="text-xs uppercase tracking-wider text-amber-700 font-semibold">Marcadores de Página</h3>
              ${
                state.user
                  ? `<form id="form-add-pdf-bookmark" class="space-y-2">
                       <div class="flex gap-2">
                         <input name="bm_page" type="number" min="1" value="${pdfPage}" required placeholder="Pág." class="w-20 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900" />
                         <input name="bm_label" placeholder="Ex.: Parei aqui / Fórmula importante" class="flex-1 min-w-0 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900" />
                       </div>
                       <button type="submit" class="w-full py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-medium transition">
                         + Salvar Marcador
                       </button>
                     </form>
                     <div class="space-y-1.5 pt-1">
                       ${
                         bookmarks.length === 0
                           ? `<p class="text-xs text-slate-500">Nenhum marcador salvo ainda.</p>`
                           : bookmarks
                               .map(
                                 (bm) => `
                                   <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-slate-200 text-xs">
                                     <button data-action="jump-pdf-page" data-page="${bm.page_number}" class="text-left flex-1 min-w-0 text-slate-800 hover:text-amber-700 truncate">
                                       <strong class="text-amber-700">Pág. ${bm.page_number}</strong>${bm.label ? ` — ${escapeHtml(bm.label)}` : ''}
                                     </button>
                                     <button data-action="delete-pdf-bookmark" data-bm-id="${bm.id}" class="text-rose-400 hover:text-rose-600 text-[11px] shrink-0">✕</button>
                                   </div>
                                 `
                               )
                               .join('')
                       }
                     </div>`
                  : `<p class="text-xs text-slate-400">Entre na sua conta para salvar marcadores de página neste PDF.</p>`
              }
            </div>

            ${
              structure.references && structure.references.length > 0
                ? `<div class="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
                     <h3 class="text-xs uppercase tracking-wider text-amber-700 font-semibold">Referências Clicáveis</h3>
                     <ul class="space-y-2">
                       ${structure.references
                         .map((ref) => {
                           const link = safeUrl(ref.url);
                           return `
                             <li class="text-xs text-slate-600">
                               ${
                                 link
                                   ? `<a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer" class="text-amber-700 hover:text-amber-800 underline underline-offset-4">${escapeHtml(ref.title)} ↗</a>`
                                   : escapeHtml(ref.title)
                               }
                             </li>
                           `;
                         })
                         .join('')}
                     </ul>
                   </div>`
                : ''
            }
          </aside>
        </div>
      </div>
    `;
  }

  /* ===========================
     LEITOR DO ESTÚDIO (CAPÍTULOS)
     =========================== */

  function renderReaderView() {
    if (state.readerMode?.book?.source_type === 'pdf') {
      return renderPdfReaderView();
    }

    const { book, structure, flatPages, currentIndex, fromStudio } = state.readerMode;
    const authorName = getAuthorDisplayName(book);
    const totalSlides = flatPages.length;

    let bodyHtml = '';

    if (currentIndex === -1) {
      const tocItems = structure.chapters
        .map((ch) => {
          const firstIdx = flatPages.findIndex((item) => item.type === 'page' && item.chapter.id === ch.id);
          return `
            <button
              data-action="reader-jump"
              data-index="${firstIdx}"
              ${firstIdx < 0 ? 'disabled' : ''}
              class="w-full text-left px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-200/80 border border-slate-200 flex items-center justify-between text-sm transition ${
                firstIdx < 0 ? 'opacity-45 cursor-not-allowed' : ''
              }"
            >
              <span class="text-slate-900"><strong class="text-amber-700">${escapeHtml(sectionBadge(ch))}</strong> — ${escapeHtml(ch.title)}</span>
              <span class="text-xs text-slate-400">${ch.pages.length} pág.</span>
            </button>
          `;
        })
        .join('');

      const refIndex = flatPages.findIndex((item) => item.type === 'references');

      bodyHtml = `
        <div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div class="md:col-span-5 space-y-3">
            <div
              role="button"
              tabindex="0"
              data-action="open-cover-lightbox"
              data-book-id="${book.id}"
              data-book-source="reader"
              title="Clique para ampliar a capa em tela cheia"
              class="relative cursor-zoom-in group/cover"
            >
              ${renderBookCoverHtml(book, authorName, false)}
              <span class="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/75 text-white text-[11px] font-medium backdrop-blur-sm opacity-0 group-hover/cover:opacity-100 transition shadow-md">
                <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                </svg>
                <span>Ampliar</span>
              </span>
            </div>
            <div class="flex flex-wrap gap-2">${renderSealBadge(book)}</div>
            ${
              book.author_course || book.author_institution
                ? `<div class="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
                     <span class="text-slate-400 block mb-0.5">Vínculo acadêmico declarado:</span>
                     ${escapeHtml(
                       [
                         book.author_study_status === 'cursando' ? 'Cursando' : book.author_study_status === 'formado' ? 'Formado' : null,
                         book.author_qualification,
                         book.author_course,
                         book.author_institution,
                         book.author_registry ? `Reg.: ${book.author_registry}` : null,
                       ]
                         .filter(Boolean)
                         .join(' • ')
                     )}
                   </div>`
                : ''
            }
          </div>
          <div class="md:col-span-7 space-y-4">
            <div>
              <h2 class="text-2xl font-bold text-slate-900">${escapeHtml(book.title)}</h2>
              ${book.subtitle ? `<p class="text-slate-600 mt-1">${escapeHtml(book.subtitle)}</p>` : ''}
              ${book.synopsis ? `<p class="text-sm text-slate-400 mt-3 leading-relaxed">${escapeHtml(book.synopsis)}</p>` : ''}
            </div>

            <div class="space-y-2 pt-2">
              <div class="flex items-center justify-between">
                <h3 class="text-xs uppercase tracking-wider text-amber-700 font-semibold">Sumário Automático</h3>
                <span class="text-xs text-slate-400">${structure.pages.length} página(s)</span>
              </div>
              ${
                tocItems ||
                `<p class="text-xs text-slate-400 bg-slate-50/50 rounded-xl p-3 border border-slate-200">Nenhuma seção escrita ainda.</p>`
              }
              ${
                refIndex >= 0
                  ? `<button data-action="reader-jump" data-index="${refIndex}" class="w-full text-left px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-200/80 border border-amber-200 flex items-center justify-between text-sm transition">
                       <span class="text-amber-800 font-medium">Referências / Bibliografia</span>
                       <span class="text-xs text-amber-700">${structure.references.length} fonte(s)</span>
                     </button>`
                  : ''
              }
            </div>

            ${
              totalSlides > 0
                ? `<button data-action="reader-jump" data-index="0" class="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm transition">
                     Começar leitura →
                   </button>`
                : ''
            }
          </div>
        </div>
      `;
    } else {
      const item = flatPages[currentIndex];
      if (item?.type === 'references') {
        bodyHtml = `
          <div class="max-w-3xl mx-auto space-y-5">
            <div class="border-b border-slate-200 pb-3">
              <span class="text-xs uppercase tracking-wider text-amber-700 font-semibold">Fontes da Obra</span>
              <h3 class="text-2xl font-bold text-slate-900 mt-1">Referências / Bibliografia</h3>
            </div>
            <ol class="space-y-3 list-decimal list-inside">
              ${item.references
                .map((ref) => {
                  const link = safeUrl(ref.url);
                  return `
                    <li class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800">
                      ${
                        link
                          ? `<a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer" class="text-amber-700 hover:text-amber-800 underline underline-offset-4 font-medium">${escapeHtml(ref.title)} ↗</a>`
                          : `<span class="font-medium text-slate-900">${escapeHtml(ref.title)}</span>`
                      }
                      ${ref.notes ? `<p class="text-xs text-slate-400 mt-1 ml-5">${escapeHtml(ref.notes)}</p>` : ''}
                      ${link ? `<p class="text-[11px] text-slate-500 mt-1 ml-5 truncate">${escapeHtml(link)}</p>` : ''}
                    </li>
                  `;
                })
                .join('')}
            </ol>
          </div>
        `;
      } else if (item?.type === 'page') {
        bodyHtml = `
          <div class="max-w-3xl mx-auto space-y-5">
            <div class="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span class="text-xs uppercase tracking-wider text-amber-700 font-semibold">${escapeHtml(sectionBadge(item.chapter))}</span>
                <h3 class="text-xl font-bold text-slate-900">${escapeHtml(item.chapter.title)}</h3>
              </div>
              <span class="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">Página ${item.page.page_number}</span>
            </div>
            <div class="elolume-rich-prose min-h-[260px]">${renderEditorialHtml(
              item.page.content || ''
            )}</div>
          </div>
        `;
      }
    }

    return `
      <div class="rounded-2xl bg-white border border-slate-200 p-5 md:p-7 space-y-6">
        ${renderLessonReturnBanner()}
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div class="flex items-center gap-3">
            <button data-action="close-reader" class="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium transition">
              ← ${fromStudio ? 'Voltar ao Estúdio' : 'Voltar à Biblioteca'}
            </button>
            ${
              fromStudio
                ? `<span class="text-xs px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">Pré-visualização como Leitor</span>`
                : ''
            }
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <button data-action="ask-author-social" class="px-3.5 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-semibold transition cursor-pointer">
              🆘 Travei aqui / Perguntar ao autor
            </button>
            ${
              currentIndex >= 0
                ? `<button data-action="reader-jump" data-index="-1" class="text-xs text-amber-700 hover:text-amber-800 underline underline-offset-4">Ver Capa & Sumário</button>`
                : ''
            }
          </div>
        </div>

        ${bodyHtml}

        ${
          currentIndex >= 0
            ? `<div class="flex items-center justify-between pt-4 border-t border-slate-200">
                 <button data-action="reader-prev" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm transition">
                   ← ${currentIndex === 0 ? 'Capa e Sumário' : 'Página anterior'}
                 </button>
                 <span class="text-xs text-slate-400">${currentIndex + 1} / ${totalSlides}</span>
                 <button data-action="reader-next" ${currentIndex >= totalSlides - 1 ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-sm transition ${
                   currentIndex >= totalSlides - 1 ? 'opacity-40 cursor-not-allowed' : ''
                 }">
                   Próxima página →
                 </button>
               </div>`
            : ''
        }
      </div>
    `;
  }

  /* ===========================
     CRIAR NOVO LIVRO (ESTÚDIO OU PDF)
     =========================== */

  function renderCreateBookForm() {
    if (!state.showCreateForm) return '';
    const selectedCats =
      Array.isArray(state.createCategories) && state.createCategories.length
        ? state.createCategories
        : [TECHNICAL_CATEGORIES[0]];
    const isTech = selectedCats.some((c) => isTechnicalCategory(c));
    const isPdf = state.createSourceType === 'pdf';
    const draft = state.createDraft || {
      title: '',
      subtitle: '',
      synopsis: '',
      copyrightDeclaration: 'original_author',
      allowDownload: false,
    };

    return `
      <div class="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-start justify-center p-4 sm:py-8 overflow-y-auto">
        <form id="form-create-book" class="rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4 w-full max-w-xl my-auto">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="text-lg font-bold text-slate-900">Escrever Nova Obra</h3>
              <p class="text-xs text-slate-500 mt-0.5">Crie seu rascunho privado no Estúdio na nuvem ou suba um livro pronto em PDF.</p>
            </div>
            <button type="button" data-action="close-create-form" aria-label="Fechar" class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition">✕</button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button type="button" data-action="set-create-source" data-source="studio" class="p-3.5 rounded-xl border text-left transition ${
              !isPdf
                ? 'border-amber-500 bg-amber-50/70 text-slate-900 ring-1 ring-amber-400/40'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-white hover:border-slate-300'
            }">
              <strong class="block text-xs font-semibold text-slate-900">Escrever livro no Estúdio</strong>
              <span class="text-[11px] text-slate-500">Capítulos, páginas e referências na nuvem</span>
            </button>
            <button type="button" data-action="set-create-source" data-source="pdf" class="p-3.5 rounded-xl border text-left transition ${
              isPdf
                ? 'border-amber-500 bg-amber-50/70 text-slate-900 ring-1 ring-amber-400/40'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-white hover:border-slate-300'
            }">
              <strong class="block text-xs font-semibold text-slate-900">Enviar obra em PDF</strong>
              <span class="text-[11px] text-slate-500">Subir arquivo PDF pronto (até 30 MB)</span>
            </button>
          </div>

          <div class="space-y-3">
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Título do Livro *</label>
              <input name="title" data-draft-field="title" required value="${escapeHtml(draft.title)}" placeholder="Ex.: A Engenharia da Criação" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Subtítulo (opcional)</label>
              <input name="subtitle" data-draft-field="subtitle" value="${escapeHtml(draft.subtitle)}" placeholder="Ex.: Por que Deus não programa o amor?" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500" />
            </div>
            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-xs font-medium text-slate-700">Áreas / Categorias * <span class="font-normal text-slate-500">(selecione de 1 a 3)</span></label>
                <span class="text-[11px] font-semibold text-amber-700">${selectedCats.length}/3 selecionada(s)</span>
              </div>
              <div class="flex flex-wrap gap-1.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                ${ALL_CATEGORIES.map((cat) => {
                  const active = selectedCats.includes(cat);
                  return `
                    <button
                      type="button"
                      data-action="toggle-create-category"
                      data-category="${escapeHtml(cat)}"
                      class="px-2.5 py-1 rounded-full text-xs border transition ${
                        active
                          ? 'bg-amber-600 text-white border-amber-600 font-semibold shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-amber-300 hover:text-amber-800'
                      }"
                    >
                      ${active ? '✓ ' : ''}${escapeHtml(cat)}
                    </button>
                  `;
                }).join('')}
              </div>
              <p class="text-[11px] text-slate-500 mt-1">Área principal: <strong class="text-slate-700">${escapeHtml(selectedCats[0])}</strong>${
                selectedCats.length > 1 ? ` • Complementares: ${escapeHtml(selectedCats.slice(1).join(', '))}` : ''
              }</p>
            </div>

            ${
              !isPdf
                ? `<div>
                     <div class="flex items-center justify-between gap-2 mb-1.5">
                       <label class="block text-xs font-medium text-slate-700">Formato (Tamanho) do Livro *</label>
                       ${
                         draft.bookFormat
                           ? `<span class="text-[11px] font-semibold text-emerald-700">Formato escolhido ✓</span>`
                           : `<span class="text-[11px] font-semibold text-rose-600">Obrigatório escolher 1 formato</span>`
                       }
                     </div>
                     <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 ${!draft.bookFormat ? 'p-1.5 rounded-xl border border-dashed border-amber-300 bg-amber-50/30' : ''}">
                       ${BOOK_FORMATS.map((fmt) => {
                         const activeFmt = draft.bookFormat === fmt.key;
                         return `
                           <button
                             type="button"
                             data-action="select-create-format"
                             data-format="${escapeHtml(fmt.key)}"
                             class="text-left p-2.5 rounded-xl border transition ${
                               activeFmt
                                 ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/70'
                                 : 'bg-white border-slate-200 hover:border-amber-300'
                             }"
                           >
                             <div class="flex items-center justify-between gap-1">
                               <strong class="text-xs font-bold text-slate-900">${escapeHtml(fmt.label)}</strong>
                               <span class="text-[10px] font-mono font-semibold text-amber-800 bg-amber-100/80 px-1.5 py-0.5 rounded">${escapeHtml(fmt.size)}</span>
                             </div>
                             <div class="text-[11px] text-slate-600 mt-0.5">${escapeHtml(fmt.linesRange)} · ~${fmt.targetWords} pal./pág</div>
                             <div class="text-[10px] text-slate-400 mt-0.5">${escapeHtml(fmt.hint)}</div>
                           </button>
                         `;
                       }).join('')}
                     </div>
                   </div>`
                : ''
            }

            ${
              isPdf
                ? `<div class="rounded-xl bg-amber-50/50 border border-amber-200 p-4 space-y-3">
                     <div>
                       <label class="block text-xs text-amber-900 font-semibold mb-1">Arquivo PDF da Obra * (máx. 30 MB)</label>
                       <input name="pdf_file" type="file" accept="application/pdf,.pdf" required class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-amber-600 file:text-white file:font-semibold hover:file:bg-amber-700" />
                     </div>
                     <div>
                       <label class="block text-xs font-medium text-slate-700 mb-1">Declaração de Direitos Autorais *</label>
                       <select name="copyright_declaration" data-draft-field="copyrightDeclaration" required class="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900">
                         <option value="original_author" ${draft.copyrightDeclaration === 'original_author' ? 'selected' : ''}>Sou o autor original desta obra</option>
                         <option value="licensed" ${draft.copyrightDeclaration === 'licensed' ? 'selected' : ''}>Tenho autorização / licença do titular para publicar</option>
                         <option value="public_domain" ${draft.copyrightDeclaration === 'public_domain' ? 'selected' : ''}>Obra em Domínio Público ou licença aberta (Creative Commons)</option>
                       </select>
                     </div>
                     <label class="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                       <input type="checkbox" name="allow_download" data-draft-field="allowDownload" ${draft.allowDownload ? 'checked' : ''} class="accent-amber-600" />
                       <span>Permitir que leitores baixem o arquivo PDF (se desmarcado, fica somente leitura online)</span>
                     </label>
                   </div>`
                : ''
            }

            ${
              isTech
                ? `<div class="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                     Obra técnica/acadêmica: seus dados de formação do Perfil de Autor serão vinculados automaticamente.
                   </div>`
                : ''
            }

            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Sinopse (opcional)</label>
              <textarea name="synopsis" data-draft-field="synopsis" rows="3" placeholder="Sobre o que é esta obra?" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500">${escapeHtml(draft.synopsis)}</textarea>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" data-action="close-create-form" class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium transition">
              Cancelar
            </button>
            <button type="submit" class="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm transition shadow-sm">
              ${isPdf ? 'Enviar PDF e Criar Obra' : 'Criar Livro no Estúdio'}
            </button>
          </div>
        </form>
      </div>
    `;
  }

  function renderStudioBookList() {
    if (!state.user) {
      return `
        <div class="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-3 shadow-sm">
          <h3 class="text-lg font-bold text-slate-900">Entre na sua conta para abrir o Estúdio do Autor</h3>
          <p class="text-sm text-slate-500">Seus rascunhos privados, PDFs, capítulos, capa e referências ficam sincronizados com segurança na nuvem.</p>
        </div>
      `;
    }

    const draftsCount = state.myBooks.filter((b) => b.status !== 'published').length;
    const publishedCount = state.myBooks.filter((b) => b.status === 'published').length;
    const filteredBooks = state.myBooks.filter((b) => {
      if (state.studioFilter === 'published') return b.status === 'published';
      if (state.studioFilter === 'drafts') return b.status !== 'published';
      return true;
    });

    const formationSummary = formatAuthorFormationSummary(state.profile);
    const authorDisplay =
      state.profile?.full_name ||
      state.user?.user_metadata?.full_name ||
      state.user?.email?.split('@')[0] ||
      'Autor EloLume';
    const initials = authorDisplay
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('') || 'AU';
    const avatarUrl = state.profile?.avatar_url || state.user?.user_metadata?.avatar_url || '';

    const verificationBadge =
      state.profile?.author_verification_status === 'verified'
        ? `<span class="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">Autor Verificado ✓</span>`
        : state.profile?.author_verification_status === 'pending_review'
        ? `<span class="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold">Verificação em análise</span>`
        : `<span class="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-medium">Autor Ativo</span>`;

    const credentialPill = (() => {
      const course = state.profile?.author_course || state.profile?.author_area;
      const st = state.profile?.author_study_status;
      if (course && st === 'cursando') return `${course} • Em andamento`;
      if (course && st === 'concluido') return `${course} • Concluído`;
      if (course) return course;
      return '';
    })();

    const activeAuthorsLabel =
      typeof state.activeAuthorsCount === 'number'
        ? state.activeAuthorsCount === 1
          ? '1 autor ativo na Biblioteca Viva →'
          : `${state.activeAuthorsCount} autores ativos na Biblioteca Viva →`
        : 'Explorar autores na Biblioteca Viva →';

    const rowsHtml = filteredBooks
      .map((book) => {
        const isPublished = book.status === 'published';
        const isPdf = book.source_type === 'pdf';
        const chaptersCount = Number(book.chapters_count) || 0;
        const draftMeta = isPdf
          ? 'Arquivo PDF • Salvo na nuvem'
          : `${chaptersCount === 1 ? '1 capítulo' : `${chaptersCount} capítulos`} • Salvo na nuvem`;
        const coverThumb = book.cover_url
          ? `<img src="${safeUrl(book.cover_url)}" alt="" class="w-14 aspect-[2/3] rounded-lg object-cover border border-slate-200 shrink-0 shadow-sm block" />`
          : `<div class="w-14 aspect-[2/3] rounded-lg shrink-0 bg-gradient-to-br from-amber-100 via-amber-50 to-orange-100 border border-amber-200/80 flex items-center justify-center p-1.5 text-center shadow-sm">
               <span class="text-[9px] font-bold leading-tight text-amber-900 line-clamp-3">${escapeHtml(book.title)}</span>
             </div>`;

        return `
          <div class="flex flex-col sm:flex-row sm:items-center gap-4 p-3.5 rounded-xl bg-white border border-slate-200 hover:border-amber-300 transition">
            <div class="flex items-center gap-3.5 min-w-0 flex-1">
              ${coverThumb}
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  ${renderSealBadge(book, { compact: true })}
                </div>
                <h4 class="text-sm font-bold text-slate-900 truncate">${escapeHtml(book.title)}</h4>
                ${
                  isPublished
                    ? `<p class="text-xs text-slate-500 flex items-center gap-2">
                         <span class="font-medium text-slate-700">${formatReadsCount(book.reads_count)}</span>
                         ${(Array.isArray(book.categories) && book.categories.length ? book.categories.join(' • ') : book.category) ? `<span>• ${escapeHtml(Array.isArray(book.categories) && book.categories.length ? book.categories.join(' • ') : book.category)}</span>` : ''}
                       </p>`
                    : `<p class="text-xs text-slate-500">${draftMeta}</p>`
                }
              </div>
            </div>

            <div class="flex items-center gap-2 sm:shrink-0">
              <button data-action="open-studio-book" data-book-id="${book.id}" class="flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-semibold transition ${
                isPublished
                  ? 'bg-slate-100 hover:bg-amber-50 text-slate-800 hover:text-amber-800 border border-slate-200 hover:border-amber-200'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
              }">
                ${isPublished ? 'Abrir' : 'Continuar escrevendo'}
              </button>
              <button data-action="delete-book" data-book-id="${book.id}" title="Excluir obra" class="px-2.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 hover:border-rose-200 text-xs transition">
                Excluir
              </button>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- Coluna principal esquerda (~68%) -->
        <div class="lg:col-span-8 space-y-5">
          <section class="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 class="text-base font-bold text-slate-900">Minhas Obras</h2>
                <p class="text-xs text-slate-500">${publishedCount} publicada(s) • ${draftsCount} rascunho(s) privado(s)</p>
              </div>
              <div class="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                ${[
                  { id: 'all', label: 'Todas' },
                  { id: 'published', label: 'Publicadas' },
                  { id: 'drafts', label: 'Rascunhos' },
                ]
                  .map(
                    (f) => `
                      <button data-action="set-studio-filter" data-filter="${f.id}" class="px-3 py-1 rounded-lg text-xs font-medium transition ${
                        state.studioFilter === f.id
                          ? 'bg-white text-slate-900 shadow-sm font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }">
                        ${f.label}
                      </button>
                    `
                  )
                  .join('')}
              </div>
            </div>

            ${
              state.loading
                ? `<div class="text-center py-10 text-slate-500 text-sm">Carregando suas obras...</div>`
                : filteredBooks.length > 0
                ? `<div class="space-y-3">${rowsHtml}</div>`
                : `<div class="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center space-y-3">
                     <p class="text-sm font-medium text-slate-700">${
                       state.myBooks.length === 0
                         ? 'Você ainda não começou nenhuma obra.'
                         : 'Nenhuma obra encontrada neste filtro.'
                     }</p>
                     <p class="text-xs text-slate-500">Use o botão <strong>+ Escrever Livro</strong> no topo para começar no Estúdio ou subir um livro em PDF.</p>
                   </div>`
            }
          </section>

          <!-- Jornada Editorial discreta -->
          <section class="rounded-2xl bg-[#FFFDF7] border border-amber-200/80 p-4">
            <span class="text-[11px] uppercase tracking-wider text-amber-800/80 font-semibold block mb-2.5">Jornada Editorial EloLume</span>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
              <div class="rounded-xl bg-white border border-amber-100 p-3">
                <strong class="text-slate-900 block mb-0.5">1. Crie ou envie em PDF</strong>
                <span class="text-slate-500">Escreva por capítulos na nuvem ou suba seu arquivo PDF pronto.</span>
              </div>
              <div class="rounded-xl bg-white border border-amber-100 p-3">
                <strong class="text-slate-900 block mb-0.5">2. Publique na Biblioteca Viva</strong>
                <span class="text-slate-500">Assine o Termo Editorial e compartilhe sua obra com os leitores.</span>
              </div>
              <div class="rounded-xl bg-white border border-amber-100 p-3">
                <strong class="text-amber-800 block mb-0.5">3. ★ Selo Editorial EloLume</strong>
                <span class="text-slate-500">Obras técnicas com 5 endossos de especialistas sobem para destaque.</span>
              </div>
            </div>
          </section>
        </div>

        <!-- Coluna lateral direita (~32%) -->
        <aside class="lg:col-span-4 space-y-5">
          <!-- Card Autor -->
          <section class="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-bold text-slate-900">Autor</h3>
              ${verificationBadge}
            </div>

            <div class="flex items-center gap-3">
              ${
                avatarUrl
                  ? `<img src="${safeUrl(avatarUrl)}" alt="${escapeHtml(authorDisplay)}" class="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0" />`
                  : `<div class="w-12 h-12 rounded-full bg-amber-100 text-amber-800 border border-amber-200 flex items-center justify-center font-bold text-sm shrink-0">${escapeHtml(initials)}</div>`
              }
              <div class="min-w-0">
                <p class="text-sm font-bold text-slate-900 truncate">${escapeHtml(authorDisplay)}</p>
                ${
                  credentialPill
                    ? `<span class="inline-block mt-1 text-[11px] px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 truncate max-w-full">${escapeHtml(credentialPill)}</span>`
                    : `<span class="inline-block mt-1 text-[11px] text-slate-500">Autor no Ecossistema EloLume</span>`
                }
              </div>
            </div>

            <p class="text-xs text-slate-600 leading-relaxed">
              ${
                formationSummary
                  ? escapeHtml(formationSummary)
                  : 'Complete sua formação acadêmica e comprovante opcional para fortalecer sua credencial de autor.'
              }
            </p>

            <button data-action="open-author-profile-modal" class="w-full py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-semibold transition">
              Editar perfil
            </button>
          </section>

          <!-- Card Status & LumeAI -->
          <section class="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
            <div>
              <h3 class="text-sm font-bold text-slate-900">Status & LumeAI</h3>
              <p class="text-xs text-slate-500 mt-0.5">Atalhos editoriais com a LumeAI para acelerar sua escrita.</p>
            </div>

            <div class="space-y-2">
              <button data-action="open-lumeai-shortcut" data-shortcut="estruturar" class="w-full text-left px-3.5 py-2.5 rounded-xl bg-amber-50/70 hover:bg-amber-100/70 border border-amber-200/80 text-xs font-medium text-slate-800 flex items-center justify-between transition">
                <span>Estruturar capítulos</span>
                <span class="text-amber-700">→</span>
              </button>
              <button data-action="open-lumeai-shortcut" data-shortcut="revisar" class="w-full text-left px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-amber-50/70 border border-slate-200 hover:border-amber-200 text-xs font-medium text-slate-800 flex items-center justify-between transition">
                <span>Revisar clareza e estilo</span>
                <span class="text-slate-400">→</span>
              </button>
              <button data-action="open-lumeai-shortcut" data-shortcut="sinopse" class="w-full text-left px-3.5 py-2.5 rounded-xl bg-slate-50 hover:bg-amber-50/70 border border-slate-200 hover:border-amber-200 text-xs font-medium text-slate-800 flex items-center justify-between transition">
                <span>Criar sinopse da obra</span>
                <span class="text-slate-400">→</span>
              </button>
            </div>

            <div class="pt-3 border-t border-slate-100">
              <button data-action="switch-tab" data-tab="biblioteca" class="w-full flex items-center gap-2 text-xs text-slate-600 hover:text-amber-700 font-medium transition">
                <span class="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                <span>${activeAuthorsLabel}</span>
              </button>
            </div>
          </section>
        </aside>
      </div>
    `;
  }

  /* ===========================
     ESTÚDIO DO LIVRO ABERTO
     =========================== */

  function renderStudioSidebar() {
    const book = state.activeBook;
    const isPdf = book.source_type === 'pdf';
    const refsCount = state.structure.references.length;
    const refRequired = !isPdf && Boolean(book.requires_endorsement);

    if (isPdf) {
      return `
        <aside class="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Obra em PDF</span>
            <span class="text-[11px] text-rose-600 font-semibold">PDF</span>
          </div>

          <button data-action="show-overview" class="w-full text-left px-3 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between transition ${
            state.studioView === 'overview' || state.studioView === 'editBook'
              ? 'border-amber-300 bg-amber-50 text-amber-900 font-semibold'
              : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-200/70'
          }">
            <span>Capa & Arquivo PDF</span>
            <span class="text-[10px] text-amber-700">Mesa</span>
          </button>

          <button data-action="show-references" class="w-full text-left px-3 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between transition ${
            state.studioView === 'references'
              ? 'border-amber-300 bg-amber-50 text-amber-900 font-semibold'
              : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-200/70'
          }">
            <span>Referências Clicáveis</span>
            <span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-amber-700">
              ${refsCount > 0 ? `${refsCount} fonte(s)` : 'Opcional'}
            </span>
          </button>
        </aside>
      `;
    }

    const chapters = state.structure.chapters;
    const preface = chapters.find((c) => c.section_type === 'preface' || c.chapter_number === -1);
    const intro = chapters.find((c) => c.section_type === 'introduction' || c.chapter_number === 0);
    const regularChapters = chapters.filter(
      (c) => c.section_type === 'chapter' && c.chapter_number >= 1 && c.chapter_number < 9999
    );
    const conclusion = chapters.find((c) => c.section_type === 'conclusion' || c.chapter_number === 9999);

    const renderSectionFolder = (ch) => {
      const isSelected = state.studioView === 'editor' && state.activeChapterId === ch.id;

      // Seção concluída e fora de edição: fica compacta e limpa na coluna
      if (ch.is_finished && !isSelected) {
        const firstPageId = ch.pages[0]?.id || '';
        return `
          <div class="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <span class="text-[11px] font-semibold text-emerald-700">${escapeHtml(sectionBadge(ch))} ✓</span>
              <p class="text-xs font-medium text-slate-900 truncate" title="${escapeHtml(ch.title)}">${escapeHtml(ch.title)}</p>
              <span class="text-[10px] text-slate-400">${ch.pages.length} página(s) concluída(s)</span>
            </div>
            <button data-action="select-page" data-chapter-id="${ch.id}" data-page-id="${firstPageId}" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-medium shrink-0 transition">
              Editar
            </button>
          </div>
        `;
      }

      return `
        <div class="rounded-xl border ${isSelected ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200 bg-slate-50'} p-2.5 space-y-2">
          <div class="flex items-center justify-between gap-1.5">
            <div class="min-w-0">
              <span class="text-[11px] font-semibold ${ch.is_finished ? 'text-emerald-700' : 'text-amber-700'}">
                ${escapeHtml(sectionBadge(ch))} ${ch.is_finished ? '✓' : ''}
              </span>
              <p class="text-xs font-medium text-slate-900 truncate" title="${escapeHtml(ch.title)}">${escapeHtml(ch.title)}</p>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button data-action="rename-chapter" data-chapter-id="${ch.id}" title="Renomear seção" class="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-900 text-xs">✎</button>
              <button data-action="delete-chapter" data-chapter-id="${ch.id}" title="Excluir seção" class="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-600 text-xs">✕</button>
            </div>
          </div>

          <div class="space-y-1 pl-2 border-l border-slate-200">
            ${ch.pages
              .map(
                (pg) => `
                  <button
                    data-action="select-page"
                    data-chapter-id="${ch.id}"
                    data-page-id="${pg.id}"
                    class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition ${
                      state.studioView === 'editor' && state.activePageId === pg.id
                        ? 'bg-amber-100 text-amber-900 border border-amber-300 font-semibold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }"
                  >
                    <span>Página ${pg.page_number}</span>
                    <span class="text-[10px] text-slate-400">${countWords(pg.content)} pal.</span>
                  </button>
                `
              )
              .join('')}
            <button data-action="add-page" data-chapter-id="${ch.id}" class="w-full text-left px-2.5 py-1 text-xs text-amber-700 hover:text-amber-800 transition">
              + Nova Página
            </button>
          </div>
        </div>
      `;
    };

    return `
      <aside class="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Estrutura do Livro</span>
          <span class="text-[11px] text-slate-400">${state.structure.pages.length} pág.</span>
        </div>

        <button data-action="show-overview" class="w-full text-left px-3 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between transition ${
          state.studioView === 'overview' || state.studioView === 'editBook'
            ? 'border-amber-300 bg-amber-50 text-amber-900 font-semibold'
            : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-200/70'
        }">
          <span>Capa / Folha de Rosto</span>
          <span class="text-[10px] text-amber-700">Mesa</span>
        </button>

        ${
          preface
            ? renderSectionFolder(preface)
            : `<button data-action="create-fixed-section" data-section="preface" class="w-full text-left px-3 py-2 rounded-xl border border-dashed border-slate-200 hover:border-amber-300 text-xs text-slate-600 hover:text-amber-800 transition">
                 + Dedicatória / Prefácio <span class="text-slate-500">(opcional)</span>
               </button>`
        }

        ${
          intro
            ? renderSectionFolder(intro)
            : `<button data-action="create-fixed-section" data-section="introduction" class="w-full text-left px-3 py-2.5 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 hover:bg-amber-100/70 text-xs text-amber-800 font-medium transition">
                 + Criar Introdução
               </button>`
        }

        <div class="space-y-2 pt-1">
          <div class="flex items-center justify-between">
            <span class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Capítulos</span>
            <span class="text-[11px] text-slate-400">${regularChapters.length} cap.</span>
          </div>
          ${regularChapters.map(renderSectionFolder).join('')}
          <form id="form-add-chapter" class="flex gap-1.5 pt-1">
            <input name="chapter_title" placeholder="Título do novo capítulo..." class="flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-500 focus:outline-none focus:border-amber-500" />
            <button type="submit" class="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shrink-0 transition">+ Cap.</button>
          </form>
        </div>

        ${
          conclusion
            ? renderSectionFolder(conclusion)
            : `<button data-action="create-fixed-section" data-section="conclusion" class="w-full text-left px-3 py-2 rounded-xl border border-dashed border-slate-200 hover:border-amber-300 text-xs text-slate-600 hover:text-amber-800 transition">
                 + Conclusão <span class="text-slate-500">(opcional)</span>
               </button>`
        }

        <button data-action="show-references" class="w-full text-left px-3 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between transition ${
          state.studioView === 'references'
            ? 'border-amber-300 bg-amber-50 text-amber-900 font-semibold'
            : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-200/70'
        }">
          <span>Referências / Bibliografia</span>
          <span class="text-[10px] px-2 py-0.5 rounded-full ${
            refRequired && refsCount === 0
              ? 'bg-amber-50 text-amber-700 border border-amber-200'
              : 'bg-slate-100 text-amber-700'
          }">
            ${refsCount > 0 ? `${refsCount} fonte(s)` : refRequired ? 'Obrigatória' : 'Opcional'}
          </span>
        </button>
      </aside>
    `;
  }

  function renderCoverCropModal() {
    if (!state.showCoverModal || !state.activeBook) return '';
    const book = state.activeBook;
    const hasCrop = Boolean(state.coverCropDataUrl);

    return `
      <div id="cover-modal-backdrop" class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
        <div class="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
          <div class="px-5 py-3.5 bg-[#FFFDF7] border-b border-[#FDE68A] flex items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-bold text-slate-900">Alterar capa do livro</h3>
              <p class="text-[11px] text-slate-500">Proporção vertical padrão 2:3 (600×900 px)</p>
            </div>
            <button data-action="close-cover-modal" class="w-8 h-8 rounded-lg hover:bg-amber-100/70 text-slate-500 hover:text-slate-800 flex items-center justify-center text-base leading-none transition" aria-label="Fechar">×</button>
          </div>

          <div class="p-5 space-y-4">
            ${
              hasCrop
                ? `<div class="space-y-3">
                     <p class="text-xs text-slate-600 text-center">Arraste a imagem para centralizar e use o zoom para enquadrar na moldura <strong>2:3</strong>.</p>
                     <div class="flex justify-center">
                       <div
                         id="cover-crop-stage"
                         class="relative w-52 aspect-[2/3] rounded-xl overflow-hidden bg-slate-900 border-2 border-amber-400 shadow-md cursor-grab active:cursor-grabbing select-none"
                         style="touch-action: none;"
                       >
                         <img
                           id="cover-crop-img"
                           src="${state.coverCropDataUrl}"
                           alt="Prévia do enquadramento"
                           draggable="false"
                           class="absolute top-1/2 left-1/2 max-w-none pointer-events-none select-none"
                         />
                       </div>
                     </div>

                     <div class="space-y-1">
                       <div class="flex items-center justify-between text-[11px] text-slate-500">
                         <span>Zoom</span>
                         <span id="cover-crop-zoom-label">${Number(state.coverCropZoom).toFixed(2)}×</span>
                       </div>
                       <input
                         id="cover-crop-zoom"
                         type="range"
                         min="1"
                         max="3"
                         step="0.01"
                         value="${state.coverCropZoom}"
                         class="w-full accent-amber-600"
                       />
                     </div>

                     <div class="flex items-center gap-2 pt-1">
                       <label class="flex-1 text-center py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer transition">
                         Trocar imagem
                         <input id="input-cover-upload" type="file" accept="image/*" class="hidden" />
                       </label>
                       <button
                         data-action="save-cropped-cover"
                         ${state.coverCropUploading ? 'disabled' : ''}
                         class="flex-1 py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-semibold transition"
                       >
                         ${state.coverCropUploading ? 'Salvando...' : 'Salvar capa 2:3'}
                       </button>
                     </div>
                   </div>`
                : `<div class="space-y-4">
                     <div class="flex justify-center">
                       <div class="w-40 aspect-[2/3] shrink-0">
                         ${renderBookCoverHtml(book, getAuthorDisplayName(book), false, { showFormatBadge: false })}
                       </div>
                     </div>

                     <label class="flex flex-col items-center justify-center gap-1 w-full py-3.5 px-4 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-dashed border-amber-300 text-amber-900 text-xs font-semibold cursor-pointer transition">
                       <span>Subir imagem própria (qualquer proporção, até 3 MB)</span>
                       <span class="text-[11px] font-normal text-amber-700">Você poderá arrastar e dar zoom para enquadrar em 2:3</span>
                       <input id="input-cover-upload" type="file" accept="image/*" class="hidden" />
                     </label>

                     <div class="space-y-2 pt-2 border-t border-slate-100">
                       <div class="flex items-center justify-between">
                         <span class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Ou capa automática</span>
                         ${
                           book.cover_url
                             ? `<button data-action="remove-cover" class="text-[11px] text-rose-600 hover:text-rose-700 font-medium">Usar capa automática</button>`
                             : ''
                         }
                       </div>
                       <div class="flex items-center gap-2.5 flex-wrap">
                         ${Object.entries(COVER_THEMES)
                           .map(
                             ([key, t]) => `
                               <button
                                 data-action="set-cover-theme"
                                 data-theme="${key}"
                                 title="${t.label}"
                                 class="w-8 h-8 rounded-full border-2 transition ${
                                   book.cover_theme === key && !book.cover_url ? 'border-amber-500 ring-2 ring-amber-200 scale-110' : 'border-slate-200 hover:scale-105'
                                 }"
                                 style="background:${t.bg};"
                               ></button>
                             `
                           )
                           .join('')}
                       </div>
                     </div>
                   </div>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderStudioOverviewPanel() {
    const book = state.activeBook;
    if (!book) {
      return `
        <section class="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-4 shadow-sm max-w-2xl mx-auto mt-6">
          <div class="w-12 h-12 mx-auto rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
            </svg>
          </div>
          <div>
            <h2 class="text-lg font-bold text-slate-900">Você ainda não criou nenhuma obra</h2>
            <p class="text-sm text-slate-500 mt-1">Comece seu primeiro livro ou envie um PDF autoral para organizar no Estúdio do Autor.</p>
          </div>
          <button data-action="open-new-book-modal" class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold shadow-sm transition">
            + Nova obra
          </button>
        </section>
      `;
    }

    const isPdf = book.source_type === 'pdf';
    const isPublished = book.status === 'published';
    const chapters = state.structure.chapters || [];
    const totalPages = (state.structure.pages || []).length;
    const totalWords = (state.structure.pages || []).reduce((acc, p) => acc + countWords(p.content), 0);
    const finishedCount = chapters.filter((c) => c.is_finished).length;
    const finishedPct = chapters.length > 0 ? Math.round((finishedCount / chapters.length) * 100) : 0;
    const refs = state.structure.references || [];
    const intro = chapters.find((c) => c.section_type === 'introduction' || c.chapter_number === 0);
    const regularChapters = chapters.filter(
      (c) => c.section_type === 'chapter' && c.chapter_number >= 1 && c.chapter_number < 9999
    );
    const otherSpecials = chapters.filter(
      (c) => c.id !== intro?.id && !regularChapters.some((rc) => rc.id === c.id)
    );
    const orderedSections = [
      ...(intro ? [intro] : []),
      ...regularChapters,
      ...otherSpecials,
    ];

    const lastUnfinished = [...chapters].reverse().find((c) => !c.is_finished && c.pages.length > 0);
    const lastAnyWithPages = [...chapters].reverse().find((c) => c.pages.length > 0);
    const resumeSection = lastUnfinished || lastAnyWithPages || null;
    const resumePage = resumeSection ? resumeSection.pages[resumeSection.pages.length - 1] : null;

    const isRefRequired = !isPdf && Boolean(book.requires_endorsement);
    const hasPendingRef = isRefRequired && refs.length === 0;
    const activeTab = state.overviewTab === 'referencias' ? 'referencias' : 'capitulos';

    const checklistItems = [
      {
        label: 'Título e dados principais da obra preenchidos',
        done: Boolean(book.title && book.title.trim()),
      },
      {
        label: isPdf ? 'Arquivo PDF enviado na nuvem' : 'Ao menos 1 capítulo ou página com texto escrito',
        done: isPdf ? Boolean(book.pdf_url) : totalWords > 0,
      },
      {
        label: isRefRequired ? 'Pelo menos 1 referência bibliográfica (obrigatória para área técnica)' : 'Referências bibliográficas (opcional neste formato)',
        done: isRefRequired ? refs.length > 0 : true,
        optional: !isRefRequired,
      },
      {
        label: 'Capa vertical 2:3 definida (própria ou automática)',
        done: true,
      },
    ];

    const globalPageIndexMap = new Map();
    let globalPageSeq = 0;
    for (const sec of orderedSections) {
      for (const p of (sec.pages || [])) {
        globalPageSeq += 1;
        globalPageIndexMap.set(p.id, globalPageSeq);
      }
    }

    const renderChapterCard = (ch) => {
      const chPages = ch.pages || [];
      const chWords = chPages.reduce((acc, p) => acc + countWords(p.content), 0);
      const firstPageId = chPages[0]?.id || '';
      const lastPageId = chPages[chPages.length - 1]?.id || firstPageId;
      // Capítulo finalizado abre na 1ª página (revisão); capítulo em edição abre na última (continuar escrevendo)
      const targetPageId = ch.is_finished ? firstPageId : lastPageId;
      const isExpanded = state.expandedChapterId === ch.id;
      const isIntro = ch.section_type === 'introduction' || ch.chapter_number === 0;
      const isSpecial = isIntro || ch.section_type === 'preface' || ch.section_type === 'dedication' || ch.section_type === 'conclusion';
      const prefix = isIntro
        ? 'Introdução'
        : isSpecial
        ? sectionBadge(ch)
        : `Cap. ${ch.chapter_number}`;
      const rawTitle = (ch.title || '').trim();
      const cardTitle =
        rawTitle && rawTitle.toLowerCase() !== prefix.toLowerCase()
          ? `${prefix} — ${rawTitle}`
          : prefix;
      const statusPill = ch.is_finished
        ? `<span class="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Finalizado ✓</span>`
        : `<span class="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">Em edição</span>`;
      const pageCountLabel = chPages.length === 1 ? '1 página' : `${chPages.length} páginas`;
      const statusWord = ch.is_finished ? 'Concluído' : 'Em andamento';

      const pagesFolderHtml = isExpanded
        ? `<div class="rounded-xl bg-[#FFFDF7] border border-amber-200/80 p-2 space-y-1 max-h-56 overflow-y-auto">
             ${
               chPages.length > 0
                 ? chPages
                     .map((p, idx) => {
                       const pWords = countWords(p.content);
                       const gNum = globalPageIndexMap.get(p.id) || idx + 1;
                       const snippet = String(p.content || '')
                         .replace(/[#>*_`~\[\]()!]/g, ' ')
                         .replace(/\s+/g, ' ')
                         .trim()
                         .slice(0, 48);
                       return `
                         <button
                           type="button"
                           data-action="select-page"
                           data-chapter-id="${ch.id}"
                           data-page-id="${p.id}"
                           class="w-full text-left px-2.5 py-2 rounded-lg hover:bg-amber-100/70 bg-white/80 border border-amber-100/90 flex items-center justify-between gap-2 transition group"
                         >
                           <div class="min-w-0 flex-1">
                             <div class="flex items-center gap-1.5">
                               <span class="text-xs font-bold text-slate-800 group-hover:text-amber-900">Página ${gNum}</span>
                             </div>
                             ${
                               snippet
                                 ? `<p class="text-[11px] text-slate-500 truncate mt-0.5">${escapeHtml(snippet)}</p>`
                                 : `<p class="text-[11px] text-slate-400 italic mt-0.5">Página em branco</p>`
                             }
                           </div>
                           <div class="flex items-center gap-1.5 shrink-0">
                             <span class="text-[10px] text-slate-400">${formatPtNumber(pWords)} pal.</span>
                             <span class="text-xs text-amber-700 font-semibold">→</span>
                           </div>
                         </button>
                       `;
                     })
                     .join('')
                 : `<p class="text-xs text-slate-400 text-center py-2">Nenhuma página criada ainda.</p>`
             }
           </div>`
        : '';

      return `
        <article class="rounded-2xl bg-white border ${isExpanded ? 'border-amber-300 ring-1 ring-amber-200/70' : 'border-slate-200'} p-4 flex flex-col justify-between gap-3.5 shadow-sm hover:border-amber-300 transition">
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              ${statusPill}
              <div class="flex items-center gap-0.5 shrink-0">
                <button data-action="rename-chapter" data-chapter-id="${ch.id}" title="Renomear seção" class="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center text-xs transition">✎</button>
                ${
                  !isIntro
                    ? `<button data-action="delete-chapter" data-chapter-id="${ch.id}" title="Excluir capítulo" class="w-7 h-7 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center text-xs transition">×</button>`
                    : ''
                }
              </div>
            </div>
            <h4 class="text-[15px] font-bold text-slate-900 leading-snug line-clamp-2" title="${escapeHtml(cardTitle)}">
              ${escapeHtml(cardTitle)}
            </h4>
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <p class="text-xs text-slate-500">
                ${pageCountLabel} • ${formatPtNumber(chWords)} ${chWords === 1 ? 'palavra' : 'palavras'} • ${statusWord}
              </p>
              <button
                type="button"
                data-action="toggle-chapter-pages"
                data-chapter-id="${ch.id}"
                class="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-lg transition ${
                  isExpanded
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-slate-100 hover:bg-amber-50 text-slate-600 hover:text-amber-800'
                }"
              >
                <span>${isExpanded ? '📂 Ocultar páginas ▴' : `📁 Ver páginas (${chPages.length}) ▾`}</span>
              </button>
            </div>
          </div>

          ${pagesFolderHtml}

          <div class="pt-3 border-t border-slate-100 flex items-center gap-2 flex-wrap">
            <button data-action="select-page" data-chapter-id="${ch.id}" data-page-id="${targetPageId}" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-slate-800 text-xs font-semibold transition">
              <span>✎</span>
              <span>Abrir no Editor</span>
            </button>
            <button data-action="add-page" data-chapter-id="${ch.id}" class="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-200 text-slate-700 hover:text-amber-800 text-xs font-medium transition">
              + Nova Página
            </button>
          </div>
        </article>
      `;
    };

    let tabContent = '';
    if (activeTab === 'capitulos') {
      const missingIntroCard = !intro
        ? `<article class="rounded-2xl bg-white border border-dashed border-slate-300 p-4 flex flex-col justify-between gap-4 hover:border-amber-400 transition">
             <div class="space-y-1.5">
               <span class="inline-flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">Abertura</span>
               <h4 class="text-[15px] font-bold text-slate-800">Introdução</h4>
               <p class="text-xs text-slate-500">Ainda não criada.</p>
             </div>
             <div class="pt-3 border-t border-slate-100">
               <button data-action="create-fixed-section" data-section="introduction" class="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition">
                 + Criar Introdução
               </button>
             </div>
           </article>`
        : '';

      tabContent = isPdf
        ? `<div class="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-sm">
             <div class="flex items-center justify-between gap-2">
               <span class="text-sm font-bold text-slate-900">Arquivo PDF Vinculado</span>
               <span class="text-xs text-slate-500">${escapeHtml(formatBytes(book.pdf_size_bytes))}</span>
             </div>
             <p class="text-xs text-slate-700 truncate">${escapeHtml(book.pdf_filename || (book.pdf_url ? 'Arquivo PDF enviado' : 'Nenhum PDF enviado'))}</p>
             <div class="flex flex-wrap items-center gap-2 pt-1">
               <label class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium cursor-pointer transition">
                 ${book.pdf_url ? 'Trocar arquivo PDF' : 'Enviar arquivo PDF'}
                 <input id="input-pdf-replace" type="file" accept="application/pdf,.pdf" class="hidden" />
               </label>
               <button data-action="toggle-allow-download" class="px-3.5 py-2 rounded-xl border text-xs font-medium transition ${
                 book.allow_download
                   ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                   : 'bg-white text-slate-600 border-slate-200'
               }">
                 Download: ${book.allow_download ? 'Liberado' : 'Somente leitura'}
               </button>
             </div>
           </div>`
        : `<div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
             ${missingIntroCard}
             ${orderedSections.map(renderChapterCard).join('')}
           </div>`;
    } else {
      tabContent = `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div class="lg:col-span-8 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            ${renderReferencesPanel({ embedded: true })}
          </div>
          <aside class="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
            <div>
              <h4 class="text-sm font-bold text-slate-900">Checklist de Publicação</h4>
              <p class="text-xs text-slate-500 mt-0.5">Confira o que já está pronto antes de publicar na Biblioteca Viva.</p>
            </div>
            <ul class="space-y-2.5">
              ${checklistItems
                .map(
                  (item) => `
                    <li class="flex items-start gap-2.5 text-xs ${item.done ? 'text-slate-700' : 'text-amber-800 font-medium'}">
                      <span class="w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5 ${
                        item.done
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-300'
                      }">${item.done ? '✓' : '!'}</span>
                      <span>${escapeHtml(item.label)}</span>
                    </li>
                  `
                )
                .join('')}
            </ul>
            ${
              !isPublished
                ? `<button data-action="open-publish" class="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition">
                     Publicar Livro
                   </button>`
                : `<div class="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800 font-medium text-center">
                     Livro publicado na Biblioteca Viva ✓
                   </div>`
            }
          </aside>
        </div>
      `;
    }

    const primaryCta = resumePage
      ? `<button data-action="select-page" data-chapter-id="${resumePage.chapter_id}" data-page-id="${resumePage.id}" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm shadow-sm transition">
           <span>Continuar escrevendo</span>
           <span>→</span>
         </button>`
      : !intro
      ? `<button data-action="create-fixed-section" data-section="introduction" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm shadow-sm transition">
           <span>Continuar escrevendo</span>
           <span>→</span>
         </button>`
      : `<button data-action="quick-create-next-chapter" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm shadow-sm transition">
           <span>+ Novo Capítulo</span>
           <span>→</span>
         </button>`;

    const bookSubtitleText = (book.subtitle || '').trim();

    return `
      <div class="space-y-5">
        <section class="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-sm">
          <div class="flex flex-col md:flex-row gap-6 items-center md:items-start">
            <div class="w-[144px] sm:w-[156px] shrink-0 space-y-2.5">
              <div
                role="button"
                tabindex="0"
                data-action="open-cover-lightbox"
                data-book-id="${book.id}"
                data-book-source="studio"
                title="Clique para ampliar a capa em tela cheia"
                class="relative cursor-zoom-in group/cover"
              >
                ${renderBookCoverHtml(book, getAuthorDisplayName(book), false, { showFormatBadge: false })}
                <span class="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/75 text-white text-[10px] font-medium backdrop-blur-sm opacity-0 group-hover/cover:opacity-100 transition shadow-md">
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                  </svg>
                  <span>Ampliar</span>
                </span>
              </div>
              <button data-action="open-cover-modal" class="w-full py-1.5 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium shadow-sm transition flex items-center justify-center gap-1.5">
                <span>✎</span>
                <span>Alterar capa</span>
              </button>
            </div>

            <div class="flex-1 min-w-0 w-full space-y-4">
              <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div class="min-w-0">
                  <h2 class="text-xl sm:text-2xl font-serif font-bold text-slate-900 tracking-tight leading-snug">
                    ${escapeHtml(book.title)}
                  </h2>
                  ${
                    bookSubtitleText
                      ? `<p class="text-sm text-slate-500 mt-0.5">${escapeHtml(bookSubtitleText)}</p>`
                      : `<p class="text-xs text-slate-400 mt-0.5">${escapeHtml(book.category || 'Rascunho privado')}</p>`
                  }
                </div>

                <div class="flex items-center gap-2 shrink-0">
                  <button data-action="preview-book" class="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold border border-slate-200 transition shadow-sm">
                    ${isPdf ? 'Abrir PDF' : 'Pré-visualizar'}
                  </button>
                  ${
                    !isPublished
                      ? `<button data-action="open-publish" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition shadow-sm">
                           Publicar Livro
                         </button>`
                      : `<span class="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                           Publicado ✓
                         </span>`
                  }
                </div>
              </div>

              <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div class="rounded-xl bg-[#FFFDF7] border border-amber-200/70 px-4 py-3.5 flex flex-col justify-between">
                  <div>
                    <strong class="block text-xl sm:text-2xl font-bold text-slate-900">${finishedCount}/${chapters.length}</strong>
                    <span class="block text-xs text-slate-500 mt-0.5">Seções finalizadas</span>
                  </div>
                  <div class="mt-2.5 flex items-center gap-2">
                    <div class="flex-1 h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                      <div class="h-full rounded-full bg-amber-500 transition-all" style="width:${finishedPct}%"></div>
                    </div>
                    <span class="text-[11px] font-medium text-slate-500">${finishedPct}%</span>
                  </div>
                </div>
                <div class="rounded-xl bg-[#FFFDF7] border border-amber-200/70 px-4 py-3.5">
                  <strong class="block text-xl sm:text-2xl font-bold text-slate-900">${formatPtNumber(totalPages)}</strong>
                  <span class="block text-xs text-slate-500 mt-0.5">Páginas criadas</span>
                </div>
                <div class="rounded-xl bg-[#FFFDF7] border border-amber-200/70 px-4 py-3.5">
                  <strong class="block text-xl sm:text-2xl font-bold text-slate-900">${formatPtNumber(totalWords)}</strong>
                  <span class="block text-xs text-slate-500 mt-0.5">Palavras escritas</span>
                </div>
                <div class="rounded-xl bg-[#FFFDF7] border border-amber-200/70 px-4 py-3.5">
                  <strong class="block text-xl sm:text-2xl font-bold ${hasPendingRef ? 'text-amber-700' : 'text-slate-900'}">${formatPtNumber(refs.length)}</strong>
                  <span class="block text-xs ${hasPendingRef ? 'text-amber-700 font-medium' : 'text-slate-500'} mt-0.5">Referências</span>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div class="flex flex-wrap items-center gap-2.5">
                  ${isPdf ? '' : primaryCta}
                  ${
                    isPublished
                      ? `<button data-action="share-progress-social" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-slate-700 hover:text-amber-800 text-xs sm:text-sm font-medium transition">
                           <span>Compartilhar no Social</span>
                         </button>`
                      : `<div class="inline-flex flex-wrap items-center gap-2">
                           <button type="button" disabled class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-400 text-xs sm:text-sm font-medium cursor-not-allowed">
                             <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                               <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                             </svg>
                             <span>Compartilhar no Social</span>
                           </button>
                           <span class="text-xs text-slate-400">(Disponível após publicar)</span>
                         </div>`
                  }
                </div>

                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-action="show-edit-book"
                    class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-semibold transition shadow-sm"
                  >
                    <span>✎</span>
                    <span>Editar dados</span>
                  </button>
                  <button
                    type="button"
                    data-action="delete-book"
                    data-book-id="${book.id}"
                    class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 hover:text-rose-700 text-xs font-semibold transition shadow-sm"
                  >
                    <span>Excluir obra</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div class="border-b border-slate-200 flex items-center justify-between gap-4">
          <div class="flex items-center gap-6 overflow-x-auto">
            <button
              data-action="set-overview-tab"
              data-tab="capitulos"
              class="pb-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition ${
                activeTab === 'capitulos'
                  ? 'border-amber-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }"
            >
              Capítulos (${chapters.length})
            </button>
            <button
              data-action="set-overview-tab"
              data-tab="referencias"
              class="pb-2.5 text-sm font-semibold whitespace-nowrap border-b-2 inline-flex items-center gap-1.5 transition ${
                activeTab === 'referencias'
                  ? 'border-amber-600 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }"
            >
              <span>Referências</span>
              ${hasPendingRef ? '<span class="w-2 h-2 rounded-full bg-amber-500 inline-block" title="Pendência obrigatória"></span>' : ''}
            </button>
          </div>

          ${
            !isPdf
              ? `<button data-action="quick-create-next-chapter" class="pb-2 text-xs sm:text-sm font-semibold text-slate-700 hover:text-amber-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition">
                   <span>+</span>
                   <span>Novo Capítulo</span>
                 </button>`
              : ''
          }
        </div>

        <div>
          ${tabContent}
        </div>
      </div>
      ${renderCoverCropModal()}
    `;
  }

  function renderEditBookPanel() {
    const book = state.activeBook;
    return `
      <form id="form-edit-book" class="space-y-4 max-w-xl">
        <div class="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 class="text-lg font-bold text-slate-900">Editar Dados do Livro</h3>
          <button type="button" data-action="show-overview" class="text-xs text-slate-400 hover:text-slate-900">Voltar</button>
        </div>
        <div>
          <label class="block text-xs text-slate-600 mb-1">Título *</label>
          <input name="title" required value="${escapeHtml(book.title)}" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900" />
        </div>
        <div>
          <label class="block text-xs text-slate-600 mb-1">Subtítulo</label>
          <input name="subtitle" value="${escapeHtml(book.subtitle || '')}" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900" />
        </div>
        <div>
          <label class="block text-xs text-slate-600 mb-1">Formato (Tamanho) do Livro</label>
          <select name="book_format" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900">
            ${BOOK_FORMATS.map(
              (fmt) =>
                `<option value="${escapeHtml(fmt.key)}" ${(book.book_format || 'leitura_14x21') === fmt.key ? 'selected' : ''}>${escapeHtml(fmt.label)} — ${escapeHtml(fmt.size)} (${escapeHtml(fmt.linesRange)} · ~${fmt.targetWords} pal./pág)</option>`
            ).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs text-slate-600 mb-1">Sinopse</label>
          <textarea name="synopsis" rows="4" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900">${escapeHtml(book.synopsis || '')}</textarea>
        </div>
        <div class="flex gap-2">
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm transition">Salvar Alterações</button>
          <button type="button" data-action="show-overview" class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm transition">Cancelar</button>
        </div>
      </form>
    `;
  }

  function renderPageEditorPanel() {
    const ch = getActiveChapter();
    const pg = getActivePage();
    if (!ch || !pg) return renderStudioOverviewPanel();

    const pageIndex = ch.pages.findIndex((p) => p.id === pg.id);
    const hasPrev = pageIndex > 0;
    const hasNext = pageIndex >= 0 && pageIndex < ch.pages.length - 1;
    const hasText = state.editorContent.trim().length > 0;

    return `
      <div class="flex flex-col h-full flex-1 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
          <div class="flex items-start gap-2.5">
            <button data-action="show-overview" class="mt-0.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-semibold shrink-0 transition">
              ← Voltar à Mesa
            </button>
            <div>
              <span class="text-xs uppercase tracking-wider text-amber-700 font-semibold">${escapeHtml(sectionBadge(ch))} • Página ${pg.page_number} de ${ch.pages.length}</span>
              <h3 class="text-lg font-bold text-slate-900">${escapeHtml(ch.title)}</h3>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span id="editor-save-status" class="text-xs px-2.5 py-1 rounded-full ${
              state.isDirty
                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }">
              ${state.isDirty ? 'Alterações não salvas' : 'Salvo na nuvem ✓'}
            </span>
            <button
              data-action="toggle-chapter-finished"
              data-chapter-id="${ch.id}"
              class="px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                ch.is_finished
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-400/40 hover:bg-emerald-100'
                  : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200'
              }"
            >
              ${ch.is_finished ? 'Concluído ✓ (Reabrir)' : `Finalizar ${sectionBadge(ch)} ✓`}
            </button>
          </div>
        </div>

        <!-- Barra de ferramentas editoriais (Fórmulas, Diagramas Mermaid e Markdown) -->
        <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
          <div class="flex flex-wrap items-center gap-1.5">
            ${Object.entries(EDITORIAL_SNIPPETS)
              .map(
                ([key, item]) => `
                  <button
                    type="button"
                    data-action="insert-snippet"
                    data-snippet="${key}"
                    title="Inserir ${escapeHtml(item.label)}"
                    class="px-2.5 py-1 rounded-lg text-xs font-medium bg-white hover:bg-amber-50 text-slate-700 hover:text-amber-800 border border-slate-200 hover:border-amber-300 transition"
                  >
                    ${escapeHtml(item.label)}
                  </button>
                `
              )
              .join('')}
          </div>

          <div class="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70">
            ${[
              { id: 'write', label: 'Escrever' },
              { id: 'split', label: 'Dividido' },
              { id: 'preview', label: 'Visualizar' },
            ]
              .map(
                (m) => `
                  <button
                    type="button"
                    data-action="set-editor-mode"
                    data-mode="${m.id}"
                    class="px-2.5 py-1 rounded-md text-xs font-medium transition ${
                      state.editorMode === m.id
                        ? 'bg-white text-slate-900 shadow-sm font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }"
                  >
                    ${m.label}
                  </button>
                `
              )
              .join('')}
          </div>
        </div>

        ${(() => {
          const sheet = getBookSheetLayout(state.activeBook?.book_format);
          return `
            <div class="${state.editorMode === 'split' ? 'grid grid-cols-1 lg:grid-cols-2 gap-4' : 'block'} flex-1 rounded-2xl bg-[#ECE9E2] p-4 sm:p-6 overflow-y-auto">
              ${
                state.editorMode !== 'preview'
                  ? `<div class="mx-auto w-full flex flex-col" style="max-width:${sheet.sheetMaxW};">
                       <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-center mb-2">
                         Folha ${escapeHtml(sheet.fmt.label)} · ${escapeHtml(sheet.fmt.size)} · máx. ${sheet.fmt.targetLines} linhas
                       </div>
                       <div class="w-full bg-[#FFFEFA] border border-[#DDD6C5] rounded-[4px] shadow-[0_10px_28px_rgba(15,23,42,0.09)] ${sheet.padClass} flex flex-col" style="min-height:${sheet.minH};">
                         <textarea
                           id="page-editor-textarea"
                           rows="24"
                           placeholder="Escreva aqui o conteúdo desta página... Aceita Markdown, fórmulas ($E=mc^2$ ou $$...$$) e diagramas (\`\`\`mermaid)."
                           class="w-full flex-1 bg-transparent border-0 text-[14.5px] font-serif leading-[1.6] text-slate-800 placeholder-slate-400 focus:outline-none resize-none"
                           style="min-height:calc(${sheet.minH} - 96px);"
                         >${escapeHtml(state.editorContent)}</textarea>
                       </div>
                     </div>`
                  : ''
              }
              ${
                state.editorMode !== 'write'
                  ? `<div class="mx-auto w-full flex flex-col" style="max-width:${sheet.sheetMaxW};">
                       <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-center mb-2">
                         Pré-visualização · ${escapeHtml(sheet.fmt.label)} (${escapeHtml(sheet.fmt.size)})
                       </div>
                       <div
                         id="page-editor-live-preview"
                         class="w-full bg-[#FFFEFA] border border-[#DDD6C5] rounded-[4px] shadow-[0_10px_28px_rgba(15,23,42,0.09)] ${sheet.padClass} elolume-rich-prose font-serif text-[14.5px] leading-[1.6] text-slate-800"
                         style="min-height:${sheet.minH};"
                       >${renderEditorialHtml(state.editorContent)}</div>
                     </div>`
                  : ''
              }
            </div>
          `;
        })()}

        <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
          <div class="flex items-center gap-2">
            ${
              hasPrev
                ? `<button data-action="prev-page" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium transition">
                     ← Página anterior
                   </button>`
                : ''
            }
            <span id="editor-page-meter" class="inline-flex items-center">${renderPageMeterInnerHtml(state.editorContent, state.activeBook?.book_format)}</span>
            ${
              ch.pages.length > 1
                ? `<button data-action="delete-page" data-page-id="${pg.id}" class="text-xs text-rose-400 hover:text-rose-600 ml-2">Excluir página</button>`
                : ''
            }
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button data-action="save-page" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-200 text-xs font-medium transition">
              Salvar Página
            </button>

            ${
              hasNext
                ? `<button id="btn-next-or-create-page" data-mode="next" data-action="next-page" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition">
                     Próxima página →
                   </button>`
                : `<button id="btn-next-or-create-page" data-mode="create" data-action="save-and-create-next-page" ${
                    hasText ? '' : 'disabled'
                  } class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition ${
                    hasText ? '' : 'opacity-45 cursor-not-allowed'
                  }">
                     Criar próxima página →
                   </button>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderReferencesPanel({ embedded = false } = {}) {
    const book = state.activeBook;
    const refs = state.structure.references;
    const isRequired = book.source_type !== 'pdf' && Boolean(book.requires_endorsement);

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div class="flex items-start gap-2.5">
            ${
              embedded
                ? ''
                : `<button data-action="show-overview" class="mt-0.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-semibold shrink-0 transition">
                     ← Voltar à Mesa
                   </button>`
            }
            <div>
              <h3 class="${embedded ? 'text-sm font-bold' : 'text-lg font-bold'} text-slate-900">Referências / Bibliografia</h3>
              <p class="text-xs text-slate-500">Adicione fontes e links clicáveis para que leitores e especialistas possam conferir sua pesquisa.</p>
            </div>
          </div>
          <span class="text-xs px-2.5 py-1 rounded-full ${
            isRequired ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-slate-100 text-slate-600'
          }">
            ${isRequired ? 'Obrigatória para publicar' : 'Opcional neste formato'}
          </span>
        </div>

        <form id="form-add-reference" class="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
          <div>
            <label class="block text-xs text-slate-600 mb-1">Nome / Título da Fonte *</label>
            <input name="ref_title" required placeholder="Ex.: Tanenbaum — Organização Estruturada de Computadores" class="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs text-slate-600 mb-1">Link da Fonte (URL, opcional)</label>
              <input name="ref_url" placeholder="https://..." class="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500" />
            </div>
            <div>
              <label class="block text-xs text-slate-600 mb-1">Observação / Ano / Edição (opcional)</label>
              <input name="ref_notes" placeholder="Ex.: 6ª edição, Cap. 3 (2013)" class="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500" />
            </div>
          </div>
          <button type="submit" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition">
            + Adicionar Referência
          </button>
        </form>

        <div class="space-y-2.5">
          ${
            refs.length === 0
              ? `<p class="text-xs text-slate-400 text-center py-6 bg-slate-50/40 rounded-xl border border-slate-200">Nenhuma referência adicionada ainda.</p>`
              : refs
                  .map((ref, idx) => {
                    const link = safeUrl(ref.url);
                    return `
                      <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3">
                        <div class="min-w-0 space-y-1">
                          <div class="text-sm text-slate-900 font-medium">
                            <span class="text-amber-700 mr-1">${idx + 1}.</span>
                            ${
                              link
                                ? `<a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer" class="text-amber-700 hover:text-amber-800 underline underline-offset-4">${escapeHtml(ref.title)} ↗</a>`
                                : escapeHtml(ref.title)
                            }
                          </div>
                          ${ref.notes ? `<p class="text-xs text-slate-400">${escapeHtml(ref.notes)}</p>` : ''}
                          ${link ? `<p class="text-[11px] text-slate-500 truncate">${escapeHtml(link)}</p>` : ''}
                        </div>
                        <button data-action="delete-reference" data-ref-id="${ref.id}" class="text-xs text-rose-400 hover:text-rose-600 shrink-0">Excluir</button>
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>
      </div>
    `;
  }

  function renderTermsModal() {
    if (!state.showTermsModal || !state.activeBook) return '';
    const isPdf = state.activeBook.source_type === 'pdf';
    return `
      <div class="fixed inset-0 z-50 bg-white/45 backdrop-blur-sm flex items-center justify-center p-4">
        <form id="form-publish-terms" class="w-full max-w-lg rounded-2xl bg-white border border-amber-300 p-6 space-y-4 shadow-2xl">
          <div>
            <span class="text-xs uppercase tracking-wider text-amber-700 font-semibold">Termo Editorial EloLume (v1.0)</span>
            <h3 class="text-xl font-bold text-slate-900 mt-1">Confirmar Publicação</h3>
            <p class="text-xs text-slate-400 mt-1">Antes de publicar <strong>${escapeHtml(state.activeBook.title)}</strong> na Biblioteca Viva, confirme os compromissos abaixo:</p>
          </div>

          <div class="space-y-3 text-xs text-slate-800">
            <label class="flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" required class="mt-0.5 accent-amber-600" />
              <span>${
                isPdf
                  ? 'Declaro que possuo os direitos autorais, licença válida ou que o PDF enviado é obra em Domínio Público / Creative Commons.'
                  : 'Declaro que esta obra é original, de minha autoria e livre de plágio.'
              }</span>
            </label>
            <label class="flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" required class="mt-0.5 accent-amber-600" />
              <span>Comprometo-me a citar fontes confiáveis sempre que apresentar fatos técnicos, científicos ou dados de terceiros.</span>
            </label>
            <label class="flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" required class="mt-0.5 accent-amber-600" />
              <span>Assumo responsabilidade integral pelo conteúdo publicado e compreendo que obras técnicas entram como <strong>Publicação Independente (Não Revisada por Pares)</strong> até conquistarem os endossos de especialistas verificados.</span>
            </label>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2">
            <button type="button" data-action="close-terms" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium">Cancelar</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs">Assinar Termos e Publicar</button>
          </div>
        </form>
      </div>
    `;
  }


  function renderAuthorActivationModal() {
    if (!state.showAuthorActivationModal) return '';
    const p = state.profile || {};
    const defaultName = p.full_name || state.user?.user_metadata?.full_name || '';
    const defaultCpf = formatCpfMask(p.author_cpf || '');
    const isTechTrack = state.authorModalTrack === 'tecnico';
    const studyStatus = state.authorModalStudyStatus || p.author_study_status || 'cursando';
    const hasExistingDoc = Boolean(p.author_document_url);

    return `
      <div class="fixed inset-0 z-50 bg-white/45 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
        <form id="form-activate-author" class="w-full max-w-xl rounded-2xl bg-white border border-amber-300 p-6 space-y-4 shadow-2xl my-auto">
          <div>
            <span class="text-xs uppercase tracking-wider text-amber-700 font-semibold">Quero Publicar • Verificação de Autor</span>
            <h3 class="text-xl font-bold text-slate-900 mt-1">${state.isAuthorActivated ? 'Editar Perfil de Autor' : 'Ativar Perfil de Autor'}</h3>
            <p class="text-xs text-slate-400 mt-1">Preencha sua verificação uma única vez. Depois, seus dados ficam salvos no seu perfil e não precisam ser preenchidos novamente ao criar livros.</p>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <button type="button" data-action="set-author-track" data-track="tecnico" class="p-3 rounded-xl border text-left transition ${
              isTechTrack ? 'border-amber-500 bg-amber-50 text-slate-900' : 'border-slate-200 bg-slate-50 text-slate-400 hover:text-slate-900'
            }">
              <strong class="block text-xs">Autor Técnico / Acadêmico</strong>
              <span class="text-[11px] opacity-80">Engenharia, Ciência, Saúde, Direito, Teologia...</span>
            </button>
            <button type="button" data-action="set-author-track" data-track="livre" class="p-3 rounded-xl border text-left transition ${
              !isTechTrack ? 'border-amber-500 bg-amber-50 text-slate-900' : 'border-slate-200 bg-slate-50 text-slate-400 hover:text-slate-900'
            }">
              <strong class="block text-xs">Autor Livre</strong>
              <span class="text-[11px] opacity-80">Literatura, Ficção, Biografia, Ensaios</span>
            </button>
          </div>

          <div class="space-y-3">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs text-slate-600 mb-1">Nome de Autor *</label>
                <input name="author_name" required value="${escapeHtml(defaultName)}" placeholder="Seu nome completo como autor" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900" />
              </div>
              <div>
                <label class="block text-xs text-slate-600 mb-1">CPF * (validado automaticamente)</label>
                <input name="author_cpf" id="author-modal-cpf" required maxlength="14" inputmode="numeric" value="${escapeHtml(defaultCpf)}" placeholder="000.000.000-00" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900" />
              </div>
            </div>

            <div>
              <label class="block text-xs text-slate-600 mb-1">Área principal *</label>
              <select name="author_area" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900">
                ${ALL_CATEGORIES.map(
                  (cat) => `<option value="${escapeHtml(cat)}" ${p.author_area === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`
                ).join('')}
              </select>
            </div>

            ${
              isTechTrack
                ? `<div class="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 space-y-3">
                     <p class="text-[11px] text-amber-900">Informe sua formação e envie um comprovante de vínculo (foto ou PDF). O arquivo fica privado para conferência da EloLume.</p>
                     <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                       <div>
                         <label class="block text-xs text-slate-600 mb-1">Situação *</label>
                         <select name="author_study_status" id="author-modal-study-status" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900">
                           <option value="cursando" ${studyStatus === 'cursando' ? 'selected' : ''}>Em andamento (Cursando)</option>
                           <option value="formado" ${studyStatus === 'formado' ? 'selected' : ''}>Formado (Concluído)</option>
                         </select>
                       </div>
                       <div>
                         <label class="block text-xs text-slate-600 mb-1">${studyStatus === 'cursando' ? 'Nível em andamento *' : 'Titulação *'}</label>
                         <select name="author_qualification" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900">
                           ${
                             studyStatus === 'cursando'
                               ? ['Graduação', 'Pós-graduação / Especialização', 'Mestrado', 'Doutorado']
                                   .map((opt) => `<option value="${opt}" ${p.author_qualification === opt ? 'selected' : ''}>${opt}</option>`)
                                   .join('')
                               : ['Graduado', 'Especialista (Pós-graduado)', 'Mestre', 'Doutor (PhD)', 'Professor Universitário']
                                   .map((opt) => `<option value="${opt}" ${p.author_qualification === opt ? 'selected' : ''}>${opt}</option>`)
                                   .join('')
                           }
                         </select>
                       </div>
                     </div>

                     <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                       <div>
                         <label class="block text-xs text-slate-600 mb-1">${studyStatus === 'cursando' ? 'Curso *' : 'Curso / Especialização *'}</label>
                         <input name="author_course" required value="${escapeHtml(p.author_course || '')}" placeholder="Ex.: Engenharia da Computação" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900" />
                       </div>
                       <div>
                         <label class="block text-xs text-slate-600 mb-1">Instituição *</label>
                         <input name="author_institution" required value="${escapeHtml(p.author_institution || '')}" placeholder="Ex.: Universidade São Judas Tadeu" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900" />
                       </div>
                     </div>

                     ${
                       studyStatus === 'cursando'
                         ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label class="block text-xs text-slate-600 mb-1">Período / Semestre *</label>
                                <input name="author_semester" required value="${escapeHtml(p.author_semester || '')}" placeholder="Ex.: 7º semestre" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900" />
                              </div>
                              <div>
                                <label class="block text-xs text-slate-600 mb-1">RA / Matrícula Estudantil *</label>
                                <input name="author_registry" required value="${escapeHtml(p.author_registry || '')}" placeholder="Ex.: 822123456" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900" />
                              </div>
                            </div>`
                         : `<div>
                              <label class="block text-xs text-slate-600 mb-1">Registro Profissional / Diploma / Lattes *</label>
                              <input name="author_registry" required value="${escapeHtml(p.author_registry || '')}" placeholder="Ex.: CREA-SP 123456, CRM, OAB ou Lattes" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-900" />
                            </div>`
                     }

                     <div>
                       <label class="block text-xs text-slate-600 mb-1">
                         ${
                           studyStatus === 'cursando'
                             ? 'Comprovante de matrícula ou carteirinha (Foto ou PDF)'
                             : 'Comprovante de diploma ou registro profissional (Foto ou PDF)'
                         } ${hasExistingDoc ? '(opcional atualizar)' : '*'}
                       </label>
                       <input name="author_document" type="file" accept=".pdf,image/jpeg,image/png,image/webp" ${hasExistingDoc ? '' : 'required'} class="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-amber-600 file:text-white file:font-semibold hover:file:bg-amber-700" />
                       ${
                         hasExistingDoc
                           ? `<p class="text-[11px] text-emerald-700 mt-1">✓ Comprovante já enviado com segurança. Envie outro arquivo apenas se quiser substituir.</p>`
                           : `<p class="text-[11px] text-slate-400 mt-1">Formatos aceitos: PDF, JPG, PNG ou WEBP (máx. 10 MB).</p>`
                       }
                     </div>
                   </div>`
                : `<div class="rounded-xl bg-emerald-950/35 border border-emerald-400/25 p-3 text-xs text-emerald-100">
                     Perfil Livre: exige apenas seu nome, CPF válido e aceite dos Termos do Autor. Você pode atualizar para Perfil Técnico depois quando quiser.
                   </div>`
            }

            <label class="flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer pt-1">
              <input type="checkbox" required ${state.isAuthorActivated ? 'checked' : ''} class="mt-0.5 accent-amber-600" />
              <span>Aceito os Termos do Autor EloLume (originalidade, veracidade das informações e respeito a direitos autorais).</span>
            </label>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2">
            <button type="button" data-action="close-author-modal" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium">Cancelar</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs">${
              state.isAuthorActivated ? 'Salvar Alterações' : 'Confirmar e Abrir Estúdio'
            }</button>
          </div>
        </form>
      </div>
    `;
  }

  function renderFullscreenEditor() {
    const book = state.activeBook;
    const ch = getActiveChapter();
    const pg = getActivePage();
    if (!ch || !pg) {
      state.studioView = 'overview';
      return renderActiveStudioBook();
    }

    const allOrderedChapters = state.structure?.chapters || [];
    const globalPageMap = new Map();
    let globalCounter = 0;
    for (const item of allOrderedChapters) {
      for (const p of (item.pages || [])) {
        globalCounter += 1;
        globalPageMap.set(p.id, globalCounter);
      }
    }
    const totalBookPages = Math.max(globalCounter, 1);
    const globalPageNumber = globalPageMap.get(pg.id) || pg.page_number;

    const totalPagesInCh = ch.pages.length;
    const pageIndex = ch.pages.findIndex((p) => p.id === pg.id);
    const hasPrev = pageIndex > 0;
    const hasNext = pageIndex >= 0 && pageIndex < ch.pages.length - 1;
    const hasText = String(state.editorContent || '').trim().length > 0;
    const sectionLabel = sectionBadge(ch);
    const isIntroOrSpecial =
      ch.section_type === 'introduction' ||
      ch.section_type === 'preface' ||
      ch.section_type === 'dedication' ||
      ch.section_type === 'conclusion';
    const sectionUpperLabel = isIntroOrSpecial
      ? sectionLabel.toUpperCase()
      : `CAPÍTULO ${ch.chapter_number}`;
    const displaySectionTitle =
      ch.title && ch.title.trim() ? ch.title.trim() : sectionLabel;

    const saveText = state.saving
      ? 'Salvando...'
      : state.isDirty
      ? 'Não salvo'
      : 'Salvo ✓';
    const saveCls =
      state.saving || state.isDirty ? 'text-amber-700' : 'text-emerald-700';

    const compactToolbar = [
      { key: 'formula_block', label: 'Σ Fórmula' },
      { key: 'formula_inline', label: 'x Inline' },
      { key: 'diagram', label: '◆ Diagrama' },
      { key: 'table', label: '⊞ Tabela' },
      { key: 'image', label: '🖼 Imagem' },
      { key: 'code', label: '</> Código' },
      { key: 'quote', label: '" Citação' },
      { key: 'heading', label: 'H2' },
      { key: 'bold', label: 'B' },
    ];

    const footerPagesHtml = (ch.pages || [])
      .map(
        (p) => `
          <button
            type="button"
            data-action="footer-select-page"
            data-chapter-id="${ch.id}"
            data-page-id="${p.id}"
            class="w-full text-left px-3 py-1.5 rounded-lg text-xs flex items-center justify-between gap-3 transition ${
              p.id === pg.id
                ? 'bg-amber-100 text-amber-900 font-semibold'
                : 'text-slate-700 hover:bg-slate-100'
            }"
          >
            <span>Página ${globalPageMap.get(p.id) || p.page_number}</span>
            <span class="text-[10px] text-slate-400">${countWords(p.content)} pal.</span>
          </button>
        `
      )
      .join('');

    const splitPct = Math.min(75, Math.max(25, Number(state.editorSplitPct) || 50));
    const outerCls = state.editorFullscreen
      ? 'fixed inset-0 z-50 bg-white flex flex-col w-screen h-[100dvh] max-h-[100dvh] min-h-0 overflow-hidden'
      : 'flex flex-col w-full h-full max-h-[100dvh] min-h-0 bg-white overflow-hidden';

    const previewHeaderHtml = `
      <div class="text-center pb-4">
        <span class="block text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400/90">${escapeHtml(sectionUpperLabel)}</span>
      </div>`;

    return `
      <div id="elolume-fullscreen-editor" class="${outerCls}">
        <!-- BARRA 1: Topo único pergaminho (~48px) -->
        <header class="h-12 shrink-0 px-3 sm:px-4 flex items-center justify-between gap-3 border-b border-[#FDE68A] bg-[#FFFDF7] relative z-30">
          <div class="flex items-center gap-2 min-w-0">
            <button
              type="button"
              data-action="show-overview"
              title="Voltar para o Estúdio do Autor"
              aria-label="Voltar para o Estúdio do Autor"
              class="w-8 h-8 rounded-lg bg-white hover:bg-amber-50 text-slate-700 border border-amber-200/80 flex items-center justify-center text-sm font-semibold shrink-0 transition"
            >
              ←
            </button>
            <span class="px-2.5 py-1 rounded-full bg-[#FEF3C7] border border-amber-200/80 text-amber-900 text-xs font-semibold shrink-0 select-none">
              Mesa do Autor
            </span>
            <button
              type="button"
              data-action="edit-book-title-inline"
              title="Editar título do livro"
              class="inline-flex items-center gap-1.5 min-w-0 group text-left px-1.5 py-1 rounded-lg hover:bg-amber-100/60 transition"
            >
              <span class="text-xs sm:text-sm font-bold text-slate-900 whitespace-nowrap">${escapeHtml(book.title)}</span>
              <span class="text-slate-400 group-hover:text-amber-700 text-xs shrink-0">✎</span>
            </button>
          </div>

          <div class="flex-1 flex items-center justify-end gap-2 min-w-0">
            <button
              type="button"
              data-action="rename-chapter"
              data-chapter-id="${ch.id}"
              title="Editar título da seção/capítulo"
              class="hidden md:inline-flex items-center gap-1.5 min-w-0 group text-right px-1.5 py-1 rounded-lg hover:bg-amber-100/60 transition"
            >
              <span class="text-xs sm:text-[13px] font-medium text-slate-800 whitespace-normal leading-tight">${escapeHtml(displaySectionTitle)}</span>
              <span class="text-slate-400 group-hover:text-amber-700 text-xs shrink-0">✎</span>
            </button>
            <button
              type="button"
              data-action="toggle-chapter-finished"
              data-chapter-id="${ch.id}"
              class="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold border transition shrink-0 ${
                ch.is_finished
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
              }"
            >
              ${ch.is_finished ? 'Concluído ✓' : `Finalizar ${escapeHtml(sectionLabel)}`}
            </button>
            <button
              type="button"
              data-action="toggle-editor-fullscreen"
              title="${state.editorFullscreen ? 'Sair da tela cheia (Esc)' : 'Tela cheia'}"
              aria-label="${state.editorFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}"
              class="w-8 h-8 rounded-lg bg-white hover:bg-amber-50 text-slate-700 border border-slate-200 flex items-center justify-center text-sm shrink-0 transition"
            >
              ${state.editorFullscreen ? '✕' : '⛶'}
            </button>
          </div>
        </header>

        <!-- BARRA 2: Ferramentas fina (~40px) -->
        <div class="h-10 shrink-0 px-3 sm:px-4 flex flex-nowrap items-center justify-between gap-2 border-b border-slate-200 bg-white overflow-x-auto">
          <div class="flex items-center gap-1 shrink-0">
            ${compactToolbar
              .map(
                (t) => `
                  <button
                    type="button"
                    data-action="insert-snippet"
                    data-snippet="${t.key}"
                    class="px-2.5 py-1 rounded-md text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition whitespace-nowrap"
                  >
                    ${escapeHtml(t.label)}
                  </button>
                `
              )
              .join('')}
          </div>

          <div class="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200/80 shrink-0">
            ${[
              { id: 'write', label: 'Escrever' },
              { id: 'split', label: 'Dividido' },
              { id: 'preview', label: 'Visualizar' },
            ]
              .map(
                (m) => `
                  <button
                    type="button"
                    data-action="set-editor-mode"
                    data-mode="${m.id}"
                    class="px-2.5 py-1 rounded-md text-xs font-medium transition ${
                      state.editorMode === m.id
                        ? 'bg-white text-slate-900 shadow-sm font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }"
                  >
                    ${m.label}
                  </button>
                `
              )
              .join('')}
          </div>
        </div>

        <!-- ÁREA DIVIDIDA COM FOLHA FÍSICA CENTRALIZADA -->
        ${(() => {
          const sheet = getBookSheetLayout(state.activeBook?.book_format);
          return `
            <div id="editor-split-container" class="flex-1 min-h-0 flex w-full overflow-hidden bg-[#ECE9E2]">
              ${
                state.editorMode !== 'preview'
                  ? `<div
                       id="editor-pane-left"
                       style="${state.editorMode === 'split' ? `width:${splitPct}%;` : 'width:100%;'}"
                       class="h-full min-h-0 min-w-0 overflow-y-auto bg-[#ECE9E2] px-4 sm:px-6 py-6 flex flex-col items-center"
                     >
                       <input id="input-editor-image-upload" type="file" accept="image/*" class="hidden" />
                       <div class="w-full flex flex-col items-center" style="max-width:${sheet.sheetMaxW};">
                         <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2 select-none">
                           Folha ${escapeHtml(sheet.fmt.label)} · ${escapeHtml(sheet.fmt.size)} · máx. ${sheet.fmt.targetLines} linhas
                         </div>
                         <div
                           class="w-full bg-[#FFFEFA] border border-[#DDD6C5] rounded-[4px] shadow-[0_10px_28px_rgba(15,23,42,0.09)] ${sheet.padClass} flex flex-col"
                           style="min-height:${sheet.minH};"
                         >
                           <textarea
                             id="page-editor-textarea"
                             placeholder="Escreva aqui o texto desta página... (aceita Markdown, fórmulas $E=mc^2$ ou $$...$$ e diagramas)"
                             class="w-full flex-1 resize-none border-0 bg-transparent text-[14.5px] font-serif leading-[1.6] text-slate-800 placeholder-slate-400 focus:outline-none"
                             style="min-height:calc(${sheet.minH} - 96px);"
                           >${escapeHtml(state.editorContent)}</textarea>
                           <div class="pt-6 mt-auto border-t border-[#F1ECE0] text-center text-xs font-serif text-slate-400 select-none">
                             ${globalPageNumber}
                           </div>
                         </div>
                       </div>
                     </div>`
                  : ''
              }

              ${
                state.editorMode === 'split'
                  ? `<div
                       id="editor-split-divider"
                       title="Arraste para redimensionar"
                       class="w-1.5 shrink-0 bg-[#DCD6C8] hover:bg-amber-400 active:bg-amber-500 cursor-col-resize relative transition-colors select-none"
                     ></div>`
                  : ''
              }

              ${
                state.editorMode !== 'write'
                  ? `<div
                       id="editor-pane-right"
                       style="${state.editorMode === 'split' ? `width:${100 - splitPct}%;` : 'width:100%;'}"
                       class="h-full min-h-0 min-w-0 overflow-y-auto bg-[#ECE9E2] px-4 sm:px-6 py-6 flex flex-col items-center"
                     >
                       <div class="w-full flex flex-col items-center" style="max-width:${sheet.sheetMaxW};">
                         <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2 select-none">
                           Pré-visualização · ${escapeHtml(sheet.fmt.label)} (${escapeHtml(sheet.fmt.size)})
                         </div>
                         <div
                           class="w-full bg-[#FFFEFA] border border-[#DDD6C5] rounded-[4px] shadow-[0_10px_28px_rgba(15,23,42,0.09)] ${sheet.padClass} flex flex-col"
                           style="min-height:${sheet.minH};"
                         >
                           ${previewHeaderHtml}
                           <div
                             id="page-editor-live-preview"
                             class="flex-1 elolume-rich-prose font-serif text-[14.5px] leading-[1.6] text-slate-800"
                           >${renderEditorialHtml(state.editorContent)}</div>
                           <div class="pt-6 mt-auto border-t border-[#F1ECE0] text-center text-xs font-serif text-slate-400 select-none">
                             ${globalPageNumber}
                           </div>
                         </div>
                       </div>
                     </div>`
                  : ''
              }
            </div>
          `;
        })()}

        <!-- BARRA 3: Rodapé fixo sempre visível (~44px) -->
        <footer class="h-11 shrink-0 px-3 sm:px-4 flex items-center justify-between gap-3 border-t border-[#FDE68A] bg-[#FFFDF7] relative z-30">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="relative shrink-0">
              <button
                type="button"
                data-action="toggle-editor-page-menu"
                class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-amber-100/70 text-xs font-semibold text-slate-800 transition whitespace-nowrap"
              >
                <span>Pág. ${globalPageNumber} de ${totalBookPages}</span>
                <span class="text-[10px] text-slate-500">▾</span>
              </button>
              ${
                state.editorPageMenuOpen
                  ? `<div class="absolute left-0 bottom-full mb-1.5 w-52 max-h-60 overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl p-2 z-50 space-y-0.5">
                       <div class="px-2 pb-1 mb-1 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                         Ir para página
                       </div>
                       ${footerPagesHtml}
                     </div>`
                  : ''
              }
            </div>
            <span class="text-slate-300 select-none hidden sm:inline">•</span>
            <span id="editor-page-meter" class="inline-flex items-center">${renderPageMeterInnerHtml(state.editorContent, state.activeBook?.book_format)}</span>
            <span class="text-slate-300 select-none hidden sm:inline">•</span>
            <span id="editor-save-status" class="text-xs font-medium ${saveCls} whitespace-nowrap">${saveText}</span>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-action="prev-page"
              ${hasPrev ? '' : 'disabled'}
              class="px-3 py-1.5 rounded-lg border text-xs font-medium transition ${
                hasPrev
                  ? 'bg-white hover:bg-amber-50 border-slate-200 text-slate-800'
                  : 'bg-white/60 border-slate-200/70 text-slate-300 cursor-not-allowed'
              }"
            >
              ← Página anterior
            </button>
            ${
              hasNext
                ? `<button id="btn-next-or-create-page" type="button" data-mode="next" data-action="next-page" class="px-3.5 py-1.5 rounded-lg bg-[#FEF3C7] hover:bg-amber-200/90 border border-amber-300 text-amber-900 font-semibold text-xs transition">
                     Próxima página →
                   </button>`
                : `<button id="btn-next-or-create-page" type="button" data-mode="create" data-action="save-and-create-next-page" ${
                    hasText ? '' : 'disabled'
                  } class="px-3.5 py-1.5 rounded-lg bg-[#FEF3C7] hover:bg-amber-200/90 border border-amber-300 text-amber-900 font-semibold text-xs transition ${
                    hasText ? '' : 'opacity-45 cursor-not-allowed'
                  }">
                     Criar próxima página →
                   </button>`
            }
          </div>
        </footer>
      </div>
      ${renderTermsModal()}
    `;
  }

  function renderUnifiedStudioTopBar() {
    const book = state.activeBook;
    const totalBooks = state.myBooks.length;
    const filteredBooks = state.myBooks.filter((b) => {
      if (state.studioFilter === 'published') return b.status === 'published';
      if (state.studioFilter === 'drafts') return b.status !== 'published';
      return true;
    });

    const p = state.profile || {};
    const displayName = p.full_name || state.user?.user_metadata?.full_name || state.user?.email || 'Autor';
    const initials = displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'AU';
    const avatarUrl = p.avatar_url || state.user?.user_metadata?.avatar_url || '';

    return `
      <header class="w-full shrink-0 bg-[#FFFDF7] border-b border-[#FDE68A] px-3 sm:px-5 h-14 flex items-center justify-between gap-2 relative z-30">
        <!-- Esquerda: ☰, ← Biblioteca Viva e Estúdio do Autor -->
        <div class="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            data-action="toggle-drawer"
            aria-label="Abrir menu EloLume"
            title="Menu EloLume"
            class="w-9 h-9 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-amber-100/70 flex items-center justify-center shrink-0 transition"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>

          <div class="min-w-0 leading-tight">
            <button
              type="button"
              data-action="switch-tab"
              data-tab="biblioteca"
              class="block text-[11px] font-medium text-slate-500 hover:text-amber-700 transition truncate"
            >
              ← Biblioteca Viva
            </button>
            <h1 class="text-sm sm:text-base font-serif font-bold text-slate-900 truncate">
              Estúdio do Autor
            </h1>
          </div>
        </div>

        <!-- Centro: Minhas Obras (X) ▾, ⋯ e + Nova obra -->
        <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div class="relative">
            <div class="inline-flex items-center rounded-xl bg-amber-50/90 border border-amber-200/90 shadow-sm">
              <button
                type="button"
                data-action="toggle-studio-books-menu"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:text-amber-900 transition"
              >
                <svg class="w-3.5 h-3.5 text-slate-600" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h12A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h12a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25H6A2.25 2.25 0 013.75 18v-2.25z" />
                </svg>
                <span>Minhas Obras (${totalBooks})</span>
                <span class="text-[10px] text-slate-500">▾</span>
              </button>

              ${
                book
                  ? `<button
                       type="button"
                       data-action="toggle-studio-actions-menu"
                       title="Ações da obra ativa"
                       aria-label="Ações da obra ativa"
                       class="px-2 py-1.5 border-l border-amber-200/80 text-slate-600 hover:text-slate-900 hover:bg-amber-100/70 rounded-r-xl text-xs font-bold transition"
                     >
                       ⋯
                     </button>`
                  : ''
              }
            </div>

            ${
              state.studioBooksMenuOpen
                ? `<div class="absolute left-0 sm:left-1/2 sm:-translate-x-1/2 top-full mt-2 w-80 max-w-[90vw] rounded-2xl bg-white border border-slate-200 shadow-xl p-3 z-50 space-y-2.5">
                     <div class="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/70">
                       ${[
                         { id: 'all', label: 'Todas' },
                         { id: 'published', label: 'Publicadas' },
                         { id: 'drafts', label: 'Rascunhos' },
                       ]
                         .map(
                           (f) => `
                             <button
                               type="button"
                               data-action="set-studio-filter"
                               data-filter="${f.id}"
                               class="flex-1 py-1 rounded-lg text-[11px] font-semibold transition ${
                                 state.studioFilter === f.id
                                   ? 'bg-white text-slate-900 shadow-sm'
                                   : 'text-slate-500 hover:text-slate-800'
                               }"
                             >
                               ${f.label}
                             </button>
                           `
                         )
                         .join('')}
                     </div>
                     <div class="max-h-64 overflow-y-auto space-y-1">
                       ${
                         filteredBooks.length > 0
                           ? filteredBooks
                               .map(
                                 (b) => `
                                   <button
                                     type="button"
                                     data-action="switch-studio-book"
                                     data-book-id="${b.id}"
                                     class="w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition ${
                                       book?.id === b.id
                                         ? 'bg-amber-50 border border-amber-200 text-amber-950'
                                         : 'hover:bg-slate-50 text-slate-800 border border-transparent'
                                     }"
                                   >
                                     <div class="min-w-0">
                                       <p class="text-xs font-bold truncate">${escapeHtml(b.title)}</p>
                                       <p class="text-[11px] text-slate-500 truncate">${escapeHtml(b.category || 'Editorial')}</p>
                                     </div>
                                     <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                                       b.status === 'published'
                                         ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                         : 'bg-amber-50 text-amber-800 border border-amber-200'
                                     }">
                                       ${b.status === 'published' ? 'Publicada' : 'Rascunho'}
                                     </span>
                                   </button>
                                 `
                               )
                               .join('')
                           : `<p class="text-xs text-slate-400 text-center py-4">Nenhuma obra neste filtro.</p>`
                       }
                     </div>
                   </div>`
                : ''
            }

            ${
              state.studioActionsMenuOpen && book
                ? `<div class="absolute right-0 top-full mt-2 w-56 rounded-xl bg-white border border-slate-200 shadow-xl p-1.5 z-50 space-y-0.5">
                     <button
                       type="button"
                       data-action="show-edit-book"
                       class="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-2 transition"
                     >
                       <span>✎</span>
                       <span>Editar título e sinopse</span>
                     </button>
                     <button
                       type="button"
                       data-action="delete-book"
                       data-book-id="${book.id}"
                       class="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition"
                     >
                       <span>×</span>
                       <span>Excluir esta obra</span>
                     </button>
                   </div>`
                : ''
            }
          </div>

          <button
            type="button"
            data-action="open-new-book-modal"
            class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-slate-800 text-xs font-semibold shadow-sm transition whitespace-nowrap"
          >
            <span>+</span>
            <span class="hidden sm:inline">Nova obra</span>
          </button>
        </div>

        <!-- Direita: 5 atalhos horizontais (Universo, Editorial ativo, LumeAI, Notificações, Perfil) -->
        <div class="hidden md:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-action="studio-nav"
            data-route="/"
            title="Universo"
            aria-label="Universo"
            class="w-9 h-9 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-amber-100/70 flex items-center justify-center transition"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12l8.954-8.955a1.126 1.126 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
          </button>

          <button
            type="button"
            data-action="switch-tab"
            data-tab="biblioteca"
            title="Mundo Editorial (Ativo)"
            aria-label="Mundo Editorial"
            class="w-9 h-9 rounded-xl bg-amber-100/90 text-amber-800 border border-amber-300/80 flex items-center justify-center shadow-sm transition"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
            </svg>
          </button>

          <button
            type="button"
            data-action="studio-nav"
            data-route="/lumeai"
            title="LumeAI"
            aria-label="LumeAI"
            class="w-9 h-9 rounded-full hover:ring-2 hover:ring-amber-300 flex items-center justify-center transition overflow-hidden"
          >
            <img src="${VISUAL_ASSETS.lumeaiMenuIcon}" alt="LumeAI" class="w-8 h-8 rounded-full object-cover" />
          </button>

          <button
            type="button"
            data-action="studio-notifications"
            title="Notificações"
            aria-label="Notificações"
            class="w-9 h-9 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-amber-100/70 flex items-center justify-center transition"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
            </svg>
          </button>

          <button
            type="button"
            data-action="studio-nav"
            data-route="/perfil"
            title="Meu Perfil"
            aria-label="Meu Perfil"
            class="w-9 h-9 rounded-full overflow-hidden border border-amber-300 bg-amber-100 text-amber-900 font-bold text-xs flex items-center justify-center hover:ring-2 hover:ring-amber-400 transition"
          >
            ${
              avatarUrl
                ? `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(displayName)}" class="w-full h-full object-cover" />`
                : `<span>${escapeHtml(initials)}</span>`
            }
          </button>
        </div>
      </header>
    `;
  }

  function renderInstCuratorModal() {
    if (!state.showInstCuratorModal) return '';
    const membership = getActiveMembership();
    if (!membership || !canCurateActiveInstitution()) return '';

    const q = state.instCuratorSearch.trim().toLowerCase();
    const alreadyIds = new Set(state.instLibraryItems.map((it) => it.book?.id).filter(Boolean));
    const candidates = (state.publishedBooks || []).filter((b) => {
      if (!q) return true;
      return (
        String(b.title || '').toLowerCase().includes(q) ||
        String(b.category || '').toLowerCase().includes(q) ||
        String(getAuthorDisplayName(b)).toLowerCase().includes(q)
      );
    });

    const quickShelves = ['Acervo Geral', 'Leitura Obrigatória', 'Apoio às Aulas', 'Referência Técnica'];

    return `
      <div data-action="close-inst-curator-modal" class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div data-action="noop-lightbox-inner" class="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
          <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div>
              <h3 class="text-base font-bold text-slate-900">Adicionar livro ao acervo</h3>
              <p class="text-xs text-slate-500">${escapeHtml(membership.institution?.name || 'Minha Instituição')}</p>
            </div>
            <button type="button" data-action="close-inst-curator-modal" class="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center">✕</button>
          </div>

          <div class="p-5 overflow-y-auto space-y-4">
            <div class="space-y-1.5">
              <label class="block text-xs font-semibold text-slate-700">1. Escolha uma obra publicada na Biblioteca Viva</label>
              <input
                type="text"
                data-inst-input="search"
                value="${escapeHtml(state.instCuratorSearch)}"
                placeholder="Filtrar por título, área ou autor..."
                class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-400"
              />
              <div class="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                ${
                  candidates.length
                    ? candidates
                        .map((b) => {
                          const selected = state.instCuratorSelectedBookId === b.id;
                          const inShelf = alreadyIds.has(b.id);
                          return `
                            <button
                              type="button"
                              data-action="select-inst-curator-book"
                              data-book-id="${escapeHtml(b.id)}"
                              class="w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 transition ${
                                selected ? 'bg-indigo-50 text-indigo-900' : 'hover:bg-slate-50 text-slate-800'
                              }"
                            >
                              <div class="min-w-0">
                                <div class="text-xs font-semibold truncate">${escapeHtml(b.title)}</div>
                                <div class="text-[11px] text-slate-500 truncate">${escapeHtml(getAuthorDisplayName(b))} · ${escapeHtml(b.category || 'Editorial')}</div>
                              </div>
                              <div class="shrink-0 flex items-center gap-1.5">
                                ${inShelf ? `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Já no acervo</span>` : ''}
                                ${selected ? `<span class="text-xs font-bold text-indigo-600">✓</span>` : ''}
                              </div>
                            </button>
                          `;
                        })
                        .join('')
                    : `<div class="p-4 text-center text-xs text-slate-500">Nenhuma obra publicada encontrada.</div>`
                }
              </div>
            </div>

            <div class="space-y-1.5">
              <label class="block text-xs font-semibold text-slate-700">2. Prateleira na instituição</label>
              <div class="flex flex-wrap gap-1.5 mb-1.5">
                ${quickShelves
                  .map(
                    (sh) => `
                      <button type="button" data-action="pick-inst-shelf-preset" data-shelf="${escapeHtml(sh)}" class="px-2.5 py-1 rounded-full text-[11px] border transition ${
                        state.instCuratorShelf === sh
                          ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                      }">${escapeHtml(sh)}</button>
                    `
                  )
                  .join('')}
              </div>
              <input
                type="text"
                data-inst-input="shelf"
                value="${escapeHtml(state.instCuratorShelf)}"
                placeholder="Ex.: Acervo Geral, 1º Semestre, Engenharia..."
                class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div class="space-y-1.5">
              <label class="block text-xs font-semibold text-slate-700">3. Nota da Curadoria (opcional)</label>
              <input
                type="text"
                data-inst-input="note"
                value="${escapeHtml(state.instCuratorNote)}"
                placeholder="Ex.: Leitura base para a UC de Arquitetura de Computadores"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          <div class="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
            <button type="button" data-action="close-inst-curator-modal" class="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition">Cancelar</button>
            <button
              type="button"
              data-action="submit-inst-curator-book"
              ${state.instCuratorBusy || !state.instCuratorSelectedBookId ? 'disabled' : ''}
              class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition shadow-sm"
            >
              ${state.instCuratorBusy ? 'Salvando...' : 'Salvar no acervo'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderCoverLightboxModal() {
    const item = state.coverLightboxBook;
    if (!item) return '';
    const authorName = item.author?.full_name || getAuthorDisplayName(item);
    const hasCustomCover = Boolean(item.cover_url);
    return `
      <div
        id="elolume-cover-lightbox"
        data-action="close-cover-lightbox"
        class="fixed inset-0 z-[80] bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8"
      >
        <button
          type="button"
          data-action="close-cover-lightbox"
          aria-label="Fechar capa em tela cheia"
          title="Fechar (Esc)"
          class="fixed top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center text-base font-semibold transition z-10"
        >
          ✕
        </button>

        <div
          data-action="noop-lightbox-inner"
          class="flex flex-col items-center gap-4 max-w-full max-h-full"
        >
          ${
            hasCustomCover
              ? `<img
                   src="${escapeHtml(item.cover_url)}"
                   alt="Capa de ${escapeHtml(item.title)}"
                   class="max-h-[80dvh] max-w-[90vw] w-auto h-auto object-contain rounded-2xl shadow-2xl border border-white/15 select-none"
                 />`
              : `<div class="w-[min(78vw,380px)] shadow-2xl rounded-2xl overflow-hidden">
                   ${renderBookCoverHtml(item, authorName, false, { showFormatBadge: false })}
                 </div>`
          }
          <div class="text-center max-w-xl px-4">
            <h3 class="text-sm sm:text-base font-bold text-white leading-snug">${escapeHtml(item.title)}</h3>
            <p class="text-xs text-slate-300 mt-0.5">
              ${escapeHtml(authorName)}${item.category ? ` • ${escapeHtml(item.category)}` : ''}
            </p>
          </div>
        </div>
      </div>
    `;
  }

  function renderActiveStudioBook() {
    const isEditor = state.studioView === 'editor';
    const isHydratingUrlBook = Boolean(!state.activeBook && (state.loading || isRestoringHistory));
    let bodyPanel = '';
    if (isHydratingUrlBook) {
      bodyPanel = `<div class="flex flex-col items-center justify-center py-24 gap-3 text-slate-500">
        <div class="w-7 h-7 rounded-full border-2 border-amber-500 border-t-transparent animate-spin"></div>
        <p class="text-sm font-medium">Carregando sua obra...</p>
      </div>`;
    } else if (isEditor && state.activeBook) {
      bodyPanel = renderPageEditorPanel();
    } else if (state.studioView === 'references' && state.activeBook) {
      bodyPanel = `<div class="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">${renderReferencesPanel()}</div>`;
    } else if (state.studioView === 'editBook' && state.activeBook) {
      bodyPanel = `<div class="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">${renderEditBookPanel()}</div>`;
    } else {
      bodyPanel = renderStudioOverviewPanel();
    }

    return `
      <div class="min-h-screen w-full flex flex-col bg-[#F8FAFC]">
        ${renderUnifiedStudioTopBar()}
        <main class="flex-1 w-full px-4 sm:px-5 py-4">
          ${bodyPanel}
        </main>
      </div>
      ${renderCreateBookForm()}
      ${renderTermsModal()}
      ${renderAuthorActivationModal()}
      ${renderInstCuratorModal()}
      ${renderCoverLightboxModal()}
    `;
  }

  function render() {
    syncBreadcrumb();
    const isFullEditor = Boolean(state.activeBook && !state.readerMode && state.studioView === 'editor');
    const isUnifiedStudio = Boolean(state.tab === 'estudio' && !state.readerMode && !isFullEditor);
    syncEditorChrome(isFullEditor, isUnifiedStudio);

    if (isFullEditor) {
      stageElement.innerHTML = renderFullscreenEditor();
      hydrateEditorialDiagrams(stageElement).catch(() => {});
      return;
    }

    if (isUnifiedStudio) {
      stageElement.innerHTML = renderActiveStudioBook();
      if (state.showCoverModal && state.coverCropDataUrl) {
        initCoverCropper();
      }
      return;
    }

    const showHero = !state.readerMode && !state.activeBook;
    const wrapperCls = 'w-full max-w-[1400px] mx-auto px-4 sm:px-6 py-5 space-y-5';
    stageElement.innerHTML = `
      <div class="${wrapperCls}">
        ${
          showHero
            ? `<header class="editorial-hero-banner rounded-2xl overflow-hidden">
                 <div class="px-5 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                   <div class="flex items-start gap-3.5">
                     <div class="w-11 h-11 rounded-2xl bg-amber-100/90 border border-amber-200/90 text-amber-700 flex items-center justify-center shrink-0 shadow-sm">
                       <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24" aria-hidden="true">
                         <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                       </svg>
                     </div>
                     <div>
                       <h1 class="text-xl sm:text-2xl font-serif font-bold text-slate-900 tracking-tight">Biblioteca Viva</h1>
                       <p class="text-xs sm:text-sm text-slate-600 mt-0.5">Explore livros, pesquisas e publicações do ecossistema EloLume.</p>
                     </div>
                   </div>

                   <div class="flex items-center gap-2.5 self-start md:self-center shrink-0">
                     <button data-action="open-publish-flow" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm transition shadow-sm">
                       + Publicar
                     </button>
                   </div>
                 </div>
               </header>`
            : ''
        }

        ${state.readerMode ? renderReaderView() : renderBibliotecaView()}
      </div>
      ${renderCreateBookForm()}
      ${renderAuthorActivationModal()}
      ${renderCoverLightboxModal()}
    `;
    hydrateEditorialDiagrams(stageElement).catch(() => {});
  }

  /* ===========================
     EVENTOS DELEGADOS
     =========================== */

  stageElement.addEventListener(
    'click',
    async (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) {
        if (state.studioBooksMenuOpen || state.studioActionsMenuOpen) {
          state.studioBooksMenuOpen = false;
          state.studioActionsMenuOpen = false;
          render();
        }
        return;
      }
      const action = btn.dataset.action;

      if (action === 'toggle-drawer') {
        window.dispatchEvent(new CustomEvent('elolume:toggle-drawer'));
        return;
      }

      if (action === 'toggle-studio-books-menu') {
        state.studioBooksMenuOpen = !state.studioBooksMenuOpen;
        state.studioActionsMenuOpen = false;
        render();
        return;
      }

      if (action === 'toggle-studio-actions-menu') {
        state.studioActionsMenuOpen = !state.studioActionsMenuOpen;
        state.studioBooksMenuOpen = false;
        render();
        return;
      }

      if (action === 'switch-studio-book') {
        const target = state.myBooks.find((b) => b.id === btn.dataset.bookId);
        state.studioBooksMenuOpen = false;
        state.studioActionsMenuOpen = false;
        if (target) await openBookInStudio(target);
        return;
      }

      if (action === 'open-new-book-modal') {
        state.studioBooksMenuOpen = false;
        state.studioActionsMenuOpen = false;
        state.showCreateForm = true;
        render();
        return;
      }

      if (action === 'studio-nav') {
        const route = btn.dataset.route || '/';
        navigate(route);
        return;
      }

      if (action === 'studio-notifications') {
        showToast('Nenhuma notificação pendente no momento.', 'info');
        return;
      }

      if (action === 'toggle-chapter-pages') {
        const chId = btn.dataset.chapterId;
        state.expandedChapterId = state.expandedChapterId === chId ? null : chId;
        render();
        return;
      }

      if (action === 'open-cover-lightbox') {
        e.stopPropagation();
        const bookId = btn.dataset.bookId;
        const source = btn.dataset.bookSource;
        let targetBook = null;
        if (source === 'studio') {
          targetBook = state.activeBook;
        } else if (source === 'reader') {
          targetBook = state.readerMode?.book || null;
        } else if (source === 'showcase') {
          targetBook = SHOWCASE_BOOKS.find((b) => b.id === bookId) || null;
        } else {
          targetBook =
            state.publishedBooks.find((b) => b.id === bookId) ||
            state.instLibraryItems.find((it) => it.book?.id === bookId)?.book ||
            state.myBooks.find((b) => b.id === bookId) ||
            SHOWCASE_BOOKS.find((b) => b.id === bookId) ||
            state.activeBook ||
            null;
        }
        if (targetBook) {
          state.coverLightboxBook = targetBook;
          render();
        }
        return;
      }

      if (action === 'close-cover-lightbox') {
        if (state.coverLightboxBook) {
          state.coverLightboxBook = null;
          render();
        }
        return;
      }

      if (action === 'noop-lightbox-inner') {
        e.stopPropagation();
        return;
      }

      if (action === 'filter-chip') {
        state.filterCategory = btn.dataset.category || 'Todas';
        await loadBiblioteca();
        return;
      }

      if (action === 'set-library-scope') {
        const nextScope = btn.dataset.scope === 'institution' ? 'institution' : 'public';
        state.libraryScope = nextScope;
        if (nextScope === 'institution') {
          if (state.user && !state.memberships.length) {
            await loadUserInstitutions();
          } else if (state.memberships.length) {
            await loadInstitutionLibrary();
          } else {
            render();
          }
        } else {
          render();
        }
        return;
      }

      if (action === 'open-auth-for-inst') {
        openAuthModal('login');
        return;
      }

      if (action === 'go-to-edu-inst') {
        navigate('/educacao');
        return;
      }

      if (action === 'filter-inst-shelf') {
        state.instShelfFilter = btn.dataset.shelf || 'Todas';
        render();
        return;
      }

      if (action === 'open-inst-curator-modal') {
        if (!state.publishedBooks.length) {
          await loadBiblioteca();
        }
        state.showInstCuratorModal = true;
        state.instCuratorSearch = '';
        state.instCuratorShelf = state.instCuratorShelf || 'Acervo Geral';
        render();
        return;
      }

      if (action === 'close-inst-curator-modal') {
        state.showInstCuratorModal = false;
        render();
        return;
      }

      if (action === 'select-inst-curator-book') {
        state.instCuratorSelectedBookId = btn.dataset.bookId || '';
        render();
        return;
      }

      if (action === 'pick-inst-shelf-preset') {
        state.instCuratorShelf = btn.dataset.shelf || 'Acervo Geral';
        render();
        return;
      }

      if (action === 'submit-inst-curator-book') {
        await addBookToInstitutionLibrary();
        return;
      }

      if (action === 'remove-inst-book') {
        await removeBookFromInstitutionLibrary(btn.dataset.entryId);
        return;
      }

      if (action === 'read-showcase') {
        if (!state.user) {
          showToast('Crie sua conta gratuita ou entre na EloLume para ler as amostras e obras completas.', 'info');
          openAuthModal('signup');
          return;
        }
        const book = SHOWCASE_BOOKS.find((b) => b.id === btn.dataset.bookId);
        if (book) {
          const fakeStructure = {
            chapters: book.sample_pages.map((p, idx) => ({
              id: `${book.id}-ch-${idx}`,
              chapter_number: idx,
              section_type: idx === 0 ? 'introduction' : 'chapter',
              title: p.chapter,
              pages: [{ id: `${book.id}-pg-${idx}`, page_number: 1, content: p.content }],
            })),
            pages: book.sample_pages.map((p, idx) => ({
              id: `${book.id}-pg-${idx}`,
              page_number: 1,
              content: p.content,
            })),
            references: [],
          };
          state.readerMode = {
            book,
            structure: fakeStructure,
            flatPages: buildFlatReaderPages(fakeStructure),
            currentIndex: -1,
            fromStudio: false,
            pdfPage: 1,
            pdfFullscreen: false,
            bookmarks: [],
          };
          render();
        }
        return;
      }

      if (action === 'open-publish-flow') {
        if (!state.user) {
          showToast('Entre na sua conta EloLume para publicar no Mundo Editorial.', 'info');
          const loginBtn = document.getElementById('header-login-btn');
          if (loginBtn) loginBtn.click();
          return;
        }
        if (!state.isAuthorActivated) {
          state.showAuthorActivationModal = true;
          render();
          return;
        }
        if (state.tab !== 'estudio') {
          state.tab = 'estudio';
          state.activeBook = null;
          state.showCreateForm = false;
          pushEditorialHistory();
          await loadMyBooks();
          return;
        }
        state.createSourceType = 'studio';
        state.showCreateForm = true;
        render();
        return;
      }

      if (action === 'toggle-editor-fullscreen') {
        state.editorFullscreen = !state.editorFullscreen;
        if (state.editorFullscreen) {
          applySidebarVisibility(true);
          if (document.documentElement?.requestFullscreen && !document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
          }
        } else {
          applySidebarVisibility(false);
          exitBrowserFullscreenIfActive();
        }
        render();
        return;
      }

      if (action === 'edit-book-title-inline' && state.activeBook) {
        const currentTitle = state.activeBook.title || '';
        const newTitle = await elolumePrompt('Novo título do livro:', currentTitle, { title: 'Renomear livro', confirmLabel: 'Salvar título' });
        if (!newTitle || !newTitle.trim() || newTitle.trim() === currentTitle) return;
        try {
          const trimmed = newTitle.trim();
          await db.updateBook(state.activeBook.id, { title: trimmed });
          state.activeBook = { ...state.activeBook, title: trimmed };
          showToast('Título do livro atualizado.', 'success');
          render();
        } catch (err) {
          showToast(err.message || 'Erro ao atualizar título do livro.', 'error');
        }
        return;
      }

      if (action === 'toggle-editor-page-menu') {
        state.editorPageMenuOpen = !state.editorPageMenuOpen;
        render();
        return;
      }

      if (action === 'footer-select-page') {
        const chId = btn.dataset.chapterId;
        const pgId = btn.dataset.pageId;
        state.editorPageMenuOpen = false;
        const ta = stageElement.querySelector('#page-editor-textarea');
        if (ta) state.editorContent = ta.value;
        const saved = await saveCurrentPageIfNeeded(true);
        if (!saved) {
          render();
          return;
        }
        await openPageInEditor(chId, pgId);
        return;
      }

      if (action === 'toggle-editor-chapter-menu') {
        state.editorChapterMenuOpen = !state.editorChapterMenuOpen;
        render();
        return;
      }

      if (action === 'close-editor-chapter-menu') {
        state.editorChapterMenuOpen = false;
        render();
        return;
      }

      if (action === 'editor-menu-select-page') {
        state.editorChapterMenuOpen = false;
        await openPageInEditor(btn.dataset.chapterId, btn.dataset.pageId);
        return;
      }

      if (action === 'editor-menu-add-page') {
        state.editorChapterMenuOpen = false;
        const chId = btn.dataset.chapterId;
        const targetCh = state.structure.chapters.find((c) => c.id === chId);
        if (!targetCh) return;
        const saved = await saveCurrentPageIfNeeded(true);
        if (!saved) return;
        try {
          const nextNum = (targetCh.pages?.length || 0) + 1;
          const newPg = await db.createPage({ chapterId: chId, pageNumber: nextNum, content: '' });
          await refreshActiveStructure();
          await openPageInEditor(chId, newPg.id);
          showToast(`Página ${nextNum} criada.`, 'success');
        } catch (err) {
          showToast(err.message || 'Erro ao criar página.', 'error');
        }
        return;
      }

      if (action === 'set-editor-mode') {
        const mode = btn.dataset.mode;
        if (['write', 'split', 'preview'].includes(mode)) {
          state.editorMode = mode;
          render();
        }
        return;
      }

      if (action === 'insert-snippet' && btn.dataset.snippet === 'image') {
        const imgInput = stageElement.querySelector('#input-editor-image-upload');
        if (imgInput) imgInput.click();
        return;
      }

      if (action === 'insert-snippet') {
        const key = btn.dataset.snippet;
        const item = EDITORIAL_SNIPPETS[key];
        if (!item) return;
        if (state.editorMode === 'preview') {
          state.editorMode = 'split';
          render();
        }
        const ta = stageElement.querySelector('#page-editor-textarea');
        if (ta) {
          const start = ta.selectionStart ?? ta.value.length;
          const end = ta.selectionEnd ?? ta.value.length;
          const before = ta.value.slice(0, start);
          const after = ta.value.slice(end);
          ta.value = before + item.snippet + after;
          state.editorContent = ta.value;
          state.isDirty = true;
          updateSaveIndicator();
          const newPos = start + item.snippet.length;
          ta.focus();
          ta.setSelectionRange(newPos, newPos);
          const previewEl = stageElement.querySelector('#page-editor-live-preview');
          if (previewEl) {
            previewEl.innerHTML = renderEditorialHtml(ta.value);
            hydrateEditorialDiagrams(previewEl).catch(() => {});
          }
        } else {
          state.editorContent = (state.editorContent || '') + item.snippet;
          state.isDirty = true;
          render();
        }
        return;
      }

      if (action === 'set-studio-filter') {
        state.studioFilter = btn.dataset.filter || 'all';
        render();
        return;
      }

      if (action === 'open-lumeai-shortcut') {
        const sc = btn.dataset.shortcut;
        const sampleTitle = state.myBooks[0]?.title ? ` para a minha obra "${state.myBooks[0].title}"` : '';
        const prompts = {
          estruturar: `Quero estruturar os capítulos e o sumário${sampleTitle}. Pode me ajudar a organizar uma estrutura clara e envolvente?`,
          revisar: `Quero revisar clareza, fluidez e estilo editorial de um trecho${sampleTitle}. Pode me guiar nessa revisão?`,
          sinopse: `Quero criar uma sinopse forte e atrativa para a Biblioteca Viva${sampleTitle}. Que informações você precisa para começar?`,
        };
        try {
          sessionStorage.setItem('elolume_lumeai_prefill', prompts[sc] || prompts.estruturar);
        } catch {
          // ignore storage errors
        }
        if (typeof services?.navigate === 'function') {
          services.navigate('/lumeai');
        } else {
          window.history.pushState({}, '', '/lumeai');
          window.dispatchEvent(new PopStateEvent('popstate'));
        }
        return;
      }

      if (action === 'enter-author-area') {
        if (!state.user) {
          showToast('Entre na sua conta EloLume para ativar o Estúdio do Autor.', 'info');
          const loginBtn = document.getElementById('header-login-btn');
          if (loginBtn) loginBtn.click();
          return;
        }
        if (state.isAuthorActivated) {
          state.tab = 'estudio';
          state.activeBook = null;
          pushEditorialHistory();
          await loadMyBooks();
        } else {
          state.showAuthorActivationModal = true;
          render();
        }
        return;
      }

      if (action === 'open-author-profile-modal') {
        state.showCreateForm = false;
        state.authorModalTrack = hasTechnicalFormationInProfile() ? 'tecnico' : 'tecnico';
        state.authorModalStudyStatus = state.profile?.author_study_status || 'cursando';
        state.showAuthorActivationModal = true;
        render();
        return;
      }

      if (action === 'set-author-track') {
        state.authorModalTrack = btn.dataset.track === 'livre' ? 'livre' : 'tecnico';
        render();
        return;
      }

      if (action === 'close-author-modal') {
        state.showAuthorActivationModal = false;
        render();
        return;
      }

      if (action === 'switch-tab') {
        const saved = await saveCurrentPageIfNeeded(true);
        if (!saved) return;
        state.tab = btn.dataset.tab;
        state.activeBook = null;
        state.readerMode = null;
        pushEditorialHistory();
        if (state.tab === 'biblioteca') await loadBiblioteca();
        else await loadMyBooks();
        return;
      }

      if (action === 'close-create-form') {
        state.showCreateForm = false;
        state.createDraft = {
          title: '',
          subtitle: '',
          synopsis: '',
          bookFormat: '',
          copyrightDeclaration: 'original_author',
          allowDownload: false,
        };
        state.createCategories = [TECHNICAL_CATEGORIES[0]];
        render();
        return;
      }

      if (action === 'toggle-create-category') {
        const cat = btn.dataset.category;
        if (!cat) return;
        const curr = Array.isArray(state.createCategories) ? [...state.createCategories] : [];
        const idx = curr.indexOf(cat);
        if (idx >= 0) {
          if (curr.length <= 1) {
            showToast('Mantenha pelo menos 1 área selecionada.', 'info');
            return;
          }
          curr.splice(idx, 1);
        } else {
          if (curr.length >= 3) {
            showToast('Selecione no máximo 3 áreas para a obra.', 'info');
            return;
          }
          curr.push(cat);
        }
        state.createCategories = curr;
        state.createCategory = curr[0];
        render();
        return;
      }

      if (action === 'set-create-source') {
        state.createSourceType = btn.dataset.source === 'pdf' ? 'pdf' : 'studio';
        render();
        return;
      }

      if (action === 'select-create-format') {
        state.createDraft.bookFormat = btn.dataset.format || '';
        render();
        return;
      }

      if (action === 'read-published') {
        const book =
          state.publishedBooks.find((b) => b.id === btn.dataset.bookId) ||
          state.instLibraryItems.find((it) => it.book?.id === btn.dataset.bookId)?.book;
        if (book) await openReader(book, false);
        return;
      }

      if (action === 'return-to-lesson' && state.lessonReturn?.returnTo) {
        const dest = state.lessonReturn.returnTo;
        state.lessonReturn = null;
        navigate(dest);
        return;
      }

      if (action === 'close-reader') {
        state.readerMode = null;
        state.lessonReturn = null;
        pushEditorialHistory();
        render();
        return;
      }

      if (action === 'ask-author-social' && state.readerMode) {
        const { book, flatPages, currentIndex, pdfPage } = state.readerMode;
        const authorName = getAuthorDisplayName(book);
        let subtitle = 'Capa / Sumário';
        if (book.source_type === 'pdf') {
          subtitle = `Página ${pdfPage || 1} do PDF`;
        } else if (currentIndex >= 0 && Array.isArray(flatPages) && flatPages[currentIndex]) {
          const curr = flatPages[currentIndex];
          const chapTitle = curr.chapter?.title ? `Capítulo: ${curr.chapter.title}` : '';
          const pageNum = `Página ${currentIndex + 1}`;
          subtitle = chapTitle ? `${chapTitle} (${pageNum})` : pageNum;
        }
        const params = new URLSearchParams({
          type: 'duvida',
          world: 'editorial',
          niche: 'livros',
          refType: 'book',
          refId: String(book.id || ''),
          refTitle: String(book.title || 'Livro da Biblioteca Viva'),
          refSubtitle: subtitle,
          refUrl: `/editorial?book=${encodeURIComponent(book.id || '')}`,
          mention: authorName || '',
        });
        navigate(`/social?${params.toString()}`);
        return;
      }

      if (action === 'toggle-pdf-fullscreen' && state.readerMode) {
        state.readerMode.pdfFullscreen = !state.readerMode.pdfFullscreen;
        render();
        return;
      }

      if (action === 'jump-pdf-page' && state.readerMode) {
        const pg = Number(btn.dataset.page);
        if (!Number.isNaN(pg) && pg >= 1) {
          state.readerMode.pdfPage = pg;
          render();
        }
        return;
      }

      if (action === 'delete-pdf-bookmark' && state.readerMode) {
        try {
          await db.deletePdfBookmark(btn.dataset.bmId);
          state.readerMode.bookmarks = state.readerMode.bookmarks.filter(
            (b) => b.id !== btn.dataset.bmId
          );
          render();
          showToast('Marcador removido.', 'success');
        } catch (err) {
          showToast(err.message || 'Erro ao remover marcador.', 'error');
        }
        return;
      }

      if (action === 'reader-jump') {
        const idx = Number(btn.dataset.index);
        if (!Number.isNaN(idx) && state.readerMode) {
          state.readerMode.currentIndex = idx;
          render();
        }
        return;
      }

      if (action === 'reader-prev' && state.readerMode) {
        state.readerMode.currentIndex = Math.max(-1, state.readerMode.currentIndex - 1);
        render();
        return;
      }

      if (action === 'reader-next' && state.readerMode) {
        state.readerMode.currentIndex = Math.min(
          state.readerMode.flatPages.length - 1,
          state.readerMode.currentIndex + 1
        );
        render();
        return;
      }

      if (action === 'toggle-create-form') {
        state.showCreateForm = !state.showCreateForm;
        render();
        return;
      }

      if (action === 'open-studio-book') {
        const book = state.myBooks.find((b) => b.id === btn.dataset.bookId);
        if (book) await openBookInStudio(book);
        return;
      }

      if (action === 'delete-book') {
        const book =
          state.myBooks.find((b) => b.id === btn.dataset.bookId) ||
          (state.activeBook?.id === btn.dataset.bookId ? state.activeBook : null);
        if (!book) return;
        state.studioActionsMenuOpen = false;
        if (!(await elolumeConfirm(`Excluir permanentemente a obra "${book.title}"?`, { title: 'Excluir obra', confirmLabel: 'Excluir obra', danger: true }))) return;
        try {
          await db.deleteBook(book.id);
          if (state.activeBook?.id === book.id) {
            state.activeBook = null;
            state.activeChapterId = null;
            state.activePageId = null;
            state.studioView = 'overview';
            state.structure = { chapters: [], pages: [], references: [] };
            pushEditorialHistory(true);
          }
          showToast('Obra excluída com sucesso.', 'success');
          await loadMyBooks(true);
        } catch (err) {
          showToast(err.message || 'Erro ao excluir livro.', 'error');
        }
        return;
      }

      if (action === 'back-to-my-books') {
        state.editorChapterMenuOpen = false;
        if (state.editorFullscreen) {
          state.editorFullscreen = false;
          applySidebarVisibility(false);
          exitBrowserFullscreenIfActive();
        }
        if (store?.setState) store.setState({ hideHeader: false });
        const saved = await saveCurrentPageIfNeeded(true);
        if (!saved) return;
        state.activeBook = null;
        state.activeChapterId = null;
        state.activePageId = null;
        pushEditorialHistory();
        await loadMyBooks();
        return;
      }

      if (action === 'show-overview') {
        state.editorPageMenuOpen = false;
        const saved = await saveCurrentPageIfNeeded(true);
        if (!saved) return;
        state.studioView = 'overview';
        state.activeChapterId = null;
        state.activePageId = null;
        pushEditorialHistory();
        render();
        return;
      }

      if (action === 'show-edit-book') {
        state.studioActionsMenuOpen = false;
        state.studioBooksMenuOpen = false;
        state.studioView = 'editBook';
        pushEditorialHistory();
        render();
        return;
      }

      if (action === 'set-overview-tab') {
        state.overviewTab = btn.dataset.tab || 'capitulos';
        render();
        return;
      }
      if (action === 'open-cover-modal') {
        state.showCoverModal = true;
        state.coverCropDataUrl = null;
        state.coverCropZoom = 1;
        state.coverCropX = 0;
        state.coverCropY = 0;
        render();
        return;
      }
      if (action === 'close-cover-modal') {
        if (typeof coverCropStageCleanup === 'function') {
          coverCropStageCleanup();
          coverCropStageCleanup = null;
        }
        state.showCoverModal = false;
        state.coverCropDataUrl = null;
        state.coverCropZoom = 1;
        state.coverCropX = 0;
        state.coverCropY = 0;
        state.coverCropUploading = false;
        render();
        return;
      }
      if (action === 'save-cropped-cover' && state.activeBook && state.user) {
        try {
          state.coverCropUploading = true;
          render();
          const file = await exportCroppedCoverFile();
          const url = await db.uploadBookCover(state.user.id, state.activeBook.id, file);
          state.activeBook = { ...state.activeBook, cover_url: url };
          if (typeof coverCropStageCleanup === 'function') {
            coverCropStageCleanup();
            coverCropStageCleanup = null;
          }
          state.showCoverModal = false;
          state.coverCropDataUrl = null;
          state.coverCropZoom = 1;
          state.coverCropX = 0;
          state.coverCropY = 0;
          state.coverCropUploading = false;
          showToast('Capa 2:3 salva com sucesso!', 'success');
          render();
        } catch (err) {
          state.coverCropUploading = false;
          showToast(err.message || 'Erro ao salvar capa.', 'error');
          render();
        }
        return;
      }
      if (action === 'show-references') {
        const saved = await saveCurrentPageIfNeeded(true);
        if (!saved) return;
        state.studioView = 'references';
        pushEditorialHistory();
        render();
        return;
      }

      if (action === 'preview-book' && state.activeBook) {
        await openReader(state.activeBook, true);
        return;
      }

      if (action === 'toggle-allow-download' && state.activeBook) {
        try {
          state.activeBook = await db.updateBook(state.activeBook.id, {
            allow_download: !state.activeBook.allow_download,
          });
          showToast(
            state.activeBook.allow_download
              ? 'Download liberado para leitores.'
              : 'PDF configurado para somente leitura online.',
            'success'
          );
          render();
        } catch (err) {
          showToast(err.message || 'Erro ao atualizar permissão de download.', 'error');
        }
        return;
      }

      if (action === 'set-cover-theme' && state.activeBook) {
        const theme = btn.dataset.theme;
        try {
          state.activeBook = await db.updateBook(state.activeBook.id, {
            cover_theme: theme,
            cover_url: null,
          });
          showToast('Tema da capa atualizado.', 'success');
          render();
        } catch (err) {
          showToast(err.message || 'Erro ao atualizar tema da capa.', 'error');
        }
        return;
      }

      if (action === 'remove-cover' && state.activeBook) {
        try {
          state.activeBook = await db.removeBookCover(state.activeBook.id);
          showToast('Capa automática restaurada.', 'success');
          render();
        } catch (err) {
          showToast(err.message || 'Erro ao remover capa.', 'error');
        }
        return;
      }

      if (action === 'create-fixed-section') {
        const sec = btn.dataset.section;
        if (sec === 'preface') {
          await createSectionWithFirstPage({
            sectionType: 'preface',
            title: 'Dedicatória / Prefácio',
            chapterNumber: -1,
          });
        } else if (sec === 'introduction') {
          await createSectionWithFirstPage({
            sectionType: 'introduction',
            title: 'Introdução',
            chapterNumber: 0,
          });
        } else if (sec === 'conclusion') {
          await createSectionWithFirstPage({
            sectionType: 'conclusion',
            title: 'Conclusão',
            chapterNumber: 9999,
          });
        }
        return;
      }

      if (action === 'quick-create-next-chapter' || action === 'quick-create-chapter-1') {
        const regularChapters = state.structure.chapters.filter(
          (c) => c.section_type === 'chapter' && c.chapter_number >= 1 && c.chapter_number < 9999
        );
        const maxNum = regularChapters.reduce((m, c) => Math.max(m, c.chapter_number), 0);
        const nextNum = maxNum + 1;
        await createSectionWithFirstPage({
          sectionType: 'chapter',
          title: `Capítulo ${nextNum}`,
          chapterNumber: nextNum,
        });
        return;
      }

      if (action === 'select-page') {
        const chId = btn.dataset.chapterId;
        const pgId = btn.dataset.pageId;
        if (chId && pgId) {
          await openPageInEditor(chId, pgId);
        } else if (chId) {
          const page1 = await db.createPage({ chapterId: chId, pageNumber: 1, content: '' });
          await refreshActiveStructure();
          await openPageInEditor(chId, page1.id);
        }
        return;
      }

      if (action === 'add-page') {
        const saved = await saveCurrentPageIfNeeded(true);
        if (!saved) return;
        const chId = btn.dataset.chapterId;
        const ch = state.structure.chapters.find((c) => c.id === chId);
        const nextNum = ch ? ch.pages.length + 1 : 1;
        try {
          const newPg = await db.createPage({ chapterId: chId, pageNumber: nextNum, content: '' });
          await refreshActiveStructure();
          await openPageInEditor(chId, newPg.id);
        } catch (err) {
          showToast(err.message || 'Erro ao criar página.', 'error');
        }
        return;
      }

      if (action === 'rename-chapter') {
        const ch = state.structure.chapters.find((c) => c.id === btn.dataset.chapterId);
        if (!ch) return;
        const newTitle = await elolumePrompt('Novo título da seção:', ch.title, { title: 'Renomear seção', confirmLabel: 'Salvar' });
        if (!newTitle || !newTitle.trim()) return;
        try {
          await db.updateChapter(ch.id, { title: newTitle.trim() });
          await refreshActiveStructure();
          render();
          showToast('Título atualizado.', 'success');
        } catch (err) {
          showToast(err.message || 'Erro ao renomear seção.', 'error');
        }
        return;
      }

      if (action === 'delete-chapter') {
        const ch = state.structure.chapters.find((c) => c.id === btn.dataset.chapterId);
        if (!ch) return;
        if (!(await elolumeConfirm(`Excluir "${ch.title}" e todas as páginas dela?`, { title: 'Excluir seção', confirmLabel: 'Excluir seção', danger: true }))) return;
        try {
          await db.deleteChapter(ch.id);
          if (state.activeChapterId === ch.id) {
            state.activeChapterId = null;
            state.activePageId = null;
            state.isDirty = false;
            state.studioView = 'overview';
          }
          await refreshActiveStructure();
          render();
          showToast('Seção excluída.', 'success');
        } catch (err) {
          showToast(err.message || 'Erro ao excluir seção.', 'error');
        }
        return;
      }

      if (action === 'toggle-chapter-finished') {
        const ch = state.structure.chapters.find((c) => c.id === btn.dataset.chapterId);
        if (!ch) return;
        const saved = await saveCurrentPageIfNeeded(true);
        if (!saved) return;
        const willFinish = !ch.is_finished;
        try {
          await db.setChapterFinished(ch.id, willFinish);
          await refreshActiveStructure();
          if (willFinish) {
            state.activeChapterId = null;
            state.activePageId = null;
            state.editorContent = '';
            state.isDirty = false;
            state.studioView = 'overview';
            pushEditorialHistory();
          }
          render();
          showToast(
            willFinish
              ? `${sectionBadge(ch)} finalizada e salva! Pronto para seguir para os capítulos.`
              : `${sectionBadge(ch)} reaberta para edição.`,
            'success'
          );
        } catch (err) {
          showToast(err.message || 'Erro ao atualizar status da seção.', 'error');
        }
        return;
      }

      if (action === 'save-page') {
        await saveCurrentPageIfNeeded(false);
        render();
        return;
      }

      if (action === 'prev-page') {
        const ch = getActiveChapter();
        if (!ch) return;
        const idx = ch.pages.findIndex((p) => p.id === state.activePageId);
        if (idx <= 0) return;
        state.editorPageMenuOpen = false;
        const ta = stageElement.querySelector('#page-editor-textarea');
        if (ta) state.editorContent = ta.value;
        const saved = await saveCurrentPageIfNeeded(true);
        if (!saved) return;
        await openPageInEditor(ch.id, ch.pages[idx - 1].id);
        return;
      }

      if (action === 'next-page') {
        const ch = getActiveChapter();
        if (!ch) return;
        const idx = ch.pages.findIndex((p) => p.id === state.activePageId);
        if (idx < 0 || idx >= ch.pages.length - 1) return;
        state.editorPageMenuOpen = false;
        const ta = stageElement.querySelector('#page-editor-textarea');
        if (ta) state.editorContent = ta.value;
        const saved = await saveCurrentPageIfNeeded(true);
        if (!saved) return;
        await openPageInEditor(ch.id, ch.pages[idx + 1].id);
        return;
      }

      if (action === 'save-and-create-next-page') {
        const ta = stageElement.querySelector('#page-editor-textarea');
        if (ta) state.editorContent = ta.value;
        if (!state.editorContent.trim()) return;
        const ch = getActiveChapter();
        if (!ch) return;
        state.editorPageMenuOpen = false;
        const saved = await saveCurrentPageIfNeeded(true);
        if (!saved) return;
        try {
          const nextNum = ch.pages.length + 1;
          const newPg = await db.createPage({ chapterId: ch.id, pageNumber: nextNum, content: '' });
          await refreshActiveStructure();
          await openPageInEditor(ch.id, newPg.id);
        } catch (err) {
          showToast(err.message || 'Erro ao criar próxima página.', 'error');
        }
        return;
      }

      if (action === 'delete-page') {
        const ch = getActiveChapter();
        if (!ch) return;
        if (!(await elolumeConfirm('Excluir esta página?', { title: 'Excluir página', confirmLabel: 'Excluir', danger: true }))) return;
        try {
          await db.deletePage(btn.dataset.pageId);
          state.isDirty = false;
          await refreshActiveStructure();
          const updatedCh = state.structure.chapters.find((c) => c.id === ch.id);
          if (updatedCh && updatedCh.pages.length > 0) {
            await openPageInEditor(ch.id, updatedCh.pages[0].id);
          } else {
            state.activePageId = null;
            state.studioView = 'overview';
            render();
          }
          showToast('Página excluída.', 'success');
        } catch (err) {
          showToast(err.message || 'Erro ao excluir página.', 'error');
        }
        return;
      }

      if (action === 'delete-reference') {
        if (!(await elolumeConfirm('Remover esta referência?', { title: 'Remover referência', confirmLabel: 'Remover', danger: true }))) return;
        try {
          await db.deleteBookReference(btn.dataset.refId);
          await refreshActiveStructure();
          render();
          showToast('Referência removida.', 'success');
        } catch (err) {
          showToast(err.message || 'Erro ao remover referência.', 'error');
        }
        return;
      }

      if (action === 'share-progress-social' && state.activeBook && state.user) {
        try {
          const desc =
            state.activeBook.source_type === 'pdf'
              ? `Acabei de preparar o livro em PDF "${state.activeBook.title}" (${state.activeBook.category}) na EloLume!`
              : `Estou escrevendo a obra "${state.activeBook.title}" (${state.activeBook.category}) no Estúdio do Autor da EloLume — já são ${state.structure.pages.length} página(s) criadas!`;
          await db.createPost({
            authorId: state.user.id,
            world: 'editorial',
            content: desc,
          });
          showToast('Progresso compartilhado no Mundo Social!', 'success');
        } catch (err) {
          showToast(err.message || 'Não foi possível compartilhar agora.', 'error');
        }
        return;
      }

      if (action === 'open-publish' && state.activeBook) {
        const saved = await saveCurrentPageIfNeeded(true);
        if (!saved) return;

        if (state.activeBook.source_type === 'pdf') {
          if (!state.activeBook.pdf_url) {
            showToast('Envie o arquivo PDF da obra antes de publicar.', 'error');
            return;
          }
        } else {
          const hasWrittenPage = state.structure.pages.some((p) => (p.content || '').trim().length > 0);
          if (!hasWrittenPage) {
            showToast('Escreva pelo menos uma página com conteúdo antes de publicar.', 'error');
            return;
          }
          if (state.activeBook.requires_endorsement && state.structure.references.length < 1) {
            state.studioView = 'references';
            render();
            showToast('Livros técnicos escritos no Estúdio exigem pelo menos 1 fonte em Referências antes de publicar.', 'error');
            return;
          }
        }

        state.showTermsModal = true;
        render();
        return;
      }

      if (action === 'close-terms') {
        state.showTermsModal = false;
        render();
        return;
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'input',
    (e) => {
      if (e.target.id === 'author-modal-cpf') {
        e.target.value = formatCpfMask(e.target.value);
        return;
      }
      if (e.target.id === 'editor-chapter-title-input') {
        const val = e.target.value;
        const ch = getActiveChapter();
        const fallbackLabel = ch ? sectionBadge(ch) : '';
        const displayTitle = val.trim() || fallbackLabel;
        const runEl = stageElement.querySelector('#editor-preview-running-title');
        const headEl = stageElement.querySelector('#editor-preview-chapter-heading');
        if (runEl) runEl.textContent = displayTitle;
        if (headEl) headEl.textContent = displayTitle;
        return;
      }
      if (e.target.id === 'page-editor-textarea') {
        state.editorContent = e.target.value;
        state.isDirty = true;
        updateSaveIndicator();
        return;
      }
      if (e.target.id === 'bib-search') {
        state.searchQuery = e.target.value;
        loadBiblioteca();
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'input',
    (e) => {
      const field = e.target?.dataset?.draftField;
      if (field && state.createDraft) {
        state.createDraft[field] = e.target.type === 'checkbox' ? Boolean(e.target.checked) : e.target.value;
        return;
      }
      if (e.target?.id === 'page-editor-textarea') {
        const previewEl = stageElement.querySelector('#page-editor-live-preview');
        if (previewEl) {
          clearTimeout(stageElement._previewTimer);
          stageElement._previewTimer = setTimeout(() => {
            previewEl.innerHTML = renderEditorialHtml(e.target.value);
            hydrateEditorialDiagrams(previewEl).catch(() => {});
          }, 220);
        }
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'change',
    async (e) => {
      const draftField = e.target?.dataset?.draftField;
      if (draftField && state.createDraft) {
        state.createDraft[draftField] = e.target.type === 'checkbox' ? Boolean(e.target.checked) : e.target.value;
        return;
      }
      if (e.target.id === 'bib-category') {
        state.filterCategory = e.target.value;
        await loadBiblioteca();
        return;
      }
      if (e.target.id === 'create-book-category') {
        state.createCategory = e.target.value;
        render();
        return;
      }
      if (e.target.id === 'author-modal-cpf') {
        e.target.value = formatCpfMask(e.target.value);
        return;
      }
      if (e.target.id === 'editor-chapter-title-input') {
        const chapterId = e.target.dataset.chapterId;
        const newTitle = e.target.value.trim();
        const ch = state.structure.chapters.find((c) => c.id === chapterId);
        if (ch && newTitle && newTitle !== ch.title) {
          try {
            await db.updateChapter(chapterId, { title: newTitle });
            ch.title = newTitle;
            showToast('Título salvo na nuvem.', 'success');
          } catch (err) {
            showToast(err.message || 'Erro ao salvar título.', 'error');
          }
        }
        return;
      }
      if (e.target.id === 'author-modal-study-status') {
        state.authorModalStudyStatus = e.target.value;
        render();
        return;
      }
      if (e.target.id === 'create-study-status') {
        state.createStudyStatus = e.target.value;
        render();
        return;
      }
      if (e.target.id === 'input-editor-image-upload' && state.activeBook && state.user) {
        const file = e.target.files?.[0];
        if (!file) return;
        const captionRaw = await elolumePrompt(
          'Legenda da imagem (opcional — ex.: Figura 1.1: Detalhe do circuito):',
          '',
          { title: 'Legenda da imagem', placeholder: 'Figura 1.1: ...', confirmLabel: 'Inserir imagem' }
        );
        if (captionRaw === null) {
          e.target.value = '';
          return;
        }
        try {
          showToast('Enviando imagem para a página...', 'info');
          const url = await db.uploadBookImage(state.user.id, state.activeBook.id, file);
          const safeAlt = (captionRaw || '').replace(/[\]\[\r\n]/g, ' ').trim();
          const snippet = `\n\n![${safeAlt}](${url})\n\n`;
          const ta = stageElement.querySelector('#page-editor-textarea');
          if (ta) {
            const start = ta.selectionStart ?? ta.value.length;
            const end = ta.selectionEnd ?? ta.value.length;
            ta.value = ta.value.slice(0, start) + snippet + ta.value.slice(end);
            state.editorContent = ta.value;
            state.isDirty = true;
            const previewEl = stageElement.querySelector('#page-editor-live-preview');
            if (previewEl) {
              previewEl.innerHTML = renderEditorialHtml(state.editorContent);
              hydrateEditorialDiagrams(previewEl).catch(() => {});
            }
            const nextPos = start + snippet.length;
            ta.focus();
            ta.setSelectionRange(nextPos, nextPos);
          } else {
            state.editorContent = (state.editorContent || '') + snippet;
            state.isDirty = true;
            render();
          }
          await saveCurrentPageIfNeeded(true);
          showToast('Imagem inserida na página!', 'success');
        } catch (err) {
          showToast(err.message || 'Erro ao enviar imagem.', 'error');
        }
        e.target.value = '';
        return;
      }

      if (e.target.id === 'input-cover-upload' && state.activeBook && state.user) {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
          showToast('Selecione um arquivo de imagem válido.', 'error');
          return;
        }
        if (file.size > 10 * 1024 * 1024) {
          showToast('Imagem muito grande. Escolha um arquivo de até 10 MB.', 'error');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          state.showCoverModal = true;
          state.coverCropDataUrl = String(reader.result || '');
          state.coverCropZoom = 1;
          state.coverCropX = 0;
          state.coverCropY = 0;
          render();
        };
        reader.readAsDataURL(file);
        e.target.value = '';
        return;
      }
      if (e.target.id === 'input-pdf-replace' && state.activeBook && state.user) {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          showToast('Enviando novo PDF...', 'info');
          state.activeBook = await db.uploadBookPdf(state.user.id, state.activeBook.id, file);
          showToast('PDF atualizado com sucesso!', 'success');
          render();
        } catch (err) {
          showToast(err.message || 'Erro ao enviar PDF.', 'error');
        }
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'submit',
    async (e) => {
      e.preventDefault();

      if (e.target.id === 'form-activate-author') {
        if (!state.user) return;
        const fd = new FormData(e.target);
        const isTechTrack = state.authorModalTrack === 'tecnico';
        const authorName = String(fd.get('author_name') || '').trim();
        const rawCpf = String(fd.get('author_cpf') || '').trim();
        const docFile = isTechTrack ? fd.get('author_document') : null;

        if (!isValidCpf(rawCpf)) {
          showToast('CPF inválido. Confira todos os 11 dígitos e tente novamente.', 'error');
          return;
        }

        if (isTechTrack && (!docFile || !docFile.size) && !state.profile?.author_document_url) {
          showToast('Envie o comprovante de vínculo/formação (foto ou PDF) para concluir.', 'error');
          return;
        }

        try {
          let uploadedDocPath = undefined;
          if (isTechTrack && docFile && docFile.size > 0) {
            showToast('Enviando comprovante com segurança...', 'info');
            uploadedDocPath = await db.uploadAuthorDocument(state.user.id, docFile);
          }

          const currentStatus = state.profile?.author_verification_status;
          const nextVerificationStatus = isTechTrack
            ? uploadedDocPath
              ? 'pending_review'
              : currentStatus === 'verified'
                ? 'verified'
                : 'pending_review'
            : currentStatus === 'verified'
              ? 'verified'
              : 'pending_review';

          const updatedProfile = await db.saveAuthorProfile(state.user.id, {
            fullName: authorName,
            authorCpf: rawCpf,
            authorArea: fd.get('author_area'),
            studyStatus: isTechTrack ? fd.get('author_study_status') : null,
            qualification: isTechTrack ? fd.get('author_qualification') : null,
            semester: isTechTrack && fd.get('author_study_status') === 'cursando' ? fd.get('author_semester') : null,
            course: isTechTrack ? fd.get('author_course') : null,
            institution: isTechTrack ? fd.get('author_institution') : null,
            registry: isTechTrack ? fd.get('author_registry') : null,
            documentUrl: uploadedDocPath,
            verificationStatus: nextVerificationStatus,
          });
          state.profile = updatedProfile;
          if (store?.setState) {
            store.setState({ profile: updatedProfile });
          }
          markAuthorActivated();
          state.showAuthorActivationModal = false;
          if (state.tab !== 'estudio') {
            state.tab = 'estudio';
            state.activeBook = null;
            pushEditorialHistory();
          }
          showToast('Perfil de Autor ativado! Comprovante enviado para análise.', 'success');
          await loadMyBooks();
        } catch (err) {
          showToast(err.message || 'Erro ao salvar perfil de autor.', 'error');
        }
        return;
      }

      if (e.target.id === 'form-create-book') {
        if (!state.user) return;
        const fd = new FormData(e.target);
        const selectedCats =
          Array.isArray(state.createCategories) && state.createCategories.length
            ? state.createCategories.slice(0, 3)
            : [TECHNICAL_CATEGORIES[0]];
        const category = selectedCats[0];
        const isTech = selectedCats.some((c) => isTechnicalCategory(c));
        const isPdf = state.createSourceType === 'pdf';
        const pdfFile = isPdf ? fd.get('pdf_file') : null;

        if (isPdf && (!pdfFile || !pdfFile.size)) {
          showToast('Selecione um arquivo PDF válido.', 'error');
          return;
        }
        if (!isPdf && !state.createDraft?.bookFormat) {
          showToast('Escolha o formato (tamanho) do livro antes de continuar.', 'error');
          return;
        }

        const p = state.profile || {};
        const authorName =
          p.full_name ||
          state.user?.user_metadata?.full_name ||
          state.user?.email?.split('@')[0] ||
          'Autor EloLume';

        try {
          let created = await db.createBook({
            authorId: state.user.id,
            authorName,
            title: String(fd.get('title') || state.createDraft?.title || '').trim(),
            subtitle: String(fd.get('subtitle') || state.createDraft?.subtitle || '').trim(),
            synopsis: String(fd.get('synopsis') || state.createDraft?.synopsis || '').trim(),
            category,
            categories: selectedCats,
            sourceType: isPdf ? 'pdf' : 'studio',
            copyrightDeclaration: isPdf ? fd.get('copyright_declaration') : null,
            allowDownload: isPdf ? Boolean(fd.get('allow_download')) : false,
            authorStudyStatus: isTech ? p.author_study_status : null,
            authorQualification: isTech ? p.author_qualification : null,
            authorCourse: isTech ? p.author_course : null,
            authorInstitution: isTech ? p.author_institution : null,
            authorRegistry: isTech ? p.author_registry : null,
            requiresEndorsement: isTech,
            requiredEndorsements: isTech ? 5 : 0,
          });

          const chosenFormat = state.createDraft?.bookFormat || 'leitura_14x21';
          if (!isPdf && created?.id) {
            const { error: fmtErr } = await supabase
              .from('books')
              .update({ book_format: chosenFormat })
              .eq('id', created.id);
            if (!fmtErr) {
              created = { ...created, book_format: chosenFormat };
            }
            try {
              const introChap = await db.createChapter({
                bookId: created.id,
                title: 'Introdução',
                chapterNumber: 0,
                sectionType: 'introduction',
              });
              if (introChap?.id) {
                await db.createPage({
                  chapterId: introChap.id,
                  pageNumber: 1,
                  content: '',
                });
              }
            } catch (_) {}
          }

          if (isPdf && pdfFile) {
            showToast('Enviando PDF para a nuvem...', 'info');
            created = await db.uploadBookPdf(state.user.id, created.id, pdfFile);
          }

          state.showCreateForm = false;
          state.createDraft = {
            title: '',
            subtitle: '',
            synopsis: '',
            bookFormat: '',
            copyrightDeclaration: 'original_author',
            allowDownload: false,
          };
          state.createCategories = [TECHNICAL_CATEGORIES[0]];
          showToast(isPdf ? 'PDF enviado e obra criada!' : 'Livro criado na nuvem!', 'success');
          await openBookInStudio(created);
        } catch (err) {
          showToast(err.message || 'Erro ao criar obra.', 'error');
        }
        return;
      }

      if (e.target.id === 'form-add-pdf-bookmark' && state.readerMode && state.user) {
        const fd = new FormData(e.target);
        const pageNumber = Number(fd.get('bm_page'));
        const label = String(fd.get('bm_label') || '');
        if (!pageNumber || pageNumber < 1) return;
        try {
          const bm = await db.createPdfBookmark({
            userId: state.user.id,
            bookId: state.readerMode.book.id,
            pageNumber,
            label,
          });
          state.readerMode.bookmarks = [...state.readerMode.bookmarks, bm].sort(
            (a, b) => a.page_number - b.page_number
          );
          state.readerMode.pdfPage = pageNumber;
          render();
          showToast(`Marcador salvo na página ${pageNumber}!`, 'success');
        } catch (err) {
          showToast(err.message || 'Erro ao salvar marcador.', 'error');
        }
        return;
      }

      if (e.target.id === 'form-add-chapter' && state.activeBook) {
        const fd = new FormData(e.target);
        const title = String(fd.get('chapter_title') || '').trim();
        if (!title) return;
        const regularChapters = state.structure.chapters.filter(
          (c) => c.section_type === 'chapter' && c.chapter_number >= 1 && c.chapter_number < 9999
        );
        const maxNum = regularChapters.reduce((m, c) => Math.max(m, c.chapter_number), 0);
        await createSectionWithFirstPage({
          sectionType: 'chapter',
          title,
          chapterNumber: maxNum + 1,
        });
        return;
      }

      if (e.target.id === 'form-edit-book' && state.activeBook) {
        const fd = new FormData(e.target);
        try {
          state.activeBook = await db.updateBook(state.activeBook.id, {
            title: String(fd.get('title') || '').trim(),
            subtitle: String(fd.get('subtitle') || '').trim() || null,
            synopsis: String(fd.get('synopsis') || '').trim() || null,
            book_format: String(fd.get('book_format') || state.activeBook.book_format || 'leitura_14x21'),
          });
          state.studioView = 'overview';
          showToast('Dados do livro atualizados!', 'success');
          render();
        } catch (err) {
          showToast(err.message || 'Erro ao atualizar dados.', 'error');
        }
        return;
      }

      if (e.target.id === 'form-add-reference' && state.activeBook) {
        const fd = new FormData(e.target);
        const title = String(fd.get('ref_title') || '').trim();
        if (!title) return;
        try {
          await db.createBookReference({
            bookId: state.activeBook.id,
            title,
            url: fd.get('ref_url'),
            notes: fd.get('ref_notes'),
            position: state.structure.references.length + 1,
          });
          await refreshActiveStructure();
          render();
          showToast('Referência adicionada!', 'success');
        } catch (err) {
          showToast(err.message || 'Erro ao adicionar referência.', 'error');
        }
        return;
      }

      if (e.target.id === 'form-editor-quick-chapter' && state.activeBook) {
        const fd = new FormData(e.target);
        const title = String(fd.get('chapter_title') || '').trim();
        if (!title) return;
        const saved = await saveCurrentPageIfNeeded(true);
        if (!saved) return;
        const regularCount = state.structure.chapters.filter(
          (c) => c.section_type === 'chapter' && c.chapter_number >= 1 && c.chapter_number < 9999
        ).length;
        try {
          const { ch, pg } = await createSectionWithFirstPage({
            sectionType: 'chapter',
            title,
            chapterNumber: regularCount + 1,
          });
          state.editorChapterMenuOpen = false;
          await openPageInEditor(ch.id, pg.id);
          showToast(`Capítulo "${title}" criado.`, 'success');
        } catch (err) {
          showToast(err.message || 'Erro ao criar capítulo.', 'error');
        }
        return;
      }

      if (e.target.id === 'form-publish-terms' && state.activeBook) {
        try {
          state.activeBook = await db.publishBookWithTerms(state.activeBook.id, {
            termsVersion: 'v1.0',
          });
          state.showTermsModal = false;
          showToast('Livro publicado na Biblioteca Viva!', 'success');
          render();
        } catch (err) {
          showToast(err.message || 'Erro ao publicar livro.', 'error');
        }
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'focusout',
    (e) => {
      if (e.target.id === 'page-editor-textarea' && state.isDirty) {
        saveCurrentPageIfNeeded(true);
      }
    },
    { signal }
  );

  window.addEventListener(
    'popstate',
    () => {
      if (window.location.pathname.startsWith('/editorial')) {
        saveCurrentPageIfNeeded(true).finally(() => {
          restoreFromUrl();
        });
      }
    },
    { signal }
  );

  let unsubscribe = null;
  if (typeof store?.subscribe === 'function') {
    unsubscribe = store.subscribe(() => {
      const prevId = state.user?.id;
      const prevAuthor = Boolean(state.isAuthorActivated);
      syncUserFromStore();
      const params = new URLSearchParams(window.location.search);
      const isStudioUrl = params.get('tab') === 'estudio';
      const userJustArrived = state.user?.id && state.user.id !== prevId;
      const authorJustArrived = !prevAuthor && state.isAuthorActivated && isStudioUrl && !state.activeBook;
      if (userJustArrived) {
        loadUserInstitutions();
      }
      if (
        (userJustArrived && !state.showCreateForm) ||
        authorJustArrived
      ) {
        if (isStudioUrl || state.tab === 'estudio') {
          restoreFromUrl();
        }
      }
    });
  }

  stageElement.addEventListener(
    'input',
    (e) => {
      const inp = e.target.closest('[data-inst-input]');
      if (!inp) return;
      const field = inp.dataset.instInput;
      if (field === 'search') {
        state.instCuratorSearch = inp.value;
        render();
        const nextEl = stageElement.querySelector('[data-inst-input="search"]');
        if (nextEl) {
          nextEl.focus();
          nextEl.setSelectionRange(nextEl.value.length, nextEl.value.length);
        }
      } else if (field === 'shelf') {
        state.instCuratorShelf = inp.value;
      } else if (field === 'note') {
        state.instCuratorNote = inp.value;
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'change',
    async (e) => {
      const sel = e.target.closest('[data-action="change-active-institution"]');
      if (!sel) return;
      state.activeInstitutionId = sel.value || null;
      state.instShelfFilter = 'Todas';
      await loadInstitutionLibrary();
    },
    { signal }
  );

  syncUserFromStore();
  const initialParams = new URLSearchParams(window.location.search);
  if (initialParams.get('scope') === 'institution') {
    state.libraryScope = 'institution';
  }
  await restoreFromUrl();
  loadUserInstitutions();

  // Arrastar divisória central entre Editor e Pré-visualização
  stageElement.addEventListener(
    'pointerdown',
    (e) => {
      const divider = e.target.closest('#editor-split-divider');
      if (!divider) return;
      const containerEl = stageElement.querySelector('#editor-split-container');
      const leftPane = stageElement.querySelector('#editor-pane-left');
      const rightPane = stageElement.querySelector('#editor-pane-right');
      if (!containerEl || !leftPane || !rightPane) return;

      e.preventDefault();
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'col-resize';

      const onMove = (ev) => {
        const rect = containerEl.getBoundingClientRect();
        if (!rect.width) return;
        const rawPct = ((ev.clientX - rect.left) / rect.width) * 100;
        const clamped = Math.min(75, Math.max(25, rawPct));
        state.editorSplitPct = clamped;
        leftPane.style.width = `${clamped}%`;
        rightPane.style.width = `${100 - clamped}%`;
      };

      const onUp = () => {
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    { signal }
  );

  // Busca ao vivo vinda da barra global do topo na Biblioteca Viva
  let globalSearchTimer = null;
  window.addEventListener(
    'elolume:editorial-search',
    (e) => {
      const q = String(e?.detail?.query ?? '');
      state.searchQuery = q;
      if (state.tab === 'biblioteca' && !state.readerMode) {
        clearTimeout(globalSearchTimer);
        globalSearchTimer = setTimeout(() => {
          loadBiblioteca();
        }, 220);
      }
    },
    { signal }
  );

  // Tecla Esc fecha menus suspensos ou sai do modo Tela Cheia
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape') return;
      if (state.showInstCuratorModal) {
        state.showInstCuratorModal = false;
        render();
        return;
      }
      if (state.coverLightboxBook) {
        state.coverLightboxBook = null;
        render();
        return;
      }
      if (state.studioBooksMenuOpen || state.studioActionsMenuOpen) {
        state.studioBooksMenuOpen = false;
        state.studioActionsMenuOpen = false;
        render();
        return;
      }
      if (state.editorChapterMenuOpen) {
        state.editorChapterMenuOpen = false;
        render();
        return;
      }
      if (state.editorFullscreen) {
        state.editorFullscreen = false;
        applySidebarVisibility(false);
        exitBrowserFullscreenIfActive();
        render();
      }
    },
    { signal }
  );

  document.addEventListener(
    'fullscreenchange',
    () => {
      if (!document.fullscreenElement && state.editorFullscreen) {
        state.editorFullscreen = false;
        applySidebarVisibility(false);
        if (state.studioView === 'editor') render();
      }
    },
    { signal }
  );

  return () => {
    clearTimeout(globalSearchTimer);
    controller.abort();
    if (typeof unsubscribe === 'function') unsubscribe();
    // Garante restauração completa do cabeçalho, trava 100dvh e menu lateral ao sair do módulo editorial
    state.editorFullscreen = false;
    state.editorChapterMenuOpen = false;
    state.studioBooksMenuOpen = false;
    state.studioActionsMenuOpen = false;
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('elolume-editor-lock');
      document.body.classList.remove('elolume-editor-lock');
    }
    if (stageElement) {
      stageElement.classList.remove('is-editor-stage');
    }
    applySidebarVisibility(false);
    exitBrowserFullscreenIfActive();
    if (store?.setState) {
      if (typeof coverCropStageCleanup === 'function') {
        coverCropStageCleanup();
        coverCropStageCleanup = null;
      }
      store.setState({ hideHeader: false });
    }
  };
}
