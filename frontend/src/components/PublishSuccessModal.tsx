import { observer } from 'mobx-react-lite';
import { MdCheck } from 'react-icons/md';
import { uiStore } from '../stores/UIStore';

const PublishSuccessModal = observer(() => {
  const { publishSuccessModal } = uiStore;

  if (!publishSuccessModal.isOpen) return null;

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      uiStore.closePublishSuccessModal();
    }
  };

  return (
    <dialog className="modal modal-open" onClick={handleOverlayClick}>
      <div className="modal-box">
        <h3 className="text-lg font-semibold">App Published Successfully</h3>
        <div className="py-4">
          <p className="mb-2">Your app has been published to:</p>
          <a
            href={publishSuccessModal.appUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="link link-primary break-all"
          >
            {publishSuccessModal.appUrl}
          </a>
        </div>
        <div className="modal-action">
          <button
            className="btn btn-primary gap-2"
            onClick={() => uiStore.closePublishSuccessModal()}
            autoFocus
          >
            <MdCheck size={18} />
            OK
          </button>
        </div>
      </div>
    </dialog>
  );
});

export default PublishSuccessModal;

