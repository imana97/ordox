import { useState } from 'react';
import { Link } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { MdArrowBack } from 'react-icons/md';
import { parseService } from '../services/ParseService';

const ForgotPasswordPage = observer(() => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }

    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);

    try {
      await parseService.forgotPassword(email);
      setSuccess(true);
      setEmail('');
    } catch (err: any) {
      console.error('Forgot password error:', err);
      setError(err.message || 'Failed to send reset link. Please try again.');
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
          <h1 className="text-2xl font-bold text-center mb-12">ordox.dev</h1>

          <h2 className="text-4xl font-bold mb-2">Reset your password</h2>
          <p className="text-base-content/70 mb-8">
            Enter your email and we'll send you a link to reset your password
          </p>

          {/* Success Message */}
          {success && (
            <div className="alert alert-success mb-6">
              <span className="text-sm">
                Check your email for reset instructions. The link will expire in 1 hour.
              </span>
            </div>
          )}

          {/* Error Alert */}
          {error && (
            <div className="alert alert-error mb-4">
              <span className="text-sm">{error}</span>
            </div>
          )}

          {/* Form */}
          {!success && (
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
                  autoFocus
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="btn btn-primary btn-block"
                disabled={loading || !email}
              >
                {loading ? (
                  <span className="loading loading-spinner loading-sm"></span>
                ) : (
                  'Send Reset Link'
                )}
              </button>
            </form>
          )}

          {/* Back to Login */}
          <Link
            to="/login"
            className="btn btn-ghost btn-block mt-4 gap-2"
          >
            <MdArrowBack size={20} />
            Back to Log in
          </Link>

          {/* Sign Up Link */}
          <p className="text-center text-base-content/70 mt-6">
            Don't have an account?{' '}
            <Link to="/signup" className="link link-primary font-medium">
              Sign up
            </Link>
          </p>
        </div>
      </div>

      {/* Right Side - Gradient with Tagline */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary/20 via-secondary/20 to-accent/20 items-center justify-center p-12">
        <div className="text-center max-w-lg">
          <div className="flex justify-center mb-8">
            <img src="/ordox-modern-transparent.png" alt="Ordox" className="w-64 h-64" />
          </div>
          <h2 className="text-5xl font-bold mb-6 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Drag. Build. Control.
          </h2>
          <p className="text-xl text-base-content/80">
            Build complete mobile apps visually with backend, database, and deployment - all in your browser
          </p>
        </div>
      </div>
    </div>
  );
});

export default ForgotPasswordPage;

