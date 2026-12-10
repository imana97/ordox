import { useState, useRef } from 'react';
import { MdLink } from 'react-icons/md';
import PropertyBindingDropdown from './PropertyBindingDropdown';

interface PropertySelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  showBindButton?: boolean;
  componentId?: string;
}

const PropertySelect = ({ 
  label, 
  value, 
  onChange, 
  options,
  showBindButton = false,
  componentId,
}: PropertySelectProps) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const bindButtonRef = useRef<HTMLButtonElement>(null);

  // Check if value contains binding
  const hasBinding = typeof value === 'string' && value.includes('{') && value.includes('}');

  const handleBindingSelect = (binding: string) => {
    onChange(binding);
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    // Selecting a new value from dropdown clears any binding
    onChange(e.target.value);
  };

  return (
    <fieldset className="fieldset w-full">
      <legend className="fieldset-legend text-xs font-medium">
        {label}
        {hasBinding && (
          <span className="ml-2 text-primary font-mono text-xs">
            {value}
          </span>
        )}
      </legend>
      {showBindButton && componentId ? (
        <div className="join w-full">
          <button
            ref={bindButtonRef}
            type="button"
            className={`btn btn-sm btn-square join-item ${hasBinding ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            title={hasBinding ? 'Change binding or unlink' : 'Bind to store property'}
          >
            <MdLink size={16} />
          </button>
          <select
            className="select select-sm join-item flex-1"
            value={hasBinding ? '' : value}
            onChange={handleSelectChange}
          >
            {hasBinding && (
              <option value="" disabled>
                Bound to {value}
              </option>
            )}
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <select
          className="select select-sm w-full"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
      {showBindButton && componentId && (
        <PropertyBindingDropdown
          componentId={componentId}
          onSelect={handleBindingSelect}
          booleanOnly={false}
          isOpen={isDropdownOpen}
          onClose={() => setIsDropdownOpen(false)}
          anchorRef={bindButtonRef}
        />
      )}
    </fieldset>
  );
};

export default PropertySelect;
