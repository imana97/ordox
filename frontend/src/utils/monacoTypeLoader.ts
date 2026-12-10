/**
 * Monaco Type Loader
 * 
 * Dynamically loads TypeScript type definitions for packages into Monaco editor.
 * Fetches types from unpkg CDN based on installed packages.
 */

// Cache for loaded types to avoid re-fetching
const loadedTypes = new Set<string>();
const typeCache = new Map<string, string>();

// Core packages that are always pre-loaded
const CORE_PACKAGES = ['react', 'react-native', 'react-native-paper'];

// Mapping of packages to their type sources
// Some packages have built-in types, others need @types/
const TYPE_SOURCES: Record<string, 'builtin' | '@types'> = {
  'react': '@types',
  'react-native': '@types',
  'react-native-paper': 'builtin',
  'mobx': '@types',
  'mobx-react-lite': '@types',
};

/**
 * Extract import statements from TypeScript/TSX code
 */
export function extractImports(code: string): string[] {
  const importRegex = /import\s+(?:(?:\{[^}]*\}|\*\s+as\s+\w+|\w+)\s+from\s+)?['"]([^'"]+)['"]/g;
  const imports: string[] = [];
  let match;

  while ((match = importRegex.exec(code)) !== null) {
    const moduleName = match[1];
    // Only include npm packages (not relative imports)
    if (!moduleName.startsWith('.') && !moduleName.startsWith('/')) {
      // Get the package name (handle scoped packages like @expo/vector-icons)
      const packageName = moduleName.startsWith('@')
        ? moduleName.split('/').slice(0, 2).join('/')
        : moduleName.split('/')[0];
      imports.push(packageName);
    }
  }

  return [...new Set(imports)]; // Remove duplicates
}

/**
 * Fetch type definitions from unpkg CDN
 */
async function fetchTypesFromUnpkg(packageName: string, version?: string): Promise<string | null> {
  const cacheKey = `${packageName}@${version || 'latest'}`;
  
  // Check memory cache
  if (typeCache.has(cacheKey)) {
    return typeCache.get(cacheKey)!;
  }

  // Check localStorage cache
  const localCacheKey = `monaco-types-${cacheKey}`;
  const cached = localStorage.getItem(localCacheKey);
  if (cached) {
    typeCache.set(cacheKey, cached);
    return cached;
  }

  const typeSource = TYPE_SOURCES[packageName] || '@types';
  const cleanVersion = version?.replace(/[\^~]/g, '') || 'latest';

  try {
    let url: string;
    
    if (typeSource === 'builtin') {
      // Package has built-in types
      // Try common locations for built-in types (using jsDelivr for CORS support)
      const locations = [
        `https://cdn.jsdelivr.net/npm/${packageName}@${cleanVersion}/lib/typescript/index.d.ts`,
        `https://cdn.jsdelivr.net/npm/${packageName}@${cleanVersion}/dist/index.d.ts`,
        `https://cdn.jsdelivr.net/npm/${packageName}@${cleanVersion}/types/index.d.ts`,
        `https://cdn.jsdelivr.net/npm/${packageName}@${cleanVersion}/index.d.ts`,
      ];

      for (const loc of locations) {
        try {
          const response = await fetch(loc);
          if (response.ok) {
            const types = await response.text();
            typeCache.set(cacheKey, types);
            localStorage.setItem(localCacheKey, types);
            return types;
          }
        } catch {
          // Try next location
        }
      }
      return null;
    } else {
      // Use @types package (using jsDelivr for CORS support)
      url = `https://cdn.jsdelivr.net/npm/@types/${packageName}@latest/index.d.ts`;
      
      const response = await fetch(url);
      if (response.ok) {
        const types = await response.text();
        typeCache.set(cacheKey, types);
        localStorage.setItem(localCacheKey, types);
        return types;
      }
    }
  } catch (error) {
    console.warn(`Failed to fetch types for ${packageName}:`, error);
  }

  return null;
}

/**
 * Load types for a package into Monaco
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function loadPackageTypes(monaco: any, packageName: string, version?: string): Promise<boolean> {
  if (loadedTypes.has(packageName)) {
    return true; // Already loaded
  }

  const types = await fetchTypesFromUnpkg(packageName, version);
  if (types) {
    try {
      monaco.languages.typescript.typescriptDefaults.addExtraLib(
        types,
        `file:///node_modules/@types/${packageName}/index.d.ts`
      );
      loadedTypes.add(packageName);
      console.log(`Loaded types for ${packageName}`);
      return true;
    } catch (error) {
      console.warn(`Failed to add types for ${packageName}:`, error);
    }
  }

  return false;
}

/**
 * Pre-load core package types (react, react-native, react-native-paper)
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function preloadCoreTypes(monaco: any, installedPackages: Record<string, string>): Promise<void> {
  const loadPromises = CORE_PACKAGES.map(async (pkg) => {
    const version = installedPackages[pkg];
    if (version || CORE_PACKAGES.includes(pkg)) {
      await loadPackageTypes(monaco, pkg, version);
    }
  });

  await Promise.all(loadPromises);
}

/**
 * Load types for imported packages that are installed
 */
export async function loadTypesForImports(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  monaco: any,
  code: string,
  installedPackages: Record<string, string>
): Promise<{ loaded: string[]; newlyLoaded: string[]; missing: string[] }> {
  const imports = extractImports(code);
  const loaded: string[] = [];
  const newlyLoaded: string[] = [];
  const missing: string[] = [];

  for (const pkg of imports) {
    // Skip if already loaded
    if (loadedTypes.has(pkg)) {
      loaded.push(pkg);
      continue;
    }

    // Check if package is installed
    const version = installedPackages[pkg];
    if (version) {
      const success = await loadPackageTypes(monaco, pkg, version);
      if (success) {
        loaded.push(pkg);
        newlyLoaded.push(pkg);
      } else {
        missing.push(pkg);
      }
    } else {
      // Package is imported but not installed
      missing.push(pkg);
    }
  }

  return { loaded, newlyLoaded, missing };
}

