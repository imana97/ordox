import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { FcGoogle } from 'react-icons/fc';
import { MdVisibility, MdVisibilityOff } from 'react-icons/md';
import { authStore } from '../stores/AuthStore';
import { ordoStore } from '../stores/OrdoStore';
import { parseService } from '../services/ParseService';
import { showToast } from '../utils/toast';

const LoginPage = observer(() => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordField, setShowPasswordField] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [planId, setPlanId] = useState<string | null>(null);
  const [planName, setPlanName] = useState<string | null>(null);

  // Check for plan ID from URL or cookie
  useEffect(() => {
    const urlPlanId = searchParams.get('plan');
    const cookiePlanId = ordoStore.getPlanIdFromCookie();
    const id = urlPlanId || cookiePlanId;
    
    if (id) {
      setPlanId(id);
      parseService.ordoGetPlan(id).then(plan => {
        if (plan?.appName) {
          setPlanName(plan.appName);
        }
      }).catch(() => {});
    }
  }, [searchParams]);

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      await authStore.loginWithGoogle();
      showToast('Login successful!', 'success');
      
      // Link plan if exists
      if (planId) {
        try {
          const linkedPlan = await parseService.ordoLinkPlanToUser(planId);
          ordoStore.clearPlanCookie();
          if (linkedPlan.success) {
            showToast(`Plan "${linkedPlan.appName || 'Your App'}" is ready!`, 'success');
            navigate('/apps?from_plan=' + planId);
            return;
          }
        } catch (planError) {
          console.error('Failed to link plan:', planError);
        }
      }
      
      navigate('/apps');
    } catch (err: any) {
      console.error('Google login error:', err);
      setError(err.message || 'Google login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    setError('');
    
    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }

    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setShowPasswordField(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!password) {
      setError('Please enter your password');
      return;
    }

    setLoading(true);

    try {
      await authStore.login(email, password);
      showToast('Login successful!', 'success');
      
      // Link plan if exists
      if (planId) {
        try {
          const linkedPlan = await parseService.ordoLinkPlanToUser(planId);
          ordoStore.clearPlanCookie();
          if (linkedPlan.success) {
            showToast(`Plan "${linkedPlan.appName || 'Your App'}" is ready!`, 'success');
            navigate('/apps?from_plan=' + planId);
            return;
          }
        } catch (planError) {
          console.error('Failed to link plan:', planError);
        }
      }
      
      navigate('/apps');
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-base-100">
        <div className="w-full max-w-md">
          {/* Header */}
          <h1 className="text-2xl font-bold text-center mb-8">Ordox</h1>

          <h2 className="text-4xl font-bold mb-4">Log in</h2>
          
          {/* Plan context */}
          {planName && (
            <div className="bg-primary/10 border border-primary/30 rounded-lg p-3 mb-6">
              <p className="text-sm text-primary">
                Ready to build: <strong>{planName}</strong>
              </p>
            </div>
          )}

          {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
            <>
              {/* OAuth Buttons */}
              <div className="space-y-3 mb-4">
                <button
                  onClick={handleGoogleLogin}
                  className="btn btn-block bg-base-200 hover:bg-base-300 border-base-300 text-base-content normal-case gap-2"
                >
                  <FcGoogle size={20} />
                  Log in with Google
                </button>
              </div>
              {/* Divider */}
              <div className="divider text-base-content/60 text-sm">OR</div>
            </>
          )}

          {/* Error Alert */}
          {error && (
            <div className="alert alert-error mb-4">
              <span className="text-sm">{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={showPasswordField ? handleSubmit : (e) => { e.preventDefault(); handleContinue(); }} className="space-y-4">
            {/* Email */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">Email</span>
              </label>
              <input
                type="email"
                placeholder="Enter your email address"
                className="input input-bordered w-full"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading || showPasswordField}
              />
            </div>

            {/* Password - shown after Continue */}
            {showPasswordField && (
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-medium">Password</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    className="input input-bordered w-full pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-base-content"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <MdVisibilityOff size={20} /> : <MdVisibility size={20} />}
                  </button>
                </div>
                <label className="label">
                  <span className="label-text-alt"></span>
                  <Link to="/forgot-password" className="label-text-alt link link-primary">
                    Forgot password?
                  </Link>
                </label>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={loading || (!showPasswordField && !email)}
            >
              {loading ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                'Continue'
              )}
            </button>

            {/* Back button when password field is shown */}
            {showPasswordField && (
              <button
                type="button"
                className="btn btn-ghost btn-block"
                onClick={() => {
                  setShowPasswordField(false);
                  setPassword('');
                  setError('');
                }}
              >
                Back
              </button>
            )}
          </form>

          {/* Sign Up Link */}
          <p className="text-center text-base-content/70 mt-6">
            Don't have an account?{' '}
            <Link to={planId ? `/signup?plan=${planId}` : '/signup'} className="link link-primary font-medium">
              Sign up
            </Link>
          </p>

          {/* Terms */}
          <p className="text-xs text-base-content/60 text-center mt-8">
            By clicking "Continue", you agree to our{' '}
            <Link to="/terms" className="link">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="link">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>

      {/* Right Side - Gradient with Tagline */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-cyan-500/20 via-purple-500/20 to-cyan-500/20 items-center justify-center p-12">
        <div className="text-center max-w-lg">
          <div className="flex justify-center mb-8">
            <img src="/brand/ordox-logo.png" alt="Ordox" className="w-32 h-32" />
          </div>
          <h2 className="text-5xl font-bold mb-6 bg-gradient-to-r from-cyan-500 to-purple-500 bg-clip-text text-transparent">
            AI That Codes Within Boundaries
          </h2>
          <p className="text-xl text-base-content/80">
            React Native apps built by AI that follows structure, not chaos
          </p>
        </div>
      </div>
    </div>
  );
});

export default LoginPage;
