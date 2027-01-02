import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { openAuthModal } from '../components/authModal.js';
import { showToast } from '../components/toast.js';
import { supabase } from '../services/supabase.js';

const TOPICS = ['Todos', 'Engenharia', 'Computação', 'Matemática', 'Física', 'Banco de Dados', 'Estudos', 'Educação', 'Outro'];

const INITIAL_VIDEOS = [
  {
    id: 'official-vid-1',
    title: 'Arquitetura de Software na Prática: Camadas e Módulos',
    topic: 'Engenharia',
    duration: '18 min',
    video_url: '',
    author_name: 'EloLume Oficial',
    institution_id: null,
    institution_name: null,
    visibility: 'public',
    description: 'Como organizar um sistema real separando apresentação, estado, serviços e segurança.',
    is_official: true,
  },
  {
    id: 'official-vid-2',
    title: 'Banco de Dados Relacional e Segurança com RLS',
    topic: 'Banco de Dados',
    duration: '22 min',
    video_url: '',
    author_name: 'EloLume Oficial',
    institution_id: null,
    institution_name: null,
    visibility: 'public',
    description: 'Entenda como chaves estrangeiras e Row Level Security protegem cada usuário e instituição.',
    is_official: true,
  },
  {
    id: 'official-vid-3',
    title: 'Leitura Ativa e Organização de Anotações Científicas',
    topic: 'Estudos',
    duration: '14 min',
    video_url: '',
    author_name: 'EloLume Oficial',
    institution_id: null,
    institution_name: null,
    visibility: 'public',
    description: 'Técnicas para transformar aulas e capítulos densos em notas reutilizáveis.',
    is_official: true,
  },
];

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

function ensureVideoStyles() {
  if (document.getElementById('elolume-videos-cloud-styles')) return;
  const style = document.createElement('style');
  style.id = 'elolume-videos-cloud-styles';
  style.textContent = `
    .vid-wrap { max-width: 1120px; margin: 0 auto; padding: 12px 0 48px; color: #0f172a; }
    .vid-banner {
      background: #fff; border: 1px solid #dce3ee; border-radius: 18px; padding: 22px 24px; margin-bottom: 16px;
      display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; flex-wrap: wrap;
    }
    .vid-badge {
      display: inline-flex; align-items: center; gap: 7px; padding: 4px 11px; border-radius: 999px;
      font-size: 11.5px; font-weight: 700; background: #fef2f2; color: #991b1b; border: 1px solid #fecaca;
    }
    .vid-dot { width: 7px; height: 7px; border-radius: 50%; background: #dc2626; display: inline-block; }
    .vid-banner h1 { font-size: clamp(20px, 2.6vw, 26px); margin: 10px 0 6px; font-weight: 800; letter-spacing: -0.02em; }
    .vid-banner p { margin: 0; color: #475569; max-width: 680px; font-size: 14px; }
    .vid-btn {
      border: none; border-radius: 10px; padding: 8px 14px; font-weight: 700; font-size: 13px;
      cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
    }
    .vid-btn-primary { background: linear-gradient(135deg, #991b1b 0%, #7f1d1d 100%); color: #fff; }
    .vid-btn-outline { background: #fff; color: #0f172a; border: 1px solid #cfd8e5; }
    .vid-filters { display: flex; gap: 7px; flex-wrap: wrap; margin-bottom: 16px; align-items: center; }
    .vid-chip {
      border: 1px solid #dce3ee; background: #fff; color: #475569; padding: 6px 12px;
      border-radius: 999px; font-size: 12.5px; font-weight: 600; cursor: pointer;
    }
    .vid-chip.active { background: #1e293b; color: #fff; border-color: #1e293b; }
    .vid-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 14px; }
    .vid-card {
      background: #fff; border: 1px solid #dce3ee; border-radius: 15px; padding: 18px;
      display: flex; flex-direction: column; gap: 10px;
    }
    .vid-card h2 { margin: 0; font-size: 16.5px; line-height: 1.3; }
    .vid-card p { margin: 0; font-size: 13.5px; color: #475569; flex: 1; }
    .vid-panel { background: #fff; border: 1px solid #dce3ee; border-radius: 15px; padding: 20px; margin-bottom: 16px; }
    .vid-player-frame { width: 100%; aspect-ratio: 16 / 9; border: 0; border-radius: 12px; background: #0f172a; display: block; }
    .vid-field { margin-bottom: 11px; }
    .vid-field label { display: block; font-size: 12.5px; font-weight: 700; color: #334155; margin-bottom: 4px; }
    .vid-field input, .vid-field textarea, .vid-field select {
      width: 100%; border: 1px solid #cfd8e5; border-radius: 10px; padding: 9px 11px;
      font-family: inherit; font-size: 13.5px; background: #fff; color: #0f172a;
    }
    .vid-tag {
      font-size: 11px; font-weight: 700; text-transform: uppercase; padding: 3px 9px;
      border-radius: 999px; background: #f1f5f9; color: #334155; border: 1px solid #dce3ee;
    }
    .vid-tag-inst { background: #eef3fb; color: #1f3659; border-color: #c7d6ec; }
    .vid-tag-done { background: #ecfdf5; color: #166534; border-color: #bbf7d0; }
  `;
  document.head.appendChild(style);
}

