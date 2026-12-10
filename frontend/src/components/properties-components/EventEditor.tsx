import { useState, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { MdClose, MdAdd } from 'react-icons/md';
import PropertyGroup from './PropertyGroup';
import MethodBindingDropdown from './MethodBindingDropdown';
import { showToast } from '../../utils/toast';
import { componentStore } from '../../stores/ComponentStore';
import { appStore } from '../../stores/AppStore';
import { getComponentEvents } from '../../config/componentEvents';

const EventEditor = observer(() => {
  const selectedId = componentStore.selectedComponentId;
  const selectedComponent = selectedId ? componentStore.findComponentById(selectedId) : null;
  
  // Dropdown state for method binding
  const [selectedEventForBinding, setSelectedEventForBinding] = useState<string | null>(null);
  const bindButtonRefs = useRef<{ [eventName: string]: HTMLButtonElement | null }>({});

  if (!selectedComponent) return null;

  const componentType = selectedComponent.type;
  
  // For custom components, get events from their function properties
  const customComponentProps = componentType.startsWith('custom-')
    ? componentStore.getCustomComponentByName(componentType.replace('custom-', ''))?.properties
    : undefined;
  const availableEvents = getComponentEvents(componentType, customComponentProps);
  const currentEvents = selectedComponent.events || {};

  // Parse event handlers to extract bound methods
  // Format: "(event, index) => { StoreName.methodName(event, index); AnotherStore.method(event, index); }"
  const parseEventHandlers = (eventCode: string): Array<{ storeName: string; methodName: string }> => {
    const methods: Array<{ storeName: string; methodName: string }> = [];
    
    if (!eventCode.trim()) return methods;
    
    // Match patterns like "StoreName.methodName(event)"
    const pattern = /(\w+)\.(\w+)\([^)]*\)/g;
    let match;
    
    while ((match = pattern.exec(eventCode)) !== null) {
      methods.push({
        storeName: match[1],
        methodName: match[2],
      });
    }
    
    return methods;
  };

  // Generate event handler code from bound methods
  // Always includes index as second argument (undefined if not in Repeat)
  const generateEventCode = (methods: Array<{ storeName: string; methodName: string }>): string => {
    if (methods.length === 0) return '';
    
    const methodCalls = methods.map(m => `${m.storeName}.${m.methodName}(event, index)`).join('; ');
    return `(event, index) => { ${methodCalls}; }`;
  };

  const handleAddMethod = (eventName: string, storeName: string, methodName: string) => {
    if (!appStore.canEdit) return;
    
    const existingCode = currentEvents[eventName] || '';
    const existingMethods = parseEventHandlers(existingCode);
    
    // Check if method already bound
    if (existingMethods.some(m => m.storeName === storeName && m.methodName === methodName)) {
      showToast('Method already bound to this event', 'info');
      return;
    }
    
    // Add new method
    const newMethods = [...existingMethods, { storeName, methodName }];
    const newCode = generateEventCode(newMethods);
    
    // Update component events
    const updatedEvents = {
      ...currentEvents,
      [eventName]: newCode,
    };
    componentStore.updateComponentEvents(selectedComponent.id, updatedEvents);
    showToast('Method bound to event', 'success');
  };

  const handleRemoveMethod = (eventName: string, storeName: string, methodName: string) => {
    if (!appStore.canEdit) return;
    
    const existingCode = currentEvents[eventName] || '';
    const existingMethods = parseEventHandlers(existingCode);
    
    // Remove method
    const newMethods = existingMethods.filter(
      m => !(m.storeName === storeName && m.methodName === methodName)
    );
    
    if (newMethods.length === 0) {
      // Remove event entirely if no methods left
      const updatedEvents = { ...currentEvents };
      delete updatedEvents[eventName];
      componentStore.updateComponentEvents(selectedComponent.id, updatedEvents);
    } else {
      // Update with remaining methods
      const newCode = generateEventCode(newMethods);
      const updatedEvents = {
        ...currentEvents,
        [eventName]: newCode,
      };
      componentStore.updateComponentEvents(selectedComponent.id, updatedEvents);
    }
    
    showToast('Method removed from event', 'success');
  };

  const handleClearAllMethods = (eventName: string) => {
    if (!appStore.canEdit) return;
    
    const updatedEvents = { ...currentEvents };
    delete updatedEvents[eventName];
    componentStore.updateComponentEvents(selectedComponent.id, updatedEvents);
    showToast('All methods cleared from event', 'success');
  };

  if (availableEvents.length === 0) {
    return (
      <PropertyGroup>
        <p className="text-xs text-base-content/60">
          No events available for this component type
        </p>
      </PropertyGroup>
    );
  }

  return (
    <>
      <PropertyGroup title="Events">
        <div className="pb-64">
        {availableEvents.map((event) => {
          const boundMethods = parseEventHandlers(currentEvents[event.name] || '');
          const hasBindings = boundMethods.length > 0;
          
          return (
            <div key={event.name} className="mb-4 last:mb-0">
              {/* Event Header */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-base-content">{event.name}</span>
                  {hasBindings && (
                    <button
                      className="btn btn-xs btn-ghost btn-circle"
                      onClick={() => handleClearAllMethods(event.name)}
                      disabled={!appStore.canEdit}
                      title="Clear all methods"
                    >
                      <MdClose size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* Event Description */}
              <p className="text-xs text-base-content/60 mb-2">{event.description}</p>

              {/* Bound Methods List */}
              {hasBindings && (
                <div className="space-y-1 mb-2">
                  {boundMethods.map((method, index) => (
                    <div
                      key={`${method.storeName}.${method.methodName}-${index}`}
                      className="flex items-center justify-between bg-base-200 rounded px-2 py-1"
                    >
                      <code className="text-xs font-mono text-primary">
                        {method.storeName}.{method.methodName}(event)
                      </code>
                      <button
                        className="btn btn-xs btn-ghost btn-circle"
                        onClick={() => handleRemoveMethod(event.name, method.storeName, method.methodName)}
                        disabled={!appStore.canEdit}
                        title="Remove method"
                      >
                        <MdClose size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Bind Button */}
              <button
                ref={(el) => { bindButtonRefs.current[event.name] = el; }}
                className="btn btn-xs btn-primary w-full gap-1"
                onClick={() => setSelectedEventForBinding(event.name)}
                disabled={!appStore.canEdit}
              >
                <MdAdd size={14} />
                Bind Method
              </button>

              {/* Method Binding Dropdown */}
              {selectedEventForBinding === event.name && (
                <MethodBindingDropdown
                  componentId={selectedComponent.id}
                  onSelect={(storeName, methodName) => {
                    handleAddMethod(event.name, storeName, methodName);
                    setSelectedEventForBinding(null);
                  }}
                  isOpen={true}
                  onClose={() => setSelectedEventForBinding(null)}
                  anchorRef={
                    {
                      current: bindButtonRefs.current[event.name],
                    } as React.RefObject<HTMLElement>
                  }
                />
              )}
            </div>
          );
        })}
        </div>
      </PropertyGroup>
    </>
  );
});

export default EventEditor;
