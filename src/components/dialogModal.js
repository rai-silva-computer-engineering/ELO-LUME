import { escapeText } from '../core/sanitize.js';

function removeExistingDialog() {
  document.getElementById('elolume-dialog-modal-root')?.remove();
}

export function elolumeConfirm(
  message,
  {
    title = 'Confirmar ação',
    confirmLabel = 'Confirmar',
    cancelLabel = 'Cancelar',
    danger = true,
  } = {}
) {
  return new Promise((resolve) => {
    removeExistingDialog();

    const overlay = document.createElement('div');
    overlay.id = 'elolume-dialog-modal-root';
    overlay.className =
      'fixed inset-0 z-[90] bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4';
    overlay.innerHTML = `
      <div
        role="dialog"
        aria-modal="true"
        data-dialog-card
        class="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
      >
        <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <span class="w-2.5 h-2.5 rounded-full ${danger ? 'bg-rose-500' : 'bg-indigo-500'}"></span>
            <h3 class="text-sm font-bold text-slate-900">${escapeText(title)}</h3>
          </div>
          <button type="button" data-dialog-cancel class="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition">✕</button>
        </div>
        <div class="px-5 py-4">
          <p class="text-sm text-slate-600 leading-relaxed whitespace-pre-line">${escapeText(message)}</p>
        </div>
        <div class="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
          <button type="button" data-dialog-cancel class="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition">
            ${escapeText(cancelLabel)}
          </button>
          <button type="button" data-dialog-ok class="px-4 py-2 rounded-xl text-xs font-semibold text-white transition shadow-sm ${
            danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700'
          }">
            ${escapeText(confirmLabel)}
          </button>
        </div>
      </div>
    `;

    const cleanup = (result) => {
      window.removeEventListener('keydown', onKeyDown);
      overlay.remove();
      resolve(result);
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup(false);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        cleanup(true);
      }
    };

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-dialog-cancel]')) {
        cleanup(false);
      } else if (e.target.closest('[data-dialog-ok]')) {
        cleanup(true);
      }
    });

    window.addEventListener('keydown', onKeyDown);
    document.body.appendChild(overlay);
    overlay.querySelector('[data-dialog-ok]')?.focus();
  });
}

export function elolumePrompt(
  message,
  defaultValue = '',
  {
    title = 'Editar informação',
    placeholder = '',
    confirmLabel = 'Salvar',
    cancelLabel = 'Cancelar',
  } = {}
) {
  return new Promise((resolve) => {
    removeExistingDialog();

    const overlay = document.createElement('div');
    overlay.id = 'elolume-dialog-modal-root';
    overlay.className =
      'fixed inset-0 z-[90] bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4';
    overlay.innerHTML = `
      <div
        role="dialog"
        aria-modal="true"
        data-dialog-card
        class="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
      >
        <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <span class="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            <h3 class="text-sm font-bold text-slate-900">${escapeText(title)}</h3>
          </div>
          <button type="button" data-dialog-cancel class="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition">✕</button>
        </div>
        <div class="px-5 py-4 space-y-3">
          <label for="elolume-dialog-prompt-input" class="block text-sm text-slate-700 leading-relaxed">${escapeText(message)}</label>
          <input
            id="elolume-dialog-prompt-input"
            type="text"
            value="${escapeText(defaultValue)}"
            placeholder="${escapeText(placeholder)}"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>
        <div class="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
          <button type="button" data-dialog-cancel class="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition">
            ${escapeText(cancelLabel)}
          </button>
          <button type="button" data-dialog-ok class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shadow-sm">
            ${escapeText(confirmLabel)}
          </button>
        </div>
      </div>
    `;

    const inputEl = overlay.querySelector('#elolume-dialog-prompt-input');

    const cleanup = (result) => {
      window.removeEventListener('keydown', onKeyDown);
      overlay.remove();
      resolve(result);
    };

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup(null);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        cleanup(inputEl ? inputEl.value : '');
      }
    };

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-dialog-cancel]')) {
        cleanup(null);
      } else if (e.target.closest('[data-dialog-ok]')) {
        cleanup(inputEl ? inputEl.value : '');
      }
    });

    window.addEventListener('keydown', onKeyDown);
    document.body.appendChild(overlay);
    if (inputEl) {
      inputEl.focus();
      inputEl.select();
    }
  });
}
