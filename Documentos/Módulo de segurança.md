// =========================================================================
// MÓDULO DE AUTENTICAÇÃO E SEGURANÇA — ELO LUME (PRONTO PARA INTEGRAÇÃO)
// =========================================================================

const AUTH_CONFIG = {
  minPasswordLength: 6,
  allowedRoles: ['reader', 'author', 'reader-kids']
};

/**
 * Valida dados de login e cadastro antes de enviar ao provedor de auth.
 */
function validateAuthInput({ mode, name, email, password, role }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanName = (name || '').trim();
  const rawPassword = password || '';

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Informe um e-mail válido.' };
  }

  if (rawPassword.length < AUTH_CONFIG.minPasswordLength) {
    return {
      ok: false,
      error: `A senha deve ter pelo menos ${AUTH_CONFIG.minPasswordLength} caracteres.`
    };
  }

  if (mode === 'register') {
    if (cleanName.length < 2) {
      return { ok: false, error: 'Informe seu nome completo.' };
    }
    if (!AUTH_CONFIG.allowedRoles.includes(role)) {
      return { ok: false, error: 'Tipo de perfil inválido.' };
    }
  }

  return {
    ok: true,
    data: {
      name: cleanName,
      email: cleanEmail,
      password: rawPassword,
      role: AUTH_CONFIG.allowedRoles.includes(role) ? role : 'reader'
    }
  };
}

/**
 * Verifica se há sessão ativa válida e se o usuário tem o papel exigido.
 * Nunca confie apenas em flags locais sem validar a sessão ativa.
 */
function canAccessAuthorStudio(sessionUser) {
  return Boolean(sessionUser && sessionUser.id && sessionUser.role === 'author');
}

function canEditBook(sessionUser, book) {
  return Boolean(
    sessionUser &&
    sessionUser.id &&
    sessionUser.role === 'author' &&
    book &&
    book.authorId === sessionUser.id
  );
}

/**
 * Serviço de autenticação abstrato:
 * Conecte `provider` ao Supabase Auth, Firebase Auth ou sua API backend.
 * Importante: nunca armazene senhas em texto puro em estado ou localStorage.
 */
function createAuthService(provider) {
  return {
    async signIn(email, password) {
      const check = validateAuthInput({ mode: 'login', email, password });
      if (!check.ok) return { user: null, error: check.error };
      return await provider.signInWithEmail({
        email: check.data.email,
        password: check.data.password
      });
    },

    async signUp({ name, email, password, role }) {
      const check = validateAuthInput({ mode: 'register', name, email, password, role });
      if (!check.ok) return { user: null, error: check.error };
      return await provider.signUpWithEmail(check.data);
    },

    async signOut() {
      if (provider && typeof provider.signOut === 'function') {
        await provider.signOut();
      }
      return { ok: true };
    },

    async getActiveSession() {
      if (!provider || typeof provider.getSessionUser !== 'function') {
        return null;
      }
      return await provider.getSessionUser();
    },

    async updateProfile(userId, updates) {
      if (!userId) return { ok: false, error: 'Sessão inválida.' };
      const safeUpdates = {
        name: (updates.name || '').trim(),
        phone: (updates.phone || '').trim(),
        birthDate: updates.birthDate || '',
        gender: (updates.gender || '').trim(),
        language: (updates.language || 'Português (Brasil)').trim(),
        addressHome: (updates.addressHome || '').trim(),
        addressWork: (updates.addressWork || '').trim(),
        addressOther: (updates.addressOther || '').trim(),
        photoVisibility: updates.photoVisibility === 'contacts' ? 'contacts' : 'public',
        avatarType: updates.avatarType || 'illustration',
        avatarValue: String(updates.avatarValue ?? '0')
      };
      if (!safeUpdates.name) {
        return { ok: false, error: 'O nome não pode ficar vazio.' };
      }
      return await provider.updateUserProfile(userId, safeUpdates);
    },

    async updatePassword(newPassword) {
      if (!newPassword || newPassword.length < AUTH_CONFIG.minPasswordLength) {
        return {
          ok: false,
          error: `A nova senha deve ter pelo menos ${AUTH_CONFIG.minPasswordLength} caracteres.`
        };
      }
      return await provider.updatePassword(newPassword);
    }
  };
}
