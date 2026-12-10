import { observer } from 'mobx-react-lite';
import { useEffect } from 'react';
import { MdClose, MdSave, MdSaveAs, MdCancel } from 'react-icons/md';
import { Button, Card } from 'react-native-paper';
import { View } from 'react-native';
import type { SavedTheme } from '../types/theme';
import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';
import { uiStore } from '../stores/UIStore';

interface ThemeEditorModalProps {
  theme: SavedTheme | null;
  mode: 'light' | 'dark';
  onSave: (theme: SavedTheme) => void;
  onClose: () => void;
}

// Default theme colors in hex format
const defaultLightThemeColors = {
  primary: '#6750A4',
  onPrimary: '#FFFFFF',
  primaryContainer: '#EADDFF',
  onPrimaryContainer: '#21005D',
  secondary: '#625B71',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#E8DEF8',
  onSecondaryContainer: '#1D192B',
  tertiary: '#7D5260',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#FFD8E4',
  onTertiaryContainer: '#31111D',
  error: '#B3261E',
  onError: '#FFFFFF',
  errorContainer: '#F9DEDC',
  onErrorContainer: '#410E0B',
  background: '#FFFBFE',
  onBackground: '#1C1B1F',
  surface: '#FFFBFE',
  onSurface: '#1C1B1F',
  surfaceVariant: '#E7E0EC',
  onSurfaceVariant: '#49454F',
  outline: '#79747E',
  outlineVariant: '#CAC4D0',
  shadow: '#000000',
  scrim: '#000000',
  inverseSurface: '#313033',
  inverseOnSurface: '#F4EFF4',
  inversePrimary: '#D0BCFF',
  elevation: {
    level0: 'transparent',
    level1: '#F7F2FA',
    level2: '#F2EDF7',
    level3: '#ECE6F0',
    level4: '#EAE7F0',
    level5: '#E6E0E9',
  },
  surfaceDisabled: '#1C1B1F1F',
  onSurfaceDisabled: '#1C1B1F61',
  backdrop: '#00000040',
};

const defaultDarkThemeColors = {
  primary: '#D0BCFF',
  onPrimary: '#381E72',
  primaryContainer: '#4F378B',
  onPrimaryContainer: '#EADDFF',
  secondary: '#CCC2DC',
  onSecondary: '#332D41',
  secondaryContainer: '#4A4458',
  onSecondaryContainer: '#E8DEF8',
  tertiary: '#EFB8C8',
  onTertiary: '#492532',
  tertiaryContainer: '#633B48',
  onTertiaryContainer: '#FFD8E4',
  error: '#F2B8B5',
  onError: '#601410',
  errorContainer: '#8C1D18',
  onErrorContainer: '#F9DEDC',
  background: '#1C1B1F',
  onBackground: '#E6E1E5',
  surface: '#1C1B1F',
  onSurface: '#E6E1E5',
  surfaceVariant: '#49454F',
  onSurfaceVariant: '#CAC4D0',
  outline: '#938F99',
  outlineVariant: '#49454F',
  shadow: '#000000',
  scrim: '#000000',
  inverseSurface: '#E6E1E5',
  inverseOnSurface: '#313033',
  inversePrimary: '#6750A4',
  elevation: {
    level0: 'transparent',
    level1: '#26222A',
    level2: '#2B2930',
    level3: '#322F37',
    level4: '#34303D',
    level5: '#383540',
  },
  surfaceDisabled: '#E6E1E51F',
  onSurfaceDisabled: '#E6E1E561',
  backdrop: '#00000040',
};

