import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { MdCheck } from 'react-icons/md';

interface ThemeColors {
  primary: string;
  secondary: string;
  background: string;
  surface: string;
}

interface ThemeOption {
  name: string;
  colors: ThemeColors;
}

interface ThemeCardProps {
  id: string;
  themeName?: string;
  colors?: ThemeColors;
  themes?: ThemeOption[];
  onSelect: (theme: { name: string; colors: ThemeColors }) => void;
  disabled?: boolean;
  isSelected?: boolean;
}

// Single theme preview (used in grid)
const ThemePreview = ({
  theme,
  isSelected,
  onSelect,
  disabled,
}: {
  theme: ThemeOption;
  isSelected: boolean;
  onSelect: () => void;
  disabled: boolean;
}) => (
  <button
    onClick={onSelect}
    disabled={disabled}
    className={`relative aspect-square rounded-lg border-2 transition-all overflow-hidden ${
      isSelected
        ? 'border-primary ring-2 ring-primary/30 scale-105'
        : 'border-base-300 hover:border-primary/50 hover:scale-102'
    } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    style={{ backgroundColor: theme.colors.background }}
  >
    {/* Selected indicator */}
    {isSelected && (
      <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-primary flex items-center justify-center z-10">
        <MdCheck size={10} className="text-primary-content" />
      </div>
    )}
    
    {/* Color dots */}
    <div className="absolute top-1 left-1 flex gap-0.5">
      <div 
        className="w-2.5 h-2.5 rounded-full border border-black/10"
        style={{ backgroundColor: theme.colors.primary }}
      />
      <div 
        className="w-2.5 h-2.5 rounded-full border border-black/10"
        style={{ backgroundColor: theme.colors.secondary }}
      />
    </div>
    
    {/* Mini preview */}
    <div className="absolute inset-2 top-5 flex flex-col gap-1">
      <div 
        className="rounded p-1 flex-1"
        style={{ backgroundColor: theme.colors.surface }}
      >
        <div 
          className="w-full h-1.5 rounded-sm mb-1"
          style={{ backgroundColor: theme.colors.primary }}
        />
        <div 
          className="w-3/4 h-1 rounded-sm"
          style={{ backgroundColor: theme.colors.secondary, opacity: 0.5 }}
        />
      </div>
      <div 
        className="h-3 rounded text-[6px] flex items-center justify-center font-medium"
        style={{ 
          backgroundColor: theme.colors.primary,
          color: theme.colors.background,
        }}
      >
        {theme.name.slice(0, 8)}
      </div>
    </div>
  </button>
);

const ThemeCard = observer(({
  id: _id,
  themeName,
  colors,
  themes,
  onSelect,
  disabled = false,
  isSelected = false,
}: ThemeCardProps) => {
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null);

  // If themes array is provided, render grid selector
  if (themes && themes.length > 0) {
    const handleThemeSelect = (theme: ThemeOption) => {
      setSelectedTheme(theme.name);
    };

    const handleConfirm = () => {
      const theme = themes.find(t => t.name === selectedTheme);
      if (theme) {
        onSelect({ name: theme.name, colors: theme.colors });
      }
    };

    return (
      <div className="bg-base-200 rounded-lg p-3 border border-base-300">
        <p className="text-xs font-medium text-base-content/70 mb-2">Choose a theme</p>
        
        {/* Theme grid */}
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
          {themes.map((theme) => (
            <ThemePreview
              key={theme.name}
              theme={theme}
              isSelected={selectedTheme === theme.name}
              onSelect={() => handleThemeSelect(theme)}
              disabled={disabled}
            />
          ))}
        </div>
        
        {/* Selected theme name */}
        {selectedTheme && (
          <p className="text-xs text-center text-base-content/60 mt-2">
            {selectedTheme}
          </p>
        )}
        
        {/* Confirm button */}
        {selectedTheme && (
          <button
            onClick={handleConfirm}
            disabled={disabled}
            className="btn btn-primary btn-sm w-full mt-2"
          >
            Use this theme
          </button>
        )}
      </div>
    );
  }

  // Fallback: single theme card (legacy support)
  if (!themeName || !colors) return null;

  const handleSelect = () => {
    if (disabled) return;
    onSelect({ name: themeName, colors });
  };

  return (
    <button
      onClick={handleSelect}
      disabled={disabled}
      className={`relative w-full p-3 rounded-lg border transition-all text-left ${
        isSelected
          ? 'border-primary ring-2 ring-primary/20'
          : 'border-base-300 hover:border-primary/50'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      style={{ backgroundColor: colors.background }}
    >
      {isSelected && (
        <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
          <MdCheck size={12} className="text-primary-content" />
        </div>
      )}
      
      <div className="flex items-center justify-between gap-2">
        <span 
          className="font-medium text-sm"
          style={{ color: colors.primary }}
        >
          {themeName}
        </span>
        
        <div className="flex gap-1">
          <div 
            className="w-5 h-5 rounded-full border border-black/10"
            style={{ backgroundColor: colors.primary }}
          />
          <div 
            className="w-5 h-5 rounded-full border border-black/10"
            style={{ backgroundColor: colors.secondary }}
          />
          <div 
            className="w-5 h-5 rounded-full border border-black/10"
            style={{ backgroundColor: colors.surface }}
          />
        </div>
      </div>
      
      <div 
        className="mt-2 rounded p-2 flex items-center gap-2"
        style={{ backgroundColor: colors.surface }}
      >
        <div 
          className="px-2 py-1 rounded text-[10px] font-medium"
          style={{ 
            backgroundColor: colors.primary,
            color: colors.background,
          }}
        >
          Button
        </div>
        <span 
          className="text-[10px]"
          style={{ color: colors.secondary }}
        >
          Preview
        </span>
      </div>
    </button>
  );
});

export default ThemeCard;
