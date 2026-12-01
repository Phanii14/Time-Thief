import { useState } from 'react';
import { Play, Pause, Square, RotateCcw, Clock } from 'lucide-react';
import { useTimer } from '../context/TimerContext';
import { ACTIVITY_TYPES, CATEGORIES, CATEGORY_META } from '../utils/constants';
import { formatStopwatch } from '../utils/formatters';

export default function LiveTimerWidget({ onSessionSaved, compact = false }) {
  const {
    activeTimer,
    elapsedSeconds,
    busy,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    cancelTimer,
  } = useTimer();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Studying');
  const [activityType, setActivityType] = useState('productive');
  const [formError, setFormError] = useState('');

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    setActivityType(CATEGORY_META[nextCategory]?.defaultType || 'personal');
  };

  const handleStart = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim()) {
      setFormError('Enter an activity title before starting the timer.');
      return;
    }
    try {
      await startTimer({
        activity_title: title.trim(),
        category,
        activity_type: activityType,
      });
      setTitle('');
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleStop = async () => {
    const result = await stopTimer();
    if (result?.activity && onSessionSaved) {
      onSessionSaved(result.activity);
    }
  };

  if (activeTimer) {
    const isRunning = activeTimer.status === 'running';
    const meta = CATEGORY_META[activeTimer.category] || CATEGORY_META.Other;

    return (
      <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-br from-[#141728] via-[#111422] to-[#17122a] p-5 shadow-glow">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                  isRunning
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isRunning ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                {isRunning ? 'Live Timer Running' : 'Timer Paused'}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs border ${meta.badge}`}>
                {activeTimer.category}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-white">{activeTimer.activity_title}</h3>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            <div className="font-mono text-3xl sm:text-4xl font-bold tracking-tight text-white tabular-nums">
              {formatStopwatch(elapsedSeconds)}
            </div>

            <div className="flex items-center gap-2">
              {isRunning ? (
                <button
                  onClick={pauseTimer}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-sm font-medium transition-colors disabled:opacity-50"
                >
                  <Pause className="w-4 h-4" />
                  Pause
                </button>
              ) : (
                <button
                  onClick={resumeTimer}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-sm font-medium transition-colors disabled:opacity-50"
                >
                  <Play className="w-4 h-4" />
                  Resume
                </button>
              )}

              <button
                onClick={handleStop}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors disabled:opacity-50"
              >
                <Square className="w-4 h-4 fill-current" />
                Stop & Save
              </button>

              <button
                onClick={cancelTimer}
                disabled={busy}
                title="Discard active timer"
                className="p-2 rounded-xl border border-slate-700/80 text-slate-400 hover:text-rose-300 hover:border-rose-500/40 transition-colors disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleStart}
      className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-violet-500/15 text-violet-400 border border-violet-500/25">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Live Stopwatch Tracker</h3>
            {!compact && (
              <p className="text-xs text-slate-400">
                Persisted in real time — safe across page reloads
              </p>
            )}
          </div>
        </div>
        <span className="font-mono text-xl font-bold text-slate-500 tabular-nums">00:00:00</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What are you working on right now?"
          maxLength={120}
          className="sm:col-span-5 rounded-xl border border-slate-700/80 bg-[#090b10] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
        />

        <select
          value={category}
          onChange={(e) => handleCategoryChange(e.target.value)}
          className="sm:col-span-3 rounded-xl border border-slate-700/80 bg-[#090b10] px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
        >
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={activityType}
          onChange={(e) => setActivityType(e.target.value)}
          className="sm:col-span-2 rounded-xl border border-slate-700/80 bg-[#090b10] px-3 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
        >
          {ACTIVITY_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={busy}
          className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition-all disabled:opacity-50"
        >
          <Play className="w-4 h-4 fill-current" />
          Start
        </button>
      </div>

      {formError && <p className="text-xs text-rose-400">{formError}</p>}
    </form>
  );
}
