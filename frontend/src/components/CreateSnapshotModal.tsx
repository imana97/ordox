import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { MdClose, MdSave } from 'react-icons/md';
import { uiStore } from '../stores/UIStore';
import { parseService } from '../services/ParseService';
import { showToast } from '../utils/toast';
import { appStore } from '../stores/AppStore';

const CreateSnapshotModal = observer(() => {
  const [message, setMessage] = useState('');
  const [creating, setCreating] = useState(false);

  if (!uiStore.createSnapshotModal.isOpen) return null;

  const handleCreate = async () => {
    if (!message.trim()) {
      showToast('Snapshot message is required', 'error');
      return;
    }

    if (!appStore.currentApp) return;

    setCreating(true);
    try {
      await parseService.createSnapshot(
        appStore.currentApp._id,
        message.trim()
      );
      showToast('Snapshot created successfully', 'success');
      setMessage('');
      uiStore.closeCreateSnapshotModal();
    } catch (error: any) {
      console.error('Failed to create snapshot:', error);
      showToast(error.response?.data?.error || 'Failed to create snapshot', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !creating) {
      uiStore.closeCreateSnapshotModal();
      setMessage('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleCreate();
    }
  };

  return (
    <dialog className="modal modal-open" onClick={handleOverlayClick}>
      <div className="modal-box">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Create Snapshot</h3>
          <button
            className="btn btn-ghost btn-square btn-sm"
            onClick={() => {
              uiStore.closeCreateSnapshotModal();
              setMessage('');
            }}
            disabled={creating}
          >
            <MdClose size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <p className="text-sm text-base-content/70">
            Create a snapshot of the current app state. You can revert to this snapshot later.
          </p>

          <fieldset className="fieldset w-full">
            <legend className="fieldset-legend text-xs font-medium">Snapshot Message</legend>
            <textarea
              className="textarea textarea-bordered w-full h-24 text-sm"
              placeholder="Describe what changed in this version..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={creating}
              autoFocus
            />
          </fieldset>

          <div className="text-xs text-base-content/60">
            <strong>Tip:</strong> Press Cmd/Ctrl + Enter to create snapshot quickly
          </div>
        </div>

        <div className="modal-action">
          <button
            className="btn btn-ghost"
            onClick={() => {
              uiStore.closeCreateSnapshotModal();
              setMessage('');
            }}
            disabled={creating}
          >
            Cancel
          </button>
          <button
            className="btn btn-primary gap-2"
            onClick={handleCreate}
            disabled={creating || !message.trim()}
          >
            {creating ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                Creating...
              </>
            ) : (
              <>
                <MdSave size={18} />
                Create Snapshot
              </>
            )}
          </button>
        </div>
      </div>
    </dialog>
  );
});

export default CreateSnapshotModal;

