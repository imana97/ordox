import { observer } from 'mobx-react-lite';
import { useState, useEffect, useRef } from 'react';
import { componentStore } from '../../stores/ComponentStore';
import { appStore } from '../../stores/AppStore';
import PropertyGroup from './PropertyGroup';
import StyleEditor from './StyleEditor';
import ScreenLifecycleEditor from './ScreenLifecycleEditor';
import MethodBindingDropdown from './MethodBindingDropdown';
import { showToast } from '../../utils/toast';
import { MdAdd, MdClose } from 'react-icons/md';

interface ScreenSettingsProps {
  activeTab: 'properties' | 'lifecycle';
}

const ScreenSettings = observer(({ activeTab }: ScreenSettingsProps) => {
  const screen = componentStore.activeScreen;
  const [nameValue, setNameValue] = useState(screen?.name || '');
  const [nameError, setNameError] = useState('');
  const [routeValue, setRouteValue] = useState(screen?.route || '');
  const [routeError, setRouteError] = useState('');
  const [showRouteHandlerDropdown, setShowRouteHandlerDropdown] = useState(false);
  const routeHandlerButtonRef = useRef<HTMLButtonElement>(null);

  // Update values when screen changes
  useEffect(() => {
    if (screen) {
      setNameValue(screen.name);
      setRouteValue(screen.route);
      setNameError('');
      setRouteError('');
    }
  }, [screen?.id]);

  const handleNameChange = (value: string) => {
    setNameValue(value);
    setNameError(''); // Clear error while typing
  };

  const validateAndSaveName = async () => {
    if (!screen || !appStore.canEdit) return;

    const trimmedName = nameValue.trim();

    if (!trimmedName) {
      setNameError('Screen name cannot be empty');
      return;
    }

    // If name hasn't changed, don't save
    if (trimmedName === screen.name) {
      return;
    }

    try {
      await componentStore.updateScreen(screen.id, { name: trimmedName });
      showToast('Screen name updated', 'success');
      setNameError('');
    } catch (error: any) {
      console.error('Failed to update name:', error);
      setNameError(error.message || 'Failed to update name');
    }
  };

  const handleRouteChange = (value: string) => {
    setRouteValue(value);
    setRouteError(''); // Clear error while typing
  };

  const validateAndSaveRoute = async () => {
    if (!screen || !appStore.canEdit) return;

    const trimmedRoute = routeValue.trim();

    // Validate route
    if (!trimmedRoute.startsWith('/')) {
      setRouteError('Route must start with /');
      return;
    }

    // Check for duplicates
    const duplicate = componentStore.screens.find(
      s => s.id !== screen.id && s.route === trimmedRoute
    );

    if (duplicate) {
      setRouteError(`Route already used by "${duplicate.name}"`);
      return;
    }

    // If route hasn't changed, don't save
    if (trimmedRoute === screen.route) {
      return;
    }

    try {
      await componentStore.updateScreen(screen.id, { route: trimmedRoute });
      showToast('Route updated', 'success');
      setRouteError('');
    } catch (error) {
      console.error('Failed to update route:', error);
      showToast('Failed to update route', 'error');
    }
  };

  if (!screen) return null;

  const publishedStores = componentStore.customDataStores.filter(s => s.status === 'published');
  const selectedStores = Array.isArray(screen.stores) ? screen.stores : [];

  const handleStoreToggle = async (storeName: string) => {
    if (!appStore.canEdit) return;

    const currentStores = Array.isArray(screen.stores) ? screen.stores : [];
    const newStores = currentStores.includes(storeName)
      ? currentStores.filter(s => s !== storeName)
      : [...currentStores, storeName];

    try {
      await componentStore.updateScreen(screen.id, { stores: newStores });
      showToast(
        currentStores.includes(storeName) ? 'Store removed from screen' : 'Store added to screen',
        'success'
      );
    } catch (error) {
      console.error('Failed to update screen stores:', error);
      showToast('Failed to update stores', 'error');
    }
  };

  // Parse route handler to extract bound method
  const parseRouteHandler = (handlerCode: string): { storeName: string; methodName: string } | null => {
    if (!handlerCode.trim()) return null;
    
    // Match pattern like "(navigation, route) => { StoreName.methodName(navigation, route); }"
    const pattern = /(\w+)\.(\w+)\([^)]*\)/;
    const match = handlerCode.match(pattern);
    
    if (match) {
      return {
        storeName: match[1],
        methodName: match[2],
      };
    }
    
    return null;
  };

  // Generate route handler code
  const generateRouteHandler = (storeName: string, methodName: string): string => {
    return `(navigation, route) => { ${storeName}.${methodName}(navigation, route); }`;
  };

  const handleAddRouteHandler = (storeName: string, methodName: string) => {
    if (!appStore.canEdit) return;
    
    const newCode = generateRouteHandler(storeName, methodName);
    
    // Update screen lifecycle events with onRouteChange event
    const updatedEvents = {
      ...(screen.lifecycleEvents || {}),
      onRouteChange: newCode,
    };
    
    componentStore.updateScreenLifecycleEvents(screen.id, updatedEvents);
    showToast('Route handler bound', 'success');
  };

  const handleRemoveRouteHandler = () => {
    if (!appStore.canEdit) return;
    
    const updatedEvents = { ...(screen.lifecycleEvents || {}) };
    delete updatedEvents.onRouteChange;
    
    componentStore.updateScreenLifecycleEvents(screen.id, updatedEvents);
    showToast('Route handler removed', 'success');
  };

  const routeHandler = parseRouteHandler(screen.lifecycleEvents?.onRouteChange || '');

  return (
    <>
      {/* Properties Tab */}
      {activeTab === 'properties' && (
        <>
          <PropertyGroup title="Stores">
            <p className="text-xs text-base-content/60 mb-2">
              Select which stores should be available to all components in this screen.
            </p>
            
            <div className="space-y-1">
              {/* Theme Store (built-in) */}
              <div>
                <label className="flex items-center gap-2 cursor-pointer hover:bg-base-200 p-2 rounded">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm"
                    checked={selectedStores.includes('theme')}
                    onChange={() => handleStoreToggle('theme')}
                    disabled={!appStore.canEdit}
                  />
                  <span className="text-sm">theme</span>
                  <span className="badge badge-sm badge-primary ml-auto">Built-in</span>
                </label>
              </div>

              {/* NavigationService (built-in) */}
              <div>
                <label className="flex items-center gap-2 cursor-pointer hover:bg-base-200 p-2 rounded">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm"
                    checked={selectedStores.includes('NavigationService')}
                    onChange={() => handleStoreToggle('NavigationService')}
                    disabled={!appStore.canEdit}
                  />
                  <span className="text-sm">NavigationService</span>
                  <span className="badge badge-sm badge-primary ml-auto">Built-in</span>
                </label>
              </div>

              {/* Custom Data Stores */}
              {publishedStores.length === 0 ? (
                <div className="text-xs text-base-content/60 italic pl-2 pt-2">
                  No custom stores available. Create and publish a store in App Settings → Data Stores.
                </div>
              ) : (
                <>
                  {publishedStores.map(store => {
                    const isSelected = selectedStores.includes(store.name);
                    return (
                      <div key={store._id}>
                        <label className="flex items-center gap-2 cursor-pointer hover:bg-base-200 p-2 rounded">
                          <input
                            type="checkbox"
                            className="checkbox checkbox-sm"
                            checked={isSelected}
                            onChange={() => handleStoreToggle(store.name)}
                            disabled={!appStore.canEdit}
                          />
                          <span className="text-sm">{store.name}</span>
                        </label>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
            
            {selectedStores.length > 0 && (
              <div className="mt-3 p-2 bg-base-200 rounded text-xs">
                <div className="font-medium mb-1">Available as:</div>
                <div className="space-y-1">
                  {selectedStores.map(name => (
                    <div key={name} className="font-mono text-primary">
                      {name === 'theme' 
                        ? 'theme (via useThemeStore())' 
                        : name === 'NavigationService'
                        ? 'NavigationService (imported directly)'
                        : `${name} (via use${name}Store())`
                      }
                    </div>
                  ))}
                </div>
              </div>
            )}
          </PropertyGroup>

          <PropertyGroup title="Screen Info">
            <fieldset className="fieldset w-full">
              <legend className="fieldset-legend text-xs font-medium">Screen Name</legend>
              <div className="flex gap-2">
                <input
                  type="text"
                  className={`input input-sm w-full ${nameError ? 'input-error' : ''}`}
                  value={nameValue}
                  onChange={(e) => handleNameChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      validateAndSaveName();
                    }
                  }}
                  placeholder="Screen 1"
                  disabled={!appStore.canEdit}
                />
                <button
                  className="btn btn-sm btn-primary"
                  onClick={validateAndSaveName}
                  disabled={!appStore.canEdit || !nameValue.trim() || nameValue === screen.name}
                  title="Update screen name"
                >
                  Update
                </button>
              </div>
              {nameError && (
                <label className="label">
                  <span className="label-text-alt text-error whitespace-normal break-words">{nameError}</span>
                </label>
              )}
              {!nameError && (
                <label className="label">
                  <span className="label-text-alt whitespace-normal break-words">Letters, numbers, spaces, hyphens, and underscores only</span>
                </label>
              )}
            </fieldset>

            <fieldset className="fieldset w-full">
              <legend className="fieldset-legend text-xs font-medium">Route Path</legend>
              <div className="flex gap-2">
                <input
                  type="text"
                  className={`input input-sm w-full ${routeError ? 'input-error' : ''}`}
                  value={routeValue}
                  onChange={(e) => handleRouteChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      validateAndSaveRoute();
                    }
                  }}
                  placeholder="/home"
                  disabled={!appStore.canEdit}
                />
                <button
                  className="btn btn-sm btn-primary"
                  onClick={validateAndSaveRoute}
                  disabled={!appStore.canEdit || !routeValue.trim() || routeValue === screen.route}
                  title="Update route"
                >
                  Update
                </button>
              </div>
              {routeError && (
                <label className="label">
                  <span className="label-text-alt text-error whitespace-normal break-words">{routeError}</span>
                </label>
              )}
              {!routeError && (
                <label className="label">
                  <span className="label-text-alt whitespace-normal break-words">Examples: /home, /profile, /todo/:id</span>
                </label>
              )}

              {/* Route Handler Binding */}
              <div className="mt-3">
                <div className="text-xs font-medium text-base-content/70 mb-2">
                  Route Change Handler
                </div>
                <p className="text-xs text-base-content/60 mb-2">
                  Bind a method to be called when route parameters change (receives navigation and route)
                </p>
                
                {/* Bound Handler Display */}
                {routeHandler && (
                  <div className="bg-base-200 rounded px-2 py-1 mb-2 flex items-center justify-between">
                    <code className="text-xs font-mono text-primary">
                      {routeHandler.storeName}.{routeHandler.methodName}(navigation, route)
                    </code>
                    <button
                      className="btn btn-xs btn-ghost btn-circle"
                      onClick={handleRemoveRouteHandler}
                      disabled={!appStore.canEdit}
                      title="Remove handler"
                    >
                      <MdClose size={12} />
                    </button>
                  </div>
                )}

                {/* Bind Button */}
                {!routeHandler && (
                  <button
                    ref={routeHandlerButtonRef}
                    className="btn btn-xs btn-primary gap-1 w-full"
                    onClick={() => setShowRouteHandlerDropdown(true)}
                    disabled={!appStore.canEdit}
                  >
                    <MdAdd size={14} />
                    Bind Method
                  </button>
                )}

                {/* Method Binding Dropdown */}
                {showRouteHandlerDropdown && (
                  <MethodBindingDropdown
                    componentId="__root_view__"
                    onSelect={(storeName, methodName) => {
                      handleAddRouteHandler(storeName, methodName);
                      setShowRouteHandlerDropdown(false);
                    }}
                    isOpen={true}
                    onClose={() => setShowRouteHandlerDropdown(false)}
                    anchorRef={
                      {
                        current: routeHandlerButtonRef.current,
                      } as React.RefObject<HTMLElement>
                    }
                  />
                )}
              </div>
            </fieldset>
          </PropertyGroup>

          <PropertyGroup title="Canvas Style">
            <p className="text-xs text-base-content/60 mb-2">
              Edit the style of the main canvas container that wraps all components.
            </p>
            <StyleEditor />
          </PropertyGroup>
        </>
      )}

      {/* Lifecycle Tab */}
      {activeTab === 'lifecycle' && (
        <ScreenLifecycleEditor />
      )}
    </>
  );
});

export default ScreenSettings;

