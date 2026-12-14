import { supabase, isSupabaseConfigured } from './supabase.js';

function ensureClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase não configurado neste ambiente.');
  }
  return supabase;
}

const BOOK_FIELDS =
  'id, author_id, title, subtitle, author, author_study_status, author_qualification, author_course, author_institution, author_registry, category, synopsis, status, requires_endorsement, required_endorsements, endorsements_count, is_featured, terms_accepted_at, terms_version, published_at, updated_at, created_at';

// --- Perfil ---
export async function fetchMyProfile(userId) {
  if (!isSupabaseConfigured || !userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, avatar_url, level, xp_total, streak_days')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data;
}

export async function updateMyProfile(userId, { full_name, avatar_url }) {
  const client = ensureClient();
  const payload = {};
  if (typeof full_name === 'string' && full_name.trim()) payload.full_name = full_name.trim();
  if (typeof avatar_url === 'string') payload.avatar_url = avatar_url.trim() || null;

  const { data, error } = await client
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('id, full_name, role, avatar_url, level, xp_total, streak_days')
    .single();
  if (error) throw error;
  return data;
}

// --- Notificações ---
export async function fetchUnreadNotificationsCount(userId) {
  if (!isSupabaseConfigured || !userId) return 0;
  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) return 0;
  return count ?? 0;
}

