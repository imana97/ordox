import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authStore } from '../stores/AuthStore';
import Parse from 'parse';

interface ProtectedRouteProps {
  children: React.ReactNode;
  /** If true, skip email verification check (for verify-email and complete-profile pages) */
  skipEmailCheck?: boolean;
}

export const ProtectedRoute = observer(({ children, skipEmailCheck = false }: ProtectedRouteProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Check if user is logged in via Parse
        const currentUser = Parse.User.current();
        
        if (!currentUser) {
          // No user, redirect to login
          navigate('/login', { replace: true });
          setChecking(false);
          return;
        }

        // User exists in Parse, make sure AuthStore is synced
        if (!authStore.user && !authStore.isLoading) {
          try {
            await authStore.fetchUser();
          } catch (error: any) {
            console.error('Auth check failed:', error);
            // Only logout for authentication errors (invalid session)
            if (error.code === 209 || error.message?.includes('Invalid session') || error.message?.includes('user needs to be authenticated')) {
              console.log('Invalid session detected in ProtectedRoute, logging out');
              await Parse.User.logOut();
              await authStore.logout();
              navigate('/login', { replace: true });
              setChecking(false);
              return;
            }
            // For other errors, just log and continue
          }
        }
      } catch (error) {
        console.error('Protected route auth check error:', error);
      } finally {
        setChecking(false);
      }
    };

    checkAuth();
  }, [navigate]);

  // Redirect based on email status after auth check completes
  useEffect(() => {
    if (checking || authStore.isLoading || !authStore.user) {
      return;
    }

    const user = authStore.user;

    // Email checks (skip if on email-related pages)
    if (!skipEmailCheck) {
      // Check if user has email
      if (!user.email) {
        // OAuth user without email - redirect to complete profile
        if (location.pathname !== '/complete-profile') {
          console.log('Redirecting to complete-profile');
          navigate('/complete-profile', { replace: true });
        }
        return;
      }

      // Check if email is verified
      if (!user.emailVerified) {
        // Email not verified - redirect to verify email page
        if (location.pathname !== '/verify-email') {
          console.log('Redirecting to verify-email');
          navigate('/verify-email', { replace: true });
        }
        return;
      }
    }
  }, [checking, authStore.isLoading, authStore.user?.email, authStore.user?.emailVerified, skipEmailCheck, navigate, location.pathname]);

  if (authStore.isLoading || checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-200">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg"></span>
          <p className="mt-4 text-base-content">Loading...</p>
        </div>
      </div>
    );
  }

  // Don't redirect if user is logging out
  if (authStore.isLoggingOut) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-200">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg"></span>
          <p className="mt-4 text-base-content">Logging out...</p>
        </div>
      </div>
    );
  }

  if (!authStore.isAuthenticated || !authStore.user) {
    // Show loading while redirect happens
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-200">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg"></span>
          <p className="mt-4 text-base-content">Redirecting...</p>
        </div>
      </div>
    );
  }

  // If not skipping email check, verify email requirements
  if (!skipEmailCheck) {
    if (!authStore.user.email || !authStore.user.emailVerified) {
      // Show loading while redirect to email pages happens
      return (
        <div className="min-h-screen flex items-center justify-center bg-base-200">
          <div className="text-center">
            <span className="loading loading-spinner loading-lg"></span>
            <p className="mt-4 text-base-content">Redirecting...</p>
          </div>
        </div>
      );
    }
  }

  return <>{children}</>;
});