export function mount(stageElement, context = {}) {
  ensureVideoStyles();

  const store = context?.store;
  const controller = new AbortController();
  const { signal } = controller;

  const state = {
    activeTopic: 'Todos',
    onlyMyInstitution: false,
    showCreateForm: false,
    activeVideoId: null,

    dbVideos: [],
    progressMap: {}, // { [videoId]: { watched, notes } }
    myMemberships: [],
    loading: false,
    savingVideo: false,
    savingNote: false,

    // Form novo vídeo
    fTitle: '',
    fTopic: 'Engenharia',
    fDuration: '15 min',
    fUrl: '',
    fDesc: '',
    fInstitutionId: '',
    fVisibility: 'public',
    currentNoteDraft: '',
  };

  function getUser() {
    return store?.getState ? store.getState().user : null;
  }

  function getProfile() {
    return store?.getState ? store.getState().profile : null;
  }

  function getAllVideos() {
    return [...state.dbVideos, ...INITIAL_VIDEOS];
  }

  function getActiveVideo() {
    if (!state.activeVideoId) return null;
    return getAllVideos().find((v) => v.id === state.activeVideoId) || null;
  }

  function getCreatorMemberships() {
    return state.myMemberships.filter(
      (m) => m.status === 'active' && ['professor', 'institution_curator', 'institution_admin'].includes(m.role)
    );
  }

  async function loadCloudData() {
    if (!supabase) return;
    const user = getUser();
    state.loading = true;

    try {
      const vidRes = await supabase
        .from('elolume_videos')
        .select('id, title, description, topic, duration, video_url, author_id, author_name, institution_id, visibility, created_at, institutions(name)')
        .order('created_at', { ascending: false })
        .limit(60);

      if (!vidRes.error && Array.isArray(vidRes.data)) {
        state.dbVideos = vidRes.data.map((r) => ({
          ...r,
          institution_name: r.institutions?.name || null,
          is_official: false,
        }));
      }

      if (user) {
        const [progRes, memRes] = await Promise.all([
          supabase.from('video_watch_progress').select('video_id, watched, notes').eq('user_id', user.id),
          supabase
            .from('institution_members')
            .select('institution_id, role, status, institutions(id, name)')
            .eq('user_id', user.id)
            .eq('status', 'active'),
        ]);

        if (!progRes.error && Array.isArray(progRes.data)) {
          const map = {};
          progRes.data.forEach((p) => {
            map[p.video_id] = { watched: Boolean(p.watched), notes: p.notes || '' };
          });
          state.progressMap = map;
        }
        if (!memRes.error && Array.isArray(memRes.data)) {
          state.myMemberships = memRes.data;
        }
      } else {
        state.progressMap = {};
        state.myMemberships = [];
      }
    } catch {
      // mantém fallback limpo
    } finally {
      state.loading = false;
      render();
    }
  }

  async function saveProgress(videoId, patch) {
    const user = getUser();
    if (!user) {
      openAuthModal('login');
      return;
    }
    const prev = state.progressMap[videoId] || { watched: false, notes: '' };
    const next = { ...prev, ...patch };
    state.progressMap[videoId] = next;
    render();

    if (supabase) {
      const { error } = await supabase.from('video_watch_progress').upsert(
        {
          user_id: user.id,
          video_id: String(videoId),
          watched: Boolean(next.watched),
          notes: next.notes || '',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,video_id' }
      );
      if (error) {
        showToast(error.message || 'Execute o SQL do Mundo Vídeos no Supabase para salvar na nuvem.', 'error');
      }
    }
  }

  function renderPlayerView(vid) {
    const embed = getYoutubeEmbedUrl(vid.video_url);
    const prog = state.progressMap[vid.id] || { watched: false, notes: '' };

    return `
      <div style="margin-bottom:12px;">
        <button class="vid-btn vid-btn-outline" id="vid-close-player">← Voltar ao catálogo de vídeos</button>
      </div>
      <div class="vid-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <span class="vid-tag">${escapeText(vid.topic)} · ${escapeText(vid.duration || 'Aula')}</span>
            ${
              vid.institution_name
                ? `<span class="vid-tag vid-tag-inst">${escapeText(vid.institution_name)}${vid.visibility === 'institution_only' ? ' · Exclusivo' : ''}</span>`
                : ''
            }
            ${prog.watched ? `<span class="vid-tag vid-tag-done">✓ Assistido</span>` : ''}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="vid-btn vid-btn-outline" id="vid-toggle-watched">
              ${prog.watched ? 'Desmarcar assistido' : '✓ Marcar como assistido'}
            </button>
            <button class="vid-btn vid-btn-outline" data-vid-nav="/social?type=duvida&world=videos&draft=${encodeURIComponent(`Dúvida sobre o vídeo "${vid.title}": `)}">
              Tirar dúvida no Social
            </button>
          </div>
        </div>

        <h2 style="margin:0 0 6px; font-size:21px;">${escapeText(vid.title)}</h2>
        <div style="font-size:13px; color:#64748b; margin-bottom:14px;">Por <strong>${escapeText(vid.author_name || 'EloLume')}</strong></div>

        ${
          embed
            ? `<iframe class="vid-player-frame" src="${embed}" title="${escapeText(vid.title)}" allowfullscreen></iframe>`
            : vid.video_url
              ? `<div style="padding:20px; background:#f8fafc; border:1px solid #dce3ee; border-radius:12px;">
                   <a href="${escapeText(vid.video_url)}" target="_blank" rel="noopener noreferrer" class="vid-btn vid-btn-primary">▶ Abrir link do vídeo</a>
                 </div>`
              : `<div style="padding:24px; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:12px; color:#64748b; font-size:13.5px;">
                   Vídeo demonstrativo da EloLume — publique um vídeo com link do YouTube para assistir embutido aqui!
                 </div>`
        }

        <p style="margin:14px 0 0; font-size:14.5px; color:#334155; line-height:1.6;">${escapeText(vid.description || '')}</p>

        <div style="margin-top:18px; padding-top:16px; border-top:1px solid #e2e8f0;">
          <h3 style="margin:0 0 6px; font-size:15px;">Minhas anotações deste vídeo (salvas na nuvem)</h3>
          <textarea id="vid-notes-input" rows="3" style="width:100%; border:1px solid #cfd8e5; border-radius:10px; padding:9px 11px; font-family:inherit; font-size:13.5px;" placeholder="Anote os pontos-chave e dúvidas enquanto assiste...">${escapeText(state.currentNoteDraft)}</textarea>
          <div style="margin-top:8px;">
            <button class="vid-btn vid-btn-primary" id="vid-save-notes" ${state.savingNote ? 'disabled' : ''}>
              ${state.savingNote ? 'Salvando...' : 'Salvar anotações'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderCreateForm() {
    const user = getUser();
    if (!user) {
      return `
        <div class="vid-panel" style="text-align:center;">
          <p style="margin:0 0 12px; color:#475569;">Faça login para publicar vídeos no Mundo Vídeos da EloLume.</p>
          <button class="vid-btn vid-btn-primary" id="vid-open-auth">Entrar / Criar Conta</button>
        </div>
      `;
    }

    const creatorInsts = getCreatorMemberships();
    return `
      <form id="vid-create-form" class="vid-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <h2 style="margin:0; font-size:18px;">Publicar vídeo na nuvem</h2>
          <button type="button" class="vid-btn vid-btn-outline" id="vid-cancel-create" style="padding:5px 10px; font-size:12px;">Fechar</button>
        </div>
        <div class="vid-field">
          <label>Título do vídeo</label>
          <input id="vf-title" value="${escapeText(state.fTitle)}" required placeholder="Ex.: Derivadas pela Raiz — Aula 01" />
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div class="vid-field">
            <label>Tema</label>
            <select id="vf-topic">
              ${TOPICS.filter((t) => t !== 'Todos')
                .map((t) => `<option value="${escapeText(t)}" ${state.fTopic === t ? 'selected' : ''}>${escapeText(t)}</option>`)
                .join('')}
            </select>
          </div>
          <div class="vid-field">
            <label>Duração</label>
            <input id="vf-duration" value="${escapeText(state.fDuration)}" placeholder="Ex.: 18 min" />
          </div>
        </div>
        <div class="vid-field">
          <label>Link do vídeo (YouTube — abre embutido dentro da EloLume)</label>
          <input id="vf-url" value="${escapeText(state.fUrl)}" required placeholder="https://youtube.com/watch?v=..." />
        </div>
        <div class="vid-field">
          <label>Resumo / Descrição</label>
          <textarea id="vf-desc" rows="2" placeholder="O que o estudante aprende assistindo este vídeo?">${escapeText(state.fDesc)}</textarea>
        </div>
        ${
          creatorInsts.length
            ? `
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div class="vid-field">
              <label>Publicar vinculado a (opcional)</label>
              <select id="vf-inst">
                <option value="">Público geral na EloLume</option>
                ${creatorInsts
                  .map(
                    (m) =>
                      `<option value="${escapeText(m.institution_id)}" ${state.fInstitutionId === m.institution_id ? 'selected' : ''}>${escapeText(m.institutions?.name || 'Instituição')}</option>`
                  )
                  .join('')}
              </select>
            </div>
            ${
              state.fInstitutionId
                ? `
              <div class="vid-field">
                <label>Visibilidade</label>
                <select id="vf-vis">
                  <option value="institution_only" ${state.fVisibility === 'institution_only' ? 'selected' : ''}>Exclusivo do Campus</option>
                  <option value="public" ${state.fVisibility === 'public' ? 'selected' : ''}>Público na EloLume</option>
                </select>
              </div>
            `
                : ''
            }
          </div>
        `
            : ''
        }
        <button type="submit" class="vid-btn vid-btn-primary" ${state.savingVideo ? 'disabled' : ''}>
          ${state.savingVideo ? 'Publicando...' : 'Publicar vídeo'}
        </button>
      </form>
    `;
  }

  function render() {
    const activeVid = getActiveVideo();
    const allVideos = getAllVideos();
    const filtered = allVideos.filter((v) => {
      if (state.onlyMyInstitution && !v.institution_id) return false;
      if (state.activeTopic !== 'Todos' && v.topic !== state.activeTopic) return false;
      return true;
    });

    stageElement.innerHTML = `
      <div class="vid-wrap">
        <section class="vid-banner">
          <div>
            <span class="vid-badge"><span class="vid-dot"></span> Mundo Vídeos · Nuvem &amp; Aulas</span>
            <h1>Aulas em vídeo, palestras e demonstrações sem distração.</h1>
            <p>Assista dentro da própria EloLume, salve suas anotações na nuvem e conecte vídeos diretamente às aulas do Mundo Educação.</p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="vid-btn vid-btn-primary" id="vid-toggle-create">+ Publicar Vídeo</button>
            <button class="vid-btn vid-btn-outline" data-vid-nav="/educacao">Ir para Mundo Educação</button>
          </div>
        </section>

        ${state.showCreateForm ? renderCreateForm() : ''}

        ${
          activeVid
            ? renderPlayerView(activeVid)
            : `
          <div class="vid-filters">
            ${TOPICS.map(
              (t) =>
                `<button class="vid-chip ${state.activeTopic === t ? 'active' : ''}" data-vid-topic="${escapeText(t)}">${escapeText(t)}</button>`
            ).join('')}
            ${
              state.myMemberships.length
                ? `<button class="vid-chip ${state.onlyMyInstitution ? 'active' : ''}" id="vid-toggle-inst">Da minha Instituição</button>`
                : ''
            }
          </div>

          <div class="vid-grid">
            ${
              filtered.length
                ? filtered
                    .map((v) => {
                      const prog = state.progressMap[v.id];
                      return `
                  <article class="vid-card">
                    <div style="display:flex; justify-content:space-between; gap:6px; flex-wrap:wrap;">
                      <span class="vid-tag">${escapeText(v.topic)} · ${escapeText(v.duration || 'Aula')}</span>
                      ${
                        v.institution_name
                          ? `<span class="vid-tag vid-tag-inst">${escapeText(v.institution_name)}</span>`
                          : prog?.watched
                            ? `<span class="vid-tag vid-tag-done">✓ Assistido</span>`
                            : ''
                      }
                    </div>
                    <h2>${escapeText(v.title)}</h2>
                    <p>${escapeText(v.description || '')}</p>
                    <div style="font-size:12.5px; color:#64748b; border-top:1px solid #eef2f7; padding-top:8px;">
                      Por <strong>${escapeText(v.author_name || 'EloLume')}</strong>
                    </div>
                    <div style="display:flex; justify-content:flex-end;">
                      <button class="vid-btn vid-btn-primary" data-vid-open="${escapeText(v.id)}">▶ Assistir vídeo</button>
                    </div>
                  </article>
                `;
                    })
                    .join('')
                : `<div class="vid-panel" style="grid-column:1/-1; text-align:center; color:#64748b;">Nenhum vídeo encontrado neste filtro ainda.</div>`
            }
          </div>
        `
        }
      </div>
    `;
  }

  stageElement.addEventListener(
    'click',
    async (e) => {
      const navBtn = e.target.closest('[data-vid-nav]');
      if (navBtn) {
        navigate(navBtn.getAttribute('data-vid-nav'));
        return;
      }

      if (e.target.closest('#vid-open-auth')) {
        openAuthModal('login');
        return;
      }

      if (e.target.closest('#vid-toggle-create')) {
        state.showCreateForm = !state.showCreateForm;
        render();
        return;
      }
      if (e.target.closest('#vid-cancel-create')) {
        state.showCreateForm = false;
        render();
        return;
      }

      const topicBtn = e.target.closest('[data-vid-topic]');
      if (topicBtn) {
        state.activeTopic = topicBtn.getAttribute('data-vid-topic');
        render();
        return;
      }

      if (e.target.closest('#vid-toggle-inst')) {
        state.onlyMyInstitution = !state.onlyMyInstitution;
        render();
        return;
      }

      const openBtn = e.target.closest('[data-vid-open]');
      if (openBtn) {
        state.activeVideoId = openBtn.getAttribute('data-vid-open');
        state.currentNoteDraft = state.progressMap[state.activeVideoId]?.notes || '';
        render();
        return;
      }

      if (e.target.closest('#vid-close-player')) {
        state.activeVideoId = null;
        render();
        return;
      }

      if (e.target.closest('#vid-toggle-watched') && state.activeVideoId) {
        const cur = Boolean(state.progressMap[state.activeVideoId]?.watched);
        await saveProgress(state.activeVideoId, { watched: !cur });
        showToast(!cur ? 'Vídeo marcado como assistido!' : 'Marcação removida.', 'success');
        return;
      }

      if (e.target.closest('#vid-save-notes') && state.activeVideoId) {
        state.savingNote = true;
        render();
        await saveProgress(state.activeVideoId, { notes: state.currentNoteDraft });
        state.savingNote = false;
        showToast('Anotações salvas na nuvem!', 'success');
        render();
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'input',
    (e) => {
      const id = e.target.id;
      if (id === 'vf-title') state.fTitle = e.target.value;
      if (id === 'vf-duration') state.fDuration = e.target.value;
      if (id === 'vf-url') state.fUrl = e.target.value;
      if (id === 'vf-desc') state.fDesc = e.target.value;
      if (id === 'vid-notes-input') state.currentNoteDraft = e.target.value;
    },
    { signal }
  );

  stageElement.addEventListener(
    'change',
    (e) => {
      const id = e.target.id;
      if (id === 'vf-topic') state.fTopic = e.target.value;
      if (id === 'vf-inst') {
        state.fInstitutionId = e.target.value;
        state.fVisibility = state.fInstitutionId ? 'institution_only' : 'public';
        render();
      }
      if (id === 'vf-vis') state.fVisibility = e.target.value;
    },
    { signal }
  );

  stageElement.addEventListener(
    'submit',
    async (e) => {
      if (e.target.id !== 'vid-create-form') return;
      e.preventDefault();
      const user = getUser();
      if (!user) {
        openAuthModal('login');
        return;
      }
      if (!state.fTitle.trim() || !state.fUrl.trim() || state.savingVideo) return;

      state.savingVideo = true;
      render();
      try {
        const instId = state.fInstitutionId || null;
        const { error } = await supabase.from('elolume_videos').insert({
          title: state.fTitle.trim(),
          description: state.fDesc.trim(),
          topic: state.fTopic,
          duration: state.fDuration.trim() || 'Aula',
          video_url: state.fUrl.trim(),
          author_id: user.id,
          author_name: getProfile()?.full_name || user.email?.split('@')[0] || 'Membro EloLume',
          institution_id: instId,
          visibility: instId ? state.fVisibility : 'public',
        });
        if (error) throw error;

        state.fTitle = '';
        state.fUrl = '';
        state.fDesc = '';
        state.showCreateForm = false;
        showToast('Vídeo publicado na nuvem!', 'success');
        await loadCloudData();
      } catch (err) {
        showToast(err?.message || 'Execute o SQL do Mundo Vídeos no Supabase primeiro.', 'error');
      } finally {
        state.savingVideo = false;
        render();
      }
    },
    { signal }
  );

  const unsubscribe = store?.subscribe
    ? store.subscribe((next, prev) => {
        if (next.user?.id !== prev.user?.id) loadCloudData();
      })
    : () => {};

  render();
  loadCloudData();

  return () => {
    controller.abort();
    unsubscribe();
  };
}
