import type { Screen, CanvasComponent, DataStore, CustomComponent } from '../stores/ComponentStore';
import type { CustomTheme } from '../types/theme';

export class CodeGenerator {
  /**
   * Generate a complete screen file from component tree
   */
  static generateScreenFile(screen: Screen, stores: DataStore[], customComponents: CustomComponent[] = []): string {
    const componentName = this.sanitizeScreenName(screen.name);
    
    // Filter stores to only include those selected in screen.stores (excluding built-in stores)
    const screenStores = Array.isArray(screen.stores) ? screen.stores : [];
    const selectedStores = screenStores.length > 0
      ? stores.filter(s => screenStores.includes(s.name))
      : [];
    
    // Check if built-in stores are selected
    const hasThemeStore = screenStores.includes('theme');
    const hasNavigationService = screenStores.includes('NavigationService');
    
    const imports = this.generateImports(screen.components, selectedStores, customComponents);
    const customComponentImports = this.generateCustomComponentImports(screen.components, customComponents);
    const storeHooks = this.generateStoreHooks(selectedStores, hasThemeStore);
    const jsx = this.generateJSX(screen.components, 0, customComponents);
    const styles = this.generateStyles(screen.components, screen.rootViewStyle);
    const lifecycleHooks = this.generateLifecycleHooks(screen.lifecycleEvents || {}, selectedStores);
    const hasLifecycleHooks = Object.keys(screen.lifecycleEvents || {}).length > 0;
    const needsResponsive = this.needsResponsiveStyles(screen.components);

    return `import React, { useEffect } from 'react';
import { View, StyleSheet${this.needsScrollView(screen.components) ? ', ScrollView' : ''}${this.needsFlatList(screen.components) ? ', FlatList' : ''} } from 'react-native';
${this.needsKeyboardAwareScrollView(screen.components) ? "import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';" : ''}
import { SafeAreaView } from 'react-native-safe-area-context';
${imports}
${customComponentImports}
import { observer } from 'mobx-react-lite';
import { usePaperTheme } from '../context/ThemeContext';
${needsResponsive ? "import { useBreakpoint } from '../hooks/useBreakpoint';" : ''}
${hasLifecycleHooks ? "import { useFocusEffect } from '@react-navigation/native';" : ''}
${hasNavigationService ? "import { NavigationService } from '../services/NavigationService';" : ''}
${storeHooks.imports}

const ${componentName}Screen = observer(({ navigation, route }: any) => {
  const { theme } = usePaperTheme();
${needsResponsive ? '  const breakpoint = useBreakpoint();' : ''}${storeHooks.hooks}
${this.generateEventHandlers(screen.components, selectedStores)}
${lifecycleHooks}

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}${this.hasAppbarAtRoot(screen.components) ? " edges={['bottom', 'left', 'right']}" : ''}>
${jsx}
    </SafeAreaView>
  );
});

export default ${componentName}Screen;

${styles}
`;
  }

  /**
   * Generate screens config file (src/navigation/screens.tsx)
   */
  /**
   * Helper to sanitize screen name to valid JS identifier
   */
  private static sanitizeScreenName(name: string): string {
    let sanitized = name
      .replace(/[^a-zA-Z0-9]/g, '') // Remove all non-alphanumeric
      .replace(/^[0-9]+/, '');      // Remove leading numbers
    
    if (!sanitized) sanitized = 'Screen';
    return sanitized.charAt(0).toUpperCase() + sanitized.slice(1);
  }

  static generateRouterFile(screens: Screen[]): string {
    const imports = screens.map(s => {
      const componentName = this.sanitizeScreenName(s.name);
      return `import ${componentName}Screen from '../screens/${componentName}Screen';`;
    }).join('\n');

    const screenConfigs = screens.map(s => {
      const componentName = this.sanitizeScreenName(s.name);
      return `  { 
    name: '${componentName}', 
    component: ${componentName}Screen, 
    route: '${s.route}' 
  }`;
    }).join(',\n');

    return `${imports}

export interface ScreenConfig {
  name: string;
  component: React.ComponentType<any>;
  route: string;
}

export const screens: ScreenConfig[] = [
${screenConfigs}
];
`;
  }

