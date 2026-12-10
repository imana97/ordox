import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { FcGoogle } from 'react-icons/fc';
import { MdVisibility, MdVisibilityOff } from 'react-icons/md';
import { authStore } from '../stores/AuthStore';
import { ordoStore } from '../stores/OrdoStore';
import { parseService } from '../services/ParseService';
import { showToast } from '../utils/toast';

const SignUpPage = observer(() => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
      // Try to get plan name for display
      parseService.ordoGetPlan(id).then(plan => {
        if (plan?.appName) {
          setPlanName(plan.appName);
        }
      }).catch(() => {
        // Plan not found, ignore
      });
    }
  }, [searchParams]);

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const getPasswordStrength = (password: string) => {
    if (password.length === 0) return { strength: '', color: '' };
    if (password.length < 8) return { strength: 'Weak', color: 'text-error' };
    if (password.length < 12) return { strength: 'Medium', color: 'text-warning' };
    return { strength: 'Strong', color: 'text-success' };
  };

  const passwordStrength = getPasswordStrength(password);

  const isFormValid = () => {
    return (
      email.trim() !== '' &&
      validateEmail(email) &&
      password.length >= 8
    );
  };

  const handleGoogleSignUp = async () => {
    setLoading(true);
    setError('');
    try {
      await authStore.loginWithGoogle();
      showToast('Sign up successful!', 'success');
      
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
      console.error('Google signup error:', err);
      setError(err.message || 'Google sign up failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isFormValid()) {
      setError('Please fill all fields correctly');
      return;
    }

    setLoading(true);

    try {
      await authStore.register(email, password);
      showToast('Registration successful! Please check your email to verify.', 'success');
      
      // Link plan if exists (user will verify email later)
      if (planId) {
        try {
          await parseService.ordoLinkPlanToUser(planId);
          ordoStore.clearPlanCookie();
        } catch (planError) {
          console.error('Failed to link plan:', planError);
        }
      }
      
      navigate('/verify-email');
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(err.message || 'Registration failed. Please try again.');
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

          <h2 className="text-4xl font-bold mb-4">Create your account</h2>
          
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
                  onClick={handleGoogleSignUp}
                  className="btn btn-block bg-base-200 hover:bg-base-300 border-base-300 text-base-content normal-case gap-2"
                >
                  <FcGoogle size={20} />
                  Sign up with Google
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
          <form onSubmit={handleSubmit} className="space-y-4">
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
                disabled={loading}
              />
            </div>

            {/* Password */}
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
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-base-content"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <MdVisibilityOff size={20} /> : <MdVisibility size={20} />}
                </button>
              </div>
              {password && (
                <label className="label">
                  <span className={`label-text-alt ${passwordStrength.color}`}>
                    {passwordStrength.strength} {password.length < 8 && '(minimum 8 characters)'}
                  </span>
                </label>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={!isFormValid() || loading}
            >
              {loading ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                'Sign Up'
              )}
            </button>
          </form>

          {/* Login Link */}
          <p className="text-center text-base-content/70 mt-6">
            Already have an Ordox account?{' '}
            <Link to={planId ? `/login?plan=${planId}` : '/login'} className="link link-primary font-medium">
              Log in
            </Link>
          </p>

          {/* Terms */}
          <p className="text-xs text-base-content/60 text-center mt-8">
            By clicking "Sign Up", you agree to our{' '}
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

export default SignUpPage;
