// src/lib/AuthContext.jsx - Private version for Yasodha Tailoring
import React, { createContext, useState, useContext, useEffect } from 'react';
import { supabase } from '@/api/YasodhaApi';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [isTailor, setIsTailor] = useState(false);

  useEffect(() => {
    checkAuth();
    
    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setUser(session.user);
        setIsAuthenticated(true);
        // Check if this is the tailor (you can set a specific email)
        setIsTailor(session.user.email === 'yasodha@tailoring.com'); // Change to your email
      } else {
        setUser(null);
        setIsAuthenticated(false);
        setIsTailor(false);
      }
      setIsLoadingAuth(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkAuth = async () => {
    setIsLoadingAuth(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setUser(session.user);
        setIsAuthenticated(true);
        setIsTailor(session.user.email === 'yasodha@tailoring.com'); // Change to your email
      }
    } catch (error) {
      console.error('Auth check error:', error);
      setAuthError(error.message);
    } finally {
      setIsLoadingAuth(false);
    }
  };

  // Login for tailor (you)
  const loginAsTailor = async (email, password) => {
    setIsLoadingAuth(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      setUser(data.user);
      setIsAuthenticated(true);
      setIsTailor(true);
      return { success: true };
    } catch (error) {
      setAuthError(error.message);
      return { success: false, error: error.message };
    } finally {
      setIsLoadingAuth(false);
    }
  };

  // Customer login with OTP
  const loginCustomerWithOTP = async (phone) => {
    setIsLoadingAuth(true);
    setAuthError(null);
    try {
      // For customer login, we don't use Supabase Auth
      // Instead, we verify phone and create a session
      const { data: customer, error } = await supabase
        .from('customers')
        .select('*')
        .eq('phone', phone)
        .single();
      
      if (error && error.code === 'PGRST116') {
        // Customer not found - they need to register first
        setAuthError({ type: 'not_registered', message: 'Phone number not registered' });
        return { success: false, error: 'not_registered' };
      }
      
      if (error) throw error;
      
      // Store customer session in localStorage
      const customerSession = {
        isCustomer: true,
        customerId: customer.id,
        customerName: customer.name,
        customerPhone: customer.phone,
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
      };
      localStorage.setItem('yasodha_customer_session', JSON.stringify(customerSession));
      
      setUser(customer);
      setIsAuthenticated(true);
      setIsTailor(false);
      return { success: true, customer };
    } catch (error) {
      setAuthError(error.message);
      return { success: false, error: error.message };
    } finally {
      setIsLoadingAuth(false);
    }
  };

  // Check if current user is customer
  const getCustomerSession = () => {
    const session = localStorage.getItem('yasodha_customer_session');
    if (session) {
      const parsed = JSON.parse(session);
      if (parsed.expiresAt > Date.now()) {
        return parsed;
      }
      localStorage.removeItem('yasodha_customer_session');
    }
    return null;
  };

  // Logout
  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Logout error:', error);
    }
    localStorage.removeItem('yasodha_customer_session');
    setUser(null);
    setIsAuthenticated(false);
    setIsTailor(false);
  };

  // Helper to check if user has permission
  const hasPermission = (requiredRole) => {
    if (requiredRole === 'tailor') return isTailor;
    if (requiredRole === 'customer') return !isTailor && isAuthenticated;
    return isAuthenticated;
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isAuthenticated, 
      isLoadingAuth,
      authError,
      isTailor,
      isCustomer: isAuthenticated && !isTailor,
      loginAsTailor,
      loginCustomerWithOTP,
      getCustomerSession,
      logout,
      hasPermission,
      checkAuth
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