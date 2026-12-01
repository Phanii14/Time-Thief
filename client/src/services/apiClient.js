const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const AUTH_TOKEN_KEY = 'timethief_access_token';

export function getAuthToken() {
  return window.localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setAuthToken(token) {
  window.localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearAuthToken() {
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
}

/**
 * Sends an authenticated HTTP request to the Express backend.
 */
async function apiRequest(path, { method = 'GET', body, params } = {}) {
  const url = new URL(`${API_BASE_URL}${path}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const headers = {
    'Content-Type': 'application/json',
  };
  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url.toString(), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error || `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}

export const api = {
  // Authentication
  register: (body) => apiRequest('/auth/register', { method: 'POST', body }),
  login: (body) => apiRequest('/auth/login', { method: 'POST', body }),
  getCurrentUser: () => apiRequest('/auth/me'),
  updatePassword: (password) =>
    apiRequest('/auth/password', { method: 'PUT', body: { password } }),

  // Activities
  getActivities: (params) => apiRequest('/activities', { params }),
  createActivity: (body) => apiRequest('/activities', { method: 'POST', body }),
  updateActivity: (id, body) => apiRequest(`/activities/${id}`, { method: 'PUT', body }),
  deleteActivity: (id) => apiRequest(`/activities/${id}`, { method: 'DELETE' }),

  // Live Timers
  getActiveTimer: () => apiRequest('/timers/active'),
  getRecentTimers: () => apiRequest('/timers/recent'),
  startTimer: (body) => apiRequest('/timers/start', { method: 'POST', body }),
  pauseTimer: () => apiRequest('/timers/pause', { method: 'POST' }),
  resumeTimer: () => apiRequest('/timers/resume', { method: 'POST' }),
  stopTimer: () => apiRequest('/timers/stop', { method: 'POST' }),
  cancelTimer: () => apiRequest('/timers/cancel', { method: 'POST' }),

  // Goals
  getGoals: (params) => apiRequest('/goals', { params }),
  createGoal: (body) => apiRequest('/goals', { method: 'POST', body }),
  updateGoal: (id, body) => apiRequest(`/goals/${id}`, { method: 'PUT', body }),
  deleteGoal: (id) => apiRequest(`/goals/${id}`, { method: 'DELETE' }),

  // Analytics & Time Thief Detector
  getDashboard: (params) => apiRequest('/analytics/dashboard', { params }),
  get24hBreakdown: (params) => apiRequest('/analytics/breakdown-24h', { params }),
  getAnalyticsSummary: (params) => apiRequest('/analytics/summary', { params }),
  getTimeThiefReport: (params) => apiRequest('/analytics/time-thief', { params }),

  // Profile
  getProfile: () => apiRequest('/profile'),
  updateProfile: (body) => apiRequest('/profile', { method: 'PUT', body }),
};
