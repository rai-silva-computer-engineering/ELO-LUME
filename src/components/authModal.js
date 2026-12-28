import { signInWithEmail, signUpWithEmail } from '../services/auth.js';
import { supabase, isSupabaseConfigured } from '../services/supabase.js';

let modalRoot = null;
let currentMode = 'login'; // 'login' | 'signup' | 'reset'
let showPassword = false;
let isSubmitting = false;
let feedback = null; // { type: 'error' | 'success' | 'info', text: string }

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function translateAuthError(err) {
  const msg = String(err?.message || err || '').toLowerCase();
  if (!msg) return 'Não foi possível concluir o acesso. Tente novamente.';
  if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) {
    return 'E-mail ou senha incorretos. Confira a senha usando o botão do olho, clique em "Esqueci minha senha" ou crie sua conta na aba Criar conta.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Seu e-mail ainda não foi confirmado. Abra sua caixa de entrada (ou pasta de spam) e clique no link de confirmação.';
  }
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return 'Já existe uma conta cadastrada com este e-mail. Use a aba "Entrar" ou clique em "Esqueci minha senha".';
  }
  if (msg.includes('password should be at least') || msg.includes('weak_password')) {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (msg.includes('invalid email') || msg.includes('unable to validate email')) {
    return 'Digite um endereço de e-mail válido.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Muitas tentativas seguidas. Aguarde alguns segundos e tente novamente.';
  }
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return 'Falha de conexão com o servidor. Verifique sua internet e tente novamente.';
  }
  return err?.message || 'Erro ao autenticar. Tente novamente.';
}

function ensureRoot() {
  if (modalRoot && document.body.contains(modalRoot)) return modalRoot;
  modalRoot = document.createElement('div');
  modalRoot.id = 'elolume-auth-modal-root';
  document.body.appendChild(modalRoot);
  return modalRoot;
}

export function closeAuthModal() {
  if (!modalRoot) return;
  modalRoot.innerHTML = '';
  feedback = null;
  isSubmitting = false;
  showPassword = false;
}

export function openAuthModal(mode = 'login') {
  currentMode = mode === 'signup' ? 'signup' : mode === 'reset' ? 'reset' : 'login';
  feedback = null;
  isSubmitting = false;
  showPassword = false;
  renderModal();
}

function renderModal() {
  const root = ensureRoot();

  const feedbackHtml = feedback
    ? `<div class="rounded-xl px-3.5 py-2.5 text-xs leading-relaxed border ${
        feedback.type === 'error'
          ? 'bg-rose-50 border-rose-200 text-rose-800'
          : feedback.type === 'success'
          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
          : 'bg-amber-50 border-amber-200 text-amber-900'
      }">${escapeHtml(feedback.text)}</div>`
    : '';

  const isLogin = currentMode === 'login';
  const isSignup = currentMode === 'signup';
  const isReset = currentMode === 'reset';

  root.innerHTML = `
    <div
      id="auth-modal-backdrop"
      class="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div class="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-auto">
        <!-- Cabeçalho -->
        <div class="px-6 pt-5 pb-4 border-b border-slate-100 flex items-start justify-between gap-3" style="background: linear-gradient(120deg, #EFF6FF 0%, #FFFDF7 100%);">
          <div>
            <h2 class="text-lg font-bold text-slate-900">
              ${isSignup ? 'Criar conta na EloLume' : isReset ? 'Recuperar senha' : 'Entrar na EloLume'}
            </h2>
            <p class="text-xs text-slate-500 mt-0.5">
              ${
                isSignup
                  ? 'Crie sua conta gratuita para salvar obras, ler e usar a LumeAI.'
                  : isReset
                  ? 'Informe seu e-mail para receber o link de redefinição de senha.'
                  : 'Acesse sua conta para publicar obras, salvar rascunhos e usar a LumeAI.'
              }
            </p>
          </div>
          <button
            type="button"
            data-auth-action="close"
            aria-label="Fechar"
            class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-white/80 transition shrink-0"
          >
            ✕
          </button>
        </div>

        <!-- Abas Entrar / Criar conta -->
        ${
          !isReset
            ? `<div class="px-6 pt-4">
                 <div class="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                   <button
                     type="button"
                     data-auth-action="mode"
                     data-mode="login"
                     class="py-2 rounded-lg text-xs font-semibold transition ${
                       isLogin ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                     }"
                   >
                     Entrar
                   </button>
                   <button
                     type="button"
                     data-auth-action="mode"
                     data-mode="signup"
                     class="py-2 rounded-lg text-xs font-semibold transition ${
                       isSignup ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                     }"
                   >
                     Criar conta
                   </button>
                 </div>
               </div>`
            : ''
        }

        <!-- Formulário -->
        <form id="elolume-auth-form" class="p-6 space-y-4">
          ${feedbackHtml}

          ${
            isSignup
              ? `<div>
                   <label class="block text-xs font-medium text-slate-700 mb-1">Nome completo *</label>
                   <input
                     type="text"
                     name="fullName"
                     required
                     autocomplete="name"
                     placeholder="Seu nome completo"
                     class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
                   />
                 </div>`
              : ''
          }

          <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">E-mail *</label>
            <input
              type="email"
              name="email"
              required
              autocomplete="email"
              placeholder="seuemail@exemplo.com"
              class="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
            />
          </div>

          ${
            !isReset
              ? `<div>
                   <div class="flex items-center justify-between mb-1">
                     <label class="block text-xs font-medium text-slate-700">Senha *</label>
                     ${
                       isLogin
                         ? `<button type="button" data-auth-action="mode" data-mode="reset" class="text-[11px] text-blue-600 hover:text-blue-700 font-medium">
                              Esqueci minha senha
                            </button>`
                         : ''
                     }
                   </div>
                   <div class="relative">
                     <input
                       id="elolume-auth-password"
                       type="${showPassword ? 'text' : 'password'}"
                       name="password"
                       required
                       minlength="6"
                       autocomplete="${isSignup ? 'new-password' : 'current-password'}"
                       placeholder="Mínimo 6 caracteres"
                       class="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-11 py-2.5 text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-blue-500"
                     />
                     <button
                       type="button"
                       data-auth-action="toggle-password"
                       title="${showPassword ? 'Ocultar senha' : 'Mostrar senha'}"
                       aria-label="${showPassword ? 'Ocultar senha' : 'Mostrar senha'}"
                       class="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-1 text-xs text-slate-500 hover:text-slate-800 rounded-lg"
                     >
                       ${showPassword ? 'Ocultar' : 'Ver'}
                     </button>
                   </div>
                 </div>`
              : ''
          }

          <button
            type="submit"
            ${isSubmitting ? 'disabled' : ''}
            class="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm transition shadow-sm"
          >
            ${
              isSubmitting
                ? isSignup
                  ? 'Criando conta...'
                  : isReset
                  ? 'Enviando link...'
                  : 'Entrando...'
                : isSignup
                ? 'Criar minha conta'
                : isReset
                ? 'Enviar link de recuperação'
                : 'Entrar'
            }
          </button>

          ${
            isReset
              ? `<button
                   type="button"
                   data-auth-action="mode"
                   data-mode="login"
                   class="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition"
                 >
                   ← Voltar para Entrar
                 </button>`
              : ''
          }
        </form>
      </div>
    </div>
  `;

  bindModalEvents();
}

