import { observer } from 'mobx-react-lite';
import { uiStore } from '../stores/UIStore';
import { MdWarning, MdClose } from 'react-icons/md';

const DeleteStoreConfirmModal = observer(() => {
  const { deleteStoreConfirmModal } = uiStore;

  if (!deleteStoreConfirmModal.isOpen) return null;

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      uiStore.closeDeleteStoreConfirmModal();
    }
  };

  const handleConfirm = () => {
    if (deleteStoreConfirmModal.onConfirm) {
      deleteStoreConfirmModal.onConfirm();
    }
    uiStore.closeDeleteStoreConfirmModal();
  };

  const totalComponents = deleteStoreConfirmModal.affectedScreens.reduce(
    (sum, screen) => sum + screen.componentCount,
    0
  );

  return (
    <dialog className="modal modal-open" onClick={handleOverlayClick}>
      <div className="modal-box max-w-2xl">
        <div className="flex items-start gap-3 mb-4">
          <div className="flex-shrink-0 w-12 h-12 rounded-full bg-warning/20 flex items-center justify-center">
            <MdWarning size={24} className="text-warning" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold mb-1">Delete Data Store</h3>
            <p className="text-sm text-base-content/70">
              Are you sure you want to delete <span className="font-mono text-primary">{deleteStoreConfirmModal.storeName}</span>?
            </p>
          </div>
          <button
            className="btn btn-ghost btn-sm btn-square"
            onClick={() => uiStore.closeDeleteStoreConfirmModal()}
          >
            <MdClose size={18} />
          </button>
        </div>

        {deleteStoreConfirmModal.affectedScreens.length > 0 ? (
          <div className="bg-base-200 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-2 mb-3">
              <MdWarning size={18} className="text-warning" />
              <span className="font-semibold text-sm">This store is used in {deleteStoreConfirmModal.affectedScreens.length} screen(s)</span>
            </div>
            
            <div className="space-y-2 mb-3">
              {deleteStoreConfirmModal.affectedScreens.map((screen) => (
                <div key={screen.screenId} className="bg-base-100 rounded p-2 text-sm">
                  <div className="font-medium">{screen.screenName}</div>
                  <div className="text-xs text-base-content/60">
                    {screen.componentCount} component reference{screen.componentCount !== 1 ? 's' : ''} will be removed
                  </div>
                </div>
              ))}
            </div>

            <div className="alert alert-warning py-2">
              <MdWarning size={16} />
              <span className="text-xs">
                All references to this store will be cleared from {totalComponents} component{totalComponents !== 1 ? 's' : ''}.
                Components will be kept but bindings will be removed.
              </span>
            </div>
          </div>
        ) : (
          <div className="alert alert-info py-2 mb-4">
            <span className="text-xs">This store is not currently used in any screens.</span>
          </div>
        )}

        <div className="modal-action">
          <button
            className="btn btn-ghost"
            onClick={() => uiStore.closeDeleteStoreConfirmModal()}
          >
            Cancel
          </button>
          <button
            className="btn btn-error gap-2"
            onClick={handleConfirm}
          >
            <MdWarning size={18} />
            Delete Store
          </button>
        </div>
      </div>
    </dialog>
  );
});

export default DeleteStoreConfirmModal;

