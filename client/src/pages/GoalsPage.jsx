import { useCallback, useEffect, useState } from 'react';
import { Target, Plus, Pencil, Trash2, Flame, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { api } from '../services/apiClient';
import { useToast } from '../context/ToastContext';
import { CATEGORIES, CATEGORY_META } from '../utils/constants';
import { formatDurationHuman } from '../utils/formatters';

export default function GoalsPage() {
  const { showToast } = useToast();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);

  // Modal form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Studying');
  const [goalType, setGoalType] = useState('target');
  const [frequency, setFrequency] = useState('daily');
  const [targetHours, setTargetHours] = useState('3');
  const [targetMinutes, setTargetMinutes] = useState('0');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadGoals = useCallback(async () => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const data = await api.getGoals({ timezone: tz });
      setGoals(data.goals || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const openModal = (goal = null) => {
    setFormError('');
    setEditingGoal(goal);
    if (goal) {
      const hrs = Math.floor(goal.target_duration_seconds / 3600);
      const mins = Math.floor((goal.target_duration_seconds % 3600) / 60);
      setTitle(goal.title);
      setCategory(goal.category);
      setGoalType(goal.goal_type || 'target');
      setFrequency(goal.frequency);
      setTargetHours(String(hrs));
      setTargetMinutes(String(mins));
    } else {
      setTitle('');
      setCategory('Studying');
      setGoalType('target');
      setFrequency('daily');
      setTargetHours('2');
      setTargetMinutes('0');
    }
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    const totalSeconds =
      (Math.max(0, Number(targetHours) || 0) * 3600) +
      (Math.max(0, Number(targetMinutes) || 0) * 60);

    if (!title.trim()) {
      setFormError('Goal title is required.');
      return;
    }
    if (totalSeconds <= 0) {
      setFormError('Target duration must be greater than 0 minutes.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        category,
        goal_type: goalType,
        frequency,
        target_duration_seconds: Math.round(totalSeconds),
      };
      if (editingGoal) {
        await api.updateGoal(editingGoal.id, payload);
        showToast('Goal updated!', 'success');
      } else {
        await api.createGoal(payload);
        showToast('Goal created!', 'success');
      }
      setModalOpen(false);
      await loadGoals();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (goal) => {
    if (!window.confirm(`Delete goal "${goal.title}"?`)) return;
    try {
      await api.deleteGoal(goal.id);
      showToast('Goal deleted.', 'info');
      setGoals((prev) => prev.filter((g) => g.id !== goal.id));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Goals & Daily Streaks
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Set minimum targets for deep work or caps on distracting habits.
          </p>
        </div>

        <button
          onClick={() => openModal(null)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          New Goal
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 rounded-2xl bg-slate-800/60 animate-pulse" />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-[#10131e] p-12 text-center space-y-3">
          <Target className="w-10 h-10 text-violet-400 mx-auto" />
          <h2 className="text-lg font-semibold text-white">No Goals Configured Yet</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Try creating goals like &quot;Study for 3 hours daily&quot;, &quot;Exercise 45 minutes&quot;, or
            &quot;Limit Social Media to 1 hour&quot;.
          </p>
          <button
            onClick={() => openModal(null)}
            className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2 text-sm font-medium text-white"
          >
            <Plus className="w-4 h-4" />
            Create Your First Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {goals.map((goal) => {
            const meta = CATEGORY_META[goal.category] || CATEGORY_META.Other;
            const isLimit = goal.goal_type === 'limit';
            const barWidth = Math.min(100, goal.progress_percentage);
            const barColor = goal.is_exceeded
              ? 'bg-rose-500'
              : goal.is_completed
              ? 'bg-emerald-500'
              : 'bg-violet-500';

            return (
              <div
                key={goal.id}
                className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs border ${meta.badge}`}>
                          {goal.category}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-800 text-slate-300 capitalize">
                          {goal.frequency} • {isLimit ? 'Max Limit' : 'Target'}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-white">{goal.title}</h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openModal(goal)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                        title="Edit goal"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(goal)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10"
                        title="Delete goal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-slate-300 tabular-nums">
                        {formatDurationHuman(goal.current_seconds)} /{' '}
                        {formatDurationHuman(goal.target_duration_seconds)}
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          goal.is_exceeded
                            ? 'text-rose-400'
                            : goal.is_completed
                            ? 'text-emerald-400'
                            : 'text-violet-300'
                        }`}
                      >
                        {goal.progress_percentage}%
                      </span>
                    </div>

                    <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 text-xs">
                  <div className="flex items-center gap-1.5 text-amber-300 font-medium">
                    <Flame className="w-4 h-4" />
                    <span>
                      {goal.streak} {goal.streak_unit} streak
                    </span>
                  </div>

                  {goal.is_exceeded ? (
                    <span className="inline-flex items-center gap-1 text-rose-400 font-medium">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Limit exceeded
                    </span>
                  ) : goal.is_completed ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isLimit ? 'Within limit' : 'Completed'}
                    </span>
                  ) : (
                    <span className="text-slate-400">In progress</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Goal Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#10131e] p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h2 className="text-lg font-semibold text-white">
                {editingGoal ? 'Edit Goal' : 'Create Goal'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Goal Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Study for 3 hours daily"
                  className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Frequency
                  </label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Goal Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setGoalType('target')}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                      goalType === 'target'
                        ? 'bg-violet-600/20 border-violet-500/50 text-violet-200'
                        : 'bg-[#090b10] border-slate-800 text-slate-400'
                    }`}
                  >
                    Minimum Target (≥)
                  </button>
                  <button
                    type="button"
                    onClick={() => setGoalType('limit')}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                      goalType === 'limit'
                        ? 'bg-rose-600/20 border-rose-500/50 text-rose-200'
                        : 'bg-[#090b10] border-slate-800 text-slate-400'
                    }`}
                  >
                    Max Cap Limit (≤)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Hours</label>
                  <input
                    type="number"
                    min="0"
                    max="168"
                    value={targetHours}
                    onChange={(e) => setTargetHours(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Minutes</label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={targetMinutes}
                    onChange={(e) => setTargetMinutes(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
                  />
                </div>
              </div>

              {formError && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-700 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingGoal ? 'Update Goal' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
