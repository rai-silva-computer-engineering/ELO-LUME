import { escapeText } from '../core/sanitize.js';
import { showToast } from '../components/toast.js';

const STORAGE_NOTES = 'elolume_editorial_notes_v1';
const STORAGE_SAVED = 'elolume_editorial_saved_v1';

const CATALOG = [
  {
    id: 'bk-1',
    title: 'Engenharia de Software Moderna',
    author: 'SILVA, Raí',
    year: '2026',
    area: 'Computação',
    isbn: '978-65-0001-001-1',
    pages: 248,
    excerpt:
      'A modularização transforma sistemas complexos em unidades coesas, testáveis e evolutivas. Separar responsabilidades entre interface, domínio e serviços reduz acoplamento e acelera a entrega contínua.',
  },
  {
    id: 'bk-2',
    title: 'Modelagem de Sistemas e Arquitetura Web',
    author: 'ALMEIDA, Clara',
    year: '2025',
    area: 'Arquitetura',
    isbn: '978-65-0001-002-8',
    pages: 192,
    excerpt:
      'Antes da primeira linha de código, diagramas claros de requisitos, entidades e fluxos garantem que segurança, escalabilidade e experiência do usuário caminhem juntas desde a fundação.',
  },
  {
    id: 'bk-3',
    title: 'Inteligência Artificial na Educação Digital',
    author: 'MENDES, Lucas',
    year: '2026',
    area: 'Educação',
    isbn: '978-65-0001-003-5',
    pages: 164,
    excerpt:
      'Assistentes contextuais ampliam a autonomia do estudante quando integrados ao material de leitura, respeitando privacidade, acessibilidade e rigor pedagógico.',
  },
];

function loadJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function mount(container) {
  const controller = new AbortController();
  const { signal } = controller;

  let query = '';
  let activeArea = 'Todas';
  let activeBook = CATALOG[0];
  let fontSize = 16;
  let highContrast = false;
  let savedIds = new Set(loadJson(STORAGE_SAVED, []));
  let notesMap = loadJson(STORAGE_NOTES, {});

  const areas = ['Todas', ...new Set(CATALOG.map((b) => b.area))];

  function abntCitation(book) {
    return `${book.author}. ${book.title}. EloLume Editorial, ${book.year}. ISBN ${book.isbn}.`;
  }

  function render() {
    const filtered = CATALOG.filter((b) => {
      const matchArea = activeArea === 'Todas' || b.area === activeArea;
      const q = query.trim().toLowerCase();
      const matchQuery =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q);
      return matchArea && matchQuery;
    });

    const readerBg = highContrast
      ? 'bg-black text-amber-200 border-amber-400/60'
      : 'bg-slate-950/90 text-slate-200 border-slate-800';

    const currentNote = notesMap[activeBook.id] || '';
    const isSaved = savedIds.has(activeBook.id);

    container.innerHTML = `
      <section class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span class="text-xs uppercase tracking-wider text-cyan-400 font-semibold">Mundo Editorial</span>
            <h1 class="text-2xl sm:text-3xl font-bold text-white mt-1">Biblioteca & Leitor Acessível</h1>
            <p class="text-sm text-slate-400 mt-1">Explore obras por área ou ISBN, faça anotações e gere citações ABNT.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            ${areas
              .map((area) => {
                const active = area === activeArea;
                return `<button type="button" data-area="${escapeText(area)}" class="px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                }">${escapeText(area)}</button>`;
              })
              .join('')}
          </div>
        </div>

        <input
          id="editorial-search"
          type="search"
          value="${escapeText(query)}"
          placeholder="Filtrar por título, autor ou ISBN..."
          class="w-full rounded-xl bg-slate-900/90 border border-slate-700/80 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
        />

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div class="lg:col-span-5 space-y-3">
            ${
              filtered.length === 0
                ? `<div class="p-6 rounded-2xl border border-slate-800 bg-lume-card text-sm text-slate-400">Nenhuma obra encontrada para este filtro.</div>`
                : filtered
                    .map((book) => {
                      const selected = book.id === activeBook.id;
                      const saved = savedIds.has(book.id);
                      return `
                      <button type="button" data-book-id="${book.id}" class="w-full text-left p-4 rounded-2xl border transition ${
                        selected
                          ? 'bg-cyan-500/10 border-cyan-400/60'
                          : 'bg-lume-card border-slate-800 hover:border-slate-600'
                      }">
                        <div class="flex items-center justify-between gap-2 text-[11px] text-cyan-300">
                          <span>${escapeText(book.area)}</span>
                          <span>${saved ? '★ Salvo' : `${book.pages} págs.`}</span>
                        </div>
                        <h2 class="text-base font-semibold text-white mt-1">${escapeText(book.title)}</h2>
                        <p class="text-xs text-slate-400 mt-1">${escapeText(book.author)} · ISBN ${escapeText(book.isbn)}</p>
                      </button>`;
                    })
                    .join('')
            }
          </div>

          <div class="lg:col-span-7 space-y-4">
            <article class="p-6 rounded-2xl border ${readerBg} space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h2 class="text-lg font-bold">${escapeText(activeBook.title)}</h2>
                  <p class="text-xs opacity-75">${escapeText(activeBook.author)} (${escapeText(activeBook.year)}) · ISBN ${escapeText(activeBook.isbn)}</p>
                </div>
                <div class="flex flex-wrap gap-1.5">
                  <button type="button" id="ed-save-btn" class="px-2.5 py-1 rounded-lg text-xs border border-slate-700 hover:border-cyan-400">${isSaved ? '★ Salvo' : '☆ Salvar'}</button>
                  <button type="button" id="ed-font-dec" class="px-2.5 py-1 rounded-lg text-xs border border-slate-700 hover:border-cyan-400">A-</button>
                  <button type="button" id="ed-font-inc" class="px-2.5 py-1 rounded-lg text-xs border border-slate-700 hover:border-cyan-400">A+</button>
                  <button type="button" id="ed-contrast" class="px-2.5 py-1 rounded-lg text-xs border border-slate-700 hover:border-cyan-400">${highContrast ? 'Contraste: Alto' : 'Alto Contraste'}</button>
                  <button type="button" id="ed-speak" class="px-2.5 py-1 rounded-lg text-xs bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30">🔊 Ler em voz alta</button>
                  <button type="button" id="ed-abnt" class="px-2.5 py-1 rounded-lg text-xs border border-slate-700 hover:border-cyan-400">Copiar ABNT</button>
                </div>
              </div>

              <p class="font-serif leading-relaxed" style="font-size: ${fontSize}px">
                ${escapeText(activeBook.excerpt)}
              </p>
            </article>

            <div class="p-5 rounded-2xl border border-slate-800 bg-lume-card space-y-3">
              <div class="flex items-center justify-between">
                <h3 class="text-sm font-semibold text-white">Anotações Pessoais desta Obra</h3>
                <button type="button" id="ed-save-note" class="px-3 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs">Salvar Nota</button>
              </div>
              <textarea
                id="ed-note-input"
                rows="3"
                placeholder="Escreva seus destaques e ideias sobre este capítulo..."
                class="w-full rounded-xl bg-slate-950 border border-slate-700 p-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              >${escapeText(currentNote)}</textarea>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  container.addEventListener(
    'input',
    (event) => {
      if (event.target.id === 'editorial-search') {
        query = event.target.value;
        render();
        const input = container.querySelector('#editorial-search');
        if (input) {
          input.focus();
          input.setSelectionRange(query.length, query.length);
        }
      }
    },
    { signal }
  );

  container.addEventListener(
    'click',
    async (event) => {
      const areaBtn = event.target.closest('[data-area]');
      if (areaBtn) {
        activeArea = areaBtn.dataset.area;
        render();
        return;
      }

      const bookBtn = event.target.closest('[data-book-id]');
      if (bookBtn) {
        const found = CATALOG.find((b) => b.id === bookBtn.dataset.bookId);
        if (found) {
          window.speechSynthesis?.cancel();
          activeBook = found;
          render();
        }
        return;
      }

      if (event.target.id === 'ed-save-btn') {
        if (savedIds.has(activeBook.id)) savedIds.delete(activeBook.id);
        else savedIds.add(activeBook.id);
        localStorage.setItem(STORAGE_SAVED, JSON.stringify([...savedIds]));
        showToast(savedIds.has(activeBook.id) ? 'Obra salva nos favoritos!' : 'Removida dos favoritos.', 'success');
        render();
      } else if (event.target.id === 'ed-font-dec') {
        fontSize = Math.max(13, fontSize - 2);
        render();
      } else if (event.target.id === 'ed-font-inc') {
        fontSize = Math.min(24, fontSize + 2);
        render();
      } else if (event.target.id === 'ed-contrast') {
        highContrast = !highContrast;
        render();
      } else if (event.target.id === 'ed-speak') {
        if (!('speechSynthesis' in window)) {
          showToast('Seu navegador não suporta leitura em voz alta.', 'error');
          return;
        }
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(`${activeBook.title}. ${activeBook.excerpt}`);
        utter.lang = 'pt-BR';
        window.speechSynthesis.speak(utter);
        showToast('Lendo em voz alta...', 'info');
      } else if (event.target.id === 'ed-abnt') {
        const cite = abntCitation(activeBook);
        await navigator.clipboard?.writeText(cite).catch(() => {});
        showToast('Citação ABNT copiada!', 'success');
      } else if (event.target.id === 'ed-save-note') {
        const textarea = container.querySelector('#ed-note-input');
        notesMap[activeBook.id] = textarea ? textarea.value : '';
        localStorage.setItem(STORAGE_NOTES, JSON.stringify(notesMap));
        showToast('Anotação salva com sucesso!', 'success');
      }
    },
    { signal }
  );

  render();

  return function unmount() {
    window.speechSynthesis?.cancel();
    controller.abort();
  };
}
