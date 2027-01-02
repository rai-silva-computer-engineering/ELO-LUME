import { navigate } from '../core/router.js';
import { elolumeConfirm } from '../components/dialogModal.js';
import { escapeText } from '../core/sanitize.js';
import { showToast } from '../components/toast.js';

function maskCpf(cpf) {
  const digits = String(cpf || '').replace(/\D/g, '');
  if (digits.length !== 11) return digits || 'Não informado';
  return `***.${digits.slice(3, 6)}.${digits.slice(6, 9)}-**`;
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function renderCheckPill(label, value) {
  if (value === true) {
    return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">✓ ${escapeText(label)}</span>`;
  }
  if (value === false) {
    return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-semibold">✕ ${escapeText(label)}</span>`;
  }
  return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-medium">• ${escapeText(label)}</span>`;
}

export async function mount(stage, context = {}) {
  const { store, services = {} } = context;
  const db = services.db;
  const controller = new AbortController();
  const { signal } = controller;

  const state = {
    tab: 'pending_review', // 'pending_review' | 'verified' | 'rejected'
    search: '',
    loading: true,
    busyId: null,
    rejectingId: null,
    rejectReasonDraft: '',
    items: [],
    error: '',
  };

  function getCurrentProfile() {
    return store?.getState?.()?.profile || null;
  }

  function isAdmin() {
    return Boolean(getCurrentProfile()?.is_admin);
  }

  async function loadQueue() {
    if (!isAdmin()) {
      state.loading = false;
      render();
      return;
    }
    state.loading = true;
    state.error = '';
    render();
    try {
      const rows = await db.listAuthorReviewQueue();
      state.items = Array.isArray(rows) ? rows : [];
    } catch (err) {
      state.error = err?.message || 'Não foi possível carregar a fila de revisão.';
    } finally {
      state.loading = false;
      render();
    }
  }

  function getCounts() {
    let pending = 0;
    let verified = 0;
    let rejected = 0;
    for (const item of state.items) {
      const st = item.author_verification_status;
      if (st === 'pending_review') pending += 1;
      else if (st === 'verified') verified += 1;
      else if (st === 'rejected') rejected += 1;
    }
    return { pending, verified, rejected };
  }

  function getFilteredItems() {
    const q = state.search.trim().toLowerCase();
    return state.items.filter((item) => {
      if (item.author_verification_status !== state.tab) return false;
      if (!q) return true;
      const haystack = [
        item.full_name,
        item.author_institution,
        item.author_course,
        item.author_registry,
        item.author_area,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  function renderAiReviewBox(item) {
    const ai = item.author_ai_review;
    if (!ai || typeof ai !== 'object') {
      return `
        <div class="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600">
          Sem parecer automático registrado para este comprovante.
        </div>
      `;
    }

    const isAutoApproved = Boolean(ai.auto_approved);
    const confidence = Number.isFinite(Number(ai.confidence)) ? `${Math.round(Number(ai.confidence))}%` : '—';
    const docLabel = ai.doc_type_label || ai.doc_type || 'Documento não classificado';
    const checks = ai.checks || {};
    const alerts = Array.isArray(ai.alert_reasons) ? ai.alert_reasons.filter(Boolean) : [];
    const summary = ai.summary || '';

    const boxClass = isAutoApproved
      ? 'bg-emerald-50/70 border-emerald-200'
      : 'bg-[#FFFDF7] border-[#FDE68A]';

    return `
      <div class="rounded-xl border ${boxClass} p-3.5 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-bold ${isAutoApproved ? 'text-emerald-900' : 'text-amber-950'}">
              ${isAutoApproved ? '✓ Parecer da IA: Aprovado automaticamente' : '⚠ Parecer da IA: Encaminhado para revisão humana'}
            </span>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white border border-slate-200 text-slate-700">
              Confiança: ${escapeText(confidence)}
            </span>
            <span class="px-2 py-0.5 rounded-full text-[11px] font-medium bg-white border border-slate-200 text-slate-600">
              ${escapeText(docLabel)}
            </span>
          </div>
          ${
            ai.reviewed_at
              ? `<span class="text-[11px] text-slate-500">${escapeText(formatDateTime(ai.reviewed_at))}</span>`
              : ''
          }
        </div>

        ${summary ? `<p class="text-xs text-slate-700 leading-relaxed">${escapeText(summary)}</p>` : ''}

        ${
          Object.keys(checks).length > 0
            ? `<div class="flex flex-wrap gap-1.5">
                ${renderCheckPill('Doc. válido', checks.is_valid_academic_or_professional_doc)}
                ${renderCheckPill('Legível', checks.is_legible)}
                ${renderCheckPill('Nome bate', checks.name_matches)}
                ${renderCheckPill('Instituição bate', checks.institution_matches)}
                ${renderCheckPill('Curso/Registro bate', checks.course_or_registry_matches)}
              </div>`
            : ''
        }

        ${
          alerts.length > 0
            ? `<div class="rounded-lg bg-rose-50/80 border border-rose-200 px-3 py-2 space-y-1">
                <div class="text-[11px] font-bold text-rose-900">Motivos do alerta:</div>
                <ul class="list-disc pl-4 space-y-0.5 text-xs text-rose-800">
                  ${alerts.map((reason) => `<li>${escapeText(reason)}</li>`).join('')}
                </ul>
              </div>`
            : ''
        }
      </div>
    `;
  }

  function renderAuthorCard(item) {
    const isBusy = state.busyId === item.id;
    const isRejecting = state.rejectingId === item.id;
    const status = item.author_verification_status;
    const ai = item.author_ai_review || {};
    const hasDoc = Boolean(item.author_document_url);

    const statusTag =
      status === 'verified'
        ? ai.auto_approved
          ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">✓ Verificado • IA</span>`
          : `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">✓ Verificado • Manual</span>`
        : status === 'rejected'
        ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">✕ Recusado</span>`
        : `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF6E4] border border-[#FDE68A] text-amber-900 text-xs font-semibold">◷ Em análise</span>`;

    return `
      <article class="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-base font-bold text-slate-900">${escapeText(item.full_name || 'Sem nome cadastrado')}</h3>
              ${statusTag}
            </div>
            <div class="text-xs text-slate-500">
              ${escapeText(item.author_area || 'Área não informada')}
              ${item.author_qualification ? ` • ${escapeText(item.author_qualification)}` : ''}
              ${item.author_study_status ? ` (${escapeText(item.author_study_status)})` : ''}
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            ${
              hasDoc
                ? `<button
                    type="button"
                    data-admin-open-doc="${escapeText(item.author_document_url)}"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition cursor-pointer"
                  >📄 Abrir comprovante</button>`
                : `<span class="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-400 text-xs">Sem arquivo anexado</span>`
            }
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <div class="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
            <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Instituição</div>
            <div class="text-slate-800 font-medium mt-0.5">${escapeText(item.author_institution || 'Não informada')}</div>
          </div>
          <div class="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
            <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Curso</div>
            <div class="text-slate-800 font-medium mt-0.5">${escapeText(item.author_course || 'Não informado')}</div>
          </div>
          <div class="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
            <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Registro / CPF</div>
            <div class="text-slate-800 font-medium mt-0.5">${escapeText(item.author_registry || maskCpf(item.author_cpf))}</div>
          </div>
          <div class="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2">
            <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Última revisão</div>
            <div class="text-slate-800 font-medium mt-0.5">${escapeText(formatDateTime(item.author_reviewed_at || item.updated_at))}</div>
          </div>
        </div>

        ${renderAiReviewBox(item)}

        ${
          status === 'rejected' && item.author_rejection_reason
            ? `<div class="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-900">
                <strong>Motivo da recusa:</strong> ${escapeText(item.author_rejection_reason)}
              </div>`
            : ''
        }

        ${
          isRejecting
            ? `<div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                <label class="block text-xs font-semibold text-slate-700">Motivo da recusa (aparecerá para o autor ajustar):</label>
                <textarea
                  id="admin-reject-reason-input"
                  rows="2"
                  placeholder="Ex.: O PDF enviado não é um comprovante acadêmico/profissional ou a foto está ilegível."
                  class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                >${escapeText(state.rejectReasonDraft)}</textarea>
                <div class="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    data-admin-cancel-reject
                    class="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
                  >Cancelar</button>
                  <button
                    type="button"
                    data-admin-confirm-reject="${escapeText(item.id)}"
                    ${isBusy ? 'disabled' : ''}
                    class="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                  >${isBusy ? 'Salvando...' : 'Confirmar recusa'}</button>
                </div>
              </div>`
            : ''
        }

        <div class="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-slate-100">
          ${
            status === 'pending_review'
              ? `
                <button
                  type="button"
                  data-admin-start-reject="${escapeText(item.id)}"
                  ${isBusy ? 'disabled' : ''}
                  class="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 disabled:opacity-50 text-rose-700 text-xs font-semibold transition cursor-pointer"
                >✕ Recusar</button>
                <button
                  type="button"
                  data-admin-approve="${escapeText(item.id)}"
                  ${isBusy ? 'disabled' : ''}
                  class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                >${isBusy ? 'Processando...' : '✓ Aprovar autor'}</button>
              `
              : status === 'verified'
              ? `
                <button
                  type="button"
                  data-admin-revoke="${escapeText(item.id)}"
                  ${isBusy ? 'disabled' : ''}
                  class="px-3.5 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 disabled:opacity-50 text-rose-700 text-xs font-semibold transition cursor-pointer"
                >${isBusy ? 'Revogando...' : 'Revogar selo'}</button>
              `
              : `
                <button
                  type="button"
                  data-admin-back-pending="${escapeText(item.id)}"
                  ${isBusy ? 'disabled' : ''}
                  class="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >Voltar para análise</button>
                <button
                  type="button"
                  data-admin-approve="${escapeText(item.id)}"
                  ${isBusy ? 'disabled' : ''}
                  class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                >${isBusy ? 'Processando...' : '✓ Aprovar autor'}</button>
              `
          }
        </div>
      </article>
    `;
  }

  function render() {
    const currentState = store?.getState?.() || {};
    if (!currentState.profile && (currentState.loading || state.loading)) {
      stage.innerHTML = `
        <div class="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
          <div class="text-sm font-medium text-slate-500">Verificando permissões de administrador...</div>
        </div>
      `;
      return;
    }
    if (!isAdmin()) {
      stage.innerHTML = `
        <div class="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <div class="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 mx-auto flex items-center justify-center text-xl">🔒</div>
          <h1 class="text-xl font-bold text-slate-900">Acesso restrito</h1>
          <p class="text-sm text-slate-600">Este painel é exclusivo para administradores da EloLume.</p>
          <button
            type="button"
            id="admin-go-home"
            class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition cursor-pointer"
          >Voltar ao Universo</button>
        </div>
      `;
      return;
    }

    const counts = getCounts();
    const filtered = getFilteredItems();

    stage.innerHTML = `
      <div class="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <header class="rounded-2xl bg-gradient-to-r from-[#FFFDF7] to-[#FEF6E4] border border-[#FDE68A] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div class="space-y-1">
            <div class="text-[11px] font-bold uppercase tracking-wider text-amber-800">Administração EloLume</div>
            <h1 class="text-2xl font-extrabold text-slate-900 tracking-tight">Painel de Revisão de Autores</h1>
            <p class="text-xs sm:text-sm text-slate-600">
              Casos duvidosos caem em <strong>Em análise</strong>; aprovações automáticas da IA ficam auditáveis em <strong>Aprovados</strong> com revogação em 1 clique.
            </p>
          </div>
          <button
            type="button"
            id="admin-refresh-btn"
            class="px-3.5 py-2 rounded-xl bg-white border border-amber-200 hover:bg-amber-50 text-amber-950 text-xs font-semibold transition cursor-pointer"
          >↻ Atualizar fila</button>
        </header>

        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="inline-flex items-center gap-1.5 p-1 rounded-2xl bg-white border border-slate-200">
            <button
              type="button"
              data-admin-tab="pending_review"
              class="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                state.tab === 'pending_review'
                  ? 'bg-[#FEF6E4] text-amber-950 border border-[#FDE68A]'
                  : 'text-slate-600 hover:bg-slate-50'
              }"
            >Em análise (${counts.pending})</button>
            <button
              type="button"
              data-admin-tab="verified"
              class="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                state.tab === 'verified'
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                  : 'text-slate-600 hover:bg-slate-50'
              }"
            >Aprovados (${counts.verified})</button>
            <button
              type="button"
              data-admin-tab="rejected"
              class="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                state.tab === 'rejected'
                  ? 'bg-rose-50 text-rose-900 border border-rose-200'
                  : 'text-slate-600 hover:bg-slate-50'
              }"
            >Recusados (${counts.rejected})</button>
          </div>

          <input
            type="text"
            id="admin-search-input"
            value="${escapeText(state.search)}"
            placeholder="Buscar por nome, instituição ou curso..."
            class="w-full sm:w-72 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        ${
          state.error
            ? `<div class="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800">${escapeText(state.error)}</div>`
            : ''
        }

        ${
          state.loading
            ? `<div class="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">Carregando fila de revisão...</div>`
            : filtered.length === 0
            ? `<div class="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-1">
                <div class="text-sm font-semibold text-slate-800">Nenhum autor nesta aba</div>
                <div class="text-xs text-slate-500">Quando chegar um novo comprovante ou houver alteração de status, ele aparece aqui.</div>
              </div>`
            : `<div class="space-y-4">${filtered.map(renderAuthorCard).join('')}</div>`
        }
      </div>
    `;
  }

  async function handleStatusChange(profileId, nextStatus, rejectionReason = null, successMsg = 'Status atualizado!') {
    state.busyId = profileId;
    render();
    try {
      const updated = await db.adminSetAuthorVerification(profileId, {
        status: nextStatus,
        rejectionReason,
      });
      state.items = state.items.map((it) => (it.id === profileId ? { ...it, ...updated } : it));
      state.rejectingId = null;
      state.rejectReasonDraft = '';
      showToast(successMsg, 'success');
    } catch (err) {
      showToast(err?.message || 'Erro ao atualizar status do autor.', 'error');
    } finally {
      state.busyId = null;
      render();
    }
  }

  stage.addEventListener(
    'input',
    (e) => {
      if (e.target.id === 'admin-search-input') {
        state.search = e.target.value;
        render();
        const input = stage.querySelector('#admin-search-input');
        if (input) {
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
        }
      } else if (e.target.id === 'admin-reject-reason-input') {
        state.rejectReasonDraft = e.target.value;
      }
    },
    { signal }
  );

  stage.addEventListener(
    'click',
    async (e) => {
      if (e.target.closest('#admin-go-home')) {
        navigate('/');
        return;
      }

      if (e.target.closest('#admin-refresh-btn')) {
        await loadQueue();
        return;
      }

      const tabBtn = e.target.closest('[data-admin-tab]');
      if (tabBtn) {
        state.tab = tabBtn.getAttribute('data-admin-tab');
        state.rejectingId = null;
        render();
        return;
      }

      const openDocBtn = e.target.closest('[data-admin-open-doc]');
      if (openDocBtn) {
        const docPath = openDocBtn.getAttribute('data-admin-open-doc');
        try {
          showToast('Gerando link seguro temporário...', 'info');
          const signedUrl = await db.getAuthorDocumentSignedUrl(docPath, 300);
          window.open(signedUrl, '_blank', 'noopener,noreferrer');
        } catch (err) {
          showToast(err?.message || 'Não foi possível abrir o comprovante.', 'error');
        }
        return;
      }

      const approveBtn = e.target.closest('[data-admin-approve]');
      if (approveBtn) {
        const id = approveBtn.getAttribute('data-admin-approve');
        await handleStatusChange(id, 'verified', null, 'Autor aprovado! Selo Verificado ativo.');
        return;
      }

      const revokeBtn = e.target.closest('[data-admin-revoke]');
      if (revokeBtn) {
        const id = revokeBtn.getAttribute('data-admin-revoke');
        const ok = await elolumeConfirm(
          'Revogar o selo Verificado deste autor? Ele voltará para a fila "Em análise" imediatamente.',
          { title: 'Revogar selo Verificado', confirmLabel: 'Revogar selo', danger: true }
        );
        if (!ok) return;
        await handleStatusChange(id, 'pending_review', null, 'Selo revogado! Autor movido para Em análise.');
        return;
      }

      const backPendingBtn = e.target.closest('[data-admin-back-pending]');
      if (backPendingBtn) {
        const id = backPendingBtn.getAttribute('data-admin-back-pending');
        await handleStatusChange(id, 'pending_review', null, 'Autor movido de volta para Em análise.');
        return;
      }

      const startRejectBtn = e.target.closest('[data-admin-start-reject]');
      if (startRejectBtn) {
        state.rejectingId = startRejectBtn.getAttribute('data-admin-start-reject');
        state.rejectReasonDraft = '';
        render();
        return;
      }

      if (e.target.closest('[data-admin-cancel-reject]')) {
        state.rejectingId = null;
        state.rejectReasonDraft = '';
        render();
        return;
      }

      const confirmRejectBtn = e.target.closest('[data-admin-confirm-reject]');
      if (confirmRejectBtn) {
        const id = confirmRejectBtn.getAttribute('data-admin-confirm-reject');
        const reason = state.rejectReasonDraft.trim();
        if (!reason) {
          showToast('Informe um motivo curto para orientar o autor.', 'error');
          return;
        }
        await handleStatusChange(id, 'rejected', reason, 'Comprovante recusado com motivo registrado.');
      }
    },
    { signal }
  );

  const unsubscribe = store?.subscribe
    ? store.subscribe(() => {
        if (isAdmin() && state.items.length === 0 && !state.loading) {
          loadQueue();
        } else {
          render();
        }
      })
    : null;

  await loadQueue();

  return () => {
    controller.abort();
    if (typeof unsubscribe === 'function') unsubscribe();
  };
}
