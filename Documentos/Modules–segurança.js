// =========================================================================
// ETAPA 1: SEGURANÇA, LOGIN, SENHA FORTE E RECUPERAÇÃO — ELO LUME
// =========================================================================

const AUTH_CONFIG = Object.freeze({
  minPasswordLength: 6,
  emailRegex: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  // Exige pelo menos 1 letra (incluindo acentos), 1 número e 1 caractere especial
  passwordComplexityRegex: /^(?=.*[A-Za-zÀ-ÖØ-öø-ÿ])(?=.*\d)(?=.*[^A-Za-zÀ-ÖØ-öø-ÿ0-9]).+$/
});

function isValidEmail(email) {
  return AUTH_CONFIG.emailRegex.test(String(email || '').trim().toLowerCase());
}

/**
 * Verifica sequências óbvias consecutivas com 4 ou mais caracteres
 * (ex.: 1234, 9876, abcd, dcba, qwerty).
 */
function hasObviousSequence(password) {
  const value = String(password || '').toLowerCase();
  if (value.length < 4) return false;

  const sequences = [
    '0123456789',
    'abcdefghijklmnopqrstuvwxyz',
    'qwertyuiop',
    'asdfghjkl',
    'zxcvbnm'
  ];

  for (let i = 0; i <= value.length - 4; i++) {
    const chunk = value.slice(i, i + 4);

    // Caracteres repetidos em sequência (ex.: 1111, aaaa)
    if (/^(.)\1{3}$/.test(chunk)) {
      return true;
    }

    for (const seq of sequences) {
      if (seq.includes(chunk)) {
        return true;
      }
      const reversed = seq.split('').reverse().join('');
      if (reversed.includes(chunk)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Valida senha forte para cadastro ou redefinição de senha.
 */
function validateStrongPassword(password) {
  const pwd = String(password || '');

  if (pwd.length < AUTH_CONFIG.minPasswordLength) {
    return {
      ok: false,
      error: `A senha deve ter pelo menos ${AUTH_CONFIG.minPasswordLength} caracteres.`
    };
  }

  if (/\s/.test(pwd)) {
    return {
      ok: false,
      error: 'A senha não pode conter espaços em branco.'
    };
  }

  if (!AUTH_CONFIG.passwordComplexityRegex.test(pwd)) {
    return {
      ok: false,
      error: 'A senha deve incluir letras, números e pelo menos um caractere especial.'
    };
  }

  if (hasObviousSequence(pwd)) {
    return {
      ok: false,
      error: 'Evite sequências óbvias como 1234, abcd ou qwerty na senha.'
    };
  }

  return { ok: true, error: null };
}

function canAccessAuthorStudio(user) {
  return Boolean(user && user.role === 'author');
}

function canEditBook(user, book) {
  return Boolean(user && book && user.role === 'author' && book.authorId === user.id);
}

/**
 * Cria o serviço de autenticação. Funciona com um `provider` externo (ex.: Supabase/Firebase/API)
 * ou com fallback local (`localUsers` / `onPersistLocalUser`) quando não há provedor externo.
 */
function createAuthService(provider = null, { getLocalUsers = null, onLocalUserChange = null } = {}) {
  return {
    async register({ name, email, password, role = 'reader' }) {
      const cleanName = String(name || '').trim();
      const cleanEmail = String(email || '').trim().toLowerCase();
      const validRoles = ['reader', 'author', 'reader-kids'];
      const cleanRole = validRoles.includes(role) ? role : 'reader';

      if (!cleanName || cleanName.length < 2) {
        return { user: null, error: 'Informe seu nome completo (mínimo de 2 caracteres).' };
      }

      if (!isValidEmail(cleanEmail)) {
        return { user: null, error: 'Informe um endereço de e-mail válido.' };
      }

      const pwdCheck = validateStrongPassword(password);
      if (!pwdCheck.ok) {
        return { user: null, error: pwdCheck.error };
      }

      try {
        if (provider && typeof provider.signUp === 'function') {
          const res = await provider.signUp({
            name: cleanName,
            email: cleanEmail,
            password,
            role: cleanRole
          });
          if (res?.error) {
            return { user: null, error: res.error };
          }
          return { user: res?.user || null, error: null };
        }

        const users = typeof getLocalUsers === 'function' ? getLocalUsers() : [];
        if (users.some(u => String(u.email || '').toLowerCase() === cleanEmail)) {
          return { user: null, error: 'Já existe uma conta cadastrada com este e-mail.' };
        }

        const newUser = {
          id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: cleanName,
          email: cleanEmail,
          password,
          role: cleanRole,
          avatarType: 'illustration',
          avatarValue: cleanRole === 'author' ? '1' : '0',
          photoVisibility: 'public',
          birthDate: '',
          gender: '',
          language: 'Português (Brasil)',
          phone: '',
          addressHome: '',
          addressWork: '',
          addressOther: ''
        };

        if (typeof onLocalUserChange === 'function') {
          onLocalUserChange(newUser, 'register');
        }

        return { user: newUser, error: null };
      } catch (err) {
        return {
          user: null,
          error: err?.message || 'Não foi possível concluir o cadastro.'
        };
      }
    },

    async login({ email, password }) {
      const cleanEmail = String(email || '').trim().toLowerCase();
      const pwd = String(password || '');

      if (!isValidEmail(cleanEmail)) {
        return { user: null, error: 'Informe um e-mail válido.' };
      }

      if (!pwd) {
        return { user: null, error: 'Informe sua senha.' };
      }

      try {
        if (provider && typeof provider.signIn === 'function') {
          const res = await provider.signIn({ email: cleanEmail, password: pwd });
          if (res?.error) {
            return { user: null, error: res.error };
          }
          return { user: res?.user || null, error: null };
        }

        const users = typeof getLocalUsers === 'function' ? getLocalUsers() : [];
        const found = users.find(
          u => String(u.email || '').toLowerCase() === cleanEmail && u.password === pwd
        );

        if (!found) {
          return { user: null, error: 'E-mail ou senha incorretos.' };
        }

        return { user: found, error: null };
      } catch (err) {
        return {
          user: null,
          error: err?.message || 'Não foi possível realizar o login.'
        };
      }
    },

    async requestPasswordReset(email) {
      const cleanEmail = String(email || '').trim().toLowerCase();
      if (!cleanEmail || !isValidEmail(cleanEmail)) {
        return { ok: false, error: 'Informe um e-mail válido para restaurar a senha.' };
      }

      if (!provider || typeof provider.resetPasswordForEmail !== 'function') {
        return {
          ok: false,
          error: 'Recuperação de senha por e-mail não configurada neste provedor.'
        };
      }

      try {
        const res = await provider.resetPasswordForEmail(cleanEmail);
        return {
          ok: !res?.error,
          error: res?.error || null
        };
      } catch (err) {
        return {
          ok: false,
          error: err?.message || 'Não foi possível enviar o e-mail de recuperação.'
        };
      }
    },

    async updatePassword(newPassword, targetUser = null) {
      const pwdCheck = validateStrongPassword(newPassword);
      if (!pwdCheck.ok) {
        return { ok: false, error: pwdCheck.error };
      }

      try {
        if (provider && typeof provider.updatePassword === 'function') {
          const res = await provider.updatePassword(newPassword);
          return { ok: !res?.error, error: res?.error || null };
        }

        if (targetUser && typeof onLocalUserChange === 'function') {
          onLocalUserChange({ ...targetUser, password: newPassword }, 'updatePassword');
          return { ok: true, error: null };
        }

        return { ok: false, error: 'Nenhuma sessão ativa para atualizar a senha.' };
      } catch (err) {
        return {
          ok: false,
          error: err?.message || 'Erro ao atualizar a senha.'
        };
      }
    }
  };
}
