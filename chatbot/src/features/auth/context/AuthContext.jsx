import { createContext, useEffect, useState, useCallback } from 'react';

import { authService } from '../services/authService'; // assuming it returns { user } or null

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null); // null = not checked yet
  const [isLoading, setIsLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    // console.log('🔍 Starting auth check...');
    setIsLoading(true);
    try {
      const result = await authService.checkAuth();
      // console.log('🔍 Auth check result:', result);

      if (result) {
        setUser(result);
        // console.log('✅ User authenticated:', result);
      } else {
        setUser(null);
        // console.log('❌ User not authenticated');
      }
    } catch (err) {
      console.error('❌ Auth check failed:', err);
      setUser(null);
    } finally {
      setIsLoading(false);
      // console.log('🔍 Auth check completed');
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  // 🔄 Listen for logout from other tabs
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === 'logout') {
        // console.log('🧭 Detected logout from another tab, refreshing auth...');
        refreshAuth();
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [refreshAuth]);

  // console.log('🔍 AuthContext state:', { user, isAuthenticated: !!user, isLoading });

  const isAuthenticated = !!user;
  const isAdmin = !!user?.isAdmin;

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isAdmin, isLoading, refreshAuth }}>
      {children}
    </AuthContext.Provider>
  );
};
