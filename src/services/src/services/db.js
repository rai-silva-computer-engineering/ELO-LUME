import { supabase, isSupabaseConfigured } from './supabase.js';

export async function fetchMyProfile(userId) {
  if (!isSupabaseConfigured || !userId) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, avatar_url, level, xp_total, streak_days')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data;
}

export async function fetchUnreadNotificationsCount(userId) {
  if (!isSupabaseConfigured || !userId) return 0;
  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) return 0;
  return count ?? 0;
}