/**
 * Get the JSX and React base type definitions for Monaco
 * These are minimal definitions to enable JSX without conflicting with @types/react
 */
export function getBaseTypeDefinitions(): string {
  return `
    // Permissive JSX namespace - allows any JSX elements
    declare global {
      namespace JSX {
        interface Element {}
        interface ElementClass {
          render(): any;
        }
        interface ElementAttributesProperty { props: {}; }
        interface ElementChildrenAttribute { children: {}; }
        interface IntrinsicAttributes {}
        interface IntrinsicClassAttributes<T> {}
        // Allow any HTML/native elements
        interface IntrinsicElements {
          [elemName: string]: any;
        }
      }
    }

    // React Native types (fallback if types don't load)
    declare module 'react-native' {
      export interface ViewStyle { [key: string]: any; }
      export interface TextStyle { [key: string]: any; }
      export interface ImageStyle { [key: string]: any; }
      
      export const View: any;
      export const Text: any;
      export const Image: any;
      export const ScrollView: any;
      export const TouchableOpacity: any;
      export const Pressable: any;
      export const FlatList: any;
      export const SectionList: any;
      export const TextInput: any;
      export const StyleSheet: {
        create<T>(styles: T): T;
        flatten(style: any): any;
      };
      export const Platform: { OS: string; select<T>(specifics: any): T };
      export const Dimensions: { get(dim: string): { width: number; height: number } };
    }

    // React Native Paper types (fallback)
    declare module 'react-native-paper' {
      import { FC, ReactNode } from 'react';
      
      export const Button: FC<{ mode?: 'text' | 'outlined' | 'contained' | 'elevated' | 'contained-tonal'; onPress?: () => void; children?: ReactNode; icon?: string; disabled?: boolean; loading?: boolean; [key: string]: any }>;
      export const Text: FC<{ variant?: string; children?: ReactNode; style?: any; [key: string]: any }>;
      export const Surface: FC<{ style?: any; children?: ReactNode; elevation?: number; [key: string]: any }>;
      export const Card: FC<any> & { Title: FC<any>; Content: FC<any>; Actions: FC<any>; Cover: FC<any> };
      export const IconButton: FC<{ icon: string; onPress?: () => void; size?: number; [key: string]: any }>;
      export const Avatar: { Text: FC<any>; Icon: FC<any>; Image: FC<any> };
      export const Chip: FC<any>;
      export const Badge: FC<any>;
      export const Divider: FC<any>;
      export const List: { Item: FC<any>; Section: FC<any>; Accordion: FC<any>; Icon: FC<any>; Subheader: FC<any> };
      export const TextInput: FC<any>;
      export const Checkbox: FC<any>;
      export const RadioButton: FC<any> & { Group: FC<any>; Item: FC<any> };
      export const Switch: FC<any>;
      export const ProgressBar: FC<any>;
      export const ActivityIndicator: FC<any>;
      export const FAB: FC<any>;
      export const Snackbar: FC<any>;
      export const Dialog: FC<any> & { Title: FC<any>; Content: FC<any>; Actions: FC<any>; Icon: FC<any>; ScrollArea: FC<any> };
      export const Portal: FC<any>;
      export const Modal: FC<any>;
      export const Menu: FC<any> & { Item: FC<any> };
      export const Appbar: FC<any> & { Header: FC<any>; Content: FC<any>; Action: FC<any>; BackAction: FC<any> };
      export const BottomNavigation: FC<any>;
      export const DataTable: FC<any> & { Header: FC<any>; Title: FC<any>; Row: FC<any>; Cell: FC<any>; Pagination: FC<any> };
      export const Searchbar: FC<any>;
      export const SegmentedButtons: FC<any>;
      export const ToggleButton: FC<any> & { Group: FC<any>; Row: FC<any> };
      export const Banner: FC<any>;
      export const Tooltip: FC<any>;
      export function useTheme(): any;
      export const Provider: FC<any>;
      export const MD3DarkTheme: any;
      export const MD3LightTheme: any;
    }
  `;
}

/**
 * Configure Monaco compiler options for TSX
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function configureMonacoForTsx(monaco: any): void {
  const compilerOptions = {
    target: monaco.languages.typescript.ScriptTarget.ES2020,
    allowNonTsExtensions: true,
    moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
    module: monaco.languages.typescript.ModuleKind.ESNext,
    jsx: monaco.languages.typescript.JsxEmit.React,
    jsxFactory: 'React.createElement',
    reactNamespace: 'React',
    allowSyntheticDefaultImports: true,
    esModuleInterop: true,
    noEmit: true,
    strict: false,
    skipLibCheck: true,
    allowJs: true,
  };

  monaco.languages.typescript.typescriptDefaults.setCompilerOptions(compilerOptions);
  monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: false,
    noSyntaxValidation: false,
  });

  // Add base type definitions
  monaco.languages.typescript.typescriptDefaults.addExtraLib(
    getBaseTypeDefinitions(),
    'file:///node_modules/@types/base/index.d.ts'
  );
}

/**
 * Clear type cache (useful when packages are updated)
 */
export function clearTypeCache(): void {
  loadedTypes.clear();
  typeCache.clear();
  // Clear localStorage cache
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);
    if (key?.startsWith('monaco-types-')) {
      localStorage.removeItem(key);
    }
  }
}

