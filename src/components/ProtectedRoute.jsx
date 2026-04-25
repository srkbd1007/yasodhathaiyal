//import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

const DefaultFallback = () => (
  <div className="fixed inset-0 flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
  </div>
);

export default function ProtectedRoute({ fallback = <DefaultFallback />, unauthenticatedElement }) {
  const { isAuthenticated, isLoadingAuth, authError, isTailor } = useAuth();

  // Show loading spinner while checking auth
  if (isLoadingAuth) {
    return fallback;
  }

  // Handle auth errors
  if (authError) {
    if (authError.type === 'user_not_registered' || authError.type === 'not_registered') {
      return <UserNotRegisteredError />;
    }
    return unauthenticatedElement;
  }

  // Not authenticated - show login/unauthorized element
  if (!isAuthenticated) {
    return unauthenticatedElement;
  }

  // Authenticated - render child routes
  return <Outlet />;
}