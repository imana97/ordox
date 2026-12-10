import { observer } from 'mobx-react-lite';
import { useState, useEffect } from 'react';
import { MdCheck, MdWarning, MdDelete } from 'react-icons/md';
import { FaGithub } from 'react-icons/fa';
import { appStore } from '../../stores/AppStore';
import { parseService } from '../../services/ParseService';
import { showToast } from '../../utils/toast';

const GitHubTab = observer(() => {
  const [repoUrl, setRepoUrl] = useState('');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [unlinking, setUnlinking] = useState(false);
  const [isLinked, setIsLinked] = useState(false);
  const [loadingConfig, setLoadingConfig] = useState(true);

  useEffect(() => {
    loadGitHubConfig();
  }, []);

  const loadGitHubConfig = async () => {
    if (!appStore.currentApp) return;

    setLoadingConfig(true);
    try {
      const response = await parseService.getAppConfig(appStore.currentApp._id);
      if (response.config.githubRepoUrl) {
        setRepoUrl(response.config.githubRepoUrl);
        setIsLinked(true);
        // Don't load token for security (backend returns it but we don't show it)
        setToken('••••••••••••••••');
      }
    } catch (error: any) {
      console.error('Failed to load GitHub config:', error);
    } finally {
      setLoadingConfig(false);
    }
  };

  const handleLink = async () => {
    if (!appStore.currentApp) return;

    if (!repoUrl.trim() || !token.trim()) {
      showToast('Repository URL and token are required', 'error');
      return;
    }

    setLoading(true);
    try {
      await parseService.updateGitHubConfig(appStore.currentApp._id, repoUrl.trim(), token.trim());
      showToast('GitHub repository linked successfully', 'success');
      setIsLinked(true);
      setToken('••••••••••••••••'); // Hide token after saving
    } catch (error: any) {
      console.error('Failed to link GitHub:', error);
      const errorMessage = error.response?.data?.error || 'Failed to link GitHub repository';
      const errorDetails = error.response?.data?.details;
      showToast(
        errorDetails ? `${errorMessage}\n${errorDetails}` : errorMessage, 
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleUnlink = async () => {
    if (!appStore.currentApp) return;

    setUnlinking(true);
    try {
      await parseService.deleteGitHubConfig(appStore.currentApp._id);
      showToast('GitHub repository unlinked', 'success');
      setRepoUrl('');
      setToken('');
      setIsLinked(false);
    } catch (error: any) {
      console.error('Failed to unlink GitHub:', error);
      showToast('Failed to unlink GitHub repository', 'error');
    } finally {
      setUnlinking(false);
    }
  };

  if (loadingConfig) {
    return (
      <div className="flex items-center justify-center py-12">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  return (
    <div className="card bg-base-100 shadow-lg mb-6">
      <div className="card-body">
        <h2 className="card-title mb-4">GitHub Integration</h2>

        {/* Status Message */}
        {isLinked ? (
          <div className="alert alert-success mb-4">
            <MdCheck size={20} />
            <span className="text-sm">GitHub repository is connected</span>
          </div>
        ) : (
          <div className="alert alert-warning mb-4">
            <MdWarning size={20} />
            <span className="text-sm">No GitHub repository linked</span>
          </div>
        )}

        <div className="space-y-4">
          {/* Repository URL */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">Repository URL</span>
            </label>
            <input
              type="text"
              className="input input-bordered w-full"
              placeholder="https://github.com/username/repository"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              disabled={loading || unlinking}
            />
            <label className="label">
              <span className="label-text-alt">Full GitHub repository URL (e.g., https://github.com/user/repo)</span>
            </label>
          </div>

          {/* Personal Access Token */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">Personal Access Token</span>
            </label>
            <input
              type="password"
              className="input input-bordered w-full font-mono"
              placeholder={isLinked ? '••••••••••••••••' : 'ghp_xxxxxxxxxxxxxxxxxxxx'}
              value={token}
              onChange={(e) => setToken(e.target.value)}
              disabled={loading || unlinking}
            />
            <label className="label">
              <span className="label-text-alt">
                GitHub Personal Access Token with <code className="text-xs bg-base-200 px-1 rounded">repo</code> scope
              </span>
            </label>
          </div>

          {/* Instructions Collapsible */}
          <details className="collapse collapse-arrow bg-base-200">
            <summary className="collapse-title text-sm font-medium">
              How to create a Personal Access Token
            </summary>
            <div className="collapse-content">
              <ol className="list-decimal list-inside space-y-1 text-sm text-base-content/70 mt-2">
                <li>Go to GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)</li>
                <li>Click "Generate new token (classic)"</li>
                <li>Give it a descriptive name (e.g., "Ordox App Sync")</li>
                <li>Select the <code className="text-xs bg-base-300 px-1 rounded">repo</code> scope</li>
                <li>Click "Generate token" and copy it</li>
              </ol>
            </div>
          </details>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            {isLinked ? (
              <>
                <button
                  className="btn btn-primary"
                  onClick={handleLink}
                  disabled={loading || unlinking || !repoUrl.trim() || token === '••••••••••••••••'}
                >
                  {loading ? (
                    <>
                      <span className="loading loading-spinner loading-sm"></span>
                      Updating...
                    </>
                  ) : (
                    <>
                      <MdCheck size={18} />
                      Update Configuration
                    </>
                  )}
                </button>
                <button
                  className="btn btn-error btn-outline gap-2"
                  onClick={handleUnlink}
                  disabled={loading || unlinking}
                >
                  {unlinking ? (
                    <>
                      <span className="loading loading-spinner loading-sm"></span>
                      Unlinking...
                    </>
                  ) : (
                    <>
                      <MdDelete size={18} />
                      Unlink Repository
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                className="btn btn-primary gap-2"
                onClick={handleLink}
                disabled={loading || !repoUrl.trim() || !token.trim()}
              >
                {loading ? (
                  <>
                    <span className="loading loading-spinner loading-sm"></span>
                    Linking & Verifying...
                  </>
                ) : (
                  <>
                    <FaGithub size={18} />
                    Link Repository
                  </>
                )}
              </button>
            )}
          </div>

          {/* Push Info */}
          {isLinked && (
            <div className="bg-base-200 p-4 rounded-lg text-sm mt-4">
              <p className="font-semibold mb-2">How it works:</p>
              <ul className="list-disc list-inside space-y-1 text-base-content/70">
                <li>Code is pushed to the <code className="text-xs bg-base-300 px-1 rounded">ordox</code> branch</li>
                <li>Use "Push to GitHub" in the Development menu to manually push changes</li>
                <li>Each push includes all current screens, stores, and configuration</li>
                <li>Conflicts are automatically resolved with force push</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export default GitHubTab;

