import { useState, useRef } from 'react';
import { MdLink, MdClose } from 'react-icons/md';
import PropertyBindingDropdown from './PropertyBindingDropdown';

interface PropertyInputProps {
  label: string;
  type?: 'text' | 'number';
  value: string | number;
  onChange: (value: string) => void;
  placeholder?: string;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  showBindButton?: boolean;
  componentId?: string;
  numberOnly?: boolean;
  arrayOnly?: boolean;
  bindingValue?: string; // Separate binding value for number inputs
  onBindingChange?: (binding: string) => void; // Callback for binding changes
}

const PropertyInput = ({ 
  label, 
  type = 'text', 
  value, 
  onChange, 
  placeholder,
  min,
  max,
  step,
  showBindButton = false,
  componentId,
  numberOnly = false,
  arrayOnly = false,
  bindingValue,
  onBindingChange,
}: PropertyInputProps) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const bindButtonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Check if value contains binding
  const hasBinding = bindingValue 
    ? (arrayOnly ? !!bindingValue : (bindingValue.includes('{') && bindingValue.includes('}')))
    : (typeof value === 'string' && value.includes('{') && value.includes('}'));

  const handleBindingSelect = (binding: string) => {
    if (onBindingChange) {
      // For number inputs with separate binding prop
      onBindingChange(binding);
    } else if (inputRef.current && type === 'text') {
      // For text inputs, insert at cursor position
      const input = inputRef.current;
      const cursorPos = input.selectionStart || 0;
      const currentValue = String(value);
      const newValue = 
        currentValue.slice(0, cursorPos) + 
        binding + 
        currentValue.slice(cursorPos);
      onChange(newValue);
      
      // Set cursor position after the inserted binding (only works for text inputs)
      setTimeout(() => {
        input.focus();
        const newCursorPos = cursorPos + binding.length;
        input.setSelectionRange(newCursorPos, newCursorPos);
      }, 0);
    } else {
      // Fallback: replace value with binding
      onChange(binding);
    }
  };

  const handleRemoveBinding = () => {
    if (onBindingChange) {
      onBindingChange('');
    }
  };

  return (
    <fieldset className="fieldset w-full">
      <legend className="fieldset-legend text-xs font-medium">
        {label}
        {hasBinding && bindingValue && (
          <span className="ml-2 text-primary font-mono text-xs inline-flex items-center gap-1">
            {bindingValue}
            <button
              type="button"
              className="btn btn-xs btn-circle btn-ghost"
              onClick={handleRemoveBinding}
              title="Remove binding"
            >
              <MdClose size={12} />
            </button>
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
            title={hasBinding ? 'Add or change binding' : 'Bind to store property'}
          >
            <MdLink size={16} />
          </button>
          <label className="input input-sm join-item flex-1">
            <input
              ref={inputRef}
              type={type}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              min={min}
              max={max}
              step={step}
              disabled={hasBinding && !!bindingValue}
            />
          </label>
        </div>
      ) : (
        <input
          ref={inputRef}
          className="input input-sm w-full"
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          min={min}
          max={max}
          step={step}
        />
      )}
      {showBindButton && componentId && (
        <PropertyBindingDropdown
          componentId={componentId}
          onSelect={handleBindingSelect}
          booleanOnly={false}
          numberOnly={numberOnly}
          arrayOnly={arrayOnly}
          isOpen={isDropdownOpen}
          onClose={() => setIsDropdownOpen(false)}
          anchorRef={bindButtonRef}
        />
      )}
    </fieldset>
  );
};

export default PropertyInput;
