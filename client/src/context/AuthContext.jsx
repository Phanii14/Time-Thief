import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, clearAuthToken, getAuthToken, setAuthToken } from '../services/apiClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const loadProfile = useCallback(async () => {
    try {
      const data = await api.getProfile();
      setProfile(data.profile);
      if (data.profile?.theme_preference) {
        document.documentElement.setAttribute('data-theme', data.profile.theme_preference);
      }
    } catch (error) {
      if (error.status === 401) {
        clearAuthToken();
        setSession(null);
        setUser(null);
        setProfile(null);
      } else {
        setAuthError(error.message);
      }
    }
  }, []);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    api
      .getCurrentUser()
      .then(({ user: currentUser }) => {
        if (!active) return;
        setSession({ access_token: token });
        setUser(currentUser);
        return loadProfile();
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401) {
          clearAuthToken();
          setSession(null);
          setUser(null);
        } else {
          setAuthError(error.message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadProfile]);

  const signUp = async ({ email, password, fullName, timezone }) => {
    const data = await api.register({ email, password, fullName, timezone });
    setAuthToken(data.session.access_token);
    setSession(data.session);
    setUser(data.user);
    setAuthError('');
    await loadProfile();
    return data;
  };

  const signIn = async ({ email, password }) => {
    const data = await api.login({ email, password });
    setAuthToken(data.session.access_token);
    setSession(data.session);
    setUser(data.user);
    setAuthError('');
    await loadProfile();
    return data;
  };

  const signOut = async () => {
    clearAuthToken();
    setSession(null);
    setUser(null);
    setProfile(null);
    setAuthError('');
    document.documentElement.setAttribute('data-theme', 'dark');
  };

  const updatePassword = async (newPassword) => {
    await api.updatePassword(newPassword);
  };

  const updateProfile = async (payload) => {
    const data = await api.updateProfile(payload);
    setProfile(data.profile);
    if (data.profile?.theme_preference) {
      document.documentElement.setAttribute('data-theme', data.profile.theme_preference);
    }
    return data.profile;
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        authError,
        signIn,
        signUp,
        signOut,
        updatePassword,
        updateProfile,
        refreshProfile: loadProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
