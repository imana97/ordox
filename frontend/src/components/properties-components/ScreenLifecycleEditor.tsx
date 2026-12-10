import { useState, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { MdClose, MdAdd } from 'react-icons/md';
import PropertyGroup from './PropertyGroup';
import MethodBindingDropdown from './MethodBindingDropdown';
import { showToast } from '../../utils/toast';
import { componentStore } from '../../stores/ComponentStore';
import { appStore } from '../../stores/AppStore';
import { screenLifecycleEvents } from '../../config/componentEvents';

const ScreenLifecycleEditor = observer(() => {
  const screen = componentStore.activeScreen;
  
  // Dropdown state for method binding
  const [selectedEventForBinding, setSelectedEventForBinding] = useState<string | null>(null);
  const bindButtonRefs = useRef<{ [eventName: string]: HTMLButtonElement | null }>({});

  if (!screen) return null;

  const currentEvents = screen.lifecycleEvents || {};

  // Parse event handlers to extract bound methods
  const parseEventHandlers = (eventCode: string): Array<{ storeName: string; methodName: string }> => {
    const methods: Array<{ storeName: string; methodName: string }> = [];
    
    if (!eventCode.trim()) return methods;
    
    // Match patterns like "StoreName.methodName()" or "StoreName.methodName(navigation, route)"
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
  const generateEventCode = (eventName: string, methods: Array<{ storeName: string; methodName: string }>): string => {
    if (methods.length === 0) return '';
    
    // onEnter gets navigation and route params, onLeave is cleanup (no params)
    if (eventName === 'onEnter') {
      const methodCalls = methods.map(m => `${m.storeName}.${m.methodName}(navigation, route)`).join('; ');
      return `(navigation, route) => { ${methodCalls}; }`;
    } else {
      // onLeave - cleanup function, no params
      const methodCalls = methods.map(m => `${m.storeName}.${m.methodName}()`).join('; ');
      return `() => { ${methodCalls}; }`;
    }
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
    const newCode = generateEventCode(eventName, newMethods);
    
    // Update screen lifecycle events
    const updatedEvents = {
      ...currentEvents,
      [eventName]: newCode,
    };
    componentStore.updateScreenLifecycleEvents(screen.id, updatedEvents);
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
      componentStore.updateScreenLifecycleEvents(screen.id, updatedEvents);
    } else {
      // Update with remaining methods
      const newCode = generateEventCode(eventName, newMethods);
      const updatedEvents = {
        ...currentEvents,
        [eventName]: newCode,
      };
      componentStore.updateScreenLifecycleEvents(screen.id, updatedEvents);
    }
    
    showToast('Method removed from event', 'success');
  };

  const handleClearAllMethods = (eventName: string) => {
    if (!appStore.canEdit) return;
    
    const updatedEvents = { ...currentEvents };
    delete updatedEvents[eventName];
    componentStore.updateScreenLifecycleEvents(screen.id, updatedEvents);
    showToast('All methods cleared from event', 'success');
  };

  return (
    <PropertyGroup title="Lifecycle Events">
      <div className="space-y-4 pb-32">
        {screenLifecycleEvents.map((event) => {
          const boundMethods = parseEventHandlers(currentEvents[event.name] || '');
          const hasBindings = boundMethods.length > 0;
          
          return (
            <div key={event.name} className="border border-base-300 rounded-lg p-3">
              {/* Event Header */}
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-semibold text-base-content">{event.name}</span>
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

              {/* Event Description */}
              <p className="text-xs text-base-content/60 mb-3">{event.description}</p>

              {/* Bound Methods List */}
              {hasBindings && (
                <div className="space-y-1 mb-3">
                  {boundMethods.map((method, index) => (
                    <div
                      key={`${method.storeName}.${method.methodName}-${index}`}
                      className="flex items-center justify-between bg-base-200 rounded px-2 py-1.5"
                    >
                      <code className="text-xs font-mono text-primary">
                        {method.storeName}.{method.methodName}()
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
                className="btn btn-xs btn-outline btn-primary w-full gap-1"
                onClick={() => setSelectedEventForBinding(event.name)}
                disabled={!appStore.canEdit}
              >
                <MdAdd size={14} />
                Bind Method
              </button>

              {/* Method Binding Dropdown */}
              {selectedEventForBinding === event.name && (
                <MethodBindingDropdown
                  componentId="__root_view__"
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
  );
});

export default ScreenLifecycleEditor;
