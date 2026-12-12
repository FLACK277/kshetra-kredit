import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authAPI, getErrorMessage } from '../lib/api';
import { useToast } from './ToastContext';

const AuthContext = createContext(undefined);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem('kk_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.localStorage.getItem('kk_token'));
  });
  const { showToast } = useToast();

  const clearSession = useCallback(() => {
    window.localStorage.removeItem('kk_token');
    window.localStorage.removeItem('kk_user');
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = window.localStorage.getItem('kk_token');
    if (!token) {
      setIsLoading(false);
      return null;
    }
    try {
      const data = await authAPI.getMe();
      setUser(data.user);
      window.localStorage.setItem('kk_user', JSON.stringify(data.user));
      return data.user;
    } catch {
      clearSession();
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const token = window.localStorage.getItem('kk_token');
      if (!token) {
        if (active) setIsLoading(false);
        return;
      }
      try {
        const data = await authAPI.getMe();
        if (active) {
          setUser(data.user);
          window.localStorage.setItem('kk_user', JSON.stringify(data.user));
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setIsLoading(false);
      }
    };
    bootstrap();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = async (email, password) => {
    try {
      const data = await authAPI.login({ email, password });
      window.localStorage.setItem('kk_token', data.token);
      window.localStorage.setItem('kk_user', JSON.stringify(data.user));
      setUser(data.user);
      showToast({
        title: 'Signed in successfully',
        description: `Welcome back, ${data.user.name}!`
      });
      return data.user;
    } catch (error) {
      const message = getErrorMessage(error, 'Invalid email or password');
      showToast({ title: 'Sign in failed', description: message, variant: 'error' });
      throw error;
    }
  };

  const register = async (name, email, password, role) => {
    try {
      const data = await authAPI.register({ name, email, password, role });
      window.localStorage.setItem('kk_token', data.token);
      window.localStorage.setItem('kk_user', JSON.stringify(data.user));
      setUser(data.user);
      showToast({
        title: 'Account created',
        description: `Welcome to Kshetra Kredit, ${data.user.name}!`
      });
      return data.user;
    } catch (error) {
      const message = getErrorMessage(error, 'Registration failed');
      showToast({ title: 'Registration failed', description: message, variant: 'error' });
      throw error;
    }
  };

  const logout = () => {
    clearSession();
    showToast({
      title: 'Signed out',
      description: 'You have been logged out safely.',
      variant: 'info'
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
