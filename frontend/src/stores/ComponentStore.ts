import { makeAutoObservable, runInAction } from 'mobx';
import type { Platform } from '../config/devices';
import { getDevice } from '../config/devices';
import { parseService } from '../services/ParseService';
import { editorApiService } from '../services/EditorApiService';
import { CodeGenerator } from '../utils/CodeGenerator';
import { appStore } from './AppStore';

export type { Platform };

export interface TypeMapProperty {
  name: string;
  type: string;
  optional?: boolean;
  description?: string;
}

export interface TypeMapMethodParameter {
  name: string;
  type: string;
  optional?: boolean;
}

export interface TypeMapMethod {
  name: string;
  parameters: TypeMapMethodParameter[];
  returnType: string;
}

export interface TypeMap {
  properties: TypeMapProperty[];
  methods: TypeMapMethod[];
  typeDefinitions?: Record<string, string>; // Interface and type alias definitions
}

export interface ComponentDefinition {
  id: string;
  type: string;
  displayName: string;
  category: 'Layout' | 'Paper Components' | 'Custom' | 'Data';
  defaultProps: Record<string, any>;
  acceptsChildren: boolean;
  maxChildren?: number; // Optional: maximum number of children allowed (default: Infinity)
  requiredParent?: string[]; // Optional: list of parent types this component requires
  onlyRoot?: boolean; // Optional: component can only be placed at root level
}

export interface CustomComponentProperty {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array' | 'function' | 'style';
  required: boolean;
  tsType: string;
}

export interface CustomComponent {
  _id: string;
  name: string;
  draftCode: string;
  publishedCode: string | null;
  properties: CustomComponentProperty[];
  acceptsChildren: boolean;
}

export interface DataStore {
  _id: string;
  appId: string;
  name: string; // PascalCase name
  description: string;
  draftCode: string; // Working draft version (TypeScript)
  publishedCode: string | null; // Published TypeScript code (validated)
  typeMap: TypeMap | null; // Extracted type information
  status: 'draft' | 'published'; // Current state
  createdAt: string;
  updatedAt: string;
}

export type Breakpoint = 'all' | 'mobile-portrait' | 'mobile-landscape' | 'tablet-portrait' | 'tablet-landscape';

export interface ResponsiveStyles {
  display?: 'flex' | 'none';
  style?: Record<string, any>;
}

export interface CanvasComponent {
  id: string;
  name: string;
  type: string;
  props: Record<string, any>;
  children: CanvasComponent[];
  parentId?: string;
  isCollapsed?: boolean;
  events?: Record<string, string>;
  responsive?: Partial<Record<Breakpoint, ResponsiveStyles>>;
}

export interface Screen {
  id: string;
  name: string;
  route: string;
  components: CanvasComponent[];
  rootViewStyle?: Record<string, any>;
  lifecycleEvents?: Record<string, string>;
  stores?: string[]; // Array of store names available to this screen
  createdAt: number;
  updatedAt: number;
}

// Special ID for selecting the root view
export const ROOT_VIEW_ID = '__root_view__';

/**
 * Validates if a name is PascalCase (valid JavaScript identifier)
 * Used for screens, data stores, and custom components
 * Only letters and numbers allowed, must start with uppercase letter
 */
function validatePascalCase(name: string, entityType: 'Screen' | 'Data store' | 'Component'): { valid: boolean; error?: string } {
  if (!name || !name.trim()) {
    return { valid: false, error: `${entityType} name cannot be empty` };
  }

  const trimmedName = name.trim();

  // Only allow letters and numbers, must start with uppercase letter (PascalCase)
  const validPattern = /^[A-Z][a-zA-Z0-9]*$/;
  if (!validPattern.test(trimmedName)) {
    return { 
      valid: false, 
      error: `${entityType} name must be PascalCase (e.g., "Home", "AddGoal", "UserStore"). Start with uppercase, letters and numbers only.` 
    };
  }

  return { valid: true };
}

// Convenience wrappers for specific entity types
function validateScreenName(name: string): { valid: boolean; error?: string } {
  return validatePascalCase(name, 'Screen');
}

function validateStoreName(name: string): { valid: boolean; error?: string } {
  return validatePascalCase(name, 'Data store');
}

function validateComponentName(name: string): { valid: boolean; error?: string } {
  return validatePascalCase(name, 'Component');
}

// Undo history entry (per-screen)
interface UndoHistoryEntry {
  components: CanvasComponent[];
  rootViewStyle?: Record<string, any>;
  selectedComponentId: string | null;
}

class ComponentStore {
  screens: Screen[] = [];
  activeScreenId: string | null = null;
  selectedComponentId: string | null = null;
  platform: Platform = this.loadPlatform();
  zoom: number | 'fit' = 'fit';
  orientation: 'portrait' | 'landscape' = 'portrait';
  currentAppId: string | null = null;
  isLoading: boolean = false;
  customComponents: CustomComponent[] = [];
  customDataStores: DataStore[] = [];
  appUrl: string | null = null;
  installedPackages: { dependencies: Record<string, string>; devDependencies: Record<string, string> } = {
    dependencies: {},
    devDependencies: {}
  };
  
  // Undo history (per-screen, keyed by screenId)
  private undoHistoryByScreen: Map<string, UndoHistoryEntry[]> = new Map();
  private readonly MAX_UNDO_HISTORY = 50;

