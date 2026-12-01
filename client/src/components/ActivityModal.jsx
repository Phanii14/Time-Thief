import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ACTIVITY_TYPES, CATEGORIES, CATEGORY_META } from '../utils/constants';
import { toDateTimeLocalValue } from '../utils/formatters';

export default function ActivityModal({ isOpen, onClose, onSave, initialActivity = null }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Studying');
  const [activityType, setActivityType] = useState('productive');
  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialActivity) {
      setTitle(initialActivity.title || '');
      setCategory(initialActivity.category || 'Studying');
      setActivityType(initialActivity.activity_type || 'productive');
      setDescription(initialActivity.description || '');
      setStartTime(toDateTimeLocalValue(initialActivity.start_time));
      setEndTime(toDateTimeLocalValue(initialActivity.end_time));
    } else {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 3600000);
      setTitle('');
      setCategory('Studying');
      setActivityType('productive');
      setDescription('');
      setStartTime(toDateTimeLocalValue(oneHourAgo));
      setEndTime(toDateTimeLocalValue(now));
    }
  }, [isOpen, initialActivity]);

  if (!isOpen) return null;

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    if (!initialActivity) {
      setActivityType(CATEGORY_META[nextCategory]?.defaultType || 'personal');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Activity name is required.');
      return;
    }
    const start = new Date(startTime);
    const end = new Date(endTime);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      setError('Please enter valid start and end times.');
      return;
    }
    if (end <= start) {
      setError('End time must be strictly after start time.');
      return;
    }
    if ((end.getTime() - start.getTime()) / 1000 > 86400) {
      setError('A single activity cannot exceed 24 hours.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          title: title.trim(),
          category,
          activity_type: activityType,
          description: description.trim(),
          start_time: start.toISOString(),
          end_time: end.toISOString(),
        },
        initialActivity?.id
      );
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#10131e] p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <h2 className="text-lg font-semibold text-white">
            {initialActivity ? 'Edit Activity' : 'Log New Activity'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Activity Name
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., System Design Practice"
              maxLength={120}
              className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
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
                Activity Classification
              </label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              >
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Start Time</label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">End Time</label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Description (optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              placeholder="Notes, focus quality, or key outcomes..."
              className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none resize-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-700 text-sm text-slate-300 hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-sm font-semibold text-white transition-all disabled:opacity-50"
            >
              {submitting ? 'Saving...' : initialActivity ? 'Update Activity' : 'Save Activity'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
