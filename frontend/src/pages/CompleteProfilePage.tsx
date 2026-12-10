import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { showToast } from '../utils/toast';
import { MdEmail, MdInfo, MdLogout } from 'react-icons/md';
import { authStore } from '../stores/AuthStore';
import Parse from 'parse';

export const CompleteProfilePage = observer(() => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  // If user already has email, redirect to verify-email or apps
  if (authStore.user?.email) {
    if (authStore.user.emailVerified) {
      navigate('/apps', { replace: true });
    } else {
      navigate('/verify-email', { replace: true });
    }
    return null;
  }

  const handleLogout = async () => {
    await authStore.logout();
    navigate('/login', { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      showToast('Please enter your email address', 'error');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast('Please enter a valid email address', 'error');
      return;
    }

    setLoading(true);
    try {
      // Get current Parse user
      const currentUser = Parse.User.current();
      if (!currentUser) {
        throw new Error('Not logged in');
      }

      // Check if email is already in use
      const existingQuery = new Parse.Query(Parse.User);
      existingQuery.equalTo('email', email);
      const existingUser = await existingQuery.first();
      
      if (existingUser && existingUser.id !== currentUser.id) {
        throw new Error('This email is already associated with another account');
      }

      // Set email on user - Parse will automatically send verification email
      currentUser.set('email', email);
      await currentUser.save();

      // Refresh user data
      await authStore.fetchUser();

      showToast('Verification email sent! Please check your inbox.', 'success');
      navigate('/verify-email', { replace: true });
    } catch (error: any) {
      console.error('Error setting email:', error);
      showToast(error.message || 'Failed to set email', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center p-4">
      <div className="card w-full max-w-md bg-base-100 shadow-xl">
        <div className="card-body">
          <div className="flex justify-end mb-2">
            <button
              onClick={handleLogout}
              className="btn btn-ghost btn-sm gap-2"
              disabled={loading}
            >
              <MdLogout className="text-lg" />
              Logout
            </button>
          </div>
          
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
              <MdEmail className="text-4xl text-primary" />
            </div>
            <h1 className="text-2xl font-bold">Complete Your Profile</h1>
            <p className="text-base-content/70 mt-2">
              We need your email address to complete your registration
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="form-control w-full">
              <label className="label">
                <span className="label-text">Email Address</span>
              </label>
              <input
                type="email"
                placeholder="your.email@example.com"
                className="input input-bordered w-full"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <div className="alert alert-info">
              <MdInfo className="text-lg" />
              <span className="text-sm">
                We'll send you a verification link to confirm your email address
              </span>
            </div>

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Sending...
                </>
              ) : (
                'Continue'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
});
