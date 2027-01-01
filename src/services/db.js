import { supabase } from './supabase.js';

function ensureClient() {
  if (!supabase) {
    throw new Error('Supabase não configurado neste ambiente.');
  }
  return supabase;
}

async function attachAuthorProfiles(rows, authorField = 'author_id') {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const client = ensureClient();
  const ids = [...new Set(rows.map((r) => r?.[authorField]).filter(Boolean))];
  if (ids.length === 0) return rows;

  const { data: profiles } = await client
    .from('profiles')
    .select('id, full_name, avatar_url, role')
    .in('id', ids);

  const map = new Map((profiles || []).map((p) => [p.id, p]));
  return rows.map((row) => ({
    ...row,
    author: map.get(row[authorField]) || null,
  }));
}

/* ===========================
   PERFIS & NOTIFICAÇÕES
   =========================== */

export async function getProfile(userId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchMyProfile(userId) {
  return getProfile(userId);
}

export async function fetchUnreadNotificationsCount(userId) {
  const client = ensureClient();
  const { count, error } = await client
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) return 0;
  return count || 0;
}

export async function updateProfile(userId, patch) {
  const client = ensureClient();
  const { data, error } = await client
    .from('profiles')
    .update(patch)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}


export async function uploadAuthorDocument(userId, file) {
  const client = ensureClient();
  if (!file || !file.size) throw new Error('Selecione um arquivo de comprovante (foto ou PDF).');
  const maxBytes = 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('O comprovante deve ter no máximo 10 MB.');
  }
  const rawExt = (file.name || '').split('.').pop()?.toLowerCase() || 'pdf';
  const allowed = ['pdf', 'jpg', 'jpeg', 'png', 'webp'];
  const ext = allowed.includes(rawExt) ? rawExt : 'pdf';
  const filePath = `${userId}/comprovante-${Date.now()}.${ext}`;

  const { error: uploadError } = await client.storage
    .from('author-documents')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type || (ext === 'pdf' ? 'application/pdf' : 'image/jpeg'),
    });
  if (uploadError) throw uploadError;
  return filePath;
}

export async function saveAuthorProfile(
  userId,
  {
    fullName,
    authorCpf = null,
    authorArea = null,
    studyStatus = null,
    qualification = null,
    semester = null,
    course = null,
    institution = null,
    registry = null,
    documentUrl = undefined,
    verificationStatus = undefined,
  }
) {
  const client = ensureClient();
  const now = new Date().toISOString();
  const patch = {
    is_author: true,
    author_cpf: authorCpf ? authorCpf.replace(/\D/g, '') : null,
    author_area: authorArea || null,
    author_study_status: studyStatus || null,
    author_qualification: qualification || null,
    author_semester: semester ? semester.trim() : null,
    author_course: course ? course.trim() : null,
    author_institution: institution ? institution.trim() : null,
    author_registry: registry ? registry.trim() : null,
    author_terms_accepted_at: now,
  };
  if (documentUrl !== undefined) {
    patch.author_document_url = documentUrl;
  }
  if (verificationStatus !== undefined) {
    patch.author_verification_status = verificationStatus;
  }
  if (fullName && fullName.trim()) {
    patch.full_name = fullName.trim();
  }
  const { data, error } = await client
    .from('profiles')
    .update(patch)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function listNotifications(userId, limit = 20) {
  const client = ensureClient();
  const { data, error } = await client
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function markNotificationRead(notificationId) {
  const client = ensureClient();
  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);
  if (error) throw error;
}

export async function markAllNotificationsRead(userId) {
  const client = ensureClient();
  if (!userId) return;
  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) throw error;
}

export async function createNotification({ userId, actorId = null, type = 'info', title = '', body = '', linkUrl = '/social' }) {
  try {
    const client = ensureClient();
    if (!userId || (actorId && userId === actorId)) return null;
    const { data } = await client
      .from('notifications')
      .insert({
        user_id: userId,
        actor_id: actorId,
        type,
        title: String(title || '').slice(0, 140),
        body: String(body || '').slice(0, 280),
        link_url: linkUrl || '/social',
      })
      .select('id')
      .maybeSingle();
    return data || null;
  } catch {
    return null;
  }
}

/* ===========================
   SEGUIDORES & PERFIL PÚBLICO
   =========================== */

export async function listMyFollowingIds(userId) {
  const client = ensureClient();
  if (!userId) return [];
  const { data, error } = await client
    .from('user_follows')
    .select('following_id')
    .eq('follower_id', userId);
  if (error) return [];
  return (data || []).map((r) => r.following_id).filter(Boolean);
}

export async function toggleFollow({ followerId, followingId, followerName = 'Alguém' }) {
  const client = ensureClient();
  if (!followerId || !followingId || followerId === followingId) {
    throw new Error('Ação de seguir inválida.');
  }
  const { data: existing, error: selErr } = await client
    .from('user_follows')
    .select('follower_id')
    .eq('follower_id', followerId)
    .eq('following_id', followingId)
    .maybeSingle();
  if (selErr) throw selErr;

  if (existing) {
    const { error: delErr } = await client
      .from('user_follows')
      .delete()
      .eq('follower_id', followerId)
      .eq('following_id', followingId);
    if (delErr) throw delErr;
    return false;
  }

  const { error: insErr } = await client.from('user_follows').insert({
    follower_id: followerId,
    following_id: followingId,
  });
  if (insErr) throw insErr;

  createNotification({
    userId: followingId,
    actorId: followerId,
    type: 'follow',
    title: `${followerName} começou a seguir você`,
    body: 'Veja o perfil e as publicações na Praça Viva.',
    linkUrl: '/social',
  });

  return true;
}

