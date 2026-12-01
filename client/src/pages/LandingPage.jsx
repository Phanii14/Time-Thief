import { Link } from 'react-router-dom';
import {
  Hourglass,
  ArrowRight,
  Clock,
  PieChart,
  ShieldAlert,
  Target,
  CheckCircle2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#090b10] text-slate-100 flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#090b10]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/25">
              <Hourglass className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">TimeThief</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#preview" className="hover:text-white transition-colors">
              Preview
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-4 py-2 text-sm font-semibold text-white transition-all"
              >
                Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition-all"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[780px] h-[380px] rounded-full bg-violet-600/15 blur-[130px]" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 text-xs font-medium text-violet-300 mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            Your 24 hours. Where did they go?
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
            Your Day Is Disappearing.{' '}
            <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-indigo-400 bg-clip-text text-transparent">
              Find Out Where.
            </span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Track your time, discover your habits and take control of your 24 hours.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-7 py-3.5 text-base font-semibold text-white shadow-xl shadow-violet-600/25 transition-all"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-[#10131e] hover:bg-slate-800/80 px-7 py-3.5 text-base font-medium text-slate-200 transition-all"
            >
              Login
            </Link>
          </div>
        </div>
      </section>

      {/* Product Dashboard Preview */}
      <section id="preview" className="pb-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto rounded-3xl border border-slate-800/90 bg-gradient-to-b from-[#131726] to-[#0d1019] p-4 sm:p-8 shadow-2xl shadow-violet-950/30">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-rose-500/70" />
              <span className="w-3 h-3 rounded-full bg-amber-500/70" />
              <span className="w-3 h-3 rounded-full bg-emerald-500/70" />
              <span className="ml-3 text-xs font-mono text-slate-400">
                app.timethief.io/dashboard
              </span>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/25">
              Live 24h Intelligence Preview
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Tracked Today', val: '15.5h', sub: '8.5h unallocated', tone: 'text-white' },
              { label: 'Productive Hours', val: '7.2h', sub: '90% of daily target', tone: 'text-emerald-400' },
              { label: 'Time Thief Leaks', val: '2.4h', sub: 'Social & Entertainment', tone: 'text-rose-400' },
              { label: 'Productivity Score', val: '68%', sub: '+12% vs last week', tone: 'text-violet-400' },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-800/80 bg-[#0a0d14] p-4"
              >
                <p className="text-xs text-slate-400 uppercase tracking-wider">{card.label}</p>
                <p className={`mt-2 text-2xl font-bold font-mono ${card.tone}`}>{card.val}</p>
                <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 rounded-2xl border border-slate-800/80 bg-[#0a0d14] p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-white">24-Hour Day Reconciliation</h3>
                <span className="text-xs text-slate-400">00:00 — 24:00</span>
              </div>
              <div className="h-8 rounded-xl overflow-hidden flex border border-slate-800">
                <div className="bg-indigo-500/80 h-full" style={{ width: '31%' }} title="Sleep (7.5h)" />
                <div className="bg-slate-800 h-full" style={{ width: '6%' }} title="Untracked" />
                <div className="bg-violet-600 h-full" style={{ width: '25%' }} title="Work & Study (6h)" />
                <div className="bg-rose-500/85 h-full" style={{ width: '10%' }} title="Social Media (2.4h)" />
                <div className="bg-emerald-500/85 h-full" style={{ width: '5%' }} title="Exercise (1.2h)" />
                <div className="bg-slate-800/90 h-full" style={{ width: '23%' }} title="Untracked" />
              </div>
              <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Sleep
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-violet-500" /> Work & Studying
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Exercise
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Social Media
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-700" /> Untracked Time
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-rose-500/25 bg-gradient-to-br from-[#19111c] to-[#0f111a] p-5">
              <div className="flex items-center gap-2 text-rose-300 text-xs font-semibold uppercase tracking-wider mb-3">
                <ShieldAlert className="w-4 h-4" />
                Time Thief Detector
              </div>
              <ul className="space-y-3 text-xs text-slate-300">
                <li className="flex items-start gap-2">
                  <TrendingUp className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  You spent 14 hours on social media this week.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  Your most productive day was Tuesday.
                </li>
                <li className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  Peak distraction window: 21:00 – 23:00.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Overview */}
      <section id="features" className="py-20 border-t border-slate-800/70 bg-[#0b0e16]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl font-bold text-white">
              Everything You Need to Reclaim Lost Hours
            </h2>
            <p className="mt-3 text-slate-400">
              Built for honest self-audits — real calculations, zero guesswork, full 24-hour
              accountability.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Clock,
                title: 'Live Stopwatch & Log',
                desc: 'Start, pause, resume, and auto-save sessions with reload-safe PostgreSQL persistence.',
              },
              {
                icon: PieChart,
                title: '24-Hour Reconciliation',
                desc: 'See every tracked activity alongside untracked gaps so your day always sums to 24 hours.',
              },
              {
                icon: ShieldAlert,
                title: 'Time Thief Detector',
                desc: 'Uncover week-over-week leaks, peak distraction hours, and productivity drops automatically.',
              },
              {
                icon: Target,
                title: 'Goals & Daily Streaks',
                desc: 'Set study targets or social media caps and track real completion streaks over time.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-800/80 bg-[#10131e] p-6 hover:border-violet-500/40 transition-all"
              >
                <div className="w-11 h-11 rounded-xl bg-violet-500/15 border border-violet-500/25 text-violet-400 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 border-t border-slate-800/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl font-bold text-center text-white mb-12">How TimeThief Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Capture Your Day',
                desc: 'Use the live timer while you work or log past blocks in seconds with overlap protection.',
              },
              {
                step: '02',
                title: 'Audit the 24 Hours',
                desc: 'Compare productive focus, personal recovery, leisure leaks, and unallocated hours.',
              },
              {
                step: '03',
                title: 'Catch the Time Thieves',
                desc: 'Review data-backed weekly reports and stick to daily goals with streak tracking.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-800/80 bg-[#10131e]/80 p-6"
              >
                <span className="font-mono text-sm font-bold text-violet-400">{item.step}</span>
                <h3 className="mt-3 text-lg font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-800/80 bg-[#080a0f] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-2 text-slate-300 font-medium">
            <Hourglass className="w-4 h-4 text-violet-400" />
            TimeThief — Personal Time Intelligence Platform
          </div>
          <p>Your 24 hours. Where did they go?</p>
        </div>
      </footer>
    </div>
  );
}
