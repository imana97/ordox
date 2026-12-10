import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { MdClose, MdCheck, MdCancel } from 'react-icons/md';
import { DiffEditor } from '@monaco-editor/react';
import { uiStore } from '../stores/UIStore';
import { componentStore } from '../stores/ComponentStore';
import { appStore } from '../stores/AppStore';
import { showToast } from '../utils/toast';

const DataStorePublishModal = observer(() => {
  const [isApplying, setIsApplying] = useState(false);
  const { dataStorePublishModal } = uiStore;

  if (!dataStorePublishModal.isOpen) return null;

  const handleAcceptAll = async () => {
    if (!dataStorePublishModal.storeId) return;

    setIsApplying(true);
    try {
      await componentStore.applyReview(
        appStore.currentApp!._id,
        dataStorePublishModal.storeId,
        dataStorePublishModal.improvedCode
      );
      showToast('AI suggestions applied to draft!', 'success');
      uiStore.closeDataStorePublishModal();
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || error.message || 'Failed to apply suggestions';
      showToast(errorMessage, 'error');
    } finally {
      setIsApplying(false);
    }
  };

  const handleRejectAll = () => {
    uiStore.closeDataStorePublishModal();
  };

  const handleClose = () => {
    if (!isApplying) {
      uiStore.closeDataStorePublishModal();
    }
  };

  const hasImprovements =
    dataStorePublishModal.suggestions.length > 0 &&
    dataStorePublishModal.originalCode !== dataStorePublishModal.improvedCode;

  return (
    <dialog className="modal modal-open">
      <div className="modal-box max-w-7xl max-h-[90vh] w-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">AI Code Review</h3>
          <button
            onClick={handleClose}
            className="btn btn-sm btn-circle btn-ghost"
            disabled={isApplying}
          >
            <MdClose size={20} />
          </button>
        </div>

        {/* AI Suggestions */}
        {hasImprovements && (
          <div className="mb-4">
            <h4 className="text-sm font-semibold mb-2">AI Suggestions:</h4>
            <ul className="text-sm space-y-1 list-disc list-inside bg-base-200 p-3 rounded">
              {dataStorePublishModal.suggestions.map((suggestion, i) => (
                <li key={i}>{suggestion}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Diff Editor */}
        {hasImprovements ? (
          <div className="flex-1 overflow-hidden border border-base-300 rounded">
            <DiffEditor
              original={dataStorePublishModal.originalCode}
              modified={dataStorePublishModal.improvedCode}
              language="javascript"
              theme="vs-dark"
              options={{
                readOnly: true,
                minimap: { enabled: false },
                fontSize: 13,
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                renderSideBySide: false, // Inline diff view
                enableSplitViewResizing: false,
              }}
            />
          </div>
        ) : (
          <div className="alert alert-info">
            <MdCheck size={20} />
            <span>No improvements suggested. Your code looks good!</span>
          </div>
        )}

        {/* Footer */}
        <div className="modal-action mt-4">
          <button
            className="btn btn-ghost gap-2"
            onClick={handleRejectAll}
            disabled={isApplying}
          >
            <MdCancel size={18} />
            Reject All
          </button>
          {hasImprovements && (
            <button
              className="btn btn-primary gap-2"
              onClick={handleAcceptAll}
              disabled={isApplying}
            >
              {isApplying ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  Applying...
                </>
              ) : (
                <>
                  <MdCheck size={18} />
                  Accept All Changes
                </>
              )}
            </button>
          )}
        </div>
      </div>
      <form method="dialog" className="modal-backdrop" onClick={handleClose}>
        <button>close</button>
      </form>
    </dialog>
  );
});

export default DataStorePublishModal;

