import { observer } from 'mobx-react-lite';
import { useRef } from 'react';
import { MdVisibility, MdKeyboardDoubleArrowRight, MdSmartToy, MdDeleteSweep } from 'react-icons/md';
import AIAgentPanel from './AIAgentPanel';
import { parseService } from '../services/ParseService';
import { showToast } from '../utils/toast';
import { componentStore, ROOT_VIEW_ID } from '../stores/ComponentStore';
import { appStore } from '../stores/AppStore';
import { uiStore } from '../stores/UIStore';
import { agentStore } from '../stores/AgentStore';
import ScreenSettings from './properties-components/ScreenSettings';
import StyleEditor from './properties-components/StyleEditor';
import EventEditor from './properties-components/EventEditor';
import ActivityIndicatorProperties from './properties-components/paper/ActivityIndicatorProperties';
import AppbarProperties from './properties-components/paper/AppbarProperties';
import AvatarProperties from './properties-components/paper/AvatarProperties';
import BadgeProperties from './properties-components/paper/BadgeProperties';
import BannerProperties from './properties-components/paper/BannerProperties';
import CardProperties from './properties-components/paper/CardProperties';
import ButtonProperties from './properties-components/paper/ButtonProperties';
import CheckboxProperties from './properties-components/paper/CheckboxProperties';
import DataTableProperties from './properties-components/paper/DataTableProperties';
import DialogProperties from './properties-components/paper/DialogProperties';
import DrawerProperties from './properties-components/paper/DrawerProperties';
import DividerProperties from './properties-components/paper/DividerProperties';
import FABProperties from './properties-components/paper/FABProperties';
import IconProperties from './properties-components/paper/IconProperties';
import IconButtonProperties from './properties-components/paper/IconButtonProperties';
import MenuProperties from './properties-components/paper/MenuProperties';
import ModalProperties from './properties-components/paper/ModalProperties';
import ProgressBarProperties from './properties-components/paper/ProgressBarProperties';
import ListProperties from './properties-components/paper/ListProperties';
import RadioButtonProperties from './properties-components/paper/RadioButtonProperties';
import ToggleButtonProperties from './properties-components/paper/ToggleButtonProperties';
import SearchbarProperties from './properties-components/paper/SearchbarProperties';
import SegmentedButtonsProperties from './properties-components/paper/SegmentedButtonsProperties';
import SnackbarProperties from './properties-components/paper/SnackbarProperties';
import SurfaceProperties from './properties-components/paper/SurfaceProperties';
import SwitchProperties from './properties-components/paper/SwitchProperties';
import TextProperties from './properties-components/paper/TextProperties';
import TextInputProperties from './properties-components/paper/TextInputProperties';
import TooltipProperties from './properties-components/paper/TooltipProperties';
import LayoutProperties from './properties-components/layout/LayoutProperties';
import RepeatProperties from './properties-components/RepeatProperties';
import ConditionProperties from './properties-components/ConditionProperties';
import CustomComponentProperties from './properties-components/CustomComponentProperties';
import { getComponentEvents } from '../config/componentEvents';

