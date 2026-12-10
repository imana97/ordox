import { useState, useRef, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { componentStore } from '../../stores/ComponentStore';

interface PropertyBindingDropdownProps {
  componentId: string;
  onSelect: (binding: string) => void;
  booleanOnly?: boolean;
  numberOnly?: boolean;
  arrayOnly?: boolean;
  isOpen: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
}

const PropertyBindingDropdown = observer(({
  componentId,
  onSelect,
  booleanOnly = false,
  numberOnly = false,
  arrayOnly = false,
  isOpen,
  onClose,
  anchorRef,
}: PropertyBindingDropdownProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Format type for display (make array types more readable)
  const formatType = (type: string): string => {
    // Check if it's an array with object structure
    if (type.startsWith('Array<{') && type.includes(';')) {
      // Extract the array item structure
      const match = type.match(/Array<(\{[^}]+\})>/);
      if (match) {
        const objectType = match[1];
        // Split by semicolons and format each property on its own line
        const properties = objectType
          .slice(1, -1) // Remove { and }
          .split(';')
          .map(prop => prop.trim())
          .filter(prop => prop.length > 0);
        
        return `Array<{\n  ${properties.join(';\n  ')}\n}>`;
      }
    }
    return type;
  };

  // Get available stores for this component
  const availableStores = booleanOnly
    ? componentStore.getAvailableBooleanStoresForComponent(componentId)
    : numberOnly
    ? componentStore.getAvailableNumberStoresForComponent(componentId)
    : arrayOnly
    ? componentStore.getAvailableArrayStoresForComponent(componentId)
    : componentStore.getAvailableStoresForComponent(componentId);

  // Get repeat context (item, item.x, index) if inside a Repeat
  const repeatContext = componentStore.getAvailableRepeatContextForComponent(componentId);
  
  // Get route parameters from screen route (e.g., /profile/:userId -> route.params.userId)
  const routeParams = componentStore.getRouteParametersForScreen();
  
  // Combine route params, repeat context, and stores
  const allSources = [...routeParams, ...repeatContext, ...availableStores];

  // Close on click outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        anchorRef.current &&
        !anchorRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose, anchorRef]);

  if (!isOpen) return null;

  // Filter properties based on search term
  const filteredSources = allSources.map((source) => ({
    ...source,
    properties: source.properties.filter((prop) =>
      prop.name.toLowerCase().includes(searchTerm.toLowerCase())
    ),
  })).filter((source) => source.properties.length > 0);

  // Calculate dropdown position
  const getDropdownStyle = (): React.CSSProperties => {
    if (!anchorRef.current) return {};
    
    const rect = anchorRef.current.getBoundingClientRect();
    return {
      position: 'fixed',
      top: rect.bottom + 4,
      left: rect.left,
      zIndex: 9999,
    };
  };

  return (
    <div
      ref={dropdownRef}
      className="bg-base-100 border border-base-300 rounded-lg shadow-lg min-w-64 max-w-xs"
      style={getDropdownStyle()}
    >
      {/* Search input */}
      <div className="p-2 border-b border-base-300">
        <input
          type="text"
          placeholder="Search properties..."
          className="input input-sm w-full"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          autoFocus
        />
      </div>

      {/* Properties list */}
      <div className="max-h-60 overflow-y-auto">
        {allSources.length === 0 && (
          <div className="p-4 text-center text-sm text-base-content/70">
            No data stores or repeat context available.
            <br />
            Add a DataProvider or Repeat component as a parent.
          </div>
        )}

        {filteredSources.length === 0 && allSources.length > 0 && (
          <div className="p-4 text-center text-sm text-base-content/70">
            No properties match your search.
          </div>
        )}

        {filteredSources.map((source) => (
          <div key={source.storeName} className="py-1">
            {/* Store name header */}
            <div className="px-3 py-1 text-xs font-semibold text-base-content/50 bg-base-200">
              {source.storeName}
            </div>

            {/* Properties */}
            {source.properties.map((prop) => (
              <button
                key={`${source.storeName}.${prop.name}`}
                className="w-full px-4 py-2 text-left text-sm hover:bg-base-200 transition-colors"
                onClick={() => {
                  // For repeat context (ends with []), just use the property name (e.g., {item.name}, {index})
                  // For stores, use StoreName.propertyName (e.g., {Todo.count})
                  const binding = source.storeName.endsWith('[]') 
                    ? `{${prop.name}}` 
                    : `{${source.storeName}.${prop.name}}`;
                  onSelect(binding);
                  onClose();
                  setSearchTerm('');
                }}
              >
                <div className="font-mono text-primary">{prop.name}</div>
                <pre className="text-xs text-base-content/50 mt-0.5 whitespace-pre-wrap break-all font-mono">
                  {formatType(prop.type)}
                </pre>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
});

export default PropertyBindingDropdown;

