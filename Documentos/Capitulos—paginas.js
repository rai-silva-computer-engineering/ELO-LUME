// =========================================================================
// ETAPA 3: CAPÍTULOS COM MÚLTIPLAS PÁGINAS, NAVEGAÇÃO, 3D E SOM — COMPLETO
// =========================================================================

const PAGE_TURN_CONFIG = Object.freeze({
  animationDurationMs: 440,
  defaultSoundEnabled: true
});

/**
 * Normaliza uma página individual dentro de um capítulo.
 */
function normalizePageItem(page, pageIndex = 0, chapterId = 'ch') {
  const safeNumber = pageIndex + 1;
  return {
    id: String(page?.id || `${chapterId}-pg-${safeNumber}`),
    pageNumber: safeNumber,
    title: String(page?.title || `Página ${safeNumber}`).trim() || `Página ${safeNumber}`,
    status: page?.status === 'published' ? 'published' : 'draft',
    content: typeof page?.content === 'string' ? page.content : '',
    updatedAt: page?.updatedAt || new Date().toISOString()
  };
}

/**
 * Converte capítulo antigo (com `content` único) ou normaliza capítulo como "pasta"
 * contendo múltiplas páginas ordenadas (`pages`).
 */
function normalizeChapterWithPages(chapter, chapterIndex = 0) {
  const chId = String(chapter?.id || `ch-${Date.now()}-${chapterIndex}`);
  const title = String(chapter?.title || `Capítulo ${chapterIndex + 1}`).trim() || `Capítulo ${chapterIndex + 1}`;
  const order = Number.isFinite(chapter?.order) ? chapter.order : chapterIndex + 1;

  if (Array.isArray(chapter?.pages) && chapter.pages.length > 0) {
    const pages = chapter.pages.map((pg, idx) => normalizePageItem(pg, idx, chId));
    return { id: chId, title, order, pages };
  }

  const legacyContent = typeof chapter?.content === 'string' ? chapter.content : '';
  const legacyStatus = chapter?.status === 'published' ? 'published' : 'draft';

  return {
    id: chId,
    title,
    order,
    pages: [
      normalizePageItem(
        {
          id: `${chId}-pg-1`,
          title: 'Página 1',
          status: legacyContent ? legacyStatus : 'draft',
          content: legacyContent,
          updatedAt: chapter?.updatedAt || new Date().toISOString()
        },
        0,
        chId
      )
    ]
  };
}

/**
 * Normaliza toda a hierarquia Livro -> Capítulos -> Páginas.
 */
function normalizeBookHierarchy(book) {
  const rawChapters = Array.isArray(book?.chapters) ? book.chapters : [];
  const chapters = rawChapters
    .map((ch, idx) => normalizeChapterWithPages(ch, idx))
    .sort((a, b) => a.order - b.order)
    .map((ch, idx) => ({ ...ch, order: idx + 1 }));

  return {
    ...book,
    chapters
  };
}

/**
 * Cria uma nova página dentro de um capítulo específico e retorna o capítulo atualizado
 * junto com a nova página criada.
 */
function createPageInChapter(chapter, { title = '', status = 'draft', content = '' } = {}) {
  const normalizedCh = normalizeChapterWithPages(chapter);
  const nextNumber = normalizedCh.pages.length + 1;

  const newPage = normalizePageItem(
    {
      id: `${normalizedCh.id}-pg-${Date.now()}-${nextNumber}`,
      title: (title || `Página ${nextNumber}`).trim(),
      status: status === 'published' ? 'published' : 'draft',
      content: typeof content === 'string' ? content : '',
      updatedAt: new Date().toISOString()
    },
    nextNumber - 1,
    normalizedCh.id
  );

  const updatedPages = [...normalizedCh.pages, newPage].map((pg, idx) => ({
    ...pg,
    pageNumber: idx + 1
  }));

  return {
    chapter: { ...normalizedCh, pages: updatedPages },
    page: updatedPages[updatedPages.length - 1]
  };
}

/**
 * Atualiza conteúdo, título e/ou status (`draft` | `published`) de uma página específica.
 */
