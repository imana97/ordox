import { observer } from 'mobx-react-lite';
import { useEffect, useRef } from 'react';
import { MdClose } from 'react-icons/md';
import { uiStore } from '../stores/UIStore';

const ImagePreviewModal = observer(() => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (uiStore.showImagePreview) {
      dialog.showModal();
    } else {
      dialog.close();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uiStore.showImagePreview]);

  const handleClose = () => {
    uiStore.closeImagePreview();
  };

  const handleOverlayClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const rect = dialog.getBoundingClientRect();
    const isInDialog =
      rect.top <= e.clientY &&
      e.clientY <= rect.top + rect.height &&
      rect.left <= e.clientX &&
      e.clientX <= rect.left + rect.width;

    if (!isInDialog) {
      handleClose();
    }
  };

  const handleCancel = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault(); // Prevent default cancel behavior
    handleClose(); // Use our close handler to sync state
  };

  if (!uiStore.previewImageUrl) return null;

  return (
    <dialog 
      ref={dialogRef} 
      className="modal" 
      onClick={handleOverlayClick}
      onCancel={handleCancel}
    >
      <div className="modal-box max-w-7xl w-full h-[90vh] p-0 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-base-300">
          <h3 className="text-lg font-semibold truncate">
            {uiStore.previewImageName}
          </h3>
          <button
            className="btn btn-sm btn-circle btn-ghost"
            onClick={handleClose}
          >
            <MdClose size={20} />
          </button>
        </div>

        {/* Image Container */}
        <div className="flex items-center justify-center w-full h-[calc(100%-4rem)] p-4 bg-base-200">
          <img
            src={uiStore.previewImageUrl}
            alt={uiStore.previewImageName || 'Preview'}
            className="max-w-full max-h-full object-contain"
          />
        </div>
      </div>
    </dialog>
  );
});

export default ImagePreviewModal;

