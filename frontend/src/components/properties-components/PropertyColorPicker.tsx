import { useState, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { MdPalette, MdLink, MdClose } from 'react-icons/md';
import { themeStore } from '../../stores/ThemeStore';
import PropertyBindingDropdown from './PropertyBindingDropdown';

interface PropertyColorPickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  showBindButton?: boolean;
  componentId?: string;
}

// Material Design 3 theme colors organized by category
const THEME_COLORS = {
  'Primary Colors': [
    { name: 'primary', label: 'Primary' },
    { name: 'onPrimary', label: 'On Primary' },
    { name: 'primaryContainer', label: 'Primary Container' },
    { name: 'onPrimaryContainer', label: 'On Primary Container' },
  ],
  'Secondary Colors': [
    { name: 'secondary', label: 'Secondary' },
    { name: 'onSecondary', label: 'On Secondary' },
    { name: 'secondaryContainer', label: 'Secondary Container' },
    { name: 'onSecondaryContainer', label: 'On Secondary Container' },
  ],
  'Tertiary Colors': [
    { name: 'tertiary', label: 'Tertiary' },
    { name: 'onTertiary', label: 'On Tertiary' },
    { name: 'tertiaryContainer', label: 'Tertiary Container' },
    { name: 'onTertiaryContainer', label: 'On Tertiary Container' },
  ],
  'Error Colors': [
    { name: 'error', label: 'Error' },
    { name: 'onError', label: 'On Error' },
    { name: 'errorContainer', label: 'Error Container' },
    { name: 'onErrorContainer', label: 'On Error Container' },
  ],
  'Surface Colors': [
    { name: 'background', label: 'Background' },
    { name: 'onBackground', label: 'On Background' },
    { name: 'surface', label: 'Surface' },
    { name: 'onSurface', label: 'On Surface' },
    { name: 'surfaceVariant', label: 'Surface Variant' },
    { name: 'onSurfaceVariant', label: 'On Surface Variant' },
    { name: 'surfaceDisabled', label: 'Surface Disabled' },
    { name: 'onSurfaceDisabled', label: 'On Surface Disabled' },
  ],
  'Other Colors': [
    { name: 'outline', label: 'Outline' },
    { name: 'outlineVariant', label: 'Outline Variant' },
    { name: 'shadow', label: 'Shadow' },
    { name: 'scrim', label: 'Scrim' },
    { name: 'inverseSurface', label: 'Inverse Surface' },
    { name: 'inverseOnSurface', label: 'Inverse On Surface' },
    { name: 'inversePrimary', label: 'Inverse Primary' },
    { name: 'backdrop', label: 'Backdrop' },
  ],
};

// Helper to convert any color value to hex for the color picker
const toHexColor = (color: string): string => {
  if (!color) return '#000000';
  if (color.startsWith('#')) return color;
  // For non-hex colors, return a default
  return '#000000';
};

// Helper to convert RGBA to HEX
const rgbaToHex = (color: string): string => {
  if (!color) return '#000000';
  
  // If already hex, return as is
  if (color.startsWith('#')) return color.toUpperCase();
  
  // Parse rgba() or rgb()
  const rgbaMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*[\d.]+)?\)/);
  if (rgbaMatch) {
    const r = parseInt(rgbaMatch[1]);
    const g = parseInt(rgbaMatch[2]);
    const b = parseInt(rgbaMatch[3]);
    
    const toHex = (n: number) => {
      const hex = n.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };
    
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  }
  
  // If format not recognized, return as is
  return color;
};

const PropertyColorPicker = observer(({ 
  label, 
  value, 
  onChange, 
  placeholder,
  showBindButton = false,
  componentId,
}: PropertyColorPickerProps) => {
  const [isBindDropdownOpen, setIsBindDropdownOpen] = useState(false);
  const bindButtonRef = useRef<HTMLButtonElement>(null);
  
  // Get current theme colors
  const theme = themeStore.activeTheme;
  const themeColors = theme?.colors || {};

  // Check if value contains binding
  const hasBinding = typeof value === 'string' && value.includes('{') && value.includes('}');

  const handleThemeColorSelect = (colorName: string) => {
    // Get the hex value from theme colors
    const colorValue = (themeColors as Record<string, unknown>)[colorName];
    if (colorValue && typeof colorValue === 'string') {
      // Convert RGBA to HEX before setting
      const hexValue = rgbaToHex(colorValue);
      onChange(hexValue);
    }
  };

  const handleBindingSelect = (binding: string) => {
    onChange(binding);
  };

  const handleClear = () => {
    onChange('');
  };

  return (
    <fieldset className="fieldset w-full">
      <legend className="fieldset-legend text-xs font-medium">{label}</legend>
      <div className="join w-full">
        {/* Bind Button */}
        {showBindButton && componentId && (
          <button
            ref={bindButtonRef}
            type="button"
            className={`btn btn-sm btn-square join-item ${hasBinding ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setIsBindDropdownOpen(!isBindDropdownOpen)}
            title={hasBinding ? 'Change binding or unlink' : 'Bind to store property'}
          >
            <MdLink size={16} />
          </button>
        )}
        
        {/* Color Picker */}
        <input
          type="color"
          value={toHexColor(value)}
          onChange={(e) => onChange(e.target.value)}
          className="w-10 h-8 border border-base-300 cursor-pointer p-0.5 join-item"
          title={hasBinding ? 'Pick a color to unlink' : 'Pick a color'}
        />
        
        {/* Text Input with Clear Button */}
        <label className="input input-sm join-item flex-1 h-8 min-h-8 flex items-center gap-1 pr-1">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="grow"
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
        
        {/* Theme Colors Dropdown */}
        <div className="dropdown dropdown-end">
          <button
            type="button"
            tabIndex={0}
            className="btn btn-sm h-8 min-h-8 px-2 btn-ghost join-item"
            title="Select from theme colors"
          >
            <MdPalette size={16} />
          </button>
          <div
            tabIndex={0}
            className="dropdown-content bg-base-100 border border-base-300 rounded-box z-[1] w-66 p-2 shadow-lg max-h-96 overflow-y-auto"
          >
            {Object.entries(THEME_COLORS).map(([category, colors]) => (
              <div key={category} className="w-full mb-2">
                <div className="text-xs font-semibold opacity-60 px-3 py-2">{category}</div>
                <div className="flex flex-col">
                  {colors.map(({ name, label: colorLabel }) => {
                    const colorValue = (themeColors as Record<string, unknown>)[name];
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => handleThemeColorSelect(name)}
                        className="text-xs flex items-center gap-2 justify-start px-3 py-2 hover:bg-base-200 rounded w-full text-left"
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-base-300 flex-shrink-0"
                          style={{ backgroundColor: typeof colorValue === 'string' ? colorValue : undefined }}
                        />
                        <span className="flex-1">{colorLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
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

export default PropertyColorPicker;