  availableComponents: ComponentDefinition[] = [
    // Repeat Component (Data)
    {
      id: 'repeat',
      type: 'Repeat',
      displayName: 'Repeat',
      category: 'Data',
      acceptsChildren: true,
      requiredParent: [],
      defaultProps: {
        arrayPath: '',
        itemName: 'item',
        keyPath: '',
        limit: undefined,
        sortBy: '',
        sortOrder: 'asc',
        filterBy: '',
        useVirtualization: true,
      },
    },
    // Condition Component (Data)
    {
      id: 'condition',
      type: 'Condition',
      displayName: 'Condition',
      category: 'Data',
      acceptsChildren: true,
      requiredParent: [],
      defaultProps: {
        condition: '',
        showWhen: true,
      },
    },
    // Layout
    {
      id: 'view',
      type: 'View',
      displayName: 'View',
      category: 'Layout',
      acceptsChildren: true,
      defaultProps: {
        style: {
          padding: 10,
          flexDirection: 'column',
          justifyContent: 'flex-start',
          alignItems: 'stretch',
        },
      },
    },
    {
      id: 'scrollview',
      type: 'ScrollView',
      displayName: 'ScrollView',
      category: 'Layout',
      acceptsChildren: true,
      defaultProps: {
        style: {
          flex: 1,
        },
        contentContainerStyle: {
          flexDirection: 'column',
          justifyContent: 'flex-start',
          alignItems: 'stretch',
          padding: 10,
        },
      },
    },
    {
      id: 'keyboard-aware-scrollview',
      type: 'KeyboardAwareScrollView',
      displayName: 'KeyboardAwareScrollView',
      category: 'Layout',
      acceptsChildren: true,
      defaultProps: {
        style: {
          flex: 1,
        },
        contentContainerStyle: {
          flexDirection: 'column',
          justifyContent: 'flex-start',
          alignItems: 'stretch',
          padding: 16,
        },
        bottomOffset: 16,
      },
    },
    // Paper Components (sorted alphabetically)
    {
      id: 'avatar-icon',
      type: 'Avatar.Icon',
      displayName: 'Avatar.Icon',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        icon: 'account',
        size: 64,
        color: undefined,
        style: {},
      },
    },
    {
      id: 'avatar-image',
      type: 'Avatar.Image',
      displayName: 'Avatar.Image',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        source: { uri: 'https://picsum.photos/200' },
        size: 64,
        style: {},
        onError: undefined,
        onLayout: undefined,
        onLoad: undefined,
        onLoadEnd: undefined,
        onLoadStart: undefined,
      },
    },
    {
      id: 'avatar-text',
      type: 'Avatar.Text',
      displayName: 'Avatar.Text',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        label: 'AB',
        size: 64,
        color: undefined,
        labelStyle: {},
        style: {},
        maxFontSizeMultiplier: undefined,
      },
    },
    {
      id: 'activity-indicator',
      type: 'ActivityIndicator',
      displayName: 'ActivityIndicator',
      category: 'Paper Components',
      acceptsChildren: false,
      onlyRoot: false,
      defaultProps: {
        animating: true,
        color: undefined,
        size: 'small',
        hidesWhenStopped: true,
        style: {},
      },
    },
    {
      id: 'appbar',
      type: 'Appbar',
      displayName: 'Appbar',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        dark: undefined,
        mode: 'small',
        elevated: undefined,
        safeAreaInsets: undefined,
        style: {},
      },
    },
    {
      id: 'appbar-action',
      type: 'Appbar.Action',
      displayName: 'Appbar.Action',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['Appbar', 'Appbar.Header'],
      defaultProps: {
        icon: 'dots-vertical',
        color: undefined,
        size: 24,
        disabled: undefined,
        accessibilityLabel: undefined,
        onPress: undefined,
        isLeading: undefined,
        rippleColor: undefined,
        style: {},
      },
    },
    {
      id: 'appbar-backaction',
      type: 'Appbar.BackAction',
      displayName: 'Appbar.BackAction',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['Appbar', 'Appbar.Header'],
      defaultProps: {
        color: undefined,
        size: 24,
        disabled: undefined,
        accessibilityLabel: 'Back',
        onPress: undefined,
        style: {},
      },
    },
    {
      id: 'appbar-content',
      type: 'Appbar.Content',
      displayName: 'Appbar.Content',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['Appbar', 'Appbar.Header'],
      defaultProps: {
        title: 'Title',
        titleStyle: {},
        titleRef: undefined,
        subtitle: undefined,
        subtitleStyle: {},
        onPress: undefined,
        disabled: undefined,
        color: undefined,
        titleMaxFontSizeMultiplier: undefined,
        mode: 'small',
        style: {},
        testID: 'appbar-content',
      },
    },
    {
      id: 'appbar-header',
      type: 'Appbar.Header',
      displayName: 'Appbar.Header',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        dark: undefined,
        statusBarHeight: undefined,
        mode: 'small',
        elevated: false,
        style: {},
        testID: 'appbar-header',
      },
    },
    {
      id: 'badge',
      type: 'Badge',
      displayName: 'Badge',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        visible: true,
        children: '5',
        size: 20,
        style: {},
      },
    },
    {
      id: 'banner',
      type: 'Banner',
      displayName: 'Banner',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        visible: true,
        icon: undefined,
        actions: [],
        contentStyle: {},
        elevation: 1,
        maxFontSizeMultiplier: undefined,
        onShowAnimationFinished: undefined,
        onHideAnimationFinished: undefined,
        style: {},
      },
    },
    {
      id: 'checkbox',
      type: 'Checkbox',
      displayName: 'Checkbox',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        status: 'unchecked',
        disabled: false,
        onPress: undefined,
        uncheckedColor: undefined,
        color: undefined,
        testID: '',
        style: {},
      },
    },
    {
      id: 'checkbox-android',
      type: 'Checkbox.Android',
      displayName: 'Checkbox.Android',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        status: 'unchecked',
        disabled: false,
        onPress: undefined,
        uncheckedColor: undefined,
        color: undefined,
        testID: '',
        style: {},
      },
    },
    {
      id: 'checkbox-ios',
      type: 'Checkbox.IOS',
      displayName: 'Checkbox.IOS',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        status: 'unchecked',
        disabled: false,
        onPress: undefined,
        color: undefined,
        testID: '',
        style: {},
      },
    },
    {
      id: 'checkbox-item',
      type: 'Checkbox.Item',
      displayName: 'Checkbox.Item',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        status: 'unchecked',
        label: 'Checkbox',
        disabled: false,
        onPress: undefined,
        onLongPress: undefined,
        labelStyle: {},
        labelVariant: undefined,
        labelMaxFontSizeMultiplier: 1.5,
        position: 'trailing',
        mode: undefined,
        color: undefined,
        uncheckedColor: '',
        rippleColor: undefined,
        background: undefined,
        accessibilityLabel: '',
        hitSlop: undefined,
        style: {},
        testID: '',
      },
    },
    {
      id: 'button',
      type: 'Button',
      displayName: 'Button',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        children: 'Button',
        mode: 'text',
        dark: false,
        compact: false,
        buttonColor: undefined,
        textColor: undefined,
        rippleColor: undefined,
        loading: false,
        icon: '',
        disabled: false,
        uppercase: false,
        accessibilityLabel: '',
        accessibilityHint: '',
        accessibilityRole: 'button',
        delayLongPress: 0,
        contentStyle: {},
        maxFontSizeMultiplier: 0,
        style: {},
        labelStyle: {},
        testID: 'button',
      },
    },
    {
      id: 'card',
      type: 'Card',
      displayName: 'Card',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        mode: 'elevated',
        elevation: 1,
        disabled: false,
        accessible: true,
        contentStyle: {},
        style: {},
        testID: 'card',
      },
    },
    {
      id: 'card-actions',
      type: 'Card.Actions',
      displayName: 'Card.Actions',
      category: 'Paper Components',
      acceptsChildren: true,
      requiredParent: ['Card'],
      defaultProps: {
        style: {},
      },
    },
    {
      id: 'card-content',
      type: 'Card.Content',
      displayName: 'Card.Content',
      category: 'Paper Components',
      acceptsChildren: true,
      requiredParent: ['Card'],
      defaultProps: {
        style: {},
      },
    },
    {
      id: 'card-cover',
      type: 'Card.Cover',
      displayName: 'Card.Cover',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['Card'],
      defaultProps: {
        source: { uri: 'https://picsum.photos/700' },
        style: {},
      },
    },
    {
      id: 'card-title',
      type: 'Card.Title',
      displayName: 'Card.Title',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['Card'],
      defaultProps: {
        title: 'Card Title',
        subtitle: '',
        titleStyle: {},
        titleNumberOfLines: 1,
        titleVariant: 'bodyLarge',
        subtitleStyle: {},
        subtitleNumberOfLines: 1,
        subtitleVariant: 'bodyMedium',
        leftStyle: {},
        rightStyle: {},
        style: {},
      },
    },
    {
      id: 'datatable',
      type: 'DataTable',
      displayName: 'DataTable',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        style: {},
      },
    },
    {
      id: 'datatable-cell',
      type: 'DataTable.Cell',
      displayName: 'DataTable.Cell',
      category: 'Paper Components',
      acceptsChildren: true,
      requiredParent: ['DataTable.Row'],
      defaultProps: {
        numeric: false,
        onPress: undefined,
        onLongPress: undefined,
        style: {},
        textStyle: {},
        maxFontSizeMultiplier: undefined,
        accessibilityLabel: '',
        accessibilityState: undefined,
        accessibilityRole: undefined,
        testID: '',
      },
    },
    {
      id: 'datatable-header',
      type: 'DataTable.Header',
      displayName: 'DataTable.Header',
      category: 'Paper Components',
      acceptsChildren: true,
      requiredParent: ['DataTable'],
      defaultProps: {
        style: {},
      },
    },
    {
      id: 'datatable-pagination',
      type: 'DataTable.Pagination',
      displayName: 'DataTable.Pagination',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['DataTable'],
      defaultProps: {
        page: 0,
        numberOfPages: 5,
        onPageChange: undefined,
        label: '',
        numberOfItemsPerPageList: undefined,
        numberOfItemsPerPage: undefined,
        onItemsPerPageChange: undefined,
        showFastPaginationControls: false,
        selectPageDropdownLabel: '',
        dropdownItemLabel: undefined,
        accessibilityLabel: '',
        selectPageDropdownAccessibilityLabel: '',
        style: {},
        testID: '',
      },
    },
    {
      id: 'datatable-row',
      type: 'DataTable.Row',
      displayName: 'DataTable.Row',
      category: 'Paper Components',
      acceptsChildren: true,
      requiredParent: ['DataTable'],
      defaultProps: {
        onPress: undefined,
        onLongPress: undefined,
        style: {},
        rippleColor: undefined,
        accessibilityLabel: '',
        accessibilityState: undefined,
        accessibilityRole: undefined,
        testID: '',
      },
    },
    {
      id: 'datatable-title',
      type: 'DataTable.Title',
      displayName: 'DataTable.Title',
      category: 'Paper Components',
      acceptsChildren: true,
      requiredParent: ['DataTable.Header'],
      defaultProps: {
        numeric: false,
        onPress: undefined,
        sortDirection: undefined,
        numberOfLines: 1,
        textStyle: {},
        style: {},
        maxFontSizeMultiplier: undefined,
        accessibilityLabel: '',
        testID: '',
      },
    },
    {
      id: 'dialog',
      type: 'Dialog',
      displayName: 'Dialog',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        visible: true,
        dismissable: true,
        dismissableBackButton: true,
        style: {},
        testID: '',
      },
    },
    {
      id: 'dialog-actions',
      type: 'Dialog.Actions',
      displayName: 'Dialog.Actions',
      category: 'Paper Components',
      acceptsChildren: true,
      requiredParent: ['Dialog'],
      defaultProps: {
        style: {},
      },
    },
    {
      id: 'dialog-content',
      type: 'Dialog.Content',
      displayName: 'Dialog.Content',
      category: 'Paper Components',
      acceptsChildren: true,
      requiredParent: ['Dialog'],
      defaultProps: {
        style: {},
      },
    },
    {
      id: 'dialog-icon',
      type: 'Dialog.Icon',
      displayName: 'Dialog.Icon',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['Dialog'],
      defaultProps: {
        icon: 'alert',
        size: 24,
        color: undefined,
      },
    },
    {
      id: 'dialog-scroll-area',
      type: 'Dialog.ScrollArea',
      displayName: 'Dialog.ScrollArea',
      category: 'Paper Components',
      acceptsChildren: true,
      requiredParent: ['Dialog'],
      defaultProps: {
        style: {},
      },
    },
    {
      id: 'dialog-title',
      type: 'Dialog.Title',
      displayName: 'Dialog.Title',
      category: 'Paper Components',
      acceptsChildren: true,
      requiredParent: ['Dialog'],
      defaultProps: {
        style: {},
      },
    },
    {
      id: 'drawer-collapsed-item',
      type: 'Drawer.CollapsedItem',
      displayName: 'Drawer.CollapsedItem',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['Drawer.Section'],
      defaultProps: {
        label: 'Item',
        icon: undefined,
        active: false,
        onPress: undefined,
        accessibilityLabel: undefined,
        style: {},
      },
    },
    {
      id: 'drawer-item',
      type: 'Drawer.Item',
      displayName: 'Drawer.Item',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['Drawer.Section'],
      defaultProps: {
        label: 'Drawer Item',
        icon: undefined,
        active: false,
        onPress: undefined,
        accessibilityLabel: undefined,
        style: {},
      },
    },
    {
      id: 'drawer-section',
      type: 'Drawer.Section',
      displayName: 'Drawer.Section',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        title: '',
        style: {},
        testID: '',
      },
    },
    {
      id: 'divider',
      type: 'Divider',
      displayName: 'Divider',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        leftInset: undefined,
        horizontalInset: false,
        bold: false,
        style: {},
      },
    },
    {
      id: 'fab',
      type: 'FAB',
      displayName: 'FAB',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        icon: 'plus',
        label: '',
        uppercase: false,
        background: undefined,
        accessibilityLabel: '',
        accessibilityState: undefined,
        animated: true,
        color: undefined,
        rippleColor: undefined,
        disabled: false,
        visible: true,
        loading: false,
        onPress: undefined,
        onLongPress: undefined,
        delayLongPress: undefined,
        size: 'medium',
        customSize: undefined,
        mode: 'elevated',
        variant: 'primary',
        labelMaxFontSizeMultiplier: undefined,
        style: {},
        testID: 'fab',
      },
    },
    {
      id: 'icon',
      type: 'Icon',
      displayName: 'Icon',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        source: 'star',
        size: 24,
        color: undefined,
        allowFontScaling: undefined,
        testID: undefined,
        style: {},
      },
    },
    {
      id: 'iconbutton',
      type: 'IconButton',
      displayName: 'IconButton',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        icon: 'plus',
        mode: undefined,
        iconColor: undefined,
        containerColor: undefined,
        rippleColor: undefined,
        selected: false,
        size: 24,
        disabled: false,
        animated: false,
        accessibilityLabel: undefined,
        contentStyle: {},
        onPress: undefined,
        loading: false,
        style: {},
        testID: 'icon-button',
      },
    },
    {
      id: 'fab-group',
      type: 'FAB.Group',
      displayName: 'FAB.Group',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        actions: [
          {
            icon: 'star',
            label: 'Star',
            onPress: undefined,
          },
          {
            icon: 'email',
            label: 'Email',
            onPress: undefined,
          },
          {
            icon: 'bell',
            label: 'Remind',
            onPress: undefined,
          },
        ],
        icon: 'plus',
        open: false,
        onStateChange: undefined,
        visible: true,
        accessibilityLabel: '',
        color: undefined,
        backdropColor: undefined,
        rippleColor: undefined,
        onPress: undefined,
        onLongPress: undefined,
        toggleStackOnLongPress: false,
        delayLongPress: 200,
        enableLongPressWhenStackOpened: false,
        style: {},
        fabStyle: {},
        variant: 'primary',
        label: '',
        testID: '',
      },
    },
    {
      id: 'list-accordion',
      type: 'List.Accordion',
      displayName: 'List.Accordion',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        id: 'accordion-1',
        title: 'Accordion Title',
        description: undefined,
        left: undefined,
        right: undefined,
        expanded: undefined,
        onPress: undefined,
        titleStyle: {},
        descriptionStyle: {},
        titleNumberOfLines: 1,
        descriptionNumberOfLines: 2,
        titleMaxFontSizeMultiplier: undefined,
        descriptionMaxFontSizeMultiplier: undefined,
        style: {},
        testID: undefined,
      },
    },
    {
      id: 'list-accordion-group',
      type: 'List.AccordionGroup',
      displayName: 'List.AccordionGroup',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        expandedId: undefined,
        onAccordionPress: undefined,
      },
    },
    {
      id: 'list-icon',
      type: 'List.Icon',
      displayName: 'List.Icon',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        icon: 'folder',
        color: undefined,
        style: {},
      },
    },
    {
      id: 'list-image',
      type: 'List.Image',
      displayName: 'List.Image',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        source: { uri: 'https://picsum.photos/100' },
        style: {},
      },
    },
    {
      id: 'list-item',
      type: 'List.Item',
      displayName: 'List.Item',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        title: 'List Item',
        description: undefined,
        left: undefined,
        right: undefined,
        onPress: undefined,
        disabled: false,
        rippleColor: undefined,
        borderless: false,
        background: undefined,
        accessibilityLabel: undefined,
        accessibilityHint: undefined,
        accessibilityRole: undefined,
        accessibilityState: undefined,
        style: {},
        containerStyle: {},
        contentStyle: {},
        titleStyle: {},
        descriptionStyle: {},
        titleNumberOfLines: 1,
        descriptionNumberOfLines: 2,
        titleEllipsizeMode: undefined,
        descriptionEllipsizeMode: undefined,
        titleMaxFontSizeMultiplier: undefined,
        descriptionMaxFontSizeMultiplier: undefined,
        testID: undefined,
      },
    },
    {
      id: 'list-section',
      type: 'List.Section',
      displayName: 'List.Section',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        title: undefined,
        style: {},
        titleStyle: {},
        testID: undefined,
      },
    },
    {
      id: 'list-subheader',
      type: 'List.Subheader',
      displayName: 'List.Subheader',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        style: {},
        testID: undefined,
      },
    },
    {
      id: 'menu',
      type: 'Menu',
      displayName: 'Menu',
      category: 'Paper Components',
      acceptsChildren: true,
      onlyRoot: true,
      defaultProps: {
        visible: true,
        anchorX: 100,
        anchorY: 100,
        anchorPosition: undefined,
        statusBarHeight: undefined,
        onDismiss: undefined,
        overlayAccessibilityLabel: 'Close menu',
        contentStyle: {},
        style: {},
        elevation: 2,
        mode: 'elevated',
        keyboardShouldPersistTaps: undefined,
        testID: 'menu',
      },
    },
    {
      id: 'menu-item',
      type: 'Menu.Item',
      displayName: 'Menu.Item',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['Menu'],
      defaultProps: {
        title: 'Menu Item',
        leadingIcon: undefined,
        trailingIcon: undefined,
        disabled: false,
        dense: false,
        onPress: undefined,
        style: {},
        containerStyle: {},
        contentStyle: {},
        titleStyle: {},
        titleMaxFontSizeMultiplier: 1.5,
        rippleColor: undefined,
        background: undefined,
        accessibilityLabel: undefined,
        accessibilityState: undefined,
        hitSlop: undefined,
        testID: 'menu-item',
      },
    },
    {
      id: 'modal',
      type: 'Modal',
      displayName: 'Modal',
      category: 'Paper Components',
      acceptsChildren: true,
      onlyRoot: true,
      defaultProps: {
        dismissable: true,
        dismissableBackButton: true,
        onDismiss: undefined,
        overlayAccessibilityLabel: 'Close modal',
        visible: true,
        contentContainerStyle: {},
        style: {},
        testID: 'modal',
      },
    },
    {
      id: 'progressbar',
      type: 'ProgressBar',
      displayName: 'ProgressBar',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        animatedValue: undefined,
        progress: 0,
        color: undefined,
        indeterminate: false,
        visible: true,
        fillStyle: {},
        style: {},
        testID: 'progress-bar',
      },
    },
    {
      id: 'radiobutton',
      type: 'RadioButton',
      displayName: 'RadioButton',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        value: 'option',
        status: undefined,
        disabled: false,
        onPress: undefined,
        uncheckedColor: undefined,
        color: undefined,
        testID: undefined,
      },
    },
    {
      id: 'radiobutton-android',
      type: 'RadioButton.Android',
      displayName: 'RadioButton.Android',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['RadioButton.Group'],
      defaultProps: {
        value: 'option',
        status: undefined,
        disabled: false,
        onPress: undefined,
        uncheckedColor: undefined,
        color: undefined,
        testID: undefined,
      },
    },
    {
      id: 'radiobutton-ios',
      type: 'RadioButton.IOS',
      displayName: 'RadioButton.IOS',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['RadioButton.Group'],
      defaultProps: {
        value: 'option',
        status: undefined,
        disabled: false,
        onPress: undefined,
        color: undefined,
        testID: undefined,
      },
    },
    {
      id: 'radiobutton-group',
      type: 'RadioButton.Group',
      displayName: 'RadioButton.Group',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        onValueChange: undefined,
        value: '',
      },
    },
    {
      id: 'radiobutton-item',
      type: 'RadioButton.Item',
      displayName: 'RadioButton.Item',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['RadioButton.Group'],
      defaultProps: {
        value: 'option',
        label: 'Radio Option',
        disabled: false,
        onPress: undefined,
        onLongPress: undefined,
        labelStyle: {},
        labelVariant: 'bodyLarge',
        labelMaxFontSizeMultiplier: undefined,
        position: 'trailing',
        mode: undefined,
        status: undefined,
        color: undefined,
        uncheckedColor: undefined,
        rippleColor: undefined,
        background: undefined,
        accessibilityLabel: undefined,
        hitSlop: undefined,
        style: {},
        testID: undefined,
      },
    },
    {
      id: 'searchbar',
      type: 'Searchbar',
      displayName: 'Searchbar',
      category: 'Paper Components',
      acceptsChildren: false,
      onlyRoot: true,
      defaultProps: {
        placeholder: 'Search',
        value: '',
        onChangeText: undefined,
        mode: 'bar',
        icon: undefined,
        iconColor: undefined,
        rippleColor: undefined,
        onIconPress: undefined,
        onClearIconPress: undefined,
        searchAccessibilityLabel: 'search',
        clearIcon: undefined,
        clearAccessibilityLabel: 'clear',
        traileringIcon: undefined,
        traileringIconColor: undefined,
        traileringRippleColor: undefined,
        onTraileringIconPress: undefined,
        traileringIconAccessibilityLabel: undefined,
        right: undefined,
        showDivider: true,
        elevation: 0,
        inputStyle: {},
        style: {},
        loading: false,
        testID: 'search-bar',
      },
    },
    {
      id: 'segmented-buttons',
      type: 'SegmentedButtons',
      displayName: 'SegmentedButtons',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        value: 'option1',
        onValueChange: undefined,
        multiSelect: false,
        buttons: [
          {
            value: 'option1',
            label: 'Option 1',
            icon: undefined,
            disabled: false,
            accessibilityLabel: undefined,
            checkedColor: undefined,
            uncheckedColor: undefined,
            onPress: undefined,
            showSelectedCheck: undefined,
            style: {},
            labelStyle: {},
            testID: undefined,
          },
          {
            value: 'option2',
            label: 'Option 2',
            icon: undefined,
            disabled: false,
            accessibilityLabel: undefined,
            checkedColor: undefined,
            uncheckedColor: undefined,
            onPress: undefined,
            showSelectedCheck: undefined,
            style: {},
            labelStyle: {},
            testID: undefined,
          },
          {
            value: 'option3',
            label: 'Option 3',
            icon: undefined,
            disabled: false,
            accessibilityLabel: undefined,
            checkedColor: undefined,
            uncheckedColor: undefined,
            onPress: undefined,
            showSelectedCheck: undefined,
            style: {},
            labelStyle: {},
            testID: undefined,
          },
        ],
        density: undefined,
        style: {},
      },
    },
    {
      id: 'snackbar',
      type: 'Snackbar',
      displayName: 'Snackbar',
      category: 'Paper Components',
      acceptsChildren: true,
      onlyRoot: true,
      defaultProps: {
        visible: true,
        action: undefined,
        icon: undefined,
        rippleColor: undefined,
        onIconPress: undefined,
        iconAccessibilityLabel: 'Close icon',
        duration: 7000,
        onDismiss: () => {},
        elevation: 2,
        maxFontSizeMultiplier: undefined,
        wrapperStyle: {},
        contentStyle: {},
        style: {},
        theme: undefined,
        testID: undefined,
      },
    },
    {
      id: 'surface',
      type: 'Surface',
      displayName: 'Surface',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        elevation: 1,
        mode: 'elevated',
        style: {},
        testID: 'surface',
      },
    },
    {
      id: 'switch',
      type: 'Switch',
      displayName: 'Switch',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        disabled: false,
        value: false,
        color: undefined,
        onValueChange: undefined,
        style: {},
      },
    },
    {
      id: 'text',
      type: 'Text',
      displayName: 'Text',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        variant: undefined,
        children: 'Text',
        style: {},
      },
    },
    {
      id: 'textinput',
      type: 'TextInput',
      displayName: 'TextInput',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        mode: 'flat',
        left: undefined,
        right: undefined,
        disabled: false,
        label: '',
        placeholder: '',
        error: false,
        onChangeText: undefined,
        selectionColor: undefined,
        cursorColor: undefined,
        underlineColor: undefined,
        activeUnderlineColor: undefined,
        outlineColor: undefined,
        activeOutlineColor: undefined,
        textColor: undefined,
        dense: false,
        multiline: false,
        numberOfLines: undefined,
        onFocus: undefined,
        onBlur: undefined,
        render: undefined,
        value: '',
        style: {},
        contentStyle: {},
        outlineStyle: {},
        underlineStyle: {},
        editable: true,
        testID: undefined,
      },
    },
    {
      id: 'textinput-icon',
      type: 'TextInput.Icon',
      displayName: 'TextInput.Icon',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['TextInput'],
      defaultProps: {
        icon: 'magnify',
        onPress: undefined,
        forceTextInputFocus: true,
        color: undefined,
        rippleColor: undefined,
        disabled: false,
        style: {},
      },
    },
    {
      id: 'textinput-affix',
      type: 'TextInput.Affix',
      displayName: 'TextInput.Affix',
      category: 'Paper Components',
      acceptsChildren: false,
      requiredParent: ['TextInput'],
      defaultProps: {
        text: '',
        onPress: undefined,
        onLayout: undefined,
        accessibilityLabel: undefined,
        textStyle: {},
      },
    },
    {
      id: 'togglebutton',
      type: 'ToggleButton',
      displayName: 'ToggleButton',
      category: 'Paper Components',
      acceptsChildren: false,
      defaultProps: {
        icon: 'thumb-up',
        size: undefined,
        iconColor: undefined,
        rippleColor: undefined,
        disabled: false,
        accessibilityLabel: undefined,
        onPress: undefined,
        value: undefined,
        status: undefined,
        style: {},
        testID: undefined,
      },
    },
    {
      id: 'togglebutton-group',
      type: 'ToggleButton.Group',
      displayName: 'ToggleButton.Group',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        onValueChange: undefined,
        value: '',
        style: {},
      },
    },
    {
      id: 'togglebutton-row',
      type: 'ToggleButton.Row',
      displayName: 'ToggleButton.Row',
      category: 'Paper Components',
      acceptsChildren: true,
      defaultProps: {
        style: {},
      },
    },
    {
      id: 'tooltip',
      type: 'Tooltip',
      displayName: 'Tooltip',
      category: 'Paper Components',
      acceptsChildren: true,
      onlyRoot: true,
      defaultProps: {
        title: 'Tooltip text',
        enterTouchDelay: 500,
        leaveTouchDelay: 1500,
        titleMaxFontSizeMultiplier: undefined,
      },
    },
  ];

  constructor() {
    makeAutoObservable(this);
    
    // Setup keyboard listener for undo
    this.setupUndoKeyboardListener();
  }

  /**
   * Setup keyboard listener for Cmd+Z / Ctrl+Z
   */
  private setupUndoKeyboardListener() {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', (e) => {
        // Check for Cmd+Z (Mac) or Ctrl+Z (Windows/Linux)
        if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) {
          // Don't trigger if user is typing in an input/textarea
          const target = e.target as HTMLElement;
          if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
            return;
          }
          e.preventDefault();
          this.undo();
        }
      });
    }
  }

  /**
   * Save current screen state to undo history (call before mutations)
   */
  saveToUndoHistory() {
    if (!this.activeScreen || !this.activeScreenId) return;
    
    // Deep clone the current screen state
    const entry: UndoHistoryEntry = {
      components: JSON.parse(JSON.stringify(this.activeScreen.components)),
      rootViewStyle: this.activeScreen.rootViewStyle ? JSON.parse(JSON.stringify(this.activeScreen.rootViewStyle)) : undefined,
      selectedComponentId: this.selectedComponentId,
    };
    
    // Get or create history array for this screen
    let screenHistory = this.undoHistoryByScreen.get(this.activeScreenId);
    if (!screenHistory) {
      screenHistory = [];
      this.undoHistoryByScreen.set(this.activeScreenId, screenHistory);
    }
    
    screenHistory.push(entry);
    
    // Trim history if it exceeds max
    if (screenHistory.length > this.MAX_UNDO_HISTORY) {
      screenHistory.shift();
    }
  }

  /**
   * Undo the last action on the current screen
   */
  undo() {
    if (!this.activeScreen || !this.activeScreenId) return;
    
    const screenHistory = this.undoHistoryByScreen.get(this.activeScreenId);
    if (!screenHistory || screenHistory.length === 0) return;
    
    const previousState = screenHistory.pop();
    if (previousState) {
      runInAction(() => {
        this.activeScreen!.components = previousState.components;
        this.activeScreen!.rootViewStyle = previousState.rootViewStyle;
        this.selectedComponentId = previousState.selectedComponentId;
        this.activeScreen!.updatedAt = Date.now();
      });
    }
  }

  /**
   * Check if undo is available for current screen
   */
  get canUndo(): boolean {
    if (!this.activeScreenId) return false;
    const screenHistory = this.undoHistoryByScreen.get(this.activeScreenId);
    return screenHistory ? screenHistory.length > 0 : false;
  }

  /**
   * Clear undo history (e.g., when switching apps)
   */
  clearUndoHistory() {
    this.undoHistoryByScreen.clear();
  }
  
  /**
   * Clear undo history for a specific screen
   */
  clearScreenUndoHistory(screenId: string) {
    this.undoHistoryByScreen.delete(screenId);
  }

  get activeScreen(): Screen | null {
    return this.screens.find(s => s.id === this.activeScreenId) || null;
  }

  get canvasComponents(): CanvasComponent[] {
    return this.activeScreen?.components || [];
  }

  // Helper to count components of a specific type
  private countComponentsOfType(componentType: string, components: CanvasComponent[] = this.canvasComponents): number {
    let count = 0;
    for (const component of components) {
      if (component.type === componentType) count++;
      if (component.children.length > 0) {
        count += this.countComponentsOfType(componentType, component.children);
      }
    }
    return count;
  }

  // Helper to deep clone and regenerate IDs for custom components
  private cloneComponentTree(component: CanvasComponent): CanvasComponent {
    const randomId = Math.random().toString(36).substr(2, 9);
    
    return {
      ...component,
      id: `${component.type}-${randomId}`,
      children: component.children.map(child => this.cloneComponentTree(child)),
      isCollapsed: true, // Collapse custom components by default
    };
  }

  addComponent(componentType: string, parentId?: string, index?: number): { success: boolean; error?: string; componentId?: string } {
    if (!this.activeScreen) return { success: false, error: 'No active screen' };
    
    // Save state for undo
    this.saveToUndoHistory();
    
    // Check if this is a custom component
    if (componentType.startsWith('custom-')) {
      const customComponentName = componentType.replace('custom-', '');
      const customComponent = this.customComponents.find((c) => c.name === customComponentName);
      
      if (!customComponent) {
        return { success: false, error: 'Custom component not found' };
      }

      // Create a new instance of the custom component
      const randomId = Math.random().toString(36).substr(2, 9);
      const newComponent: CanvasComponent = {
        id: `${customComponent.name}-${randomId}`,
        type: componentType, // Keep the custom-{name} type
        name: customComponent.name,
        props: this.getDefaultPropsForCustomComponent(customComponent),
        children: [],
        parentId,
        events: {},
      };

      // Insert the component
      if (parentId) {
        const parent = this.findComponentById(parentId);
        if (parent) {
          if (index !== undefined) {
            parent.children.splice(index, 0, newComponent);
          } else {
            parent.children.push(newComponent);
          }
        }
      } else {
        if (index !== undefined) {
          this.activeScreen.components.splice(index, 0, newComponent);
        } else {
          this.activeScreen.components.push(newComponent);
        }
      }

      this.activeScreen.updatedAt = Date.now();
      return { success: true, componentId: newComponent.id };
    }

    const definition = this.availableComponents.find((c) => c.type === componentType);
    if (!definition) return { success: false, error: 'Component definition not found' };

    // Validate onlyRoot constraint
    if (definition.onlyRoot && parentId) {
      return {
        success: false,
        error: `${componentType} can only be placed at the root level (not inside other components)`
      };
    }

    // Validate parent type if requiredParent is specified
    if (definition.requiredParent && definition.requiredParent.length > 0) {
      if (!parentId) {
        const requiredParents = definition.requiredParent.join(' or ');
        return { 
          success: false, 
          error: `${componentType} can only be placed inside ${requiredParents}` 
        };
      }

      const parent = this.findComponentById(parentId);
      if (!parent) {
        return { success: false, error: 'Parent component not found' };
      }

      if (!definition.requiredParent.includes(parent.type)) {
        const requiredParents = definition.requiredParent.join(' or ');
        return { 
          success: false, 
          error: `${componentType} can only be placed inside ${requiredParents}, not ${parent.type}` 
        };
      }
    }

    // Validate maxChildren constraint
    if (parentId) {
      const parent = this.findComponentById(parentId);
      if (parent) {
        const parentDefinition = this.availableComponents.find((c) => c.type === parent.type);
        if (parentDefinition && parentDefinition.maxChildren !== undefined) {
          const currentChildCount = parent.children.length;
          if (currentChildCount >= parentDefinition.maxChildren) {
            return {
              success: false,
              error: `${parent.type} can only have ${parentDefinition.maxChildren} child${parentDefinition.maxChildren === 1 ? '' : 'ren'}`
            };
          }
        }
      }
    }

    const count = this.countComponentsOfType(componentType) + 1;
    const randomId = Math.random().toString(36).substr(2, 9);
    
    const newComponent: CanvasComponent = {
      id: `${componentType}-${randomId}`,
      name: `${componentType} ${count}`,
      type: componentType,
      props: { ...definition.defaultProps },
      children: [],
      parentId,
    };

    if (parentId) {
      const parent = this.findComponentById(parentId);
      if (parent) {
        if (index !== undefined) {
          parent.children.splice(index, 0, newComponent);
        } else {
          parent.children.push(newComponent);
        }
      }
    } else {
      if (index !== undefined) {
        this.activeScreen.components.splice(index, 0, newComponent);
      } else {
        this.activeScreen.components.push(newComponent);
      }
    }

    this.activeScreen.updatedAt = Date.now();
    return { success: true, componentId: newComponent.id };
  }

  /**
   * Add multiple components at once with nested tree structure.
   * More efficient than adding components one by one.
   */
  addComponentTree(
    components: Array<{
      type: string;
      props?: Record<string, any>;
      style?: Record<string, any>;
      events?: Record<string, string>;
      children?: Array<any>;
    }>,
    parentId?: string
  ): { success: boolean; error?: string; componentIds: string[] } {
    if (!this.activeScreen) {
      return { success: false, error: 'No active screen', componentIds: [] };
    }

    // Save state for undo once for the entire tree
    this.saveToUndoHistory();

    const createdIds: string[] = [];
    const errors: string[] = [];

    // Recursive function to create component and its children
    const createComponent = (
      componentData: {
        type: string;
        props?: Record<string, any>;
        style?: Record<string, any>;
        events?: Record<string, string>;
        children?: Array<any>;
      },
      targetParentId?: string
    ): string | null => {
      const { type, props, style, events, children } = componentData;

      // Get component definition
      const definition = this.availableComponents.find((c) => c.type === type);
      if (!definition) {
        errors.push(`Component type "${type}" not found`);
        return null;
      }

      // Validate onlyRoot constraint
      if (definition.onlyRoot && targetParentId) {
        errors.push(`${type} can only be placed at root level`);
        return null;
      }

      // Validate requiredParent constraint
      if (definition.requiredParent && definition.requiredParent.length > 0) {
        if (!targetParentId) {
          errors.push(`${type} requires a parent: ${definition.requiredParent.join(' or ')}`);
          return null;
        }
        const parent = this.findComponentById(targetParentId);
        if (parent && !definition.requiredParent.includes(parent.type)) {
          errors.push(`${type} cannot be placed inside ${parent.type}`);
          return null;
        }
      }

      // Create the component
      const count = this.countComponentsOfType(type) + createdIds.filter(id => id.startsWith(type)).length + 1;
      const randomId = Math.random().toString(36).substr(2, 9);
      
      const newComponent: CanvasComponent = {
        id: `${type}-${randomId}`,
        name: `${type} ${count}`,
        type,
        props: {
          ...definition.defaultProps,
          ...props,
          ...(style ? { style: { ...definition.defaultProps?.style, ...style } } : {}),
        },
        children: [],
        parentId: targetParentId,
        events: events || {},
      };

      // Add to parent or root
      if (targetParentId) {
        const parent = this.findComponentById(targetParentId);
        if (parent) {
          parent.children.push(newComponent);
        }
      } else {
        this.activeScreen!.components.push(newComponent);
      }

      createdIds.push(newComponent.id);

      // Recursively create children
      if (children && Array.isArray(children)) {
        for (const childData of children) {
          createComponent(childData, newComponent.id);
        }
      }

      return newComponent.id;
    };

    // Create all top-level components
    for (const componentData of components) {
      createComponent(componentData, parentId);
    }

    this.activeScreen.updatedAt = Date.now();

    if (errors.length > 0) {
      // Deduplicate errors to avoid repetitive messages
      const uniqueErrors = [...new Set(errors)];
      return {
        success: createdIds.length > 0,
        error: uniqueErrors.join('; '),
        componentIds: createdIds,
      };
    }

    return { success: true, componentIds: createdIds };
  }

  /**
   * Set the complete component tree for the active screen.
   * This replaces all existing components with the new tree.
   * Used by the AI agent for all component operations (add, update, delete, reorganize).
   * 
   * Validates:
   * - Component type exists
   * - requiredParent constraints (e.g., Card.Content must be inside Card)
   * - onlyRoot constraints (e.g., Modal can only be at root level)
   * - acceptsChildren constraints (e.g., Button cannot have children)
   */
  setScreenComponents(
    components: Array<{
      type: string;
      props?: Record<string, any>;
      style?: Record<string, any>;
      events?: Record<string, string>;
      children?: Array<any>;
    }>
  ): { success: boolean; error?: string; componentCount: number } {
    if (!this.activeScreen) {
      return { success: false, error: 'No active screen', componentCount: 0 };
    }

    // Save state for undo
    this.saveToUndoHistory();

    let totalCount = 0;
    const errors: string[] = [];

    // Recursive function to build component from data with validation
    const buildComponent = (
      componentData: {
        type: string;
        props?: Record<string, any>;
        style?: Record<string, any>;
        events?: Record<string, string>;
        children?: Array<any>;
      },
      parentType: string | null,
      path: string[]
    ): CanvasComponent | null => {
      const { type, props, style, events, children } = componentData;
      const currentPath = [...path, type];
      const pathStr = currentPath.join(' > ');

      // Get component definition (includes custom components)
      const definition = this.allAvailableComponents.find((c) => c.type === type);
      if (!definition) {
        errors.push(`"${type}" at path "${pathStr}": component type not found`);
        return null;
      }

      // Validate onlyRoot constraint
      if (definition.onlyRoot && parentType !== null) {
        errors.push(`"${type}" at path "${pathStr}": must be at root level, cannot be nested inside "${parentType}"`);
        return null;
      }

      // Validate requiredParent constraint
      if (definition.requiredParent && definition.requiredParent.length > 0 && parentType !== null) {
        if (!definition.requiredParent.includes(parentType)) {
          errors.push(`"${type}" at path "${pathStr}": requires parent of type [${definition.requiredParent.join(' | ')}] but found "${parentType}"`);
          return null;
        }
      } else if (definition.requiredParent && definition.requiredParent.length > 0 && parentType === null) {
        errors.push(`"${type}" at path "${pathStr}": requires parent of type [${definition.requiredParent.join(' | ')}] but is at root level`);
        return null;
      }

      // Validate parent accepts children
      if (parentType !== null) {
        const parentDefinition = this.allAvailableComponents.find((c) => c.type === parentType);
        if (parentDefinition && !parentDefinition.acceptsChildren) {
          errors.push(`"${type}" at path "${pathStr}": parent "${parentType}" does not accept children`);
          return null;
        }
      }

      // Create the component
      const randomId = Math.random().toString(36).substr(2, 9);
      
      const newComponent: CanvasComponent = {
        id: `${type}-${randomId}`,
        name: type,
        type,
        props: {
          ...definition.defaultProps,
          ...props,
          ...(style ? { style: { ...definition.defaultProps?.style, ...style } } : {}),
        },
        children: [],
        parentId: undefined, // Will be set by parent
        events: events || {},
      };

      totalCount++;

      // Recursively build children with validation
      if (children && Array.isArray(children)) {
        // Check if this component accepts children
        if (!definition.acceptsChildren && children.length > 0) {
          errors.push(`"${type}" at path "${pathStr}": does not accept children but ${children.length} children provided`);
          // Still continue to check children for other errors
        }
        
        for (const childData of children) {
          const childComponent = buildComponent(childData, type, currentPath);
          if (childComponent) {
            childComponent.parentId = newComponent.id;
            newComponent.children.push(childComponent);
          }
        }
      }

      return newComponent;
    };

    // Build all top-level components
    const newComponents: CanvasComponent[] = [];
    for (const componentData of components) {
      const component = buildComponent(componentData, null, []);
      if (component) {
        newComponents.push(component);
      }
    }

    // If there are validation errors, don't apply changes
    if (errors.length > 0) {
      // Restore from undo history since we saved it
      this.undo();
      const uniqueErrors = [...new Set(errors)];
      return {
        success: false,
        error: `Component tree validation failed: ${uniqueErrors.join('; ')}`,
        componentCount: 0,
      };
    }

    // Replace the entire component tree
    this.activeScreen.components = newComponents;
    this.activeScreen.updatedAt = Date.now();

    return { success: true, componentCount: totalCount };
  }

  findComponentById(id: string, components: CanvasComponent[] = this.canvasComponents): CanvasComponent | null {
    for (const component of components) {
      if (component.id === id) return component;
      if (component.children.length > 0) {
        const found = this.findComponentById(id, component.children);
        if (found) return found;
      }
    }
    return null;
  }

  updateComponentProps(id: string, props: Record<string, any>, saveUndo: boolean = true) {
    const component = this.findComponentById(id);
    if (component && this.activeScreen) {
      // Save state for undo (can be disabled for rapid updates like typing)
      if (saveUndo) {
        this.saveToUndoHistory();
      }
      component.props = { ...component.props, ...props };
      this.activeScreen.updatedAt = Date.now();
    }
  }

  updateComponentEvents(id: string, events: Record<string, string>) {
    const component = this.findComponentById(id);
    if (component && this.activeScreen) {
      // Save state for undo
      this.saveToUndoHistory();
      component.events = events;
      this.activeScreen.updatedAt = Date.now();
    }
  }

  updateScreenLifecycleEvents(screenId: string, events: Record<string, string>) {
    const screen = this.screens.find(s => s.id === screenId);
    if (screen) {
      screen.lifecycleEvents = events;
      screen.updatedAt = Date.now();
    }
  }

  updateComponentName(id: string, name: string) {
    const component = this.findComponentById(id);
    if (component && this.activeScreen) {
      // Save state for undo
      this.saveToUndoHistory();
      component.name = name;
      this.activeScreen.updatedAt = Date.now();
    }
  }

  updateComponentResponsive(id: string, breakpoint: Breakpoint, config: ResponsiveStyles) {
    const component = this.findComponentById(id);
    if (component && this.activeScreen) {
      if (!component.responsive) {
        component.responsive = {};
      }
      component.responsive[breakpoint] = {
        ...component.responsive[breakpoint],
        ...config,
      };
      this.activeScreen.updatedAt = Date.now();
    }
  }

  toggleCollapse(id: string) {
    const component = this.findComponentById(id);
    if (component && this.activeScreen) {
      component.isCollapsed = !component.isCollapsed;
      this.activeScreen.updatedAt = Date.now();
    }
  }

  duplicateComponent(id: string) {
    if (!this.activeScreen) return;
    
    // Save state for undo
    this.saveToUndoHistory();

    const component = this.findComponentById(id);
    if (!component) return;

    // Deep clone the component and all its children
    const cloneComponent = (original: CanvasComponent): CanvasComponent => {
      const randomId = Math.random().toString(36).substr(2, 9);
      return {
        ...original,
        id: `${original.type}-${randomId}`,
        name: `${original.name} Copy`,
        children: original.children.map(child => cloneComponent(child)),
        isCollapsed: false, // Reset collapse state for duplicates
      };
    };

    const duplicated = cloneComponent(component);

    // Find parent and insert after the original component
    const findParentAndInsert = (components: CanvasComponent[], parentId?: string): boolean => {
      const index = components.findIndex(c => c.id === id);
      if (index !== -1) {
        duplicated.parentId = parentId;
        components.splice(index + 1, 0, duplicated);
        return true;
      }

      for (const comp of components) {
        if (findParentAndInsert(comp.children, comp.id)) {
          return true;
        }
      }
      return false;
    };

    findParentAndInsert(this.activeScreen.components);
    this.activeScreen.updatedAt = Date.now();
    
    // Select the duplicated component
    this.selectedComponentId = duplicated.id;
    
    return duplicated.id;
  }

  removeComponent(id: string) {
    if (!this.activeScreen) return;
    
    // Save state for undo
    this.saveToUndoHistory();
    
    const removeFromArray = (components: CanvasComponent[]): boolean => {
      const index = components.findIndex((c) => c.id === id);
      if (index !== -1) {
        components.splice(index, 1);
        return true;
      }
      for (const component of components) {
        if (removeFromArray(component.children)) {
          return true;
        }
      }
      return false;
    };

    removeFromArray(this.activeScreen.components);
    if (this.selectedComponentId === id) {
      this.selectedComponentId = null;
    }
    this.activeScreen.updatedAt = Date.now();
  }

  selectComponent(id: string | null) {
    this.selectedComponentId = id;
  }

  loadPlatform(): Platform {
    try {
      const saved = localStorage.getItem('selectedPlatform');
      return (saved as Platform) || 'iphone16';
    } catch {
      return 'iphone16';
    }
  }

  setPlatform(platform: Platform) {
    this.platform = platform;
    try {
      localStorage.setItem('selectedPlatform', platform);
    } catch (error) {
      console.error('Failed to save platform:', error);
    }
  }

  setZoom(zoom: number | 'fit') {
    this.zoom = zoom;
  }

  setAppUrl(url: string) {
    this.appUrl = url;
  }

  /**
   * Configure editor service with app ID and fetch packages
   * Called after app is loaded and deployed
   */
  configureEditorService() {
    if (!this.currentAppId) return;
    
    // Set app ID on editor service for all subsequent calls
    editorApiService.setAppId(this.currentAppId);
    
    // Fetch installed packages now that editor is configured
    this.fetchInstalledPackages();
  }

  async fetchInstalledPackages() {
    if (!this.appUrl || !this.currentAppId) return;
    
    try {
      const packages = await editorApiService.getInstalledPackages();
      runInAction(() => {
        this.installedPackages = packages;
      });
    } catch (error) {
      console.error('Failed to fetch installed packages:', error);
    }
  }

  toggleOrientation() {
    this.orientation = this.orientation === 'portrait' ? 'landscape' : 'portrait';
  }

  getCurrentBreakpoint(): Breakpoint {
    // Get the device config to check category
    const device = getDevice(this.platform);
    const isMobile = device.category === 'iPhone' || device.category === 'Android';
    const isTablet = device.category === 'iPad';
    
    if (isMobile) {
      return this.orientation === 'portrait' ? 'mobile-portrait' : 'mobile-landscape';
    } else if (isTablet) {
      return this.orientation === 'portrait' ? 'tablet-portrait' : 'tablet-landscape';
    }
    
    // Default to mobile-portrait
    return 'mobile-portrait';
  }

  clearCanvas() {
    if (!this.activeScreen) return;
    this.activeScreen.components = [];
    this.selectedComponentId = null;
    this.activeScreen.updatedAt = Date.now();
  }

  updateRootViewStyle(style: Record<string, any>) {
    if (!this.activeScreen) return;
    this.activeScreen.rootViewStyle = style;
    this.activeScreen.updatedAt = Date.now();
  }

  getRootViewStyle(): Record<string, any> {
    return this.activeScreen?.rootViewStyle || {
      flex: 1,
    };
  }

  // Screen management
  async createScreen(name?: string, route?: string) {
    if (!this.currentAppId) throw new Error('No app selected');
    
    const screenNumber = this.screens.length + 1;
    const defaultName = `Screen${screenNumber}`;
    const screenName = name || defaultName;
    
    // Validate screen name
    const validation = validateScreenName(screenName);
    if (!validation.valid) {
      throw new Error(validation.error);
    }
    
    // Check for duplicate screen name
    const duplicateName = this.screens.find(s => s.name.toLowerCase() === screenName.toLowerCase());
    if (duplicateName) {
      throw new Error(`Screen name "${screenName}" already exists`);
    }
    
    const defaultRoute = this.screens.length === 0 ? '/home' : `/screen${screenNumber}`;
    const screenRoute = route || defaultRoute;
    
    // Validate route uniqueness
    const duplicateRoute = this.screens.find(s => s.route === screenRoute);
    if (duplicateRoute) {
      throw new Error(`Route "${screenRoute}" already exists on screen "${duplicateRoute.name}"`);
    }
    
    const newScreen = {
      name: screenName,
      route: screenRoute,
      components: [],
      rootViewStyle: {
        flex: 1
      },
    };

    try {
      const screen = await parseService.createScreen(this.currentAppId, newScreen);
      // Map the returned screen to match the format used in loadScreens
      const mappedScreen = {
        ...screen,
        createdAt: new Date(screen.createdAt).getTime(),
        updatedAt: new Date(screen.updatedAt).getTime(),
      };
      
      // Add screen to list first (needed for sync)
      runInAction(() => {
        this.screens.push(mappedScreen);
      });
      
      // Sync to editor BEFORE setting active screen
      // This ensures the route exists when iframe navigates
      if (this.appUrl && this.currentAppId) {
        await this.syncScreenToEditor(mappedScreen.id, true);
        await this.syncRouterToEditor();
        
        // Wait for HMR to process the new files before navigating
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
      
      // NOW set active screen after sync is complete
      runInAction(() => {
        this.activeScreenId = mappedScreen.id;
        this.saveActiveScreenId(mappedScreen.id);
      });
      
      return mappedScreen.id;
    } catch (error) {
      console.error('Failed to create screen:', error);
      throw error;
    }
  }

  async deleteScreen(id: string) {
    if (!this.currentAppId || !appStore.canEdit) return;
    
    const index = this.screens.findIndex(s => s.id === id);
    if (index === -1) return;
    
    const screen = this.screens[index];
    const screenName = screen.name.replace(/\s+/g, '');
    // Capitalize first letter for file name
    const screenFileName = screenName.charAt(0).toUpperCase() + screenName.slice(1);
    
    try {
      await parseService.deleteScreen(this.currentAppId, id);
      runInAction(() => {
        this.screens.splice(index, 1);
      });
      
      // Delete screen file from editor
      if (this.appUrl && this.currentAppId) {
        try {
          await editorApiService.deleteFile(`src/screens/${screenFileName}Screen.tsx`);
        } catch (error) {
          // Ignore file deletion errors
        }
        
        // Sync router to remove the deleted screen
        await this.syncRouterToEditor();
      }
      
      // Select another screen if the deleted one was active
      if (this.activeScreenId === id) {
        if (this.screens.length > 0) {
          const newActiveId = this.screens[Math.max(0, index - 1)].id;
          runInAction(() => {
            this.activeScreenId = newActiveId;
            this.saveActiveScreenId(newActiveId);
          });
        } else {
          // No screens left - clear active screen
          runInAction(() => {
            this.activeScreenId = null;
            this.saveActiveScreenId(null);
          });
        }
      }
    } catch (error) {
      console.error('Failed to delete screen:', error);
      throw error;
    }
  }

  async renameScreen(id: string, name: string) {
    if (!this.currentAppId || !appStore.canEdit) return;
    
    const screen = this.screens.find(s => s.id === id);
    if (!screen) return;

    try {
      await parseService.updateScreen(this.currentAppId, id, { name });
      runInAction(() => {
        screen.name = name;
        screen.updatedAt = Date.now();
      });
    } catch (error) {
      console.error('Failed to rename screen:', error);
      throw error;
    }
  }

  async updateScreen(id: string, updates: { name?: string; route?: string; stores?: string[] }) {
    if (!this.currentAppId || !appStore.canEdit) return;

    const screen = this.screens.find(s => s.id === id);
    if (!screen) return;

    // Validate name if it's being updated
    if (updates.name !== undefined) {
      const validation = validateScreenName(updates.name);
      if (!validation.valid) {
        throw new Error(validation.error);
      }
      
      // Check for duplicate screen name (excluding current screen)
      const duplicateName = this.screens.find(
        s => s.id !== id && s.name.toLowerCase() === updates.name!.toLowerCase()
      );
      if (duplicateName) {
        throw new Error(`Screen name "${updates.name}" already exists`);
      }
    }

    // Validate route if it's being updated
    if (updates.route !== undefined) {
      // Check for duplicate routes (excluding current screen)
      const duplicateRoute = this.screens.find(
        s => s.id !== id && s.route === updates.route
      );
      if (duplicateRoute) {
        throw new Error(`Route already used by "${duplicateRoute.name}"`);
      }
    }

    try {
      // If name is changing, we need to delete the old file and create new one
      const oldScreenName = screen.name.replace(/\s+/g, '');
      const oldScreenFileName = oldScreenName.charAt(0).toUpperCase() + oldScreenName.slice(1);
      const newScreenName = updates.name ? updates.name.replace(/\s+/g, '') : oldScreenName;
      const newScreenFileName = newScreenName.charAt(0).toUpperCase() + newScreenName.slice(1);
      
      await parseService.updateScreen(this.currentAppId, id, updates);
      runInAction(() => {
        if (updates.name !== undefined) screen.name = updates.name;
        if (updates.route !== undefined) screen.route = updates.route;
        if (updates.stores !== undefined) screen.stores = updates.stores;
        screen.updatedAt = Date.now();
      });
      
      // If name, route, or stores changed, sync to editor
      if (updates.name !== undefined || updates.route !== undefined || updates.stores !== undefined) {
        // If name changed, delete old file and create new one
        if (updates.name !== undefined && oldScreenFileName !== newScreenFileName && this.appUrl && this.currentAppId) {
          try {
            // Delete old screen file
            await editorApiService.deleteFile(`src/screens/${oldScreenFileName}Screen.tsx`);
          } catch (error) {
            // Ignore file deletion errors
          }
          
          // Create new screen file with new name
          await this.syncScreenToEditor(id, true);
        }
        
        // Always sync router when name or route changes
        await this.syncRouterToEditor();
      }
    } catch (error) {
      console.error('Failed to update screen:', error);
      throw error;
    }
  }

  async duplicateScreen(id: string) {
    if (!this.currentAppId || !appStore.canEdit) return;
    
    const screen = this.screens.find(s => s.id === id);
    if (!screen) return;

    // Generate unique name for duplicated screen
    // Find a unique name by appending a number
    let duplicateNumber = 1;
    let newName = `${screen.name} Copy`;
    while (this.screens.find(s => s.name === newName)) {
      duplicateNumber++;
      newName = `${screen.name} Copy ${duplicateNumber}`;
    }

    // Generate unique route for duplicated screen
    let newRoute = `${screen.route}-copy`;
    while (this.screens.find(s => s.route === newRoute)) {
      duplicateNumber++;
      newRoute = `${screen.route}-copy${duplicateNumber}`;
    }

    const duplicatedScreen = {
      name: newName,
      route: newRoute,
      components: JSON.parse(JSON.stringify(screen.components)), // Deep clone
      rootViewStyle: screen.rootViewStyle,
    };

    try {
      const screen = await parseService.createScreen(this.currentAppId, duplicatedScreen);
      // Map the returned screen to match the format used in loadScreens
      const mappedScreen = {
        ...screen,
        createdAt: new Date(screen.createdAt).getTime(),
        updatedAt: new Date(screen.updatedAt).getTime(),
      };
      
      // Add screen to list first (needed for sync)
      runInAction(() => {
        this.screens.push(mappedScreen);
      });
      
      // Sync to editor BEFORE setting active screen
      // This ensures the route exists when iframe navigates
      if (this.appUrl && this.currentAppId) {
        await this.syncScreenToEditor(mappedScreen.id, true);
        await this.syncRouterToEditor();
        
        // Wait for HMR to process the new files before navigating
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
      
      // NOW set active screen after sync is complete
      runInAction(() => {
        this.activeScreenId = mappedScreen.id;
        this.saveActiveScreenId(mappedScreen.id);
      });
      
      return mappedScreen.id;
    } catch (error) {
      console.error('Failed to duplicate screen:', error);
      throw error;
    }
  }

  setActiveScreen(id: string) {
    if (this.screens.find(s => s.id === id)) {
      this.activeScreenId = id;
      this.selectedComponentId = null;
      this.saveActiveScreenId(id);
    }
  }

  /**
   * Set the current app ID (used when not loading screens, e.g., custom components page)
   */
  setCurrentAppId(appId: string) {
    this.currentAppId = appId;
  }

  async loadScreens(appId: string) {
    if (!appId) return;
    
    // Prevent duplicate loads (handles React StrictMode double-invocation)
    if (this.currentAppId === appId && this.isLoading) {
      return;
    }
    
    runInAction(() => {
      this.currentAppId = appId;
      this.isLoading = true;
    });

    try {
      const screens = await parseService.getScreens(appId);
      runInAction(() => {
        this.screens = screens.map((s: any) => ({
          ...s,
          createdAt: new Date(s.createdAt).getTime(),
          updatedAt: new Date(s.updatedAt).getTime(),
        }));

        if (this.screens.length > 0 && !this.activeScreenId) {
          // Try to restore the last active screen
          const savedActiveScreenId = this.loadActiveScreenId();
          if (savedActiveScreenId && this.screens.find(s => s.id === savedActiveScreenId)) {
            this.activeScreenId = savedActiveScreenId;
          } else {
            // Fallback to first screen
            this.activeScreenId = this.screens[0].id;
            this.saveActiveScreenId(this.screens[0].id);
          }
        } else if (this.screens.length === 0) {
          // No screens - clear active screen
          this.activeScreenId = null;
        }
      });
    } catch (error) {
      console.error('Failed to load screens:', error);
      throw error;
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  }

  async saveCurrentScreen() {
    if (!this.currentAppId || !this.activeScreen || !appStore.canEdit) return;

    await parseService.updateScreen(this.currentAppId, this.activeScreen.id, {
      components: this.activeScreen.components,
      rootViewStyle: this.activeScreen.rootViewStyle,
      lifecycleEvents: this.activeScreen.lifecycleEvents,
    });
    // Don't update updatedAt here to avoid triggering auto-save loop
    
    // Sync to editor API
    this.syncScreenToEditor(this.activeScreen.id);
  }


  moveScreen(fromIndex: number, toIndex: number) {
    if (fromIndex < 0 || fromIndex >= this.screens.length) return;
    if (toIndex < 0 || toIndex >= this.screens.length) return;
    
    const [screen] = this.screens.splice(fromIndex, 1);
    this.screens.splice(toIndex, 0, screen);
  }

  // Check if a component is a descendant of another component
  isDescendantOf(componentId: string, potentialAncestorId: string): boolean {
    const component = this.findComponentById(potentialAncestorId);
    if (!component) return false;
    
    const checkChildren = (children: CanvasComponent[]): boolean => {
      for (const child of children) {
        if (child.id === componentId) return true;
        if (child.children.length > 0 && checkChildren(child.children)) return true;
      }
      return false;
    };
    
    return checkChildren(component.children);
  }

  // Reorder a component to a new position, optionally changing its parent
  reorderComponent(componentId: string, targetParentId: string | null | undefined, insertIndex: number) {
    if (!this.activeScreen) return;
    
    // Save state for undo
    this.saveToUndoHistory();

    // Can't drop component onto itself
    if (componentId === targetParentId) return;

    // Prevent circular nesting (dropping parent into its own descendant)
    if (targetParentId && this.isDescendantOf(targetParentId, componentId)) {
      return;
    }

    // Find the component to move
    const component = this.findComponentById(componentId);
    if (!component) return;

    // If target parent is specified, check if it accepts children
    if (targetParentId) {
      const targetParent = this.findComponentById(targetParentId);
      if (!targetParent) return;
      
      const parentDefinition = this.availableComponents.find(c => c.type === targetParent.type);
      if (!parentDefinition?.acceptsChildren) return;
    }

    // Remove component from its current position
    const removeFromArray = (components: CanvasComponent[]): CanvasComponent | null => {
      const index = components.findIndex((c) => c.id === componentId);
      if (index !== -1) {
        const [removed] = components.splice(index, 1);
        return removed;
      }
      for (const comp of components) {
        const found = removeFromArray(comp.children);
        if (found) return found;
      }
      return null;
    };

    const removedComponent = removeFromArray(this.activeScreen.components);
    if (!removedComponent) return;

    // Update parent reference
    removedComponent.parentId = targetParentId || undefined;

    // Insert at new position
    if (targetParentId) {
      const targetParent = this.findComponentById(targetParentId);
      if (targetParent) {
        targetParent.children.splice(insertIndex, 0, removedComponent);
      }
    } else {
      this.activeScreen.components.splice(insertIndex, 0, removedComponent);
    }

    this.activeScreen.updatedAt = Date.now();
  }

  // Helper methods for localStorage
  private saveActiveScreenId(id: string | null) {
    if (this.currentAppId) {
      if (id) {
        localStorage.setItem(`activeScreenId_${this.currentAppId}`, id);
      } else {
        localStorage.removeItem(`activeScreenId_${this.currentAppId}`);
      }
    }
  }

  private loadActiveScreenId(): string | null {
    if (this.currentAppId) {
      return localStorage.getItem(`activeScreenId_${this.currentAppId}`);
    }
    return null;
  }

  // Custom Components management
  async loadCustomComponents(appId?: string) {
    const targetAppId = appId || this.currentAppId;
    if (!targetAppId) return;
    try {
      const components = await parseService.getCustomComponents(targetAppId);
      runInAction(() => {
        this.customComponents = components.map((c: any) => ({
          _id: c.id,
          name: c.name,
          draftCode: c.draftCode || '',
          publishedCode: c.publishedCode || null,
          properties: c.properties || [],
          acceptsChildren: c.acceptsChildren || false,
        }));
      });
    } catch (error) {
      console.error('Failed to load custom components:', error);
      throw error;
    }
  }

  async createCodeBasedCustomComponent(data: {
    name: string;
    draftCode: string;
    properties: CustomComponentProperty[];
    acceptsChildren: boolean;
  }) {
    if (!this.currentAppId) throw new Error('No app selected');

    // Validate PascalCase name
    const validation = validateComponentName(data.name);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Check for duplicate name
    const existingComponent = this.customComponents.find(
      c => c.name.toLowerCase() === data.name.toLowerCase()
    );
    if (existingComponent) {
      throw new Error(`A component with name "${data.name}" already exists`);
    }

    try {
      const customComponent = await parseService.createCustomComponent(this.currentAppId, {
        name: data.name,
        draftCode: data.draftCode,
        properties: data.properties,
        acceptsChildren: data.acceptsChildren,
      });

      runInAction(() => {
        this.customComponents.push({
          _id: customComponent.id,
          name: data.name,
          draftCode: data.draftCode,
          publishedCode: null, // Not published yet
          properties: data.properties,
          acceptsChildren: data.acceptsChildren,
        });
      });

      return customComponent;
    } catch (error) {
      console.error('Failed to create custom component:', error);
      throw error;
    }
  }

  async updateCustomComponent(componentId: string, data: {
    name: string;
    draftCode: string;
    properties?: CustomComponentProperty[];
    acceptsChildren?: boolean;
  }) {
    if (!this.currentAppId) throw new Error('No app selected');

    // Get existing component
    const existing = this.customComponents.find((c) => c._id === componentId);
    if (!existing) throw new Error('Component not found');

    // Check for duplicate name (excluding current component)
    if (data.name !== existing.name) {
      const duplicateName = this.customComponents.find(
        c => c.name.toLowerCase() === data.name.toLowerCase() && c._id !== componentId
      );
      if (duplicateName) {
        throw new Error(`A component with name "${data.name}" already exists`);
      }
    }

    // Use provided values or keep existing ones
    const properties = data.properties ?? existing.properties ?? [];
    const acceptsChildren = data.acceptsChildren ?? existing.acceptsChildren ?? false;

    try {
      await parseService.updateCustomComponent(this.currentAppId, componentId, {
        name: data.name,
        draftCode: data.draftCode,
        properties,
        acceptsChildren,
      });

      runInAction(() => {
        const index = this.customComponents.findIndex((c) => c._id === componentId);
        if (index !== -1) {
          this.customComponents[index] = {
            ...existing,
            name: data.name,
            draftCode: data.draftCode,
            properties,
            acceptsChildren,
          };
        }
      });
    } catch (error) {
      console.error('Failed to update custom component:', error);
      throw error;
    }
  }

  async deleteCustomComponent(customComponentId: string) {
    if (!this.currentAppId) return;
    
    const component = this.customComponents.find((c) => c._id === customComponentId);
    if (!component) {
      throw new Error('Component not found');
    }

    // Check if component is used in any screen
    const componentType = `custom-${component.name}`;
    const usage = this.findComponentUsageInScreens(componentType);
    if (usage.length > 0) {
      const screenNames = usage.map(u => u.screenName).join(', ');
      throw new Error(`Cannot delete: component is used in screens: ${screenNames}`);
    }

    try {
      // Delete the file from template app
      try {
        await editorApiService.deleteFile(`src/components/${component.name}.tsx`);
      } catch (fileError) {
        console.warn('Failed to delete component file:', fileError);
      }

      await parseService.deleteCustomComponent(this.currentAppId, customComponentId);
      runInAction(() => {
        this.customComponents = this.customComponents.filter(
          (c) => c._id !== customComponentId
        );
      });
    } catch (error) {
      console.error('Failed to delete custom component:', error);
      throw error;
    }
  }

  // Helper to find where a component type is used across all screens
  private findComponentUsageInScreens(componentType: string): Array<{ screenName: string; componentId: string }> {
    const usage: Array<{ screenName: string; componentId: string }> = [];
    
    const findInComponents = (components: CanvasComponent[], screenName: string) => {
      for (const comp of components) {
        if (comp.type === componentType) {
          usage.push({ screenName, componentId: comp.id });
        }
        if (comp.children && comp.children.length > 0) {
          findInComponents(comp.children, screenName);
        }
      }
    };
    
    for (const screen of this.screens) {
      findInComponents(screen.components, screen.name);
    }
    
    return usage;
  }

  async publishCustomComponent(customComponentId: string) {
    if (!this.currentAppId) throw new Error('No app selected');

    const component = this.customComponents.find((c) => c._id === customComponentId);
    if (!component) throw new Error('Component not found');
    if (!component.draftCode) throw new Error('No draft code to publish');

    try {
      await parseService.publishCustomComponent(this.currentAppId, customComponentId);

      runInAction(() => {
        const index = this.customComponents.findIndex((c) => c._id === customComponentId);
        if (index !== -1) {
          this.customComponents[index].publishedCode = this.customComponents[index].draftCode;
        }
      });

      // Sync published code to editor files
      await this.syncCustomComponentToEditor(customComponentId);
    } catch (error) {
      console.error('Failed to publish custom component:', error);
      throw error;
    }
  }

  /**
   * Sync a custom component's published code to the editor files
   */
  async syncCustomComponentToEditor(componentId: string) {
    if (!this.appUrl || !this.currentAppId) return;

    const component = this.customComponents.find(c => c._id === componentId);
    if (!component || !component.publishedCode) {
      return;
    }

    try {
      // Write the published code to src/components/{ComponentName}.tsx
      const filePath = `src/components/${component.name}.tsx`;
      await editorApiService.createOrUpdateFile(filePath, component.publishedCode);
    } catch (error) {
      console.error(`Failed to sync custom component ${component.name}:`, error);
    }
  }

  /**
   * Sync all published custom components to the editor
   */
  async syncAllCustomComponentsToEditor() {
    if (!this.appUrl || !this.currentAppId) return;

    const publishedComponents = this.customComponents.filter(c => c.publishedCode);
    for (const component of publishedComponents) {
      await this.syncCustomComponentToEditor(component._id);
    }
  }

  get customComponentsCount(): number {
    return this.customComponents.length;
  }

  // Get a custom component by name (used when type is `custom-<name>`)
  getCustomComponentByName(name: string): CustomComponent | undefined {
    return this.customComponents.find((c) => c.name === name);
  }

  // Get a custom component by ID (for internal use)
  getCustomComponentById(id: string): CustomComponent | undefined {
    return this.customComponents.find((c) => c._id === id);
  }

  // Helper to get all available components including custom ones
  get allAvailableComponents(): ComponentDefinition[] {
    // Only include published custom components (those that can be used)
    const publishedCustomComponents = this.customComponents.filter(c => c.publishedCode);
    const customComponentDefs: ComponentDefinition[] = publishedCustomComponents.map(
      (custom) => ({
        id: `custom-${custom.name}`,
        type: `custom-${custom.name}`,
        displayName: custom.name,
        category: 'Custom' as const,
        defaultProps: this.getDefaultPropsForCustomComponent(custom),
        acceptsChildren: custom.acceptsChildren,
      })
    );

    return [...this.availableComponents, ...customComponentDefs];
  }

  // Get all custom components for display in palette (including unpublished)
  get allCustomComponentsForPalette(): Array<ComponentDefinition & { isPublished: boolean }> {
    return this.customComponents.map((custom) => ({
      id: `custom-${custom.name}`,
      type: `custom-${custom.name}`,
      displayName: custom.name,
      category: 'Custom' as const,
      defaultProps: this.getDefaultPropsForCustomComponent(custom),
      acceptsChildren: custom.acceptsChildren,
      isPublished: !!custom.publishedCode,
    }));
  }

  // Generate default props for a custom component based on its properties
  private getDefaultPropsForCustomComponent(component: CustomComponent): Record<string, any> {
    const defaults: Record<string, any> = {};
    for (const prop of component.properties) {
      switch (prop.type) {
        case 'string':
          defaults[prop.name] = '';
          break;
        case 'number':
          defaults[prop.name] = 0;
          break;
        case 'boolean':
          defaults[prop.name] = false;
          break;
        case 'array':
          defaults[prop.name] = [];
          break;
        case 'object':
        case 'style':
          defaults[prop.name] = {};
          break;
        // function props are handled as events, not default props
      }
    }
    return defaults;
  }

  // Data Stores management
  async loadDataStores(appId: string) {
    try {
      const dataStores = await parseService.getDataStores(appId);
      runInAction(() => {
        this.customDataStores = dataStores.map((s: any) => ({
          ...s,
          _id: s.id,
        }));
      });
    } catch (error) {
      console.error('Failed to load data stores:', error);
      throw error;
    }
  }

  async createDataStore(appId: string, name: string, description: string) {
    // Validate PascalCase name
    const validation = validateStoreName(name);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    try {
      const dataStore = await parseService.createDataStore(appId, { name, description });
      
      // Generate default MobX store code
      const defaultCode = `import { makeAutoObservable, runInAction } from 'mobx';

interface Item {
  id: string;
  name: string;
  // Add more fields as needed
}

class ${name} {
  items: Item[] = [];
  isLoading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  // Add a new item
  addItem(item: Item): void {
    this.items.push(item);
  }

  // Remove an item by id
  removeItem(id: string): void {
    this.items = this.items.filter(item => item.id !== id);
  }

  // Update an item
  updateItem(id: string, updates: Partial<Item>): void {
    const index = this.items.findIndex(item => item.id === id);
    if (index !== -1) {
      this.items[index] = { ...this.items[index], ...updates };
    }
  }

  // Clear all items
  clearItems(): void {
    this.items = [];
  }

  // Example async action
  async fetchItems(): Promise<void> {
    this.isLoading = true;
    this.error = null;
    try {
      // Replace with your actual API call
      // const response = await fetch('/api/items');
      // const data = await response.json();
      runInAction(() => {
        // this.items = data;
        this.isLoading = false;
      });
    } catch (error) {
      runInAction(() => {
        this.error = error instanceof Error ? error.message : 'Failed to fetch items';
        this.isLoading = false;
      });
    }
  }

  // Computed value example
  get itemCount(): number {
    return this.items.length;
  }
}

export const ${name.charAt(0).toLowerCase() + name.slice(1)} = new ${name}();
`;
      
      const mapped: DataStore = {
        _id: dataStore.id,
        appId,
        name: dataStore.name,
        description: dataStore.description,
        draftCode: defaultCode,
        publishedCode: null,
        typeMap: null,
        status: dataStore.status,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      
      // Save the default code to the backend
      await parseService.updateDataStore(appId, dataStore.id, { draftCode: defaultCode });
      
      runInAction(() => {
        this.customDataStores.push(mapped);
      });
      return mapped;
    } catch (error) {
      console.error('Failed to create data store:', error);
      throw error;
    }
  }

  async updateDataStore(appId: string, storeId: string, draftCode: string) {
    try {
      const result = await parseService.updateDataStore(appId, storeId, { draftCode });
      runInAction(() => {
        const index = this.customDataStores.findIndex((s) => s._id === storeId);
        if (index !== -1) {
          this.customDataStores[index] = {
            ...this.customDataStores[index],
            draftCode: result.draftCode,
          };
        }
      });
      return result;
    } catch (error) {
      console.error('Failed to update data store:', error);
      throw error;
    }
  }

  async publishDataStore(appId: string, storeId: string) {
    try {
      // Get the store to validate
      const store = this.customDataStores.find(s => s._id === storeId);
      if (!store) {
        throw new Error('Data store not found');
      }

      // Validate class name before publishing
      let code = store.draftCode;
      const storeName = store.name;

      // Check if code exists before publishing
      if (!code || code.trim() === '') {
        throw new Error(`Cannot publish data store "${storeName}" - no code has been written. Call update_data_store first to add the MobX store code.`);
      }

      // Auto-fix: Add export if missing
      const classRegex = /^(\s*)class\s+(\w+)/m;
      const classMatch = code.match(classRegex);
      
      if (classMatch && !code.includes(`export class ${storeName}`)) {
        // Replace "class StoreName" with "export class StoreName"
        code = code.replace(classRegex, `$1export class $2`);
      }

      // Validate class name matches store name
      const finalClassMatch = code.match(/(?:export\s+)?class\s+(\w+)/);
      if (finalClassMatch && finalClassMatch[1] !== storeName) {
        throw new Error(`Class name "${finalClassMatch[1]}" must match store name "${storeName}". Please rename the class to "${storeName}".`);
      }

      // If we auto-fixed the code, update the draft
      if (code !== store.draftCode) {
        await this.updateDataStore(appId, storeId, code);
      }

      const result = await parseService.publishDataStore(appId, storeId);
      runInAction(() => {
        const index = this.customDataStores.findIndex((s) => s._id === storeId);
        if (index !== -1) {
          this.customDataStores[index].status = result.dataStore.status;
          this.customDataStores[index].publishedCode = result.dataStore.publishedCode;
          this.customDataStores[index].typeMap = result.dataStore.typeMap;
        }
      });
      
      // Sync to editor
      await this.syncDataStoreToEditor(storeId);
      
      return this.customDataStores.find((s) => s._id === storeId);
    } catch (error) {
      console.error('Failed to publish data store:', error);
      throw error;
    }
  }

  async reviewDataStore(appId: string, storeId: string) {
    try {
      const data = await parseService.reviewDataStore(appId, storeId);
      return {
        originalCode: this.customDataStores.find((s) => s._id === storeId)?.draftCode || '',
        improvedCode: data.review.improvedCode,
        suggestions: data.review.suggestions,
      };
    } catch (error) {
      console.error('Failed to review data store:', error);
      throw error;
    }
  }

  async applyReview(appId: string, storeId: string, improvedCode: string) {
    try {
      const result = await parseService.applyReview(appId, storeId, { improvedCode });
      runInAction(() => {
        const index = this.customDataStores.findIndex((s) => s._id === storeId);
        if (index !== -1) {
          this.customDataStores[index].draftCode = result.dataStore.draftCode;
        }
      });
      return this.customDataStores.find((s) => s._id === storeId);
    } catch (error) {
      console.error('Failed to apply review:', error);
      throw error;
    }
  }

  async deleteDataStore(appId: string, storeId: string) {
    try {
      // Get store name before deleting for cleanup
      const store = this.customDataStores.find(s => s._id === storeId);
      const storeName = store?.name;
      
      // Delete from MongoDB
      await parseService.deleteDataStore(appId, storeId);
      
      runInAction(() => {
        this.customDataStores = this.customDataStores.filter((s) => s._id !== storeId);
      });
      
      // Clean up Editor API files if store was published
      if (storeName && store?.status === 'published' && this.appUrl && this.currentAppId) {
        try {
          // Delete the store file
          await editorApiService.deleteFile(`src/stores/${storeName}.ts`);
          
          // Regenerate stores infrastructure without this store
          await this.syncStoresInfrastructure();
        } catch (cleanupError) {
          console.error('Failed to clean up store files from editor:', cleanupError);
          // Don't throw - MongoDB deletion was successful
        }
      }
    } catch (error) {
      console.error('Failed to delete data store:', error);
      throw error;
    }
  }

  // Data store chat methods
  async fetchDataStoreChatHistory(appId: string, storeId: string) {
    try {
      const data = await parseService.getDataStoreChat(appId, storeId);
      return data.messages;
    } catch (error) {
      console.error('Failed to fetch data store chat history:', error);
      throw error;
    }
  }

  async sendDataStoreChatMessage(appId: string, storeId: string, content: string, currentCode: string) {
    try {
      const data = await parseService.sendDataStoreChatMessage(appId, storeId, { content, currentCode });
      return {
        userMessage: { role: 'user', content },
        assistantMessage: data.message,
        responseType: 'code',
        improvedCode: data.improvedCode,
        suggestions: [],
        usage: null,
      };
    } catch (error) {
      console.error('Failed to send data store chat message:', error);
      throw error;
    }
  }

  async clearDataStoreChatHistory(appId: string, storeId: string) {
    try {
      await parseService.clearDataStoreChat(appId, storeId);
    } catch (error) {
      console.error('Failed to clear data store chat history:', error);
      throw error;
    }
  }

  getDataStoreByName(name: string): DataStore | undefined {
    return this.customDataStores.find((s) => s.name === name);
  }

  get hasDataStores(): boolean {
    return this.customDataStores.length > 0;
  }

  /**
   * Find all references to a store across all screens
   * Returns which screens use the store and which components reference it
   */
  findStoreReferences(storeName: string): {
    screens: Array<{ screenId: string; screenName: string; components: Array<{ id: string; type: string; reference: string }> }>;
  } {
    const result: {
      screens: Array<{ screenId: string; screenName: string; components: Array<{ id: string; type: string; reference: string }> }>;
    } = { screens: [] };

    // Check each screen
    for (const screen of this.screens) {
      const screenResult = {
        screenId: screen.id,
        screenName: screen.name,
        components: [] as Array<{ id: string; type: string; reference: string }>,
      };

      // Check if screen has this store selected
      const hasStore = screen.stores?.includes(storeName);

      if (hasStore) {
        // Find all components that reference this store
        const findReferences = (components: CanvasComponent[]) => {
          for (const comp of components) {
            // Check arrayPath in Repeat components
            if (comp.type === 'Repeat' && comp.props.arrayPath) {
              const arrayPath = comp.props.arrayPath as string;
              if (arrayPath.startsWith(`${storeName}.`)) {
                screenResult.components.push({
                  id: comp.id,
                  type: comp.type,
                  reference: `arrayPath: ${arrayPath}`,
                });
              }
            }

            // Check all props for store bindings like {StoreName.property}
            for (const [key, value] of Object.entries(comp.props)) {
              if (typeof value === 'string') {
                // Check for {StoreName.property} pattern
                const bindingRegex = new RegExp(`\\{${storeName}\\.[^}]+\\}`, 'g');
                if (bindingRegex.test(value)) {
                  screenResult.components.push({
                    id: comp.id,
                    type: comp.type,
                    reference: `${key}: ${value}`,
                  });
                }
              }
            }

            // Check children recursively
            if (comp.children && comp.children.length > 0) {
              findReferences(comp.children);
            }
          }
        };

        findReferences(screen.components);
      }

      // Only add to results if screen uses the store
      if (hasStore) {
        result.screens.push(screenResult);
      }
    }

    return result;
  }

  /**
   * Remove all references to a store from all screens
   * Removes store from screen.stores and clears component references
   */
  removeStoreReferences(storeName: string): void {
    runInAction(() => {
      for (const screen of this.screens) {
        // Remove store from screen.stores
        if (screen.stores?.includes(storeName)) {
          screen.stores = screen.stores.filter(s => s !== storeName);
        }

        // Clean up component references
        const cleanupReferences = (components: CanvasComponent[]) => {
          for (const comp of components) {
            // Clear arrayPath in Repeat components
            if (comp.type === 'Repeat' && comp.props.arrayPath) {
              const arrayPath = comp.props.arrayPath as string;
              if (arrayPath.startsWith(`${storeName}.`)) {
                comp.props.arrayPath = '';
              }
            }

            // Clear all props with store bindings
            for (const [key, value] of Object.entries(comp.props)) {
              if (typeof value === 'string') {
                // Remove {StoreName.property} bindings
                const bindingRegex = new RegExp(`\\{${storeName}\\.[^}]+\\}`, 'g');
                if (bindingRegex.test(value)) {
                  // Replace binding with empty string
                  comp.props[key] = value.replace(bindingRegex, '');
                }
              }
            }

            // Process children recursively
            if (comp.children && comp.children.length > 0) {
              cleanupReferences(comp.children);
            }
          }
        };

        cleanupReferences(screen.components);
      }
    });
  }

  /**
   * Get available data stores and their properties for a component
   * Uses the screen's selected stores instead of parent DataProviders
   */
  getAvailableStoresForComponent(componentId: string): Array<{ storeName: string; properties: TypeMapProperty[] }> {
    const availableStores: Array<{ storeName: string; properties: TypeMapProperty[] }> = [];
    
    // Find the component
    const component = this.findComponentById(componentId);
    if (!component) {
      return availableStores;
    }

    // Get the active screen's selected stores
    if (!this.activeScreen || !this.activeScreen.stores || this.activeScreen.stores.length === 0) {
      return availableStores;
    }
    
    // For each selected store in the screen, get its properties from typeMap
    for (const storeName of this.activeScreen.stores) {
      // Handle theme store specially
      if (storeName === 'theme') {
        // Add theme properties from Material Design 3
        availableStores.push({
          storeName: 'theme',
          properties: [
            { name: 'colors', type: 'object', description: 'Theme colors object' },
            { name: 'colors.primary', type: 'string', description: 'Primary color' },
            { name: 'colors.onPrimary', type: 'string', description: 'Text on primary color' },
            { name: 'colors.primaryContainer', type: 'string', description: 'Primary container color' },
            { name: 'colors.onPrimaryContainer', type: 'string', description: 'Text on primary container' },
            { name: 'colors.secondary', type: 'string', description: 'Secondary color' },
            { name: 'colors.onSecondary', type: 'string', description: 'Text on secondary color' },
            { name: 'colors.secondaryContainer', type: 'string', description: 'Secondary container color' },
            { name: 'colors.onSecondaryContainer', type: 'string', description: 'Text on secondary container' },
            { name: 'colors.tertiary', type: 'string', description: 'Tertiary color' },
            { name: 'colors.onTertiary', type: 'string', description: 'Text on tertiary color' },
            { name: 'colors.tertiaryContainer', type: 'string', description: 'Tertiary container color' },
            { name: 'colors.onTertiaryContainer', type: 'string', description: 'Text on tertiary container' },
            { name: 'colors.error', type: 'string', description: 'Error color' },
            { name: 'colors.onError', type: 'string', description: 'Text on error color' },
            { name: 'colors.errorContainer', type: 'string', description: 'Error container color' },
            { name: 'colors.onErrorContainer', type: 'string', description: 'Text on error container' },
            { name: 'colors.background', type: 'string', description: 'Background color' },
            { name: 'colors.onBackground', type: 'string', description: 'Text on background' },
            { name: 'colors.surface', type: 'string', description: 'Surface color' },
            { name: 'colors.onSurface', type: 'string', description: 'Text on surface' },
            { name: 'colors.surfaceVariant', type: 'string', description: 'Surface variant color' },
            { name: 'colors.onSurfaceVariant', type: 'string', description: 'Text on surface variant' },
            { name: 'colors.outline', type: 'string', description: 'Outline color' },
            { name: 'colors.outlineVariant', type: 'string', description: 'Outline variant color' },
            { name: 'colors.shadow', type: 'string', description: 'Shadow color' },
            { name: 'colors.scrim', type: 'string', description: 'Scrim color' },
            { name: 'colors.inverseSurface', type: 'string', description: 'Inverse surface color' },
            { name: 'colors.inverseOnSurface', type: 'string', description: 'Text on inverse surface' },
            { name: 'colors.inversePrimary', type: 'string', description: 'Inverse primary color' },
            { name: 'colors.elevation', type: 'object', description: 'Elevation colors object' },
            { name: 'dark', type: 'boolean', description: 'Whether the theme is dark mode' },
            { name: 'mode', type: 'string', description: 'Theme mode (adaptive or exact)' },
            { name: 'roundness', type: 'number', description: 'Theme border radius' },
          ]
        });
        continue;
      }
      
      // Look up the custom store
      const store = this.getDataStoreByName(storeName);
      if (!store || !store.publishedCode || !store.typeMap) {
        continue;
      }
      
      // Use typeMap properties
      availableStores.push({ storeName, properties: store.typeMap.properties });
    }
    
    return availableStores;
  }

  /**
   * Get available boolean data stores and their properties for a component
   * (for use with checkboxes and other boolean inputs)
   */
  getAvailableBooleanStoresForComponent(componentId: string): Array<{ storeName: string; properties: TypeMapProperty[] }> {
    const availableStores: Array<{ storeName: string; properties: TypeMapProperty[] }> = [];
    
    // Find the component
    const component = this.findComponentById(componentId);
    if (!component) {
      return availableStores;
    }

    // Get the active screen's selected stores
    if (!this.activeScreen || !this.activeScreen.stores || this.activeScreen.stores.length === 0) {
      return availableStores;
    }
    
    // For each selected store in the screen, filter boolean properties from typeMap
    for (const storeName of this.activeScreen.stores) {
      // Look up the store
      const store = this.getDataStoreByName(storeName);
      if (!store || !store.publishedCode || !store.typeMap) {
        continue;
      }
      
      // Filter only boolean properties from typeMap
      const booleanProperties = store.typeMap.properties.filter(prop => prop.type === 'boolean');
      if (booleanProperties.length > 0) {
        availableStores.push({ storeName, properties: booleanProperties });
      }
    }
    
    return availableStores;
  }

  /**
   * Get available number stores for a component
   */
  getAvailableNumberStoresForComponent(componentId: string): Array<{ storeName: string; properties: TypeMapProperty[] }> {
    const availableStores: Array<{ storeName: string; properties: TypeMapProperty[] }> = [];
    
    // Find the component
    const component = this.findComponentById(componentId);
    if (!component) {
      return availableStores;
    }

    // Get the active screen's selected stores
    if (!this.activeScreen || !this.activeScreen.stores || this.activeScreen.stores.length === 0) {
      return availableStores;
    }
    
    // For each selected store in the screen, filter number properties from typeMap
    for (const storeName of this.activeScreen.stores) {
      // Look up the store
      const store = this.getDataStoreByName(storeName);
      if (!store || !store.publishedCode || !store.typeMap) {
        continue;
      }
      
      // Filter only number properties from typeMap
      const numberProperties = store.typeMap.properties.filter(prop => prop.type === 'number');
      if (numberProperties.length > 0) {
        availableStores.push({ storeName, properties: numberProperties });
      }
    }
    
    return availableStores;
  }

  /**
   * Get available array properties from screen's selected stores for a component
   */
  getAvailableArrayStoresForComponent(componentId: string): Array<{ storeName: string; properties: TypeMapProperty[] }> {
    const availableStores: Array<{ storeName: string; properties: TypeMapProperty[] }> = [];
    
    // Find the component
    const component = this.findComponentById(componentId);
    if (!component) {
      return availableStores;
    }

    // Get the active screen's selected stores
    if (!this.activeScreen || !this.activeScreen.stores || this.activeScreen.stores.length === 0) {
      return availableStores;
    }
    
    // For each selected store in the screen, filter array properties from typeMap
    for (const storeName of this.activeScreen.stores) {
      // Look up the store
      const store = this.getDataStoreByName(storeName);
      if (!store || !store.publishedCode || !store.typeMap) {
        continue;
      }
      
      // Filter properties that are arrays (type contains '[]' or 'Array')
      const arrayProperties = store.typeMap.properties.filter(prop => 
        prop.type.includes('[]') || prop.type.includes('Array')
      );
      if (arrayProperties.length > 0) {
        availableStores.push({ storeName, properties: arrayProperties });
      }
    }
    
    return availableStores;
  }

  /**
   * Find all parent DataProvider components by walking up the tree
   * (Currently unused but may be needed for future features)
   */
  // private findParentDataProviders(component: CanvasComponent): CanvasComponent[] {
  //   const dataProviders: CanvasComponent[] = [];
  //   let currentParentId = component.parentId;
    
  //   while (currentParentId) {
  //     const parent = this.findComponentById(currentParentId);
  //     if (!parent) break;
      
  //     // Check if this parent is a DataProvider
  //     if (parent.type === 'DataProvider') {
  //       dataProviders.push(parent);
  //     }
      
  //     // Move up to the next parent
  //     currentParentId = parent.parentId;
  //   }
    
  //   return dataProviders;
  // }

  /**
   * Find all parent Repeat components by walking up the tree
   */
  private findParentRepeats(component: CanvasComponent): CanvasComponent[] {
    const repeats: CanvasComponent[] = [];
    let currentParentId = component.parentId;

    while (currentParentId) {
      const parent = this.findComponentById(currentParentId);
      if (!parent) break;

      if (parent.type === 'Repeat') {
        repeats.push(parent);
      }

      currentParentId = parent.parentId;
    }

    return repeats;
  }

  /**
   * Get available repeat context variables for a component
   * Returns properties like {item}, {item.name}, {index} when inside a Repeat
   */
  getAvailableRepeatContextForComponent(componentId: string): Array<{ storeName: string; properties: TypeMapProperty[] }> {
    const repeatContexts: Array<{ storeName: string; properties: TypeMapProperty[] }> = [];
    
    // Find the component
    const component = this.findComponentById(componentId);
    if (!component) {
      return repeatContexts;
    }

    // Walk up the tree to find parent Repeat components
    const parentRepeats = this.findParentRepeats(component);
    
    // For each Repeat, get its context variables
    for (const repeat of parentRepeats) {
      const arrayPath = repeat.props.arrayPath;
      const itemName = repeat.props.itemName || 'item';
      
      if (!arrayPath) continue;
      
      const properties: TypeMapProperty[] = [];
      
      // Always add index
      properties.push({ name: 'index', type: 'number' });
      
      // Try to parse the array structure to get item properties
      try {
        // Split arrayPath into storeName and propertyName (e.g., "Test.todos" -> ["Test", "todos"])
        const [storeName, ...propertyParts] = arrayPath.split('.');
        const propertyName = propertyParts.join('.');
        
        if (!storeName || !propertyName) continue;
        
        // Check if the store is available in the current screen
        if (!this.activeScreen?.stores?.includes(storeName)) {
          continue;
        }
        
        // Get the store definition
        const store = this.getDataStoreByName(storeName);
        if (!store || !store.publishedCode || !store.typeMap) continue;
        
        // Get the array property from typeMap
        const arrayProperty = store.typeMap.properties.find(p => p.name === propertyName);
        if (arrayProperty && arrayProperty.type) {
          // Parse the array type to extract item properties
          const itemProperties = this.parseArrayItemType(arrayProperty.type, store.typeMap.typeDefinitions);
          
          // Add item properties with itemName prefix
          for (const itemProp of itemProperties) {
            properties.push({
              name: `${itemName}.${itemProp.name}`,
              type: itemProp.type,
              optional: itemProp.optional,
            });
          }
        }
      } catch (error) {
        // Ignore parsing errors
      }
      
      // Use arrayPath with "[]" suffix as storeName for display
      repeatContexts.push({ storeName: `${arrayPath}[]`, properties });
    }
    
    return repeatContexts;
  }

  /**
   * Parse array type to extract item properties
   * Supports: Array<{id: string; name: string}>, {id: string; name: string}[], Todo[], Array<Todo>, etc.
   */
  private parseArrayItemType(arrayType: string, typeDefinitions?: Record<string, string>): TypeMapProperty[] {
    const properties: TypeMapProperty[] = [];
    
    try {
      // First, try to extract the item type name from the array
      // Match: Array<Todo>, Todo[], Array<{...}>, {...}[]
      let itemType = arrayType;
      
      // Remove Array< > wrapper if present
      const arrayWrapperMatch = arrayType.match(/^Array<(.+)>$/);
      if (arrayWrapperMatch) {
        itemType = arrayWrapperMatch[1].trim();
      }
      
      // Remove [] suffix if present
      if (itemType.endsWith('[]')) {
        itemType = itemType.slice(0, -2).trim();
      }
      
      // Check if itemType is a reference to an interface/type in typeDefinitions
      if (typeDefinitions && typeDefinitions[itemType]) {
        const typeDefinition = typeDefinitions[itemType];
        
        // Parse interface or type definition to extract properties
        const interfaceProperties = this.parseInterfaceDefinition(typeDefinition);
        if (interfaceProperties.length > 0) {
          return interfaceProperties;
        }
      }
      
      // If not a reference, check if it's an inline object type
      // Match inline object: {id: string; name: string}
      const objectMatch = itemType.match(/^\{([^}]+)\}$/);
      
      if (objectMatch) {
        const objectContent = objectMatch[1];
        
        // Split by semicolon to get individual properties
        const propStrings = objectContent.split(';').map(s => s.trim()).filter(s => s.length > 0);
        
        for (const propString of propStrings) {
          // Parse "name: type" or "name?: type"
          const propMatch = propString.match(/^(\w+)(\??):\s*(.+)$/);
          if (propMatch) {
            const [, name, optional, type] = propMatch;
            properties.push({
              name,
              type: type.trim(),
              optional: optional === '?',
            });
          }
        }
      }
    } catch (error) {
      // Ignore parsing errors
    }
    
    return properties;
  }

  /**
   * Parse interface or type definition to extract properties
   * Supports: interface Todo { id: string; name: string; }
   *           type Todo = { id: string; name: string; }
   */
  private parseInterfaceDefinition(typeDefinition: string): TypeMapProperty[] {
    const properties: TypeMapProperty[] = [];
    
    try {
      // Extract the body between { and }
      const bodyMatch = typeDefinition.match(/\{([^}]+)\}/s);
      if (!bodyMatch) {
        return properties;
      }
      
      const body = bodyMatch[1];
      
      // Split by semicolon or newline to get individual properties
      const propStrings = body
        .split(/[;\n]/)
        .map(s => s.trim())
        .filter(s => s.length > 0);
      
      for (const propString of propStrings) {
        // Parse "name: type" or "name?: type"
        // Support types with spaces, generics, etc.
        const propMatch = propString.match(/^(\w+)(\??):\s*(.+)$/);
        if (propMatch) {
          const [, name, optional, type] = propMatch;
          properties.push({
            name,
            type: type.trim(),
            optional: optional === '?',
          });
        }
      }
    } catch (error) {
      // Ignore parsing errors
    }
    
    return properties;
  }

  /**
   * Get available methods from data stores for event binding
   * Uses the screen's selected stores instead of parent DataProviders
   */
  getAvailableMethodsForComponent(componentId: string): Array<{ storeName: string; methods: TypeMapMethod[] }> {
    const availableMethods: Array<{ storeName: string; methods: TypeMapMethod[] }> = [];
    
    // For screen-level events (lifecycle), componentId is "__root_view__"
    // We don't need to find the component, just check if we have an active screen
    const isScreenLevel = componentId === ROOT_VIEW_ID;
    
    if (!isScreenLevel) {
      // Find the component for component-level events
      const component = this.findComponentById(componentId);
      if (!component) {
        return availableMethods;
      }
    }

    // Get the active screen's selected stores
    if (!this.activeScreen || !this.activeScreen.stores || this.activeScreen.stores.length === 0) {
      return availableMethods;
    }
    
    // For each selected store in the screen, get its methods from typeMap
    for (const storeName of this.activeScreen.stores) {
      // Skip theme store as it doesn't have methods
      if (storeName === 'theme') {
        continue;
      }
      
      // Handle NavigationService as a built-in store
      if (storeName === 'NavigationService') {
        availableMethods.push({
          storeName: 'NavigationService',
          methods: [
            { name: 'navigate', parameters: [{ name: 'screenName', type: 'string', optional: false }, { name: 'params', type: 'object', optional: true }], returnType: 'void' },
            { name: 'goBack', parameters: [], returnType: 'void' },
            { name: 'reset', parameters: [{ name: 'screenName', type: 'string', optional: false }, { name: 'params', type: 'object', optional: true }], returnType: 'void' },
            { name: 'replace', parameters: [{ name: 'screenName', type: 'string', optional: false }, { name: 'params', type: 'object', optional: true }], returnType: 'void' },
            { name: 'push', parameters: [{ name: 'screenName', type: 'string', optional: false }, { name: 'params', type: 'object', optional: true }], returnType: 'void' },
            { name: 'pop', parameters: [{ name: 'count', type: 'number', optional: true }], returnType: 'void' },
            { name: 'popToTop', parameters: [], returnType: 'void' },
          ],
        });
        continue;
      }
      
      // Look up the custom data store
      const store = this.getDataStoreByName(storeName);
      if (!store || !store.publishedCode || !store.typeMap) {
        continue;
      }
      
      // Use typeMap methods
      if (store.typeMap.methods.length > 0) {
        availableMethods.push({ storeName, methods: store.typeMap.methods });
      }
    }
    
    return availableMethods;
  }

  /**
   * Get route parameters from the active screen's route
   * Extracts parameters from route patterns like /profile/:userId/:postId
   * Returns them as bindable properties
   */
  getRouteParametersForScreen(): Array<{ storeName: string; properties: TypeMapProperty[] }> {
    if (!this.activeScreen) {
      return [];
    }

    const route = this.activeScreen.route;
    if (!route) {
      return [];
    }

    // Extract route parameters (e.g., :userId, :postId from /profile/:userId/:postId)
    const paramPattern = /:(\w+)/g;
    const params: TypeMapProperty[] = [];
    let match;

    while ((match = paramPattern.exec(route)) !== null) {
      const paramName = match[1];
      params.push({
        name: `route.params.${paramName}`,
        type: 'string | undefined',
        description: `Route parameter from ${route}`,
      });
    }

    if (params.length === 0) {
      return [];
    }

    return [{
      storeName: 'Navigation',
      properties: params,
    }];
  }

  // Editor API Sync Methods
  private syncTimeout: NodeJS.Timeout | null = null;

  /**
   * Sync a single screen to the editor (debounced)
   */
  async syncScreenToEditor(screenId: string, immediate: boolean = false) {
    if (!this.appUrl || !this.currentAppId) {
      return;
    }

    const screen = this.screens.find(s => s.id === screenId);
    if (!screen) {
      return;
    }

    const doSync = async () => {
      try {
        // Generate screen file code
        const screenName = screen.name.replace(/\s+/g, '');
        // Capitalize first letter for file name
        const screenFileName = screenName.charAt(0).toUpperCase() + screenName.slice(1);
        
        // Only pass published stores to CodeGenerator
        const publishedStores = this.customDataStores.filter(s => s.status === 'published');
        const code = CodeGenerator.generateScreenFile(screen, publishedStores, this.customComponents);
        const filePath = `src/screens/${screenFileName}Screen.tsx`;

        // Upload to editor
        await editorApiService.createOrUpdateFile(filePath, code);
      } catch (error) {
        console.error('Failed to sync screen:', error);
        throw error;
      }
    };

    // If immediate, sync right away. Otherwise, debounce for auto-save
    if (immediate) {
      await doSync();
    } else {
      // Debounce the sync for auto-save
      if (this.syncTimeout) {
        clearTimeout(this.syncTimeout);
      }

      this.syncTimeout = setTimeout(async () => {
        await doSync();
      }, 1000);
    }
  }

  /**
   * Sync the screens config file (src/navigation/screens.tsx) with all screens
   */
  async syncRouterToEditor() {
    if (!this.appUrl || !this.currentAppId) return;

    try {
      const code = CodeGenerator.generateRouterFile(this.screens);
      await editorApiService.createOrUpdateFile('src/navigation/screens.tsx', code);
    } catch (error) {
      console.error('Failed to sync router:', error);
    }
  }

  /**
   * Sync all screens to the editor (called on app load)
   */
  async syncAllScreensToEditor() {
    if (!this.appUrl || !this.currentAppId) {
      return;
    }

    if (this.screens.length === 0) {
      return;
    }

    try {
      
      // Sync theme files first
      await this.syncThemeToEditor();
      
      // Sync data stores
      await this.syncAllDataStoresToEditor();
      
      // Sync custom components
      await this.syncAllCustomComponentsToEditor();
      
      // Batch sync all screen files
      const publishedStores = this.customDataStores.filter(s => s.status === 'published');
      const files = [];
      
      for (const screen of this.screens) {
        const screenName = screen.name.replace(/\s+/g, '');
        const componentName = screenName.charAt(0).toUpperCase() + screenName.slice(1);
        const code = CodeGenerator.generateScreenFile(screen, publishedStores, this.customComponents);
        const filePath = `src/screens/${componentName}Screen.tsx`;
        
        files.push({ path: filePath, content: code });
      }
      
      // Add router file to batch
      const routerCode = CodeGenerator.generateRouterFile(this.screens);
      files.push({ path: 'src/navigation/screens.tsx', content: routerCode });
      
      // Batch upload all files
      if (files.length > 0) {
        await editorApiService.batchUpdateFiles(files);
      }
    } catch (error) {
      console.error('Failed to sync all screens:', error);
    }
  }

  /**
   * Sync theme files to the editor
   */
  async syncThemeToEditor() {
    if (!this.appUrl || !this.currentAppId) return;

    try {
      const { themeStore } = await import('./ThemeStore');
      const activeTheme = themeStore.activeTheme;
      
      // Get the appropriate theme (light or dark)
      const savedTheme = themeStore.themes.find(t => t.id === themeStore.activeThemeId);
      
      const files = [];
      
      if (savedTheme) {
        // Generate light theme file
        const lightCode = CodeGenerator.generateLightThemeFile(savedTheme.lightTheme);
        files.push({ path: 'src/themes/light.ts', content: lightCode });
        
        // Generate dark theme file
        const darkCode = CodeGenerator.generateDarkThemeFile(savedTheme.darkTheme);
        files.push({ path: 'src/themes/dark.ts', content: darkCode });
      } else {
        // Use default themes
        const lightCode = CodeGenerator.generateLightThemeFile(activeTheme);
        files.push({ path: 'src/themes/light.ts', content: lightCode });
        
        // For dark, we need to get the dark version
        const darkTheme = themeStore.themeMode === 'dark' ? activeTheme : themeStore.activeTheme;
        const darkCode = CodeGenerator.generateDarkThemeFile(darkTheme);
        files.push({ path: 'src/themes/dark.ts', content: darkCode });
      }
      
      // Generate index file
      const indexCode = CodeGenerator.generateThemesIndexFile();
      files.push({ path: 'src/themes/index.ts', content: indexCode });
      
      // Batch upload theme files
      await editorApiService.batchUpdateFiles(files);
    } catch (error) {
      console.error('Failed to sync theme:', error);
    }
  }

  /**
   * Sync a single data store to the editor
   */
  async syncDataStoreToEditor(storeId: string) {
    if (!this.appUrl || !this.currentAppId) return;
    
    const store = this.customDataStores.find(s => s._id === storeId);
    if (!store || store.status !== 'published') {
      return;
    }

    try {
      // Generate store file
      const code = CodeGenerator.generateDataStoreFile(store);
      await editorApiService.createOrUpdateFile(`src/stores/${store.name}.ts`, code);
      
      // Regenerate stores index and context
      await this.syncStoresInfrastructure();
    } catch (error) {
      console.error(`Failed to sync data store ${store.name}:`, error);
    }
  }

  /**
   * Sync all published data stores to the editor
   */
  async syncAllDataStoresToEditor() {
    if (!this.appUrl || !this.currentAppId) return;

    const publishedStores = this.customDataStores.filter(s => s.status === 'published');
    
    try {
      const files = [];
      
      // Add each store file
      for (const store of publishedStores) {
        const code = CodeGenerator.generateDataStoreFile(store);
        files.push({ path: `src/stores/${store.name}.ts`, content: code });
      }
      
      // Generate stores index
      const indexCode = CodeGenerator.generateStoresIndexFile(publishedStores);
      files.push({ path: 'src/stores/index.ts', content: indexCode });
      
      // Generate StoreContext
      const contextCode = CodeGenerator.generateStoreContextFile(publishedStores);
      files.push({ path: 'src/context/StoreContext.tsx', content: contextCode });
      
      // Batch upload all store files
      if (files.length > 0) {
        await editorApiService.batchUpdateFiles(files);
      }
    } catch (error) {
      console.error('Failed to sync data stores:', error);
    }
  }

  /**
   * Sync stores infrastructure (index.ts and StoreContext.tsx)
   */
  async syncStoresInfrastructure() {
    if (!this.appUrl || !this.currentAppId) return;

    try {
      // Only use published stores for infrastructure
      const publishedStores = this.customDataStores.filter(s => s.status === 'published');
      
      const files = [];
      
      // Generate stores index
      const indexCode = CodeGenerator.generateStoresIndexFile(publishedStores);
      files.push({ path: 'src/stores/index.ts', content: indexCode });
      
      // Generate StoreContext
      const contextCode = CodeGenerator.generateStoreContextFile(publishedStores);
      files.push({ path: 'src/context/StoreContext.tsx', content: contextCode });
      
      // Batch upload infrastructure files
      await editorApiService.batchUpdateFiles(files);
    } catch (error) {
      console.error('Failed to sync stores infrastructure:', error);
    }
  }
}

export const componentStore = new ComponentStore();

