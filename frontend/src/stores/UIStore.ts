import { makeAutoObservable, runInAction } from 'mobx';
import type { CustomTheme } from '../types/theme';
import type { AppTheme } from '../utils/appTheme';

interface ConfirmModalState {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  onConfirm: (() => void) | null;
  onCancel: (() => void) | null;
  isDanger: boolean;
}

interface ScreenContextMenu {
  x: number;
  y: number;
  screenId: string;
}

interface StyleEditorState {
  code: string;
  error: string;
  aiPrompt: string;
  isGenerating: boolean;
  isLLMConfigured: boolean;
}

interface AppSettingsState {
  currentTheme: AppTheme;
  activeTab: 'images' | 'theme' | 'dataStores';
  textApiUrl: string;
  textApiKey: string;
  textModel: string;
  textModels: string[];
  fetchingTextModels: boolean;
  imageApiUrl: string;
  imageApiKey: string;
  imageModel: string;
  imageModels: string[];
  fetchingImageModels: boolean;
}

interface ThemeEditorState {
  editedTheme: CustomTheme | null;
  themeName: string;
}

interface StructureItemEditState {
  editingComponentId: string | null;
  editName: string;
}

interface IconPickerState {
  openPickerId: string | null;
  searchTerm: string;
}

interface CanvasState {
  calculatedScale: number;
  viewMode: 'device' | 'code' | 'qr';
  iframeRef: HTMLIFrameElement | null;
  iframeLoading: boolean;
  lastScreenshot: { url: string; width: number; height: number; timestamp: Date } | null;
  currentIframeRoute: string | null;
}

interface CustomComponentModalState {
  isOpen: boolean;
  mode: 'create' | 'edit';
  componentId: string | null;  // For edit mode - the ID of the component being edited
  initialCode: string;
  initialName: string;
}

interface DataStoreModalState {
  isOpen: boolean;
  mode: 'create' | 'edit';
  storeId: string | null;
}

interface DataStorePublishModalState {
  isOpen: boolean;
  storeId: string | null;
  originalCode: string;
  improvedCode: string;
  suggestions: string[];
}

interface PanelVisibilityState {
  componentPalette: boolean;
  structure: boolean;
  properties: boolean;
}

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'offline';

interface AutoSaveState {
  status: SaveStatus;
  lastSavedAt: number | null;
}

type EditorMode = 'visual' | 'agent';

interface PropertiesPanelState {
  width: number; // Width in pixels
}

// Saved panel state for restoring when switching modes
interface SavedPanelState {
  componentPaletteVisible: boolean;
  componentPaletteWidth: number;
  structureVisible: boolean;
  structureWidth: number;
  propertiesVisible: boolean;
  propertiesWidth: number;
}

interface StructurePanelState {
  width: number; // Width in pixels
}

interface ComponentPaletteState {
  width: number; // Width in pixels
}

interface ImageManagementState {
  images: any[];
  activeView: 'grid' | 'list';
  activeImageTab: 'upload' | 'generate';
  uploadingImage: boolean;
  generatingImage: boolean;
  refiningPrompt: boolean;
  aiImagePrompt: string;
  aiImageWidth: number;
  aiImageHeight: number;
  aiImageFormat: 'png' | 'jpeg' | 'webp';
}

interface NewScreenModalState {
  isOpen: boolean;
  name: string;
  route: string;
  nameError: string;
  routeError: string;
}

interface ConsolePanelState {
  isOpen: boolean;
}

interface PublishSuccessModalState {
  isOpen: boolean;
  appUrl: string;
}

interface DeleteStoreConfirmModalState {
  isOpen: boolean;
  storeName: string | null;
  storeId: string | null;
  affectedScreens: Array<{ screenId: string; screenName: string; componentCount: number }>;
  onConfirm: (() => void) | null;
}

interface CreateSnapshotModalState {
  isOpen: boolean;
}

interface SnapshotsModalState {
  isOpen: boolean;
}

interface PackagesModalState {
  isOpen: boolean;
}

// Files Panel types
type ResourceType = 'screen' | 'store' | 'component' | 'image';

interface FilesPanelState {
  collapsed: boolean;
  width: number;
  activeResourceType: ResourceType;
  activeResourceId: string | null;
  sectionsCollapsed: {
    screens: boolean;
    stores: boolean;
    components: boolean;
    images: boolean;
  };
}

