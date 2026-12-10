import { observer } from 'mobx-react-lite';
import { MdCheck, MdCancel } from 'react-icons/md';
import { uiStore } from '../stores/UIStore';

// Helper function to use instead of window.confirm()
export const showConfirm = (
  message: string,
  options?: {
    title?: string;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
  }
): Promise<boolean> => {
  return new Promise((resolve) => {
    uiStore.showConfirmModal({
      title: options?.title,
      message,
      confirmText: options?.confirmText,
      cancelText: options?.cancelText,
      isDanger: options?.isDanger,
      onConfirm: () => resolve(true),
      onCancel: () => resolve(false),
    });
  });
};

const ConfirmModal = observer(() => {
  const { confirmModal } = uiStore;

  if (!confirmModal.isOpen) return null;

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      uiStore.confirmModalCancel();
    }
  };

  return (
    <dialog className="modal modal-open" onClick={handleOverlayClick}>
      <div className="modal-box">
        <h3 className="text-lg font-semibold">{confirmModal.title}</h3>
        <p className="py-4">{confirmModal.message}</p>
        <div className="modal-action">
          {confirmModal.cancelText && (
            <button
              className="btn btn-ghost gap-2"
              onClick={() => uiStore.confirmModalCancel()}
            >
              <MdCancel size={18} />
              {confirmModal.cancelText}
            </button>
          )}
          <button
            className={`btn ${confirmModal.isDanger ? 'btn-error' : 'btn-primary'} gap-2`}
            onClick={() => uiStore.confirmModalConfirm()}
            autoFocus
          >
            <MdCheck size={18} />
            {confirmModal.confirmText}
          </button>
        </div>
      </div>
    </dialog>
  );
});

export default ConfirmModal;
