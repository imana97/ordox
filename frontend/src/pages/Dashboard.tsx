import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { autorun } from 'mobx';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { MdChevronRight, MdCode } from 'react-icons/md';
import FilesPanel from '../components/FilesPanel';
import ComponentPalette from '../components/ComponentPalette';
import StructurePanel from '../components/StructurePanel';
import Canvas from '../components/Canvas';
import PropertiesPanel from '../components/PropertiesPanel';
import TopBar from '../components/TopBar';
import ScreenToolbar from '../components/ScreenToolbar';
import ConfirmModal from '../components/ConfirmModal';
import ImagePreviewModal from '../components/ImagePreviewModal';
import CustomComponentModal from '../components/CustomComponentModal';
import ConsolePanel from '../components/ConsolePanel';
import MobilePreview from '../components/MobilePreview';
import PublishSuccessModal from '../components/PublishSuccessModal';
import CreateSnapshotModal from '../components/CreateSnapshotModal';
import SnapshotsModal from '../components/SnapshotsModal';
import ScreenshotsModal from '../components/ScreenshotsModal';
import PackagesModal from '../components/PackagesModal';
import DataStoresTab from '../components/app-settings/DataStoresTab';
import CustomComponentsTab from '../components/app-settings/CustomComponentsTab';
import ImagesTab from '../components/app-settings/ImagesTab';
import DataStoreModal from '../components/DataStoreModal';
import DataStorePublishModal from '../components/DataStorePublishModal';
import DeleteStoreConfirmModal from '../components/DeleteStoreConfirmModal';
import NewScreenModal from '../components/NewScreenModal';
import { componentStore } from '../stores/ComponentStore';
import { appStore } from '../stores/AppStore';
import { uiStore } from '../stores/UIStore';
import { agentStore } from '../stores/AgentStore';
import { parseService } from '../services/ParseService';
import { editorApiService } from '../services/EditorApiService';
import { showToast } from '../utils/toast';

