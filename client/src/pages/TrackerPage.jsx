import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, Filter } from 'lucide-react';
import { api } from '../services/apiClient';
import { useToast } from '../context/ToastContext';
import LiveTimerWidget from '../components/LiveTimerWidget';
import ActivityModal from '../components/ActivityModal';
import { CATEGORIES, CATEGORY_META } from '../utils/constants';
import { formatDurationHuman, formatReadableDateTime } from '../utils/formatters';

export default function TrackerPage() {
  const { showToast } = useToast();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState(null);

  const loadActivities = useCallback(async () => {
    try {
      const data = await api.getActivities({
        category: categoryFilter !== 'All' ? categoryFilter : undefined,
        limit: 200,
      });
      setActivities(data.activities || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, showToast]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const handleSave = async (payload, id) => {
    if (id) {
      await api.updateActivity(id, payload);
      showToast('Activity updated!', 'success');
    } else {
      await api.createActivity(payload);
      showToast('Activity added!', 'success');
    }
    await loadActivities();
  };

  const handleDelete = async (act) => {
    if (!window.confirm(`Delete "${act.title}"?`)) return;
    try {
      await api.deleteActivity(act.id);
      showToast('Activity deleted.', 'info');
      setActivities((prev) => prev.filter((item) => item.id !== act.id));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filtered = activities.filter((act) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      act.title.toLowerCase().includes(q) ||
      (act.description && act.description.toLowerCase().includes(q)) ||
      act.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Activity Tracker & Live Timer
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Run a live stopwatch or log time blocks manually with automatic overlap protection.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingActivity(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          Add Activity
        </button>
      </div>

      {/* Live Stopwatch */}
      <LiveTimerWidget onSessionSaved={loadActivities} />

      {/* Activity History Table Card */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">Activity History</h2>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search activities..."
                className="w-full sm:w-56 rounded-xl border border-slate-700/80 bg-[#090b10] pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div className="relative flex items-center">
              <Filter className="w-4 h-4 text-slate-500 absolute left-3 pointer-events-none" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full sm:w-44 rounded-xl border border-slate-700/80 bg-[#090b10] pl-9 pr-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-400">Loading activities...</div>
        ) : filtered.length === 0 ? (
          <div className="py-14 text-center space-y-2">
            <p className="text-sm text-slate-400">No activities match your current filter.</p>
            <button
              onClick={() => {
                setEditingActivity(null);
                setModalOpen(true);
              }}
              className="text-xs font-medium text-violet-400 hover:text-violet-300"
            >
              + Log your first activity
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-3">Activity</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Time Window</th>
                  <th className="py-3 px-3">Duration</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {filtered.map((act) => {
                  const meta = CATEGORY_META[act.category] || CATEGORY_META.Other;
                  const typeStyle =
                    act.activity_type === 'productive'
                      ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25'
                      : act.activity_type === 'leisure'
                      ? 'text-rose-300 bg-rose-500/10 border-rose-500/25'
                      : 'text-sky-300 bg-sky-500/10 border-sky-500/25';

                  return (
                    <tr key={act.id} className="hover:bg-slate-800/25 transition-colors">
                      <td className="py-3.5 px-3">
                        <p className="font-medium text-white">{act.title}</p>
                        {act.description && (
                          <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                            {act.description}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs border ${meta.badge}`}>
                          {act.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-block capitalize px-2.5 py-0.5 rounded-full text-xs border ${typeStyle}`}
                        >
                          {act.activity_type}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-300 whitespace-nowrap">
                        {formatReadableDateTime(act.start_time)} →{' '}
                        {formatReadableDateTime(act.end_time)}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs font-semibold text-violet-300 whitespace-nowrap tabular-nums">
                        {formatDurationHuman(act.duration_seconds)}
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => {
                            setEditingActivity(act);
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors mr-1"
                          title="Edit activity"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(act)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
                          title="Delete activity"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ActivityModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingActivity(null);
        }}
        onSave={handleSave}
        initialActivity={editingActivity}
      />
    </div>
  );
}
