import { useState, useRef } from 'react';
import { MdLink } from 'react-icons/md';
import PropertyBindingDropdown from './PropertyBindingDropdown';

interface PropertyCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (value: boolean | string) => void; // Can be boolean or binding string
  showBindButton?: boolean;
  componentId?: string;
  bindingValue?: string; // Current binding value (when prop contains a binding string)
}

const PropertyCheckbox = ({ 
  label, 
  checked, 
  onChange,
  showBindButton = false,
  componentId,
  bindingValue,
}: PropertyCheckboxProps) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const bindButtonRef = useRef<HTMLButtonElement>(null);

  const hasBinding = typeof bindingValue === 'string' && bindingValue.includes('{') && bindingValue.includes('}');

  const handleBindingSelect = (binding: string) => {
    onChange(binding);
  };

  const handleCheckboxChange = (newChecked: boolean) => {
    onChange(newChecked);
  };

  return (
    <div className="form-control">
      <div className="label cursor-pointer justify-start gap-2 p-0">
        {showBindButton && componentId && (
          <button
            ref={bindButtonRef}
            type="button"
            className={`btn btn-xs btn-square btn-ghost ${hasBinding ? 'btn-primary' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              setIsDropdownOpen(!isDropdownOpen);
            }}
            title="Bind to boolean store property"
          >
            <MdLink size={14} />
          </button>
        )}
        <label className="label cursor-pointer justify-start gap-2 flex-1 p-0">
          <input
            type="checkbox"
            className="checkbox checkbox-sm"
            checked={checked}
            onChange={(e) => handleCheckboxChange(e.target.checked)}
            disabled={hasBinding}
          />
          <span className="label-text text-xs font-medium text-base-content">
            {label}
            {hasBinding && (
              <span className="ml-2 text-primary font-mono text-xs">
                {bindingValue}
              </span>
            )}
          </span>
        </label>
      </div>
      {showBindButton && componentId && (
        <PropertyBindingDropdown
          componentId={componentId}
          onSelect={handleBindingSelect}
          booleanOnly={true}
          isOpen={isDropdownOpen}
          onClose={() => setIsDropdownOpen(false)}
          anchorRef={bindButtonRef}
        />
      )}
    </div>
  );
};

export default PropertyCheckbox;
