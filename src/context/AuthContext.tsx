import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { CurrentUser } from '@/types';
import { api, getStoredToken, setStoredToken } from '@/lib/api';

interface AuthContextType {
  user: CurrentUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, twoFactorCode?: string) => Promise<{ require2FA?: boolean; message?: string } | void>;
  logout: () => void;
  updateUser: (updates: Partial<CurrentUser>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<CurrentUser | null>(() => {
    const saved = localStorage.getItem('vortex_current_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const checkAuth = async () => {
      const currentToken = getStoredToken();
      if (!currentToken) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      try {
        const userData = await api.getMe();
        setUser(userData);
        localStorage.setItem('vortex_current_user', JSON.stringify(userData));
      } catch (err) {
        console.warn('Session expired or invalid, logging out.');
        setStoredToken(null);
        setToken(null);
        setUser(null);
        localStorage.removeItem('vortex_current_user');
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();

    const handleUnauthorized = () => {
      logout();
    };

    window.addEventListener('vortex_auth_unauthorized', handleUnauthorized);
    return () => window.removeEventListener('vortex_auth_unauthorized', handleUnauthorized);
  }, []);

  const login = async (email: string, password: string, twoFactorCode?: string) => {
    setIsLoading(true);
    try {
      const data = await api.login(email, password, twoFactorCode);
      if (data.require2FA) {
        return { require2FA: true, message: data.message };
      }
      if (data.token && data.user) {
        setStoredToken(data.token);
        setToken(data.token);
        setUser(data.user);
        localStorage.setItem('vortex_current_user', JSON.stringify(data.user));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    localStorage.removeItem('vortex_current_user');
  };

  const updateUser = (updates: Partial<CurrentUser>) => {
    setUser(prev => {
      if (!prev) return null;
      const updated = { ...prev, ...updates };
      localStorage.setItem('vortex_current_user', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      isAuthenticated: !!token && !!user,
      isLoading,
      login,
      logout,
      updateUser
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
