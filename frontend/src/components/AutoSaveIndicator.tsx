import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { MdCheckCircle, MdError, MdCloudOff } from 'react-icons/md';
import { uiStore } from '../stores/UIStore';

const AutoSaveIndicator = observer(() => {
  const [timeAgo, setTimeAgo] = useState<string>('');

  useEffect(() => {
    if (uiStore.autoSave.status !== 'saved' || !uiStore.autoSave.lastSavedAt) {
      setTimeAgo('');
      return;
    }

    const updateTimeAgo = () => {
      const now = Date.now();
      const diff = now - uiStore.autoSave.lastSavedAt!;
      const seconds = Math.floor(diff / 1000);

      if (seconds < 5) {
        setTimeAgo('now');
      } else if (seconds < 60) {
        setTimeAgo(`${seconds}s ago`);
      } else if (seconds < 3600) {
        const minutes = Math.floor(seconds / 60);
        setTimeAgo(`${minutes}m ago`);
      } else {
        const hours = Math.floor(seconds / 3600);
        setTimeAgo(`${hours}h ago`);
      }
    };

    updateTimeAgo();
    const interval = setInterval(updateTimeAgo, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uiStore.autoSave.status, uiStore.autoSave.lastSavedAt]);

  if (uiStore.autoSave.status === 'idle') {
    return null;
  }

  return (
    <div className="flex items-center gap-1">
      {uiStore.autoSave.status === 'saving' && (
        <div className="badge badge-ghost badge-xs gap-1 text-base-content/70">
          <span className="loading loading-spinner loading-xs"></span>
          <span className="text-[10px]">Saving</span>
        </div>
      )}

      {uiStore.autoSave.status === 'saved' && (
        <div className="badge badge-ghost badge-xs gap-0.5 text-base-content/70" title={`Last saved: ${new Date(uiStore.autoSave.lastSavedAt!).toLocaleTimeString()}`}>
          <MdCheckCircle size={12} className="text-success" />
          <span className="text-[10px]">{timeAgo}</span>
        </div>
      )}

      {uiStore.autoSave.status === 'error' && (
        <div className="badge badge-error badge-xs gap-0.5 text-error-content">
          <MdError size={12} />
          <span className="text-[10px]">Failed</span>
        </div>
      )}

      {uiStore.autoSave.status === 'offline' && (
        <div className="badge badge-warning badge-xs gap-0.5 text-warning-content">
          <MdCloudOff size={12} />
          <span className="text-[10px]">Offline</span>
        </div>
      )}
    </div>
  );
});

export default AutoSaveIndicator;