interface FilesPanelContextMenu {
  x: number;
  y: number;
  resourceType: ResourceType;
  resourceId: string;
}

class UIStore {
  // Files Panel state
  filesPanel: FilesPanelState = {
    collapsed: false,
    width: 240,
    activeResourceType: 'screen',
    activeResourceId: null,
    sectionsCollapsed: {
      screens: false,
      stores: false,
      components: false,
      images: false,
    },
  };

  filesPanelContextMenu: FilesPanelContextMenu | null = null;

  // Modal visibility states
  showThemeEditor = false;
  showImagePreview = false;
  previewImageUrl: string | null = null;
  previewImageName: string | null = null;
  showScreenshotsModal = false;
  
  // New screen modal state
  newScreenModal: NewScreenModalState = {
    isOpen: false,
    name: '',
    route: '/home',
    nameError: '',
    routeError: '',
  };

  // Publish success modal state
  publishSuccessModal: PublishSuccessModalState = {
    isOpen: false,
    appUrl: '',
  };

  // Panel visibility states
  // Panel visibility - defaults match agent mode (component palette hidden)
  panelVisibility: PanelVisibilityState = {
    componentPalette: false,
    structure: true,
    properties: true,
  };

  // Properties panel state
  // Properties panel - defaults to max width for agent mode (576px)
  propertiesPanel: PropertiesPanelState = {
    width: 576, // Max width for agent mode
  };

  // Editor mode: 'visual' for normal editing, 'agent' for AI-assisted mode
  editorMode: EditorMode = 'agent';

  // Saved panel state when entering agent mode (restored when returning to visual)
  savedVisualPanelState: SavedPanelState | null = null;

  // Structure panel state
  structurePanel: StructurePanelState = {
    width: 320, // Default width (w-80 = 20rem = 320px)
  };

  // Component palette state
  componentPalette: ComponentPaletteState = {
    width: 208, // Default width (w-52 = 13rem = 208px)
  };

  // Screen tabs state
  screenEditingId: string | null = null;
  screenEditName = '';
  screenContextMenu: ScreenContextMenu | null = null;

  // Component palette state
  componentPaletteFilter = '';

  // Style editor state
  styleEditor: StyleEditorState = {
    code: '',
    error: '',
    aiPrompt: '',
    isGenerating: false,
    isLLMConfigured: false,
  };

  // Properties panel active tab
  propertiesPanelActiveTab: 'style' | 'events' = 'style';

  // Screen settings active tab
  screenSettingsActiveTab: 'properties' | 'lifecycle' = 'properties';

  // Responsive breakpoint selector
  selectedBreakpoint: 'all' | 'mobile-portrait' | 'mobile-landscape' | 'tablet-portrait' | 'tablet-landscape' = 'all';

  // App settings state
  appSettings: AppSettingsState = {
    currentTheme: 'dark',
    activeTab: 'images',
    textApiUrl: '',
    textApiKey: '',
    textModel: '',
    textModels: [],
    fetchingTextModels: false,
    imageApiUrl: '',
    imageApiKey: '',
    imageModel: '',
    imageModels: [],
    fetchingImageModels: false,
  };

  setAppSettingsTab(tab: 'images' | 'theme' | 'dataStores') {
    this.appSettings.activeTab = tab as any;
    this.saveResourcesActiveTab();
  }

  // Image management state
  imageManagement: ImageManagementState = {
    images: [],
    activeView: 'grid',
    activeImageTab: 'upload',
    uploadingImage: false,
    generatingImage: false,
    refiningPrompt: false,
    aiImagePrompt: '',
    aiImageWidth: 1024,
    aiImageHeight: 1024,
    aiImageFormat: 'png',
  };

  // Theme editor state
  themeEditor: ThemeEditorState = {
    editedTheme: null,
    themeName: '',
  };

  // Confirm modal state
  confirmModal: ConfirmModalState = {
    isOpen: false,
    title: 'Confirm',
    message: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    onConfirm: null,
    onCancel: null,
    isDanger: false,
  };

  // Structure panel state
  structureItemEdit: StructureItemEditState = {
    editingComponentId: null,
    editName: '',
  };

  // Icon picker state
  iconPicker: IconPickerState = {
    openPickerId: null,
    searchTerm: '',
  };

  // Canvas state
  canvas: CanvasState = {
    calculatedScale: 1,
    viewMode: 'device',
    iframeRef: null,
    iframeLoading: true,
    lastScreenshot: null,
    currentIframeRoute: null,
  };

