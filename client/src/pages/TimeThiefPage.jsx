import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Award,
  Clock,
  Info,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { api } from '../services/apiClient';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import ChartTooltip from '../components/ChartTooltip';

export default function TimeThiefPage() {
  const { showToast } = useToast();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const data = await api.getTimeThiefReport({ timezone: tz });
      setReport(data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  if (loading || !report) {
    return <div className="h-96 rounded-2xl border border-slate-800 bg-[#10131e] animate-pulse" />;
  }

  const severityStyles = {
    high: 'border-rose-500/35 bg-rose-500/10 text-rose-200',
    medium: 'border-amber-500/35 bg-amber-500/10 text-amber-200',
    positive: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200',
    info: 'border-sky-500/35 bg-sky-500/10 text-sky-200',
  };

  const severityIcon = {
    high: ShieldAlert,
    medium: TrendingDown,
    positive: Award,
    info: Info,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-400 mb-1">
            <ShieldAlert className="w-4 h-4" />
            Personalized Weekly Audit
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            The Time Thief Detector
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Patterns calculated strictly from your recorded activities ({report.period.thisWeekStart}{' '}
            to {report.period.thisWeekEnd}).
          </p>
        </div>

        <Link
          to="/tracker"
          className="inline-flex items-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
          Track Activity
        </Link>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Tracked This Week"
          value={`${report.summary.thisWeekHours}h`}
          subtitle={`Last week: ${report.summary.lastWeekHours}h`}
          icon={Clock}
          accent="violet"
        />
        <StatCard
          title="Productive Hours"
          value={`${report.summary.productiveHours}h`}
          subtitle="Studying, work & exercise"
          icon={TrendingUp}
          accent="emerald"
        />
        <StatCard
          title="Social & Entertainment"
          value={`${report.summary.leisureAndUnproductiveHours}h`}
          subtitle="Primary Time Thief categories"
          icon={ShieldAlert}
          accent="rose"
        />
        <StatCard
          title="Avg Daily Untracked"
          value={`${report.summary.averageDailyUntrackedHours}h`}
          subtitle="Unaccounted hours per day"
          icon={Info}
          accent="slate"
        />
      </div>

      {/* Personalized Insights List */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Detected Patterns & Insights</h2>

        {!report.hasEnoughData || report.insights.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 bg-[#0a0d14] p-8 text-center space-y-3">
            <ShieldAlert className="w-8 h-8 text-slate-500 mx-auto" />
            <h3 className="text-base font-medium text-white">
              No Recorded Data for This Week Yet
            </h3>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              TimeThief never fabricates insights. Log a few activities or run the live timer to
              generate real week-over-week comparisons and distraction patterns.
            </p>
            <Link
              to="/tracker"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-400 hover:text-violet-300"
            >
              Go to Activity Tracker →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {report.insights.map((insight) => {
              const Icon = severityIcon[insight.severity] || Info;
              return (
                <div
                  key={insight.id}
                  className={`rounded-2xl border p-4 flex items-start gap-3.5 ${
                    severityStyles[insight.severity] || severityStyles.info
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-semibold">{insight.title}</h3>
                    <p className="mt-1 text-sm opacity-90 leading-relaxed">{insight.message}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Week-over-Week Comparison Chart */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-white">
            This Week vs Last Week by Category
          </h2>
          <p className="text-xs text-slate-400">
            Actual recorded hours comparing the last 7 days against the prior 7 days
          </p>
        </div>

        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={report.weeklyComparison}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2436" vertical={false} />
              <XAxis dataKey="category" stroke="#64748b" fontSize={12} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={12} tickLine={false} unit="h" />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="thisWeekHours" name="This Week" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="lastWeekHours" name="Last Week" fill="#475569" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
