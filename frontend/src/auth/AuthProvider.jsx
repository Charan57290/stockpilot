import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { login as loginRequest } from '../api/authApi';
import { SESSION_STORAGE_KEY } from '../api/client';

const AuthContext = createContext(null);

function readSession() {
  try {
    const session = JSON.parse(window.sessionStorage.getItem(SESSION_STORAGE_KEY) || 'null');
    if (typeof session?.token === 'string' && session.user?.role) return session;
  } catch {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }
  return null;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  const logout = useCallback(() => {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    setSession(null);
  }, []);

  useEffect(() => {
    window.addEventListener('stockpilot:unauthorized', logout);
    return () => window.removeEventListener('stockpilot:unauthorized', logout);
  }, [logout]);

  const login = useCallback(async (credentials) => {
    const result = await loginRequest(credentials);
    const nextSession = { token: result.token, user: result.user };
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    return result.user;
  }, []);

  const value = useMemo(() => ({
    login,
    logout,
    session,
    user: session?.user ?? null,
    isAuthenticated: Boolean(session?.token),
  }), [login, logout, session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
