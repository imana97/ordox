import { useState, useRef } from 'react';
import { MdLink, MdClose } from 'react-icons/md';
import PropertyGroup from './PropertyGroup';
import PropertyBindingDropdown from './PropertyBindingDropdown';
import { observer } from 'mobx-react-lite';
import { componentStore } from '../../stores/ComponentStore';

interface RepeatPropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const RepeatProperties = observer(({ props, onPropChange }: RepeatPropertiesProps) => {
  const selectedComponentId = componentStore.selectedComponentId;
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const bindButtonRef = useRef<HTMLButtonElement>(null);
  
  // Handle array binding - store in arrayPath as StoreName.propertyName format
  const handleArrayBindingChange = (binding: string) => {
    // Remove curly braces if present (binding comes as {StoreName.propertyName})
    const cleanedBinding = binding.replace(/[{}]/g, '');
    onPropChange('arrayPath', cleanedBinding);
  };

  const handleRemoveArrayBinding = () => {
    onPropChange('arrayPath', '');
  };

  return (
    <PropertyGroup title="Array Binding">
      <fieldset className="fieldset w-full">
        <legend className="fieldset-legend text-xs font-medium">
          Array Path
          {props.arrayPath && (
            <span className="ml-2 text-primary font-mono text-xs inline-flex items-center gap-1">
              {props.arrayPath}
              <button
                type="button"
                className="btn btn-xs btn-circle btn-ghost"
                onClick={handleRemoveArrayBinding}
                title="Remove binding"
              >
                <MdClose size={12} />
              </button>
            </span>
          )}
        </legend>
        <div className="join w-full">
          <button
            ref={bindButtonRef}
            type="button"
            className={`btn btn-sm btn-square join-item ${props.arrayPath ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            title="Bind to array property"
          >
            <MdLink size={16} />
          </button>
          <input
            className="input input-sm join-item flex-1"
            type="text"
            value={props.arrayPath || ''}
            placeholder="Select an array from store"
            disabled
            readOnly
          />
        </div>
        {selectedComponentId && (
          <PropertyBindingDropdown
            componentId={selectedComponentId}
            onSelect={handleArrayBindingChange}
            booleanOnly={false}
            numberOnly={false}
            arrayOnly={true}
            isOpen={isDropdownOpen}
            onClose={() => setIsDropdownOpen(false)}
            anchorRef={bindButtonRef}
          />
        )}
      </fieldset>
      
      {props.arrayPath ? (
        <div className="alert alert-success p-2 mt-2">
          <div>
            <p className="text-xs font-semibold">Repeat active</p>
            <p className="text-xs mt-1">
              Children can access: <code className="font-mono text-primary">{'{item.field}'}</code>, <code className="font-mono text-primary">{'{index}'}</code>
            </p>
          </div>
        </div>
      ) : (
        <div className="alert alert-warning p-2 mt-2">
          <div>
            <p className="text-xs font-semibold">No array bound</p>
            <p className="text-xs mt-1">Click the bind button to select an array from your store</p>
          </div>
        </div>
      )}
      
      <fieldset className="fieldset w-full mt-3">
        <label className="label cursor-pointer justify-start gap-2">
          <input
            type="checkbox"
            className="checkbox checkbox-sm"
            checked={props.useVirtualization !== false}
            onChange={(e) => onPropChange('useVirtualization', e.target.checked)}
          />
          <span className="label-text text-xs font-medium">Use Virtualization (FlatList)</span>
        </label>
        <p className="text-xs text-base-content/60 mt-1 ml-6">
          {props.useVirtualization !== false 
            ? 'Renders as FlatList - optimized for large lists but cannot be nested in ScrollView'
            : 'Renders as .map() - can be nested in ScrollView but renders all items at once'}
        </p>
      </fieldset>
    </PropertyGroup>
  );
});

export default RepeatProperties;
