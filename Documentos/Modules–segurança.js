async requestPasswordReset(email) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || !isValidEmail(cleanEmail)) {
    return { ok: false, error: 'Informe um e-mail válido para restaurar a senha.' };
  }
  if (typeof provider.resetPasswordForEmail !== 'function') {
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
}
