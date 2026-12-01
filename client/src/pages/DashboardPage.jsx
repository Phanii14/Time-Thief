import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Zap,
  AlertTriangle,
  Coffee,
  Hourglass,
  Gauge,
  Plus,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../services/apiClient';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import LiveTimerWidget from '../components/LiveTimerWidget';
import ActivityModal from '../components/ActivityModal';
import ChartTooltip from '../components/ChartTooltip';
import { CATEGORY_META } from '../utils/constants';
import { formatDurationHuman, formatTimeOnly } from '../utils/formatters';

export default function DashboardPage() {
  const { showToast } = useToast();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const data = await api.getDashboard({ timezone: tz });
      setDashboard(data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSaveActivity = async (payload) => {
    await api.createActivity(payload);
    showToast('Activity logged!', 'success');
    await loadDashboard();
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-56 bg-slate-800 rounded-lg" />
        <div className="h-28 bg-slate-800/60 rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-28 bg-slate-800/60 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const today = dashboard?.today || {
    totalTrackedHours: 0,
    productiveHours: 0,
    unproductiveHours: 0,
    personalAndLeisureHours: 0,
    unallocatedHours: 24,
    productivityPercentage: 0,
    targetCompletionPercentage: 0,
    dailyTargetHours: 8,
    categoryDistribution: [],
    timeline: [],
  };

  const weeklySeries = dashboard?.weeklySeries || [];
  const recentActivities = dashboard?.recentActivities || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Daily Command Center
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time breakdown of your 24 hours for {today.date || 'today'} ({today.timezone})
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          Log Activity
        </button>
      </div>

      {/* Live Stopwatch Card */}
      <LiveTimerWidget onSessionSaved={loadDashboard} />

      {/* 6 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          title="Total Tracked Today"
          value={`${today.totalTrackedHours}h`}
          subtitle="Non-overlapping recorded time"
          icon={Clock}
          accent="violet"
        />
        <StatCard
          title="Productive Hours"
          value={`${today.productiveHours}h`}
          subtitle={`Daily target: ${today.dailyTargetHours}h (${today.targetCompletionPercentage}%)`}
          icon={Zap}
          accent="emerald"
        />
        <StatCard
          title="Unproductive Hours"
          value={`${today.unproductiveHours}h`}
          subtitle="Social media, entertainment & leisure"
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          title="Personal & Leisure"
          value={`${today.personalAndLeisureHours}h`}
          subtitle="Sleep, meals, travel & downtime"
          icon={Coffee}
          accent="sky"
        />
        <StatCard
          title="Remaining Unallocated"
          value={`${today.unallocatedHours}h`}
          subtitle="Out of 24.0 hours today"
          icon={Hourglass}
          accent="slate"
        />
        <StatCard
          title="Daily Productivity"
          value={`${today.productivityPercentage}%`}
          subtitle="Share of tracked time marked productive"
          icon={Gauge}
          accent="amber"
        />
      </div>

      {/* Charts Row: Weekly Productivity + Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Weekly Productivity Trend</h2>
              <p className="text-xs text-slate-400">Productive vs leisure & personal hours (last 7 days)</p>
            </div>
            <Link
              to="/analytics"
              className="text-xs text-violet-400 hover:text-violet-300 inline-flex items-center gap-1"
            >
              Full Analytics <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2436" vertical={false} />
                <XAxis dataKey="weekday" stroke="#64748b" fontSize={12} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} unit="h" />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(139,92,246,0.08)' }} />
                <Bar
                  dataKey="productiveHours"
                  name="Productive"
                  stackId="a"
                  fill="#8b5cf6"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="personalHours"
                  name="Personal"
                  stackId="a"
                  fill="#38bdf8"
                />
                <Bar
                  dataKey="leisureHours"
                  name="Leisure"
                  stackId="a"
                  fill="#f43f5e"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Category Distribution</h2>
              <p className="text-xs text-slate-400">Today&apos;s tracked categories</p>
            </div>
            <Link to="/breakdown" className="text-xs text-violet-400 hover:text-violet-300">
              24h View
            </Link>
          </div>

          {today.categoryDistribution.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-slate-500 text-sm">
              <p>No activities tracked yet today.</p>
              <button
                onClick={() => setModalOpen(true)}
                className="mt-3 text-violet-400 hover:text-violet-300 text-xs font-medium"
              >
                + Log your first activity
              </button>
            </div>
          ) : (
            <>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={today.categoryDistribution}
                      dataKey="hours"
                      nameKey="category"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {today.categoryDistribution.map((entry) => (
                        <Cell
                          key={entry.category}
                          fill={CATEGORY_META[entry.category]?.color || '#64748b'}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 space-y-2 max-h-36 overflow-y-auto pr-1">
                {today.categoryDistribution.map((item) => (
                  <div
                    key={item.category}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-2 text-slate-300">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{
                          backgroundColor: CATEGORY_META[item.category]?.color || '#64748b',
                        }}
                      />
                      {item.category}
                    </span>
                    <span className="font-mono text-slate-200 tabular-nums">
                      {item.hours}h ({item.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Row: Today's Timeline + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Activity Timeline */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Today&apos;s Activity Timeline</h2>
            <span className="text-xs text-slate-400">{today.timeline.length} blocks</span>
          </div>

          {today.timeline.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Your timeline will appear here as soon as you log or finish an activity today.
            </p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {today.timeline.map((item) => {
                const meta = CATEGORY_META[item.category] || CATEGORY_META.Other;
                return (
                  <div
                    key={`${item.id}-${item.start_time}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-800/70 bg-[#0b0e16] px-3.5 py-2.5"
                  >
                    <div className="font-mono text-xs text-slate-400 w-24 shrink-0 tabular-nums">
                      {item.startLabel} - {item.endLabel}
                    </div>
                    <div
                      className="w-1 h-8 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">{item.title}</p>
                      <p className="text-xs text-slate-400">{item.category}</p>
                    </div>
                    <span className="font-mono text-xs font-medium text-slate-300 tabular-nums">
                      {formatDurationHuman(item.duration_seconds)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Activities */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Recent Activities</h2>
            <Link
              to="/tracker"
              className="text-xs text-violet-400 hover:text-violet-300 inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentActivities.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No activities recorded in the last 7 days.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentActivities.map((act) => {
                const meta = CATEGORY_META[act.category] || CATEGORY_META.Other;
                return (
                  <div
                    key={act.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/70 bg-[#0b0e16] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{act.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] border ${meta.badge}`}>
                          {act.category}
                        </span>
                        <span className="text-xs text-slate-500">
                          {formatTimeOnly(act.start_time)} – {formatTimeOnly(act.end_time)}
                        </span>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-violet-300 shrink-0 tabular-nums">
                      {formatDurationHuman(act.duration_seconds)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ActivityModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveActivity}
      />
    </div>
  );
}
