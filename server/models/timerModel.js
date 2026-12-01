export async function getActiveTimerSession(supabase, userId) {
  const { data, error } = await supabase
    .from('timer_sessions')
    .select('*')
    .eq('user_id', userId)
    .in('status', ['running', 'paused'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function listRecentTimerSessions(supabase, userId, limit = 10) {
  const { data, error } = await supabase
    .from('timer_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

export async function createTimerSession(supabase, userId, payload) {
  const { data, error } = await supabase
    .from('timer_sessions')
    .insert({
      user_id: userId,
      ...payload,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function updateTimerSession(supabase, userId, sessionId, payload) {
  const { data, error } = await supabase
    .from('timer_sessions')
    .update(payload)
    .eq('id', sessionId)
    .eq('user_id', userId)
    .select('*')
    .maybeSingle();

  if (error) throw error;
  return data;
}
