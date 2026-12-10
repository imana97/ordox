import { observer } from 'mobx-react-lite';
import { useState, useEffect } from 'react';
import { MdClose, MdHistory, MdRestore } from 'react-icons/md';
import { uiStore } from '../stores/UIStore';
import { parseService } from '../services/ParseService';
import { showToast } from '../utils/toast';
import { appStore } from '../stores/AppStore';

interface Snapshot {
  id: string;
  commitHash: string;
  message: string;
  author: string;
  summary: {
    screens: number;
    dataStores: number;
    themes: number;
    components: number;
  };
  createdAt: string;
}

const SnapshotsModal = observer(() => {
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedSnapshot, setSelectedSnapshot] = useState<string | null>(null);
  const [revertMode, setRevertMode] = useState<'hard' | 'soft' | null>(null);
  const [reverting, setReverting] = useState(false);

  useEffect(() => {
    if (uiStore.snapshotsModal.isOpen && appStore.currentApp) {
      loadSnapshots();
    }
  }, [uiStore.snapshotsModal.isOpen]);

  const loadSnapshots = async () => {
    if (!appStore.currentApp) return;
    
    setLoading(true);
    try {
      const response = await parseService.listSnapshots(appStore.currentApp._id);
      setSnapshots(response.snapshots || []);
    } catch (error: any) {
      console.error('Failed to load snapshots:', error);
      showToast('Failed to load snapshots', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRevert = async () => {
    if (!selectedSnapshot || !appStore.currentApp) return;

    const isHardRevert = revertMode === 'hard';
    setReverting(true);
    try {
      await parseService.restoreSnapshot(
        appStore.currentApp._id,
        selectedSnapshot,
        isHardRevert
      );
      showToast('Reverted to snapshot successfully. Reloading...', 'success');
      
      // Reload the page to sync with reverted state
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (error: any) {
      console.error('Failed to revert:', error);
      showToast(error.message || 'Failed to revert to snapshot', 'error');
      setReverting(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !reverting && !revertMode) {
      uiStore.closeSnapshotsModal();
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: 'numeric'
    }).format(date);
  };

  if (!uiStore.snapshotsModal.isOpen) return null;

  // Show revert confirmation
  if (selectedSnapshot) {
    const snapshot = snapshots.find(s => s.id === selectedSnapshot);
    const isHardRevert = revertMode === 'hard';
    
    return (
      <dialog className="modal modal-open" onClick={handleOverlayClick}>
        <div className="modal-box">
          <h3 className="text-lg font-semibold mb-4">Restore Snapshot</h3>
          
          <div className="space-y-4">
            <p className="text-sm text-base-content/70">
              You are about to restore to:
            </p>
            
            <div className="bg-base-200 p-3 rounded-lg">
              <div className="font-medium text-sm">{snapshot?.message}</div>
              <div className="text-xs text-base-content/60 mt-1">
                {formatDate(snapshot?.createdAt || '')} • {snapshot?.author}
              </div>
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="checkbox checkbox-error"
                checked={isHardRevert}
                onChange={(e) => setRevertMode(e.target.checked ? 'hard' : 'soft')}
                disabled={reverting}
              />
              <div>
                <span className="font-medium text-sm">Hard revert</span>
                <p className="text-xs text-base-content/60">
                  Permanently reset - all changes since this snapshot will be lost
                </p>
              </div>
            </label>

            {!isHardRevert && (
              <div className="text-xs text-base-content/60 bg-base-200 p-2 rounded">
                Current changes will be preserved in history as a new snapshot.
              </div>
            )}
          </div>

          <div className="modal-action">
            <button
              className="btn btn-ghost"
              onClick={() => {
                setRevertMode(null);
                setSelectedSnapshot(null);
              }}
              disabled={reverting}
            >
              Cancel
            </button>
            <button
              className={`btn gap-2 ${isHardRevert ? 'btn-error' : 'btn-primary'}`}
              onClick={handleRevert}
              disabled={reverting}
            >
              {reverting ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Restoring...
                </>
              ) : (
                <>
                  <MdRestore size={18} />
                  Restore
                </>
              )}
            </button>
          </div>
        </div>
      </dialog>
    );
  }

  return (
    <dialog className="modal modal-open" onClick={handleOverlayClick}>
      <div className="modal-box max-w-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <MdHistory size={22} />
            Snapshots
          </h3>
          <button
            className="btn btn-ghost btn-square btn-sm"
            onClick={() => uiStore.closeSnapshotsModal()}
          >
            <MdClose size={20} />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        ) : snapshots.length === 0 ? (
          <div className="text-center py-12 text-base-content/60">
            <MdHistory size={48} className="mx-auto mb-3 opacity-30" />
            <p>No snapshots yet</p>
            <p className="text-sm mt-1">Create your first snapshot to save your app state</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {snapshots.map((snapshot) => (
              <div
                key={snapshot.id}
                className="bg-base-200 p-4 rounded-lg hover:bg-base-300 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm mb-1">{snapshot.message}</div>
                    <div className="text-xs text-base-content/60 space-y-0.5">
                      <div>{formatDate(snapshot.createdAt)} • {snapshot.author}</div>
                      <div className="flex items-center gap-3 mt-1">
                        <span>{snapshot.summary.screens} screens</span>
                        <span>{snapshot.summary.dataStores} stores</span>
                        <span>{snapshot.summary.themes} themes</span>
                        <span>{snapshot.summary.components} components</span>
                      </div>
                      <div className="font-mono text-[10px] opacity-50">{snapshot.commitHash.substring(0, 7)}</div>
                    </div>
                  </div>
                  
                  <button
                    className="btn btn-sm btn-outline btn-primary"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSnapshot(snapshot.id);
                      setRevertMode('soft');
                    }}
                  >
                    <MdRestore size={16} />
                    Restore
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="modal-action">
          <button
            className="btn btn-ghost"
            onClick={() => uiStore.closeSnapshotsModal()}
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
});

export default SnapshotsModal;