  private static generateImports(components: CanvasComponent[], _stores: DataStore[], _customComponents: CustomComponent[] = []): string {
    const paperComponents = new Set<string>();
    
    // Known React Native Paper components that might appear in render props
    const knownPaperComponents = [
      'Avatar', 'Badge', 'Banner', 'Button', 'Card', 'Checkbox', 'Chip',
      'DataTable', 'Dialog', 'Divider', 'FAB', 'IconButton', 'List',
      'Menu', 'Modal', 'Portal', 'ProgressBar', 'RadioButton', 'Searchbar',
      'SegmentedButtons', 'Snackbar', 'Surface', 'Switch', 'Text',
      'TextInput', 'ToggleButton', 'Tooltip', 'ActivityIndicator', 'Appbar'
    ];
    
    const collectComponents = (comps: CanvasComponent[]) => {
      comps.forEach(comp => {
        if (!comp) return;
        
        // Skip custom components - they have their own imports
        if (comp.type.startsWith('custom-')) {
          if (comp.children && comp.children.length > 0) {
            collectComponents(comp.children);
          }
          return;
        }
        
        // Extract base component name (e.g., "Button" from "Button" or "Card" from "Card.Title")
        const baseName = comp.type.split('.')[0];
        // Skip layout, data, and ordox-only components (they're not from react-native-paper)
        if (baseName !== 'View' && baseName !== 'ScrollView' && baseName !== 'KeyboardAwareScrollView' && baseName !== 'DataProvider' && baseName !== 'Repeat' && baseName !== 'Condition') {
          paperComponents.add(baseName);
        }
        
        // Scan string props for JSX component references (e.g., render props like left/right)
        if (comp.props) {
          Object.values(comp.props).forEach(value => {
            if (typeof value === 'string') {
              // Look for <ComponentName pattern in string props
              knownPaperComponents.forEach(paperComp => {
                // Match <Avatar, <Avatar.Icon, <IconButton, etc.
                const pattern = new RegExp(`<${paperComp}[.\\s/>]`);
                if (pattern.test(value)) {
                  paperComponents.add(paperComp);
                }
              });
            }
          });
        }
        
        if (comp.children && comp.children.length > 0) {
          collectComponents(comp.children);
        }
      });
    };
    
    collectComponents(components);
    
    const paperImports = Array.from(paperComponents).sort().join(', ');
    return paperImports ? `import { ${paperImports} } from 'react-native-paper';` : '';
  }

  /**
   * Generate import statements for custom components used in the screen
   */
  private static generateCustomComponentImports(components: CanvasComponent[], customComponents: CustomComponent[]): string {
    const usedCustomComponents = new Set<string>();
    
    const collectCustomComponents = (comps: CanvasComponent[]) => {
      comps.forEach(comp => {
        if (!comp) return;
        
        // Check if this is a custom component
        if (comp.type.startsWith('custom-')) {
          const customName = comp.type.replace('custom-', '');
          const customComp = customComponents.find(c => c.name === customName);
          if (customComp) {
            usedCustomComponents.add(customComp.name);
          }
        }
        
        if (comp.children && comp.children.length > 0) {
          collectCustomComponents(comp.children);
        }
      });
    };
    
    collectCustomComponents(components);
    
    // Generate import statements for each custom component
    const imports = Array.from(usedCustomComponents).sort().map(name => 
      `import ${name} from '../components/${name}';`
    );
    
    return imports.join('\n');
  }