export async function listNotifications(userId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('notifications')
    .select('id, type, title, body, is_read, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw error;
  return data || [];
}

// --- Mundo Social (posts) ---
export async function listPosts(worldSlug = 'todos') {
  const client = ensureClient();
  let query = client
    .from('posts')
    .select('id, author_id, world_slug, body, created_at, profiles(full_name, level, role)')
    .order('created_at', { ascending: false })
    .limit(50);

  if (worldSlug && worldSlug !== 'todos') {
    query = query.eq('world_slug', worldSlug);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function createPost({ authorId, worldSlug, body }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('posts')
    .insert({ author_id: authorId, world_slug: worldSlug, body: body.trim() })
    .select('id, author_id, world_slug, body, created_at, profiles(full_name, level, role)')
    .single();
  if (error) throw error;
  return data;
}

export async function deletePost(postId) {
  const client = ensureClient();
  const { error } = await client.from('posts').delete().eq('id', postId);
  if (error) throw error;
}

// --- Mundo Editorial: Biblioteca Viva & Estúdio do Autor ---
export async function listPublishedBooks() {
  const client = ensureClient();
  const { data, error } = await client
    .from('books')
    .select(BOOK_FIELDS)
    .eq('status', 'published')
    .order('is_featured', { ascending: false })
    .order('endorsements_count', { ascending: false })
    .order('published_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function listMyBooks(userId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('books')
    .select(BOOK_FIELDS)
    .eq('author_id', userId)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createBook({
  authorId,
  title,
  subtitle = '',
  authorName,
  authorStudyStatus = null,
  authorQualification = '',
  authorCourse = '',
  authorInstitution = '',
  authorRegistry = '',
  category = 'Geral / Ensaio Livre',
  synopsis = '',
  requiresEndorsement = false,
  requiredEndorsements = 0,
}) {
  const client = ensureClient();
  const { data, error } = await client
    .from('books')
    .insert({
      author_id: authorId,
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      author: authorName.trim(),
      author_study_status: authorStudyStatus || null,
      author_qualification: authorQualification.trim() || null,
      author_course: authorCourse.trim() || null,
      author_institution: authorInstitution.trim() || null,
      author_registry: authorRegistry.trim() || null,
      category: category.trim(),
      synopsis: synopsis.trim(),
      requires_endorsement: Boolean(requiresEndorsement),
      required_endorsements: requiresEndorsement ? Math.max(1, Number(requiredEndorsements || 5)) : 0,
      status: 'draft',
    })
    .select(BOOK_FIELDS)
    .single();
  if (error) throw error;
  return data;
}

export async function publishBookWithTerms(bookId, termsVersion = 'v1.0') {
  const client = ensureClient();
  const { data, error } = await client
    .from('books')
    .update({
      status: 'published',
      terms_accepted_at: new Date().toISOString(),
      terms_version: termsVersion,
    })
    .eq('id', bookId)
    .select(BOOK_FIELDS)
    .single();
  if (error) throw error;
  return data;
}

export async function updateBookStatus(bookId, status) {
  const client = ensureClient();
  const { data, error } = await client
    .from('books')
    .update({ status })
    .eq('id', bookId)
    .select(BOOK_FIELDS)
    .single();
  if (error) throw error;
  return data;
}

export async function deleteBook(bookId) {
  const client = ensureClient();
  const { error } = await client.from('books').delete().eq('id', bookId);
  if (error) throw error;
}

export async function listBookChapters(bookId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('book_chapters')
    .select('id, book_id, chapter_number, title, updated_at')
    .eq('book_id', bookId)
    .order('chapter_number', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function createChapter({ bookId, chapterNumber, title }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('book_chapters')
    .insert({ book_id: bookId, chapter_number: chapterNumber, title: title.trim() })
    .select('id, book_id, chapter_number, title, updated_at')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteChapter(chapterId) {
  const client = ensureClient();
  const { error } = await client.from('book_chapters').delete().eq('id', chapterId);
  if (error) throw error;
}

export async function listChapterPages(chapterId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('chapter_pages')
    .select('id, chapter_id, page_number, title, content, updated_at')
    .eq('chapter_id', chapterId)
    .order('page_number', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function createPage({ chapterId, pageNumber, title = '', content = '' }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('chapter_pages')
    .insert({
      chapter_id: chapterId,
      page_number: pageNumber,
      title: title.trim() || `Página ${pageNumber}`,
      content,
    })
    .select('id, chapter_id, page_number, title, content, updated_at')
    .single();
  if (error) throw error;
  return data;
}

export async function savePage({ pageId, title, content }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('chapter_pages')
    .update({ title: title.trim(), content, updated_at: new Date().toISOString() })
    .eq('id', pageId)
    .select('id, chapter_id, page_number, title, content, updated_at')
    .single();
  if (error) throw error;
  return data;
}

export async function deletePage(pageId) {
  const client = ensureClient();
  const { error } = await client.from('chapter_pages').delete().eq('id', pageId);
  if (error) throw error;
}

// --- Favoritos & Anotações ---
export async function listSavedBookIds(userId) {
  const client = ensureClient();
  const { data, error } = await client.from('saved_books').select('book_id').eq('user_id', userId);
  if (error) throw error;
  return (data || []).map((row) => row.book_id);
}

export async function toggleSavedBook(userId, bookId, currentlySaved) {
  const client = ensureClient();
  if (currentlySaved) {
    const { error } = await client.from('saved_books').delete().eq('user_id', userId).eq('book_id', bookId);
    if (error) throw error;
    return false;
  }
  const { error } = await client.from('saved_books').insert({ user_id: userId, book_id: bookId });
  if (error) throw error;
  return true;
}

export async function listMyNotes(userId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('notes')
    .select('id, book_id, title, content, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createNote({ userId, bookId = null, title, content }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('notes')
    .insert({ user_id: userId, book_id: bookId, title: title.trim(), content: content.trim() })
    .select('id, book_id, title, content, updated_at')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteNote(noteId) {
  const client = ensureClient();
  const { error } = await client.from('notes').delete().eq('id', noteId);
  if (error) throw error;
}

// --- Mundos Tecnologia & Educação (edu_projects) ---
export async function listProjects() {
  const client = ensureClient();
  const { data, error } = await client
    .from('edu_projects')
    .select('id, user_id, title, description, status, updated_at, profiles(full_name)')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createProject({ userId, title, description, status = 'em_andamento' }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('edu_projects')
    .insert({ user_id: userId, title: title.trim(), description: (description || '').trim(), status })
    .select('id, user_id, title, description, status, updated_at, profiles(full_name)')
    .single();
  if (error) throw error;
  return data;
}

export async function updateProjectStatus(projectId, status) {
  const client = ensureClient();
  const { data, error } = await client
    .from('edu_projects')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', projectId)
    .select('id, status, updated_at')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteProject(projectId) {
  const client = ensureClient();
  const { error } = await client.from('edu_projects').delete().eq('id', projectId);
  if (error) throw error;
}
