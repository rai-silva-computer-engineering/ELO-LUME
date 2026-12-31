import { supabase, isSupabaseConfigured } from './supabase.js';

export async function getSession() {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function signInWithEmail(email, password) {
  if (!isSupabaseConfigured) {
    throw new Error('Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env.local.');
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signUpWithEmail(email, password, fullName, extraProfile = {}) {
  if (!isSupabaseConfigured) {
    throw new Error('Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env.local.');
  }

  const profileMeta = {
    full_name: fullName,
    birth_date: extraProfile?.birthDate || null,
    gender: extraProfile?.gender || null,
    city_state: extraProfile?.cityState || null,
    marital_status: extraProfile?.maritalStatus || null,
    religion: extraProfile?.religion || null,
    allow_affinity_matching: Boolean(extraProfile?.allowAffinityMatching),
  };

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: profileMeta },
  });
  if (error) throw error;

  // Se o cadastro já retornar sessão ativa, persiste os dados na tabela public.profiles
  if (data?.session && data?.user?.id) {
    try {
      await supabase
        .from('profiles')
        .update(profileMeta)
        .eq('id', data.user.id);
    } catch {
      // Fallback silencioso caso a migração SQL ainda não tenha sido aplicada
    }
  }

  return data;
}

export async function signOut() {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export function onAuthStateChange(callback) {
  if (!isSupabaseConfigured) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return () => data.subscription.unsubscribe();
}
