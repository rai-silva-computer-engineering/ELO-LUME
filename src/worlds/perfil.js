import { navigate } from '../core/router.js';
import { escapeText } from '../core/sanitize.js';
import { openAuthModal } from '../components/authModal.js';
import { showToast } from '../components/toast.js';
import { signOut, getSession } from '../services/auth.js';
import { VISUAL_ASSETS } from '../assets/visualAssets.js';

const LOCAL_COVER_PREFIX = 'elolume_profile_cover_';

const GENDER_OPTIONS = ['Masculino', 'Feminino'];
const MARITAL_OPTIONS = ['Solteiro(a)', 'Namorando', 'Noivo(a)', 'Casado(a)'];
const RELIGION_OPTIONS = [
  'Sem religião',
  'Católico',
  'Adventista',
  'Batista',
  'Presbiteriano',
  'Messiânico',
  'Mórmon',
  'Outros',
];

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getInitials(name) {
  const parts = String(name || 'EL').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatReads(count) {
  const n = Number(count) || 0;
  return n === 1 ? '1 leitura' : `${n.toLocaleString('pt-BR')} leituras`;
}

function isValidCpf(rawCpf) {
  const cpf = String(rawCpf || '').replace(/\D/g, '');
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(cpf[i]) * (10 - i);
  let d1 = (sum * 10) % 11;
  if (d1 === 10) d1 = 0;
  if (d1 !== Number(cpf[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(cpf[i]) * (11 - i);
  let d2 = (sum * 10) % 11;
  if (d2 === 10) d2 = 0;
  return d2 === Number(cpf[10]);
}

function readLocalCover(userId) {
  if (!userId) return '';
  try {
    return localStorage.getItem(`${LOCAL_COVER_PREFIX}${userId}`) || '';
  } catch {
    return '';
  }
}

function saveLocalCover(userId, url) {
  if (!userId) return;
  try {
    if (url) localStorage.setItem(`${LOCAL_COVER_PREFIX}${userId}`, url);
    else localStorage.removeItem(`${LOCAL_COVER_PREFIX}${userId}`);
  } catch {}
}

function readLocalBio(userId) {
  if (!userId) return '';
  try {
    return localStorage.getItem(`elolume_profile_bio_${userId}`) || '';
  } catch {
    return '';
  }
}

function saveLocalBio(userId, bio) {
  if (!userId) return;
  try {
    if (bio) localStorage.setItem(`elolume_profile_bio_${userId}`, bio);
    else localStorage.removeItem(`elolume_profile_bio_${userId}`);
  } catch {}
}

export async function mount(stageElement, context) {
  const { store, services } = context;
  const db = services?.db;
  const controller = new AbortController();
  const { signal } = controller;

  const initialTab = new URLSearchParams(window.location.search).get('tab');
  const state = {
    user: null,
    profile: null,
    activeTab: ['sobre', 'publicadas', 'salvos'].includes(initialTab) ? initialTab : 'sobre',
    publishedBooks: [],
    savedBooks: [],
    techProjects: [],
    loadingBooks: false,
    showEditModal: false,
    editTrack: 'tecnico',
    editStudyStatus: 'cursando',
    saving: false,
    uploadingCover: false,
    uploadingAvatar: false,
  };

  if (store?.setState) {
    store.setState({ hideHeader: true });
  }

  function syncFromStore() {
    const s = store?.getState ? store.getState() : {};
    state.user = s.user || null;
    state.profile = s.profile || null;
  }

  async function loadUserProfileAndBooks() {
    syncFromStore();
    if (!state.user || !db) {
      render();
      return;
    }
    state.loadingBooks = true;
    render();
    try {
      const [freshProfile, myBooks, savedBooks, allTechProjects] = await Promise.all([
        typeof db.fetchMyProfile === 'function' ? db.fetchMyProfile(state.user.id).catch(() => null) : null,
        typeof db.listMyBooks === 'function' ? db.listMyBooks(state.user.id).catch(() => []) : [],
        typeof db.listSavedBooks === 'function' ? db.listSavedBooks(state.user.id).catch(() => []) : [],
        typeof db.listTechProjects === 'function'
          ? db.listTechProjects({ includeDraftsForUserId: state.user.id }).catch(() => [])
          : [],
      ]);
      if (freshProfile) {
        state.profile = freshProfile;
        if (store?.setState) store.setState({ profile: freshProfile });
      }
      state.publishedBooks = (myBooks || []).filter((b) => b.status === 'published');
      state.savedBooks = savedBooks || [];
      state.techProjects = (allTechProjects || []).filter((proj) => proj.author_id === state.user.id);
    } catch (err) {
      console.error('Erro ao carregar dados do perfil:', err);
    } finally {
      state.loadingBooks = false;
      render();
    }
  }

  function renderTechProjectsGrid(projects) {
    if (state.loadingBooks) {
      return `<div class="py-10 text-center text-sm text-slate-500">Carregando...</div>`;
    }
    if (!projects.length) {
      return `
        <div class="py-10 px-4 text-center space-y-3 bg-slate-50/70 rounded-xl border border-slate-200/80">
          <p class="text-sm text-slate-500">Você ainda não publicou projetos no Mundo Tecnologia.</p>
          <button
            type="button"
            data-route="/tecnologia"
            class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer"
          >Ir para o Mundo Tecnologia →</button>
        </div>
      `;
    }
    return `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${projects
          .map((proj) => {
            const stack = Array.isArray(proj.stack) ? proj.stack.slice(0, 4) : [];
            return `
              <article class="rounded-2xl bg-white border border-slate-200 hover:border-blue-300 shadow-sm p-4 flex flex-col justify-between gap-3 transition">
                <div class="space-y-2">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F0F8FF] border border-[#BFDBFE] text-blue-700 text-[10px] font-bold uppercase tracking-wide">
                    ${escapeText(proj.area || 'Tecnologia')}
                  </span>
                  <h3 class="text-sm sm:text-base font-bold text-slate-900 leading-snug">${escapeText(proj.title)}</h3>
                  <p class="text-xs text-slate-500 line-clamp-2 leading-relaxed">${escapeText(proj.summary)}</p>
                  ${
                    stack.length
                      ? `<div class="flex flex-wrap gap-1.5 pt-1">
                          ${stack
                            .map(
                              (s) =>
                                `<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">${escapeText(s)}</span>`
                            )
                            .join('')}
                        </div>`
                      : ''
                  }
                </div>
                <div class="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    data-open-tech-project="${escapeText(proj.id)}"
                    class="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer"
                  >⚡ Abrir Raio-X Vivo</button>
                  <button
                    type="button"
                    data-route="/tecnologia"
                    class="text-xs font-medium text-slate-500 hover:text-blue-600 transition cursor-pointer"
                  >Ver no Hub →</button>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderBookMiniGrid(books, emptyMsg) {
    if (state.loadingBooks) {
      return `<div class="py-10 text-center text-sm text-slate-500">Carregando...</div>`;
    }
    if (!books.length) {
      return `<div class="py-10 text-center text-sm text-slate-500 bg-slate-50/70 rounded-xl border border-slate-200/80">${escapeText(emptyMsg)}</div>`;
    }
    return `
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        ${books
          .map(
            (book) => `
              <button
                type="button"
                data-open-book="${escapeText(book.id)}"
                class="text-left rounded-2xl bg-white border border-slate-200 p-3 hover:border-amber-300 hover:shadow-md transition flex flex-col gap-2.5"
              >
                <div class="w-full aspect-[2/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80">
                  ${
                    book.cover_url
                      ? `<img src="${escapeText(book.cover_url)}" alt="${escapeText(book.title)}" class="w-full h-full object-cover" />`
                      : `<div class="w-full h-full bg-gradient-to-br from-slate-800 to-blue-950 p-3 flex items-center justify-center text-center text-xs font-bold text-white">${escapeText(book.title)}</div>`
                  }
                </div>
                <div class="min-w-0">
                  <div class="text-xs font-bold text-slate-900 line-clamp-2">${escapeText(book.title)}</div>
                  <div class="text-[11px] text-slate-500 mt-1">${escapeText(formatReads(book.reads_count))}</div>
                </div>
              </button>
            `
          )
          .join('')}
      </div>
    `;
  }

  function renderEditModal() {
    if (!state.showEditModal || !state.user) return '';
    const p = state.profile || {};
    const isTechnical = state.editTrack === 'tecnico';
    const isStudying = state.editStudyStatus === 'cursando';
    const techAreas = ['Engenharia', 'Tecnologia', 'Ciência', 'Medicina', 'Direito', 'Teologia', 'Educação'];
    const freeAreas = ['Literatura / Ficção', 'Biografia / Relato Pessoal', 'Geral / Ensaio Livre'];
    const areaOptions = isTechnical ? techAreas : freeAreas;
    const currentArea = p.author_area || areaOptions[0];

    return `
      <div id="perfil-edit-backdrop" class="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
        <form id="form-edit-profile" class="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto">
          <div class="px-5 py-4 bg-[#FFFDF7] border-b border-[#FDE68A] flex items-center justify-between gap-2">
            <div>
              <h3 class="text-base font-bold text-slate-900">Editar Perfil</h3>
              <p class="text-xs text-slate-500">Atualize seus dados públicos e informações de verificação de autor.</p>
            </div>
            <button type="button" data-action="close-edit-modal" class="w-8 h-8 rounded-lg hover:bg-amber-100 text-slate-500 flex items-center justify-center">✕</button>
          </div>

          <div class="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">Nome completo *</label>
                <input name="full_name" required value="${escapeText(p.full_name || state.user.user_metadata?.full_name || '')}" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-700 mb-1">CPF (para verificação de autor)</label>
                <input name="cpf" value="${escapeText(p.author_cpf || '')}" placeholder="000.000.000-00" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500" />
              </div>
            </div>

            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Sobre você (Bio)</label>
              <textarea name="bio" rows="2" placeholder="Conte um pouco sobre sua área, estudos e interesses..." class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500">${escapeText(p.bio || readLocalBio(state.user?.id) || '')}</textarea>
            </div>

            <div class="rounded-xl bg-slate-50/80 border border-slate-200 p-4 space-y-3">
              <div>
                <div class="text-xs font-bold text-slate-900">Dados Pessoais e Afinidades</div>
                <p class="text-[11px] text-slate-500 mt-0.5">
                  Apenas a data de nascimento é obrigatória por lei (e fica privada). As afinidades abaixo são opcionais e só aparecem para outros se você autorizar.
                </p>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-medium text-slate-700 mb-1">Data de nascimento *</label>
                  <input
                    type="date"
                    name="birth_date"
                    min="1900-01-01"
                    max="${getTodayIso()}"
                    value="${escapeText(p.birth_date || state.user.user_metadata?.birth_date || '')}"
                    class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label class="block text-xs font-medium text-slate-700 mb-1">Cidade / Estado (opcional)</label>
                  <input
                    type="text"
                    name="city_state"
                    placeholder="Ex: Diadema - SP"
                    value="${escapeText(p.city_state || state.user.user_metadata?.city_state || '')}"
                    class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-medium text-slate-700 mb-1">Gênero (opcional)</label>
                  <select name="gender" class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500">
                    <option value="">Prefiro não informar</option>
                    ${GENDER_OPTIONS.map((g) => `<option value="${escapeText(g)}" ${(p.gender || state.user.user_metadata?.gender || '') === g ? 'selected' : ''}>${escapeText(g)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-medium text-slate-700 mb-1">Estado civil (opcional)</label>
                  <select name="marital_status" class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500">
                    <option value="">Prefiro não informar</option>
                    ${MARITAL_OPTIONS.map((m) => `<option value="${escapeText(m)}" ${(p.marital_status || state.user.user_metadata?.marital_status || '') === m ? 'selected' : ''}>${escapeText(m)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-medium text-slate-700 mb-1">Religião / Denominação</label>
                  <select name="religion" class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-amber-500">
                    <option value="">Prefiro não informar</option>
                    ${RELIGION_OPTIONS.map((r) => `<option value="${escapeText(r)}" ${(p.religion || state.user.user_metadata?.religion || '') === r ? 'selected' : ''}>${escapeText(r)}</option>`).join('')}
                  </select>
                </div>
              </div>

              <label class="flex items-start gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  name="allow_affinity_matching"
                  ${(p.allow_affinity_matching ?? state.user.user_metadata?.allow_affinity_matching) ? 'checked' : ''}
                  class="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <span class="text-xs text-slate-600 leading-relaxed">
                  Autorizo exibir minhas afinidades no meu perfil público e usá-las para conectar pessoas com valores parecidos na EloLume (posso alterar quando quiser).
                </span>
              </label>
            </div>

            <div class="grid grid-cols-2 gap-2.5 pt-1">
              <button type="button" data-action="set-edit-track" data-track="tecnico" class="p-3 rounded-xl border text-left transition ${
                isTechnical ? 'bg-[#FFFDF7] border-amber-400 ring-1 ring-amber-300' : 'bg-white border-slate-200 hover:bg-slate-50'
              }">
                <div class="text-xs font-bold text-slate-900">Autor Técnico / Acadêmico</div>
                <div class="text-[11px] text-slate-500 mt-0.5">Engenharia, Ciência, Saúde, Direito, Teologia...</div>
              </button>
              <button type="button" data-action="set-edit-track" data-track="livre" class="p-3 rounded-xl border text-left transition ${
                !isTechnical ? 'bg-[#FFFDF7] border-amber-400 ring-1 ring-amber-300' : 'bg-white border-slate-200 hover:bg-slate-50'
              }">
                <div class="text-xs font-bold text-slate-900">Autor Livre</div>
                <div class="text-[11px] text-slate-500 mt-0.5">Literatura, Ficção, Biografia, Ensaios</div>
              </button>
            </div>

            <div>
              <label class="block text-xs font-medium text-slate-700 mb-1">Área principal</label>
              <select name="author_area" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 bg-white focus:outline-none focus:border-amber-500">
                ${areaOptions.map((a) => `<option value="${escapeText(a)}" ${currentArea === a ? 'selected' : ''}>${escapeText(a)}</option>`).join('')}
              </select>
            </div>

            ${
              isTechnical
                ? `<div class="rounded-xl bg-[#FFFDF7] border border-[#FDE68A] p-4 space-y-3">
                     <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                       <div>
                         <label class="block text-xs font-medium text-slate-700 mb-1">Situação</label>
                         <select id="perfil-study-status" name="author_study_status" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white">
                           <option value="cursando" ${isStudying ? 'selected' : ''}>Em andamento (Cursando)</option>
                           <option value="formado" ${!isStudying ? 'selected' : ''}>Formado (Concluído)</option>
                         </select>
                       </div>
                       <div>
                         <label class="block text-xs font-medium text-slate-700 mb-1">${isStudying ? 'Nível em andamento' : 'Titulação'}</label>
                         <input name="author_qualification" value="${escapeText(p.author_qualification || 'Graduação')}" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white" />
                       </div>
                     </div>
                     <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                       <div>
                         <label class="block text-xs font-medium text-slate-700 mb-1">Curso</label>
                         <input name="author_course" value="${escapeText(p.author_course || '')}" placeholder="Ex.: Engenharia da Computação" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white" />
                       </div>
                       <div>
                         <label class="block text-xs font-medium text-slate-700 mb-1">Instituição</label>
                         <input name="author_institution" value="${escapeText(p.author_institution || '')}" placeholder="Ex.: Universidade São Judas Tadeu" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white" />
                       </div>
                     </div>
                     <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                       <div>
                         <label class="block text-xs font-medium text-slate-700 mb-1">${isStudying ? 'Período / Semestre' : 'Titulação / Ano (opcional)'}</label>
                         <input name="author_semester" value="${escapeText(p.author_semester || p.author_period || '')}" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white" />
                       </div>
                       <div>
                         <label class="block text-xs font-medium text-slate-700 mb-1">${isStudying ? 'RA / Matrícula Estudantil' : 'Registro Profissional / Lattes'}</label>
                         <input name="author_registry" value="${escapeText(p.author_registry || p.author_student_id || '')}" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white" />
                       </div>
                     </div>
                     <div>
                       <label class="block text-xs font-medium text-slate-700 mb-1">Comprovante acadêmico (Foto ou PDF — opcional atualizar)</label>
                       <input name="proof_file" type="file" accept="image/*,application/pdf,.pdf" class="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-amber-600 file:text-white file:font-semibold" />
                       ${p.author_document_url || p.author_proof_url ? `<p class="text-[11px] text-emerald-700 mt-1">✓ Comprovante já enviado com segurança.</p>` : ''}
                     </div>
                   </div>`
                : ''
            }
          </div>

          <div class="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
            <button type="button" data-action="close-edit-modal" class="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700">Cancelar</button>
            <button type="submit" ${state.saving ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-semibold">
              ${state.saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </form>
      </div>
    `;
  }

  function render() {
    if (!state.user) {
      stageElement.innerHTML = `
        <div class="min-h-screen bg-[#F4F7FB] flex flex-col">
          <header class="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <button type="button" data-action="open-drawer" class="w-9 h-9 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center">
                <svg class="w-5 h-5 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
              </button>
              <button type="button" data-action="go-back" class="px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-xs font-medium text-slate-600">← Voltar</button>
              <img src="${VISUAL_ASSETS.logoElolume}" alt="EloLume" class="w-7 h-7 object-contain" />
              <span class="font-bold text-slate-900 text-sm">EloLume</span>
              <span class="text-slate-300">|</span>
              <span class="text-sm font-semibold text-slate-700">Meu Perfil</span>
            </div>
          </header>
          <div class="flex-1 flex items-center justify-center p-6">
            <div class="max-w-md w-full rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-4 shadow-sm">
              <h2 class="text-lg font-bold text-slate-900">Entre para acessar seu Perfil</h2>
              <p class="text-sm text-slate-500">Gerencie suas informações de autor, obras publicadas e livros salvos na EloLume.</p>
              <button type="button" data-action="open-login" class="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold transition">Entrar na EloLume</button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    const p = state.profile || {};
    const fullName = p.full_name || state.user.user_metadata?.full_name || state.user.email?.split('@')[0] || 'Usuário EloLume';
    const avatarUrl = p.avatar_url || '';
    // Graceful cover_url: lê da coluna profiles.cover_url se existir, senão cai para localStorage
    const coverUrl = (typeof p.cover_url === 'string' && p.cover_url.trim()) ? p.cover_url : readLocalCover(state.user.id);
    const isAuthor = Boolean(p.is_author);
    const isVerified = Boolean(
      p.author_verified || p.author_verification_status === 'verified'
    );
    const isPendingReview = Boolean(
      !isVerified && p.author_verification_status === 'pending_review'
    );
    const isRejected = Boolean(
      !isVerified && p.author_verification_status === 'rejected'
    );
    const statusBadge = isVerified
      ? `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">✓ Autor • Verificado</span>`
      : isPendingReview
      ? `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF6E4] border border-[#FDE68A] text-amber-900 text-xs font-semibold">◷ Autor • Verificação em análise</span>`
      : isRejected
      ? `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">! Comprovante precisa de ajuste</span>`
      : isAuthor
      ? `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">Autor EloLume</span>`
      : `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold">Leitor EloLume</span>`;
    const displayBio = (typeof p.bio === 'string' && p.bio.trim()) ? p.bio.trim() : readLocalBio(state.user.id);

    const academicLine = [p.author_course, p.author_institution].filter(Boolean).join(' • ');
    const fullAcademic = [
      p.author_qualification,
      p.author_course,
      p.author_institution ? `— ${p.author_institution}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const coverBgStyle = coverUrl
      ? `background-image: url('${escapeText(coverUrl)}'); background-size: cover; background-position: center;`
      : `background: linear-gradient(125deg, #f8fafc 0%, #eef2f7 48%, #f8f5ec 100%);`;

    stageElement.innerHTML = `
      <div class="min-h-screen bg-[#F4F7FB] flex flex-col">
        <!-- Barra Superior Dedicada Meu Perfil -->
        <header class="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <button type="button" data-action="open-drawer" aria-label="Abrir menu" class="w-9 h-9 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 transition">
              <svg class="w-5 h-5 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
            </button>
            <button type="button" data-action="go-back" class="px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-xs font-medium text-slate-600 shrink-0 transition">← Voltar</button>
            <button type="button" data-route="/" class="hidden sm:flex items-center gap-2 shrink-0">
              <img src="${VISUAL_ASSETS.logoElolume}" alt="EloLume" class="w-7 h-7 object-contain" />
              <span class="font-extrabold text-slate-900 text-sm">EloLume</span>
            </button>
            <span class="hidden sm:inline text-slate-300">|</span>
            <span class="text-sm font-bold text-slate-900 truncate">Meu Perfil</span>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button type="button" data-action="logout" class="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-medium text-slate-600 transition">Sair</button>
          </div>
        </header>

        <div class="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5">
          <!-- Card Principal de Perfil -->
          <section class="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <!-- Capa no Topo -->
            <div class="relative h-40 sm:h-48 w-full border-b border-slate-100" style="${coverBgStyle}">
              ${
                !coverUrl
                  ? `<svg class="absolute inset-0 w-full h-full opacity-35 pointer-events-none" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 220" preserveAspectRatio="xMidYMid slice">
                       <g fill="none" stroke="#94a3b8" stroke-width="1.2">
                         <path d="M40 40h120l30 30h90M60 150h150l25-25h60M620 45h140l30 30h80M660 165h120l25-25h70"/>
                         <circle cx="190" cy="70" r="4" fill="#d97706" stroke="none"/>
                         <circle cx="295" cy="125" r="3.5" fill="#94a3b8" stroke="none"/>
                         <circle cx="790" cy="75" r="4" fill="#d97706" stroke="none"/>
                         <circle cx="110" cy="110" r="42" stroke-dasharray="4 4"/>
                         <circle cx="770" cy="135" r="34" stroke-dasharray="3 3"/>
                       </g>
                     </svg>`
                  : ''
              }
              <label class="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/90 hover:bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-sm cursor-pointer transition">
                <span>${state.uploadingCover ? 'Enviando...' : 'Alterar capa'}</span>
                <input id="input-profile-cover" type="file" accept="image/*" class="hidden" />
              </label>
            </div>

            <!-- Avatar Sobreposto + Nome + Ações -->
            <div class="px-6 pb-2 flex flex-col items-center text-center">
              <div class="relative -mt-14 mb-3">
                <div class="w-28 h-28 rounded-full overflow-hidden border-4 border-white shadow-md bg-blue-600 text-white text-2xl font-bold flex items-center justify-center">
                  ${
                    avatarUrl
                      ? `<img src="${escapeText(avatarUrl)}" alt="${escapeText(fullName)}" class="w-full h-full object-cover" />`
                      : escapeText(getInitials(fullName))
                  }
                </div>
                <label title="Alterar foto de perfil" class="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-white hover:bg-slate-50 border border-slate-200 shadow flex items-center justify-center text-slate-700 cursor-pointer text-xs transition">
                  <span>${state.uploadingAvatar ? '…' : '📷'}</span>
                  <input id="input-profile-avatar" type="file" accept="image/*" class="hidden" />
                </label>
              </div>

              <h1 class="text-xl sm:text-2xl font-bold text-slate-900">${escapeText(fullName)}</h1>
              <div class="mt-2">${statusBadge}</div>
              ${academicLine ? `<p class="text-xs sm:text-sm text-slate-500 mt-2">${escapeText(academicLine)}</p>` : ''}

              <div class="flex flex-wrap items-center justify-center gap-2.5 mt-4">
                <button type="button" data-action="open-edit-modal" class="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold transition">
                  ✎ Editar perfil
                </button>
                <button type="button" data-route="/editorial?tab=estudio" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition">
                  Ir para o Estúdio do Autor →
                </button>
              </div>
            </div>

            <!-- Abas: Sobre | Obras Publicadas | Projetos Técnicos | Salvos -->
            <div class="mt-5 px-6 border-t border-slate-100 flex items-center justify-center gap-5 sm:gap-7 overflow-x-auto">
              ${[
                { id: 'sobre', label: 'Sobre' },
                { id: 'publicadas', label: `Obras Publicadas${state.publishedBooks.length ? ` (${state.publishedBooks.length})` : ''}` },
                { id: 'projetos', label: `Projetos Técnicos${state.techProjects.length ? ` (${state.techProjects.length})` : ''}` },
                { id: 'salvos', label: `Salvos${state.savedBooks.length ? ` (${state.savedBooks.length})` : ''}` },
              ]
                .map(
                  (tab) => `
                    <button
                      type="button"
                      data-action="set-profile-tab"
                      data-tab="${tab.id}"
                      class="py-3 text-xs sm:text-sm font-semibold border-b-2 transition ${
                        state.activeTab === tab.id
                          ? 'border-amber-600 text-amber-800'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }"
                    >
                      ${escapeText(tab.label)}
                    </button>
                  `
                )
                .join('')}
            </div>
          </section>

          <!-- Conteúdo da Aba Ativa -->
          ${
            state.activeTab === 'sobre'
              ? `<section class="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
                   <h2 class="text-sm font-bold text-slate-900">Informações</h2>
                   <div class="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                     <div class="space-y-4">
                       <div>
                         <div class="text-xs font-semibold text-slate-500">Formação Acadêmica</div>
                         <div class="text-slate-800 mt-0.5">${escapeText(fullAcademic || 'Não informada — clique em Editar perfil')}</div>
                       </div>
                       <div>
                         <div class="text-xs font-semibold text-slate-500">Área Principal</div>
                         <div class="text-slate-800 mt-0.5">${escapeText(p.author_area || 'Editorial')}</div>
                       </div>
                       <div>
                         <div class="text-xs font-semibold text-slate-500">E-mail da Conta</div>
                         <div class="text-slate-800 mt-0.5">${escapeText(state.user.email || '')}</div>
                       </div>
                     </div>

                     <div class="space-y-4">
                       <div>
                         <div class="text-xs font-semibold text-slate-500">Status de Verificação</div>
                         <div class="mt-1 flex items-center gap-2 flex-wrap">
                           <span class="text-slate-800">${
                             isVerified
                               ? 'Autor verificado pela EloLume'
                               : p.author_document_url || p.author_proof_url
                               ? 'Documento de autor enviado'
                               : isAuthor
                               ? 'Cadastro de autor ativo'
                               : 'Conta de leitor'
                           }</span>
                           ${
                             isVerified
                               ? `<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Verificado ✓</span>`
                               : isPendingReview
                               ? `<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#FEF6E4] text-amber-800 border border-[#FDE68A]">Em análise • EloLume</span>`
                               : ''
                           }
                         </div>
                       </div>
                       <div>
                         <div class="text-xs font-semibold text-slate-500">Tipo de Conta</div>
                         <div class="text-slate-800 mt-0.5">${isAuthor ? 'Autor • Cadastro concluído' : 'Leitor EloLume'}</div>
                       </div>
                       <div>
                         <div class="text-xs font-semibold text-slate-500">Sobre o Autor</div>
                         <div class="text-slate-700 mt-0.5 leading-relaxed">${escapeText(displayBio || 'Adicione uma breve apresentação clicando em Editar perfil.')}</div>
                       </div>
                     </div>
                   </div>

                   <div class="pt-4 border-t border-slate-100 space-y-3">
                     <div class="flex items-center justify-between gap-2 flex-wrap">
                       <h3 class="text-xs font-bold uppercase tracking-wide text-slate-500">Afinidades e Privacidade (LGPD)</h3>
                       <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                         (p.allow_affinity_matching ?? state.user.user_metadata?.allow_affinity_matching)
                           ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                           : 'bg-slate-100 text-slate-600 border-slate-200'
                       }">
                         ${
                           (p.allow_affinity_matching ?? state.user.user_metadata?.allow_affinity_matching)
                             ? 'Conexão por afinidades ativa ✓'
                             : 'Privado (somente você vê)'
                         }
                       </span>
                     </div>
                     <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                       <div class="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5">
                         <div class="text-[11px] text-slate-500">Cidade / Estado</div>
                         <div class="font-semibold text-slate-800 mt-0.5">${escapeText(p.city_state || state.user.user_metadata?.city_state || 'Não informado')}</div>
                       </div>
                       <div class="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5">
                         <div class="text-[11px] text-slate-500">Gênero</div>
                         <div class="font-semibold text-slate-800 mt-0.5">${escapeText(p.gender || state.user.user_metadata?.gender || 'Não informado')}</div>
                       </div>
                       <div class="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5">
                         <div class="text-[11px] text-slate-500">Estado civil</div>
                         <div class="font-semibold text-slate-800 mt-0.5">${escapeText(p.marital_status || state.user.user_metadata?.marital_status || 'Não informado')}</div>
                       </div>
                       <div class="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5">
                         <div class="text-[11px] text-slate-500">Religião / Denominação</div>
                         <div class="font-semibold text-slate-800 mt-0.5">${escapeText(p.religion || state.user.user_metadata?.religion || 'Não informado')}</div>
                       </div>
                     </div>
                     <p class="text-[11px] text-slate-500">
                       Data de nascimento: ${(p.birth_date || state.user.user_metadata?.birth_date) ? 'Cadastrada (mantida privada)' : 'Ainda não informada — clique em Editar perfil'}.
                     </p>
                   </div>
                 </section>`
              : state.activeTab === 'publicadas'
              ? `<section class="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
                   <h2 class="text-sm font-bold text-slate-900">Obras Publicadas</h2>
                   ${renderBookMiniGrid(state.publishedBooks, 'Você ainda não publicou nenhuma obra na Biblioteca Viva.')}
                 </section>`
              : state.activeTab === 'projetos'
              ? `<section class="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
                   <div class="flex items-center justify-between gap-2">
                     <h2 class="text-sm font-bold text-slate-900">Projetos Técnicos</h2>
                     <button type="button" data-route="/tecnologia" class="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer">Explorar Mundo Tecnologia →</button>
                   </div>
                   ${renderTechProjectsGrid(state.techProjects)}
                 </section>`
              : `<section class="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
                   <h2 class="text-sm font-bold text-slate-900">Livros Salvos</h2>
                   ${renderBookMiniGrid(state.savedBooks, 'Nenhum livro salvo ainda. Explore a Biblioteca Viva para salvar suas leituras favoritas.')}
                 </section>`
          }
        </div>
      </div>
      ${renderEditModal()}
    `;
  }

  stageElement.addEventListener(
    'click',
    async (e) => {
      const routeBtn = e.target.closest('[data-route]');
      if (routeBtn) {
        navigate(routeBtn.getAttribute('data-route'));
        return;
      }

      const bookBtn = e.target.closest('[data-open-book]');
      if (bookBtn) {
        const bookId = bookBtn.getAttribute('data-open-book');
        if (bookId) navigate(`/editorial?tab=biblioteca&book=${bookId}&view=reader`);
        return;
      }

      const techBtn = e.target.closest('[data-open-tech-project]');
      if (techBtn) {
        const projId = techBtn.getAttribute('data-open-tech-project');
        if (projId) navigate(`/tecnologia?project=${encodeURIComponent(projId)}&view=xray`);
        return;
      }

      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;

      if (action === 'open-drawer') {
        window.dispatchEvent(new CustomEvent('elolume:toggle-drawer'));
        return;
      }
      if (action === 'go-back') {
        if (window.history.length > 1) window.history.back();
        else navigate('/');
        return;
      }
      if (action === 'open-login') {
        openAuthModal('login');
        return;
      }
      if (action === 'logout') {
        try {
          await signOut();
          showToast('Você saiu da sua conta.', 'info');
          navigate('/');
        } catch (err) {
          showToast(err.message || 'Erro ao sair.', 'error');
        }
        return;
      }
      if (action === 'set-profile-tab') {
        state.activeTab = btn.dataset.tab || 'sobre';
        render();
        return;
      }
      if (action === 'open-edit-modal') {
        const p = state.profile || {};
        const freeAreas = ['Literatura / Ficção', 'Biografia / Relato Pessoal', 'Geral / Ensaio Livre'];
        state.editTrack = p.author_area && freeAreas.includes(p.author_area) ? 'livre' : 'tecnico';
        state.editStudyStatus = p.author_study_status || 'cursando';
        state.showEditModal = true;
        render();
        return;
      }
      if (action === 'close-edit-modal') {
        state.showEditModal = false;
        render();
        return;
      }
      if (action === 'set-edit-track') {
        state.editTrack = btn.dataset.track || 'tecnico';
        render();
        return;
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'change',
    async (e) => {
      if (e.target.id === 'perfil-study-status') {
        state.editStudyStatus = e.target.value;
        render();
        return;
      }

      if (e.target.id === 'input-profile-cover' && state.user && db) {
        const file = e.target.files?.[0];
        if (!file) return;
        state.uploadingCover = true;
        render();
        try {
          const url = await db.uploadBookImage(state.user.id, 'profile-cover', file);
          saveLocalCover(state.user.id, url);
          try {
            const updated = await db.updateProfile(state.user.id, { cover_url: url });
            if (updated) {
              state.profile = updated;
              store?.setState?.({ profile: updated });
            }
          } catch {
            // Se a coluna cover_url ainda não existir na tabela profiles, mantém salvo localmente sem quebrar
            state.profile = { ...(state.profile || {}), cover_url: url };
          }
          showToast('Capa do perfil atualizada!', 'success');
        } catch (err) {
          showToast(err.message || 'Erro ao enviar capa.', 'error');
        } finally {
          state.uploadingCover = false;
          render();
        }
        return;
      }

      if (e.target.id === 'input-profile-avatar' && state.user && db) {
        const file = e.target.files?.[0];
        if (!file) return;
        state.uploadingAvatar = true;
        render();
        try {
          const url = await db.uploadBookImage(state.user.id, 'profile-avatar', file);
          const updated = await db.updateProfile(state.user.id, { avatar_url: url });
          if (updated) {
            state.profile = updated;
            store?.setState?.({ profile: updated });
          }
          showToast('Foto de perfil atualizada!', 'success');
        } catch (err) {
          showToast(err.message || 'Erro ao enviar foto.', 'error');
        } finally {
          state.uploadingAvatar = false;
          render();
        }
      }
    },
    { signal }
  );

  stageElement.addEventListener(
    'submit',
    async (e) => {
      if (e.target.id !== 'form-edit-profile') return;
      e.preventDefault();
      if (!state.user || !db) return;

      const fd = new FormData(e.target);
      const fullName = String(fd.get('full_name') || '').trim();
      const cpf = String(fd.get('cpf') || '').trim();
      const bio = String(fd.get('bio') || '').trim();
      const authorArea = String(fd.get('author_area') || '').trim();
      const birthDate = String(fd.get('birth_date') || '').trim();
      const gender = String(fd.get('gender') || '').trim();
      const cityState = String(fd.get('city_state') || '').trim();
      const maritalStatus = String(fd.get('marital_status') || '').trim();
      const religion = String(fd.get('religion') || '').trim();
      const allowAffinityMatching = fd.get('allow_affinity_matching') === 'on';

      if (birthDate && birthDate > getTodayIso()) {
        showToast('A data de nascimento não pode estar no futuro.', 'error');
        return;
      }

      if (cpf && !isValidCpf(cpf)) {
        showToast('CPF inválido. Confira os dígitos informados.', 'error');
        return;
      }

      state.saving = true;
      render();
      try {
        let latestProfile = state.profile;
        if (state.profile?.is_author || cpf) {
          const proofFile = fd.get('proof_file');
          let documentUrl = undefined;
          let verificationStatus = undefined;
          if (proofFile && proofFile.size > 0 && typeof db.uploadAuthorDocument === 'function') {
            documentUrl = await db.uploadAuthorDocument(state.user.id, proofFile);
            if (state.profile?.author_verification_status !== 'verified') {
              verificationStatus = 'pending_review';
            }
          }
          latestProfile = await db.saveAuthorProfile(state.user.id, {
            fullName,
            authorCpf: cpf || state.profile?.author_cpf || null,
            authorArea: authorArea || state.profile?.author_area || null,
            studyStatus: String(fd.get('author_study_status') || state.editStudyStatus || state.profile?.author_study_status || 'cursando'),
            qualification: String(fd.get('author_qualification') || state.profile?.author_qualification || ''),
            semester: String(fd.get('author_semester') || state.profile?.author_semester || ''),
            course: String(fd.get('author_course') || state.profile?.author_course || ''),
            institution: String(fd.get('author_institution') || state.profile?.author_institution || ''),
            registry: String(fd.get('author_registry') || state.profile?.author_registry || ''),
            documentUrl,
            verificationStatus,
          });
        }

        // Salva bio e afinidades na tabela profiles; caso alguma coluna nova ainda não exista, faz fallback sem quebrar
        saveLocalBio(state.user.id, bio);
        const extendedPayload = {
          full_name: fullName,
          bio,
          birth_date: birthDate || null,
          gender: gender || null,
          city_state: cityState || null,
          marital_status: maritalStatus || null,
          religion: religion || null,
          allow_affinity_matching: allowAffinityMatching,
        };
        try {
          const updated = await db.updateProfile(state.user.id, extendedPayload);
          if (updated) latestProfile = updated;
        } catch {
          try {
            const updated = await db.updateProfile(state.user.id, {
              full_name: fullName,
              bio,
            });
            if (updated) latestProfile = { ...updated, ...extendedPayload };
          } catch {
            const updated = await db.updateProfile(state.user.id, {
              full_name: fullName,
            });
            if (updated) latestProfile = { ...updated, ...extendedPayload };
          }
        }

        let verificationFeedback = '';
        const uploadedNewProof = Boolean(fd.get('proof_file') && fd.get('proof_file').size > 0);
        if (uploadedNewProof && latestProfile?.author_verification_status !== 'verified') {
          try {
            showToast('Validando seu comprovante...', 'info');
            const session = await getSession();
            const token = session?.access_token || '';
            if (token) {
              const verifyResp = await fetch('/api/verify-author', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({}),
              });
              const verifyData = await verifyResp.json().catch(() => ({}));
              if (verifyResp.ok && verifyData?.status === 'verified') {
                const refreshed = await db.fetchMyProfile(state.user.id);
                if (refreshed) latestProfile = refreshed;
                verificationFeedback =
                  verifyData.message || 'Comprovante validado automaticamente! Selo Autor • Verificado ativo.';
              } else if (verifyData?.message) {
                verificationFeedback = verifyData.message;
              }
            }
          } catch {
            // Falha na verificação automática nunca bloqueia o salvamento: mantém em análise
            verificationFeedback = 'Alterações salvas! Seu comprovante foi enviado para análise da equipe EloLume.';
          }
        }

        if (latestProfile) {
          state.profile = { ...latestProfile, bio: latestProfile.bio ?? bio };
          store?.setState?.({ profile: state.profile });
        }
        state.showEditModal = false;
        showToast(verificationFeedback || 'Perfil atualizado com sucesso!', 'success');
      } catch (err) {
        showToast(err.message || 'Erro ao salvar perfil.', 'error');
      } finally {
        state.saving = false;
        render();
      }
    },
    { signal }
  );

  const unsubscribe = store?.subscribe
    ? store.subscribe(() => {
        const prevId = state.user?.id;
        syncFromStore();
        if (state.user?.id !== prevId) {
          loadUserProfileAndBooks();
        }
      })
    : null;

  await loadUserProfileAndBooks();

  return () => {
    controller.abort();
    if (typeof unsubscribe === 'function') unsubscribe();
    if (store?.setState) {
      store.setState({ hideHeader: false });
    }
  };
}