const Dashboard = observer(() => {
  const { appId } = useParams<{ appId: string }>();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const navigate = useNavigate();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // Detect mobile devices and small screens
  useEffect(() => {
    const checkMobile = () => {
      const width = window.innerWidth;
      const userAgent = navigator.userAgent.toLowerCase();
      const isMobileDevice = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent);
      const isSmallScreen = width < 1024;
      
      setIsMobile(isMobileDevice || isSmallScreen);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    setActiveId(null);

    if (!over) {
      return;
    }

    // Check if this is a new component from palette
    if (active.data.current?.type === 'new-component') {
      const componentType = active.data.current.componentType;
      const overId = over.id as string;

      // Handle drop into container
      if (overId.endsWith('-children') || overId.endsWith('-drop-zone')) {
        const parentId = overId.replace('-children', '').replace('-drop-zone', '');

        let result;
        if (parentId === 'root') {
          // Add to root level
          result = componentStore.addComponent(componentType, undefined, componentStore.canvasComponents.length);
        } else {
          // Add to parent container - add at the end
          const parent = componentStore.findComponentById(parentId);
          if (parent && !parent.isCollapsed) {
            result = componentStore.addComponent(componentType, parentId, parent.children.length);
          }
        }

        if (result && !result.success && result.error) {
          showToast(result.error, 'error');
        }
      } else {
        // Drop near another component - add as sibling
        const overComponent = componentStore.findComponentById(overId);
        if (overComponent) {
          // Find parent and index
          const findParentAndIndex = (componentId: string): { parentId: string | null; index: number } => {
            const rootIndex = componentStore.canvasComponents.findIndex(c => c.id === componentId);
            if (rootIndex !== -1) {
              return { parentId: null, index: rootIndex };
            }

            const searchInComponent = (parent: any): { parentId: string | null; index: number } | null => {
              const index = parent.children.findIndex((c: any) => c.id === componentId);
              if (index !== -1) {
                return { parentId: parent.id, index };
              }

              for (const child of parent.children) {
                const result = searchInComponent(child);
                if (result) return result;
              }

              return null;
            };

            for (const comp of componentStore.canvasComponents) {
              const result = searchInComponent(comp);
              if (result) return result;
            }

            return { parentId: null, index: -1 };
          };

          const overInfo = findParentAndIndex(overId);
          const result = componentStore.addComponent(componentType, overInfo.parentId || undefined, overInfo.index + 1);

          if (!result.success && result.error) {
            showToast(result.error, 'error');
          }
        }
      }
      return;
    }

    // Handle reordering existing components
    const activeId = active.id as string;
    const overId = over.id as string;

    if (activeId === overId) {
      return;
    }

    // Handle drop into container
    if (overId.endsWith('-children') || overId.endsWith('-drop-zone')) {
      const parentId = overId.replace('-children', '').replace('-drop-zone', '');

      if (parentId === 'root') {
        // Move to root level
        componentStore.reorderComponent(activeId, undefined, componentStore.canvasComponents.length);
        return;
      }

      const parent = componentStore.findComponentById(parentId);
      if (parent && !parent.isCollapsed) {
        // Move to this parent - if drop-zone, add at end, otherwise at beginning
        const insertIndex = overId.endsWith('-drop-zone') ? parent.children.length : 0;
        componentStore.reorderComponent(activeId, parentId, insertIndex);
        return;
      }
    }

    // Find components
    const activeComponent = componentStore.findComponentById(activeId);
    const overComponent = componentStore.findComponentById(overId);

    if (!activeComponent || !overComponent) return;

    // Find parent and index of both components
    const findParentAndIndex = (componentId: string): { parentId: string | null; index: number } => {
      // Check root level
      const rootIndex = componentStore.canvasComponents.findIndex(c => c.id === componentId);
      if (rootIndex !== -1) {
        return { parentId: null, index: rootIndex };
      }

      // Check all components recursively
      const searchInComponent = (parent: any): { parentId: string | null; index: number } | null => {
        const index = parent.children.findIndex((c: any) => c.id === componentId);
        if (index !== -1) {
          return { parentId: parent.id, index };
        }

        for (const child of parent.children) {
          const result = searchInComponent(child);
          if (result) return result;
        }

        return null;
      };

      for (const comp of componentStore.canvasComponents) {
        const result = searchInComponent(comp);
        if (result) return result;
      }

      return { parentId: null, index: -1 };
    };

    const activeInfo = findParentAndIndex(activeId);
    const overInfo = findParentAndIndex(overId);

    // Reorder as sibling
    if (activeInfo.parentId === overInfo.parentId) {
      // Same parent - simple reorder
      let newIndex = overInfo.index;

      // If we're moving an item down within the same parent, adjust the index
      if (activeInfo.index < overInfo.index) {
        newIndex--;
      }

      componentStore.reorderComponent(activeId, activeInfo.parentId, newIndex);
    } else {
      // Different parents - move to after the over component in its parent
      componentStore.reorderComponent(activeId, overInfo.parentId, overInfo.index + 1);
    }
  };

  // Get category color for drag overlay (same as StructurePanel)
  const getDragOverlayColor = (type: string): string => {
    if (['DataProvider', 'Repeat'].includes(type)) return 'bg-teal-500';
    if (['Card', 'Card.Title', 'Card.Content', 'Card.Cover', 'Card.Actions', 'Dialog', 'Dialog.Title', 'Dialog.Content', 'Dialog.Actions', 'Dialog.ScrollArea', 'Dialog.Icon', 'Modal', 'Surface', 'Drawer', 'Drawer.Section', 'Drawer.CollapsedItem', 'Drawer.Item'].includes(type)) return 'bg-purple-500';
    if (['View', 'ScrollView', 'SafeAreaView'].includes(type)) return 'bg-blue-500';
    if (['TextInput', 'Button', 'IconButton', 'FAB', 'Checkbox', 'RadioButton', 'Switch', 'SegmentedButtons', 'Searchbar', 'ToggleButton'].includes(type)) return 'bg-orange-500';
    if (['List.Section', 'List.Item', 'List.Accordion', 'List.AccordionGroup', 'List.Subheader', 'List.Icon', 'Menu', 'Menu.Item'].includes(type)) return 'bg-green-500';
    if (['Appbar', 'Appbar.Header', 'Appbar.Content', 'Appbar.Action', 'Appbar.BackAction', 'BottomNavigation', 'BottomNavigation.Bar'].includes(type)) return 'bg-pink-500';
    return 'bg-slate-500';
  };

  // Helper function to render the drag overlay
  const renderDragOverlay = () => {
    if (!activeId) return null;

    // Check if it's a palette item
    if (activeId.startsWith('palette-')) {
      const componentId = activeId.replace('palette-', '');
      const compDef = componentStore.allAvailableComponents.find(c => c.id === componentId);

      if (compDef) {
        const colorClass = getDragOverlayColor(compDef.type);
        const acceptsChildren = compDef.acceptsChildren || false;

        if (acceptsChildren) {
          // C-shaped container (collapsed)
          return (
            <div className="rounded shadow-lg cursor-grabbing opacity-90 w-48">
              <div className={`${colorClass} text-white py-1.5 px-2 rounded-t flex items-center gap-1`}>
                <MdChevronRight size={14} />
                <span className="text-xs font-bold">{compDef.type}:</span>
                <span className="text-xs opacity-80">{compDef.displayName}</span>
              </div>
              <div className={`h-2 ${colorClass} rounded-b`} />
            </div>
          );
        }

        // Leaf block
        return (
          <div className={`${colorClass} text-white py-1.5 px-2 rounded shadow-lg cursor-grabbing opacity-90 w-48`}>
            <span className="text-xs font-bold">{compDef.type}:</span>
            <span className="text-xs opacity-80 ml-1">{compDef.displayName}</span>
          </div>
        );
      }
    }

    // Otherwise it's an existing component from structure panel
    const component = componentStore.findComponentById(activeId);
    if (!component) return null;

    const definition = componentStore.allAvailableComponents.find(c => c.type === component.type);
    const acceptsChildren = definition?.acceptsChildren || false;
    const colorClass = getDragOverlayColor(component.type);

    if (acceptsChildren) {
      // C-shaped container (collapsed)
      return (
        <div className="rounded shadow-lg cursor-grabbing opacity-90 w-48">
          <div className={`${colorClass} text-white py-1.5 px-2 rounded-t flex items-center gap-1`}>
            <MdChevronRight size={14} />
            <span className="text-xs truncate">
              <span className="font-bold">{component.type}:</span>{' '}
              <span className="opacity-80">{component.name}</span>
            </span>
          </div>
          <div className={`h-2 ${colorClass} rounded-b`} />
        </div>
      );
    }

    // Leaf block
    return (
      <div className={`${colorClass} text-white py-1.5 px-2 rounded shadow-lg cursor-grabbing opacity-90 w-48`}>
        <span className="text-xs truncate">
          <span className="font-bold">{component.type}:</span>{' '}
          <span className="opacity-80">{component.name}</span>
        </span>
      </div>
    );
  };

  // Initialize app data
  useEffect(() => {
    if (!appId) {
      navigate('/apps');
      return;
    }

    const initializeApp = async () => {
      try {
        // App is already loaded by ContainerGuard, just get config
        // Get appUrl from config
        let appUrl = appStore.currentApp?.appUrl;
        
        try {
          const configResponse = await parseService.getAppConfig(appId);
          appUrl = configResponse.config.appUrl;
        } catch (error) {
          console.error('Failed to load app config:', error);
          // If we can't get config, use appUrl from currentApp
        }
        
        componentStore.setAppUrl(appUrl || '');
        
        // Set the current app ID first
        componentStore.setCurrentAppId(appId);
        
        // Configure editor service with current app ID
        componentStore.configureEditorService();
        
        // Load screens for this app
        await componentStore.loadScreens(appId);
        
        // Load custom components (user-level, not app-specific)
        await componentStore.loadCustomComponents();
        
        // Load data stores (app-specific)
        await componentStore.loadDataStores(appId);
        
        // Load images for the files panel (from deployed app)
        if (appUrl) {
          try {
            const result = await editorApiService.listAssets();
          
            // Download each image and convert to data URL for display
            const imagesWithDataUrls = await Promise.all(
              result.assets.map(async (a: any) => {
                try {
                  const asset = await editorApiService.getAsset(a.filename);
                  // Convert base64 to data URL
                  const dataUrl = `data:${asset.mimeType};base64,${asset.content}`;
                  return {
                    _id: a.filename,
                    name: a.filename,
                    url: dataUrl,
                    size: a.size,
                    createdAt: a.modified,
                  };
                } catch (error) {
                  console.error(`Failed to load image ${a.filename}:`, error);
                  return {
                    _id: a.filename,
                    name: a.filename,
                    url: '',
                    size: a.size,
                    createdAt: a.modified,
                  };
                }
              })
            );
          
            uiStore.setImages(imagesWithDataUrls);
          } catch (error) {
            console.error('Failed to load images:', error);
          }
        
        } else {
          uiStore.setImages([]);
        }

        // Auto-sync all screens to editor on load (non-blocking)
        if (appUrl && appStore.canEdit) {
          // Don't await - let it run in background
          componentStore.syncAllScreensToEditor().catch(() => {
            // Ignore sync errors on initial load
          });
        }
        
        // Load chat history - AIAgentPanel handles this now with pagination
        // Just set initial pagination state
        agentStore.setHasMoreMessages(false);
        agentStore.setOldestMessageDate(null);
        
        // Set active resource based on persisted state or first available resource
        const { activeResourceType, activeResourceId } = uiStore.filesPanel;
        
        // Try to restore previously selected resource if it still exists
        let resourceRestored = false;
        if (activeResourceType && activeResourceId) {
          let resourceExists = false;
          
          switch (activeResourceType) {
            case 'screen':
              resourceExists = componentStore.screens.some(s => s.id === activeResourceId);
              break;
            case 'store':
              resourceExists = componentStore.customDataStores.some(s => s._id === activeResourceId);
              break;
            case 'component':
              resourceExists = componentStore.customComponents.some(c => c._id === activeResourceId);
              break;
            case 'image':
              // Images don't have a specific ID selection, just the type
              resourceExists = true;
              break;
          }
          
          resourceRestored = resourceExists;
        }
        
        // If no persisted state or resource no longer exists, select first available resource
        if (!resourceRestored) {
          if (componentStore.screens.length > 0) {
            const firstScreen = componentStore.screens[0];
            uiStore.setActiveResource('screen', firstScreen.id);
          } else if (componentStore.customDataStores.length > 0) {
            const firstStore = componentStore.customDataStores[0];
            uiStore.setActiveResource('store', firstStore._id);
          } else if (componentStore.customComponents.length > 0) {
            const firstComponent = componentStore.customComponents[0];
            uiStore.setActiveResource('component', firstComponent._id);
          } else {
            // No resources at all - clear active resource
            uiStore.setActiveResource('screen', null);
          }
        }
        
        setIsInitialized(true);
      } catch (error) {
        console.error('Failed to initialize app:', error);
        showToast('Failed to load app data', 'error');
        navigate('/apps');
      }
    };

    initializeApp();
  }, [appId, navigate]);

  // Redirect if current app is deleted
  useEffect(() => {
    if (!isInitialized || !appId) return;

    // Check if current app is being deleted (use currentApp which is always loaded)
    if (appStore.currentApp?.deploymentStatus === 'deleting') {
      showToast('App is being deleted', 'info');
      navigate('/apps');
      return;
    }

    // Watch for app deletion via LiveQuery
    // If currentApp becomes null, it means the app was deleted
    const checkInterval = setInterval(() => {
      if (!appStore.currentApp) {
        showToast('App has been deleted', 'info');
        navigate('/apps');
      }
    }, 500);

    return () => clearInterval(checkInterval);
  }, [appId, isInitialized, navigate]);

  // Auto-save screens to API on changes
  useEffect(() => {
    if (!isInitialized || !appId) return;

    let saveTimeout: ReturnType<typeof setTimeout> | null = null;
    let isFirstRun = true;

    const disposer = autorun(() => {
      // Track changes by accessing the active screen
      const screen = componentStore.activeScreen;
      if (!screen) return;

      // Create a deep snapshot to trigger on ANY changes
      // This includes component additions, deletions, property changes, lifecycle events, etc.
      JSON.stringify({
        id: screen.id,
        components: screen.components,
        rootViewStyle: screen.rootViewStyle,
        lifecycleEvents: screen.lifecycleEvents,
      });

      // Skip the initial run
      if (isFirstRun) {
        isFirstRun = false;
        return;
      }

      // Clear existing timeout
      if (saveTimeout) {
        clearTimeout(saveTimeout);
      }

      // Debounce saves
      saveTimeout = setTimeout(async () => {
        if (appStore.canEdit) {
          try {
            uiStore.setSaveStatus('saving');
            await componentStore.saveCurrentScreen();
            uiStore.setSaveStatus('saved');
          } catch (error: any) {
            console.error('Failed to auto-save:', error);
            // Check if it's a network error (no response from server)
            if (!navigator.onLine || error.code === 'ERR_NETWORK' || !error.response) {
              uiStore.setSaveStatus('offline');
            } else {
              uiStore.setSaveStatus('error');
            }
          }
        }
      }, 1000);
    });

    return () => {
      if (saveTimeout) {
        clearTimeout(saveTimeout);
      }
      disposer();
    };
  }, [isInitialized, appId]);

  // Global keyboard shortcuts: Cmd+Shift+I for Images, Cmd+Shift+D for Data Stores
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for Cmd+Shift+I (Mac) or Ctrl+Shift+I (Windows/Linux) to toggle images
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'i') {
        e.preventDefault();
        // Toggle to images view or back to screen
        if (uiStore.filesPanel.activeResourceType === 'image') {
          // Go back to first screen
          const firstScreen = componentStore.screens[0];
          if (firstScreen) {
            uiStore.setActiveResource('screen', firstScreen.id);
          }
        } else {
          uiStore.setActiveResource('image', null);
        }
      }
      // Check for Cmd+Shift+D (Mac) or Ctrl+Shift+D (Windows/Linux) to toggle data stores
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'd') {
        e.preventDefault();
        // Toggle to stores view or back to screen
        if (uiStore.filesPanel.activeResourceType === 'store') {
          // Go back to first screen
          const firstScreen = componentStore.screens[0];
          if (firstScreen) {
            uiStore.setActiveResource('screen', firstScreen.id);
          }
        } else {
          const firstStore = componentStore.customDataStores[0];
          uiStore.setActiveResource('store', firstStore?._id || null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Show loading state while initializing
  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-200">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg"></span>
          <p className="mt-4 text-base-content">Loading app...</p>
        </div>
      </div>
    );
  }

  // Show mobile preview (content only, no device frame)
  if (isMobile) {
    return (
      <div className="flex flex-col h-screen bg-base-200">
        <MobilePreview />
      </div>
    );
  }

  const { activeResourceType, activeResourceId } = uiStore.filesPanel;
  const isScreenMode = activeResourceType === 'screen';
  const isStoreMode = activeResourceType === 'store';
  const isComponentMode = activeResourceType === 'component';
  const isImageMode = activeResourceType === 'image';

  // Render the main content area based on active resource type
  const renderMainContent = () => {
    // Screen mode: show the visual editor (only if there's an active screen)
    if (isScreenMode && activeResourceId) {
      return (
        <>
          {/* Visual Editor Area with Toolbar */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Screen Toolbar - spans visual editor only */}
            <ScreenToolbar />
            
            {/* Main Editor Area */}
            <div className="flex-1 flex overflow-hidden">
              {/* Component Palette or Collapsed Bar - Hidden entirely in Agent Mode */}
              {uiStore.editorMode === 'visual' && (
                uiStore.panelVisibility.componentPalette ? (
                  <ComponentPalette />
                ) : (
                  <div
                    className="w-10 bg-base-100 border-r border-base-300 flex flex-col items-center justify-center cursor-pointer hover:bg-base-200 transition-colors"
                    onClick={() => uiStore.toggleComponentPalette()}
                    title="Show Component Palette"
                  >
                    <MdChevronRight size={20} className="text-base-content" />
                    <div className="writing-mode-vertical text-xs font-medium text-base-content/70 mt-2" style={{ writingMode: 'vertical-rl' }}>
                      Components
                    </div>
                  </div>
                )
              )}

              {/* Structure Panel - Always visible in Agent Mode, collapsible in Visual Mode */}
              {uiStore.editorMode === 'agent' ? (
                <StructurePanel />
              ) : (
                uiStore.panelVisibility.structure ? (
                  <StructurePanel />
                ) : (
                  <div
                    className="w-10 bg-base-100 border-r border-base-300 flex flex-col items-center justify-center cursor-pointer hover:bg-base-200 transition-colors"
                    onClick={() => uiStore.toggleStructure()}
                    title="Show Structure Panel"
                  >
                    <MdChevronRight size={20} className="text-base-content" />
                    <div className="writing-mode-vertical text-xs font-medium text-base-content/70 mt-2" style={{ writingMode: 'vertical-rl' }}>
                      Structure
                    </div>
                  </div>
                )
              )}

              <Canvas />

              {/* Properties Panel - Only in Visual Mode */}
              {uiStore.editorMode === 'visual' && (
                uiStore.panelVisibility.properties ? (
                  <PropertiesPanel />
                ) : (
                  <div
                    className="w-10 bg-base-100 border-l border-base-300 flex flex-col items-center justify-center cursor-pointer hover:bg-base-200 transition-colors"
                    onClick={() => uiStore.toggleProperties()}
                    title="Show Properties Panel"
                  >
                    <div className="writing-mode-vertical text-xs font-medium text-base-content/70 mb-2" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
                      Properties
                    </div>
                    <MdChevronRight size={20} className="text-base-content" style={{ transform: 'rotate(180deg)' }} />
                  </div>
                )
              )}
            </div>
          </div>
          
          {/* Agent Panel - Separate from toolbar, only in Agent Mode */}
          {uiStore.editorMode === 'agent' && <PropertiesPanel />}
        </>
      );
    }

    // Store mode: show data store editor
    if (isStoreMode) {
      return (
        <>
          <div className="flex-1 overflow-hidden">
            <DataStoresTab initialStoreId={activeResourceId || undefined} />
          </div>
          {/* Agent Panel in store mode */}
          {uiStore.editorMode === 'agent' && <PropertiesPanel />}
        </>
      );
    }

    // Component mode: show custom component editor
    if (isComponentMode) {
      return (
        <>
          <div className="flex-1 overflow-hidden">
            <CustomComponentsTab initialComponentId={activeResourceId || undefined} />
          </div>
          {/* Agent Panel in component mode */}
          {uiStore.editorMode === 'agent' && <PropertiesPanel />}
        </>
      );
    }

    // Image mode: show images tab
    if (isImageMode) {
      return (
        <>
          <div className="flex-1 overflow-hidden">
            <ImagesTab />
          </div>
          {/* Agent Panel in image mode */}
          {uiStore.editorMode === 'agent' && <PropertiesPanel />}
        </>
      );
    }

    // No resource selected - show empty area with agent panel if in agent mode
    return (
      <>
        <div className="flex-1 bg-base-200" />
        {uiStore.editorMode === 'agent' && <PropertiesPanel />}
      </>
    );
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex flex-col h-screen bg-base-200">
        <TopBar />
        <div className="flex flex-1 overflow-hidden">
          {/* Files Panel */}
          <FilesPanel />

          {/* Main Content Area */}
          {renderMainContent()}
        </div>

        {/* Bottom Status Bar */}
        <div className="h-8 bg-base-200 border-t border-base-300 flex items-center justify-end px-2">
          <button
            className={`btn btn-xs btn-ghost h-6 gap-1 ${
              uiStore.consolePanelOpen ? 'bg-info/10 text-info' : 'text-base-content/70 hover:text-base-content'
            }`}
            onClick={() => uiStore.toggleConsolePanel()}
            title="Console"
          >
            <MdCode size={14} />
            <span className="text-xs">Console</span>
          </button>
        </div>
      </div>
      <DragOverlay>
        {renderDragOverlay()}
      </DragOverlay>
      <ConfirmModal />
      <ImagePreviewModal />
      <CustomComponentModal />
      <PublishSuccessModal />
      <CreateSnapshotModal />
      <SnapshotsModal />
      <ScreenshotsModal />
      <PackagesModal />
      <ConsolePanel />
      <DataStoreModal />
      <DataStorePublishModal />
      <DeleteStoreConfirmModal />
      <NewScreenModal />
    </DndContext>
  );
});

export default Dashboard;

