export async function listActivities(supabase, userId, { start, end, category, limit = 100 } = {}) {
  let query = supabase
    .from('activities')
    .select('*')
    .eq('user_id', userId)
    .order('start_time', { ascending: false })
    .limit(limit);

  if (start) {
    query = query.gte('end_time', start);
  }
  if (end) {
    query = query.lte('start_time', end);
  }
  if (category && category !== 'All') {
    query = query.eq('category', category);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function findOverlappingActivity(
  supabase,
  userId,
  startTimeIso,
  endTimeIso,
  excludeActivityId = null
) {
  let query = supabase
    .from('activities')
    .select('id, title, category, start_time, end_time')
    .eq('user_id', userId)
    .lt('start_time', endTimeIso)
    .gt('end_time', startTimeIso)
    .limit(1);

  if (excludeActivityId) {
    query = query.neq('id', excludeActivityId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data && data.length > 0 ? data[0] : null;
}

export async function getActivityById(supabase, userId, activityId) {
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('id', activityId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createActivity(supabase, userId, payload) {
  const { data, error } = await supabase
    .from('activities')
    .insert({
      user_id: userId,
      ...payload,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function updateActivity(supabase, userId, activityId, payload) {
  const { data, error } = await supabase
    .from('activities')
    .update(payload)
    .eq('id', activityId)
    .eq('user_id', userId)
    .select('*')
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function deleteActivity(supabase, userId, activityId) {
  const { data, error } = await supabase
    .from('activities')
    .delete()
    .eq('id', activityId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) throw error;
  return data;
}