function bindModalEvents() {
  if (!modalRoot) return;

  const backdrop = modalRoot.querySelector('#auth-modal-backdrop');
  if (backdrop) {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop && !isSubmitting) {
        closeAuthModal();
      }
    });
  }

  modalRoot.querySelectorAll('[data-auth-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.authAction;
      if (action === 'close') {
        closeAuthModal();
        return;
      }
      if (action === 'mode') {
        currentMode = btn.dataset.mode || 'login';
        feedback = null;
        showPassword = false;
        renderModal();
        return;
      }
      if (action === 'toggle-password') {
        const input = modalRoot.querySelector('#elolume-auth-password');
        if (input) {
          showPassword = !showPassword;
          input.type = showPassword ? 'text' : 'password';
          btn.textContent = showPassword ? 'Ocultar' : 'Ver';
        }
      }
    });
  });

  const form = modalRoot.querySelector('#elolume-auth-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isSubmitting) return;

      const fd = new FormData(form);
      const email = String(fd.get('email') || '').trim();
      const password = String(fd.get('password') || '');
      const fullName = String(fd.get('fullName') || '').trim();

      if (!email) {
        feedback = { type: 'error', text: 'Informe seu e-mail para continuar.' };
        renderModal();
        return;
      }

      isSubmitting = true;
      feedback = null;
      renderModal();

      // Preservar e-mail digitado no campo enquanto envia
      const emailInput = modalRoot.querySelector('input[name="email"]');
      if (emailInput) emailInput.value = email;
      const nameInput = modalRoot.querySelector('input[name="fullName"]');
      if (nameInput && fullName) nameInput.value = fullName;

      try {
        if (currentMode === 'reset') {
          if (!isSupabaseConfigured || !supabase) {
            throw new Error('Servidor de autenticação não configurado.');
          }
          const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin,
          });
          if (error) throw error;
          isSubmitting = false;
          feedback = {
            type: 'success',
            text: 'Link enviado! Verifique sua caixa de entrada (ou spam) para criar uma nova senha.',
          };
          renderModal();
          return;
        }

        if (currentMode === 'signup') {
          if (password.length < 6) {
            throw new Error('Password should be at least 6 characters');
          }
          const data = await signUpWithEmail(email, password, fullName);
          isSubmitting = false;
          if (data?.session) {
            closeAuthModal();
            if (typeof window.showToast === 'function') {
              window.showToast('Conta criada com sucesso! Bem-vindo à EloLume.', 'success');
            }
          } else {
            feedback = {
              type: 'success',
              text: 'Conta criada! Verifique seu e-mail para confirmar o cadastro e depois clique em Entrar.',
            };
            renderModal();
          }
          return;
        }

        // Login
        await signInWithEmail(email, password);
        isSubmitting = false;
        closeAuthModal();
        if (typeof window.showToast === 'function') {
          window.showToast('Login realizado com sucesso!', 'success');
        }
      } catch (err) {
        isSubmitting = false;
        feedback = {
          type: 'error',
          text: translateAuthError(err),
        };
        renderModal();
        // Restaura o e-mail e nome para o usuário não precisar redigitar
        const restoredEmail = modalRoot.querySelector('input[name="email"]');
        if (restoredEmail) restoredEmail.value = email;
        const restoredName = modalRoot.querySelector('input[name="fullName"]');
        if (restoredName && fullName) restoredName.value = fullName;
      }
    });
  }
}

export function initAuthModal() {
  if (typeof window === 'undefined') return;
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalRoot && modalRoot.innerHTML.trim() && !isSubmitting) {
      closeAuthModal();
    }
  });
}