  // Custom component modal state
  customComponentModal: CustomComponentModalState = {
    isOpen: false,
    mode: 'create',
    componentId: null,
    initialCode: '',
    initialName: '',
  };

  // Data store modal state
  dataStoreModal: DataStoreModalState = {
    isOpen: false,
    mode: 'create',
    storeId: null,
  };

  // Data store publish modal state
  dataStorePublishModal: DataStorePublishModalState = {
    isOpen: false,
    storeId: null,
    originalCode: '',
    improvedCode: '',
    suggestions: [],
  };

  // Delete store confirmation modal state
  deleteStoreConfirmModal: DeleteStoreConfirmModalState = {
    isOpen: false,
    storeName: null,
    storeId: null,
    affectedScreens: [],
    onConfirm: null,
  };

  // Snapshot modals
  createSnapshotModal: CreateSnapshotModalState = {
    isOpen: false,
  };

  snapshotsModal: SnapshotsModalState = {
    isOpen: false,
  };

  packagesModal: PackagesModalState = {
    isOpen: false,
  };

  // Auto-save state
  autoSave: AutoSaveState = {
    status: 'idle',
    lastSavedAt: null,
  };

  consolePanel: ConsolePanelState = {
    isOpen: false,
  };

  get consolePanelOpen(): boolean {
    return this.consolePanel.isOpen;
  }

  constructor() {
    makeAutoObservable(this);
    this.loadPanelVisibility();
    this.loadPropertiesPanelWidth();
    this.loadStructurePanelWidth();
    this.loadComponentPaletteWidth();
    this.loadResourcesActiveTab();
    this.loadVisualPanelState();
    this.loadEditorMode();
    this.loadFilesPanelState();
    
    // Apply mode-specific settings based on loaded or default mode
    if (this.editorMode === 'agent') {
      this.applyAgentModeSettings();
    }
  }
  
  private loadEditorMode() {
    try {
      const saved = localStorage.getItem('editorMode');
      if (saved === 'visual' || saved === 'agent') {
        this.editorMode = saved;
      }
    } catch (error) {
      console.error('Failed to load editor mode:', error);
    }
  }
  
  private applyAgentModeSettings() {
    this.panelVisibility.componentPalette = false;
    this.panelVisibility.structure = true;
    this.panelVisibility.properties = true;
    this.structurePanel.width = 320; // min width
    this.propertiesPanel.width = 576; // max width
  }

  // Panel visibility methods
  private loadPanelVisibility() {
    try {
      const saved = localStorage.getItem('panelVisibility');
      if (saved) {
        this.panelVisibility = JSON.parse(saved);
      }
    } catch (error) {
      console.error('Failed to load panel visibility:', error);
    }
  }

  private savePanelVisibility() {
    try {
      localStorage.setItem('panelVisibility', JSON.stringify(this.panelVisibility));
    } catch (error) {
      console.error('Failed to save panel visibility:', error);
    }
  }

  // Properties panel width methods
  private loadPropertiesPanelWidth() {
    try {
      const saved = localStorage.getItem('propertiesPanelWidth');
      if (saved) {
        const width = parseInt(saved, 10);
        if (!isNaN(width) && width >= 288 && width <= 576) {
          this.propertiesPanel.width = width;
        }
      }
    } catch (error) {
      console.error('Failed to load properties panel width:', error);
    }
  }

  private savePropertiesPanelWidth() {
    try {
      localStorage.setItem('propertiesPanelWidth', this.propertiesPanel.width.toString());
    } catch (error) {
      console.error('Failed to save properties panel width:', error);
    }
  }

  setPropertiesPanelWidth(width: number) {
    // Enforce min (288px) and max (576px) constraints
    const constrainedWidth = Math.max(288, Math.min(576, width));
    this.propertiesPanel.width = constrainedWidth;
    this.savePropertiesPanelWidth();
  }