function sanitizePublicAffinities(row) {
  if (!row) return null;
  const allow = Boolean(row.allow_affinity_matching);
  return {
    ...row,
    allow_affinity_matching: allow,
    gender: allow ? (row.gender || null) : null,
    city_state: allow ? (row.city_state || null) : null,
    marital_status: allow ? (row.marital_status || null) : null,
    religion: allow ? (row.religion || null) : null,
  };
}

export async function listCommunityMembers({ excludeUserId = null, limit = 60 } = {}) {
  const client = ensureClient();
  const fullCols =
    'id, full_name, avatar_url, bio, author_area, author_verification_status, gender, city_state, marital_status, religion, allow_affinity_matching';
  const basicCols = 'id, full_name, avatar_url, bio, author_area, author_verification_status';

  let req = client
    .from('profiles')
    .select(fullCols)
    .order('full_name', { ascending: true })
    .limit(limit);
  if (excludeUserId) req = req.neq('id', excludeUserId);

  let { data, error } = await req;
  if (error) {
    let fallback = client
      .from('profiles')
      .select(basicCols)
      .order('full_name', { ascending: true })
      .limit(limit);
    if (excludeUserId) fallback = fallback.neq('id', excludeUserId);
    const res2 = await fallback;
    if (res2.error) throw res2.error;
    data = res2.data || [];
  }

  return (data || [])
    .filter((p) => p && p.id)
    .map((p) => sanitizePublicAffinities(p));
}

export async function getPublicMemberSummary(memberId) {
  const client = ensureClient();
  if (!memberId) return null;

  const fullProfileReq = async () => {
    const res = await client
      .from('profiles')
      .select(
        'id, full_name, avatar_url, bio, author_area, author_verification_status, gender, city_state, marital_status, religion, allow_affinity_matching'
      )
      .eq('id', memberId)
      .maybeSingle();
    if (!res.error) return res;
    return client
      .from('profiles')
      .select('id, full_name, avatar_url, bio, author_area, author_verification_status')
      .eq('id', memberId)
      .maybeSingle();
  };

  const [profileRes, booksRes, projectsRes, followersRes, followingRes, solutionsRes] = await Promise.all([
    fullProfileReq(),
    client.from('books').select('id, title, category, cover_url').eq('author_id', memberId).eq('status', 'published').order('created_at', { ascending: false }).limit(8),
    client.from('tech_projects').select('id, title, area').eq('author_id', memberId).eq('status', 'published').order('created_at', { ascending: false }).limit(8),
    client.from('user_follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', memberId),
    client.from('user_follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', memberId),
    client.from('post_comments').select('id', { count: 'exact', head: true }).eq('author_id', memberId).eq('is_solution', true),
  ]);

  const rawProfile = profileRes.data || { id: memberId, full_name: 'Membro EloLume', avatar_url: '', bio: '' };

  return {
    profile: sanitizePublicAffinities(rawProfile),
    books: booksRes.error ? [] : (booksRes.data || []),
    projects: projectsRes.error ? [] : (projectsRes.data || []),
    followersCount: followersRes.error ? 0 : (followersRes.count || 0),
    followingCount: followingRes.error ? 0 : (followingRes.count || 0),
    solutionsCount: solutionsRes.error ? 0 : (solutionsRes.count || 0),
  };
}

/* ===========================
   MUNDO SOCIAL (POSTS)
   =========================== */

