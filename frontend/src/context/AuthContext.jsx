import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setOnUnauthorized, TOKEN_KEY } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));
  const [authNotice, setAuthNotice] = useState('');

  const logout = useCallback((notice = '') => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setAuthNotice(typeof notice === 'string' ? notice : '');
  }, []);

  useEffect(() => {
    setOnUnauthorized((message) => {
      logout(message || 'Your session expired. Please log in again.');
    });
    return () => setOnUnauthorized(null);
  }, [logout]);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      const savedToken = localStorage.getItem(TOKEN_KEY);
      if (!savedToken) {
        if (active) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      try {
        const data = await apiRequest('/auth/me');
        if (active) {
          setUser(data.user);
          setToken(savedToken);
        }
      } catch {
        // 401 is handled by onUnauthorized -> logout
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      skipAuthLogout: true,
    });
    localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    setAuthNotice('');
    return data.user;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
      skipAuthLogout: true,
    });
    localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
    setAuthNotice('');
    return data.user;
  }, []);

  const clearNotice = useCallback(() => setAuthNotice(''), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        authNotice,
        clearNotice,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