  // Editor mode methods
  setEditorMode(mode: EditorMode) {
    if (mode === this.editorMode) return;

    if (mode === 'agent') {
      // Save current panel state before entering agent mode
      this.savedVisualPanelState = {
        componentPaletteVisible: this.panelVisibility.componentPalette,
        componentPaletteWidth: this.componentPalette.width,
        structureVisible: this.panelVisibility.structure,
        structureWidth: this.structurePanel.width,
        propertiesVisible: this.panelVisibility.properties,
        propertiesWidth: this.propertiesPanel.width,
      };
      this.saveVisualPanelState();

      // Set agent mode layout:
      // - Hide component palette
      // - Structure panel at min width (320px)
      // - Properties panel at max width (576px) - shows agent chat
      this.panelVisibility.componentPalette = false;
      this.panelVisibility.structure = true;
      this.panelVisibility.properties = true;
      this.structurePanel.width = 320; // min width
      this.propertiesPanel.width = 576; // max width
    } else {
      // Restore saved panel state when returning to visual mode
      if (this.savedVisualPanelState) {
        this.panelVisibility.componentPalette = this.savedVisualPanelState.componentPaletteVisible;
        this.componentPalette.width = this.savedVisualPanelState.componentPaletteWidth;
        this.panelVisibility.structure = this.savedVisualPanelState.structureVisible;
        this.structurePanel.width = this.savedVisualPanelState.structureWidth;
        this.panelVisibility.properties = this.savedVisualPanelState.propertiesVisible;
        this.propertiesPanel.width = this.savedVisualPanelState.propertiesWidth;
      }
    }

    this.editorMode = mode;
    this.saveEditorMode();
  }

  toggleEditorMode() {
    this.setEditorMode(this.editorMode === 'visual' ? 'agent' : 'visual');
  }

  private saveEditorMode() {
    try {
      localStorage.setItem('editorMode', this.editorMode);
    } catch (error) {
      console.error('Failed to save editor mode:', error);
    }
  }

  private saveVisualPanelState() {
    try {
      if (this.savedVisualPanelState) {
        localStorage.setItem('savedVisualPanelState', JSON.stringify(this.savedVisualPanelState));
      }
    } catch (error) {
      console.error('Failed to save visual panel state:', error);
    }
  }

  private loadVisualPanelState() {
    try {
      const saved = localStorage.getItem('savedVisualPanelState');
      if (saved) {
        this.savedVisualPanelState = JSON.parse(saved);
      }
    } catch (error) {
      console.error('Failed to load visual panel state:', error);
    }
  }

  // Structure panel width methods
  private loadStructurePanelWidth() {
    try {
      const saved = localStorage.getItem('structurePanelWidth');
      if (saved) {
        const width = parseInt(saved, 10);
        if (!isNaN(width) && width >= 320 && width <= 640) {
          this.structurePanel.width = width;
        }
      }
    } catch (error) {
      console.error('Failed to load structure panel width:', error);
    }
  }

  private saveStructurePanelWidth() {
    try {
      localStorage.setItem('structurePanelWidth', this.structurePanel.width.toString());
    } catch (error) {
      console.error('Failed to save structure panel width:', error);
    }
  }

  setStructurePanelWidth(width: number) {
    // Enforce min (320px) and max (640px) constraints
    const constrainedWidth = Math.max(320, Math.min(640, width));
    this.structurePanel.width = constrainedWidth;
    this.saveStructurePanelWidth();
  }

  // Component palette width methods
  private loadComponentPaletteWidth() {
    try {
      const saved = localStorage.getItem('componentPaletteWidth');
      if (saved) {
        const width = parseInt(saved, 10);
        if (!isNaN(width) && width >= 208 && width <= 416) {
          this.componentPalette.width = width;
        }
      }
    } catch (error) {
      console.error('Failed to load component palette width:', error);
    }
  }

  private saveComponentPaletteWidth() {
    try {
      localStorage.setItem('componentPaletteWidth', this.componentPalette.width.toString());
    } catch (error) {
      console.error('Failed to save component palette width:', error);
    }
  }

  setComponentPaletteWidth(width: number) {
    // Enforce min (208px) and max (416px) constraints
    const constrainedWidth = Math.max(208, Math.min(416, width));
    this.componentPalette.width = constrainedWidth;
    this.saveComponentPaletteWidth();
  }

  toggleComponentPalette() {
    this.panelVisibility.componentPalette = !this.panelVisibility.componentPalette;
    this.savePanelVisibility();
  }

  toggleStructure() {
    this.panelVisibility.structure = !this.panelVisibility.structure;
    this.savePanelVisibility();
  }

  toggleProperties() {
    this.panelVisibility.properties = !this.panelVisibility.properties;
    this.savePanelVisibility();
  }

