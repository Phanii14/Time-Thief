import { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BarChart3, Clock, Trophy, Flame, Trash2 } from 'lucide-react';
import { api } from '../services/apiClient';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import ChartTooltip from '../components/ChartTooltip';
import { CATEGORIES, CATEGORY_META } from '../utils/constants';
import { getTodayInputDate } from '../utils/formatters';

export default function AnalyticsPage() {
  const { showToast } = useToast();
  const [range, setRange] = useState('7d');
  const [startDate, setStartDate] = useState(getTodayInputDate());
  const [endDate, setEndDate] = useState(getTodayInputDate());
  const [wasteCategories, setWasteCategories] = useState(['Social Media', 'Entertainment']);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    if (range === 'custom' && (!startDate || !endDate || startDate > endDate)) {
      return;
    }
    setLoading(true);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const data = await api.getAnalyticsSummary({
        range,
        startDate: range === 'custom' ? startDate : undefined,
        endDate: range === 'custom' ? endDate : undefined,
        wasteCategories: wasteCategories.join(','),
        timezone: tz,
      });
      setAnalytics(data.analytics);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate, wasteCategories, showToast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const toggleWasteCategory = (cat) => {
    setWasteCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Time Analytics
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Explore daily distribution, weekly comparisons, monthly trends, and wasted hours.
          </p>
        </div>

        {/* Date Filter Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'today', label: 'Today' },
            { id: '7d', label: 'Last 7 Days' },
            { id: '30d', label: 'Last 30 Days' },
            { id: 'custom', label: 'Custom Range' },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setRange(opt.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                range === opt.id
                  ? 'bg-violet-600/25 border-violet-500/50 text-violet-200'
                  : 'bg-[#10131e] border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {range === 'custom' && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-[#10131e] p-4">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span>From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#090b10] px-3 py-1.5 text-xs text-white"
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span>To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#090b10] px-3 py-1.5 text-xs text-white"
            />
          </div>
        </div>
      )}

      {/* Selected Waste Categories Filter */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#10131e] p-4">
        <p className="text-xs font-medium text-slate-400 mb-2.5">
          Measure &quot;Time Wasted&quot; on selected categories:
        </p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = wasteCategories.includes(cat);
            return (
              <button
                key={cat}
                onClick={() => toggleWasteCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                  active
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-200'
                    : 'bg-[#090b10] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {loading || !analytics ? (
        <div className="h-96 rounded-2xl border border-slate-800 bg-[#10131e] animate-pulse" />
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Avg Daily Tracked"
              value={`${analytics.averageDailyTrackedHours}h`}
              subtitle={`${analytics.totalTrackedHours}h total across ${analytics.dayCount} day(s)`}
              icon={Clock}
              accent="violet"
            />
            <StatCard
              title="Most-Used Category"
              value={analytics.mostUsedCategory ? analytics.mostUsedCategory.category : '—'}
              subtitle={
                analytics.mostUsedCategory
                  ? `${analytics.mostUsedCategory.hours}h (${analytics.mostUsedCategory.percentage}%)`
                  : 'No activities in range'
              }
              icon={Trophy}
              accent="emerald"
            />
            <StatCard
              title="Productive vs Leisure"
              value={`${analytics.productiveHours}h / ${analytics.leisureHours}h`}
              subtitle={`${analytics.productivityPercentage}% productive ratio`}
              icon={Flame}
              accent="sky"
            />
            <StatCard
              title="Time on Waste Selection"
              value={`${analytics.wasteHours}h`}
              subtitle={
                wasteCategories.length > 0 ? wasteCategories.join(', ') : 'No categories selected'
              }
              icon={Trash2}
              accent="rose"
            />
          </div>

          {/* Trend Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Productive vs Leisure Trends
                  </h2>
                  <p className="text-xs text-slate-400">
                    {analytics.startDate} to {analytics.endDate}
                  </p>
                </div>
                <BarChart3 className="w-4 h-4 text-violet-400" />
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.dailySeries}>
                    <defs>
                      <linearGradient id="prodGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="leisGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2436" vertical={false} />
                    <XAxis dataKey="label" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={11} tickLine={false} unit="h" />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area
                      type="monotone"
                      dataKey="productiveHours"
                      name="Productive"
                      stroke="#8b5cf6"
                      fillOpacity={1}
                      fill="url(#prodGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="leisureHours"
                      name="Leisure"
                      stroke="#f43f5e"
                      fillOpacity={1}
                      fill="url(#leisGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-white">
                  Daily Activity Comparison
                </h2>
                <p className="text-xs text-slate-400">
                  Total tracked hours vs selected waste categories
                </p>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.dailySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e2436" vertical={false} />
                    <XAxis dataKey="label" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={11} tickLine={false} unit="h" />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="totalHours" name="Total Tracked" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="wasteHours" name="Selected Waste" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Category Distribution */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5">
            <h2 className="text-base font-semibold text-white mb-4">
              Category Distribution Across Selected Period
            </h2>
            {analytics.categoryBreakdown.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No tracked activities found in this date range.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.categoryBreakdown}
                        dataKey="hours"
                        nameKey="category"
                        innerRadius={58}
                        outerRadius={92}
                        paddingAngle={2}
                      >
                        {analytics.categoryBreakdown.map((item) => (
                          <Cell
                            key={item.category}
                            fill={CATEGORY_META[item.category]?.color || '#64748b'}
                          />
                        ))}
                      </Pie>
                      <Tooltip content={<ChartTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2.5">
                  {analytics.categoryBreakdown.map((item) => (
                    <div key={item.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-200 font-medium">{item.category}</span>
                        <span className="font-mono text-slate-300 tabular-nums">
                          {item.hours}h ({item.percentage}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${item.percentage}%`,
                            backgroundColor: CATEGORY_META[item.category]?.color || '#64748b',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
