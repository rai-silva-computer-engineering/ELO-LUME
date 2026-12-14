import { escapeText } from '../core/sanitize.js';
import { showToast } from '../components/toast.js';

const CATEGORY_RULES = [
  { name: 'Literatura / Ficção', requiresEndorsement: false, endorsements: 0 },
  { name: 'Biografia / Relato Pessoal', requiresEndorsement: false, endorsements: 0 },
  { name: 'Geral / Ensaio Livre', requiresEndorsement: false, endorsements: 0 },
  { name: 'Engenharia', requiresEndorsement: true, endorsements: 5 },
  { name: 'Ciência', requiresEndorsement: true, endorsements: 5 },
  { name: 'Teologia', requiresEndorsement: true, endorsements: 5 },
  { name: 'Medicina', requiresEndorsement: true, endorsements: 5 },
  { name: 'Direito', requiresEndorsement: true, endorsements: 5 },
  { name: 'Tecnologia', requiresEndorsement: true, endorsements: 5 },
  { name: 'Educação', requiresEndorsement: true, endorsements: 5 },
];

const STUDY_LEVELS = {
  cursando: ['Graduação', 'Pós-graduação / Especialização', 'Mestrado', 'Doutorado'],
  formado: ['Graduado', 'Especialista (Pós-graduado)', 'Mestre', 'Doutor (PhD)', 'Professor Universitário'],
};