function updatePageInChapter(chapter, pageId, patch = {}) {
  const normalizedCh = normalizeChapterWithPages(chapter);
  let updatedPage = null;

  const pages = normalizedCh.pages.map((pg, idx) => {
    if (pg.id !== pageId) {
      return { ...pg, pageNumber: idx + 1 };
    }
    updatedPage = normalizePageItem(
      {
        ...pg,
        title: patch.title !== undefined ? String(patch.title).trim() : pg.title,
        content: patch.content !== undefined ? String(patch.content) : pg.content,
        status: patch.status !== undefined
          ? (patch.status === 'published' ? 'published' : 'draft')
          : pg.status,
        updatedAt: new Date().toISOString()
      },
      idx,
      normalizedCh.id
    );
    return updatedPage;
  });

  return {
    chapter: { ...normalizedCh, pages },
    page: updatedPage
  };
}

/**
 * Exclui uma página do capítulo e renumera automaticamente as páginas restantes.
 * Garante que o capítulo mantenha ao menos 1 página se `keepAtLeastOne = true`.
 */
function deletePageFromChapter(chapter, pageId, { keepAtLeastOne = true } = {}) {
  const normalizedCh = normalizeChapterWithPages(chapter);
  let remaining = normalizedCh.pages.filter(pg => pg.id !== pageId);

  if (remaining.length === 0 && keepAtLeastOne) {
    remaining = [
      normalizePageItem(
        {
          id: `${normalizedCh.id}-pg-1`,
          title: 'Página 1',
          status: 'draft',
          content: '',
          updatedAt: new Date().toISOString()
        },
        0,
        normalizedCh.id
      )
    ];
  }

  const renumbered = remaining.map((pg, idx) => ({
    ...pg,
    pageNumber: idx + 1
  }));

  return {
    chapter: { ...normalizedCh, pages: renumbered },
    nextSelectedPage: renumbered[0] || null
  };
}

/**
 * Move uma página para cima (`up`) ou para baixo (`down`) dentro da pasta do capítulo
 * e renumera todas as páginas em ordem.
 */
function movePageInChapter(chapter, pageId, direction = 'up') {
  const normalizedCh = normalizeChapterWithPages(chapter);
  const index = normalizedCh.pages.findIndex(pg => pg.id === pageId);
  if (index === -1) return { chapter: normalizedCh, moved: false };

  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= normalizedCh.pages.length) {
    return { chapter: normalizedCh, moved: false };
  }

  const copy = [...normalizedCh.pages];
  const [movedItem] = copy.splice(index, 1);
  copy.splice(targetIndex, 0, movedItem);

  const renumbered = copy.map((pg, idx) => ({
    ...pg,
    pageNumber: idx + 1,
    updatedAt: new Date().toISOString()
  }));

  return {
    chapter: { ...normalizedCh, pages: renumbered },
    moved: true,
    page: renumbered[targetIndex]
  };
}

/**
 * Achata todas as páginas de todos os capítulos em uma sequência contínua.
 * - `publishedOnly = true`: apenas páginas publicadas (leitor / e-reader).
 * - `publishedOnly = false`: todas as páginas (autor escrevendo ou revisando).
 */
function buildLinearPageSequence(book, { publishedOnly = true } = {}) {
  const normalizedBook = normalizeBookHierarchy(book);
  const sequence = [];

  for (const chapter of normalizedBook.chapters) {
    for (const page of chapter.pages) {
      if (publishedOnly && page.status !== 'published') continue;
      sequence.push({
        bookId: normalizedBook.id,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        chapterOrder: chapter.order,
        chapterPageCount: chapter.pages.length,
        pageId: page.id,
        pageNumber: page.pageNumber,
        pageTitle: page.title,
        status: page.status,
        content: page.content
      });
    }
  }

  return sequence;
}

/**
 * Resolve o destino de `Página anterior` (`prev`) ou `Próxima página` (`next`).
 */