  // Modal visibility methods
  setShowThemeEditor(show: boolean) {
    this.showThemeEditor = show;
  }

  // Image preview modal methods
  openImagePreview(imageUrl: string, imageName: string) {
    this.previewImageUrl = imageUrl;
    this.previewImageName = imageName;
    this.showImagePreview = true;
  }

  closeImagePreview() {
    this.showImagePreview = false;
    // Clean up the URL after a short delay to allow modal close animation
    setTimeout(() => {
      runInAction(() => {
        if (this.previewImageUrl) {
          URL.revokeObjectURL(this.previewImageUrl);
        }
        this.previewImageUrl = null;
        this.previewImageName = null;
      });
    }, 300);
  }

  openScreenshotsModal() {
    this.showScreenshotsModal = true;
  }

  closeScreenshotsModal() {
    this.showScreenshotsModal = false;
  }

  // Screen tabs methods
  setScreenEditing(screenId: string | null, name = '') {
    this.screenEditingId = screenId;
    this.screenEditName = name;
  }

  setScreenEditName(name: string) {
    this.screenEditName = name;
  }

  setScreenContextMenu(menu: ScreenContextMenu | null) {
    this.screenContextMenu = menu;
  }

  closeScreenContextMenu() {
    this.screenContextMenu = null;
  }

  // New screen modal methods
  openNewScreenModal(screenCount: number) {
    const defaultRoute = screenCount === 0 ? '/home' : `/screen${screenCount + 1}`;
    this.newScreenModal = {
      isOpen: true,
      name: `Screen ${screenCount + 1}`,
      route: defaultRoute,
      nameError: '',
      routeError: '',
    };
  }

  closeNewScreenModal() {
    this.newScreenModal.isOpen = false;
  }

  setNewScreenName(name: string) {
    this.newScreenModal.name = name;
    this.newScreenModal.nameError = '';
  }

  setNewScreenRoute(route: string) {
    this.newScreenModal.route = route;
    this.newScreenModal.routeError = '';
  }

  setNewScreenNameError(error: string) {
    this.newScreenModal.nameError = error;
  }

  setNewScreenRouteError(error: string) {
    this.newScreenModal.routeError = error;
  }

  // Component palette methods
  setComponentPaletteFilter(filter: string) {
    this.componentPaletteFilter = filter;
  }

  // Style editor methods
  setStyleEditorCode(code: string) {
    this.styleEditor.code = code;
  }

  setStyleEditorError(error: string) {
    this.styleEditor.error = error;
  }

  setStyleEditorAiPrompt(prompt: string) {
    this.styleEditor.aiPrompt = prompt;
  }

  setStyleEditorGenerating(generating: boolean) {
    this.styleEditor.isGenerating = generating;
  }

  setStyleEditorLLMConfigured(configured: boolean) {
    this.styleEditor.isLLMConfigured = configured;
  }

  updateStyleEditor(updates: Partial<StyleEditorState>) {
    Object.assign(this.styleEditor, updates);
  }

  resetStyleEditor() {
    this.styleEditor = {
      code: '',
      error: '',
      aiPrompt: '',
      isGenerating: false,
      isLLMConfigured: this.styleEditor.isLLMConfigured,
    };
  }

  // Properties panel tab methods
  setPropertiesPanelActiveTab(tab: 'style' | 'events') {
    this.propertiesPanelActiveTab = tab;
  }

  setScreenSettingsActiveTab(tab: 'properties' | 'lifecycle') {
    this.screenSettingsActiveTab = tab;
  }

  // Breakpoint selector methods
  setSelectedBreakpoint(breakpoint: 'all' | 'mobile-portrait' | 'mobile-landscape' | 'tablet-portrait' | 'tablet-landscape') {
    this.selectedBreakpoint = breakpoint;
  }

  // App settings methods
  setAppSettingsTheme(theme: AppTheme) {
    this.appSettings.currentTheme = theme;
  }

  setTextApiUrl(url: string) {
    this.appSettings.textApiUrl = url;
  }

  setTextApiKey(key: string) {
    this.appSettings.textApiKey = key;
  }

  setTextModel(model: string) {
    this.appSettings.textModel = model;
  }

  setTextModels(models: string[]) {
    this.appSettings.textModels = models;
  }

  setFetchingTextModels(fetching: boolean) {
    this.appSettings.fetchingTextModels = fetching;
  }

  setImageModels(models: string[]) {
    this.appSettings.imageModels = models;
  }

