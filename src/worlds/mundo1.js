import { escapeText } from '../core/sanitize.js';
import { showToast } from '../components/toast.js';

const CATEGORIES = [
  'Geral / Literatura',
  'Engenharia',
  'Ciência',
  'Medicina',
  'Direito',
  'Tecnologia',
  'Educação',
];

const STATUS_BADGE = {
  draft: { label: 'Rascunho (Privado)', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/40' },
  in_review: { label: 'Em Endosso', cls: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40' },
  published: { label: 'Publicado', cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  archived: { label: 'Arquivado', cls: 'bg-slate-700/60 text-slate-300 border-slate-600' },
};

export function mount(container, { store, services }) {
  const controller = new AbortController();
  const { signal } = controller;

  let activeTab = 'studio'; // 'library' | 'studio'
  let publishedBooks = [];
  let myBooks = [];
  let searchQuery = '';
  let loading = false;
  let lastUserId = store.getState().user?.id || null;

  // Estado do Estúdio (Pastas -> Páginas)
  let selectedBook = null;
  let chapters = [];
  let pagesByChapter = {};
  let expandedChapterId = null;
  let selectedPage = null;

  // Estado do Leitor (Biblioteca Viva)
  let readingBook = null;
  let readerChapters = [];
  let readerPages = [];
  let readerChapterIdx = 0;
  let readerPageIdx = 0;
  let fontSize = 17;
  let highContrast = false;

  async function loadInitial() {
    const user = store.getState().user;
    if (!user) {
      publishedBooks = [];
      myBooks = [];
      render();
      return;
    }

    loading = true;
    render();
    try {
      const [pub, mine] = await Promise.all([
        services.db.listPublishedBooks(),
        services.db.listMyBooks(user.id),
      ]);
      publishedBooks = pub;
      myBooks = mine;
    } catch (err) {
      showToast(`Erro ao carregar Editorial: ${err.message}`, 'error');
    } finally {
      loading = false;
      render();
    }
  }

  async function openStudioBook(book) {
    selectedBook = book;
    selectedPage = null;
    expandedChapterId = null;
    pagesByChapter = {};
    render();

    try {
      chapters = await services.db.listBookChapters(book.id);
      if (chapters.length > 0) {
        expandedChapterId = chapters[0].id;
        pagesByChapter[chapters[0].id] = await services.db.listChapterPages(chapters[0].id);
        selectedPage = pagesByChapter[chapters[0].id][0] || null;
      }
    } catch (err) {
      showToast(`Erro ao abrir capítulos: ${err.message}`, 'error');
    }
    render();
  }

  async function toggleChapterFolder(chapterId) {
    if (expandedChapterId === chapterId) {
      expandedChapterId = null;
      render();
      return;
    }
    expandedChapterId = chapterId;
    if (!pagesByChapter[chapterId]) {
      try {
        pagesByChapter[chapterId] = await services.db.listChapterPages(chapterId);
      } catch (err) {
        showToast(`Erro ao carregar páginas: ${err.message}`, 'error');
      }
    }
    render();
  }

  async function openReaderBook(book) {
    readingBook = book;
    readerChapterIdx = 0;
    readerPageIdx = 0;
    readerChapters = [];
    readerPages = [];
    render();

    try {
      readerChapters = await services.db.listBookChapters(book.id);
      if (readerChapters.length > 0) {
        readerPages = await services.db.listChapterPages(readerChapters[0].id);
      }
    } catch (err) {
      showToast(`Erro ao abrir obra: ${err.message}`, 'error');
    }
    render();
  }

  function renderStudioEditor() {
    const badge = STATUS_BADGE[selectedBook.status] || STATUS_BADGE.draft;

    const folderTree = chapters.length
      ? chapters
          .map((ch) => {
            const isOpen = expandedChapterId === ch.id;
            const chPages = pagesByChapter[ch.id] || [];
            const pagesHtml = isOpen
              ? `
                <div class="pl-4 mt-1.5 space-y-1 border-l border-slate-700/80 ml-2.5">
                  ${chPages
                    .map((pg) => {
                      const active = selectedPage?.id === pg.id;
                      const cls = active
                        ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                        : 'text-slate-300 hover:bg-slate-800/80 border-transparent';
                      return `
                        <div class="flex items-center gap-1">
                          <button type="button" data-select-page="${pg.id}" data-chapter-id="${ch.id}" class="flex-1 text-left px-2.5 py-1.5 rounded-lg text-xs border transition truncate ${cls}">
                            Pág. ${pg.page_number}: ${escapeText(pg.title || 'Sem título')}
                          </button>
                          <button type="button" data-del-page="${pg.id}" data-chapter-id="${ch.id}" class="text-[11px] text-rose-400 hover:text-rose-300 px-1.5" title="Excluir página">×</button>
                        </div>
                      `;
                    })
                    .join('')}
                  <button type="button" data-add-page="${ch.id}" class="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-cyan-300 hover:bg-cyan-500/10 transition">
                    + Nova Página
                  </button>
                </div>
              `
              : '';

            return `
              <div class="rounded-xl bg-slate-950/60 border border-slate-800 p-2">
                <div class="flex items-center justify-between gap-1">
                  <button type="button" data-toggle-chapter="${ch.id}" class="flex-1 text-left text-xs font-semibold text-white flex items-center gap-1.5 truncate">
                    <span>${isOpen ? '📂' : '📁'}</span>
                    <span class="truncate">Cap. ${ch.chapter_number} — ${escapeText(ch.title)}</span>
                  </button>
                  <button type="button" data-del-chapter="${ch.id}" class="text-[11px] text-rose-400 hover:text-rose-300 px-1.5" title="Excluir capítulo">×</button>
                </div>
                ${pagesHtml}
              </div>
            `;
          })
          .join('')
      : `<p class="text-xs text-slate-400">Nenhum capítulo criado. Crie a pasta do Capítulo 1 abaixo.</p>`;

    let publishActionBtn = '';
    if (selectedBook.status === 'draft') {
      publishActionBtn = selectedBook.requires_endorsement
        ? `<button type="button" data-set-status="in_review" class="px-3.5 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold transition">Enviar para Endosso (${selectedBook.required_endorsements} especialistas)</button>`
        : `<button type="button" data-set-status="published" class="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition">Publicar Livro</button>`;
    } else if (selectedBook.status === 'published' || selectedBook.status === 'in_review') {
      publishActionBtn = `<button type="button" data-set-status="draft" class="px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-semibold transition">Voltar para Rascunho</button>`;
    }

    const words = selectedPage?.content ? selectedPage.content.trim().split(/\s+/).filter(Boolean).length : 0;

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-slate-800 bg-slate-900/80">
          <div class="flex items-center gap-3">
            <button type="button" id="studio-back-btn" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200">← Meus Livros</button>
            <div>
              <h2 class="text-base font-bold text-white">${escapeText(selectedBook.title)}</h2>
              <p class="text-xs text-slate-400">${escapeText(selectedBook.category)} • Salvo na nuvem</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold border ${badge.cls}">${badge.label}</span>
            ${publishActionBtn}
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <aside class="lg:col-span-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-xs font-bold uppercase tracking-wider text-cyan-300">Pastas de Capítulos</h3>
              <span class="text-[11px] text-slate-400">${chapters.length} cap.</span>
            </div>
            <div class="space-y-2 max-h-96 overflow-y-auto">${folderTree}</div>
            <form id="new-chapter-form" class="pt-2 border-t border-slate-800 flex gap-2">
              <input id="new-chapter-title" type="text" required placeholder="Título do novo capítulo..." class="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400" />
              <button type="submit" class="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs">+ Cap.</button>
            </form>
          </aside>

          <div class="lg:col-span-8 rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
            ${
              selectedPage
                ? `
                <form id="page-editor-form" class="space-y-3">
                  <div class="flex items-center justify-between gap-2">
                    <input id="page-title-input" type="text" value="${escapeText(selectedPage.title || '')}" placeholder="Título da página" class="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm font-semibold text-white focus:outline-none focus:border-cyan-400" />
                    <span class="text-xs text-slate-400 shrink-0">${words} palavras</span>
                  </div>
                  <textarea id="page-content-input" rows="14" placeholder="Escreva o conteúdo desta página aqui..." class="w-full rounded-xl bg-slate-950 border border-slate-700 p-4 text-sm text-slate-100 leading-relaxed font-serif focus:outline-none focus:border-cyan-400">${escapeText(selectedPage.content || '')}</textarea>
                  <div class="flex items-center justify-between">
                    <span class="text-[11px] text-slate-400">Visível apenas para você enquanto estiver em Rascunho.</span>
                    <button type="submit" class="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition">
                      Salvar Página na Nuvem
                    </button>
                  </div>
                </form>
              `
                : `
                <div class="h-72 flex flex-col items-center justify-center text-center text-slate-400 space-y-2">
                  <p class="text-sm font-semibold text-slate-200">Selecione ou crie uma página na pasta do capítulo</p>
                  <p class="text-xs max-w-sm">Tudo o que você salvar aqui fica sincronizado na nuvem para continuar de qualquer aparelho.</p>
                </div>
              `
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderReader() {
    const currentChapter = readerChapters[readerChapterIdx];
    const currentPage = readerPages[readerPageIdx];
    const surfaceCls = highContrast ? 'bg-black text-amber-100 border-amber-400' : 'bg-slate-950/90 text-slate-100 border-slate-800';

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-slate-800 bg-slate-900/80">
          <div class="flex items-center gap-3">
            <button type="button" id="reader-back-btn" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200">← Biblioteca Viva</button>
            <div>
              <h2 class="text-base font-bold text-white">${escapeText(readingBook.title)}</h2>
              <p class="text-xs text-slate-400">Por ${escapeText(readingBook.author)} • ${escapeText(readingBook.category)}</p>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" id="font-dec-btn" class="px-2.5 py-1 rounded bg-slate-800 text-xs text-white">A-</button>
            <button type="button" id="font-inc-btn" class="px-2.5 py-1 rounded bg-slate-800 text-xs text-white">A+</button>
            <button type="button" id="contrast-btn" class="px-2.5 py-1 rounded bg-slate-800 text-xs text-white">Contraste</button>
            <button type="button" id="speak-btn" class="px-2.5 py-1 rounded bg-cyan-500/20 border border-cyan-400/40 text-xs text-cyan-200">Ouvir</button>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <aside class="lg:col-span-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-2">
            <h3 class="text-xs font-bold uppercase tracking-wider text-cyan-300">Capítulos</h3>
            ${
              readerChapters.length
                ? readerChapters
                    .map(
                      (ch, i) => `
                  <button type="button" data-reader-ch="${i}" class="w-full text-left px-3 py-2 rounded-lg text-xs transition ${
                    i === readerChapterIdx ? 'bg-cyan-500/20 text-cyan-200 font-semibold' : 'text-slate-300 hover:bg-slate-800'
                  }">
                    Cap. ${ch.chapter_number}: ${escapeText(ch.title)}
                  </button>`
                    )
                    .join('')
                : `<p class="text-xs text-slate-400">Esta obra ainda não possui capítulos.</p>`
            }
          </aside>

          <article class="lg:col-span-9 rounded-2xl border p-6 space-y-4 ${surfaceCls}">
            ${
              currentPage
                ? `
                <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h3 class="text-sm font-bold text-cyan-300">${escapeText(currentChapter?.title || '')} — ${escapeText(currentPage.title || `Página ${currentPage.page_number}`)}</h3>
                  <span class="text-xs text-slate-400">Página ${readerPageIdx + 1} de ${readerPages.length}</span>
                </div>
                <div class="font-serif whitespace-pre-line leading-relaxed" style="font-size: ${fontSize}px">${escapeText(currentPage.content || '(Página em branco)')}</div>
                <div class="pt-4 border-t border-slate-800 flex justify-between">
                  <button type="button" id="prev-page-btn" ${readerPageIdx === 0 ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg bg-slate-800 disabled:opacity-40 text-xs text-white">← Página anterior</button>
                  <button type="button" id="next-page-btn" ${readerPageIdx >= readerPages.length - 1 ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg bg-cyan-500 disabled:opacity-40 text-xs font-bold text-slate-950">Próxima página →</button>
                </div>
              `
                : `<p class="text-sm text-slate-400">Nenhuma página publicada neste capítulo ainda.</p>`
            }
          </article>
        </div>
      </div>
    `;
  }

  function render() {
    const user = store.getState().user;

    if (!user) {
      container.innerHTML = `
        <section class="p-8 rounded-2xl border border-cyan-500/30 bg-slate-900/75 text-center space-y-2">
          <h1 class="text-xl font-bold text-white">Mundo Editorial</h1>
          <p class="text-sm text-slate-400">Entre na sua conta para acessar a Biblioteca Viva e o Estúdio do Autor na nuvem.</p>
        </section>
      `;
      return;
    }

    if (selectedBook) {
      container.innerHTML = renderStudioEditor();
      return;
    }

    if (readingBook) {
      container.innerHTML = renderReader();
      return;
    }

    const filteredPublished = publishedBooks.filter((b) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        (b.category || '').toLowerCase().includes(q)
      );
    });

    const studioTabHtml = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form id="create-book-form" class="lg:col-span-4 p-5 rounded-2xl border border-slate-800 bg-slate-900/80 space-y-3 h-fit">
          <h2 class="text-sm font-bold text-white">Criar Novo Livro (Rascunho Privado)</h2>
          <input id="book-title-input" type="text" required placeholder="Título do livro" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400" />
          <select id="book-cat-input" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-400">
            ${CATEGORIES.map((c) => `<option value="${escapeText(c)}">${escapeText(c)}</option>`).join('')}
          </select>
          <textarea id="book-synopsis-input" rows="3" placeholder="Sinopse ou objetivo da obra..." class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"></textarea>
          <label class="flex items-start gap-2 text-xs text-slate-300 cursor-pointer">
            <input id="book-endorse-check" type="checkbox" class="mt-0.5 rounded border-slate-600" />
            <span>Obra técnica/científica (exige endosso de especialistas para publicar)</span>
          </label>
          <div class="flex items-center justify-between text-xs text-slate-400">
            <label for="book-endorse-count">Endossos necessários:</label>
            <input id="book-endorse-count" type="number" min="1" max="20" value="5" class="w-16 rounded-lg bg-slate-950 border border-slate-700 px-2 py-1 text-center text-white" />
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition">
            Criar Livro na Nuvem
          </button>
        </form>

        <div class="lg:col-span-8 space-y-3">
          <h2 class="text-sm font-bold text-white">Meus Livros no Estúdio (${myBooks.length})</h2>
          ${
            loading
              ? `<p class="text-sm text-slate-400">Carregando seus livros...</p>`
              : myBooks.length === 0
              ? `<div class="p-6 rounded-2xl border border-slate-800 bg-slate-900/50 text-sm text-slate-400">Você ainda não criou nenhum livro. Comece criando seu primeiro rascunho ao lado.</div>`
              : myBooks
                  .map((b) => {
                    const badge = STATUS_BADGE[b.status] || STATUS_BADGE.draft;
                    return `
                      <article class="p-4 rounded-2xl border border-slate-800 bg-slate-900/75 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div class="space-y-1">
                          <div class="flex flex-wrap items-center gap-2">
                            <h3 class="text-sm font-bold text-white">${escapeText(b.title)}</h3>
                            <span class="px-2 py-0.5 rounded-full text-[11px] border ${badge.cls}">${badge.label}</span>
                          </div>
                          <p class="text-xs text-slate-400">${escapeText(b.category)} ${b.requires_endorsement ? `• Meta: ${b.required_endorsements} endossos` : '• Publicação livre'}</p>
                          ${b.synopsis ? `<p class="text-xs text-slate-300">${escapeText(b.synopsis)}</p>` : ''}
                        </div>
                        <div class="flex items-center gap-2 shrink-0">
                          <button type="button" data-open-studio="${b.id}" class="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition">Abrir Estúdio</button>
                          <button type="button" data-del-book="${b.id}" class="px-2.5 py-2 rounded-xl text-xs text-rose-400 hover:bg-rose-500/10 transition">Excluir</button>
                        </div>
                      </article>
                    `;
                  })
                  .join('')
          }
        </div>
      </div>
    `;

    const libraryTabHtml = `
      <div class="space-y-4">
        <input id="library-search-input" type="search" value="${escapeText(searchQuery)}" placeholder="Buscar livro publicado por título, autor ou área..." class="w-full max-w-md rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-400" />
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          ${
            filteredPublished.length === 0
              ? `<div class="col-span-full p-6 rounded-2xl border border-slate-800 bg-slate-900/50 text-sm text-slate-400">Nenhum livro publicado ainda. Publique uma obra no Estúdio do Autor para vê-la aqui!</div>`
              : filteredPublished
                  .map(
                    (b) => `
                <article class="p-4 rounded-2xl border border-slate-800 bg-slate-900/75 flex flex-col justify-between gap-3">
                  <div class="space-y-1.5">
                    <span class="text-[11px] uppercase tracking-wider text-cyan-400 font-semibold">${escapeText(b.category)}</span>
                    <h3 class="text-base font-bold text-white">${escapeText(b.title)}</h3>
                    <p class="text-xs text-slate-400">Por ${escapeText(b.author)}</p>
                    ${b.synopsis ? `<p class="text-xs text-slate-300 line-clamp-3">${escapeText(b.synopsis)}</p>` : ''}
                  </div>
                  <button type="button" data-open-reader="${b.id}" class="w-full py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-bold transition">
                    Ler Obra →
                  </button>
                </article>
              `
                  )
                  .join('')
          }
        </div>
      </div>
    `;

    container.innerHTML = `
      <section class="space-y-5">
        <header class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span class="text-xs uppercase tracking-wider text-cyan-400 font-semibold">Mundo Editorial</span>
            <h1 class="text-2xl font-bold text-white mt-0.5">Biblioteca Viva & Estúdio do Autor</h1>
            <p class="text-sm text-slate-400">Escreva por pastas de capítulos na nuvem com rascunho privado via RLS.</p>
          </div>
          <div class="flex gap-2">
            <button type="button" data-tab="studio" class="px-4 py-2 rounded-xl text-xs font-bold border transition ${
              activeTab === 'studio' ? 'bg-cyan-500 text-slate-950 border-cyan-400' : 'bg-slate-900 text-slate-300 border-slate-700'
            }">Estúdio do Autor</button>
            <button type="button" data-tab="library" class="px-4 py-2 rounded-xl text-xs font-bold border transition ${
              activeTab === 'library' ? 'bg-cyan-500 text-slate-950 border-cyan-400' : 'bg-slate-900 text-slate-300 border-slate-700'
            }">Biblioteca Viva (${publishedBooks.length})</button>
          </div>
        </header>

        ${activeTab === 'studio' ? studioTabHtml : libraryTabHtml}
      </section>
    `;
  }

  container.addEventListener(
    'input',
    (event) => {
      if (event.target.id === 'library-search-input') {
        searchQuery = event.target.value;
        render();
      }
    },
    { signal }
  );

  container.addEventListener(
    'click',
    async (event) => {
      const tabBtn = event.target.closest('[data-tab]');
      if (tabBtn) {
        activeTab = tabBtn.dataset.tab;
        render();
        return;
      }

      if (event.target.id === 'studio-back-btn') {
        selectedBook = null;
        selectedPage = null;
        await loadInitial();
        return;
      }

      if (event.target.id === 'reader-back-btn') {
        window.speechSynthesis?.cancel();
        readingBook = null;
        render();
        return;
      }

      const openStudioBtn = event.target.closest('[data-open-studio]');
      if (openStudioBtn) {
        const book = myBooks.find((b) => b.id === openStudioBtn.dataset.openStudio);
        if (book) await openStudioBook(book);
        return;
      }

      const openReaderBtn = event.target.closest('[data-open-reader]');
      if (openReaderBtn) {
        const book = publishedBooks.find((b) => b.id === openReaderBtn.dataset.openReader);
        if (book) await openReaderBook(book);
        return;
      }

      const delBookBtn = event.target.closest('[data-del-book]');
      if (delBookBtn) {
        try {
          await services.db.deleteBook(delBookBtn.dataset.delBook);
          myBooks = myBooks.filter((b) => b.id !== delBookBtn.dataset.delBook);
          showToast('Livro removido.', 'info');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }

      const toggleChBtn = event.target.closest('[data-toggle-chapter]');
      if (toggleChBtn) {
        await toggleChapterFolder(toggleChBtn.dataset.toggleChapter);
        return;
      }

      const addPageBtn = event.target.closest('[data-add-page]');
      if (addPageBtn) {
        const chId = addPageBtn.dataset.addPage;
        const currentPages = pagesByChapter[chId] || [];
        const nextNum = currentPages.length ? Math.max(...currentPages.map((p) => p.page_number)) + 1 : 1;
        try {
          const created = await services.db.createPage({
            chapterId: chId,
            pageNumber: nextNum,
            title: `Página ${nextNum}`,
            content: '',
          });
          pagesByChapter[chId] = [...currentPages, created];
          selectedPage = created;
          showToast(`Página ${nextNum} criada na nuvem!`, 'success');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }

      const selPageBtn = event.target.closest('[data-select-page]');
      if (selPageBtn) {
        const chPages = pagesByChapter[selPageBtn.dataset.chapterId] || [];
        selectedPage = chPages.find((p) => p.id === selPageBtn.dataset.selectPage) || null;
        render();
        return;
      }

      const delPageBtn = event.target.closest('[data-del-page]');
      if (delPageBtn) {
        const chId = delPageBtn.dataset.chapterId;
        const pgId = delPageBtn.dataset.delPage;
        try {
          await services.db.deletePage(pgId);
          pagesByChapter[chId] = (pagesByChapter[chId] || []).filter((p) => p.id !== pgId);
          if (selectedPage?.id === pgId) selectedPage = null;
          showToast('Página removida.', 'info');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }

      const delChBtn = event.target.closest('[data-del-chapter]');
      if (delChBtn) {
        const chId = delChBtn.dataset.delChapter;
        try {
          await services.db.deleteChapter(chId);
          chapters = chapters.filter((c) => c.id !== chId);
          delete pagesByChapter[chId];
          if (expandedChapterId === chId) {
            expandedChapterId = null;
            selectedPage = null;
          }
          showToast('Capítulo removido.', 'info');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }

      const statusBtn = event.target.closest('[data-set-status]');
      if (statusBtn && selectedBook) {
        const targetStatus = statusBtn.dataset.setStatus;
        try {
          const updated = await services.db.updateBookStatus(selectedBook.id, targetStatus);
          selectedBook = { ...selectedBook, ...updated };
          const msg =
            targetStatus === 'published'
              ? 'Livro publicado na Biblioteca Viva!'
              : targetStatus === 'in_review'
              ? 'Livro enviado para Endosso de especialistas!'
              : 'Livro voltou para Rascunho privado.';
          showToast(msg, 'success');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }

      // Controles do Leitor
      const readerChBtn = event.target.closest('[data-reader-ch]');
      if (readerChBtn) {
        readerChapterIdx = Number(readerChBtn.dataset.readerCh);
        readerPageIdx = 0;
        try {
          readerPages = await services.db.listChapterPages(readerChapters[readerChapterIdx].id);
        } catch (err) {
          showToast(err.message, 'error');
        }
        render();
        return;
      }

      if (event.target.id === 'prev-page-btn' && readerPageIdx > 0) {
        readerPageIdx -= 1;
        render();
      } else if (event.target.id === 'next-page-btn' && readerPageIdx < readerPages.length - 1) {
        readerPageIdx += 1;
        render();
      } else if (event.target.id === 'font-dec-btn') {
        fontSize = Math.max(13, fontSize - 2);
        render();
      } else if (event.target.id === 'font-inc-btn') {
        fontSize = Math.min(26, fontSize + 2);
        render();
      } else if (event.target.id === 'contrast-btn') {
        highContrast = !highContrast;
        render();
      } else if (event.target.id === 'speak-btn') {
        const text = readerPages[readerPageIdx]?.content;
        if (text && window.speechSynthesis) {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(text);
          utter.lang = 'pt-BR';
          window.speechSynthesis.speak(utter);
        }
      }
    },
    { signal }
  );

  container.addEventListener(
    'submit',
    async (event) => {
      event.preventDefault();
      const { user, profile } = store.getState();
      if (!user) return;

      if (event.target.id === 'create-book-form') {
        const title = container.querySelector('#book-title-input').value.trim();
        const category = container.querySelector('#book-cat-input').value;
        const synopsis = container.querySelector('#book-synopsis-input').value;
        const requiresEndorsement = container.querySelector('#book-endorse-check').checked;
        const requiredEndorsements = container.querySelector('#book-endorse-count').value;
        if (!title) return;

        try {
          const created = await services.db.createBook({
            authorId: user.id,
            title,
            authorName: profile?.full_name || user.email,
            category,
            synopsis,
            requiresEndorsement,
            requiredEndorsements,
          });
          myBooks = [created, ...myBooks];
          showToast('Livro criado como Rascunho privado!', 'success');
          await openStudioBook(created);
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }

      if (event.target.id === 'new-chapter-form' && selectedBook) {
        const input = container.querySelector('#new-chapter-title');
        const title = input.value.trim();
        if (!title) return;
        const nextNum = chapters.length ? Math.max(...chapters.map((c) => c.chapter_number)) + 1 : 1;

        try {
          const created = await services.db.createChapter({
            bookId: selectedBook.id,
            chapterNumber: nextNum,
            title,
          });
          chapters = [...chapters, created];
          expandedChapterId = created.id;
          pagesByChapter[created.id] = [];
          showToast(`Pasta "Capítulo ${nextNum}" criada!`, 'success');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }

      if (event.target.id === 'page-editor-form' && selectedPage) {
        const title = container.querySelector('#page-title-input').value;
        const content = container.querySelector('#page-content-input').value;
        try {
          const saved = await services.db.savePage({ pageId: selectedPage.id, title, content });
          selectedPage = saved;
          const list = pagesByChapter[saved.chapter_id] || [];
          pagesByChapter[saved.chapter_id] = list.map((p) => (p.id === saved.id ? saved : p));
          showToast('Página salva na nuvem!', 'success');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
      }
    },
    { signal }
  );

  const unsubscribe = store.subscribe((state) => {
    const uid = state.user?.id || null;
    if (uid !== lastUserId) {
      lastUserId = uid;
      selectedBook = null;
      readingBook = null;
      loadInitial();
    }
  });

  loadInitial();

  return function unmount() {
    window.speechSynthesis?.cancel();
    controller.abort();
    unsubscribe();
  };
}
