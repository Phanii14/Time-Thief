import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, LogOut, Save, Palette } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { COMMON_TIMEZONES } from '../utils/constants';

export default function SettingsPage() {
  const { user, profile, updateProfile, updatePassword, signOut } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [dailyTargetHours, setDailyTargetHours] = useState('8');
  const [themePreference, setThemePreference] = useState('dark');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setTimezone(profile.timezone || 'UTC');
      setDailyTargetHours(String(profile.daily_target_hours ?? 8));
      setThemePreference(profile.theme_preference || 'dark');
    } else if (user) {
      setFullName(user.user_metadata?.full_name || '');
      setTimezone(user.user_metadata?.timezone || 'UTC');
    }
  }, [profile, user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({
        full_name: fullName.trim(),
        timezone,
        daily_target_hours: Number(dailyTargetHours),
        theme_preference: themePreference,
      });
      showToast('Profile settings saved!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }

    setSavingPassword(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Profile & Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Manage your timezone, daily productive hour target, appearance, and security.
        </p>
      </div>

      {/* Profile Preferences */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800">
          <User className="w-5 h-5 text-violet-400" />
          <h2 className="text-base font-semibold text-white">Account & Preferences</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full rounded-xl border border-slate-800 bg-[#090b10]/60 px-3.5 py-2.5 text-sm text-slate-400 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Preferred Timezone
            </label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            >
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Daily Productive Target (hours)
            </label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="24"
              value={dailyTargetHours}
              onChange={(e) => setDailyTargetHours(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-2">
            <Palette className="w-3.5 h-3.5 text-violet-400" />
            Interface Theme
          </label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'dark', label: 'Charcoal Dark' },
              { id: 'midnight', label: 'Deep Midnight' },
              { id: 'violet', label: 'Violet Glow' },
            ].map((theme) => (
              <button
                key={theme.id}
                type="button"
                onClick={() => setThemePreference(theme.id)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-all ${
                  themePreference === theme.id
                    ? 'border-violet-500 bg-violet-600/20 text-violet-200'
                    : 'border-slate-800 bg-[#090b10] text-slate-400 hover:text-white'
                }`}
              >
                {theme.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Password Change */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl border border-slate-800/80 bg-[#10131e]/95 p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800">
          <Lock className="w-5 h-5 text-violet-400" />
          <h2 className="text-base font-semibold text-white">Change Password</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              className="w-full rounded-xl border border-slate-700 bg-[#090b10] px-3.5 py-2.5 text-sm text-white focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPassword}
            className="px-5 py-2.5 rounded-xl border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-sm font-medium text-white transition-colors disabled:opacity-50"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>

      {/* Logout */}
      <div className="rounded-2xl border border-rose-500/20 bg-[#141018] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-white">Sign Out</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            End your current TimeThief session on this browser.
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 px-5 py-2.5 text-sm font-semibold text-rose-200 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );
}
