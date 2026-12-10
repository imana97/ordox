import { Link } from 'react-router-dom';
import { observer } from 'mobx-react-lite';
import { MdArrowBack, MdInfo } from 'react-icons/md';

const ResetPasswordPage = observer(() => {

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-base-100">
        <div className="w-full max-w-md">
          {/* Header */}
          <h1 className="text-2xl font-bold text-center mb-12">ordox.dev</h1>

          <h2 className="text-4xl font-bold mb-2">Password Reset</h2>
          <p className="text-base-content/70 mb-8">
            Password reset is handled through email
          </p>

          {/* Info Alert */}
          <div className="alert alert-info mb-6">
            <MdInfo size={20} />
            <span className="text-sm">
              If you requested a password reset, please check your email for a reset link from Parse.
              Click the link in the email to reset your password.
            </span>
          </div>

          {/* Request New Link */}
          <Link
            to="/forgot-password"
            className="btn btn-primary btn-block"
          >
            Request Password Reset
          </Link>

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
          Build full mobile apps with backend, database, and deployment, agentic AI does the heavy lifting - all in your browser
          </p>
        </div>
      </div>
    </div>
  );
});

export default ResetPasswordPage;
