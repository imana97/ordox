import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MdCloud, MdPlayArrow, MdRefresh, MdError, MdArrowBack } from 'react-icons/md';
import { appStore } from '../stores/AppStore';
import { parseService } from '../services/ParseService';
import { showToast } from '../utils/toast';

interface ContainerGuardProps {
  children: ReactNode;
}

const ContainerGuard = observer(({ children }: ContainerGuardProps) => {
  const { appId } = useParams<{ appId: string }>();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'running' | 'stopped' | 'error'>('loading');
  const [startingContainer, setStartingContainer] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    if (!appId) {
      navigate('/apps');
      return;
    }

    checkContainer();
  }, [appId, navigate]);

  const checkContainer = async () => {
    if (!appId) return;
    
    setStatus('loading');
    setErrorMessage('');
    
    try {
      // First ensure app is loaded
      if (!appStore.currentApp || appStore.currentApp._id !== appId) {
        await appStore.selectApp(appId);
      }

      // Check container status
      const containerStatus = await parseService.getContainerStatus(appId);
      if (containerStatus.deployed && !containerStatus.running) {
        setStatus('stopped');
      } else {
        setStatus('running');
      }
    } catch (error: any) {
      console.error('Failed to check container status:', error);
      // If we can't check, let it through
      setStatus('running');
    }
  };

  const handleStartContainer = async () => {
    if (!appId) return;
    
    setStartingContainer(true);
    setErrorMessage('');
    
    try {
      await parseService.containerStart(appId);
      showToast('Container started successfully', 'success');
      setStatus('running');
    } catch (error: any) {
      console.error('Failed to start container:', error);
      setErrorMessage(error.message || 'Failed to start container');
      setStatus('error');
    } finally {
      setStartingContainer(false);
    }
  };

  const handleRetry = () => {
    setStatus('stopped');
    setErrorMessage('');
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-200">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg"></span>
          <p className="mt-4 text-base-content">Loading...</p>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-200">
        <div className="text-center max-w-md px-4">
          <MdError size={64} className="mx-auto text-error mb-4" />
          <h2 className="text-2xl font-bold mb-2">Failed to Start Container</h2>
          <p className="text-base-content/70 mb-4">
            {errorMessage}
          </p>
          <div className="flex flex-col gap-3">
            <button 
              className="btn btn-primary gap-2"
              onClick={handleRetry}
            >
              <MdRefresh size={20} />
              Retry
            </button>
            <button 
              className="btn btn-ghost gap-2"
              onClick={() => navigate('/apps')}
            >
              <MdArrowBack size={20} />
              Back to Apps
            </button>
            <p className="text-sm text-base-content/60">
              If the issue persists, contact{' '}
              <a href={`mailto:hello@ordox.dev?subject=Container Issue - App ${appId}`} className="link link-primary">
                hello@ordox.dev
              </a>
              <br />
              <span className="font-mono text-xs">App ID: {appId}</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'stopped') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-200">
        <div className="text-center max-w-md px-4">
          <MdCloud size={64} className="mx-auto text-warning mb-4" />
          <h2 className="text-2xl font-bold mb-2">Container Not Running</h2>
          <p className="text-base-content/70 mb-6">
            The app container is currently stopped. Start the container to use the app.
          </p>
          <div className="flex flex-col gap-3">
            <button 
              className="btn btn-primary gap-2"
              onClick={handleStartContainer}
              disabled={startingContainer}
            >
              {startingContainer ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Starting...
                </>
              ) : (
                <>
                  <MdPlayArrow size={20} />
                  Start Container
                </>
              )}
            </button>
            <button 
              className="btn btn-ghost gap-2"
              onClick={() => navigate('/apps')}
            >
              <MdArrowBack size={20} />
              Back to Apps
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
});

export default ContainerGuard;
