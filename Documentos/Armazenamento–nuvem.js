// =========================================================================
// ETAPA 2: ARMAZENAMENTO EM NUVEM, SINCRONIZAÇÃO E MIGRAÇÃO — ELO LUME
// =========================================================================

const CLOUD_SYNC_CONFIG = Object.freeze({
  migrationFlagPrefix: 'elolume_migrated_v1_',
  defaultBookFields: Object.freeze({
    isFeatured: false,
    accessCount: 0,
    readCount: 0,
    contentType: 'chapters',
    chapters: [],
    pdfMarkers: []
  })
});

/**
 * Normaliza um livro antes de enviar para a nuvem ou salvar no estado.
 */
function normalizeBookForCloud(book, ownerUser) {
  if (!book || typeof book !== 'object') return null;

  const authorId = ownerUser?.id || book.authorId;
  const authorName = ownerUser?.name || book.authorName || 'Autor';

  return {
    id: String(book.id || `book-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
    authorId,
    authorName,
    title: String(book.title || '').trim(),
    subtitle: String(book.subtitle || '').trim(),
    genre: String(book.genre || 'Educação e outras áreas').trim(),
    publisher: String(book.publisher || 'Publicação Independente').trim(),
    isbn: String(book.isbn || '').trim(),
    synopsis: String(book.synopsis || '').trim(),
    coverDataUrl: typeof book.coverDataUrl === 'string' ? book.coverDataUrl : '',
    coverGradient: String(book.coverGradient || 'from-indigo-950 via-slate-900 to-indigo-900'),
    isFeatured: Boolean(book.isFeatured),
    accessCount: Number.isFinite(book.accessCount) ? Math.max(0, book.accessCount) : 0,
    readCount: Number.isFinite(book.readCount) ? Math.max(0, book.readCount) : 0,
    contentType: book.contentType === 'pdf' ? 'pdf' : 'chapters',
    chapters: Array.isArray(book.chapters) ? book.chapters : [],
    pdfMarkers: Array.isArray(book.pdfMarkers) ? book.pdfMarkers : [],
    updatedAt: book.updatedAt || new Date().toISOString()
  };
}

/**
 * Lê os dados locais existentes no navegador para possível migração.
 * Não apaga nada automaticamente antes da confirmação de envio à nuvem.
 */
function extractLocalLegacyPayload(storage = window.localStorage) {
  const safeParse = (key, fallback) => {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  };

  const db = safeParse('elolume_data_v2', null)
    || safeParse('elolume_data_v1', null)
    || safeParse('eloliterario_data_v2', null);

  const progress = safeParse('elolume_progress_v1', {});
  const notes = safeParse('elolume_notes_v1', {});

  return {
    books: Array.isArray(db?.books) ? db.books : [],
    progress: progress && typeof progress === 'object' ? progress : {},
    notes: notes && typeof notes === 'object' ? notes : {}
  };
}

/**
 * Cria o serviço de armazenamento em nuvem e migração conectado a um `cloudProvider`.
 * Métodos esperados no `cloudProvider`:
 * - listPublicBooks()
 * - listUserBooks(userId)
 * - upsertBook(book)
 * - deleteBook(bookId, userId)
 * - saveReadingProgress(userId, bookId, progressData)
 * - getReadingProgress(userId)
 * - saveReaderNote(userId, noteKey, noteText)
 * - getReaderNotes(userId)
 * - uploadMediaFile?(path, fileOrBlob) -> retorna { url, error }
 */
function createCloudStorageService(cloudProvider, storage = window.localStorage) {
  if (!cloudProvider || typeof cloudProvider !== 'object') {
    throw new Error('Um cloudProvider válido deve ser informado para createCloudStorageService.');
  }

  const requiredMethods = ['listPublicBooks', 'listUserBooks', 'upsertBook'];
  for (const method of requiredMethods) {
    if (typeof cloudProvider[method] !== 'function') {
      throw new Error(`O cloudProvider não implementa o método obrigatório: ${method}`);
    }
  }

  function hasMigratedForUser(userId) {
    if (!userId) return false;
    try {
      return storage.getItem(`${CLOUD_SYNC_CONFIG.migrationFlagPrefix}${userId}`) === 'done';
    } catch (err) {
      return false;
    }
  }

  function markMigratedForUser(userId) {
    if (!userId) return;
    try {
      storage.setItem(`${CLOUD_SYNC_CONFIG.migrationFlagPrefix}${userId}`, 'done');
    } catch (err) {}
  }

  return {
    async fetchPublicBooks() {
      try {
        const res = await cloudProvider.listPublicBooks();
        const books = Array.isArray(res) ? res : (res?.books || res?.data || []);
        return { books, error: res?.error || null };
      } catch (err) {
        return { books: [], error: err?.message || 'Falha ao carregar acervo da nuvem.' };
      }
    },

    async fetchAuthorBooks(userId) {
      if (!userId) return { books: [], error: 'Usuário não autenticado.' };
      try {
        const res = await cloudProvider.listUserBooks(userId);
        const books = Array.isArray(res) ? res : (res?.books || res?.data || []);
        return { books, error: res?.error || null };
      } catch (err) {
        return { books: [], error: err?.message || 'Falha ao carregar livros do autor na nuvem.' };
      }
    },

    async saveBookToCloud(book, ownerUser) {
      if (!ownerUser || !ownerUser.id) {
        return { ok: false, book: null, error: 'É preciso estar logado para salvar na nuvem.' };
      }

      const normalized = normalizeBookForCloud(book, ownerUser);
      if (!normalized || !normalized.title) {
        return { ok: false, book: null, error: 'O livro precisa ter um título válido.' };
      }

      if (book.authorId && book.authorId !== ownerUser.id) {
        return { ok: false, book: null, error: 'Você não tem permissão para alterar este livro.' };
      }

      try {
        const res = await cloudProvider.upsertBook(normalized);
        if (res?.error) {
          return { ok: false, book: null, error: res.error };
        }
        return {
          ok: true,
          book: res?.book || res?.data || normalized,
          error: null
        };
      } catch (err) {
        return { ok: false, book: null, error: err?.message || 'Erro ao salvar livro na nuvem.' };
      }
    },

    async removeBookFromCloud(bookId, userId) {
      if (!userId || !bookId) {
        return { ok: false, error: 'Dados inválidos para exclusão.' };
      }
      if (typeof cloudProvider.deleteBook !== 'function') {
        return { ok: false, error: 'Exclusão não suportada pelo provedor atual.' };
      }
      try {
        const res = await cloudProvider.deleteBook(bookId, userId);
        return { ok: !res?.error, error: res?.error || null };
      } catch (err) {
        return { ok: false, error: err?.message || 'Erro ao excluir livro na nuvem.' };
      }
    },

    async syncProgressAndNotes(userId, localProgress = {}, localNotes = {}) {
      if (!userId) return { ok: false, error: 'Sessão inválida.' };

      try {
        if (typeof cloudProvider.saveReadingProgress === 'function') {
          const entries = Object.entries(localProgress || {});
          for (const [bookId, prog] of entries) {
            await cloudProvider.saveReadingProgress(userId, bookId, prog);
          }
        }

        if (typeof cloudProvider.saveReaderNote === 'function') {
          const noteEntries = Object.entries(localNotes || {});
          for (const [noteKey, text] of noteEntries) {
            await cloudProvider.saveReaderNote(userId, noteKey, text);
          }
        }

        return { ok: true, error: null };
      } catch (err) {
        return { ok: false, error: err?.message || 'Falha ao sincronizar progresso e anotações.' };
      }
    },

    /**
     * Migra livros locais do usuário atual para a nuvem de forma idempotente
     * (não duplica livros já existentes na nuvem).
     */
    async migrateLocalUserData(ownerUser, { force = false } = {}) {
      if (!ownerUser || !ownerUser.id) {
        return { ok: false, migratedCount: 0, error: 'Faça login para migrar seus dados.' };
      }

      if (!force && hasMigratedForUser(ownerUser.id)) {
        return {
          ok: true,
          migratedCount: 0,
          alreadyMigrated: true,
          error: null
        };
      }

      const payload = extractLocalLegacyPayload(storage);
      const userLocalBooks = payload.books.filter(
        b => !b.authorId || b.authorId === ownerUser.id
      );

      let existingIds = new Set();
      try {
        const cloudRes = await cloudProvider.listUserBooks(ownerUser.id);
        const cloudBooks = Array.isArray(cloudRes) ? cloudRes : (cloudRes?.books || cloudRes?.data || []);
        existingIds = new Set(cloudBooks.map(b => b.id));
      } catch (err) {
        return {
          ok: false,
          migratedCount: 0,
          error: 'Não foi possível consultar seus livros atuais na nuvem antes da migração.'
        };
      }

      let migratedCount = 0;
      const errors = [];

      for (const localBook of userLocalBooks) {
        if (existingIds.has(localBook.id)) {
          continue;
        }
        const saved = await this.saveBookToCloud(localBook, ownerUser);
        if (saved.ok) {
          migratedCount += 1;
        } else {
          errors.push(`${localBook.title || localBook.id}: ${saved.error}`);
        }
      }

      await this.syncProgressAndNotes(ownerUser.id, payload.progress, payload.notes);

      if (errors.length === 0) {
        markMigratedForUser(ownerUser.id);
        return { ok: true, migratedCount, error: null };
      }

      return {
        ok: migratedCount > 0,
        migratedCount,
        error: `Alguns itens não migraram: ${errors.join(' | ')}`
      };
    }
  };
}
