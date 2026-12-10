import { observer } from 'mobx-react-lite';
import { useState, useEffect } from 'react';
import { MdClose, MdDelete, MdDownload, MdOpenInNew } from 'react-icons/md';
import { uiStore } from '../stores/UIStore';
import { appStore } from '../stores/AppStore';
import { parseService } from '../services/ParseService';

interface Screenshot {
  id: string;
  screenName: string;
  width: number;
  height: number;
  url: string;
  createdAt: Date;
}

const ScreenshotsModal = observer(() => {
  const [screenshots, setScreenshots] = useState<Screenshot[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  useEffect(() => {
    if (uiStore.showScreenshotsModal) {
      loadScreenshots();
    }
  }, [uiStore.showScreenshotsModal]);

  const loadScreenshots = async () => {
    const appId = appStore.currentApp?._id;
    if (!appId) return;

    setIsLoading(true);
    try {
      const result = await parseService.getScreenshots(appId, 50);
      setScreenshots(result.screenshots);
    } catch (error) {
      console.error('Failed to load screenshots:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (screenshotId: string) => {
    const appId = appStore.currentApp?._id;
    if (!appId || !appStore.isOwner) return;

    if (!confirm('Delete this screenshot?')) return;

    setIsDeleting(screenshotId);
    try {
      await parseService.deleteScreenshot(appId, screenshotId);
      setScreenshots(screenshots.filter(s => s.id !== screenshotId));
    } catch (error) {
      console.error('Failed to delete screenshot:', error);
      alert('Failed to delete screenshot');
    } finally {
      setIsDeleting(null);
    }
  };

  const handleDownload = (screenshot: Screenshot) => {
    const link = document.createElement('a');
    link.href = screenshot.url;
    link.download = `${screenshot.screenName}-${screenshot.width}x${screenshot.height}.png`;
    link.click();
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      uiStore.closeScreenshotsModal();
    }
  };

  if (!uiStore.showScreenshotsModal) return null;

  return (
    <dialog className="modal modal-open" onClick={handleOverlayClick}>
      <div className="modal-box max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">App Screenshots</h3>
          <button
            className="btn btn-ghost btn-sm btn-square"
            onClick={() => uiStore.closeScreenshotsModal()}
          >
            <MdClose size={20} />
          </button>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        ) : screenshots.length === 0 ? (
          <div className="text-center py-12 text-base-content/60">
            <p>No screenshots yet</p>
            <p className="text-xs mt-2">Use the camera button in the toolbar to capture screenshots</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto">
            {screenshots.map((screenshot) => (
              <div
                key={screenshot.id}
                className="card bg-base-200 shadow-sm hover:shadow-md transition-shadow"
              >
                <figure className="bg-base-300">
                  <img
                    src={screenshot.url}
                    alt={screenshot.screenName}
                    className="w-full h-auto max-h-64 object-contain cursor-pointer"
                    onClick={() => window.open(screenshot.url, '_blank')}
                  />
                </figure>
                <div className="card-body p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm truncate">{screenshot.screenName}</h4>
                      <p className="text-xs text-base-content/60">
                        {screenshot.width}×{screenshot.height}
                      </p>
                      <p className="text-xs text-base-content/60">
                        {new Date(screenshot.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button
                        className="btn btn-xs btn-ghost btn-square"
                        onClick={() => window.open(screenshot.url, '_blank')}
                        title="Open in new tab"
                      >
                        <MdOpenInNew size={14} />
                      </button>
                      <button
                        className="btn btn-xs btn-ghost btn-square"
                        onClick={() => handleDownload(screenshot)}
                        title="Download"
                      >
                        <MdDownload size={14} />
                      </button>
                      {appStore.isOwner && (
                        <button
                          className="btn btn-xs btn-ghost btn-square text-error"
                          onClick={() => handleDelete(screenshot.id)}
                          disabled={isDeleting === screenshot.id}
                          title="Delete"
                        >
                          {isDeleting === screenshot.id ? (
                            <span className="loading loading-spinner loading-xs"></span>
                          ) : (
                            <MdDelete size={14} />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="modal-action">
          <button
            className="btn btn-ghost"
            onClick={() => uiStore.closeScreenshotsModal()}
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
});

export default ScreenshotsModal;