  private static generateStoreHooks(stores: DataStore[], _hasThemeStore: boolean): { imports: string; hooks: string } {
    const imports: string[] = [];
    const hooks: string[] = [];
    
    // Note: Theme store is handled by usePaperTheme() which is always imported
    // So we don't add a separate theme hook here
    
    // Add custom data stores
    if (stores.length > 0) {
      const storeImports = stores.map(s => `use${s.name}Store`);
      imports.push(...storeImports);
      
      // Use the store name directly (e.g., const Test = useTestStore())
      // This matches how bindings reference stores (e.g., {Test.testValue})
      const storeHooks = stores.map(s => `  const ${s.name} = use${s.name}Store();`);
      hooks.push(...storeHooks);
    }
    
    if (imports.length === 0) {
      return { imports: '', hooks: '' };
    }

    return {
      imports: `import { ${imports.join(', ')} } from '../context/StoreContext';`,
      hooks: hooks.join('\n'),
    };
  }

  private static generateEventHandlers(components: CanvasComponent[], _stores: DataStore[]): string {
    const handlers: string[] = [];
    
    // Collect handlers, but skip components inside Repeat (their events are inlined)
    const collectHandlers = (comps: CanvasComponent[], insideRepeat = false) => {
      comps.forEach(comp => {
        if (!comp) return;
        
        // Check if this is a Repeat component - children will have inlined events
        const isRepeat = comp.type === 'Repeat';
        
        // Only generate handlers for components NOT inside Repeat
        if (comp.events && !insideRepeat) {
          Object.entries(comp.events).forEach(([eventName, eventCode]) => {
            // Use comp.id for unique handler names (comp.name can have duplicates)
            const handlerName = `handle_${comp.id.replace(/[^a-zA-Z0-9]/g, '_')}_${eventName.replace('on', '')}`;
            // The eventCode is already an arrow function, so we can use it directly
            handlers.push(`  const ${handlerName} = ${eventCode};`);
          });
        }
        if (comp.children && comp.children.length > 0) {
          // Pass insideRepeat=true for Repeat's children
          collectHandlers(comp.children, insideRepeat || isRepeat);
        }
      });
    };
    
    collectHandlers(components);
    
    return handlers.join('\n');
  }