  setFetchingImageModels(fetching: boolean) {
    this.appSettings.fetchingImageModels = fetching;
  }

  updateAppSettings(updates: Partial<AppSettingsState>) {
    Object.assign(this.appSettings, updates);
  }

  // Theme editor methods
  setThemeEditorTheme(theme: CustomTheme | null) {
    this.themeEditor.editedTheme = theme;
  }

  setThemeEditorName(name: string) {
    this.themeEditor.themeName = name;
  }

  updateThemeEditorTheme(updates: Partial<CustomTheme>) {
    if (this.themeEditor.editedTheme) {
      this.themeEditor.editedTheme = {
        ...this.themeEditor.editedTheme,
        ...updates,
      };
    }
  }

  resetThemeEditor() {
    this.themeEditor = {
      editedTheme: null,
      themeName: '',
    };
  }

  // Confirm modal methods
  showConfirmModal(options: {
    title?: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    onCancel?: () => void;
    isDanger?: boolean;
  }) {
    this.confirmModal = {
      isOpen: true,
      title: options.title || 'Confirm',
      message: options.message,
      confirmText: options.confirmText || 'Confirm',
      cancelText: options.cancelText || 'Cancel',
      onConfirm: options.onConfirm,
      onCancel: options.onCancel || null,
      isDanger: options.isDanger || false,
    };
  }

  confirmModalConfirm() {
    if (this.confirmModal.onConfirm) {
      this.confirmModal.onConfirm();
    }
    this.closeConfirmModal();
  }

  confirmModalCancel() {
    if (this.confirmModal.onCancel) {
      this.confirmModal.onCancel();
    }
    this.closeConfirmModal();
  }

  closeConfirmModal() {
    this.confirmModal.isOpen = false;
  }

  // Publish success modal methods
  showPublishSuccessModal(appUrl: string) {
    this.publishSuccessModal = {
      isOpen: true,
      appUrl,
    };
  }

  closePublishSuccessModal() {
    this.publishSuccessModal.isOpen = false;
  }

  // Structure panel methods
  setStructureItemEditing(componentId: string | null, name = '') {
    this.structureItemEdit.editingComponentId = componentId;
    this.structureItemEdit.editName = name;
  }

  setStructureItemEditName(name: string) {
    this.structureItemEdit.editName = name;
  }

  // Icon picker methods
  setIconPickerOpen(pickerId: string | null) {
    this.iconPicker.openPickerId = pickerId;
    if (!pickerId) {
      this.iconPicker.searchTerm = '';
    }
  }

  setIconPickerSearchTerm(term: string) {
    this.iconPicker.searchTerm = term;
  }

  // Canvas methods
  setCanvasCalculatedScale(scale: number) {
    this.canvas.calculatedScale = scale;
  }

  toggleCanvasViewMode() {
    this.canvas.viewMode = this.canvas.viewMode === 'device' ? 'code' : 'device';
  }

  setCanvasViewMode(mode: 'device' | 'code' | 'qr') {
    this.canvas.viewMode = mode;
  }

  setCurrentIframeRoute(route: string | null) {
    this.canvas.currentIframeRoute = route;
  }

  // Iframe control methods (for agent tools)
  setIframeRef(ref: HTMLIFrameElement | null) {
    this.canvas.iframeRef = ref;
  }

  setIframeLoading(loading: boolean) {
    this.canvas.iframeLoading = loading;
  }

  refreshIframe() {
    if (this.canvas.iframeRef) {
      this.canvas.iframeLoading = true;
      const currentSrc = this.canvas.iframeRef.src;
      this.canvas.iframeRef.src = '';
      // Small delay to ensure the iframe clears
      setTimeout(() => {
        if (this.canvas.iframeRef) {
          this.canvas.iframeRef.src = currentSrc;
        }
      }, 100);
      return true;
    }
    return false;
  }

