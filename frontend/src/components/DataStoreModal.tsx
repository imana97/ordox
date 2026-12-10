import { observer } from 'mobx-react-lite';
import { useState, useEffect } from 'react';
import { MdClose } from 'react-icons/md';
import { uiStore } from '../stores/UIStore';
import { componentStore } from '../stores/ComponentStore';
import { appStore } from '../stores/AppStore';
import { showToast } from '../utils/toast';

const DataStoreModal = observer(() => {
  const [storeName, setStoreName] = useState('');
  const [description, setDescription] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const { dataStoreModal } = uiStore;

  // Reset state when modal opens/closes
  useEffect(() => {
    if (!dataStoreModal.isOpen) {
      setStoreName('');
      setDescription('');
    }
  }, [dataStoreModal.isOpen]);

  const validatePascalCase = (name: string): boolean => {
    const pascalCaseRegex = /^[A-Z][a-zA-Z0-9]*$/;
    return pascalCaseRegex.test(name);
  };

  const handleGenerate = async () => {
    if (!storeName.trim()) {
      showToast('Please provide a store name', 'error');
      return;
    }

    if (!validatePascalCase(storeName)) {
      showToast('Store name must be PascalCase (e.g., UserGames, not userGames)', 'error');
      return;
    }

    setIsGenerating(true);
    try {
      const newStore = await componentStore.createDataStore(
        appStore.currentApp!._id,
        storeName.trim(),
        description.trim() || ''
      );
      showToast('Data store created successfully!', 'success');
      uiStore.closeDataStoreModal();
      
      // Switch to the new store in the editor
      if (newStore?._id) {
        uiStore.setActiveResource('store', newStore._id);
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || error.message || 'Failed to create store';
      showToast(errorMessage, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClose = () => {
    if (!isGenerating) {
      uiStore.closeDataStoreModal();
    }
  };

  if (!dataStoreModal.isOpen) return null;

  return (
    <dialog className="modal modal-open">
      <div className="modal-box max-w-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">Create Data Store</h3>
          <button
            onClick={handleClose}
            className="btn btn-sm btn-circle btn-ghost"
            disabled={isGenerating}
          >
            <MdClose size={20} />
          </button>
        </div>

        <div className="space-y-4">
          {/* Store Name */}
          <fieldset className="fieldset w-full">
            <legend className="fieldset-legend">
              Store Name <span className="text-error">*</span>
            </legend>
            <input
              type="text"
              placeholder="UserGames"
              className={`input w-full ${!validatePascalCase(storeName) && storeName ? 'input-error' : ''}`}
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              disabled={isGenerating}
            />
            <label className="label">
              <span className="label-text-alt text-xs">
                Must be PascalCase: start with capital letter (e.g., UserGames ✓, userGames ✗)
              </span>
            </label>
          </fieldset>

          {/* Description */}
          <fieldset className="fieldset w-full">
            <legend className="fieldset-legend">Description</legend>
            <textarea
              placeholder="Optional: Add documentation for this store"
              className="textarea textarea-bordered w-full h-24"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isGenerating}
            />
            <label className="label">
              <span className="label-text-alt text-xs">Optional documentation</span>
            </label>
          </fieldset>
        </div>

        {/* Footer */}
        <div className="modal-action mt-6">
          <button
            className="btn btn-ghost"
            onClick={handleClose}
            disabled={isGenerating}
          >
            Cancel
          </button>
          <button
            className="btn btn-primary w-32"
            onClick={handleGenerate}
            disabled={isGenerating || !storeName.trim()}
          >
            {isGenerating ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                Creating...
              </>
            ) : (
              'Create'
            )}
          </button>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop" onClick={handleClose}>
        <button>close</button>
      </form>
    </dialog>
  );
});

export default DataStoreModal;