const PropertiesPanel = observer(() => {
  const selectedId = componentStore.selectedComponentId;
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(0);

  const handleResizeStart = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    startXRef.current = e.clientX;
    startWidthRef.current = uiStore.propertiesPanel.width;

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;

      // Calculate new width (drag left to increase width)
      const deltaX = startXRef.current - e.clientX;
      const newWidth = startWidthRef.current + deltaX;

      uiStore.setPropertiesPanelWidth(newWidth);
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

  // Helper to handle clear chat
  const handleClearChat = async () => {
    const appId = appStore.currentApp?._id;
    if (!appId) return;
    try {
      await parseService.agentClearSession(appId);
      agentStore.clearMessages();
      agentStore.clearAgentState();
      showToast('Chat cleared', 'success');
    } catch (error: any) {
      console.error('Failed to clear chat:', error);
      showToast('Failed to clear chat', 'error');
    }
  };

  // Render header for agent mode
  const renderAgentHeader = () => (
    <div className="border-b border-base-300 bg-base-200 flex-shrink-0">
      <div className="flex items-center justify-between p-3">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <MdSmartToy size={16} />
          AI Agent
        </h2>
        <button
          className="btn btn-xs btn-square btn-ghost hover:bg-base-300"
          onClick={handleClearChat}
          disabled={agentStore.messages.length === 0}
          title="Clear chat"
        >
          <MdDeleteSweep size={14} />
        </button>
      </div>
    </div>
  );

  // Render header for properties mode
  const renderPropertiesHeader = (title: string) => (
    <div className="border-b border-base-300 bg-base-200 flex-shrink-0">
      <div className="flex items-center justify-between p-3 pb-2">
        <h2 className="text-base font-semibold text-base-content">Properties</h2>
        <button
          className="btn btn-xs btn-square btn-ghost hover:bg-base-300"
          onClick={() => uiStore.toggleProperties()}
          title="Hide Panel"
        >
          <MdKeyboardDoubleArrowRight size={16} />
        </button>
      </div>
      {title && (
        <div className="px-3 pb-2">
          <div className="text-xs font-semibold text-base-content/70 uppercase tracking-wide">
            {title}
          </div>
        </div>
      )}
    </div>
  );

  // Agent mode - show agent panel at fixed max width
  if (isAgentMode) {
    return (
      <div
        className="bg-base-100 border-l border-base-300 flex flex-col h-full relative overflow-hidden"
        style={{ width: `${uiStore.propertiesPanel.width}px` }}
      >
        {renderAgentHeader()}
        <AIAgentPanel embedded />
      </div>
    );
  }

  // Handle root view selection (Properties mode)
  if (selectedId === ROOT_VIEW_ID) {
    return (
      <div
        className="bg-base-100 border-l border-base-300 flex flex-col h-full relative"
        style={{ width: `${uiStore.propertiesPanel.width}px` }}
      >
        {/* Resize Handle */}
        <div
          className="absolute left-0 top-0 bottom-0 w-1 cursor-ew-resize hover:bg-primary/50 active:bg-primary transition-colors"
          onMouseDown={handleResizeStart}
        />
        
        {renderPropertiesHeader('Screen Settings')}

        <div className="border-b border-base-300 bg-base-200 flex-shrink-0">
          {!appStore.canEdit && (
            <div className="alert alert-info mx-3 mb-3 py-2">
              <MdVisibility size={16} />
              <span className="text-xs">View-only mode - Editing disabled</span>
            </div>
          )}

          {/* Tabs for Screen Settings */}
          <div className="flex border-t border-base-300">
            <button
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                uiStore.screenSettingsActiveTab === 'properties'
                  ? 'text-primary border-b-2 border-primary bg-base-100'
                  : 'text-base-content/70 hover:text-base-content hover:bg-base-100/50'
              }`}
              onClick={() => uiStore.setScreenSettingsActiveTab('properties')}
            >
              Properties
            </button>
            <button
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                uiStore.screenSettingsActiveTab === 'lifecycle'
                  ? 'text-primary border-b-2 border-primary bg-base-100'
                  : 'text-base-content/70 hover:text-base-content hover:bg-base-100/50'
              }`}
              onClick={() => uiStore.setScreenSettingsActiveTab('lifecycle')}
            >
              Lifecycle
            </button>
          </div>
        </div>

        <div className="p-3 overflow-y-auto flex-1">
          <ScreenSettings activeTab={uiStore.screenSettingsActiveTab} />
        </div>
      </div>
    );
  }

  const selectedComponent = selectedId ? componentStore.findComponentById(selectedId) : null;

  if (!selectedComponent) {
    return (
      <div
        className="bg-base-100 border-l border-base-300 flex flex-col h-full relative"
        style={{ width: `${uiStore.propertiesPanel.width}px` }}
      >
        {/* Resize Handle */}
        <div
          className="absolute left-0 top-0 bottom-0 w-1 cursor-ew-resize hover:bg-primary/50 active:bg-primary transition-colors z-10"
          onMouseDown={handleResizeStart}
        />
        
        {renderPropertiesHeader('')}
        
        {!appStore.canEdit && (
          <div className="alert alert-info mx-3 mt-3 py-2">
            <MdVisibility size={16} />
            <span className="text-xs">View-only mode - Editing disabled</span>
          </div>
        )}
        
        <div className="p-8 text-center text-base-content/60 overflow-y-auto flex-1">
          <p>Select a component to edit its properties, or click the Screen tab to edit screen settings</p>
        </div>
      </div>
    );
  }

  const handlePropChange = (key: string, value: unknown) => {
    if (!appStore.canEdit) return;
    componentStore.updateComponentProps(selectedId!, { [key]: value });
  };

  const handleStyleChange = (styleKey: string, value: unknown) => {
    if (!appStore.canEdit) return;
    
    // For View/ScrollView with responsive editing
    if ((selectedComponent.type === 'View' || selectedComponent.type === 'ScrollView' || selectedComponent.type === 'KeyboardAwareScrollView')) {
      // If "All Devices" is selected, update base props.style
      if (uiStore.selectedBreakpoint === 'all') {
        const currentStyle = selectedComponent.props.style || {};
        componentStore.updateComponentProps(selectedId!, {
          style: { ...currentStyle, [styleKey]: value },
        });
      } else {
        // For specific breakpoints, update responsive style
        const currentResponsive = selectedComponent.responsive?.[uiStore.selectedBreakpoint];
        const currentStyle = currentResponsive?.style || {};
        
        componentStore.updateComponentResponsive(selectedId!, uiStore.selectedBreakpoint, {
          style: { ...currentStyle, [styleKey]: value },
        });
      }
    } else {
      // For other components, update regular props.style
      const currentStyle = selectedComponent.props.style || {};
      componentStore.updateComponentProps(selectedId!, {
        style: { ...currentStyle, [styleKey]: value },
      });
    }
  };

  const handleContentContainerStyleChange = (styleKey: string, value: unknown) => {
    if (!appStore.canEdit) return;
    const currentStyle = selectedComponent.props.contentContainerStyle || {};
    componentStore.updateComponentProps(selectedId!, {
      contentContainerStyle: { ...currentStyle, [styleKey]: value },
    });
  };

  // Check if this is a Paper component
  const isPaperComponent = selectedComponent.type.startsWith('Appbar') ||
    selectedComponent.type.startsWith('Card') || 
    selectedComponent.type.startsWith('Checkbox') ||
    selectedComponent.type.startsWith('DataTable') ||
    selectedComponent.type.startsWith('Dialog') ||
    selectedComponent.type.startsWith('Drawer') ||
    selectedComponent.type.startsWith('FAB') ||
    selectedComponent.type.startsWith('Menu') ||
    selectedComponent.type.startsWith('RadioButton') ||
    selectedComponent.type.startsWith('ToggleButton') ||
    selectedComponent.type.startsWith('Avatar') ||
    selectedComponent.type.startsWith('List') ||
    selectedComponent.type.startsWith('TextInput') ||
    ['ActivityIndicator', 'Badge', 'Banner', 'Button', 'TextInput', 'Text', 'Title', 'Paragraph', 'Icon', 'IconButton', 'Switch', 'Checkbox', 'Divider', 'Surface', 'Modal', 'ProgressBar', 'Searchbar', 'SegmentedButtons', 'Snackbar', 'Tooltip'].includes(selectedComponent.type);

  // Check if component accepts children
  const componentDefinition = componentStore.allAvailableComponents.find(c => c.type === selectedComponent.type);
  const acceptsChildren = componentDefinition?.acceptsChildren || false;

  // Check if component has available events
  // For custom components, get events from their function properties
  const customComponentProps = selectedComponent.type.startsWith('custom-')
    ? componentStore.getCustomComponentByName(selectedComponent.type.replace('custom-', ''))?.properties
    : undefined;
  const availableEvents = getComponentEvents(selectedComponent.type, customComponentProps);
  const hasEvents = availableEvents.length > 0;

  const renderComponentSpecificProps = () => {
    const { type, props } = selectedComponent;

    // Custom components
    if (type.startsWith('custom-')) {
      const customComponentId = type.replace('custom-', '');
      return (
        <CustomComponentProperties
          componentId={selectedId!}
          customComponentId={customComponentId}
          props={props}
          onPropChange={handlePropChange}
        />
      );
    }

    // Repeat component
    if (type === 'Repeat') {
      return <RepeatProperties props={props} onPropChange={handlePropChange} />;
    }

    // Condition component
    if (type === 'Condition') {
      return <ConditionProperties props={props} onPropChange={handlePropChange} componentId={selectedId!} />;
    }

    // ActivityIndicator component
    if (type === 'ActivityIndicator') {
      return <ActivityIndicatorProperties props={props} onPropChange={handlePropChange} />;
    }

    // Appbar components
    if (type.startsWith('Appbar')) {
      return <AppbarProperties componentType={type} props={props} onPropChange={handlePropChange} />;
    }

    // Avatar components
    if (type.startsWith('Avatar')) {
      return <AvatarProperties componentType={type} props={props} onPropChange={handlePropChange} />;
    }

    // Badge component
    if (type === 'Badge') {
      return <BadgeProperties props={props} onPropChange={handlePropChange} />;
    }

    // Banner component
    if (type === 'Banner') {
      return <BannerProperties props={props} onPropChange={handlePropChange} />;
    }

    // Card components
    if (type.startsWith('Card')) {
      return <CardProperties componentType={type} props={props} onPropChange={handlePropChange} />;
    }

    // Button component
    if (type === 'Button') {
      return <ButtonProperties props={props} onPropChange={handlePropChange} />;
    }

    // Checkbox components
    if (type.startsWith('Checkbox')) {
      return <CheckboxProperties componentType={type} props={props} onPropChange={handlePropChange} />;
    }

    // DataTable components
    if (type.startsWith('DataTable')) {
      return <DataTableProperties componentType={type} props={props} onPropChange={handlePropChange} />;
    }

    // Dialog components
    if (type.startsWith('Dialog')) {
      return <DialogProperties componentType={type} props={props} onPropChange={handlePropChange} />;
    }

    // Drawer components
    if (type.startsWith('Drawer')) {
      return <DrawerProperties componentType={type} props={props} onPropChange={handlePropChange} />;
    }

    // Divider component
    if (type === 'Divider') {
      return <DividerProperties props={props} onPropChange={handlePropChange} />;
    }

    // FAB components
    if (type.startsWith('FAB')) {
      return <FABProperties componentType={type} props={props} onPropChange={handlePropChange} />;
    }

    // Icon component
    if (type === 'Icon') {
      return <IconProperties props={props} onPropChange={handlePropChange} />;
    }

    if (type === 'IconButton') {
      return <IconButtonProperties props={props} onPropChange={handlePropChange} />;
    }

    // List components
    if (type.startsWith('List')) {
      return <ListProperties componentType={type} props={props} onPropChange={handlePropChange} />;
    }

    // Menu components
    if (type.startsWith('Menu')) {
      return <MenuProperties componentType={type} props={props} onPropChange={handlePropChange} />;
    }

    // Modal component
    if (type === 'Modal') {
      return <ModalProperties props={props} onPropChange={handlePropChange} />;
    }

    // ProgressBar component
    if (type === 'ProgressBar') {
      return <ProgressBarProperties props={props} onPropChange={handlePropChange} />;
    }

    // RadioButton components
    if (type.startsWith('RadioButton')) {
      return <RadioButtonProperties componentType={type} props={props} onPropChange={handlePropChange} />;
    }

    // Searchbar component
    if (type === 'Searchbar') {
      return <SearchbarProperties props={props} onPropChange={handlePropChange} />;
    }

    // SegmentedButtons component
    if (type === 'SegmentedButtons') {
      return <SegmentedButtonsProperties props={props} onPropChange={handlePropChange} />;
    }

    // Snackbar component
    if (type === 'Snackbar') {
      return <SnackbarProperties props={props} onPropChange={handlePropChange} />;
    }

    // Surface component
    if (type === 'Surface') {
      return <SurfaceProperties props={props} onPropChange={handlePropChange} />;
    }

    // Switch component
    if (type === 'Switch') {
      return <SwitchProperties props={props} onPropChange={handlePropChange} />;
    }

    // Text component
    if (type === 'Text') {
      return <TextProperties props={props} onPropChange={handlePropChange} />;
    }

    // TextInput components
    if (type.startsWith('TextInput')) {
      return <TextInputProperties componentType={type} props={props} onPropChange={handlePropChange} />;
    }

    // ToggleButton components
    if (type.startsWith('ToggleButton')) {
      return <ToggleButtonProperties componentType={type} props={props} onPropChange={handlePropChange} />;
    }

    // Tooltip component
    if (type === 'Tooltip') {
      return <TooltipProperties props={props} onPropChange={handlePropChange} />;
    }

    return null;
  };

  return (
    <div
      className="bg-base-100 border-l border-base-300 flex flex-col h-full relative"
      style={{ width: `${uiStore.propertiesPanel.width}px` }}
    >
      {/* Resize Handle */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1 cursor-ew-resize hover:bg-primary/50 active:bg-primary transition-colors z-10"
        onMouseDown={handleResizeStart}
      />
      
      {renderPropertiesHeader(selectedComponent.type)}

      {/* Properties Mode Header Extensions */}
      <div className="border-b border-base-300 bg-base-200 flex-shrink-0">
        {/* Responsive Breakpoint Selector - Only for View and ScrollView */}
        {(selectedComponent.type === 'View' || selectedComponent.type === 'ScrollView' || selectedComponent.type === 'KeyboardAwareScrollView') && (
          <div className="px-3 pb-2 border-t border-base-300 pt-2">
            <label className="text-xs font-medium text-base-content/70 mb-1 block">
              Breakpoint
            </label>
            <select
              className="select select-sm w-full bg-base-100 mb-2"
              value={uiStore.selectedBreakpoint}
              onChange={(e) => uiStore.setSelectedBreakpoint(e.target.value as any)}
            >
              <option value="all">All Devices</option>
              <option value="mobile-portrait">Mobile Portrait</option>
              <option value="mobile-landscape">Mobile Landscape</option>
              <option value="tablet-portrait">Tablet Portrait</option>
              <option value="tablet-landscape">Tablet Landscape</option>
            </select>
            
            {/* Display Toggle */}
            <div className="form-control">
              <label className="label cursor-pointer justify-start gap-2 py-1">
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  checked={(() => {
                    const responsive = selectedComponent.responsive;
                    if (!responsive) return true; // No responsive config = show by default
                    
                    // For current breakpoint, check in order:
                    // 1. Current breakpoint config
                    // 2. 'all' config (if current is not 'all')
                    // 3. Default to true
                    
                    const currentConfig = responsive[uiStore.selectedBreakpoint];
                    if (currentConfig?.display !== undefined) {
                      return currentConfig.display !== 'none';
                    }
                    
                    // If current breakpoint has no config and we're not on 'all', check 'all' as fallback
                    if (uiStore.selectedBreakpoint !== 'all') {
                      const allConfig = responsive['all'];
                      if (allConfig?.display !== undefined) {
                        return allConfig.display !== 'none';
                      }
                    }
                    
                    // Default to showing
                    return true;
                  })()}
                  onChange={(e) => {
                    const display = e.target.checked ? 'flex' : 'none';
                    
                    // Update only the selected breakpoint (including 'all')
                    const breakpoint = uiStore.selectedBreakpoint;
                    if (breakpoint !== null && selectedId !== null) {
                      componentStore.updateComponentResponsive(
                        selectedId,
                        breakpoint as any,
                        { display }
                      );
                    }
                  }}
                  disabled={!appStore.canEdit}
                />
                <span className="label-text text-xs font-medium">
                  Show on {uiStore.selectedBreakpoint === 'all' ? 'all devices' : uiStore.selectedBreakpoint?.replace('-', ' ') || 'device'}
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Tabs - Only show if component has events */}
        {hasEvents && (
          <div className="flex border-t border-base-300">
            <button
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                uiStore.propertiesPanelActiveTab === 'style'
                  ? 'text-primary border-b-2 border-primary bg-base-100'
                  : 'text-base-content/70 hover:text-base-content hover:bg-base-100/50'
              }`}
              onClick={() => uiStore.setPropertiesPanelActiveTab('style')}
            >
              Style
            </button>
            <button
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                uiStore.propertiesPanelActiveTab === 'events'
                  ? 'text-primary border-b-2 border-primary bg-base-100'
                  : 'text-base-content/70 hover:text-base-content hover:bg-base-100/50'
              }`}
              onClick={() => uiStore.setPropertiesPanelActiveTab('events')}
            >
              Events
            </button>
          </div>
        )}
      </div>

      {/* Scrollable Content Area */}
      <div className="p-3 overflow-y-auto flex-1">
        {/* Style Tab Content */}
        {(!hasEvents || uiStore.propertiesPanelActiveTab === 'style') && (
          <>
            {renderComponentSpecificProps()}

            {/* Style Object Editor for Paper Components */}
            {isPaperComponent && <StyleEditor />}

            {/* Layout properties for all non-Paper components (except Repeat/Condition/custom) */}
            {!isPaperComponent && !selectedComponent.type.startsWith('custom-') && selectedComponent.type !== 'Repeat' && selectedComponent.type !== 'Condition' && (
              <LayoutProperties
                componentType={selectedComponent.type}
                style={(() => {
                  // For View/ScrollView, handle responsive styles
                  if (selectedComponent.type === 'View' || selectedComponent.type === 'ScrollView' || selectedComponent.type === 'KeyboardAwareScrollView') {
                    const baseStyle = selectedComponent.props.style || {};
                    
                    // If "All Devices" selected, just show base style
                    if (uiStore.selectedBreakpoint === 'all') {
                      return baseStyle;
                    }
                    
                    // For specific breakpoints, merge base with breakpoint-specific overrides
                    const responsiveStyle = selectedComponent.responsive?.[uiStore.selectedBreakpoint]?.style;
                    return responsiveStyle ? { ...baseStyle, ...responsiveStyle } : baseStyle;
                  }
                  return selectedComponent.props.style || {};
                })()}
                contentContainerStyle={selectedComponent.props.contentContainerStyle}
                acceptsChildren={acceptsChildren}
                onStyleChange={handleStyleChange}
                onContentContainerStyleChange={handleContentContainerStyleChange}
              />
            )}
          </>
        )}

        {/* Events Tab Content */}
        {hasEvents && uiStore.propertiesPanelActiveTab === 'events' && (
          <EventEditor />
        )}
      </div>
    </div>
  );
});

export default PropertiesPanel;
