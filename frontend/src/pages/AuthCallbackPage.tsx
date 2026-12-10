import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authStore } from '../stores/AuthStore';
import { ordoStore } from '../stores/OrdoStore';
import { Parse, parseService } from '../services/ParseService';
import { showToast } from '../utils/toast';

const AuthCallbackPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('Completing sign in...');

  useEffect(() => {
    const handleCallback = async () => {
      // Check if user is already authenticated via Parse session
      const currentUser = Parse.User.current();
      
      if (currentUser) {
        try {
          await authStore.fetchUser();
          
          // Check for plan ID from URL or cookie
          const planIdFromUrl = searchParams.get('plan');
          const planIdFromCookie = ordoStore.getPlanIdFromCookie();
          const planId = planIdFromUrl || planIdFromCookie;
          
          if (planId) {
            setStatus('Setting up your app plan...');
            
            try {
              // Link plan to user
              const linkedPlan = await parseService.ordoLinkPlanToUser(planId);
              
              // Clear the plan cookie
              ordoStore.clearPlanCookie();
              
              if (linkedPlan.success) {
                showToast(`Plan "${linkedPlan.appName || 'Your App'}" is ready!`, 'success');
                
                // Navigate to apps page with plan context
                // The apps page will use this to show the plan and create an app from it
                navigate('/apps?from_plan=' + planId);
              } else {
                navigate('/apps');
              }
            } catch (planError: any) {
              console.error('Failed to link plan:', planError);
              // Plan linking failed, but auth succeeded - continue to apps
              showToast('Welcome! Your plan could not be linked.', 'info');
              navigate('/apps');
            }
          } else {
            navigate('/apps');
          }
        } catch (error) {
          console.error('Failed to fetch user:', error);
          navigate('/');
        }
      } else {
        // No session, redirect to login
        navigate('/login');
      }
    };

    handleCallback();
  }, [navigate, searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-base-200">
      <div className="text-center">
        <span className="loading loading-spinner loading-lg"></span>
        <p className="mt-4 text-base-content">{status}</p>
      </div>
    </div>
  );
};

export default AuthCallbackPage;