  async takeScreenshot(): Promise<{ success: boolean; imageData?: string; error?: string }> {
    if (!this.canvas.iframeRef) {
      console.warn('[UIStore] No iframe ref available for screenshot');
      return { success: false, error: 'Iframe not ready' };
    }

    try {
      // Import required utilities
      const { captureScreenshot, getCurrentDeviceDimensions } = await import('../utils/screenshotCapture');
      const { parseService } = await import('../services/ParseService');
      const { appStore } = await import('./AppStore');
      const { componentStore } = await import('./ComponentStore');
      
      // Capture screenshot (no parameters - gets dimensions internally)
      const result = await captureScreenshot();
      
      if (!result.success || !result.imageData) {
        console.error('[UIStore] Screenshot failed:', result.error);
        return { success: false, error: result.error || 'Screenshot capture failed' };
      }
      
      // Save to Parse Server
      const appId = appStore.currentApp?._id;
      if (!appId) {
        return { success: false, error: 'No app selected' };
      }
      
      const { width, height } = getCurrentDeviceDimensions();
      const screenName = componentStore.activeScreen?.name || 'Unknown';
      const savedScreenshot = await parseService.saveScreenshot(
        appId,
        result.imageData,
        screenName,
        width,
        height
      );
      
      // Update last screenshot for display
      runInAction(() => {
        this.canvas.lastScreenshot = {
          url: savedScreenshot.url,
          width,
          height,
          timestamp: new Date(),
        };
      });
      
      return { success: true, imageData: savedScreenshot.url };
    } catch (error: any) {
      console.error('[UIStore] Screenshot failed:', error);
      return { success: false, error: error.message || 'Screenshot failed' };
    }
  }

  // Image management methods
  setImages(images: any[]) {
    this.imageManagement.images = images;
  }

  addImage(image: any) {
    this.imageManagement.images = [image, ...this.imageManagement.images];
  }

  removeImage(id: string) {
    this.imageManagement.images = this.imageManagement.images.filter(a => a._id !== id);
  }

  clearImages() {
    this.imageManagement.images = [];
  }

  setImageView(view: 'grid' | 'list') {
    this.imageManagement.activeView = view;
  }

  setImageTab(tab: 'upload' | 'generate') {
    this.imageManagement.activeImageTab = tab;
  }

  setUploadingImage(uploading: boolean) {
    this.imageManagement.uploadingImage = uploading;
  }

  setGeneratingImage(generating: boolean) {
    this.imageManagement.generatingImage = generating;
  }

  setRefiningPrompt(refining: boolean) {
    this.imageManagement.refiningPrompt = refining;
  }

  setAiImagePrompt(prompt: string) {
    this.imageManagement.aiImagePrompt = prompt;
  }

  setAiImageWidth(width: number) {
    this.imageManagement.aiImageWidth = width;
  }

  setAiImageHeight(height: number) {
    this.imageManagement.aiImageHeight = height;
  }

  setAiImageFormat(format: 'png' | 'jpeg' | 'webp') {
    this.imageManagement.aiImageFormat = format;
  }

  updateImageManagement(updates: Partial<ImageManagementState>) {
    Object.assign(this.imageManagement, updates);
  }

  // Custom component modal methods
  openCustomComponentModal(mode: 'create' | 'edit' = 'create', componentId?: string, initialCode?: string, initialName?: string) {
    this.customComponentModal.isOpen = true;
    this.customComponentModal.mode = mode;
    this.customComponentModal.componentId = componentId || null;
    this.customComponentModal.initialCode = initialCode || '';
    this.customComponentModal.initialName = initialName || '';
  }

  closeCustomComponentModal() {
    this.customComponentModal.isOpen = false;
    this.customComponentModal.mode = 'create';
    this.customComponentModal.componentId = null;
    this.customComponentModal.initialCode = '';
    this.customComponentModal.initialName = '';
  }

  // Data store modal methods
  openDataStoreModal(mode: 'create' | 'edit', storeId?: string) {
    this.dataStoreModal.mode = mode;
    this.dataStoreModal.storeId = storeId || null;
    this.dataStoreModal.isOpen = true;
  }

  closeDataStoreModal() {
    this.dataStoreModal.isOpen = false;
    this.dataStoreModal.storeId = null;
  }

  // Data store publish modal methods
  openDataStorePublishModal(
    storeId: string,
    originalCode: string,
    improvedCode: string,
    suggestions: string[]
  ) {
    this.dataStorePublishModal = {
      isOpen: true,
      storeId,
      originalCode,
      improvedCode,
      suggestions,
    };
  }

  closeDataStorePublishModal() {
    this.dataStorePublishModal = {
      isOpen: false,
      storeId: null,
      originalCode: '',
      improvedCode: '',
      suggestions: [],
    };
  }