const STATUS_BADGE = {
  draft: { label: 'Rascunho (Privado)', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/40' },
  in_review: { label: 'Em Avaliação', cls: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40' },
  published: { label: 'Publicado', cls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' },
  archived: { label: 'Arquivado', cls: 'bg-slate-700/60 text-slate-300 border-slate-600' },
};

function getCategoryRule(categoryName) {
  return CATEGORY_RULES.find((c) => c.name === categoryName) || CATEGORY_RULES[0];
}

function formatAuthorBadge(book) {
  const parts = [];
  if (book.author_study_status === 'cursando') {
    parts.push(`Cursando ${book.author_qualification || ''}`.trim());
  } else if (book.author_study_status === 'formado') {
    parts.push(book.author_qualification || 'Formado');
  } else if (book.author_qualification) {
    parts.push(book.author_qualification);
  }
  if (book.author_course) parts.push(book.author_course);
  if (book.author_institution) parts.push(book.author_institution);
  return parts.join(' • ');
}

function renderEditorialSeal(book) {
  if (book.is_featured) {
    return `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 border border-amber-300/60 text-amber-200">★ Selo Editorial EloLume • Em Destaque</span>`;
  }
  if (book.requires_endorsement) {
    return `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-800/90 border border-slate-600 text-slate-300">Publicação Independente • Não Revisada por Pares (${Number(book.endorsements_count || 0)}/${book.required_endorsements})</span>`;
  }
  return `<span class="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-800/80 border border-slate-700 text-slate-300">Publicação Independente</span>`;
}

export function mount(container, { store, services }) {
  const controller = new AbortController();
  const { signal } = controller;

  let activeTab = 'studio';
  let publishedBooks = [];
  let myBooks = [];
  let searchQuery = '';
  let loading = false;
  let lastUserId = store.getState().user?.id || null;

  let selectedBook = null;
  let chapters = [];
  let pagesByChapter = {};
  let expandedChapterId = null;
  let selectedPage = null;
  let showPublishModal = false;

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
    showPublishModal = false;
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

  function syncStudyStatusUI() {
    const statusSelect = container.querySelector('#book-study-status');
    const detailBox = container.querySelector('#study-detail-box');
    const levelLabel = container.querySelector('#book-qual-label');
    const levelSelect = container.querySelector('#book-qual-input');
    const courseInput = container.querySelector('#book-course-input');
    const registryBox = container.querySelector('#book-registry-box');
    if (!statusSelect || !detailBox || !levelSelect || !registryBox) return;

    const status = statusSelect.value;
    if (!status) {
      detailBox.classList.add('hidden');
      return;
    }

    detailBox.classList.remove('hidden');
    const options = STUDY_LEVELS[status] || [];
    levelSelect.innerHTML = options.map((opt) => `<option value="${escapeText(opt)}">${escapeText(opt)}</option>`).join('');

    if (status === 'cursando') {
      levelLabel.textContent = 'Nível em andamento';
      courseInput.placeholder = 'Curso / Área de estudo (ex.: Engenharia de Computação)';
      registryBox.classList.add('hidden');
    } else {
      levelLabel.textContent = 'Titulação concluída';
      courseInput.placeholder = 'Curso / Especialização (ex.: Engenharia Civil, Teologia)';
      registryBox.classList.remove('hidden');
    }
  }

  function syncCategoryFormUI() {
    const select = container.querySelector('#book-cat-input');
    const qualBox = container.querySelector('#author-qualification-box');
    const ruleHint = container.querySelector('#endorsement-rule-hint');
    if (!select || !qualBox || !ruleHint) return;

    const rule = getCategoryRule(select.value);
    if (rule.requiresEndorsement) {
      qualBox.classList.remove('hidden');
      ruleHint.className = 'p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-400/35 text-[11px] text-indigo-200 leading-relaxed';
      ruleHint.textContent = `Área técnica/acadêmica: informe sua formação. A obra entra inicialmente como Publicação Independente (Não Revisada por Pares) e recebe o Selo Editorial EloLume + Destaque ao atingir ${rule.endorsements} endossos de especialistas verificados.`;
      syncStudyStatusUI();
    } else {
      qualBox.classList.add('hidden');
      ruleHint.className = 'p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-[11px] text-emerald-200 leading-relaxed';
      ruleHint.textContent = 'Obra livre: não exige declaração de formação nem endosso. Ao publicar, você assina apenas o Termo Editorial.';
    }
  }

  function renderPublishTermsModal() {
    if (!showPublishModal || !selectedBook) return '';
    return `
      <div class="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
        <form id="publish-terms-form" class="w-full max-w-lg rounded-2xl border border-cyan-400/35 bg-slate-900 p-6 space-y-4 shadow-2xl">
          <div>
            <span class="text-[11px] uppercase tracking-wider text-cyan-400 font-bold">Normas Editoriais EloLume</span>
            <h3 class="text-lg font-bold text-white mt-0.5">Termo de Responsabilidade para Publicação</h3>
            <p class="text-xs text-slate-400 mt-1">Obra: <strong class="text-slate-200">${escapeText(selectedBook.title)}</strong></p>
          </div>

          <div class="space-y-3 text-xs text-slate-200">
            <label class="flex items-start gap-2.5 cursor-pointer">
              <input id="term-original" type="checkbox" required class="mt-0.5 rounded border-slate-600" />
              <span>Declaro que esta obra é de minha autoria original, não contém plágio e respeita direitos autorais de terceiros.</span>
            </label>
            <label class="flex items-start gap-2.5 cursor-pointer">
              <input id="term-sources" type="checkbox" required class="mt-0.5 rounded border-slate-600" />
              <span>Declaro que citei fontes e referências adequadas para afirmações técnicas, científicas ou acadêmicas apresentadas na obra.</span>
            </label>
            <label class="flex items-start gap-2.5 cursor-pointer">
              <input id="term-responsibility" type="checkbox" required class="mt-0.5 rounded border-slate-600" />
              <span>Assumo total responsabilidade pelo conteúdo publicado e estou ciente de que a obra será exibida com o selo <strong>Publicação Independente${selectedBook.requires_endorsement ? ' (Não Revisada por Pares)' : ''}</strong> até eventual conquista do Selo Editorial EloLume.</span>
            </label>
          </div>

          <div class="pt-2 flex items-center justify-end gap-2 border-t border-slate-800">
            <button type="button" id="cancel-publish-modal-btn" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200">Cancelar</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition">Assinar Termo e Publicar</button>
          </div>
        </form>
      </div>
    `;
  }

  function renderStudioEditor() {
    const badge = STATUS_BADGE[selectedBook.status] || STATUS_BADGE.draft;
    const qualSummary = formatAuthorBadge(selectedBook);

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

    const publishActionBtn =
      selectedBook.status === 'published'
        ? `<button type="button" data-set-status="draft" class="px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-semibold transition">Voltar para Rascunho</button>`
        : `<button type="button" id="open-publish-modal-btn" class="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition">Publicar Livro</button>`;

    const words = selectedPage?.content ? selectedPage.content.trim().split(/\s+/).filter(Boolean).length : 0;

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-slate-800 bg-slate-900/80">
          <div class="flex items-center gap-3">
            <button type="button" id="studio-back-btn" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200">← Meus Livros</button>
            <div>
              <h2 class="text-base font-bold text-white">${escapeText(selectedBook.title)}</h2>
              ${selectedBook.subtitle ? `<p class="text-xs text-cyan-300">${escapeText(selectedBook.subtitle)}</p>` : ''}
              <p class="text-[11px] text-slate-400 mt-0.5">
                ${escapeText(selectedBook.category)}${qualSummary ? ` • ${escapeText(qualSummary)}` : ''}
              </p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${selectedBook.status === 'published' ? renderEditorialSeal(selectedBook) : `<span class="px-2.5 py-1 rounded-full text-[11px] font-semibold border ${badge.cls}">${badge.label}</span>`}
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
                    <span class="text-[11px] text-slate-400">Enquanto estiver em Rascunho, ninguém além de você consegue ver.</span>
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
      ${renderPublishTermsModal()}
    `;
  }

  function renderReader() {
    const currentChapter = readerChapters[readerChapterIdx];
    const currentPage = readerPages[readerPageIdx];
    const qualSummary = formatAuthorBadge(readingBook);
    const surfaceCls = highContrast ? 'bg-black text-amber-100 border-amber-400' : 'bg-slate-950/90 text-slate-100 border-slate-800';

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-slate-800 bg-slate-900/80">
          <div class="flex items-center gap-3">
            <button type="button" id="reader-back-btn" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200">← Biblioteca Viva</button>
            <div class="space-y-0.5">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="text-base font-bold text-white">${escapeText(readingBook.title)}</h2>
                ${renderEditorialSeal(readingBook)}
              </div>
              ${readingBook.subtitle ? `<p class="text-xs text-cyan-300">${escapeText(readingBook.subtitle)}</p>` : ''}
              <p class="text-[11px] text-slate-400">
                Por ${escapeText(readingBook.author)}${qualSummary ? ` • ${escapeText(qualSummary)}` : ''}
              </p>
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
        (b.subtitle || '').toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        (b.category || '').toLowerCase().includes(q)
      );
    });

    const studioTabHtml = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form id="create-book-form" class="lg:col-span-4 p-5 rounded-2xl border border-slate-800 bg-slate-900/80 space-y-3 h-fit">
          <h2 class="text-sm font-bold text-white">Criar Novo Livro</h2>
          <input id="book-title-input" type="text" required placeholder="Título do livro" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400" />
          <input id="book-subtitle-input" type="text" placeholder="Subtítulo (opcional)" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400" />

          <div class="space-y-1">
            <label for="book-cat-input" class="text-[11px] text-slate-400">Área / Categoria</label>
            <select id="book-cat-input" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-400">
              ${CATEGORY_RULES.map((c) => `<option value="${escapeText(c.name)}">${escapeText(c.name)}</option>`).join('')}
            </select>
          </div>

          <p id="endorsement-rule-hint" class="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-[11px] text-emerald-200"></p>

          <div id="author-qualification-box" class="hidden space-y-2.5 pt-1 border-t border-slate-800">
            <div class="space-y-1">
              <label for="book-study-status" class="text-[11px] text-slate-300 font-semibold">Formação na área</label>
              <select id="book-study-status" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400">
                <option value="">Selecione sua situação...</option>
                <option value="cursando">Em andamento (Cursando)</option>
                <option value="formado">Formado (Concluído)</option>
              </select>
            </div>

            <div id="study-detail-box" class="hidden space-y-2">
              <div class="space-y-1">
                <label id="book-qual-label" for="book-qual-input" class="text-[11px] text-slate-400">Nível</label>
                <select id="book-qual-input" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"></select>
              </div>
              <input id="book-course-input" type="text" placeholder="Curso / Especialização" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400" />
              <input id="book-inst-input" type="text" placeholder="Instituição de ensino" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400" />
              <div id="book-registry-box" class="hidden">
                <input id="book-registry-input" type="text" placeholder="Registro profissional ou acadêmico (opcional: CREA, CRM, OAB, Lattes)" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400" />
              </div>
            </div>
          </div>

          <textarea id="book-synopsis-input" rows="3" placeholder="Sinopse ou objetivo da obra..." class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400"></textarea>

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
              ? `<div class="p-6 rounded-2xl border border-slate-800 bg-slate-900/50 text-sm text-slate-400">Você ainda não criou nenhum livro. Comece criando sua obra ao lado.</div>`
              : myBooks
                  .map((b) => {
                    const badge = STATUS_BADGE[b.status] || STATUS_BADGE.draft;
                    const qualSummary = formatAuthorBadge(b);
                    return `
                      <article class="p-4 rounded-2xl border border-slate-800 bg-slate-900/75 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div class="space-y-1">
                          <div class="flex flex-wrap items-center gap-2">
                            <h3 class="text-sm font-bold text-white">${escapeText(b.title)}</h3>
                            <span class="px-2 py-0.5 rounded-full text-[11px] border ${badge.cls}">${badge.label}</span>
                            ${b.status === 'published' ? renderEditorialSeal(b) : ''}
                          </div>
                          ${b.subtitle ? `<p class="text-xs text-cyan-300">${escapeText(b.subtitle)}</p>` : ''}
                          <p class="text-xs text-slate-400">
                            ${escapeText(b.category)}${qualSummary ? ` • ${escapeText(qualSummary)}` : ''}
                          </p>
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
        <input id="library-search-input" type="search" value="${escapeText(searchQuery)}" placeholder="Buscar livro publicado por título, subtítulo, autor ou área..." class="w-full max-w-md rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-400" />
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          ${
            filteredPublished.length === 0
              ? `<div class="col-span-full p-6 rounded-2xl border border-slate-800 bg-slate-900/50 text-sm text-slate-400">Nenhum livro publicado ainda. Publique uma obra no Estúdio do Autor para vê-la aqui!</div>`
              : filteredPublished
                  .map((b) => {
                    const qualSummary = formatAuthorBadge(b);
                    return `
                      <article class="p-4 rounded-2xl border ${b.is_featured ? 'border-amber-400/50 bg-amber-500/5' : 'border-slate-800 bg-slate-900/75'} flex flex-col justify-between gap-3">
                        <div class="space-y-1.5">
                          <span class="text-[11px] uppercase tracking-wider text-cyan-400 font-semibold">${escapeText(b.category)}</span>
                          <div>${renderEditorialSeal(b)}</div>
                          <h3 class="text-base font-bold text-white pt-0.5">${escapeText(b.title)}</h3>
                          ${b.subtitle ? `<p class="text-xs text-cyan-200/90">${escapeText(b.subtitle)}</p>` : ''}
                          <p class="text-xs text-slate-400">Por ${escapeText(b.author)}${qualSummary ? ` • ${escapeText(qualSummary)}` : ''}</p>
                          ${b.synopsis ? `<p class="text-xs text-slate-300 line-clamp-3">${escapeText(b.synopsis)}</p>` : ''}
                        </div>
                        <button type="button" data-open-reader="${b.id}" class="w-full py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-bold transition">
                          Ler Obra →
                        </button>
                      </article>
                    `;
                  })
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
            <p class="text-sm text-slate-400">Escreva por pastas de capítulos na nuvem com selos transparentes e curadoria por endosso.</p>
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

    if (activeTab === 'studio') syncCategoryFormUI();
  }

  container.addEventListener(
    'change',
    (event) => {
      if (event.target.id === 'book-cat-input') syncCategoryFormUI();
      if (event.target.id === 'book-study-status') syncStudyStatusUI();
    },
    { signal }
  );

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
        showPublishModal = false;
        await loadInitial();
        return;
      }

      if (event.target.id === 'open-publish-modal-btn') {
        showPublishModal = true;
        render();
        return;
      }

      if (event.target.id === 'cancel-publish-modal-btn') {
        showPublishModal = false;
        render();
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
        try {
          const updated = await services.db.updateBookStatus(selectedBook.id, statusBtn.dataset.setStatus);
          selectedBook = updated;
          showToast('Livro voltou para Rascunho privado.', 'info');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }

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
        const subtitle = container.querySelector('#book-subtitle-input').value.trim();
        const category = container.querySelector('#book-cat-input').value;
        const synopsis = container.querySelector('#book-synopsis-input').value;
        const rule = getCategoryRule(category);

        let authorStudyStatus = null;
        let authorQualification = '';
        let authorCourse = '';
        let authorInstitution = '';
        let authorRegistry = '';

        if (rule.requiresEndorsement) {
          authorStudyStatus = container.querySelector('#book-study-status').value;
          if (!authorStudyStatus) {
            showToast('Selecione se você está cursando ou já é formado nesta área.', 'error');
            return;
          }
          authorQualification = container.querySelector('#book-qual-input').value;
          authorCourse = container.querySelector('#book-course-input').value.trim();
          authorInstitution = container.querySelector('#book-inst-input').value.trim();
          if (!authorCourse || !authorInstitution) {
            showToast('Informe o curso e a instituição de ensino.', 'error');
            return;
          }
          if (authorStudyStatus === 'formado') {
            authorRegistry = container.querySelector('#book-registry-input').value.trim();
          }
        }

        if (!title) return;

        try {
          const created = await services.db.createBook({
            authorId: user.id,
            title,
            subtitle,
            authorName: profile?.full_name || user.email,
            authorStudyStatus,
            authorQualification,
            authorCourse,
            authorInstitution,
            authorRegistry,
            category,
            synopsis,
            requiresEndorsement: rule.requiresEndorsement,
            requiredEndorsements: rule.endorsements,
          });
          myBooks = [created, ...myBooks];
          showToast('Livro criado na nuvem!', 'success');
          await openStudioBook(created);
        } catch (err) {
          showToast(err.message, 'error');
        }
        return;
      }

      if (event.target.id === 'publish-terms-form' && selectedBook) {
        try {
          const updated = await services.db.publishBookWithTerms(selectedBook.id, 'v1.0');
          selectedBook = updated;
          showPublishModal = false;
          showToast('Termo assinado e livro publicado na Biblioteca Viva!', 'success');
          render();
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
      showPublishModal = false;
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
