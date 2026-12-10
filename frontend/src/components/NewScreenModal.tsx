import { observer } from 'mobx-react-lite';
import { componentStore } from '../stores/ComponentStore';
import { uiStore } from '../stores/UIStore';

const NewScreenModal = observer(() => {
  const handleCreateScreen = async () => {
    if (!uiStore.newScreenModal.name.trim()) {
      uiStore.setNewScreenNameError('Screen name is required');
      return;
    }
    
    const name = uiStore.newScreenModal.name.trim();
    const route = uiStore.newScreenModal.route.trim();
    
    // Clear previous errors
    uiStore.setNewScreenNameError('');
    uiStore.setNewScreenRouteError('');
    
    // Validate route format
    if (!route.startsWith('/')) {
      uiStore.setNewScreenRouteError('Route must start with /');
      return;
    }
    
    try {
      const newScreenId = await componentStore.createScreen(name, route);
      uiStore.closeNewScreenModal();
      
      // Select the new screen
      if (newScreenId) {
        uiStore.setActiveResource('screen', newScreenId);
      }
    } catch (error: any) {
      // Check if error is about name validation or route validation
      if (error.message.includes('Screen name')) {
        uiStore.setNewScreenNameError(error.message);
      } else {
        uiStore.setNewScreenRouteError(error.message || 'Failed to create screen');
      }
      console.error('Failed to create screen:', error);
    }
  };

  if (!uiStore.newScreenModal.isOpen) return null;

  return (
    <dialog
      className="modal modal-open"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          uiStore.closeNewScreenModal();
        }
      }}
    >
      <div className="modal-box">
        <h3 className="text-lg font-semibold mb-4">Create New Screen</h3>
        
        <fieldset className="fieldset w-full mb-4">
          <legend className="fieldset-legend text-xs font-medium">Screen Name</legend>
          <input
            type="text"
            className={`input input-bordered w-full ${uiStore.newScreenModal.nameError ? 'input-error' : ''}`}
            value={uiStore.newScreenModal.name}
            onChange={(e) => uiStore.setNewScreenName(e.target.value)}
            placeholder="Home"
            autoFocus
          />
          {uiStore.newScreenModal.nameError ? (
            <label className="label">
              <span className="label-text-alt text-error whitespace-normal break-words">
                {uiStore.newScreenModal.nameError}
              </span>
            </label>
          ) : (
            <label className="label">
              <span className="label-text-alt whitespace-normal break-words">
                PascalCase only (e.g., Home, AddGoal, UserProfile)
              </span>
            </label>
          )}
        </fieldset>

        <fieldset className="fieldset w-full mb-4">
          <legend className="fieldset-legend text-xs font-medium">Route</legend>
          <input
            type="text"
            className={`input input-bordered w-full ${uiStore.newScreenModal.routeError ? 'input-error' : ''}`}
            value={uiStore.newScreenModal.route}
            onChange={(e) => uiStore.setNewScreenRoute(e.target.value)}
            placeholder="/home"
          />
          {uiStore.newScreenModal.routeError ? (
            <label className="label">
              <span className="label-text-alt text-error whitespace-normal break-words">
                {uiStore.newScreenModal.routeError}
              </span>
            </label>
          ) : (
            <label className="label">
              <span className="label-text-alt whitespace-normal break-words">
                Examples: /home, /profile, /todo/:id
              </span>
            </label>
          )}
        </fieldset>

        <div className="modal-action">
          <button className="btn btn-ghost" onClick={() => uiStore.closeNewScreenModal()}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={handleCreateScreen}
            disabled={
              !uiStore.newScreenModal.name.trim() ||
              !uiStore.newScreenModal.route.trim() ||
              !!uiStore.newScreenModal.nameError ||
              !!uiStore.newScreenModal.routeError
            }
          >
            Create
          </button>
        </div>
      </div>
    </dialog>
  );
});

export default NewScreenModal;