  // Delete store confirmation modal methods
  openDeleteStoreConfirmModal(
    storeName: string,
    storeId: string,
    affectedScreens: Array<{ screenId: string; screenName: string; componentCount: number }>,
    onConfirm: () => void
  ) {
    this.deleteStoreConfirmModal = {
      isOpen: true,
      storeName,
      storeId,
      affectedScreens,
      onConfirm,
    };
  }

  closeDeleteStoreConfirmModal() {
    this.deleteStoreConfirmModal = {
      isOpen: false,
      storeName: null,
      storeId: null,
      affectedScreens: [],
      onConfirm: null,
    };
  }

  // Snapshot modal methods
  openCreateSnapshotModal() {
    this.createSnapshotModal.isOpen = true;
  }

  closeCreateSnapshotModal() {
    this.createSnapshotModal.isOpen = false;
  }

  openSnapshotsModal() {
    this.snapshotsModal.isOpen = true;
  }

  closeSnapshotsModal() {
    this.snapshotsModal.isOpen = false;
  }

  openPackagesModal() {
    this.packagesModal.isOpen = true;
  }

  closePackagesModal() {
    this.packagesModal.isOpen = false;
  }

  // Auto-save methods
  setSaveStatus(status: SaveStatus) {
    this.autoSave.status = status;
    if (status === 'saved') {
      this.autoSave.lastSavedAt = Date.now();
    }
  }

  setLastSavedAt(timestamp: number) {
    this.autoSave.lastSavedAt = timestamp;
  }

  // Resources tab persistence
  private loadResourcesActiveTab() {
    try {
      const saved = localStorage.getItem('resourcesActiveTab');
      if (saved && (saved === 'images' || saved === 'theme' || saved === 'dataStores')) {
        this.appSettings.activeTab = saved as 'images' | 'theme' | 'dataStores';
      }
    } catch (error) {
      console.error('Failed to load resources active tab:', error);
    }
  }

  private saveResourcesActiveTab() {
    try {
      localStorage.setItem('resourcesActiveTab', this.appSettings.activeTab);
    } catch (error) {
      console.error('Failed to save resources active tab:', error);
    }
  }

  // Console panel methods
  toggleConsolePanel() {
    this.consolePanel.isOpen = !this.consolePanel.isOpen;
  }

  closeConsolePanel() {
    this.consolePanel.isOpen = false;
  }

  // Files Panel methods
  private loadFilesPanelState() {
    try {
      const saved = localStorage.getItem('filesPanelState');
      if (saved) {
        const parsed = JSON.parse(saved);
        this.filesPanel = {
          ...this.filesPanel,
          ...parsed,
          sectionsCollapsed: {
            ...this.filesPanel.sectionsCollapsed,
            ...parsed.sectionsCollapsed,
          },
        };
      }
    } catch (error) {
      console.error('Failed to load files panel state:', error);
    }
  }

  private saveFilesPanelState() {
    try {
      localStorage.setItem('filesPanelState', JSON.stringify({
        collapsed: this.filesPanel.collapsed,
        width: this.filesPanel.width,
        activeResourceType: this.filesPanel.activeResourceType,
        activeResourceId: this.filesPanel.activeResourceId,
        sectionsCollapsed: this.filesPanel.sectionsCollapsed,
      }));
    } catch (error) {
      console.error('Failed to save files panel state:', error);
    }
  }

  toggleFilesPanel() {
    this.filesPanel.collapsed = !this.filesPanel.collapsed;
    this.saveFilesPanelState();
  }

  setFilesPanelWidth(width: number) {
    // Enforce min (180px) and max (400px) constraints
    const constrainedWidth = Math.max(180, Math.min(400, width));
    this.filesPanel.width = constrainedWidth;
    this.saveFilesPanelState();
  }

  setActiveResource(type: ResourceType, id: string | null) {
    this.filesPanel.activeResourceType = type;
    this.filesPanel.activeResourceId = id;
    this.saveFilesPanelState();
  }

  toggleFilesPanelSection(section: 'screens' | 'stores' | 'components' | 'images') {
    this.filesPanel.sectionsCollapsed[section] = !this.filesPanel.sectionsCollapsed[section];
    this.saveFilesPanelState();
  }

  setFilesPanelContextMenu(menu: FilesPanelContextMenu | null) {
    this.filesPanelContextMenu = menu;
  }

  closeFilesPanelContextMenu() {
    this.filesPanelContextMenu = null;
  }
}

export const uiStore = new UIStore();
export type { ResourceType };