export async function uploadSocialImage(userId, file) {
  const client = ensureClient();
  if (!file) throw new Error('Nenhuma imagem selecionada.');
  if (!file.type.startsWith('image/')) {
    throw new Error('Envie uma imagem válida (JPG, PNG ou WebP).');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('A imagem deve ter no máximo 5 MB.');
  }
  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${userId}/social/${Date.now()}.${ext || 'png'}`;
  const { error: uploadError } = await client.storage
    .from('book-covers')
    .upload(path, file, { upsert: true, contentType: file.type });
  if (uploadError) throw uploadError;
  const { data: urlData } = client.storage.from('book-covers').getPublicUrl(path);
  return urlData?.publicUrl || null;
}

export async function listPosts({ world = null, postType = null, niche = null, limit = 40 } = {}) {
  const client = ensureClient();
  let query = client
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (world && world !== 'todos') {
    query = query.eq('world', world);
  }
  if (postType && postType !== 'todos') {
    query = query.eq('post_type', postType);
  }
  if (niche && niche !== 'todos') {
    query = query.eq('niche', niche);
  }

  const { data, error } = await query;
  if (error) throw error;

  const rows = await attachAuthorProfiles(data || [], 'author_id');
  const postIds = rows.map((r) => r.id).filter(Boolean);
  if (postIds.length === 0) return rows;

  const [reactionsRes, commentsRes] = await Promise.all([
    client.from('post_reactions').select('post_id, user_id, reaction_type').in('post_id', postIds),
    client.from('post_comments').select('post_id, is_solution').in('post_id', postIds),
  ]);

  const reactionsByPost = new Map();
  if (!reactionsRes.error && Array.isArray(reactionsRes.data)) {
    for (const r of reactionsRes.data) {
      if (!reactionsByPost.has(r.post_id)) reactionsByPost.set(r.post_id, []);
      reactionsByPost.get(r.post_id).push(r);
    }
  }

  const commentMetaByPost = new Map();
  if (!commentsRes.error && Array.isArray(commentsRes.data)) {
    for (const c of commentsRes.data) {
      const curr = commentMetaByPost.get(c.post_id) || { count: 0, hasSolution: false };
      curr.count += 1;
      if (c.is_solution) curr.hasSolution = true;
      commentMetaByPost.set(c.post_id, curr);
    }
  }

  return rows.map((row) => {
    const meta = commentMetaByPost.get(row.id) || { count: 0, hasSolution: false };
    return {
      ...row,
      reactions: reactionsByPost.get(row.id) || [],
      comments_count: meta.count,
      has_solution: meta.hasSolution,
    };
  });
}

export async function createPost({
  authorId,
  world = 'social',
  content,
  postType = 'livre',
  niche = 'geral',
  imageUrl = null,
  refType = null,
  refId = null,
  refTitle = null,
  refSubtitle = null,
  refUrl = null,
  mentionedAuthorName = null,
}) {
  const client = ensureClient();
  const payload = {
    author_id: authorId,
    world,
    content: content.trim(),
    post_type: postType || 'livre',
    niche: niche || 'geral',
    image_url: imageUrl || null,
    ref_type: refType || null,
    ref_id: refId || null,
    ref_title: refTitle || null,
    ref_subtitle: refSubtitle || null,
    ref_url: refUrl || null,
    mentioned_author_name: mentionedAuthorName || null,
  };
  const { data, error } = await client.from('posts').insert(payload).select().single();
  if (error) throw error;
  const [enriched] = await attachAuthorProfiles([data], 'author_id');
  return { ...enriched, reactions: [], comments_count: 0, has_solution: false };
}

export async function updatePost(postId, content) {
  const client = ensureClient();
  const cleanText = String(content || '').trim();
  if (!postId || !cleanText) throw new Error('O texto da publicação não pode ficar vazio.');
  let { data, error } = await client
    .from('posts')
    .update({ content: cleanText, body: cleanText })
    .eq('id', postId)
    .select('*')
    .maybeSingle();
  if (error) {
    const res2 = await client
      .from('posts')
      .update({ content: cleanText })
      .eq('id', postId)
      .select('*')
      .maybeSingle();
    if (res2.error) throw res2.error;
    data = res2.data;
  }
  return data;
}

export async function deletePost(postId) {
  const client = ensureClient();
  const { error } = await client.from('posts').delete().eq('id', postId);
  if (error) throw error;
}

export async function togglePostReaction({ postId, userId, reactionType }) {
  const client = ensureClient();
  const { data: existing, error: selErr } = await client
    .from('post_reactions')
    .select('id')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .eq('reaction_type', reactionType)
    .maybeSingle();
  if (selErr) throw selErr;

  if (existing?.id) {
    const { error: delErr } = await client.from('post_reactions').delete().eq('id', existing.id);
    if (delErr) throw delErr;
    return false;
  }

  const { error: insErr } = await client.from('post_reactions').insert({
    post_id: postId,
    user_id: userId,
    reaction_type: reactionType,
  });
  if (insErr) throw insErr;
  return true;
}

export async function listPostComments(postId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('post_comments')
    .select('*')
    .eq('post_id', postId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return attachAuthorProfiles(data || [], 'author_id');
}

export async function createPostComment({ postId, authorId, content }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('post_comments')
    .insert({
      post_id: postId,
      author_id: authorId,
      content: content.trim(),
    })
    .select()
    .single();
  if (error) throw error;
  const [enriched] = await attachAuthorProfiles([data], 'author_id');
  client
    .from('posts')
    .select('author_id, content')
    .eq('id', postId)
    .maybeSingle()
    .then(({ data: postRow }) => {
      if (postRow?.author_id && postRow.author_id !== authorId) {
        const who = enriched?.author?.full_name || 'Alguém';
        createNotification({
          userId: postRow.author_id,
          actorId: authorId,
          type: 'comment',
          title: `${who} respondeu sua publicação`,
          body: content.trim().slice(0, 140),
          linkUrl: '/social',
        });
      }
    })
    .catch(() => {});
  return enriched;
}

export async function deletePostComment(commentId) {
  const client = ensureClient();
  const { error } = await client.from('post_comments').delete().eq('id', commentId);
  if (error) throw error;
}

export async function markCommentAsSolution({ postId, commentId, isSolution }) {
  const client = ensureClient();
  if (isSolution) {
    await client.from('post_comments').update({ is_solution: false }).eq('post_id', postId);
  }
  const { data: updated, error } = await client
    .from('post_comments')
    .update({ is_solution: Boolean(isSolution) })
    .eq('id', commentId)
    .select('author_id, content')
    .maybeSingle();
  if (error) throw error;
  if (isSolution && updated?.author_id) {
    createNotification({
      userId: updated.author_id,
      type: 'solution',
      title: 'Sua resposta foi marcada como Solução que iluminou!',
      body: String(updated.content || '').slice(0, 140),
      linkUrl: '/social',
    });
  }
}

/* ===========================
   MUNDO SOCIAL — CHAT PRIVADO (DM 1-a-1)
   =========================== */

export async function searchProfiles(query = '', excludeUserId = null, limit = 12) {
  const client = ensureClient();
  const q = String(query || '').trim();
  let req = client
    .from('profiles')
    .select('id, full_name, avatar_url, bio')
    .order('full_name', { ascending: true })
    .limit(limit);

  if (q) {
    req = req.ilike('full_name', `%${q}%`);
  }
  if (excludeUserId) {
    req = req.neq('id', excludeUserId);
  }

  const { data, error } = await req;
  if (error) throw error;
  return data || [];
}

export async function listDirectMessages(userId, limit = 250) {
  const client = ensureClient();
  if (!userId) return [];
  const { data, error } = await client
    .from('direct_messages')
    .select('*')
    .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
    .order('created_at', { ascending: true })
    .limit(limit);

  if (error) throw error;
  const rows = data || [];
  if (rows.length === 0) return [];

  const withSender = await attachAuthorProfiles(rows, 'sender_id');
  const receiverIds = [...new Set(withSender.map((r) => r.receiver_id).filter(Boolean))];
  if (receiverIds.length === 0) return withSender;

  const { data: profiles } = await client
    .from('profiles')
    .select('id, full_name, avatar_url')
    .in('id', receiverIds);

  const map = new Map((profiles || []).map((p) => [p.id, p]));
  return withSender.map((row) => ({
    ...row,
    sender: row.author || null,
    receiver: map.get(row.receiver_id) || null,
  }));
}

export async function sendDirectMessage({ senderId, receiverId, content }) {
  const client = ensureClient();
  const clean = String(content || '').trim();
  if (!clean) throw new Error('Digite uma mensagem antes de enviar.');
  if (!senderId || !receiverId || senderId === receiverId) {
    throw new Error('Destinatário inválido.');
  }
  const { data, error } = await client
    .from('direct_messages')
    .insert({
      sender_id: senderId,
      receiver_id: receiverId,
      content: clean,
    })
    .select('*')
    .single();
  if (error) throw error;

  const { data: profiles } = await client
    .from('profiles')
    .select('id, full_name, avatar_url')
    .in('id', [senderId, receiverId]);
  const map = new Map((profiles || []).map((p) => [p.id, p]));

  const senderProfile = map.get(senderId) || null;
  createNotification({
    userId: receiverId,
    actorId: senderId,
    type: 'dm',
    title: `Nova mensagem privada de ${senderProfile?.full_name || 'um membro'}`,
    body: clean.slice(0, 140),
    linkUrl: '/social?tab=dm',
  });

  return {
    ...data,
    sender: senderProfile,
    receiver: map.get(receiverId) || null,
  };
}

export async function markConversationRead({ userId, peerId }) {
  const client = ensureClient();
  if (!userId || !peerId) return;
  const { error } = await client
    .from('direct_messages')
    .update({ is_read: true })
    .eq('receiver_id', userId)
    .eq('sender_id', peerId)
    .eq('is_read', false);
  if (error) throw error;
}

export async function deleteDirectMessage(messageId) {
  const client = ensureClient();
  const { error } = await client.from('direct_messages').delete().eq('id', messageId);
  if (error) throw error;
}

/* ===========================
   MUNDO EDITORIAL (LIVROS)
   =========================== */

export async function listPublishedBooks({ category = null, search = '' } = {}) {
  const client = ensureClient();
  let query = client
    .from('books')
    .select('*')
    .eq('status', 'published')
    .order('is_featured', { ascending: false })
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });

  const { data, error } = await query;
  if (error) throw error;

  let rows = data || [];
  if (category && category !== 'Todas') {
    rows = rows.filter(
      (b) =>
        b.category === category ||
        (Array.isArray(b.categories) && b.categories.includes(category))
    );
  }
  const term = search.trim().toLowerCase();
  if (term) {
    rows = rows.filter(
      (b) =>
        (b.title || '').toLowerCase().includes(term) ||
        (b.subtitle || '').toLowerCase().includes(term) ||
        (b.synopsis || '').toLowerCase().includes(term) ||
        (b.category || '').toLowerCase().includes(term) ||
        (Array.isArray(b.categories) && b.categories.some((c) => String(c).toLowerCase().includes(term)))
    );
  }

  return attachAuthorProfiles(rows, 'author_id');
}

export async function listMyBooks(authorId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('books')
    .select('*, book_chapters(count)')
    .eq('author_id', authorId)
    .order('updated_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });
  if (error) {
    const fallback = await client
      .from('books')
      .select('*')
      .eq('author_id', authorId)
      .order('updated_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });
    if (fallback.error) throw fallback.error;
    return fallback.data || [];
  }
  return (data || []).map((b) => ({
    ...b,
    chapters_count: Array.isArray(b.book_chapters) ? Number(b.book_chapters[0]?.count || 0) : 0,
  }));
}

export async function registerBookRead(bookId) {
  if (!bookId) return null;
  const client = ensureClient();
  try {
    const { data, error } = await client.rpc('register_book_read', { p_book_id: bookId });
    if (error) return null;
    return typeof data === 'number' ? data : null;
  } catch {
    return null;
  }
}

export async function countActiveLibraryAuthors() {
  const client = ensureClient();
  try {
    const { data, error } = await client
      .from('books')
      .select('author_id')
      .eq('status', 'published');
    if (error || !Array.isArray(data)) return 0;
    return new Set(data.map((r) => r.author_id).filter(Boolean)).size;
  } catch {
    return 0;
  }
}

export async function getBook(bookId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('books')
    .select('*')
    .eq('id', bookId)
    .single();
  if (error) throw error;
  const [enriched] = await attachAuthorProfiles([data], 'author_id');
  return enriched;
}

export async function createBook({
  authorId,
  authorName = 'Autor EloLume',
  title,
  subtitle = '',
  synopsis = '',
  category = 'Geral / Ensaio Livre',
  categories = null,
  sourceType = 'studio',
  copyrightDeclaration = null,
  allowDownload = false,
  authorStudyStatus = null,
  authorQualification = null,
  authorCourse = null,
  authorInstitution = null,
  authorRegistry = null,
  requiresEndorsement = false,
  requiredEndorsements = 0,
  coverTheme = 'cosmos',
}) {
  const client = ensureClient();
  const now = new Date().toISOString();
  const normalizedCategories =
    Array.isArray(categories) && categories.length
      ? [...new Set(categories.map((c) => String(c).trim()).filter(Boolean))].slice(0, 3)
      : [category || 'Geral / Ensaio Livre'];
  const primaryCategory = normalizedCategories[0] || 'Geral / Ensaio Livre';
  const safeAuthorName = String(authorName || 'Autor EloLume').trim() || 'Autor EloLume';

  const { data, error } = await client
    .from('books')
    .insert({
      author_id: authorId,
      author: safeAuthorName,
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      synopsis: synopsis.trim() || null,
      category: primaryCategory,
      categories: normalizedCategories,
      source_type: sourceType === 'pdf' ? 'pdf' : 'studio',
      copyright_declaration: copyrightDeclaration || null,
      allow_download: Boolean(allowDownload),
      author_study_status: authorStudyStatus || null,
      author_qualification: authorQualification || null,
      author_course: authorCourse ? authorCourse.trim() : null,
      author_institution: authorInstitution ? authorInstitution.trim() : null,
      author_registry: authorRegistry ? authorRegistry.trim() : null,
      requires_endorsement: Boolean(requiresEndorsement),
      required_endorsements: requiresEndorsement ? requiredEndorsements || 5 : 0,
      endorsements_count: 0,
      is_featured: false,
      status: 'draft',
      cover_theme: coverTheme || 'cosmos',
      updated_at: now,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateBook(bookId, patch) {
  const client = ensureClient();
  const { data, error } = await client
    .from('books')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', bookId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteBook(bookId) {
  const client = ensureClient();
  const { error } = await client.from('books').delete().eq('id', bookId);
  if (error) throw error;
}

export async function publishBookWithTerms(bookId, { termsVersion = 'v1.0' } = {}) {
  const client = ensureClient();
  const now = new Date().toISOString();
  const { data, error } = await client
    .from('books')
    .update({
      status: 'published',
      terms_accepted_at: now,
      terms_version: termsVersion,
      published_at: now,
      updated_at: now,
    })
    .eq('id', bookId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function uploadBookCover(userId, bookId, file) {
  const client = ensureClient();
  if (!file) throw new Error('Nenhum arquivo selecionado.');
  if (!file.type.startsWith('image/')) {
    throw new Error('Envie uma imagem válida (JPG, PNG ou WebP).');
  }
  if (file.size > 3 * 1024 * 1024) {
    throw new Error('A imagem da capa deve ter no máximo 3 MB.');
  }

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${userId}/${bookId}-${Date.now()}.${ext || 'jpg'}`;

  const { error: uploadError } = await client.storage
    .from('book-covers')
    .upload(path, file, { upsert: true, contentType: file.type });

  if (uploadError) throw uploadError;

  const { data: urlData } = client.storage.from('book-covers').getPublicUrl(path);
  const publicUrl = urlData?.publicUrl;

  if (!publicUrl) throw new Error('Não foi possível gerar o link público da capa.');

  await updateBook(bookId, { cover_url: publicUrl });
  return publicUrl;
}

