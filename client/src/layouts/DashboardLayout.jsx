import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  PieChart,
  BarChart3,
  ShieldAlert,
  Target,
  Settings,
  LogOut,
  Menu,
  X,
  Hourglass,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTimer } from '../context/TimerContext';
import { formatStopwatch } from '../utils/formatters';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/tracker', label: 'Activity & Timer', icon: Clock },
  { to: '/breakdown', label: '24h Breakdown', icon: PieChart },
  { to: '/analytics', label: 'Time Analytics', icon: BarChart3 },
  { to: '/time-thief', label: 'Time Thief Detector', icon: ShieldAlert },
  { to: '/goals', label: 'Goals & Streaks', icon: Target },
  { to: '/settings', label: 'Profile & Settings', icon: Settings },
];

export default function DashboardLayout() {
  const { user, profile, signOut } = useAuth();
  const { activeTimer, elapsedSeconds } = useTimer();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email || 'User';

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 py-3 mb-6">
          <NavLink to="/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/25">
              <Hourglass className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">TimeThief</span>
              <p className="text-[10px] uppercase tracking-widest text-violet-400">
                24h Intelligence
              </p>
            </div>
          </NavLink>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-violet-600/20 text-violet-300 border border-violet-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-3 pt-4 border-t border-slate-800/80">
        {activeTimer && (
          <NavLink
            to="/tracker"
            onClick={() => setMobileOpen(false)}
            className="block rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 hover:bg-violet-500/15 transition-colors"
          >
            <div className="flex items-center justify-between text-xs text-violet-300 mb-1">
              <span className="flex items-center gap-1.5 font-medium">
                <span
                  className={`w-2 h-2 rounded-full ${
                    activeTimer.status === 'running'
                      ? 'bg-emerald-400 animate-pulse'
                      : 'bg-amber-400'
                  }`}
                />
                {activeTimer.status === 'running' ? 'Tracking' : 'Paused'}
              </span>
              <span className="font-mono font-semibold tabular-nums">
                {formatStopwatch(elapsedSeconds)}
              </span>
            </div>
            <p className="text-xs text-slate-200 truncate">{activeTimer.activity_title}</p>
          </NavLink>
        )}

        <div className="flex items-center justify-between gap-2 px-2 py-1.5">
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{displayName}</p>
            <p className="text-xs text-slate-400 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            title="Logout"
            className="p-2 rounded-xl text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090b10] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-800/80 bg-[#0d1018] sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-xs bg-[#0d1018] border-r border-slate-800 h-full">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#0d1018]/95 backdrop-blur-md px-4 py-3">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileOpen(true)}
              className="p-2 rounded-lg text-slate-300 hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-bold text-white">TimeThief</span>
          </div>
          {activeTimer && (
            <NavLink
              to="/tracker"
              className="font-mono text-xs px-2.5 py-1 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30 tabular-nums"
            >
              {formatStopwatch(elapsedSeconds)}
            </NavLink>
          )}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