const ThemeEditorModal = observer(({ theme, mode, onSave, onClose }: ThemeEditorModalProps) => {
  // Initialize theme editor state when modal opens
  useEffect(() => {
    const baseTheme = theme 
      ? (mode === 'light' ? theme.lightTheme : theme.darkTheme)
      : (mode === 'light' 
        ? { ...MD3LightTheme, colors: defaultLightThemeColors, version: 3 as const }
        : { ...MD3DarkTheme, colors: defaultDarkThemeColors, version: 3 as const });

    uiStore.setThemeEditorTheme(baseTheme);
    uiStore.setThemeEditorName(theme?.name || 'New Theme');
  }, [theme, mode]);

  const updateColor = (path: string, value: string) => {
    if (!uiStore.themeEditor.editedTheme) return;
    
    const keys = path.split('.');
    const newTheme = JSON.parse(JSON.stringify(uiStore.themeEditor.editedTheme));
    let current: any = newTheme;
    for (let i = 0; i < keys.length - 1; i++) {
      current = current[keys[i]];
    }
    current[keys[keys.length - 1]] = value;
    uiStore.setThemeEditorTheme(newTheme);
  };

  const updateRoundness = (value: number) => {
    uiStore.updateThemeEditorTheme({ roundness: value });
  };

  const updateFontProperty = (variant: string, property: string, value: any) => {
    if (!uiStore.themeEditor.editedTheme) return;
    
    const updatedTheme = {
      ...uiStore.themeEditor.editedTheme,
      fonts: {
        ...uiStore.themeEditor.editedTheme.fonts,
        [variant]: {
          ...uiStore.themeEditor.editedTheme.fonts[variant as keyof typeof uiStore.themeEditor.editedTheme.fonts],
          [property]: value,
        },
      },
    };
    uiStore.setThemeEditorTheme(updatedTheme);
  };

  const updateAnimationScale = (value: number) => {
    uiStore.updateThemeEditorTheme({ animation: { scale: value } });
  };

  const handleSave = () => {
    if (!uiStore.themeEditor.editedTheme) return;
    
    const now = Date.now();
    const savedTheme: SavedTheme = {
      id: theme?.id || `theme-${now}`,
      name: uiStore.themeEditor.themeName,
      isBuiltIn: false,
      lightTheme: mode === 'light' ? uiStore.themeEditor.editedTheme : (theme?.lightTheme || { ...MD3LightTheme, version: 3 as const }),
      darkTheme: mode === 'dark' ? uiStore.themeEditor.editedTheme : (theme?.darkTheme || { ...MD3DarkTheme, version: 3 as const }),
      createdAt: theme?.createdAt || now,
      updatedAt: now,
    };
    onSave(savedTheme);
  };

  const handleSaveAsNew = () => {
    if (!uiStore.themeEditor.editedTheme) return;
    
    const now = Date.now();
    const savedTheme: SavedTheme = {
      id: `theme-${now}`,
      name: uiStore.themeEditor.themeName,
      isBuiltIn: false,
      lightTheme: mode === 'light' ? uiStore.themeEditor.editedTheme : { ...MD3LightTheme, version: 3 as const },
      darkTheme: mode === 'dark' ? uiStore.themeEditor.editedTheme : { ...MD3DarkTheme, version: 3 as const },
      createdAt: now,
      updatedAt: now,
    };
    onSave(savedTheme);
  };

  const { editedTheme, themeName } = uiStore.themeEditor;
  if (!editedTheme) return null;

  const colorSections = [
    {
      title: 'Primary Colors',
      colors: ['primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer'],
    },
    {
      title: 'Secondary Colors',
      colors: ['secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer'],
    },
    {
      title: 'Tertiary Colors',
      colors: ['tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer'],
    },
    {
      title: 'Error Colors',
      colors: ['error', 'onError', 'errorContainer', 'onErrorContainer'],
    },
    {
      title: 'Surface Colors',
      colors: ['background', 'onBackground', 'surface', 'onSurface', 'surfaceVariant', 'onSurfaceVariant'],
    },
    {
      title: 'Other Colors',
      colors: ['outline', 'outlineVariant', 'shadow', 'scrim', 'inverseSurface', 'inverseOnSurface', 'inversePrimary', 'surfaceDisabled', 'onSurfaceDisabled', 'backdrop'],
    },
    {
      title: 'Elevation Colors',
      colors: ['elevation.level0', 'elevation.level1', 'elevation.level2', 'elevation.level3', 'elevation.level4', 'elevation.level5'],
    },
  ];

  const fontVariants = [
    'displayLarge', 'displayMedium', 'displaySmall',
    'headlineLarge', 'headlineMedium', 'headlineSmall',
    'titleLarge', 'titleMedium', 'titleSmall',
    'labelLarge', 'labelMedium', 'labelSmall',
    'bodyLarge', 'bodyMedium', 'bodySmall',
  ];

  return (
    <dialog className="modal modal-open" onClick={onClose}>
      <div className="modal-box max-w-4xl max-h-[90vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold">
            Edit Theme - {mode === 'light' ? 'Light Mode' : 'Dark Mode'}
          </h3>
          <button className="btn btn-sm btn-circle btn-ghost" onClick={onClose}>
            <MdClose size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-2">
          <div className="space-y-6">
            {/* Theme Name */}
            <div className="border-b border-base-300 pb-6">
              <fieldset className="fieldset w-full">
                <legend className="fieldset-legend text-base font-semibold">Theme Name</legend>
                <input
                  type="text"
                  className="input w-full"
                  value={themeName}
                  onChange={(e) => uiStore.setThemeEditorName(e.target.value)}
                  placeholder="Theme name"
                />
              </fieldset>
            </div>

            {/* Roundness */}
            <div className="border-b border-base-300 pb-6">
              <fieldset className="fieldset w-full max-w-xs">
                <legend className="fieldset-legend text-base font-semibold">Roundness</legend>
                <div className="join w-full">
                  <input
                    type="number"
                    className="input join-item flex-1"
                    value={editedTheme.roundness}
                    onChange={(e) => updateRoundness(Number(e.target.value))}
                    min="0"
                    max="50"
                  />
                  <span className="btn btn-disabled join-item">px</span>
                </div>
              </fieldset>
            </div>

            {/* Animation Scale */}
            <div className="border-b border-base-300 pb-6">
              <fieldset className="fieldset w-full max-w-xs">
                <legend className="fieldset-legend text-base font-semibold">Animation Scale</legend>
                <input
                  type="number"
                  className="input w-full"
                  value={editedTheme.animation.scale}
                  onChange={(e) => updateAnimationScale(Number(e.target.value))}
                  min="0"
                  max="2"
                  step="0.1"
                />
              </fieldset>
            </div>

            {/* Colors */}
            {colorSections.map(section => (
              <div key={section.title} className="border-b border-base-300 pb-6">
                <h4 className="text-base font-semibold mb-4">{section.title}</h4>
                <div className="grid grid-cols-2 gap-4">
                  {section.colors.map(colorPath => {
                    const colorValue = colorPath.includes('.')
                      ? (editedTheme.colors as any)[colorPath.split('.')[0]][colorPath.split('.')[1]]
                      : (editedTheme.colors as any)[colorPath];
                    
                    return (
                      <fieldset key={colorPath} className="fieldset">
                        <legend className="fieldset-legend text-xs font-medium">{colorPath}</legend>
                        <div className="join w-full">
                          <input
                            type="color"
                            className="w-10 h-8 border border-base-300 rounded-l cursor-pointer p-0.5 join-item"
                            value={colorValue}
                            onChange={(e) => updateColor(`colors.${colorPath}`, e.target.value)}
                          />
                          <input
                            type="text"
                            className="input input-sm join-item flex-1 font-mono text-xs h-8 min-h-8"
                            value={colorValue}
                            onChange={(e) => updateColor(`colors.${colorPath}`, e.target.value)}
                          />
                        </div>
                      </fieldset>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Fonts */}
            <div className="border-b border-base-300 pb-6">
              <h4 className="text-base font-semibold mb-4">Typography</h4>
              {fontVariants.map(variant => (
                <div key={variant} className="mb-4 p-4 bg-base-200 rounded">
                  <h5 className="text-sm font-medium mb-3">{variant}</h5>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    <fieldset className="fieldset">
                      <legend className="fieldset-legend text-xs">Font Family</legend>
                      <input
                        type="text"
                        className="input input-sm w-full"
                        value={(editedTheme.fonts as any)[variant].fontFamily}
                        onChange={(e) => updateFontProperty(variant, 'fontFamily', e.target.value)}
                      />
                    </fieldset>
                    <fieldset className="fieldset">
                      <legend className="fieldset-legend text-xs">Font Size</legend>
                      <input
                        type="number"
                        className="input input-sm w-full"
                        value={(editedTheme.fonts as any)[variant].fontSize}
                        onChange={(e) => updateFontProperty(variant, 'fontSize', Number(e.target.value))}
                      />
                    </fieldset>
                    <fieldset className="fieldset">
                      <legend className="fieldset-legend text-xs">Font Weight</legend>
                      <select
                        className="select select-sm w-full"
                        value={(editedTheme.fonts as any)[variant].fontWeight}
                        onChange={(e) => updateFontProperty(variant, 'fontWeight', e.target.value)}
                      >
                        <option value="100">100 (Thin)</option>
                        <option value="200">200 (Extra Light)</option>
                        <option value="300">300 (Light)</option>
                        <option value="400">400 (Normal)</option>
                        <option value="500">500 (Medium)</option>
                        <option value="600">600 (Semi Bold)</option>
                        <option value="700">700 (Bold)</option>
                        <option value="800">800 (Extra Bold)</option>
                        <option value="900">900 (Black)</option>
                      </select>
                    </fieldset>
                    <fieldset className="fieldset">
                      <legend className="fieldset-legend text-xs">Line Height</legend>
                      <input
                        type="number"
                        className="input input-sm w-full"
                        value={(editedTheme.fonts as any)[variant].lineHeight}
                        onChange={(e) => updateFontProperty(variant, 'lineHeight', Number(e.target.value))}
                      />
                    </fieldset>
                    <fieldset className="fieldset">
                      <legend className="fieldset-legend text-xs">Letter Spacing</legend>
                      <input
                        type="number"
                        className="input input-sm w-full"
                        value={(editedTheme.fonts as any)[variant].letterSpacing}
                        onChange={(e) => updateFontProperty(variant, 'letterSpacing', Number(e.target.value))}
                        step="0.01"
                      />
                    </fieldset>
                  </div>
                </div>
              ))}
            </div>

            {/* Preview */}
            <div className="border-b border-base-300 pb-6">
              <h4 className="text-base font-semibold mb-4">Preview</h4>
              <div className="p-5 bg-base-200 border border-base-300 rounded">
                <View style={{ padding: 20, backgroundColor: editedTheme.colors.background }}>
                  <Button mode="contained" style={{ marginBottom: 10 }}>
                    Primary Button
                  </Button>
                  <Button mode="outlined" style={{ marginBottom: 10 }}>
                    Outlined Button
                  </Button>
                  <Card style={{ marginTop: 10 }}>
                    <Card.Content>
                      <h4 style={{ color: editedTheme.colors.onSurface }}>Card Title</h4>
                      <p style={{ color: editedTheme.colors.onSurface }}>This is a preview of your theme.</p>
                    </Card.Content>
                  </Card>
                </View>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-action pt-4 border-t border-base-300 mt-4">
          <button className="btn btn-ghost gap-2" onClick={onClose}>
            <MdCancel size={18} />
            Cancel
          </button>
          {theme && !theme.isBuiltIn && (
            <button className="btn btn-success gap-2" onClick={handleSave}>
              <MdSave size={18} />
              Save
            </button>
          )}
          <button className="btn btn-primary gap-2" onClick={handleSaveAsNew}>
            <MdSaveAs size={18} />
            Save As New
          </button>
        </div>
      </div>
    </dialog>
  );
});

export default ThemeEditorModal;