export async function removeBookCover(bookId) {
  return updateBook(bookId, { cover_url: null });
}

export async function uploadBookImage(userId, bookId, file) {
  const client = ensureClient();
  if (!file) throw new Error('Nenhuma imagem selecionada.');
  if (!file.type.startsWith('image/')) {
    throw new Error('Envie uma imagem válida (JPG, PNG ou WebP).');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('A imagem da página deve ter no máximo 5 MB.');
  }

  const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${userId}/pages/${bookId}-${Date.now()}.${ext || 'png'}`;

  const { error: uploadError } = await client.storage
    .from('book-covers')
    .upload(path, file, { upsert: true, contentType: file.type });

  if (uploadError) throw uploadError;

  const { data: urlData } = client.storage.from('book-covers').getPublicUrl(path);
  const publicUrl = urlData?.publicUrl;

  if (!publicUrl) throw new Error('Não foi possível gerar o link público da imagem.');
  return publicUrl;
}

export async function uploadBookPdf(userId, bookId, file) {
  const client = ensureClient();
  if (!file) throw new Error('Selecione um arquivo PDF.');
  const isPdf =
    file.type === 'application/pdf' ||
    String(file.name || '').toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    throw new Error('O arquivo precisa estar no formato PDF (.pdf).');
  }
  if (file.size > 30 * 1024 * 1024) {
    throw new Error('O arquivo PDF deve ter no máximo 30 MB.');
  }

  const path = `${userId}/${bookId}-${Date.now()}.pdf`;
  const { error: uploadError } = await client.storage
    .from('book-pdfs')
    .upload(path, file, { upsert: true, contentType: 'application/pdf' });

  if (uploadError) throw uploadError;

  const { data: urlData } = client.storage.from('book-pdfs').getPublicUrl(path);
  const publicUrl = urlData?.publicUrl;
  if (!publicUrl) throw new Error('Não foi possível gerar o link público do PDF.');

  const updated = await updateBook(bookId, {
    source_type: 'pdf',
    pdf_url: publicUrl,
    pdf_filename: file.name,
    pdf_size_bytes: file.size,
  });

  return updated;
}

/* ===========================
   MARCADORES DE PÁGINA (PDF)
   =========================== */

export async function listPdfBookmarks(userId, bookId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('pdf_bookmarks')
    .select('*')
    .eq('user_id', userId)
    .eq('book_id', bookId)
    .order('page_number', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createPdfBookmark({ userId, bookId, pageNumber, label = '' }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('pdf_bookmarks')
    .insert({
      user_id: userId,
      book_id: bookId,
      page_number: Number(pageNumber),
      label: label ? label.trim() : null,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deletePdfBookmark(bookmarkId) {
  const client = ensureClient();
  const { error } = await client.from('pdf_bookmarks').delete().eq('id', bookmarkId);
  if (error) throw error;
}

/* ===========================
   SEÇÕES / CAPÍTULOS E PÁGINAS
   =========================== */

export async function listChapters(bookId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('book_chapters')
    .select('*')
    .eq('book_id', bookId)
    .order('chapter_number', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function createChapter({
  bookId,
  title,
  chapterNumber,
  sectionType = 'chapter',
}) {
  const client = ensureClient();
  const { data, error } = await client
    .from('book_chapters')
    .insert({
      book_id: bookId,
      title: title.trim(),
      chapter_number: chapterNumber,
      section_type: sectionType,
      is_finished: false,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateChapter(chapterId, patch) {
  const client = ensureClient();
  const { data, error } = await client
    .from('book_chapters')
    .update(patch)
    .eq('id', chapterId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function setChapterFinished(chapterId, isFinished) {
  return updateChapter(chapterId, { is_finished: Boolean(isFinished) });
}

export async function deleteChapter(chapterId) {
  const client = ensureClient();
  const { error } = await client.from('book_chapters').delete().eq('id', chapterId);
  if (error) throw error;
}

export async function listPages(chapterId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('chapter_pages')
    .select('*')
    .eq('chapter_id', chapterId)
    .order('page_number', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function listBookStructure(bookId) {
  const client = ensureClient();
  const [chapters, references] = await Promise.all([
    listChapters(bookId),
    listBookReferences(bookId),
  ]);
  const chapterIds = chapters.map((c) => c.id);

  let pages = [];
  if (chapterIds.length > 0) {
    const { data, error } = await client
      .from('chapter_pages')
      .select('*')
      .in('chapter_id', chapterIds)
      .order('page_number', { ascending: true });
    if (error) throw error;
    pages = data || [];
  }

  const pagesByChapter = new Map();
  for (const p of pages) {
    if (!pagesByChapter.has(p.chapter_id)) pagesByChapter.set(p.chapter_id, []);
    pagesByChapter.get(p.chapter_id).push(p);
  }

  return {
    chapters: chapters.map((c) => ({
      ...c,
      pages: pagesByChapter.get(c.id) || [],
    })),
    pages,
    references,
  };
}

export async function createPage({ chapterId, pageNumber, content = '' }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('chapter_pages')
    .insert({
      chapter_id: chapterId,
      page_number: pageNumber,
      content,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updatePage(pageId, { content }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('chapter_pages')
    .update({
      content,
      updated_at: new Date().toISOString(),
    })
    .eq('id', pageId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deletePage(pageId) {
  const client = ensureClient();
  const { error } = await client.from('chapter_pages').delete().eq('id', pageId);
  if (error) throw error;
}

/* ===========================
   REFERÊNCIAS / BIBLIOGRAFIA
   =========================== */

export async function listBookReferences(bookId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('book_references')
    .select('*')
    .eq('book_id', bookId)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function createBookReference({
  bookId,
  title,
  url = null,
  notes = null,
  position = 1,
}) {
  const client = ensureClient();
  let cleanUrl = url ? url.trim() : null;
  if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
    cleanUrl = `https://${cleanUrl}`;
  }

  const { data, error } = await client
    .from('book_references')
    .insert({
      book_id: bookId,
      title: title.trim(),
      url: cleanUrl,
      notes: notes ? notes.trim() : null,
      position,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteBookReference(referenceId) {
  const client = ensureClient();
  const { error } = await client.from('book_references').delete().eq('id', referenceId);
  if (error) throw error;
}

/* ===========================
   BIBLIOTECA PESSOAL, NOTAS & PROJETOS
   =========================== */

export async function listSavedBooks(userId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('saved_books')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function toggleSavedBook(userId, bookId) {
  const client = ensureClient();
  const { data: existing } = await client
    .from('saved_books')
    .select('id')
    .eq('user_id', userId)
    .eq('book_id', bookId)
    .maybeSingle();

  if (existing) {
    const { error } = await client.from('saved_books').delete().eq('id', existing.id);
    if (error) throw error;
    return { saved: false };
  }

  const { error } = await client
    .from('saved_books')
    .insert({ user_id: userId, book_id: bookId });
  if (error) throw error;
  return { saved: true };
}

export async function listNotes(userId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('notes')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createNote({ userId, title, content, world = 'editorial' }) {
  const client = ensureClient();
  const { data, error } = await client
    .from('notes')
    .insert({ user_id: userId, title, content, world })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteNote(noteId) {
  const client = ensureClient();
  const { error } = await client.from('notes').delete().eq('id', noteId);
  if (error) throw error;
}

export async function listEduProjects({ world = null } = {}) {
  const client = ensureClient();
  let query = client
    .from('edu_projects')
    .select('*')
    .order('created_at', { ascending: false });
  if (world) query = query.eq('world', world);
  const { data, error } = await query;
  if (error) throw error;
  return attachAuthorProfiles(data || [], 'author_id');
}

export async function createEduProject(payload) {
  const client = ensureClient();
  const { data, error } = await client
    .from('edu_projects')
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteEduProject(projectId) {
  const client = ensureClient();
  const { error } = await client.from('edu_projects').delete().eq('id', projectId);
  if (error) throw error;
}


/* ===========================
   ADMIN — REVISÃO DE AUTORES
   =========================== */

export async function listAuthorReviewQueue() {
  const client = ensureClient();
  const { data, error } = await client
    .from('profiles')
    .select(
      'id, full_name, avatar_url, is_author, author_cpf, author_area, author_study_status, author_qualification, author_semester, author_course, author_institution, author_registry, author_document_url, author_verification_status, author_ai_review, author_rejection_reason, author_reviewed_at'
    )
    .in('author_verification_status', ['pending_review', 'verified', 'rejected'])
    .order('author_reviewed_at', { ascending: false, nullsFirst: true });
  if (error) throw error;
  return data || [];
}

export async function getAuthorDocumentSignedUrl(filePath, expiresInSeconds = 300) {
  const client = ensureClient();
  if (!filePath) throw new Error('Nenhum comprovante vinculado a este autor.');
  const { data, error } = await client.storage
    .from('author-documents')
    .createSignedUrl(filePath, expiresInSeconds);
  if (error) throw error;
  if (!data?.signedUrl) throw new Error('Não foi possível gerar o link temporário do comprovante.');
  return data.signedUrl;
}

export async function adminSetAuthorVerification(profileId, { status, rejectionReason = null } = {}) {
  const client = ensureClient();
  const allowed = ['pending_review', 'verified', 'rejected'];
  if (!allowed.includes(status)) {
    throw new Error('Status de verificação inválido.');
  }
  const now = new Date().toISOString();
  const patch = {
    author_verification_status: status,
    author_rejection_reason: status === 'rejected' ? (rejectionReason || '').trim() || null : null,
    author_reviewed_at: now,
  };
  const { data, error } = await client
    .from('profiles')
    .update(patch)
    .eq('id', profileId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}


/* ===========================
   MUNDO TECNOLOGIA — PROJETOS & DESAFIOS
   =========================== */

export async function listTechProjects({ area = null, includeDraftsForUserId = null } = {}) {
  const client = ensureClient();
  let query = client
    .from('tech_projects')
    .select('*')
    .order('created_at', { ascending: false });

  if (area && area !== 'Todos') {
    query = query.eq('area', area);
  }
  if (!includeDraftsForUserId) {
    query = query.eq('status', 'published');
  }

  const { data, error } = await query;
  if (error) throw error;
  return attachAuthorProfiles(data || [], 'author_id');
}

export async function getTechProject(projectId) {
  const client = ensureClient();
  const { data, error } = await client
    .from('tech_projects')
    .select('*')
    .eq('id', projectId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const [withAuthor] = await attachAuthorProfiles([data], 'author_id');
  return withAuthor || data;
}

export async function createTechProject({
  authorId,
  title,
  summary,
  area = 'Sistemas',
  stack = [],
  repoUrl = null,
  demoUrl = null,
  architectureBlocks = [],
  status = 'published',
}) {
  const client = ensureClient();
  const cleanStack = Array.isArray(stack)
    ? stack.map((s) => String(s || '').trim()).filter(Boolean)
    : [];
  const { data, error } = await client
    .from('tech_projects')
    .insert({
      author_id: authorId,
      title: String(title || '').trim(),
      summary: String(summary || '').trim(),
      area: String(area || 'Sistemas').trim(),
      stack: cleanStack,
      repo_url: repoUrl ? String(repoUrl).trim() : null,
      demo_url: demoUrl ? String(demoUrl).trim() : null,
      architecture_blocks: Array.isArray(architectureBlocks) ? architectureBlocks : [],
      status: status === 'draft' ? 'draft' : 'published',
    })
    .select('*')
    .single();
  if (error) throw error;
  const [withAuthor] = await attachAuthorProfiles([data], 'author_id');
  return withAuthor || data;
}

export async function updateTechProject(projectId, patch) {
  const client = ensureClient();
  const { data, error } = await client
    .from('tech_projects')
    .update(patch)
    .eq('id', projectId)
    .select('*')
    .single();
  if (error) throw error;
  const [withAuthor] = await attachAuthorProfiles([data], 'author_id');
  return withAuthor || data;
}

export async function deleteTechProject(projectId) {
  const client = ensureClient();
  const { error } = await client.from('tech_projects').delete().eq('id', projectId);
  if (error) throw error;
  return true;
}

export async function listTechChallenges() {
  const client = ensureClient();
  const { data, error } = await client
    .from('tech_challenges')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return attachAuthorProfiles(data || [], 'author_id');
}

export async function createTechChallenge({
  authorId,
  title,
  problemStatement,
  beneficiary,
  difficulty = 'Intermediário',
  status = 'Aberto',
}) {
  const client = ensureClient();
  const { data, error } = await client
    .from('tech_challenges')
    .insert({
      author_id: authorId,
      title: String(title || '').trim(),
      problem_statement: String(problemStatement || '').trim(),
      beneficiary: String(beneficiary || '').trim(),
      difficulty,
      status,
    })
    .select('*')
    .single();
  if (error) throw error;
  const [withAuthor] = await attachAuthorProfiles([data], 'author_id');
  return withAuthor || data;
}

export async function updateTechChallenge(challengeId, patch) {
  const client = ensureClient();
  const { data, error } = await client
    .from('tech_challenges')
    .update(patch)
    .eq('id', challengeId)
    .select('*')
    .single();
  if (error) throw error;
  const [withAuthor] = await attachAuthorProfiles([data], 'author_id');
  return withAuthor || data;
}

export async function deleteTechChallenge(challengeId) {
  const client = ensureClient();
  const { error } = await client.from('tech_challenges').delete().eq('id', challengeId);
  if (error) throw error;
  return true;
}

export async function listTechChallengeSubmissions(challengeId = null) {
  const client = ensureClient();
  let query = client
    .from('tech_challenge_submissions')
    .select('*')
    .order('created_at', { ascending: false });
  if (challengeId) {
    query = query.eq('challenge_id', challengeId);
  }
  const { data, error } = await query;
  if (error) throw error;
  return attachAuthorProfiles(data || [], 'author_id');
}

export async function createTechChallengeSubmission({
  challengeId,
  authorId,
  projectId = null,
  title,
  description,
  repoUrl = null,
  demoUrl = null,
}) {
  const client = ensureClient();
  const { data, error } = await client
    .from('tech_challenge_submissions')
    .insert({
      challenge_id: challengeId,
      author_id: authorId,
      project_id: projectId || null,
      title: String(title || '').trim(),
      description: String(description || '').trim(),
      repo_url: repoUrl ? String(repoUrl).trim() : null,
      demo_url: demoUrl ? String(demoUrl).trim() : null,
    })
    .select('*')
    .single();
  if (error) throw error;
  const [withAuthor] = await attachAuthorProfiles([data], 'author_id');
  return withAuthor || data;
}

export async function deleteTechChallengeSubmission(submissionId) {
  const client = ensureClient();
  const { error } = await client.from('tech_challenge_submissions').delete().eq('id', submissionId);
  if (error) throw error;
  return true;
}

export const db = {
  getProfile,
  fetchMyProfile,
  fetchUnreadNotificationsCount,
  updateProfile,
  saveAuthorProfile,
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  createNotification,
  listMyFollowingIds,
  toggleFollow,
  listCommunityMembers,
  getPublicMemberSummary,
  uploadSocialImage,
  listPosts,
  createPost,
  updatePost,
  deletePost,
  togglePostReaction,
  listPostComments,
  createPostComment,
  deletePostComment,
  markCommentAsSolution,
  searchProfiles,
  listDirectMessages,
  sendDirectMessage,
  markConversationRead,
  deleteDirectMessage,
  listPublishedBooks,
  listMyBooks,
  registerBookRead,
  countActiveLibraryAuthors,
  getBook,
  createBook,
  updateBook,
  deleteBook,
  publishBookWithTerms,
  uploadBookCover,
  uploadBookImage,
  removeBookCover,
  uploadBookPdf,
  listPdfBookmarks,
  createPdfBookmark,
  deletePdfBookmark,
  listChapters,
  createChapter,
  updateChapter,
  setChapterFinished,
  deleteChapter,
  listPages,
  listBookStructure,
  createPage,
  updatePage,
  deletePage,
  listBookReferences,
  createBookReference,
  deleteBookReference,
  listSavedBooks,
  toggleSavedBook,
  listNotes,
  createNote,
  deleteNote,
  listEduProjects,
  createEduProject,
  deleteEduProject,
  listAuthorReviewQueue,
  getAuthorDocumentSignedUrl,
  adminSetAuthorVerification,
  listTechProjects,
  getTechProject,
  createTechProject,
  updateTechProject,
  deleteTechProject,
  listTechChallenges,
  createTechChallenge,
  updateTechChallenge,
  deleteTechChallenge,
  listTechChallengeSubmissions,
  createTechChallengeSubmission,
  deleteTechChallengeSubmission,
};

export default db;
