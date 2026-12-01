export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'violet',
  badge,
}) {
  const accentStyles = {
    violet: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    rose: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    sky: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
    slate: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
  };

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-[#10131e]/90 p-5 hover:border-violet-500/30 transition-all duration-200 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-white tabular-nums">{value}</p>
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl border ${accentStyles[accent] || accentStyles.violet}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {(subtitle || badge) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-400">
          <span>{subtitle}</span>
          {badge && (
            <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-medium">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