function getAdjacentPage(book, currentPageId, direction = 'next', options = {}) {
  const sequence = buildLinearPageSequence(book, options);
  const currentIndex = sequence.findIndex(item => item.pageId === currentPageId);

  if (currentIndex === -1) {
    return {
      current: null,
      target: sequence[0] || null,
      hasPrev: false,
      hasNext: sequence.length > 0,
      index: -1,
      total: sequence.length
    };
  }

  const targetIndex = direction === 'prev' ? currentIndex - 1 : currentIndex + 1;
  const target = targetIndex >= 0 && targetIndex < sequence.length ? sequence[targetIndex] : null;

  return {
    current: sequence[currentIndex],
    target,
    hasPrev: currentIndex > 0,
    hasNext: currentIndex < sequence.length - 1,
    index: currentIndex,
    total: sequence.length
  };
}

/**
 * Gera som sutil de virar folha via Web Audio API (sem arquivo de áudio externo).
 */
function createPageTurnSoundEngine({ enabled = PAGE_TURN_CONFIG.defaultSoundEnabled } = {}) {
  let isEnabled = Boolean(enabled);
  let audioCtx = null;

  function ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  return {
    isEnabled() {
      return isEnabled;
    },
    setEnabled(val) {
      isEnabled = Boolean(val);
    },
    playPageFlip(direction = 'next') {
      if (!isEnabled) return;
      const ctx = ensureContext();
      if (!ctx) return;

      const duration = 0.16;
      const sampleRate = ctx.sampleRate;
      const frameCount = Math.floor(sampleRate * duration);
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < frameCount; i++) {
        const progress = i / frameCount;
        const envelope = Math.sin(Math.PI * progress) * (1 - progress * 0.45);
        data[i] = (Math.random() * 2 - 1) * envelope * 0.35;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(direction === 'next' ? 1450 : 1250, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(
        direction === 'next' ? 2300 : 950,
        ctx.currentTime + duration
      );
      filter.Q.value = 1.1;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start();
      noise.stop(ctx.currentTime + duration);
    }
  };
}

/**
 * Controlador de virada de página 3D com proteção contra cliques rápidos simultâneos.
 */
function createPageTurnAnimator({ soundEngine = null } = {}) {
  let isAnimating = false;

  return {
    isAnimating() {
      return isAnimating;
    },
    flip(element, direction = 'next', onSwapContent) {
      if (isAnimating) return false;

      if (!element) {
        if (typeof onSwapContent === 'function') onSwapContent();
        return true;
      }

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (soundEngine && typeof soundEngine.playPageFlip === 'function') {
        soundEngine.playPageFlip(direction);
      }

      if (prefersReducedMotion) {
        if (typeof onSwapContent === 'function') onSwapContent();
        return true;
      }

      isAnimating = true;
      const outAngle = direction === 'next' ? '-72deg' : '72deg';
      const inAngle = direction === 'next' ? '62deg' : '-62deg';
      const origin = direction === 'next' ? 'left center' : 'right center';
      const halfTime = Math.floor(PAGE_TURN_CONFIG.animationDurationMs / 2);

      element.style.transformOrigin = origin;
      element.style.transformStyle = 'preserve-3d';
      element.style.backfaceVisibility = 'hidden';
      element.style.transition = `transform ${halfTime}ms cubic-bezier(0.4, 0, 0.2, 1), opacity ${halfTime}ms ease`;
      element.style.transform = `perspective(1500px) rotateY(${outAngle})`;
      element.style.opacity = '0.2';

      window.setTimeout(() => {
        try {
          if (typeof onSwapContent === 'function') {
            onSwapContent();
          }
        } finally {
          element.style.transition = 'none';
          element.style.transformOrigin = direction === 'next' ? 'right center' : 'left center';
          element.style.transform = `perspective(1500px) rotateY(${inAngle})`;
          element.style.opacity = '0.2';

          void element.offsetWidth;

          element.style.transition = `transform ${halfTime}ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity ${halfTime}ms ease`;
          element.style.transform = 'perspective(1500px) rotateY(0deg)';
          element.style.opacity = '1';

          window.setTimeout(() => {
            element.style.transition = '';
            element.style.transform = '';
            element.style.opacity = '';
            element.style.transformOrigin = '';
            isAnimating = false;
          }, halfTime + 20);
        }
      }, halfTime);

      return true;
    }
  };
}
