import { observer } from 'mobx-react-lite';
import { agentStore } from '../../stores/AgentStore';
import { MdStop } from 'react-icons/md';

interface AgentStatusBarProps {
  onStop?: () => void;
}

const AgentStatusBar = observer(({ onStop }: AgentStatusBarProps) => {
  const statusText = agentStore.getStatusText();
  
  if (!statusText && !agentStore.showStopButton) {
    return null;
  }

  const handleStop = () => {
    // Call the provided callback which handles LLM notification
    if (onStop) {
      onStop();
    } else {
      // Fallback to basic stop if no callback provided
      agentStore.stop();
    }
  };

  return (
    <div className="flex items-center justify-between px-3 py-2 bg-base-200 border-t border-base-300">
      <div className="flex items-center gap-2">
        {agentStore.phase !== 'idle' && agentStore.phase !== 'done' && agentStore.phase !== 'stopped' && agentStore.phase !== 'error' && (
          <span className="loading loading-spinner loading-xs"></span>
        )}
        <span className="text-sm text-base-content/70">{statusText}</span>
      </div>
      
      {agentStore.showStopButton && (
        <button
          className="btn btn-ghost btn-xs gap-1 text-error hover:bg-error/10"
          onClick={handleStop}
        >
          <MdStop size={14} />
          Stop
        </button>
      )}
    </div>
  );
});

export default AgentStatusBar;
