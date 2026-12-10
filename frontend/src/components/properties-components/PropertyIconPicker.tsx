import { useMemo, useRef, useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { reaction } from 'mobx';
import { MdLink, MdClose } from 'react-icons/md';
import { MATERIAL_ICONS } from '../../utils/materialIcons';
import { uiStore } from '../../stores/UIStore';
import { MaterialIcon } from '../MaterialIcon';
import PropertyBindingDropdown from './PropertyBindingDropdown';

interface PropertyIconPickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  showBindButton?: boolean;
  componentId?: string;
}

// Create a unique ID for each picker instance
let pickerIdCounter = 0;

const PropertyIconPicker = observer(({ 
  label, 
  value, 
  onChange, 
  placeholder = 'Search icons...',
  showBindButton = false,
  componentId,
}: PropertyIconPickerProps) => {
  const dropdownRef = useRef<HTMLFieldSetElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const bindButtonRef = useRef<HTMLButtonElement>(null);
  const pickerIdRef = useRef(`icon-picker-${++pickerIdCounter}`);
  const pickerId = pickerIdRef.current;
  const [isBindDropdownOpen, setIsBindDropdownOpen] = useState(false);

  const isOpen = uiStore.iconPicker.openPickerId === pickerId;

  // Check if value contains binding
  const hasBinding = typeof value === 'string' && value.includes('{') && value.includes('}');

  // Filter icons based on search
  const filteredIcons = useMemo(() => {
    if (!uiStore.iconPicker.searchTerm) return MATERIAL_ICONS.slice(0, 50); // Show first 50 by default
    
    const search = uiStore.iconPicker.searchTerm.toLowerCase();
    return MATERIAL_ICONS.filter(icon => 
      icon.toLowerCase().includes(search)
    ).slice(0, 50); // Limit to 50 results for performance
  }, [uiStore.iconPicker.searchTerm]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const disposer = reaction(
      () => uiStore.iconPicker.openPickerId,
      (openId) => {
        if (openId === pickerId) {
          const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
              uiStore.setIconPickerOpen(null);
            }
          };

          document.addEventListener('mousedown', handleClickOutside);
          return () => document.removeEventListener('mousedown', handleClickOutside);
        }
      }
    );

    return () => disposer();
  }, [pickerId]);

  const handleSelect = (iconName: string) => {
    onChange(iconName);
    uiStore.setIconPickerSearchTerm('');
    uiStore.setIconPickerOpen(null);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    uiStore.setIconPickerSearchTerm(val);
    onChange(val);
    if (!isOpen) uiStore.setIconPickerOpen(pickerId);
  };

  const handleInputFocus = () => {
    uiStore.setIconPickerOpen(pickerId);
    uiStore.setIconPickerSearchTerm(value);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onChange('');
    uiStore.setIconPickerSearchTerm('');
    uiStore.setIconPickerOpen(null);
  };

  const handleBindingSelect = (binding: string) => {
    onChange(binding);
  };

  return (
    <fieldset className="fieldset w-full" ref={dropdownRef}>
      <legend className="fieldset-legend text-xs font-medium">{label}</legend>
      
      {showBindButton && componentId ? (
        <div className="join w-full">
          <button
            ref={bindButtonRef}
            type="button"
            className={`btn btn-sm btn-square join-item ${hasBinding ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setIsBindDropdownOpen(!isBindDropdownOpen)}
            title={hasBinding ? 'Change binding or unlink' : 'Bind to store property'}
          >
            <MdLink size={16} />
          </button>
          <label className="input input-sm join-item flex-1 flex items-center gap-1 pr-1">
            {value && !isOpen && !hasBinding && (
              <div className="flex items-center pointer-events-none">
                <MaterialIcon name={value} size={16} color="#666" />
              </div>
            )}
            <input
              ref={inputRef}
              type="text"
              className="grow"
              value={isOpen ? uiStore.iconPicker.searchTerm : value}
              onChange={handleInputChange}
              onFocus={handleInputFocus}
              placeholder={hasBinding ? 'Type to unlink' : placeholder}
              autoComplete="off"
            />
            {value && (
              <button
                type="button"
                className="btn btn-xs btn-circle btn-ghost"
                onClick={handleClear}
                title="Clear"
              >
                <MdClose size={14} />
              </button>
            )}
          </label>
        </div>
      ) : (
        <div className="relative">
          <label className="input input-sm w-full flex items-center gap-1 pr-1">
            {value && !isOpen && (
              <div className="flex items-center pointer-events-none">
                <MaterialIcon name={value} size={16} color="#666" />
              </div>
            )}
            <input
              ref={inputRef}
              type="text"
              className="grow"
              value={isOpen ? uiStore.iconPicker.searchTerm : value}
              onChange={handleInputChange}
              onFocus={handleInputFocus}
              placeholder={placeholder}
              autoComplete="off"
            />
            {value && (
              <button
                type="button"
                className="btn btn-xs btn-circle btn-ghost"
                onClick={handleClear}
                title="Clear"
              >
                <MdClose size={14} />
              </button>
            )}
          </label>
        </div>
      )}

      <div className="relative">
        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-base-100 border border-base-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
            {filteredIcons.length > 0 ? (
              <ul className="menu menu-sm p-1">
                {filteredIcons.map((iconName) => (
                  <li key={iconName}>
                    <button
                      type="button"
                      className={`flex items-center gap-2 ${
                        value === iconName ? 'active' : ''
                      }`}
                      onClick={() => handleSelect(iconName)}
                    >
                      <MaterialIcon 
                        name={iconName} 
                        size={18} 
                        color="currentColor" 
                      />
                      <span className="font-mono text-xs flex-1 text-left">
                        {iconName}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-3 text-sm text-base-content/60 text-center">
                No icons found
              </div>
            )}
            {!uiStore.iconPicker.searchTerm && (
              <div className="p-2 text-xs text-base-content/50 text-center border-t border-base-300">
                Type to search {MATERIAL_ICONS.length} icons
              </div>
            )}
          </div>
        )}
      </div>

      {showBindButton && componentId && (
        <PropertyBindingDropdown
          componentId={componentId}
          onSelect={handleBindingSelect}
          booleanOnly={false}
          isOpen={isBindDropdownOpen}
          onClose={() => setIsBindDropdownOpen(false)}
          anchorRef={bindButtonRef}
        />
      )}
    </fieldset>
  );
});

export default PropertyIconPicker;

