import { signInWithEmail, signUpWithEmail } from '../services/auth.js';
import { showToast } from './toast.js';

let modalRoot = null;
let mode = 'login';

function closeAuthModal() {
  if (!modalRoot) return;
  modalRoot.innerHTML = '';
}

function renderModal() {
  if (!modalRoot) return;
  const isSignup = mode === 'signup';

  modalRoot.innerHTML = `
    <div id="auth-backdrop" class="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="w-full max-w-md rounded-2xl border border-cyan-500/30 bg-lume-surface p-6 shadow-2xl space-y-5" role="dialog" aria-modal="true" aria-label="Autenticação EloLume">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="text-lg font-bold text-white">${isSignup ? 'Criar conta na EloLume' : 'Entrar na EloLume'}</h2>
            <p class="text-xs text-slate-400 mt-0.5">Sincronize seus estudos e converse com a LumiAI.</p>
          </div>
          <button type="button" id="auth-close-btn" class="text-slate-400 hover:text-white text-sm px-2 py-1">✕</button>
        </div>

        <div class="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold">
          <button type="button" data-auth-mode="login" class="py-2 rounded-lg transition ${!isSignup ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'}">Entrar</button>
          <button type="button" data-auth-mode="signup" class="py-2 rounded-lg transition ${isSignup ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'}">Criar Conta</button>
        </div>

        <form id="auth-form" class="space-y-3">
          ${
            isSignup
              ? `<input id="auth-name" type="text" required placeholder="Seu nome completo" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400" />`
              : ''
          }
          <input id="auth-email" type="email" required placeholder="Seu e-mail" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400" />
          <input id="auth-password" type="password" required minlength="6" placeholder="Senha (mínimo 6 caracteres)" class="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400" />
          <button type="submit" id="auth-submit-btn" class="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition">
            ${isSignup ? 'Criar conta' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  `;
}

export function openAuthModal(initialMode = 'login') {
  mode = initialMode;
  renderModal();
}

export function initAuthModal() {
  modalRoot = document.createElement('div');
  modalRoot.id = 'auth-modal-root';
  document.body.appendChild(modalRoot);

  modalRoot.addEventListener('click', (event) => {
    if (event.target.id === 'auth-backdrop' || event.target.id === 'auth-close-btn') {
      closeAuthModal();
      return;
    }
    const modeBtn = event.target.closest('[data-auth-mode]');
    if (modeBtn) {
      mode = modeBtn.dataset.authMode;
      renderModal();
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modalRoot?.innerHTML) {
      closeAuthModal();
    }
  });

  modalRoot.addEventListener('submit', async (event) => {
    if (event.target.id !== 'auth-form') return;
    event.preventDefault();

    const submitBtn = modalRoot.querySelector('#auth-submit-btn');
    const email = modalRoot.querySelector('#auth-email').value.trim();
    const password = modalRoot.querySelector('#auth-password').value;
    const fullName = modalRoot.querySelector('#auth-name')?.value.trim() || '';

    submitBtn.disabled = true;
    submitBtn.textContent = 'Aguarde...';

    try {
      if (mode === 'signup') {
        await signUpWithEmail(email, password, fullName);
        showToast('Conta criada! Verifique seu e-mail ou faça login.', 'success');
      } else {
        await signInWithEmail(email, password);
        showToast('Login realizado com sucesso!', 'success');
      }
      closeAuthModal();
    } catch (err) {
      showToast(err.message || 'Erro na autenticação.', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = mode === 'signup' ? 'Criar conta' : 'Entrar';
    }
  });
}
