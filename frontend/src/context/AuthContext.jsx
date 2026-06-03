import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);
const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export const api = axios.create({ baseURL: API, timeout: 20000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const publicPaths = ['/login', '/register', '/registerprice', '/forgot-password', '/reset-password'];
    const isPublicPage = publicPaths.some(p => window.location.pathname.includes(p));
    if (err.response?.status === 401 && !isPublicPage) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });
  const [loading, setLoading] = useState(false);

  const login = useCallback(async (username, password) => {
    setLoading(true);
    try {
      const { data } = await api.post('/api/auth/login', { username, password });
      if (data.success) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
      }
      return data;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    // If impersonating, also clean up admin keys
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    setUser(null);
    window.location.href = '/login';
  }, []);

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem('token')) return;
    try {
      const { data } = await api.get('/api/auth/profile');
      if (data.success) {
        const updated = { ...user, ...data.user };
        localStorage.setItem('user', JSON.stringify(updated));
        setUser(updated);
        console.log('Updated user:', updated);
      }
    } catch { /* silent */ }
  }, [user]);

  // Re-read user from localStorage whenever impersonation changes
  // (ImpersonationBanner does window.location.href which re-mounts, so this is just for safety)
  const isAdmin       = (user?.type || '').toLowerCase() === 'admin';
  const isDistributor = (user?.type || '').toLowerCase() === 'distributor';

  // Whether we're currently in impersonation mode (admin logged in as user)
  const isImpersonating = !!localStorage.getItem('adminToken');

  return (
    <AuthContext.Provider value={{
      user, loading, login, logout, refreshUser,
      isAdmin, isDistributor, isImpersonating,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

export default api;
