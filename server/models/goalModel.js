export async function listGoals(supabase, userId) {
  const { data, error } = await supabase
    .from('goals')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getGoalById(supabase, userId, goalId) {
  const { data, error } = await supabase
    .from('goals')
    .select('*')
    .eq('id', goalId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createGoal(supabase, userId, payload) {
  const { data, error } = await supabase
    .from('goals')
    .insert({
      user_id: userId,
      ...payload,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function updateGoal(supabase, userId, goalId, payload) {
  const { data, error } = await supabase
    .from('goals')
    .update(payload)
    .eq('id', goalId)
    .eq('user_id', userId)
    .select('*')
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function deleteGoal(supabase, userId, goalId) {
  const { data, error } = await supabase
    .from('goals')
    .delete()
    .eq('id', goalId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) throw error;
  return data;
}