  private static generateJSX(components: CanvasComponent[], indent: number, customComponents: CustomComponent[] = [], insideRepeat = false, insideExpression = false): string {
    const indentStr = '  '.repeat(indent + 3); // +3 for container offset
    
    return components.map(comp => {
      // Safety checks
      if (!comp) return '';
      
      // Skip DataProvider - stores are provided by StoreProvider at app root
      // Just render its children directly
      if (comp.type === 'DataProvider') {
        if (comp.children && comp.children.length > 0) {
          return this.generateJSX(comp.children, indent, customComponents, insideRepeat, insideExpression);
        }
        return '';
      }
      
      // Handle Repeat component - convert to FlatList or .map() based on useVirtualization
      if (comp.type === 'Repeat') {
        let arrayPath = comp.props?.arrayPath || '';
        if (!arrayPath) return '';
        
        // Strip outer braces if present (e.g., "{TodoStore.todos}" -> "TodoStore.todos")
        const bindingMatch = arrayPath.trim().match(/^\{(.+)\}$/);
        if (bindingMatch) {
          arrayPath = bindingMatch[1];
        }
        
        // Validate it looks like Store.property
        const parts = arrayPath.split('.');
        const dataSource = parts.length >= 2 ? arrayPath : '[]';
        
        // Get custom item name or default to 'item'
        const itemName = comp.props?.itemName || 'item';
        const keyPath = comp.props?.keyPath || '';
        
        // Check if virtualization is enabled (default: true)
        const useVirtualization = comp.props?.useVirtualization !== false;
        
        if (useVirtualization) {
          // FlatList mode (virtualized, for large lists)
          const destructure = itemName === 'item' 
            ? '{ item, index }' 
            : `{ item: ${itemName}, index }`;
          
          let keyExtractor: string;
          if (keyPath) {
            const keyParts = keyPath.split('.');
            const keyProp = keyParts.length > 1 ? keyParts.slice(1).join('.') : keyParts[0];
            keyExtractor = `(item) => String(item.${keyProp})`;
          } else {
            keyExtractor = '(item, index) => index.toString()';
          }
          
          const renderItem = comp.children && comp.children.length > 0 
            ? `(${destructure}) => (
${this.generateJSX(comp.children, indent + 1, customComponents, true, false)}
${indentStr}  )`
            : `() => null`;
          
          return `${indentStr}<FlatList
${indentStr}  data={${dataSource} || []}
${indentStr}  renderItem={${renderItem}}
${indentStr}  keyExtractor={${keyExtractor}}
${indentStr}/>`;
        } else {
          // Simple .map() mode (no virtualization, can be nested in ScrollView)
          let keyExpr: string;
          if (keyPath) {
            const keyParts = keyPath.split('.');
            const keyProp = keyParts.length > 1 ? keyParts.slice(1).join('.') : keyParts[0];
            keyExpr = `${itemName}.${keyProp}`;
          } else {
            keyExpr = 'index';
          }
          
          const childrenJsx = comp.children && comp.children.length > 0 
            ? this.generateJSX(comp.children, indent + 1, customComponents, true, false)
            : '';
          
          // When inside an expression (e.g., Condition's ternary), don't wrap in braces
          // since we're already in a JS context
          if (insideExpression) {
            return `${indentStr}(${dataSource} || []).map((${itemName}, index) => (
${indentStr}  <React.Fragment key={${keyExpr}}>
${childrenJsx}
${indentStr}  </React.Fragment>
${indentStr}))`;
          }
          
          return `${indentStr}{(${dataSource} || []).map((${itemName}, index) => (
${indentStr}  <React.Fragment key={${keyExpr}}>
${childrenJsx}
${indentStr}  </React.Fragment>
${indentStr}))}`;
        }
      }
      
      // Handle Condition component - convert to conditional rendering
      if (comp.type === 'Condition') {
        // Support both "condition" (correct) and "if" (legacy/fallback) property names
        const condition = comp.props?.condition || comp.props?.if || '';
        const showWhen = comp.props?.showWhen !== false;
        
        // If no children, render nothing
        if (!comp.children || comp.children.length === 0) {
          return '';
        }
        
        // Determine the condition expression
        let conditionExpr: string;
        if (!condition) {
          // Static showWhen value
          conditionExpr = showWhen ? 'true' : 'false';
        } else if (typeof condition === 'string') {
          // Binding like "{store.isLoggedIn}" - extract the path
          const bindingMatch = condition.trim().match(/^\{(.+)\}$/);
          if (bindingMatch) {
            conditionExpr = bindingMatch[1];
          } else {
            conditionExpr = condition;
          }
        } else {
          conditionExpr = String(condition);
        }
        
        // If multiple children, wrap in fragment to avoid JSX syntax errors
        // When wrapped in fragment, children are in JSX context (insideExpression=false)
        const needsFragment = comp.children.length > 1;
        if (needsFragment) {
          // Children are inside JSX fragment, so they need normal JSX treatment
          const childrenJsx = this.generateJSX(comp.children, indent + 1, customComponents, insideRepeat, false);
          return `${indentStr}{${conditionExpr} ? (
${indentStr}  <>
${childrenJsx}
${indentStr}  </>
${indentStr}) : null}`;
        } else {
          // Single child can be directly in the ternary expression
          const childrenJsx = this.generateJSX(comp.children, indent, customComponents, insideRepeat, true);
          return `${indentStr}{${conditionExpr} ? (
${childrenJsx}
${indentStr}) : null}`;
        }
      }
      
      // Get the component tag name (handle custom components)
      let tagName = comp.type;
      if (comp.type.startsWith('custom-')) {
        const customName = comp.type.replace('custom-', '');
        const customComp = customComponents.find(c => c.name === customName);
        if (customComp) {
          tagName = customComp.name;
        }
      }
      
      const props = this.generateProps(comp, insideRepeat);
      const hasChildren = comp.children && comp.children.length > 0;
      
      if (hasChildren) {
        return `${indentStr}<${tagName}${props}>
${this.generateJSX(comp.children, indent + 1, customComponents, insideRepeat)}
${indentStr}</${tagName}>`;
      } else {
        // Self-closing tag
        return `${indentStr}<${tagName}${props} />`;
      }
    }).filter(Boolean).join('\n');
  }

