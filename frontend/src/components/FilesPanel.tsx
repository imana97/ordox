import { observer } from 'mobx-react-lite';
import { useRef, useEffect } from 'react';
import { reaction } from 'mobx';
import {
  MdKeyboardDoubleArrowLeft,
  MdKeyboardDoubleArrowRight,
  MdAdd,
  MdExpandMore,
  MdChevronRight,
  MdMonitor,
  MdStorage,
  MdWidgets,
  MdImage,
  MdContentCopy,
  MdDelete,
  MdVisibility,
} from 'react-icons/md';
import { componentStore, ROOT_VIEW_ID } from '../stores/ComponentStore';
import { appStore } from '../stores/AppStore';
import { uiStore, type ResourceType } from '../stores/UIStore';
import { showConfirm } from './ConfirmModal';

const FilesPanel = observer(() => {
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(0);

  // Close context menu on click outside
  useEffect(() => {
    const disposer = reaction(
      () => uiStore.filesPanelContextMenu,
      (contextMenu) => {
        if (contextMenu) {
          const handleClick = () => uiStore.closeFilesPanelContextMenu();
          document.addEventListener('click', handleClick);
          return () => document.removeEventListener('click', handleClick);
        }
      }
    );
    return () => disposer();
  }, []);

  const handleResizeStart = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    startXRef.current = e.clientX;
    startWidthRef.current = uiStore.filesPanel.width;

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const deltaX = e.clientX - startXRef.current;
      const newWidth = startWidthRef.current + deltaX;
      uiStore.setFilesPanelWidth(newWidth);
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
  };

  const isAgentMode = uiStore.editorMode === 'agent';

  const handleScreenClick = (screenId: string) => {
    const screen = componentStore.screens.find(s => s.id === screenId);
    uiStore.setActiveResource('screen', screenId);
    uiStore.setCurrentIframeRoute(screen?.route || '/');
    componentStore.setActiveScreen(screenId);
    componentStore.selectComponent(ROOT_VIEW_ID);
  };

  const handleStoreClick = (storeId: string) => {
    uiStore.setActiveResource('store', storeId);
  };

  const handleComponentClick = (componentId: string) => {
    uiStore.setActiveResource('component', componentId);
  };

  const handleContextMenu = (
    e: React.MouseEvent,
    resourceType: ResourceType,
    resourceId: string
  ) => {
    e.preventDefault();
    if (isAgentMode || !appStore.canEdit) return;
    
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    uiStore.setFilesPanelContextMenu({
      x: rect.right + 4,
      y: rect.top,
      resourceType,
      resourceId,
    });
  };

  const handleNewScreen = () => {
    if (!appStore.canEdit || isAgentMode) return;
    uiStore.openNewScreenModal(componentStore.screens.length);
  };

  const handleNewStore = () => {
    if (!appStore.canEdit || isAgentMode) return;
    uiStore.openDataStoreModal('create');
  };

  const handleNewComponent = () => {
    if (!appStore.canEdit || isAgentMode) return;
    uiStore.openCustomComponentModal('create');
  };

  const handleDuplicateScreen = async (screenId: string) => {
    if (!appStore.canEdit) return;
    await componentStore.duplicateScreen(screenId);
    uiStore.closeFilesPanelContextMenu();
  };

  const handleDeleteScreen = async (screenId: string) => {
    if (!appStore.canEdit) return;
    const screen = componentStore.screens.find(s => s.id === screenId);
    if (screen) {
      const isLastScreen = componentStore.screens.length === 1;
      const message = isLastScreen
        ? `Are you sure you want to delete the last screen "${screen.name}"? You can create a new screen later.`
        : `Are you sure you want to delete the screen "${screen.name}"? All components in this screen will be lost.`;
      
      const confirmed = await showConfirm(message, {
        title: 'Delete Screen',
        confirmText: 'Delete',
        isDanger: true,
      });
      if (confirmed) {
        await componentStore.deleteScreen(screenId);
        // If we deleted the active screen, select another resource
        if (uiStore.filesPanel.activeResourceId === screenId) {
          const firstScreen = componentStore.screens[0];
          if (firstScreen) {
            uiStore.setActiveResource('screen', firstScreen.id);
          } else {
            // No screens left, try other resources
            const firstStore = componentStore.customDataStores[0];
            const firstComponent = componentStore.customComponents[0];
            
            if (firstStore) {
              uiStore.setActiveResource('store', firstStore._id);
            } else if (firstComponent) {
              uiStore.setActiveResource('component', firstComponent._id);
            } else {
              // No resources at all, clear selection
              uiStore.setActiveResource('screen', null);
            }
          }
        }
      }
    }
    uiStore.closeFilesPanelContextMenu();
  };

  const handleDeleteStore = async (storeId: string) => {
    if (!appStore.canEdit || !appStore.currentApp) return;
    const store = componentStore.customDataStores.find(s => s._id === storeId);
    if (store) {
      const confirmed = await showConfirm(
        `Are you sure you want to delete the data store "${store.name}"?`,
        {
          title: 'Delete Data Store',
          confirmText: 'Delete',
          isDanger: true,
        }
      );
      if (confirmed) {
        await componentStore.deleteDataStore(appStore.currentApp._id, storeId);
        if (uiStore.filesPanel.activeResourceId === storeId) {
          // Try to select another resource in priority order
          const firstScreen = componentStore.screens[0];
          const firstStore = componentStore.customDataStores[0];
          const firstComponent = componentStore.customComponents[0];
          
          if (firstScreen) {
            uiStore.setActiveResource('screen', firstScreen.id);
          } else if (firstStore) {
            uiStore.setActiveResource('store', firstStore._id);
          } else if (firstComponent) {
            uiStore.setActiveResource('component', firstComponent._id);
          } else {
            // No resources at all, clear selection
            uiStore.setActiveResource('store', null);
          }
        }
      }
    }
    uiStore.closeFilesPanelContextMenu();
  };

  const handleDeleteComponent = async (componentId: string) => {
    if (!appStore.canEdit) return;
    const comp = componentStore.customComponents.find(c => c._id === componentId);
    if (comp) {
      const confirmed = await showConfirm(
        `Are you sure you want to delete the custom component "${comp.name}"?`,
        {
          title: 'Delete Custom Component',
          confirmText: 'Delete',
          isDanger: true,
        }
      );
      if (confirmed) {
        await componentStore.deleteCustomComponent(componentId);
        if (uiStore.filesPanel.activeResourceId === componentId) {
          // Try to select another resource in priority order
          const firstScreen = componentStore.screens[0];
          const firstStore = componentStore.customDataStores[0];
          const firstComponent = componentStore.customComponents[0];
          
          if (firstScreen) {
            uiStore.setActiveResource('screen', firstScreen.id);
          } else if (firstStore) {
            uiStore.setActiveResource('store', firstStore._id);
          } else if (firstComponent) {
            uiStore.setActiveResource('component', firstComponent._id);
          } else {
            // No resources at all, clear selection
            uiStore.setActiveResource('component', null);
          }
        }
      }
    }
    uiStore.closeFilesPanelContextMenu();
  };

  const { filesPanel } = uiStore;
  const { sectionsCollapsed } = filesPanel;

  // Collapsed state - show a thin bar with icon
  if (filesPanel.collapsed) {
    return (
      <div
        className="w-10 bg-base-100 border-r border-base-300 flex flex-col items-center py-2 cursor-pointer hover:bg-base-200 transition-colors"
        onClick={() => uiStore.toggleFilesPanel()}
        title="Show Files Panel"
      >
        <MdKeyboardDoubleArrowRight size={20} className="text-base-content" />
        <div
          className="writing-mode-vertical text-xs font-medium text-base-content/70 mt-2"
          style={{ writingMode: 'vertical-rl' }}
        >
          Files
        </div>
      </div>
    );
  }

  return (
    <div
      className="bg-base-100 border-r border-base-300 flex flex-col relative"
      style={{ width: `${filesPanel.width}px` }}
    >
      {/* Resize Handle */}
      <div
        className="absolute right-0 top-0 bottom-0 w-1 cursor-ew-resize hover:bg-primary/50 active:bg-primary transition-colors z-10"
        onMouseDown={handleResizeStart}
      />

      {/* Header */}
      <div className="p-2 border-b border-base-300 bg-base-200 flex-shrink-0 flex items-center gap-2">
        <button
          className="btn btn-xs btn-square btn-ghost hover:bg-base-300"
          onClick={() => uiStore.toggleFilesPanel()}
          title="Hide Files Panel"
        >
          <MdKeyboardDoubleArrowLeft size={16} />
        </button>
        <span className="text-sm font-semibold text-base-content">Files</span>
        {isAgentMode && (
          <span className="badge badge-info badge-sm ml-auto gap-1">
            <MdVisibility size={12} />
            View Only
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Screens Section */}
        <div className="border-b border-base-300">
          <div
            className="flex items-center justify-between px-2 py-1.5 hover:bg-base-200 cursor-pointer select-none"
            onClick={() => uiStore.toggleFilesPanelSection('screens')}
          >
            <div className="flex items-center gap-1">
              {sectionsCollapsed.screens ? (
                <MdChevronRight size={16} className="text-base-content/60" />
              ) : (
                <MdExpandMore size={16} className="text-base-content/60" />
              )}
              <MdMonitor size={14} className="text-base-content/60" />
              <span className="text-xs font-medium text-base-content/80 uppercase tracking-wide">
                Screens
              </span>
              <span className="text-xs text-base-content/50">
                ({componentStore.screens.length})
              </span>
            </div>
            {appStore.canEdit && !isAgentMode && (
              <button
                className="btn btn-xs btn-ghost btn-square opacity-60 hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNewScreen();
                }}
                title="New Screen"
              >
                <MdAdd size={14} />
              </button>
            )}
          </div>
          {!sectionsCollapsed.screens && (
            <div className="pb-1">
              {[...componentStore.screens].sort((a, b) => a.name.localeCompare(b.name)).map((screen) => (
                <div
                  key={screen.id}
                  className={`flex items-center gap-2 px-4 py-1 cursor-pointer text-xs transition-colors ${
                    filesPanel.activeResourceType === 'screen' &&
                    filesPanel.activeResourceId === screen.id
                      ? 'bg-primary/20 text-primary font-medium'
                      : 'text-base-content/80 hover:bg-base-200'
                  }`}
                  onClick={() => handleScreenClick(screen.id)}
                  onContextMenu={(e) => handleContextMenu(e, 'screen', screen.id)}
                >
                  <MdMonitor size={12} className="opacity-60 flex-shrink-0" />
                  <span className="truncate">{screen.name}</span>
                </div>
              ))}
              {componentStore.screens.length === 0 && (
                <div className="px-4 py-2 text-xs text-base-content/50 italic">
                  No screens
                </div>
              )}
            </div>
          )}
        </div>

        {/* Stores Section */}
        <div className="border-b border-base-300">
          <div
            className="flex items-center justify-between px-2 py-1.5 hover:bg-base-200 cursor-pointer select-none"
            onClick={() => uiStore.toggleFilesPanelSection('stores')}
          >
            <div className="flex items-center gap-1">
              {sectionsCollapsed.stores ? (
                <MdChevronRight size={16} className="text-base-content/60" />
              ) : (
                <MdExpandMore size={16} className="text-base-content/60" />
              )}
              <MdStorage size={14} className="text-base-content/60" />
              <span className="text-xs font-medium text-base-content/80 uppercase tracking-wide">
                Stores
              </span>
              <span className="text-xs text-base-content/50">
                ({componentStore.customDataStores.length})
              </span>
            </div>
            {appStore.canEdit && !isAgentMode && (
              <button
                className="btn btn-xs btn-ghost btn-square opacity-60 hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNewStore();
                }}
                title="New Data Store"
              >
                <MdAdd size={14} />
              </button>
            )}
          </div>
          {!sectionsCollapsed.stores && (
            <div className="pb-1">
              {[...componentStore.customDataStores].sort((a, b) => a.name.localeCompare(b.name)).map((store) => (
                <div
                  key={store._id}
                  className={`flex items-center gap-2 px-4 py-1 cursor-pointer text-xs transition-colors ${
                    filesPanel.activeResourceType === 'store' &&
                    filesPanel.activeResourceId === store._id
                      ? 'bg-primary/20 text-primary font-medium'
                      : 'text-base-content/80 hover:bg-base-200'
                  }`}
                  onClick={() => handleStoreClick(store._id)}
                  onContextMenu={(e) => handleContextMenu(e, 'store', store._id)}
                >
                  <MdStorage size={12} className="opacity-60 flex-shrink-0" />
                  <span className="truncate">{store.name}</span>
                  {store.status === 'draft' && (
                    <span className="text-warning text-[10px]">(draft)</span>
                  )}
                </div>
              ))}
              {componentStore.customDataStores.length === 0 && (
                <div className="px-4 py-2 text-xs text-base-content/50 italic">
                  No data stores
                </div>
              )}
            </div>
          )}
        </div>

        {/* Components Section */}
        <div className="border-b border-base-300">
          <div
            className="flex items-center justify-between px-2 py-1.5 hover:bg-base-200 cursor-pointer select-none"
            onClick={() => uiStore.toggleFilesPanelSection('components')}
          >
            <div className="flex items-center gap-1">
              {sectionsCollapsed.components ? (
                <MdChevronRight size={16} className="text-base-content/60" />
              ) : (
                <MdExpandMore size={16} className="text-base-content/60" />
              )}
              <MdWidgets size={14} className="text-base-content/60" />
              <span className="text-xs font-medium text-base-content/80 uppercase tracking-wide">
                Components
              </span>
              <span className="text-xs text-base-content/50">
                ({componentStore.customComponents.length})
              </span>
            </div>
            {appStore.canEdit && !isAgentMode && (
              <button
                className="btn btn-xs btn-ghost btn-square opacity-60 hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNewComponent();
                }}
                title="New Custom Component"
              >
                <MdAdd size={14} />
              </button>
            )}
          </div>
          {!sectionsCollapsed.components && (
            <div className="pb-1">
              {[...componentStore.customComponents].sort((a, b) => a.name.localeCompare(b.name)).map((comp) => (
                <div
                  key={comp._id}
                  className={`flex items-center gap-2 px-4 py-1 cursor-pointer text-xs transition-colors ${
                    filesPanel.activeResourceType === 'component' &&
                    filesPanel.activeResourceId === comp._id
                      ? 'bg-primary/20 text-primary font-medium'
                      : 'text-base-content/80 hover:bg-base-200'
                  }`}
                  onClick={() => handleComponentClick(comp._id)}
                  onContextMenu={(e) => handleContextMenu(e, 'component', comp._id)}
                >
                  <MdWidgets size={12} className="opacity-60 flex-shrink-0" />
                  <span className="truncate">{comp.name}</span>
                  {!comp.publishedCode && (
                    <span className="text-warning text-[10px]">(draft)</span>
                  )}
                </div>
              ))}
              {componentStore.customComponents.length === 0 && (
                <div className="px-4 py-2 text-xs text-base-content/50 italic">
                  No custom components
                </div>
              )}
            </div>
          )}
        </div>

        {/* Images Section - Click to open Images Library */}
        <div>
          <div 
            className="flex items-center justify-between px-2 py-1.5 hover:bg-base-200 cursor-pointer select-none"
            onClick={() => uiStore.setActiveResource('image', null)}
          >
            <div className="flex items-center gap-1">
              <MdImage size={14} className="text-base-content/60" />
              <span className="text-xs font-medium text-base-content/80 uppercase tracking-wide">
                Images
              </span>
              <span className="text-xs text-base-content/50">
                ({uiStore.imageManagement.images.length})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Context Menu */}
      {uiStore.filesPanelContextMenu && appStore.canEdit && !isAgentMode && (
        <div
          className="bg-base-100 border border-base-300 rounded shadow-lg min-w-32 py-1 z-[10000] fixed"
          style={{
            top: uiStore.filesPanelContextMenu.y,
            left: uiStore.filesPanelContextMenu.x,
          }}
        >
          {uiStore.filesPanelContextMenu.resourceType === 'screen' && (
            <>
              <div
                className="px-4 py-2 text-xs text-base-content cursor-pointer transition-colors select-none hover:bg-base-200 flex items-center gap-2"
                onClick={() =>
                  handleDuplicateScreen(uiStore.filesPanelContextMenu!.resourceId)
                }
              >
                <MdContentCopy size={14} />
                Duplicate
              </div>
              <div
                className="px-4 py-2 text-xs text-error cursor-pointer transition-colors select-none hover:bg-error/10 flex items-center gap-2"
                onClick={() =>
                  handleDeleteScreen(uiStore.filesPanelContextMenu!.resourceId)
                }
              >
                <MdDelete size={14} />
                Delete
              </div>
            </>
          )}
          {uiStore.filesPanelContextMenu.resourceType === 'store' && (
            <div
              className="px-4 py-2 text-xs text-error cursor-pointer transition-colors select-none hover:bg-error/10 flex items-center gap-2"
              onClick={() =>
                handleDeleteStore(uiStore.filesPanelContextMenu!.resourceId)
              }
            >
              <MdDelete size={14} />
              Delete
            </div>
          )}
          {uiStore.filesPanelContextMenu.resourceType === 'component' && (
            <div
              className="px-4 py-2 text-xs text-error cursor-pointer transition-colors select-none hover:bg-error/10 flex items-center gap-2"
              onClick={() =>
                handleDeleteComponent(uiStore.filesPanelContextMenu!.resourceId)
              }
            >
              <MdDelete size={14} />
              Delete
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export default FilesPanel;

