import { useCallback, useEffect, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Calendar, CheckCircle2, Info } from 'lucide-react';
import { api } from '../services/apiClient';
import { useToast } from '../context/ToastContext';
import ChartTooltip from '../components/ChartTooltip';
import { formatDurationHuman, getTodayInputDate } from '../utils/formatters';

const BUCKET_COLORS = {
  Sleep: '#6366f1',
  'Studying & Work': '#8b5cf6',
  Exercise: '#10b981',
  Entertainment: '#f59e0b',
  'Social Media': '#f43f5e',
  'Other Activities': '#38bdf8',
  'Untracked Time': '#334155',
};

export default function Breakdown24hPage() {
  const { showToast } = useToast();
  const [selectedDate, setSelectedDate] = useState(getTodayInputDate());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hoveredBlock, setHoveredBlock] = useState(null);

  const loadBreakdown = useCallback(async () => {
    setLoading(true);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const res = await api.get24hBreakdown({ date: selectedDate, timezone: tz });
      setData(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, showToast]);

  useEffect(() => {
    loadBreakdown();
  }, [loadBreakdown]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            The 24-Hour Breakdown
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Every single hour accounted for — tracked activities and untracked gaps always
            reconcile to 24.00 hours.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400" />
          <input
            type="date"
            value={selectedDate}
            max={getTodayInputDate()}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-slate-700 bg-[#10131e] px-3.5 py-2 text-sm text-white focus:border-violet-500 focus:outline-none"
          />
        </div>
      </div>

      {loading || !data ? (
        <div className="h-96 rounded-2xl border border-slate-800 bg-[#10131e] animate-pulse" />
      ) : (
        <>
          {/* Reconciliation Summary Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-800/80 bg-[#10131e] p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Tracked Time</p>
              <p className="mt-1.5 text-2xl font-bold font-mono text-violet-400 tabular-nums">
                {data.trackedHours}h
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800/80 bg-[#10131e] p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400">Untracked Time</p>
              <p className="mt-1.5 text-2xl font-bold font-mono text-slate-300 tabular-nums">
                {data.untrackedHours}h
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-500/25 bg-[#10131e] p-5">
              <p className="text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Total Reconciled Day
              </p>
              <p className="mt-1.5 text-2xl font-bold font-mono text-emerald-400 tabular-nums">
                {data.totalReconciledHours}h / 24h
              </p>
            </div>
          </div>

          {/* 24-Hour Continuous Visual Timeline */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white">24-Hour Continuous Timeline</h2>
                <p className="text-xs text-slate-400">
                  Hover or tap any block to inspect tracked sessions and untracked gaps
                </p>
              </div>
              {hoveredBlock && (
                <div className="text-xs px-3 py-1.5 rounded-xl bg-slate-800/90 border border-slate-700 text-slate-200">
                  <span className="font-semibold text-white">{hoveredBlock.title}</span>{' '}
                  <span className="text-slate-400">
                    ({hoveredBlock.startLabel} – {hoveredBlock.endLabel} •{' '}
                    {formatDurationHuman(hoveredBlock.durationSeconds)})
                  </span>
                </div>
              )}
            </div>

            <div className="relative h-12 w-full rounded-xl overflow-hidden border border-slate-800 bg-[#090b10] flex">
              {data.timelineBlocks.map((block, index) => (
                <div
                  key={`${block.startMs}-${index}`}
                  onMouseEnter={() => setHoveredBlock(block)}
                  onClick={() => setHoveredBlock(block)}
                  style={{
                    width: `${Math.max(block.widthPercent, 0.4)}%`,
                    backgroundColor:
                      block.type === 'untracked'
                        ? '#1e2536'
                        : BUCKET_COLORS[block.bucket] || '#64748b',
                  }}
                  className={`h-full transition-opacity cursor-pointer border-r border-[#090b10]/50 last:border-r-0 ${
                    block.type === 'untracked' ? 'opacity-65 hover:opacity-85' : 'hover:opacity-90'
                  }`}
                  title={`${block.title}: ${block.startLabel} - ${block.endLabel}`}
                />
              ))}
            </div>

            <div className="flex justify-between text-[11px] font-mono text-slate-500">
              <span>00:00</span>
              <span>04:00</span>
              <span>08:00</span>
              <span>12:00</span>
              <span>16:00</span>
              <span>20:00</span>
              <span>24:00</span>
            </div>
          </div>

          {/* Donut Chart + Category Reconciliation Table */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5">
              <h2 className="text-base font-semibold text-white mb-1">24-Hour Donut Chart</h2>
              <p className="text-xs text-slate-400 mb-4">
                Proportional distribution across all 7 buckets
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.breakdown}
                      dataKey="hours"
                      nameKey="name"
                      innerRadius={70}
                      outerRadius={110}
                      paddingAngle={2}
                    >
                      {data.breakdown.map((item) => (
                        <Cell key={item.name} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-5">
              <h2 className="text-base font-semibold text-white mb-4">Reconciliation Table</h2>
              <div className="space-y-3">
                {data.breakdown.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/70 bg-[#0b0e16] px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-sm font-medium text-slate-200">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                      <span className="text-slate-400">{item.percentage}%</span>
                      <span className="font-semibold text-white w-14 text-right">
                        {item.hours}h
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
                <Info className="w-4 h-4 text-violet-400 shrink-0" />
                <span>Overlapping intervals are automatically merged and never double-counted.</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
