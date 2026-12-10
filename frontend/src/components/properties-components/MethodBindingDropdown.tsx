import { useState, useRef, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { componentStore } from '../../stores/ComponentStore';
import { uiStore } from '../../stores/UIStore';

interface MethodBindingDropdownProps {
  componentId: string;
  onSelect: (storeName: string, methodName: string, parameters: any[]) => void;
  isOpen: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
}

const MethodBindingDropdown = observer(({
  componentId,
  onSelect,
  isOpen,
  onClose,
  anchorRef,
}: MethodBindingDropdownProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Get available methods for this component
  const availableMethods = componentStore.getAvailableMethodsForComponent(componentId);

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

  // Filter methods based on search term
  const filteredSources = availableMethods.map((source) => ({
    ...source,
    methods: source.methods.filter((method) =>
      method.name.toLowerCase().includes(searchTerm.toLowerCase())
    ),
  })).filter((source) => source.methods.length > 0);

  // Calculate dropdown position and width
  const getDropdownStyle = (): React.CSSProperties => {
    if (!anchorRef.current) return {};
    
    const rect = anchorRef.current.getBoundingClientRect();
    const panelWidth = uiStore.propertiesPanel.width;
    const dropdownWidth = panelWidth * 0.85;
    
    return {
      position: 'fixed',
      top: rect.bottom + 4,
      left: rect.left,
      width: `${dropdownWidth}px`,
      zIndex: 9999,
    };
  };

  // Format method signature for display
  const formatMethodSignature = (method: any): string => {
    const params = method.parameters.map((p: any) => 
      `${p.name}${p.optional ? '?' : ''}: ${p.type}`
    ).join(', ');
    return `${method.name}(${params}): ${method.returnType}`;
  };

  return (
    <div
      ref={dropdownRef}
      className="bg-base-100 border border-base-300 rounded-lg shadow-lg"
      style={getDropdownStyle()}
    >
      {/* Search input */}
      <div className="p-2 border-b border-base-300">
        <input
          type="text"
          placeholder="Search methods..."
          className="input input-sm w-full"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          autoFocus
        />
      </div>

      {/* Methods list */}
      <div className="max-h-60 overflow-y-auto">
        {availableMethods.length === 0 && (
          <div className="p-4 text-center text-sm text-base-content/70">
            No data store methods available.
            <br />
            Add a DataProvider and publish a data store with methods.
          </div>
        )}

        {filteredSources.length === 0 && availableMethods.length > 0 && (
          <div className="p-4 text-center text-sm text-base-content/70">
            No methods match your search.
          </div>
        )}

        {filteredSources.map((source) => (
          <div key={source.storeName} className="py-1">
            {/* Store name header */}
            <div className="px-3 py-1 text-xs font-semibold text-base-content/50 bg-base-200">
              {source.storeName}
            </div>

            {/* Methods */}
            {source.methods.map((method) => (
              <button
                key={`${source.storeName}.${method.name}`}
                className="w-full px-4 py-2 text-left text-sm hover:bg-base-200 transition-colors"
                onClick={() => {
                  onSelect(source.storeName, method.name, method.parameters);
                  onClose();
                  setSearchTerm('');
                }}
              >
                <div className="font-mono text-primary">{method.name}</div>
                <pre className="text-xs text-base-content/50 mt-0.5 whitespace-pre-wrap break-all font-mono">
                  {formatMethodSignature(method)}
                </pre>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
});

export default MethodBindingDropdown;

