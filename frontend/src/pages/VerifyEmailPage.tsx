import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authStore } from '../stores/AuthStore';
import { parseService } from '../services/ParseService';
import { MdEmail, MdRefresh, MdCheckCircle } from 'react-icons/md';
import { showToast } from '../utils/toast';

export const VerifyEmailPage = observer(() => {
  const navigate = useNavigate();
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);

  // Check if already verified on mount only
  useEffect(() => {
    const checkVerification = async () => {
      setChecking(true);
      try {
        await authStore.fetchUser();
        if (authStore.user?.emailVerified) {
          showToast('Email verified!', 'success');
          navigate('/apps', { replace: true });
        }
      } catch (error) {
        console.error('Error checking verification:', error);
      }
      setChecking(false);
    };

    checkVerification();
  }, [navigate]);

  const handleResendEmail = async () => {
    if (!authStore.user?.email) return;
    
    setResending(true);
    try {
      await parseService.resendVerificationEmail(authStore.user.email);
      showToast('Verification email sent!', 'success');
    } catch (error: any) {
      showToast(error.message || 'Failed to resend email', 'error');
    }
    setResending(false);
  };

  const handleLogout = async () => {
    await authStore.logout();
    navigate('/login', { replace: true });
  };

  // If no email, redirect to complete profile
  if (authStore.user && !authStore.user.email) {
    navigate('/complete-profile', { replace: true });
    return null;
  }

  // If already verified, redirect to apps
  if (authStore.user?.emailVerified) {
    navigate('/apps', { replace: true });
    return null;
  }

  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center p-4">
      <div className="card w-full max-w-md bg-base-100 shadow-xl">
        <div className="card-body text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4 mx-auto">
            <MdEmail className="text-4xl text-primary" />
          </div>
          
          <h1 className="text-2xl font-bold">Verify Your Email</h1>
          
          <p className="text-base-content/70 mt-2">
            We sent a verification email to:
          </p>
          <p className="font-semibold text-primary">
            {authStore.user?.email}
          </p>
          
          <p className="text-base-content/70 mt-4 text-sm">
            Click the link in the email to verify your account. 
            Check your spam folder if you don't see it.
          </p>

          {checking && (
            <div className="flex items-center justify-center gap-2 mt-4 text-sm text-base-content/50">
              <span className="loading loading-spinner loading-xs"></span>
              Checking verification status...
            </div>
          )}

          <div className="card-actions flex-col gap-2 mt-6 w-full">
            <button
              onClick={handleResendEmail}
              disabled={resending}
              className="btn btn-primary w-full gap-2"
            >
              {resending ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Sending...
                </>
              ) : (
                <>
                  <MdRefresh size={18} />
                  Resend Verification Email
                </>
              )}
            </button>
            
            <button
              onClick={async () => {
                await authStore.fetchUser();
                if (authStore.user?.emailVerified) {
                  navigate('/apps', { replace: true });
                } else {
                  showToast('Email not verified yet', 'info');
                }
              }}
              className="btn btn-outline w-full gap-2"
            >
              <MdCheckCircle size={18} />
              I've Verified My Email
            </button>

            <div className="divider text-xs text-base-content/50">or</div>

            <button
              onClick={handleLogout}
              className="btn btn-ghost btn-sm w-full"
            >
              Log out and use a different account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

export default VerifyEmailPage;