  private static generateProps(comp: CanvasComponent, insideRepeat = false): string {
    const props: string[] = [];
    
    // Safety check: ensure comp.props exists
    if (!comp.props) {
      return '';
    }
    
    // Add style prop if exists
    if (comp.props.style && Object.keys(comp.props.style).length > 0) {
      // For View/ScrollView with responsive styles, use breakpoint-specific style
      if ((comp.type === 'View' || comp.type === 'ScrollView' || comp.type === 'KeyboardAwareScrollView') && comp.responsive && Object.keys(comp.responsive).length > 0) {
        // Check if there are any responsive styles or display properties
        const hasResponsiveStyles = Object.keys(comp.responsive).some(bp => {
          const data = (comp.responsive as Record<string, any>)?.[bp];
          return data && (
            (data.style && Object.keys(data.style).length > 0) ||
            data.display !== undefined
          );
        });
        
        if (hasResponsiveStyles) {
          // Use base style, then 'all' breakpoint (if exists), then specific breakpoint
          props.push(`style={[styles['${comp.id}'], styles['${comp.id}-all'] || {}, styles['${comp.id}-' + breakpoint] || {}]}`);
        } else {
          props.push(`style={styles['${comp.id}']}`);
        }
      } else {
        props.push(`style={styles['${comp.id}']}`);
      }
    }
    
    // Add other props
    Object.entries(comp.props).forEach(([key, value]) => {
      if (key === 'style') return; // Already handled
      
      // Skip legacy *Binding props (editor-only, now stored directly in base prop)
      if (key.endsWith('Binding')) return;
      
      if (typeof value === 'string') {
        const trimmed = value.trim();
        
        // Check if it's an arrow function:
        // - "(props) => ..." for render functions (left/right in List.Item)
        // - "() => ..." for event handlers stored as props
        // - "async () => ..." for async handlers
        const isArrowFunction = /^(async\s+)?\([^)]*\)\s*=>/.test(trimmed);
        
        if (isArrowFunction) {
          // Output as raw JSX expression - it's a function, not a string
          props.push(`${key}={${value}}`);
        } else if (value.includes('{') && value.includes('}')) {
          // Check if it's a single binding expression like {Store.property} or {!Store.property || ...}
          // Use non-greedy match and verify captured content has no unmatched braces
          const singleBindingMatch = trimmed.match(/^\{(.+)\}$/);
          if (singleBindingMatch) {
            const innerContent = singleBindingMatch[1];
            // Verify it's truly a single binding - inner content should not contain { or }
            // (which would indicate multiple bindings like "{a} text {b}")
            if (!innerContent.includes('{') && !innerContent.includes('}')) {
              // Single binding - output as raw JSX expression (handles boolean expressions too)
              props.push(`${key}={${innerContent}}`);
            } else {
              // Contains nested braces - treat as mixed content
              const interpolated = value.replace(/\{([^}]+)\}/g, '${$1}');
              props.push(`${key}={\`${interpolated}\`}`);
            }
          } else {
            // Mixed text and bindings like "Hello {name}!" - use template literal
            const interpolated = value.replace(/\{([^}]+)\}/g, '${$1}');
            props.push(`${key}={\`${interpolated}\`}`);
          }
        } else if (value.includes('\n') || value.includes('"') || value.includes('`')) {
          // String contains newlines, quotes, or backticks - use template literal with escaping
          const escaped = value
            .replace(/\\/g, '\\\\')  // Escape backslashes first
            .replace(/`/g, '\\`')    // Escape backticks
            .replace(/\$/g, '\\$');  // Escape $ to prevent interpolation
          props.push(`${key}={\`${escaped}\`}`);
        } else {
          props.push(`${key}="${value}"`);
        }
      } else if (typeof value === 'boolean') {
        // Output both true and false explicitly for clarity
        props.push(`${key}={${value}}`);
      } else if (typeof value === 'number') {
        props.push(`${key}={${value}}`);
      } else if (typeof value === 'object') {
        props.push(`${key}={${JSON.stringify(value)}}`);
      }
    });
    
    // Add event handlers
    if (comp.events) {
      Object.entries(comp.events).forEach(([eventName, eventCode]) => {
        if (insideRepeat) {
          // Inline event code when inside Repeat so item/note is in scope
          props.push(`${eventName}={${eventCode}}`);
        } else {
          // Use handler reference for top-level components
          const handlerName = `handle_${comp.id.replace(/[^a-zA-Z0-9]/g, '_')}_${eventName.replace('on', '')}`;
          props.push(`${eventName}={${handlerName}}`);
        }
      });
    }
    
    return props.length > 0 ? ' ' + props.join(' ') : '';
  }

  private static generateStyles(components: CanvasComponent[], rootViewStyle?: Record<string, any>): string {
    const styles: string[] = [];
    
    // Helper to clean empty values from style object
    const cleanStyle = (style: Record<string, any>): Record<string, any> => {
      const cleaned: Record<string, any> = {};
      for (const [key, value] of Object.entries(style)) {
        // Skip empty strings and undefined/null values
        if (value !== '' && value !== null && value !== undefined) {
          cleaned[key] = value;
        }
      }
      return cleaned;
    };
    
    // Add container style
    styles.push(`  container: ${JSON.stringify(rootViewStyle || { flex: 1 }, null, 2).replace(/"([^"]+)":/g, '$1:')},`);
    
    const collectStyles = (comps: CanvasComponent[]) => {
      comps.forEach(comp => {
        // Safety check: ensure comp.props exists
        if (comp.props) {
          let mergedStyle = cleanStyle(comp.props.style || {});
          
          // For View/ScrollView with responsive styles, create breakpoint-specific styles
          if ((comp.type === 'View' || comp.type === 'ScrollView' || comp.type === 'KeyboardAwareScrollView') && comp.responsive) {
            // Generate base style
            if (Object.keys(mergedStyle).length > 0) {
              const styleStr = JSON.stringify(mergedStyle, null, 2).replace(/"([^"]+)":/g, '$1:');
              styles.push(`  '${comp.id}': ${styleStr},`);
            }
            
            // Generate responsive styles for each breakpoint
            const breakpoints: Array<'all' | 'mobile-portrait' | 'mobile-landscape' | 'tablet-portrait' | 'tablet-landscape'> = 
              ['all', 'mobile-portrait', 'mobile-landscape', 'tablet-portrait', 'tablet-landscape'];
            
            breakpoints.forEach(breakpoint => {
              const responsiveData = comp.responsive?.[breakpoint];
              if (responsiveData) {
                // Merge base style with responsive style AND display property
                const responsiveStyle = { ...mergedStyle };
                
                // Add responsive style overrides
                if (responsiveData.style && Object.keys(responsiveData.style).length > 0) {
                  Object.assign(responsiveStyle, cleanStyle(responsiveData.style));
                }
                
                // Add display property if set
                if (responsiveData.display !== undefined) {
                  responsiveStyle.display = responsiveData.display;
                }
                
                // Clean the final style
                const finalStyle = cleanStyle(responsiveStyle);
                
                // Only generate style if there are differences from base
                if (responsiveData.style || responsiveData.display !== undefined) {
                  if (Object.keys(finalStyle).length > 0) {
                    const styleStr = JSON.stringify(finalStyle, null, 2).replace(/"([^"]+)":/g, '$1:');
                    styles.push(`  '${comp.id}-${breakpoint}': ${styleStr},`);
                  }
                }
              }
            });
          } else {
            // For non-View/ScrollView components, use regular style
            if (Object.keys(mergedStyle).length > 0) {
              const styleStr = JSON.stringify(mergedStyle, null, 2).replace(/"([^"]+)":/g, '$1:');
              styles.push(`  '${comp.id}': ${styleStr},`);
            }
          }
        }
        if (comp.children && comp.children.length > 0) {
          collectStyles(comp.children);
        }
      });
    };
    
    collectStyles(components);
    
    return `const styles = StyleSheet.create({
${styles.join('\n')}
});`;
  }

  private static needsScrollView(components: CanvasComponent[]): boolean {
    const check = (comps: CanvasComponent[]): boolean => {
      return comps.some(c => c && (c.type === 'ScrollView' || (c.children && c.children.length > 0 && check(c.children))));
    };
    return check(components);
  }

  private static needsKeyboardAwareScrollView(components: CanvasComponent[]): boolean {
    const check = (comps: CanvasComponent[]): boolean => {
      return comps.some(c => c && (c.type === 'KeyboardAwareScrollView' || (c.children && c.children.length > 0 && check(c.children))));
    };
    return check(components);
  }

  /**
   * Check if the first component is an Appbar (handles its own safe area)
   */
  private static hasAppbarAtRoot(components: CanvasComponent[]): boolean {
    if (!components || components.length === 0) return false;
    const firstComponent = components[0];
    return firstComponent?.type?.startsWith('Appbar') ?? false;
  }

  private static needsFlatList(components: CanvasComponent[]): boolean {
    const check = (comps: CanvasComponent[]): boolean => {
      return comps.some(c => c && (c.type === 'Repeat' || (c.children && c.children.length > 0 && check(c.children))));
    };
    return check(components);
  }

  private static needsResponsiveStyles(components: CanvasComponent[]): boolean {
    const check = (comps: CanvasComponent[]): boolean => {
      return comps.some(c => c && (
        ((c.type === 'View' || c.type === 'ScrollView' || c.type === 'KeyboardAwareScrollView') && c.responsive && Object.keys(c.responsive).length > 0) ||
        (c.children && c.children.length > 0 && check(c.children))
      ));
    };
    return check(components);
  }

  /**
   * Generate light theme file
   */
  static generateLightThemeFile(theme: CustomTheme): string {
    const colorsJson = JSON.stringify(theme.colors, null, 2);
    
    return `import { MD3LightTheme, MD3Theme } from 'react-native-paper';

export const lightTheme: MD3Theme = {
  ...MD3LightTheme,
  colors: ${colorsJson},
};
`;
  }

  /**
   * Generate dark theme file
   */
  static generateDarkThemeFile(theme: CustomTheme): string {
    const colorsJson = JSON.stringify(theme.colors, null, 2);
    
    return `import { MD3DarkTheme, MD3Theme } from 'react-native-paper';

export const darkTheme: MD3Theme = {
  ...MD3DarkTheme,
  colors: ${colorsJson},
};
`;
  }

  /**
   * Generate themes index file
   */
  static generateThemesIndexFile(): string {
    return `export { lightTheme } from './light';
export { darkTheme } from './dark';
`;
  }

  /**
   * Generate a data store file
   */
  static generateDataStoreFile(store: DataStore): string {
    return store.publishedCode || store.draftCode;
  }

  /**
   * Generate stores index file (exports all published stores)
   */
  static generateStoresIndexFile(stores: DataStore[]): string {
    const publishedStores = stores.filter(s => s.status === 'published');
    
    if (publishedStores.length === 0) {
      // Return empty RootStore if no stores are published yet
      return `class RootStore {
  constructor() {
    // No stores published yet
  }
}

// Singleton instance
export const rootStore = new RootStore();
`;
    }
    
    const imports = publishedStores.map(s => `import { ${s.name} } from './${s.name}';`).join('\n');

    const rootStoreProperties = publishedStores.map(s => `  ${s.name.toLowerCase()}Store: ${s.name};`).join('\n');

    const rootStoreInit = publishedStores.map(s => `    this.${s.name.toLowerCase()}Store = new ${s.name}();`).join('\n');

    const exports = publishedStores.map(s => `export const ${s.name.toLowerCase()}Store = rootStore.${s.name.toLowerCase()}Store;`).join('\n');

    const classExports = publishedStores.map(s => s.name).join(', ');

    return `${imports}

class RootStore {
${rootStoreProperties}

  constructor() {
${rootStoreInit}
  }
}

// Singleton instance
export const rootStore = new RootStore();

// Individual store exports for convenience
${exports}

// Export store classes for type inference
export { ${classExports} };
`;
  }

  /**
   * Generate StoreContext with dynamic hooks
   */
  static generateStoreContextFile(stores: DataStore[]): string {
    const publishedStores = stores.filter(s => s.status === 'published');
    
    if (publishedStores.length === 0) {
      // Return basic context with theme store only
      return `import React, { createContext, useContext, ReactNode } from 'react';
import { rootStore } from '../stores';
import { usePaperTheme } from './ThemeContext';

const StoreContext = createContext(rootStore);

export const StoreProvider = ({ children }: { children: ReactNode }) => {
  return <StoreContext.Provider value={rootStore}>{children}</StoreContext.Provider>;
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};

// Theme store hook (built-in)
export const useThemeStore = () => {
  const { theme } = usePaperTheme();
  return theme;
};
`;
    }
    
    const hooks = publishedStores.map(s => `export const use${s.name}Store = () => useStore().${s.name.toLowerCase()}Store;`).join('\n');

    return `import React, { createContext, useContext, ReactNode } from 'react';
import { rootStore } from '../stores';
import { usePaperTheme } from './ThemeContext';

const StoreContext = createContext(rootStore);

export const StoreProvider = ({ children }: { children: ReactNode }) => {
  return <StoreContext.Provider value={rootStore}>{children}</StoreContext.Provider>;
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};

// Theme store hook (built-in)
export const useThemeStore = () => {
  const { theme } = usePaperTheme();
  return theme;
};

// Convenience hooks for individual stores
${hooks}
`;
  }

  /**
   * Generate lifecycle hook code for screen
   */
  static generateLifecycleHooks(lifecycleEvents: Record<string, string>, _stores: DataStore[]): string {
    if (!lifecycleEvents || Object.keys(lifecycleEvents).length === 0) {
      return '';
    }

    const hooks: string[] = [];

    // Helper to extract the body of a lifecycle handler
    // Supports formats:
    // - "(navigation, route) => { Store.method(route.params.id); }"
    // - "(navigation, route) => Store.method(route.params.id)"
    // - "Store.method()" (simple method call)
    const extractHandlerBody = (eventCode: string, _includeRouteParams: boolean = true): string => {
      if (!eventCode.trim()) return '';
      
      const trimmed = eventCode.trim();
      
      // Check if it's an arrow function: "(navigation, route) => ..."
      const arrowFnMatch = trimmed.match(/^\([^)]*\)\s*=>\s*(.+)$/s);
      if (arrowFnMatch) {
        let body = arrowFnMatch[1].trim();
        // Remove wrapping braces if present: "{ ... }" -> "..."
        if (body.startsWith('{') && body.endsWith('}')) {
          body = body.slice(1, -1).trim();
        }
        // Ensure trailing semicolon
        if (!body.endsWith(';')) {
          body = body + ';';
        }
        return `        ${body}`;
      }
      
      // It's a simple method call like "Store.method()"
      let call = trimmed;
      if (!call.endsWith(';')) {
        call = call + ';';
      }
      return `        ${call}`;
    };

    // Simplified lifecycle: onEnter and onLeave
    const onEnter = lifecycleEvents.onEnter;
    const onLeave = lifecycleEvents.onLeave;
    
    if (onEnter || onLeave) {
      hooks.push(`
  // Screen lifecycle
  useEffect(() => {
    // onEnter - runs when screen mounts
    try {
${onEnter ? extractHandlerBody(onEnter) : '      // No onEnter handler'}
    } catch (error) {
      console.error('[Lifecycle Error] onEnter:', error);
    }

    // onLeave - cleanup when screen unmounts
    return () => {
      try {
${onLeave ? extractHandlerBody(onLeave, false) : '        // No onLeave handler'}
      } catch (error) {
        console.error('[Lifecycle Error] onLeave:', error);
      }
    };
  }, [navigation, route]);`);
    }

    return hooks.join('\n');
  }
}

