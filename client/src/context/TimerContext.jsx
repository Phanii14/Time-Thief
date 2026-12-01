import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/apiClient';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const TimerContext = createContext(null);

function computeLiveElapsed(timer) {
  if (!timer) return 0;
  const base = Number(timer.accumulated_seconds) || 0;
  if (timer.status === 'running' && timer.last_resumed_at) {
    const resumedMs = new Date(timer.last_resumed_at).getTime();
    return base + Math.max(0, Math.floor((Date.now() - resumedMs) / 1000));
  }
  return base;
}

export function TimerProvider({ children }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [activeTimer, setActiveTimer] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [busy, setBusy] = useState(false);

  const fetchActiveTimer = useCallback(async () => {
    if (!user) {
      setActiveTimer(null);
      setElapsedSeconds(0);
      return;
    }
    try {
      const data = await api.getActiveTimer();
      setActiveTimer(data.timer);
      setElapsedSeconds(computeLiveElapsed(data.timer));
    } catch {
      // Ignore transient network errors during background sync
    }
  }, [user]);

  // Restore active timer from Supabase DB on login or page reload
  useEffect(() => {
    fetchActiveTimer();
  }, [fetchActiveTimer]);

  // Real-time 1-second stopwatch tick while running
  useEffect(() => {
    if (!activeTimer) {
      setElapsedSeconds(0);
      return;
    }
    setElapsedSeconds(computeLiveElapsed(activeTimer));
    if (activeTimer.status !== 'running') return;

    const intervalId = setInterval(() => {
      setElapsedSeconds(computeLiveElapsed(activeTimer));
    }, 1000);

    return () => clearInterval(intervalId);
  }, [activeTimer]);

  const startTimer = async ({ activity_title, category, activity_type }) => {
    setBusy(true);
    try {
      const data = await api.startTimer({ activity_title, category, activity_type });
      setActiveTimer(data.timer);
      setElapsedSeconds(0);
      showToast(`Timer started for "${activity_title}"`, 'success');
      return data.timer;
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    } finally {
      setBusy(false);
    }
  };

  const pauseTimer = async () => {
    setBusy(true);
    try {
      const data = await api.pauseTimer();
      setActiveTimer(data.timer);
      setElapsedSeconds(computeLiveElapsed(data.timer));
      showToast('Timer paused', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const resumeTimer = async () => {
    setBusy(true);
    try {
      const data = await api.resumeTimer();
      setActiveTimer(data.timer);
      setElapsedSeconds(computeLiveElapsed(data.timer));
      showToast('Timer resumed', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const stopTimer = async () => {
    setBusy(true);
    try {
      const data = await api.stopTimer();
      setActiveTimer(null);
      setElapsedSeconds(0);
      if (data.warning) {
        showToast(data.warning, 'info');
      } else {
        showToast('Session stopped and saved to your activity log!', 'success');
      }
      return data;
    } catch (err) {
      showToast(err.message, 'error');
      throw err;
    } finally {
      setBusy(false);
    }
  };

  const cancelTimer = async () => {
    setBusy(true);
    try {
      await api.cancelTimer();
      setActiveTimer(null);
      setElapsedSeconds(0);
      showToast('Active timer discarded', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <TimerContext.Provider
      value={{
        activeTimer,
        elapsedSeconds,
        busy,
        startTimer,
        pauseTimer,
        resumeTimer,
        stopTimer,
        cancelTimer,
        refreshTimer: fetchActiveTimer,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used within TimerProvider');
  return ctx;
}
