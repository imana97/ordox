import { observer } from 'mobx-react-lite';
import { useEffect, useRef, useCallback, useState } from 'react';
import {
  MdClose,
  MdSend,
  MdVisibility,
  MdRefresh,
  MdDeleteSweep,
  MdPlayArrow,
  MdCheckCircle,
  MdError,
  MdHourglassEmpty,
  MdRocketLaunch,
  MdBarChart,
} from 'react-icons/md';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import Parse from 'parse';
import { agentStore } from '../stores/AgentStore';
import { appStore } from '../stores/AppStore';
import { authStore } from '../stores/AuthStore';
import { componentStore, ROOT_VIEW_ID, type CanvasComponent } from '../stores/ComponentStore';
import { getDevice } from '../config/devices';
import { themeStore } from '../stores/ThemeStore';
import { uiStore } from '../stores/UIStore';
import { parseService } from '../services/ParseService';
import { editorApiService } from '../services/EditorApiService';
import type { ChatMessage, AgentAction, ToolInfo } from '../types/chat';
import { AgentStatusBar, ToolCallCard } from './agent';
import { applyPatches, type Patch } from '../utils/storePatcher';

// Isolated input component to prevent full panel re-renders on typing
const ChatInput = observer(({ 
  onSend, 
  textareaRef 
}: { 
  onSend: () => void; 
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
}) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        
        const file = item.getAsFile();
        if (!file) continue;
        
        // Add image to agent store (will upload when sending)
        agentStore.addPendingImage(file);
      }
    }
  };

  const isDisabled = !appStore.canEdit || agentStore.inputDisabled;

  return (
    <div className="flex flex-col gap-2">
      {/* Image attachments preview */}
      {agentStore.pendingImages.length > 0 && (
        <div className="flex flex-wrap gap-2 p-2 bg-base-200 rounded">
          {agentStore.pendingImages.map((img, i) => (
            <div key={i} className="relative group">
              <img 
                src={img.preview} 
                alt={img.file.name}
                className="w-20 h-20 object-cover rounded border border-base-300" 
              />
              <button 
                className="absolute -top-1 -right-1 btn btn-xs btn-circle btn-error opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => agentStore.removePendingImage(i)}
                title="Remove image"
              >
                ×
              </button>
              <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[10px] px-1 py-0.5 truncate">
                {img.file.name}
              </div>
            </div>
          ))}
        </div>
      )}
      
      <div className="flex gap-2">
        <textarea
          ref={textareaRef}
          className="textarea textarea-bordered textarea-sm flex-1 resize-none"
          placeholder={appStore.canEdit ? 'Ask me to build something... (paste images)' : 'View-only mode'}
          value={agentStore.input}
          onChange={(e) => agentStore.setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          disabled={isDisabled}
          rows={2}
        />
        <button
          className="btn btn-primary btn-sm btn-square"
          onClick={onSend}
          disabled={isDisabled || (!agentStore.input.trim() && agentStore.pendingImages.length === 0)}
          title="Send message"
        >
          <MdSend size={18} />
        </button>
      </div>
    </div>
  );
});

// Isolated model selector to prevent re-renders
const ModelSelector = observer(({ onModelChange }: { onModelChange: (e: React.ChangeEvent<HTMLSelectElement>) => void }) => (
  <select
    className="select select-xs select-bordered bg-base-100 max-w-[150px] text-xs"
    value={agentStore.selectedModelId}
    onChange={onModelChange}
    disabled={agentStore.isLoadingModels || agentStore.isLoading || agentStore.isExecutingActions}
    title="Select AI model"
  >
    {agentStore.isLoadingModels ? (
      <option>Loading...</option>
    ) : agentStore.availableModels.length === 0 ? (
      <option>No models</option>
    ) : (
      agentStore.availableModels.map((model) => (
        <option key={model.id} value={model.id}>
          {model.name}
        </option>
      ))
    )}
  </select>
));

interface AIAgentPanelProps {
  embedded?: boolean; // When true, renders inline instead of as a floating modal
}

// Default agent config (will be fetched from backend)
const defaultAgentConfig = {
  maxIterations: 5,
};

const AIAgentPanel = observer(({ embedded = false }: AIAgentPanelProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isInitialLoadRef = useRef(true);
  const agentConfigRef = useRef(defaultAgentConfig);

  // App cost from aggregate (updated via LiveQuery)
  const [appCost, setAppCost] = useState<number | null>(null);

  // Load app cost and subscribe to LiveQuery updates
  useEffect(() => {
    const appId = appStore.currentApp?._id;
    if (!appId) {
      setAppCost(null);
      return;
    }

    let subscription: any = null;

    const setupLiveQuery = async () => {
      try {
        // Initial query
        const query = new Parse.Query('AgentUsageAggregate');
        const appPointer = Parse.Object.extend('App').createWithoutData(appId);
        query.equalTo('app', appPointer);
        query.equalTo('scope', 'app');

        // Get initial value
        const aggregate = await query.first();
        if (aggregate) {
          setAppCost(aggregate.get('totalCost') || 0);
        } else {
          setAppCost(0);
        }

        // Subscribe to updates
        subscription = await query.subscribe();
        
        subscription.on('create', (object: any) => {
          setAppCost(object.get('totalCost') || 0);
        });

        subscription.on('update', (object: any) => {
          setAppCost(object.get('totalCost') || 0);
        });
      } catch (error) {
        console.error('Failed to setup cost LiveQuery:', error);
        setAppCost(null);
      }
    };

    setupLiveQuery();

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, [appStore.currentApp?._id]);

  // Auto-scroll to bottom on new messages (only for new messages, not when loading older)
  useEffect(() => {
    if (messagesEndRef.current && !agentStore.isLoadingMore) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [agentStore.messages.length, agentStore.isLoading]);

  // Auto-scroll when panel opens
  useEffect(() => {
    if (agentStore.isOpen && messagesEndRef.current) {
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    }
  }, [agentStore.isOpen]);

  // Focus textarea when panel opens
  useEffect(() => {
    if (agentStore.isOpen && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [agentStore.isOpen]);

  // Fetch agent config from backend
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const config = await parseService.getAgentConfig();
        agentConfigRef.current = {
          maxIterations: config.maxIterations,
        };
      } catch (error) {
        console.warn('Failed to fetch agent config, using defaults:', error);
      }
    };
    fetchConfig();
  }, []);

  // Load initial chat history when app changes
  useEffect(() => {
    const loadInitialMessages = async () => {
      const appId = appStore.currentApp?._id;
      if (!appId) return;
      
      try {
        // Use new message loading from AgentStore
        await agentStore.loadMessages(appId);
        isInitialLoadRef.current = false;
      } catch (error) {
        console.error('Failed to load chat history:', error);
      }
    };
    
    loadInitialMessages();
  }, [appStore.currentApp?._id]);

  // Infinite scroll - load more messages when scrolling to top
  const handleScroll = useCallback(async () => {
    const container = messagesContainerRef.current;
    if (!container) return;
    
    const appId = appStore.currentApp?._id;
    
    // If near top (within 50px) and has more messages
    if (
      container.scrollTop < 50 &&
      agentStore.hasMoreMessages &&
      !agentStore.isLoadingMore &&
      appId
    ) {
      const previousScrollHeight = container.scrollHeight;
      
      agentStore.setIsLoadingMore(true);
      try {
        const result = await parseService.getChatHistory(appId, {
          limit: 50,
          beforeDate: agentStore.oldestMessageDate || undefined,
        });
        
        if (result.messages.length > 0) {
          // Map to ChatMessage format
          const messages: ChatMessage[] = result.messages.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            type: 'text' as const,
            actions: m.actions,
            createdAt: m.createdAt,
          }));
          agentStore.prependMessages(messages);
          agentStore.setHasMoreMessages(result.hasMore);
          
          // Maintain scroll position after prepending
          requestAnimationFrame(() => {
            if (container) {
              const newScrollHeight = container.scrollHeight;
              container.scrollTop = newScrollHeight - previousScrollHeight;
            }
          });
        } else {
          agentStore.setHasMoreMessages(false);
        }
      } catch (error) {
        console.error('Failed to load more messages:', error);
      } finally {
        agentStore.setIsLoadingMore(false);
      }
    }
  }, []);

  // Load available models on mount
  useEffect(() => {
    const loadModels = async () => {
      if (agentStore.availableModels.length > 0) return; // Already loaded
      
      agentStore.setIsLoadingModels(true);
      try {
        const result = await parseService.getAvailableModels();
        agentStore.setAvailableModels(result.agent);
        agentStore.setSelectedModelId(result.userPreferences.agent);
      } catch (error) {
        console.error('Failed to load models:', error);
      } finally {
        agentStore.setIsLoadingModels(false);
      }
    };
    loadModels();
  }, []);

  // Handle model change
  const handleModelChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newModelId = e.target.value;
    agentStore.setSelectedModelId(newModelId);
    try {
      await parseService.setPreferredModel('agent', newModelId);
    } catch (error) {
      console.error('Failed to save model preference:', error);
    }
  };

  // Get current app context for the agent
  // Lightweight app context - no code, just metadata
  // Agent should use get_screen_code, get_datastore_code, get_custom_component_code for full details
  const getAppContext = useCallback(() => {
    // Get device dimensions
    const device = getDevice(componentStore.platform);
    const orientation = componentStore.orientation;
    const width = orientation === 'portrait' ? device.width : device.height;
    const height = orientation === 'portrait' ? device.height : device.width;
    const safeArea = orientation === 'landscape' && device.landscapeSafeArea 
      ? device.landscapeSafeArea 
      : device.safeArea;

    return {
      screens: componentStore.screens.map((s) => ({
        name: s.name,
        route: s.route,
        stores: s.stores || [],
      })),
      activeScreen: componentStore.activeScreen?.name || null,
      // Device/preview info for responsive layouts
      device: {
        id: device.id,
        name: device.name,
        width,
        height,
        orientation,
        safeArea,
        usableWidth: width - safeArea.left - safeArea.right,
        usableHeight: height - safeArea.top - safeArea.bottom,
      },
      // Only include published data stores (name and description only, no code)
      dataStores: componentStore.customDataStores
        .filter((d) => d.publishedCode)
        .map((d) => ({
          name: d.name,
          description: d.description || '',
        })),
      // Only include published custom components (props only, no code)
      customComponents: componentStore.customComponents
        .filter((c) => c.publishedCode)
        .map((c) => ({
          name: c.name,
          props: c.properties.map((p) => ({
            name: p.name,
            type: p.tsType || p.type,
            required: p.required,
          })),
          acceptsChildren: c.acceptsChildren,
          usage: `custom-${c.name}`,
        })),
      themes: themeStore.themes.map((t) => ({
        id: t.id,
        name: t.name,
        colors: t.lightTheme?.colors ? {
          primary: t.lightTheme.colors.primary,
          secondary: t.lightTheme.colors.secondary,
          tertiary: t.lightTheme.colors.tertiary,
          error: t.lightTheme.colors.error,
          background: t.lightTheme.colors.background,
          surface: t.lightTheme.colors.surface,
        } : undefined,
      })),
      currentThemeId: themeStore.activeThemeId,
      currentThemeMode: themeStore.themeMode,
      installedPackages: componentStore.installedPackages,
      plan: appStore.currentApp?.plan || null,
    };
  }, []);

  // Get conversation history to send with requests (avoids Parse relation timing issues)
  const getConversationHistory = useCallback(() => {
    return agentStore.messages
      .filter((m) => !m.id.startsWith('temp-')) // Exclude temp messages
      .filter((m) => m.type === 'text') // Only include text messages
      .map((m) => ({
        role: m.role,
        content: m.content,
        // Include actions for assistant messages so agentContinue can use them
        actions: m.actions || undefined,
      }));
  }, []);

  // Execute a single action - returns result with any created IDs
  const executeAction = useCallback(async (action: AgentAction): Promise<{ success: boolean; result?: any }> => {
    const appId = appStore.currentApp?._id;
    if (!appId) throw new Error('No app selected');

    const { tool, params } = action;
    let result: any = {};

    switch (tool) {
      // ============== Write Tools ==============
      case 'save_store': {
        const { name, description, code } = params;
        if (!name || !code) {
          throw new Error('save_store requires name and code');
        }
        
        let store = componentStore.customDataStores.find(d => d.name === name);
        const isNew = !store;
        
        if (!store) {
          store = await componentStore.createDataStore(appId, name, description || '');
        }
        
        await componentStore.updateDataStore(appId, store._id, code);
        const storePath = `src/stores/${name}.ts`;
        await editorApiService.createOrUpdateFile(storePath, code);
        
        const validationResult = await editorApiService.validateDataStore(storePath);
        if (!validationResult.valid) {
          throw new Error(`TypeScript validation failed: ${validationResult.errors?.join('; ')}`);
        }
        
        await componentStore.publishDataStore(appId, store._id);
        result = { success: true, name, isNew, message: `Store "${name}" ${isNew ? 'created' : 'updated'} and published` };
        break;
      }

      case 'save_custom_component': {
        const { name, code } = params;
        if (!name || !code) {
          throw new Error('save_custom_component requires name and code');
        }
        
        let comp = componentStore.customComponents.find(c => c.name === name);
        const isNew = !comp;
        
        if (!comp) {
          const newComp = await componentStore.createCodeBasedCustomComponent({
            name,
            draftCode: code,
            properties: [],
            acceptsChildren: false,
          });
          comp = componentStore.customComponents.find(c => c._id === newComp.id);
        }
        
        if (!comp) throw new Error(`Failed to create/find component "${name}"`);
        
        const compPath = `src/components/${name}.tsx`;
        await editorApiService.createOrUpdateFile(compPath, code);
        
        const validationResult = await editorApiService.validateComponent(compPath);
        if (!validationResult.valid) {
          throw new Error(`Validation failed: ${validationResult.errors?.join('; ')}`);
        }
        
        await componentStore.updateCustomComponent(comp._id, {
          name,
          draftCode: code,
          properties: validationResult.props,
          acceptsChildren: validationResult.acceptsChildren ?? false,
        });
        
        await componentStore.publishCustomComponent(comp._id);
        result = { success: true, name, isNew, message: `Component "${name}" ${isNew ? 'created' : 'updated'} and published` };
        break;
      }

      case 'save_screen': {
        const { name, route, stores, componentTree, rootViewStyle, lifecycle } = params;
        if (!name) {
          throw new Error('save_screen requires name');
        }
        
        let screen = componentStore.screens.find(s => s.name === name);
        const isNew = !screen;
        
        if (!screen) {
          if (!route) {
            throw new Error('New screen requires route');
          }
          const screenId = await componentStore.createScreen(name, route);
          screen = componentStore.screens.find(s => s.id === screenId);
        }
        
        if (!screen) throw new Error(`Failed to create/find screen "${name}"`);
        
        // Set active screen (required for setScreenComponents)
        componentStore.setActiveScreen(screen.id);
        
        // Only update fields that were provided
        const updates: { route?: string; stores?: string[] } = {};
        if (route !== undefined) updates.route = route;
        if (stores !== undefined) updates.stores = stores;
        
        if (Object.keys(updates).length > 0) {
          await componentStore.updateScreen(screen.id, updates);
        }
        
        // Validate stores exist if provided
        if (stores && stores.length > 0) {
          const builtInStores = ['theme', 'NavigationService'];
          const missingStores = stores.filter(
            (storeName: string) => !builtInStores.includes(storeName) && 
            !componentStore.customDataStores.find(d => d.name === storeName && d.status === 'published')
          );
          if (missingStores.length > 0) {
            throw new Error(`Stores not published: ${missingStores.join(', ')}`);
          }
        }
        
        if (componentTree !== undefined) {
          const setResult = componentStore.setScreenComponents(componentTree);
          if (!setResult.success && setResult.error) {
            throw new Error(setResult.error);
          }
        }
        
        if (rootViewStyle !== undefined) {
          componentStore.updateRootViewStyle(rootViewStyle);
        }
        
        if (lifecycle !== undefined) {
          componentStore.updateScreenLifecycleEvents(screen.id, lifecycle);
        }
        
        // Navigate to the screen
        uiStore.setActiveResource('screen', screen.id);
        componentStore.setActiveScreen(screen.id);
        componentStore.selectComponent(ROOT_VIEW_ID);
        
        result = { success: true, name, isNew, message: `Screen "${name}" ${isNew ? 'created' : 'updated'}` };
        break;
      }

      // ============== Delete Operations ==============
      case 'delete_screen': {
        const screen = componentStore.screens.find(s => s.name === params.name);
        if (!screen) {
          throw new Error(`Screen "${params.name}" not found`);
        }
        await componentStore.deleteScreen(screen.id);
        result = { success: true, message: `Screen "${params.name}" deleted` };
        break;
      }

      case 'delete_data_store': {
        const store = componentStore.customDataStores.find(d => d.name === params.name);
        if (!store) {
          throw new Error(`Data store "${params.name}" not found`);
        }
        await componentStore.deleteDataStore(appId, store._id);
        result = { success: true, message: `Data store "${params.name}" deleted` };
        break;
      }

      case 'delete_custom_component': {
        const component = componentStore.customComponents.find(c => c.name === params.name);
        if (!component) {
          throw new Error(`Custom component "${params.name}" not found`);
        }
        await componentStore.deleteCustomComponent(component._id);
        result = { success: true, message: `Custom component "${params.name}" deleted` };
        break;
      }

      // ============== Store Update Operations ==============
      case 'patch_store': {
        const store = componentStore.customDataStores.find(d => d.name === params.storeName);
        if (!store) {
          throw new Error(`Store "${params.storeName}" not found`);
        }
        
        if (!params.patches || !Array.isArray(params.patches) || params.patches.length === 0) {
          throw new Error('patches array is required and must contain at least one patch');
        }
        
        // Get current code (prefer draft, fall back to published)
        const code = store.draftCode || store.publishedCode || '';
        if (!code) {
          throw new Error(`Store "${params.storeName}" has no code to patch`);
        }
        
        // Apply patches using robust utility with string/comment-aware brace counting
        const patchResult = applyPatches(code, params.patches as Patch[]);
        
        if (!patchResult.success) {
          throw new Error(patchResult.error || 'Failed to apply patches');
        }
        
        // Save the patched code
        const patchedCode = patchResult.code!;
        await componentStore.updateDataStore(appId, store._id, patchedCode);
        const storePath = `src/stores/${params.storeName}.ts`;
        await editorApiService.createOrUpdateFile(storePath, patchedCode);
        
        // Validate TypeScript
        const validationResult = await editorApiService.validateDataStore(storePath);
        if (!validationResult.valid) {
          throw new Error(`TypeScript validation failed: ${validationResult.errors?.join('; ')}`);
        }
        
        await componentStore.publishDataStore(appId, store._id);
        
        const patchResults = params.patches.map((p: Patch) => ({
          name: p.name,
          action: p.action,
          success: true,
        }));
        
        result = {
          success: true,
          results: patchResults,
          summary: `Applied ${patchResults.length} patch(es) to store "${params.storeName}"`,
        };
        break;
      }

      // ============== Validation Operations ==============
      case 'validate_bindings': {
        const targetScreens = params.screens && params.screens.length > 0
          ? componentStore.screens.filter(s => params.screens.includes(s.name))
          : componentStore.screens;
        
        if (params.screens && params.screens.length > 0 && targetScreens.length === 0) {
          throw new Error(`None of the specified screens found: ${params.screens.join(', ')}`);
        }
        
        const errors: Array<{ screen: string; componentId: string; binding: string; error: string }> = [];
        const warnings: Array<{ screen: string; componentId: string; binding: string; warning: string }> = [];
        
        // Get published stores and their type info
        const publishedStores = componentStore.customDataStores.filter(d => d.publishedCode);
        
        // Extract property names from store code (simplified parsing)
        const getStoreProperties = (storeCode: string): string[] => {
          const properties: string[] = [];
          
          // Match observable properties: propertyName = observable(...)
          // Match computed/getters: get propertyName()
          const observableRegex = /(\w+)\s*=\s*observable/g;
          const getterRegex = /get\s+(\w+)\s*\(\)/g;
          
          let match;
          while ((match = observableRegex.exec(storeCode)) !== null) {
            properties.push(match[1]);
          }
          while ((match = getterRegex.exec(storeCode)) !== null) {
            properties.push(match[1]);
          }
          
          // Also extract from class properties (TypeScript)
          const classPropertyRegex = /^\s*(?:readonly\s+)?(\w+)\s*(?::\s*[^=]+)?\s*=/gm;
          while ((match = classPropertyRegex.exec(storeCode)) !== null) {
            if (!properties.includes(match[1])) {
              properties.push(match[1]);
            }
          }
          
          return properties;
        };
        
        const storePropertiesMap = new Map<string, string[]>();
        for (const store of publishedStores) {
          if (store.publishedCode) {
            storePropertiesMap.set(store.name, getStoreProperties(store.publishedCode));
          }
        }
        
        // Helper to recursively scan component tree
        const scanComponents = (
          components: CanvasComponent[],
          screen: { name: string; stores?: string[] }
        ) => {
          for (const comp of components) {
            // Scan props for bindings
            if (comp.props) {
              for (const [, propValue] of Object.entries(comp.props)) {
                if (typeof propValue === 'string') {
                  // Match {StoreName.property} patterns
                  const bindingRegex = /\{(\w+)\.(\w+)(?:\.[^}]*)?\}/g;
                  let match;
                  while ((match = bindingRegex.exec(propValue)) !== null) {
                    const [fullMatch, storeName, propertyName] = match;
                    
                    // Check if store is a built-in (theme, NavigationService)
                    const builtInStores = ['theme', 'NavigationService'];
                    if (builtInStores.includes(storeName)) {
                      continue; // Skip built-in stores
                    }
                    
                    // Check if store exists
                    const store = publishedStores.find(s => s.name === storeName);
                    if (!store) {
                      errors.push({
                        screen: screen.name,
                        componentId: comp.id,
                        binding: fullMatch,
                        error: `Store "${storeName}" not found or not published`,
                      });
                      continue;
                    }
                    
                    // Check if store is in screen's stores array
                    if (!screen.stores?.includes(storeName)) {
                      warnings.push({
                        screen: screen.name,
                        componentId: comp.id,
                        binding: fullMatch,
                        warning: `Store "${storeName}" not in screen's stores array`,
                      });
                    }
                    
                    // Check if property exists in store
                    const storeProperties = storePropertiesMap.get(storeName) || [];
                    if (storeProperties.length > 0 && !storeProperties.includes(propertyName)) {
                      errors.push({
                        screen: screen.name,
                        componentId: comp.id,
                        binding: fullMatch,
                        error: `Property "${propertyName}" not found in ${storeName}. Available: ${storeProperties.slice(0, 10).join(', ')}${storeProperties.length > 10 ? '...' : ''}`,
                      });
                    }
                  }
                }
              }
            }
            
            // Recurse into children
            if (comp.children && Array.isArray(comp.children)) {
              scanComponents(comp.children, screen);
            }
          }
        };
        
        // Validate each screen
        for (const screen of targetScreens) {
          scanComponents(screen.components, screen);
        }
        
        result = {
          success: true,
          valid: errors.length === 0,
          screensValidated: targetScreens.map(s => s.name),
          errors,
          warnings,
          summary: errors.length === 0
            ? `All bindings valid across ${targetScreens.length} screen(s)${warnings.length > 0 ? ` (${warnings.length} warning(s))` : ''}`
            : `Found ${errors.length} error(s) and ${warnings.length} warning(s) in ${targetScreens.length} screen(s)`,
        };
        break;
      }

      // ============== Analysis Operations ==============
      case 'get_store_impact': {
        const storeName = params.storeName;
        if (!storeName) {
          throw new Error('storeName is required');
        }
        
        const screensUsingStore: string[] = [];
        const bindingsFound: Array<{ screen: string; componentId: string; componentType: string; prop: string; binding: string }> = [];
        const methodCalls: Array<{ screen: string; componentId: string; componentType: string; event: string; call: string }> = [];
        
        // Helper to recursively scan component tree
        const scanComponents = (
          components: CanvasComponent[],
          screenName: string
        ) => {
          for (const comp of components) {
            // Scan props for bindings like {StoreName.property}
            if (comp.props) {
              for (const [propName, propValue] of Object.entries(comp.props)) {
                if (typeof propValue === 'string') {
                  // Match {StoreName.property} or {StoreName.property.nested}
                  const bindingRegex = new RegExp(`\\{${storeName}\\.([^}]+)\\}`, 'g');
                  let match;
                  while ((match = bindingRegex.exec(propValue)) !== null) {
                    bindingsFound.push({
                      screen: screenName,
                      componentId: comp.id,
                      componentType: comp.type,
                      prop: propName,
                      binding: match[0],
                    });
                  }
                }
              }
            }
            
            // Scan events for method calls like StoreName.method()
            if (comp.events) {
              for (const [eventName, eventCode] of Object.entries(comp.events)) {
                if (typeof eventCode === 'string') {
                  // Match StoreName.method() or StoreName.method(args)
                  const methodRegex = new RegExp(`${storeName}\\.([a-zA-Z_][a-zA-Z0-9_]*)\\s*\\(`, 'g');
                  let match;
                  while ((match = methodRegex.exec(eventCode)) !== null) {
                    methodCalls.push({
                      screen: screenName,
                      componentId: comp.id,
                      componentType: comp.type,
                      event: eventName,
                      call: `${storeName}.${match[1]}()`,
                    });
                  }
                }
              }
            }
            
            // Recurse into children
            if (comp.children && Array.isArray(comp.children)) {
              scanComponents(comp.children, screenName);
            }
          }
        };
        
        // Scan all screens
        for (const screen of componentStore.screens) {
          // Check if screen explicitly uses this store
          if (screen.stores?.includes(storeName)) {
            screensUsingStore.push(screen.name);
          }
          
          // Scan component tree
          scanComponents(screen.components, screen.name);
          
          // Also check lifecycle events
          if (screen.lifecycleEvents) {
            for (const [eventName, eventCode] of Object.entries(screen.lifecycleEvents)) {
              if (typeof eventCode === 'string') {
                const methodRegex = new RegExp(`${storeName}\\.([a-zA-Z_][a-zA-Z0-9_]*)\\s*\\(`, 'g');
                let match;
                while ((match = methodRegex.exec(eventCode)) !== null) {
                  methodCalls.push({
                    screen: screen.name,
                    componentId: '__lifecycle__',
                    componentType: 'Screen',
                    event: eventName,
                    call: `${storeName}.${match[1]}()`,
                  });
                }
              }
            }
          }
        }
        
        result = {
          success: true,
          storeName,
          screensUsingStore,
          bindingsFound,
          methodCalls,
          summary: `Found ${screensUsingStore.length} screen(s), ${bindingsFound.length} binding(s), ${methodCalls.length} method call(s)`,
        };
        break;
      }

      // ============== Component Update Operations ==============
      case 'patch_components': {
        const screen = componentStore.screens.find(s => s.name === params.screen);
        if (!screen) {
          throw new Error(`Screen "${params.screen}" not found`);
        }
        
        if (!params.updates || !Array.isArray(params.updates) || params.updates.length === 0) {
          throw new Error('updates array is required and must contain at least one update');
        }
        
        // Set active screen to work with components
        componentStore.setActiveScreen(screen.id);
        
        const updateResults: Array<{ componentId: string; success: boolean; error?: string }> = [];
        
        for (const update of params.updates) {
          try {
            const component = componentStore.findComponentById(update.componentId);
            if (!component) {
              throw new Error(`Component "${update.componentId}" not found in screen "${params.screen}"`);
            }
            
            // Update props if provided (merge with existing)
            if (update.props) {
              componentStore.updateComponentProps(update.componentId, update.props);
            }
            
            // Update events if provided (merge with existing)
            if (update.events) {
              const mergedEvents = { ...component.events, ...update.events };
              componentStore.updateComponentEvents(update.componentId, mergedEvents);
            }
            
            updateResults.push({ componentId: update.componentId, success: true });
          } catch (err: unknown) {
            const errorMessage = err instanceof Error ? err.message : String(err);
            updateResults.push({ componentId: update.componentId, success: false, error: errorMessage });
            // Fail fast - stop on first error
            result = {
              success: false,
              error: `Failed to update component "${update.componentId}": ${errorMessage}`,
              results: updateResults,
            };
            throw new Error(result.error);
          }
        }
        
        result = {
          success: true,
          results: updateResults,
          summary: `Updated ${updateResults.length} component(s) in screen "${params.screen}"`,
        };
        break;
      }

      // Theme Operations
      case 'create_or_update_theme': {
        // Check if theme with same name already exists
        const existingTheme = themeStore.themes.find(t => t.name === params.name);
        const newTheme = createThemeFromColors(params.name, params.colors, params.roundness);
        
        if (existingTheme && existingTheme.id !== 'default') {
          // Update existing theme
          await parseService.updateTheme(appId, existingTheme.id, {
            name: params.name,
            theme: {
              lightTheme: newTheme.lightTheme,
              darkTheme: newTheme.darkTheme,
            },
          });
          await themeStore.fetchThemes(appId);
          // Apply the updated theme
          await themeStore.setActiveTheme(existingTheme.id);
          result = { success: true, themeId: existingTheme.id, action: 'updated', message: `Theme "${params.name}" updated and applied` };
        } else {
          // Create new theme
          const themeId = await themeStore.saveTheme(newTheme);
          // Auto-apply the new theme
          await themeStore.setActiveTheme(themeId);
          result = { success: true, themeId, action: 'created', message: `Theme "${params.name}" created and applied` };
        }
        break;
      }

      case 'delete_theme':
        await themeStore.deleteTheme(params.themeId);
        break;

      case 'set_theme_mode':
        await themeStore.setThemeMode(params.mode);
        break;

      // Package Operations
      case 'install_package':
        await editorApiService.installPackage(params.name, params.isDev);
        await componentStore.fetchInstalledPackages();
        break;

      case 'remove_package':
        await editorApiService.removePackage(params.name);
        await componentStore.fetchInstalledPackages();
        break;

      // Snapshot Operations
      case 'create_snapshot':
        await parseService.createSnapshot(appId, params.message);
        result = { success: true, message: `Snapshot created: ${params.message}` };
        break;

      case 'revert_to_snapshot':
        await parseService.restoreSnapshot(appId, params.snapshotId);
        result = { success: true, message: 'Snapshot restored successfully' };
        break;

      // Read-only operations
      case 'get_app_context':
        result = getAppContext();
        break;

      case 'get_component_reference': {
        const reference = await parseService.getComponentReference(params.components);
        result = reference;
        break;
      }

      case 'get_expo_plugin_reference': {
        const reference = await parseService.getExpoPluginReference(params.plugins);
        result = reference;
        break;
      }

      case 'get_navigation_map': {
        result = await parseService.agentGetNavigationMap(appId);
        break;
      }

      // Read tools
      case 'get_app_logs': {
        // Executed on backend - call Parse cloud function
        const limit = Math.min(params.limit || 20, 100);
        const logsResult = await parseService.agentGetAppLogs(appId, limit);
        
        // Enhance logs with source mapping and suggestions
        if (logsResult.logs && Array.isArray(logsResult.logs)) {
          const enhancedLogs = logsResult.logs.map((log: { level?: string; message?: string; timestamp?: string }) => {
            const enhanced: {
              level?: string;
              message?: string;
              timestamp?: string;
              source?: { type: string; name: string; componentId?: string };
              binding?: string;
              suggestion?: string;
            } = { ...log };
            
            const message = log.message || '';
            
            // Try to extract source from stack trace patterns
            // Pattern: at ScreenName (src/screens/ScreenNameScreen.tsx:123)
            const screenMatch = message.match(/at (\w+)\s*\(src\/screens\/(\w+)Screen\.tsx:(\d+)/);
            if (screenMatch) {
              enhanced.source = { type: 'screen', name: screenMatch[2] };
            }
            
            // Pattern: at StoreMethod (src/stores/StoreName.ts:123)
            const storeMatch = message.match(/at (\w+)\s*\(src\/stores\/(\w+)\.ts:(\d+)/);
            if (storeMatch) {
              enhanced.source = { type: 'store', name: storeMatch[2] };
            }
            
            // Try to extract binding from error message
            // Pattern: Cannot read property 'X' of undefined or null
            const propMatch = message.match(/Cannot read propert(?:y|ies) ['"]?(\w+)['"]? of (undefined|null)/i);
            if (propMatch) {
              // Look for binding pattern in nearby context
              const bindingMatch = message.match(/\{(\w+)\.(\w+)/);
              if (bindingMatch) {
                enhanced.binding = `{${bindingMatch[1]}.${bindingMatch[2]}}`;
              }
              enhanced.suggestion = propMatch[2] === 'undefined'
                ? `Property "${propMatch[1]}" accessed on undefined. Check if the store/object is initialized.`
                : `Property "${propMatch[1]}" accessed on null. Add null check or default value.`;
            }
            
            // Pattern: X is not a function
            const funcMatch = message.match(/(\w+) is not a function/i);
            if (funcMatch) {
              enhanced.suggestion = `"${funcMatch[1]}" is not a function. Check method name spelling or if the store is properly imported.`;
            }
            
            // Pattern: undefined is not an object
            if (message.includes('undefined is not an object')) {
              enhanced.suggestion = 'Accessing property on undefined value. Verify the object exists before accessing.';
            }
            
            // Pattern: Network request failed
            if (message.includes('Network request failed')) {
              enhanced.suggestion = 'Network error. Check internet connection and API endpoint URL.';
            }
            
            return enhanced;
          });
          
          result = {
            ...logsResult,
            logs: enhancedLogs,
            errorCount: enhancedLogs.filter((l: { level?: string }) => l.level === 'error').length,
          };
        } else {
          result = logsResult;
        }
        break;
      }

      case 'clear_app_logs': {
        await parseService.clearAppLogs(appId);
        result = { success: true, message: 'App logs cleared' };
        break;
      }

      case 'get_dokku_logs': {
        const lines = Math.min(params.lines || 100, 500);
        result = await parseService.agentGetDokkuLogs(appId, lines);
        break;
      }

      case 'build_check': {
        result = await parseService.agentBuildCheck(appId);
        break;
      }

      case 'lint_code': {
        result = await parseService.agentLint(appId, params.path);
        break;
      }

      // Database inspection tools
      case 'get_database_schema': {
        result = await parseService.agentGetDatabaseSchema(appId);
        break;
      }

      case 'query_database': {
        result = await parseService.agentQueryDatabase(appId, {
          className: params.className,
          where: params.where,
          limit: params.limit,
          skip: params.skip,
          order: params.order,
          keys: params.keys,
          include: params.include,
        });
        break;
      }

      case 'validate_schema': {
        // Get database schema from deployed app
        const schemaResult = await parseService.agentGetDatabaseSchema(appId);
        if (!schemaResult.success || !schemaResult.classes) {
          throw new Error('Failed to fetch database schema. Is the app deployed?');
        }
        
        // Map Parse schema by class name
        const parseSchemaMap = new Map<string, Record<string, string>>();
        for (const cls of schemaResult.classes) {
          parseSchemaMap.set(cls.className, cls.fields);
        }
        
        // Type mapping from Parse types to TypeScript types
        const parseToTsType = (parseType: string): { types: string[]; suggestion?: string } => {
          // Returns array of compatible TS types and optional fix suggestion
          if (parseType === 'String') return { types: ['string'] };
          if (parseType === 'Number') return { types: ['number'] };
          if (parseType === 'Boolean') return { types: ['boolean'] };
          if (parseType === 'Date') return { types: ['Date', 'string'], suggestion: 'Use Date type or string for ISO format' };
          if (parseType === 'Array') return { types: ['any[]', 'Array<any>', 'array'], suggestion: 'Use typed array like string[] or Array<T>' };
          if (parseType === 'Object') return { types: ['object', 'Record<string, any>'], suggestion: 'Use Record<string, any> or a typed interface' };
          if (parseType === 'File') return { types: ['any', 'object', 'file'], suggestion: 'Parse.File object with url() method' };
          if (parseType.startsWith('Pointer<')) {
            const targetClass = parseType.match(/Pointer<(\w+)>/)?.[1] || 'unknown';
            return { types: ['any', 'object', 'pointer'], suggestion: `Pointer to ${targetClass}. Access via .get("fieldName") or include in query` };
          }
          if (parseType.startsWith('Relation<')) {
            const targetClass = parseType.match(/Relation<(\w+)>/)?.[1] || 'unknown';
            return { types: ['any', 'object', 'relation'], suggestion: `Relation to ${targetClass}. Query via relation.query()` };
          }
          return { types: ['any'] };
        };
        
        // Validate each published store
        const storeValidations = [];
        const publishedStores = componentStore.customDataStores.filter(d => d.publishedCode && d.typeMap);
        
        for (const store of publishedStores) {
          const issues: Array<{ field: string; issue: string; details: string; suggestion?: string }> = [];
          
          // Try to infer class name from store name (e.g., ProductStore -> Product)
          const inferredClassName = store.name.replace(/Store$/, '');
          const parseFields = parseSchemaMap.get(inferredClassName);
          
          if (!parseFields) {
            // No matching Parse class - might be intentional (local-only store)
            storeValidations.push({
              storeName: store.name,
              parseClass: inferredClassName,
              hasParseClass: false,
              issues: [],
              valid: true, // Not having a Parse class is valid for local stores
              note: `No Parse class "${inferredClassName}" found. Store may be local-only.`
            });
            continue;
          }
          
          const typeMap = store.typeMap as { properties?: Array<{ name: string; type: string }> } | undefined;
          if (!typeMap?.properties) continue;
          
          // Check each store property against Parse schema
          for (const prop of typeMap.properties) {
            // Skip common local-only properties
            if (['loading', 'error', 'isLoading', 'isFetching'].includes(prop.name)) continue;
            
            const parseType = parseFields[prop.name];
            if (!parseType) {
              // Field exists in store but not in Parse - might be intentional
              continue;
            }
            
            // Check type compatibility
            const typeInfo = parseToTsType(parseType);
            const storeType = prop.type.replace(/\s/g, '').toLowerCase();
            const isCompatible = typeInfo.types.some(ct => 
              storeType.includes(ct.toLowerCase()) || 
              storeType === 'any' ||
              ct === 'any'
            );
            
            if (!isCompatible) {
              issues.push({
                field: prop.name,
                issue: 'type_mismatch',
                details: `Store type "${prop.type}" vs Parse type "${parseType}"`,
                suggestion: typeInfo.suggestion || `Change store type to match Parse: ${typeInfo.types[0]}`,
              });
            }
          }
          
          // Check for Parse fields not in store
          const storeProps = new Set(typeMap.properties.map(p => p.name));
          const builtInFields = ['objectId', 'createdAt', 'updatedAt', 'ACL'];
          for (const [fieldName, fieldType] of Object.entries(parseFields)) {
            if (builtInFields.includes(fieldName)) continue;
            if (!storeProps.has(fieldName)) {
              const typeInfo = parseToTsType(fieldType as string);
              issues.push({
                field: fieldName,
                issue: 'missing_in_store',
                details: `Parse field "${fieldName}" (${fieldType}) not found in store`,
                suggestion: `Add property: ${fieldName}: ${typeInfo.types[0]}${typeInfo.suggestion ? ` (${typeInfo.suggestion})` : ''}`,
              });
            }
          }
          
          storeValidations.push({
            storeName: store.name,
            parseClass: inferredClassName,
            hasParseClass: true,
            issues,
            valid: issues.length === 0
          });
        }
        
        const allValid = storeValidations.every(v => v.valid);
        result = {
          success: true,
          allValid,
          storeCount: publishedStores.length,
          validations: storeValidations,
          summary: allValid 
            ? 'All stores pass schema validation' 
            : `${storeValidations.filter(v => !v.valid).length} store(s) have schema issues`
        };
        break;
      }

      // Search across all code
      case 'search_code': {
        const query = (params.query || '').toLowerCase();
        const scope = params.scope || 'all';
        // contextLines: number of lines before/after match (default: 1, max: 20)
        const contextLines = Math.min(Math.max(params.contextLines || 1, 1), 20);
        
        if (!query) {
          throw new Error('query is required');
        }
        
        const matches: Array<{
          file: string;
          type: 'screen' | 'store' | 'customComponent';
          line: number;
          context: string;
          matchType: string;
        }> = [];
        
        // Helper to detect match type
        const detectMatchType = (line: string, query: string): string => {
          if (line.includes('import ')) return 'import';
          if (line.match(/on[A-Z]\w*\s*[:=]/)) return 'event';
          if (line.includes('{') && line.includes('}') && line.includes(query)) return 'binding';
          if (line.match(/^\s*(get\s+)?[a-zA-Z_]\w*\s*\(/)) return 'method';
          if (line.match(/^\s*[a-zA-Z_]\w*\s*[:=]/)) return 'property';
          return 'other';
        };
        
        // Helper to search in code
        const searchInCode = (code: string, fileName: string, fileType: 'screen' | 'store' | 'customComponent') => {
          const lines = code.split('\n');
          lines.forEach((line, idx) => {
            if (line.toLowerCase().includes(query)) {
              // Get context (contextLines before and after)
              const start = Math.max(0, idx - contextLines);
              const end = Math.min(lines.length - 1, idx + contextLines);
              const contextSnippet = lines.slice(start, end + 1).map((l, i) => {
                const lineNum = start + i + 1;
                return `${lineNum}| ${l}`;
              }).join('\n');
              
              matches.push({
                file: fileName,
                type: fileType,
                line: idx + 1,
                context: contextSnippet.trim(),
                matchType: detectMatchType(line, params.query),
              });
            }
          });
        };
        
        // Search screens (generated code)
        if (scope === 'all' || scope === 'screens') {
          const { CodeGenerator } = await import('../utils/CodeGenerator');
          const publishedStores = componentStore.customDataStores.filter(d => d.publishedCode);
          const publishedComponents = componentStore.customComponents.filter(c => c.publishedCode);
          
          for (const screen of componentStore.screens) {
            const code = CodeGenerator.generateScreenFile(screen, publishedStores, publishedComponents);
            searchInCode(code, screen.name, 'screen');
          }
        }
        
        // Search stores
        if (scope === 'all' || scope === 'stores') {
          for (const store of componentStore.customDataStores) {
            if (store.publishedCode) {
              searchInCode(store.publishedCode, store.name, 'store');
            }
          }
        }
        
        // Search custom components
        if (scope === 'all' || scope === 'customComponents') {
          for (const comp of componentStore.customComponents) {
            if (comp.publishedCode) {
              searchInCode(comp.publishedCode, comp.name, 'customComponent');
            }
          }
        }
        
        // Group by file for summary
        const byFile = matches.reduce((acc, m) => {
          const key = `${m.type}:${m.file}`;
          if (!acc[key]) acc[key] = [];
          acc[key].push(m);
          return acc;
        }, {} as Record<string, typeof matches>);
        
        result = {
          query: params.query,
          scope,
          totalMatches: matches.length,
          fileCount: Object.keys(byFile).length,
          matches,
          summary: {
            screens: matches.filter(m => m.type === 'screen').length,
            stores: matches.filter(m => m.type === 'store').length,
            customComponents: matches.filter(m => m.type === 'customComponent').length,
          },
        };
        break;
      }

      // Unified code retrieval tool
      case 'get_code': {
        const { CodeGenerator } = await import('../utils/CodeGenerator');
        const publishedStores = componentStore.customDataStores.filter(d => d.publishedCode);
        const publishedComponents = componentStore.customComponents.filter(c => c.publishedCode);
        
        // Helper to slice code by line range (1-indexed, inclusive)
        const sliceByLineRange = (code: string, lineRange?: { start?: number; end?: number }) => {
          if (!lineRange || (!lineRange.start && !lineRange.end)) {
            return code;
          }
          const lines = code.split('\n');
          const start = Math.max((lineRange.start || 1) - 1, 0);
          const end = Math.min(lineRange.end || lines.length, lines.length);
          const sliced = lines.slice(start, end);
          // Include line numbers for context
          return sliced.map((line, i) => `${start + i + 1}| ${line}`).join('\n');
        };
        
        const lineRange = params.lineRange;
        
        const resultData: {
          screens?: Array<unknown>;
          stores?: Array<unknown>;
          customComponents?: Array<unknown>;
        } = {};
        
        // Collect screen names to fetch
        let screenNames: string[] = params.screens || [];
        
        // Add screens using a specific store
        if (params.screensUsingStore) {
          const storeName = params.screensUsingStore;
          const screensWithStore = componentStore.screens
            .filter(s => s.stores?.includes(storeName))
            .map(s => s.name);
          screenNames = [...new Set([...screenNames, ...screensWithStore])];
        }
        
        // Fetch screens
        if (screenNames.length > 0) {
          resultData.screens = screenNames.map((name: string) => {
            const screen = componentStore.screens.find(s => s.name === name);
            if (!screen) {
              return { name, error: `Screen "${name}" not found` };
            }
            const fullCode = CodeGenerator.generateScreenFile(screen, publishedStores, publishedComponents);
            return {
              name: screen.name,
              route: screen.route,
              stores: screen.stores || [],
              componentTree: lineRange ? undefined : screen.components, // Skip tree when fetching snippet
              generatedCode: sliceByLineRange(fullCode, lineRange),
              ...(lineRange && { lineRange: { start: lineRange.start, end: lineRange.end } }),
            };
          });
        }
        
        // Fetch stores
        if (params.stores && params.stores.length > 0) {
          resultData.stores = params.stores.map((name: string) => {
            const store = componentStore.customDataStores.find(d => d.name === name);
            if (!store || !store.publishedCode) {
              return { name, error: `Store "${name}" not found or not published` };
            }
            return {
              name: store.name,
              description: store.description || '',
              code: sliceByLineRange(store.publishedCode, lineRange),
              ...(lineRange && { lineRange: { start: lineRange.start, end: lineRange.end } }),
            };
          });
        }
        
        // Fetch custom components
        if (params.customComponents && params.customComponents.length > 0) {
          resultData.customComponents = params.customComponents.map((name: string) => {
            const comp = componentStore.customComponents.find(c => c.name === name);
            if (!comp || !comp.publishedCode) {
              return { name, error: `Component "${name}" not found or not published` };
            }
            return {
              name: comp.name,
              props: comp.properties,
              acceptsChildren: comp.acceptsChildren,
              code: sliceByLineRange(comp.publishedCode, lineRange),
              ...(lineRange && { lineRange: { start: lineRange.start, end: lineRange.end } }),
            };
          });
        }
        
        result = resultData;
        break;
      }

      // ============== UI Interaction Tools ==============
      case 'select_screen': {
        const screen = componentStore.screens.find(s => s.name === params.screenName);
        if (!screen) {
          throw new Error(`Screen "${params.screenName}" not found`);
        }
        // Match the behavior of clicking a screen in the files panel
        uiStore.setActiveResource('screen', screen.id);
        componentStore.setActiveScreen(screen.id);
        componentStore.selectComponent(ROOT_VIEW_ID);
        result = { success: true, message: `Selected screen "${params.screenName}"` };
        break;
      }

      case 'refresh_iframe': {
        const refreshed = uiStore.refreshIframe();
        if (!refreshed) {
          result = { success: false, message: 'No preview iframe available to refresh' };
        } else {
          // Wait for iframe to finish loading (max 60 seconds)
          const startTime = Date.now();
          const timeout = 60000; // 60 seconds
          while (uiStore.canvas.iframeLoading && Date.now() - startTime < timeout) {
            await new Promise(resolve => setTimeout(resolve, 200));
          }
          if (uiStore.canvas.iframeLoading) {
            result = { success: false, message: 'Iframe refresh timed out after 60 seconds' };
          } else {
            result = { success: true, message: 'Preview iframe refreshed and loaded' };
          }
        }
        break;
      }

      case 'wait': {
        const seconds = Math.min(Math.max(params.seconds || 1, 1), 10);
        await new Promise(resolve => setTimeout(resolve, seconds * 1000));
        result = { success: true, message: `Waited ${seconds} seconds` };
        break;
      }

      case 'take_screenshot': {
        // Dynamically import to avoid circular dependencies
        const { captureScreenshot, getCurrentDeviceDimensions } = await import('../utils/screenshotCapture');
        const screenshotResult = await captureScreenshot();
        
        if (!screenshotResult.success) {
          // Screenshot failed - run build check to get errors
          const buildResult = await parseService.agentBuildCheck(appId);
          if (!buildResult.success) {
            // Build also failed - return build errors to agent
            result = {
              success: false,
              message: 'Screenshot failed. Build check also failed with errors:',
              buildErrors: buildResult.errors || buildResult.output,
            };
          } else {
            // Build succeeded but screenshot still failed
            result = {
              success: false,
              message: `Screenshot failed: ${screenshotResult.error || 'Unknown error'}. Build check passed - the app may need a refresh.`,
            };
          }
          break;
        }
        
        // Save screenshot to Parse
        const screenName = componentStore.activeScreen?.name || 'Unknown';
        const { width, height } = getCurrentDeviceDimensions();
        
        const savedScreenshot = await parseService.saveScreenshot(
          appId,
          screenshotResult.imageData!,
          screenName,
          width,
          height
        );
        
        result = {
          success: true,
          screenshotId: savedScreenshot.screenshotId,
          url: savedScreenshot.url,
          base64: savedScreenshot.base64, // Include base64 for agent
          screenName,
          width,
          height,
          message: `Screenshot captured: ${screenName} (${width}x${height})`,
        };
        break;
      }

      case 'get_device_info': {
        const { getDevice } = await import('../config/devices');
        const device = getDevice(componentStore.platform);
        const orientation = componentStore.orientation;
        
        // Calculate dimensions based on orientation
        const width = orientation === 'portrait' ? device.width : device.height;
        const height = orientation === 'portrait' ? device.height : device.width;
        
        // Get safe area based on orientation
        const safeArea = orientation === 'landscape' && device.landscapeSafeArea 
          ? device.landscapeSafeArea 
          : device.safeArea;
        
        // Calculate usable height (height minus safe areas)
        const usableHeight = height - safeArea.top - safeArea.bottom;
        const usableWidth = width - safeArea.left - safeArea.right;
        
        result = {
          success: true,
          deviceId: device.id,
          deviceName: device.name,
          category: device.category,
          width,
          height,
          scale: device.scale,
          safeArea,
          orientation,
          usableWidth,
          usableHeight,
          statusBarHeight: orientation === 'landscape' && device.landscapeStatusBarHeight 
            ? device.landscapeStatusBarHeight 
            : device.statusBarHeight,
          cornerRadius: device.cornerRadius,
          hasDynamicIsland: device.hasDynamicIsland || false,
          hasNotch: device.hasNotch || false,
        };
        break;
      }

      // DISABLED: reset_context tool - agent should not be able to clear conversation history
      // case 'reset_context': {
      //   // Clear all chat messages - gives agent a completely fresh context
      //   await agentStore.clearAllMessages(appId);
      //   result = { 
      //     success: true, 
      //     message: `Context cleared. Chat history deleted. Call get_app_context to get fresh state.`,
      //     reason: params.reason,
      //   };
      //   break;
      // }

      case 'add_to_wishlist': {
        console.log(`[TOOL] Adding wishlist item: ${params.category}`);
        
        // Create AgentWishList object using Parse SDK
        const AgentWishList = Parse.Object.extend('AgentWishList');
        const wish = new AgentWishList();
        
        // Get current app and user
        const app = new Parse.Object('App');
        app.id = appId;
        
        const currentUser = await Parse.User.currentAsync();
        if (!currentUser) {
          throw new Error('User not logged in');
        }
        
        // Get current model from agentStore
        const model = agentStore.selectedModelId || 'unknown';
        
        // Set all fields
        wish.set('category', params.category);
        wish.set('description', params.description);
        wish.set('context', params.context);
        wish.set('relatedTool', params.relatedTool || null);
        wish.set('priority', params.priority);
        wish.set('model', model);
        wish.set('app', app);
        wish.set('user', currentUser);
        wish.set('status', 'open');
        
        // Set ACL - user can read/write, developer role can read
        const acl = new Parse.ACL(currentUser);
        acl.setRoleReadAccess('developer', true);
        wish.setACL(acl);
        
        await wish.save();
        
        console.log(`[TOOL] Wishlist item saved: ${wish.id}`);
        result = {
          success: true,
          wishId: wish.id,
          message: `Wish logged: ${params.category} - ${params.description.substring(0, 50)}...`
        };
        break;
      }

      case 'request_human_action': {
        // This tool returns immediately but queue waits for human response
        result = {
          awaiting_human: true,
          action: params.action,
          reason: params.reason,
          message: 'Waiting for user to complete or skip this action'
        };
        break;
      }

      case 'generate_image': {
        // Generate image using fal.ai and save to app assets
        const { prompt, width = 256, height = 256 } = params;
        
        if (!prompt) {
          throw new Error('Prompt is required for image generation');
        }
        
        // Call the generateImage cloud function
        const imageResult = await parseService.generateImage({
          prompt,
          width,
          height,
        });
        
        // Generate filename and upload to app assets (for organization/browsing)
        const filename = `ai-generated-${Date.now()}.png`;
        await editorApiService.uploadAsset(filename, imageResult.base64);
        
        result = {
          success: true,
          filename,
          url: imageResult.url, // Parse file URL - use this in components
          message: `Image generated. Use url in source prop: source={{ uri: "${imageResult.url}" }}`,
        };
        break;
      }

      case 'search_icons': {
        // Search MaterialCommunityIcons
        const searchResult = await parseService.searchIcons({
          query: params.query,
          category: params.category,
          limit: params.limit,
        });
        result = searchResult;
        break;
      }

      default:
        console.warn(`Unknown tool: ${tool}`);
    }
    
    return { success: true, result };
  }, [getAppContext]);

  // Pre-execution validation - basic checks before executing
  const validateActionBeforeExecution = useCallback((action: AgentAction): { valid: boolean; error?: string; suggestion?: string } => {
    const { tool, params } = action;
    
    // Validate compound tool parameters
    if (tool === 'create_or_update_data_store') {
      if (!params.name || !params.code) {
        return {
          valid: false,
          error: 'Missing required parameters: name and code',
          suggestion: 'Provide both name and code for the data store'
        };
      }
    }
    
    if (tool === 'create_or_update_screen') {
      if (!params.name || !params.route || !params.componentTree) {
        return {
          valid: false,
          error: 'Missing required parameters: name, route, and componentTree',
          suggestion: 'Provide name, route, and componentTree for the screen'
        };
      }
    }
    
    // Theme validation
    if (tool === 'create_theme' && params.name) {
      const existingTheme = themeStore.themes.find(t => t.name === params.name);
      if (existingTheme) {
        return {
          valid: false,
          error: `Theme "${params.name}" already exists`,
          suggestion: `Use update_theme with themeId "${existingTheme.id}" instead`
        };
      }
    }
    
    return { valid: true };
  }, []);

  // ==================== UNIFIED QUEUE PROCESSOR ====================
  // Single function that processes the tool queue with strict ordering.
  // Handles: read tools, approval, auto-confirm, failures, and continuation.
  const processQueue = useCallback(async (appId: string): Promise<void> => {
    // Check if stopped
    if (agentStore.isStopped) {
      return;
    }

    // Get current pending item
    const currentItem = agentStore.currentQueueItem;
    if (!currentItem) {
      // No pending items - check for queued items to promote
      const nextItem = agentStore.promoteNextInQueue();
      if (!nextItem) {
        // Queue is empty - call agentContinue to check if more work needed
        await handleQueueComplete(appId);
        return;
      }
      // Continue processing with newly promoted item
      await processQueue(appId);
      return;
    }

    // Determine if we should auto-execute
    // Some tools ALWAYS require approval regardless of auto-confirm setting
    const isRead = agentStore.isReadTool(currentItem.tool);
    const needsMandatoryApproval = agentStore.requiresMandatoryApproval(currentItem.tool);
    const shouldAutoExecute = !needsMandatoryApproval && (isRead || agentStore.autoConfirm);

    if (!shouldAutoExecute) {
      // Need user approval - set phase and wait
      agentStore.setPhase('awaiting_approval');
      agentStore.isProcessingQueue = false;
      return;
    }

    // Auto-execute this tool
    agentStore.setPhase('implementing');
    agentStore.updateQueueItemStatus(currentItem.id, 'executing');

    // Update message status to approved (executing)
    const message = agentStore.messages.find(m => m.id === currentItem.messageId);
    if (message?.tool) {
      await agentStore.updateMessage(currentItem.messageId, {
        tool: { ...message.tool, status: 'approved' },
      });
    }

    try {
      // Execute the tool
      console.log(`[QUEUE] Executing: ${currentItem.tool}`);
      const action: AgentAction = {
        id: currentItem.id,
        tool: currentItem.tool,
        params: currentItem.params,
        description: currentItem.description,
      };
      const result = await executeAction(action);

      // Update queue item and message status
      agentStore.updateQueueItemStatus(currentItem.id, 'executed');
      if (message?.tool) {
        await agentStore.updateMessage(currentItem.messageId, {
          tool: { ...message.tool, status: 'executed', result: result.result },
        });
      }

      console.log(`[QUEUE] Completed: ${currentItem.tool}`);
      
      // Check if stopped during execution
      if (agentStore.isStopped) {
        return;
      }

      // Promote next item and continue
      const nextItem = agentStore.promoteNextInQueue();
      if (nextItem) {
        // Update the next message to pending status
        const nextMessage = agentStore.messages.find(m => m.id === nextItem.messageId);
        if (nextMessage?.tool) {
          await agentStore.updateMessage(nextItem.messageId, {
            tool: { ...nextMessage.tool, status: 'pending' },
          });
        }
        await processQueue(appId);
      } else {
        // Queue complete - check with LLM for more work
        await handleQueueComplete(appId);
      }
    } catch (error: any) {
      console.error(`[QUEUE] Failed: ${currentItem.tool} - ${error.message}`);
      
      // Build error message, including generated code if available (for debugging)
      let errorMessage = error.message;
      if (error.generatedCode) {
        errorMessage = `${error.message}\n\n--- Generated Code (for debugging) ---\n${error.generatedCode}`;
      }
      
      // Update queue item and message status to failed
      agentStore.updateQueueItemStatus(currentItem.id, 'failed');
      if (message?.tool) {
        await agentStore.updateMessage(currentItem.messageId, {
          tool: { ...message.tool, status: 'failed', error: errorMessage },
        });
      }

      // Cancel all remaining queued items
      await cancelQueueAndNotifyLLM(appId, currentItem, errorMessage, false);
    }
  }, [executeAction]);

  // Handle queue completion - call agentContinue to check for more work
  const handleQueueComplete = useCallback(async (appId: string) => {
    agentStore.setPhase('continuing');
    agentStore.isProcessingQueue = false;

    try {
      // Collect results from executed tools
      const executedItems = agentStore.toolQueue.filter(t => t.status === 'executed');
      const toolResults = executedItems.map(item => {
        const message = agentStore.messages.find(m => m.id === item.messageId);
        return {
          id: item.id,
          success: true,
          result: message?.tool?.result || { executed: true },
        };
      });

      if (toolResults.length === 0) {
        // No tools were executed - just finish
        agentStore.setPhase('done');
        setTimeout(() => agentStore.setPhase('idle'), 2000);
        return;
      }

      const continueResponse = await parseService.agentContinue(
        appId,
        toolResults,
        getAppContext(),
        getConversationHistory(),
        undefined, // appLogs
        agentStore.selectedModelId || undefined
      );

      if (agentStore.isStopped) {
        return;
      }

      if (continueResponse.actions && continueResponse.actions.length > 0) {
        // More actions from LLM - add to queue
        await addActionsToQueue(appId, continueResponse.actions);
        await processQueue(appId);
      } else {
        // No more actions - done
        // Note: Backend already saved this message in agentContinue, just add to local state
        if (continueResponse.message && continueResponse.assistantMessage) {
          agentStore.addMessage({
            id: continueResponse.assistantMessage.id,
            role: 'assistant',
            content: continueResponse.message,
            type: 'text',
            createdAt: new Date(continueResponse.assistantMessage.createdAt),
          });
        }
        agentStore.setPhase('done');
        agentStore.clearQueue();
        setTimeout(() => agentStore.setPhase('idle'), 2000);
      }
    } catch (error: any) {
      console.error('[QUEUE] Continue error:', error);
      agentStore.setPhase('done');
      setTimeout(() => agentStore.setPhase('idle'), 2000);
    }
  }, [getAppContext, getConversationHistory]);

  // Cancel queue and notify LLM about failure/denial/stop
  const cancelQueueAndNotifyLLM = useCallback(async (
    appId: string,
    failedItem: { id: string; tool: string; params: Record<string, any> } | null,
    errorMessage: string,
    isDenied: boolean
  ) => {
    // Cancel all remaining queued items
    const cancelledTools = agentStore.cancelRemainingQueue();
    
    // Update cancelled message statuses
    for (const item of agentStore.toolQueue.filter(t => t.status === 'cancelled')) {
      const message = agentStore.messages.find(m => m.id === item.messageId);
      if (message?.tool) {
        await agentStore.updateMessage(item.messageId, {
          tool: { ...message.tool, status: 'cancelled' },
        });
      }
    }

    // Notify LLM about the failure/denial
    agentStore.setPhase('continuing');
    
    try {
      let errorDetails = errorMessage;
      if (cancelledTools.length > 0) {
        errorDetails += `\n\nThe following queued tools were cancelled: ${cancelledTools.join(', ')}`;
      }

      // Fetch logs for debugging (only on failure, not denial)
      if (!isDenied && failedItem) {
        try {
          const [appLogsResult, containerLogsResult] = await Promise.all([
            parseService.agentGetAppLogs(appId, 100).catch(() => ({ logs: '' })),
            parseService.agentGetDokkuLogs(appId, 100).catch(() => ({ logs: '' })),
          ]);
          if (appLogsResult.logs) {
            errorDetails += `\n\n--- App Logs (last 100) ---\n${appLogsResult.logs}`;
          }
          if (containerLogsResult.logs) {
            errorDetails += `\n\n--- Container Logs (last 100) ---\n${containerLogsResult.logs}`;
          }
        } catch (logErr) {
          console.warn('Failed to fetch logs:', logErr);
        }
      }

      const toolResults = [{
        id: failedItem?.id || 'stop',
        tool: failedItem?.tool || 'stop',
        success: false,
        error: errorDetails,
      }];

      const continueResponse = await parseService.agentContinue(
        appId,
        toolResults,
        getAppContext(),
        getConversationHistory(),
        undefined, // appLogs
        agentStore.selectedModelId || undefined
      );

      if (agentStore.isStopped) {
        return;
      }

      if (continueResponse.actions && continueResponse.actions.length > 0) {
        // LLM wants to retry/recover - add new actions to queue
        agentStore.clearQueue();
        await addActionsToQueue(appId, continueResponse.actions);
        await processQueue(appId);
      } else {
        // LLM gave up or provided a message
        // Note: Backend already saved this message in agentContinue, just add to local state
        if (continueResponse.message && continueResponse.assistantMessage) {
          agentStore.addMessage({
            id: continueResponse.assistantMessage.id,
            role: 'assistant',
            content: continueResponse.message,
            type: 'text',
            createdAt: new Date(continueResponse.assistantMessage.createdAt),
          });
        }
        agentStore.setPhase('done');
        agentStore.clearQueue();
        setTimeout(() => agentStore.setPhase('idle'), 2000);
      }
    } catch (error: any) {
      console.error('[QUEUE] Failed to notify LLM:', error);
      agentStore.setPhase('done');
      agentStore.clearQueue();
      setTimeout(() => agentStore.setPhase('idle'), 2000);
    }
  }, [getAppContext, getConversationHistory]);

  // Add actions to the queue and create corresponding messages
  const addActionsToQueue = useCallback(async (appId: string, actions: AgentAction[]) => {
    const queueItems: Array<Omit<import('../stores/AgentStore').QueueItem, 'status'>> = [];

    for (let i = 0; i < actions.length; i++) {
      const action = actions[i];
      const isFirst = i === 0 && !agentStore.hasQueuedWork && queueItems.length === 0;
      const status = isFirst ? 'pending' : 'queued';

      // Create message for this tool
      // Store action.id (from Claude's API) so backend can match results to tool_calls
      const toolMessage = await agentStore.saveMessage(appId, {
        role: 'assistant',
        content: action.description || action.tool,
        type: 'tool_call',
        tool: {
          id: action.id, // Original tool_call ID from Claude
          name: action.tool,
          params: action.params,
          status,
        },
      });

      if (toolMessage) {
        queueItems.push({
          id: action.id || toolMessage.id,
          tool: action.tool,
          params: action.params,
          description: action.description || action.tool,
          messageId: toolMessage.id,
        });
      }
    }

    agentStore.enqueueTools(queueItems);
  }, []);
  // ==================== END UNIFIED QUEUE PROCESSOR ====================


  // Handle tool approval - validate, update status, and process queue
  const handleToolApprove = useCallback(async (message: ChatMessage) => {
    if (!message.tool) return;
    const appId = appStore.currentApp?._id;
    if (!appId) return;

    console.log(`[QUEUE] User APPROVED: ${message.tool.name}`);

    // Find the queue item
    const queueItem = agentStore.currentQueueItem;
    if (!queueItem || queueItem.messageId !== message.id) {
      console.warn('[QUEUE] Approved message not found in queue');
      return;
    }

    // Build action object for validation
    const action: AgentAction = {
      id: queueItem.id,
      tool: queueItem.tool,
      params: queueItem.params,
      description: queueItem.description,
    };

    // Pre-execution validation
    const validation = validateActionBeforeExecution(action);
    if (!validation.valid) {
      const failedTool: ToolInfo = {
        ...message.tool,
        status: 'failed',
        error: `${validation.error}. ${validation.suggestion || ''}`,
      };
      await agentStore.updateMessage(message.id, { tool: failedTool });
      agentStore.updateQueueItemStatus(queueItem.id, 'failed');
      
      // Cancel remaining and notify LLM
      await cancelQueueAndNotifyLLM(appId, queueItem, validation.error || 'Validation failed', false);
      return;
    }

    // Update to executing and process
    agentStore.updateQueueItemStatus(queueItem.id, 'executing');
    await agentStore.updateMessage(message.id, { 
      tool: { ...message.tool, status: 'approved' } 
    });

    // Execute this tool
    agentStore.setPhase('implementing');
    try {
      console.log(`[QUEUE] Executing: ${queueItem.tool}`);
      const result = await executeAction(action);

      // Special handling for request_human_action - wait for human response
      if (queueItem.tool === 'request_human_action') {
        console.log(`[QUEUE] Human action requested - waiting for user response`);
        // Keep status as 'approved' so UI shows action buttons
        // Queue waits until handleHumanActionComplete is called
        return;
      }

      // Update statuses
      agentStore.updateQueueItemStatus(queueItem.id, 'executed');
      await agentStore.updateMessage(message.id, {
        tool: { ...message.tool, status: 'executed', result: result.result },
      });

      console.log(`[QUEUE] Completed: ${queueItem.tool}`);

      if (agentStore.isStopped) return;

      // Promote next and continue
      const nextItem = agentStore.promoteNextInQueue();
      if (nextItem) {
        const nextMessage = agentStore.messages.find(m => m.id === nextItem.messageId);
        if (nextMessage?.tool) {
          await agentStore.updateMessage(nextItem.messageId, {
            tool: { ...nextMessage.tool, status: 'pending' },
          });
        }
        await processQueue(appId);
      } else {
        await handleQueueComplete(appId);
      }
    } catch (error: any) {
      console.error(`[QUEUE] Failed: ${queueItem.tool} - ${error.message}`);
      agentStore.updateQueueItemStatus(queueItem.id, 'failed');
      await agentStore.updateMessage(message.id, {
        tool: { ...message.tool, status: 'failed', error: error.message },
      });

      // Mandatory approval tools: continue queue even on failure
      const isMandatoryApproval = agentStore.requiresMandatoryApproval(queueItem.tool);
      if (isMandatoryApproval) {
        console.log(`[QUEUE] Mandatory approval tool failed, continuing queue`);
        if (agentStore.isStopped) return;

        const nextItem = agentStore.promoteNextInQueue();
        if (nextItem) {
          const nextMessage = agentStore.messages.find(m => m.id === nextItem.messageId);
          if (nextMessage?.tool) {
            await agentStore.updateMessage(nextItem.messageId, {
              tool: { ...nextMessage.tool, status: 'pending' },
            });
          }
          await processQueue(appId);
        } else {
          await handleQueueComplete(appId);
        }
      } else {
        // Normal tools: cancel queue on failure
        await cancelQueueAndNotifyLLM(appId, queueItem, error.message, false);
      }
    }
  }, [validateActionBeforeExecution, executeAction, processQueue, handleQueueComplete, cancelQueueAndNotifyLLM]);

  // Handle tool denial
  // For mandatory approval tools: just record denial and continue queue
  // For normal tools: cancel entire queue and notify LLM
  const handleToolDeny = useCallback(async (message: ChatMessage) => {
    if (!message.tool) return;
    const appId = appStore.currentApp?._id;
    if (!appId) return;

    console.log(`[QUEUE] User DENIED: ${message.tool.name}`);

    // Find the queue item
    const queueItem = agentStore.currentQueueItem;
    if (!queueItem || queueItem.messageId !== message.id) {
      console.warn('[QUEUE] Denied message not found in queue');
      return;
    }

    // Check if this is a mandatory approval tool
    const isMandatoryApproval = agentStore.requiresMandatoryApproval(message.tool.name);

    if (isMandatoryApproval) {
      // Mandatory approval tools: record denial as result and continue queue
      const result = {
        success: true,
        approved: false,
        status: 'denied',
        message: 'User denied this action',
      };

      agentStore.updateQueueItemStatus(queueItem.id, 'executed');
      await agentStore.updateMessage(message.id, {
        tool: { ...message.tool, status: 'executed', result },
      });

      console.log(`[QUEUE] Mandatory approval denied, continuing queue`);

      if (agentStore.isStopped) return;

      // Continue with next item
      const nextItem = agentStore.promoteNextInQueue();
      if (nextItem) {
        const nextMessage = agentStore.messages.find(m => m.id === nextItem.messageId);
        if (nextMessage?.tool) {
          await agentStore.updateMessage(nextItem.messageId, {
            tool: { ...nextMessage.tool, status: 'pending' },
          });
        }
        await processQueue(appId);
      } else {
        await handleQueueComplete(appId);
      }
    } else {
      // Normal tools: cancel entire queue
      agentStore.updateQueueItemStatus(queueItem.id, 'cancelled');
      await agentStore.updateMessage(message.id, { 
        tool: { ...message.tool, status: 'denied' } 
      });

      // Cancel remaining and notify LLM
      await cancelQueueAndNotifyLLM(appId, queueItem, 'User rejected this action', true);
    }
  }, [cancelQueueAndNotifyLLM, processQueue, handleQueueComplete]);

  // Handle human action completion - for request_human_action tool
  const handleHumanActionComplete = useCallback(async (message: ChatMessage, completed: boolean, notes?: string) => {
    if (!message.tool) return;
    const appId = appStore.currentApp?._id;
    if (!appId) return;

    console.log(`[QUEUE] Human action ${completed ? 'COMPLETED' : 'SKIPPED'}: ${message.tool.name}`);

    // Find the queue item
    const queueItem = agentStore.currentQueueItem;
    if (!queueItem || queueItem.messageId !== message.id) {
      console.warn('[QUEUE] Human action message not found in queue');
      return;
    }

    // Build the result
    const result = {
      success: true,
      completed,
      status: completed ? 'completed' : 'skipped',
      notes: notes || null,
      message: completed 
        ? `User completed the requested action${notes ? `: ${notes}` : ''}`
        : `User skipped the action${notes ? `. Reason: ${notes}` : ''}`,
    };

    // Update statuses
    agentStore.updateQueueItemStatus(queueItem.id, 'executed');
    await agentStore.updateMessage(message.id, {
      tool: { ...message.tool, status: 'executed', result },
    });

    console.log(`[QUEUE] Human action recorded: ${result.status}`);

    if (agentStore.isStopped) return;

    // Promote next and continue
    const nextItem = agentStore.promoteNextInQueue();
    if (nextItem) {
      const nextMessage = agentStore.messages.find(m => m.id === nextItem.messageId);
      if (nextMessage?.tool) {
        await agentStore.updateMessage(nextItem.messageId, {
          tool: { ...nextMessage.tool, status: 'pending' },
        });
      }
      await processQueue(appId);
    } else {
      await handleQueueComplete(appId);
    }
  }, [processQueue, handleQueueComplete]);

  // Helper to check if operation was cancelled
  const checkCancelled = useCallback(() => {
    if (agentStore.isStopped) {
      throw new Error('Operation cancelled by user');
    }
  }, []);

  // Handle sending a message
  const handleSendMessage = async () => {
    const content = agentStore.input.trim();
    const hasImages = agentStore.pendingImages.length > 0;
    
    if ((!content && !hasImages) || agentStore.isLoading || !appStore.canEdit) return;

    const appId = appStore.currentApp?._id;
    if (!appId) return;

    // Reset stopped state for new conversation
    agentStore.resetStopped();

    try {
      // Upload images first
      let uploadedImages: any[] = [];
      if (hasImages) {
        for (const img of agentStore.pendingImages) {
          const uploaded = await parseService.uploadImageForChat(appId, img.file);
          uploadedImages.push(uploaded);
        }
        agentStore.clearPendingImages();
      }

      // Clear input immediately
      agentStore.clearInput();
      agentStore.setLoading(true);
      agentStore.setPhase('thinking');

      // Create and add user message immediately (temporary)
      const tempId = `temp-${Date.now()}`;
      const userMessage: ChatMessage = {
        id: tempId,
        role: 'user',
        content: content || (uploadedImages.length > 0 ? 'Uploaded images' : ''),
        type: 'text',
        createdAt: new Date(),
        images: uploadedImages.length > 0 ? uploadedImages : undefined,
      };
      agentStore.addMessage(userMessage);

      // Scroll to show user message
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 50);

      // Get app context and conversation history
      const appContext = getAppContext();
      const history = getConversationHistory();

      // Send to agent with conversation history (images will be handled by backend)
      const response = await parseService.agentChat(appId, content || 'What do you see in these images?', appContext, false, history, uploadedImages, agentStore.selectedModelId || undefined);
      
      // Check if user cancelled while waiting for response
      checkCancelled();

      // Replace temp user message with real one
      const messages = agentStore.messages.filter((m) => m.id !== tempId);
      const newUserMessage: ChatMessage = {
        id: response.userMessage.id,
        role: 'user',
        content: content || 'What do you see in these images?',
        type: 'text',
        createdAt: new Date(response.userMessage.createdAt),
        images: uploadedImages.length > 0 ? uploadedImages : undefined,
      };
      const newAssistantMessage: ChatMessage = {
        id: response.assistantMessage.id,
        role: 'assistant',
        content: response.assistantMessage.content || '',
        type: 'text',
        plan: response.assistantMessage.plan,
        actions: response.assistantMessage.actions,
        createdAt: new Date(response.assistantMessage.createdAt),
      };
      agentStore.setMessages([...messages, newUserMessage, newAssistantMessage]);

      // Handle response type based on whether agent returned tool calls
      if (response.actions && response.actions.length > 0) {
        // Agent wants to execute - add all tools to queue
        agentStore.setLoading(false);
        agentStore.startWork();
        agentStore.clearQueue();
        
        // Add all actions to the queue
        await addActionsToQueue(appId, response.actions);
        
        // Start processing the queue
        await processQueue(appId);
        return;
      } else {
        // Agent responded with text (plan or conversation)
        // Check if message looks like a plan (contains structured content)
        const hasActionableContent = response.message && (
          response.message.includes("I'll create") ||
          response.message.includes("I will create") ||
          response.message.includes("I'll add") ||
          response.message.includes("I will add") ||
          response.message.includes("I'll build") ||
          response.message.includes("Ready to implement") ||
          response.message.includes("Want me to proceed")
        );
        
        if (hasActionableContent) {
          agentStore.setPhase('confirming');
        } else {
          agentStore.setPhase('idle');
        }
      }

      // Auto-scroll to bottom
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);

      // Refresh plan info
      await authStore.fetchPlanInfo();
    } catch (error: any) {
      console.error('Agent error:', error.message || 'Failed to send message');
      agentStore.setPhase('idle');
    } finally {
      agentStore.setLoading(false);
    }
  };

  // Handle confirming/implementing a plan
  const handleImplementPlan = async () => {
    const appId = appStore.currentApp?._id;
    if (!appId) return;

    // Reset stopped state for new implementation
    agentStore.resetStopped();

    try {
      agentStore.setLoading(true);
      agentStore.setPhase('implementing');
      agentStore.startWork(); // Track when work started for log filtering

      // Get conversation history BEFORE adding confirmation message
      const history = getConversationHistory();

      // Add user confirmation message
      const userMessage: ChatMessage = {
        id: `confirm-${Date.now()}`,
        role: 'user',
        content: 'Implement this plan.',
        type: 'text',
        createdAt: new Date(),
      };
      agentStore.addMessage(userMessage);

      // Send special confirmation message to trigger execution with full history
      const response = await parseService.agentChat(
        appId,
        '[IMPLEMENT_CONFIRMED] Please proceed with implementing the plan.',
        getAppContext(),
        true, // confirmed flag
        history,
        undefined, // images
        agentStore.selectedModelId || undefined
      );
      
      // Check if user cancelled while waiting
      checkCancelled();

      // Add assistant response
      const assistantMessage: ChatMessage = {
        id: response.assistantMessage.id,
        role: 'assistant',
        content: response.assistantMessage.content || 'Implementing...',
        type: 'text',
        actions: response.assistantMessage.actions,
        createdAt: new Date(response.assistantMessage.createdAt),
      };
      agentStore.addMessage(assistantMessage);

      // Process actions if returned
      if (response.actions && response.actions.length > 0) {
        agentStore.setLoading(false);
        agentStore.clearQueue();
        
        // Add all actions to the queue (respects strict ordering)
        await addActionsToQueue(appId, response.actions);
        
        // Start processing the queue
        await processQueue(appId);
      } else {
        agentStore.setPhase('idle');
      }
    } catch (error: any) {
      console.error('Implement error:', error);
      agentStore.setPhase('idle');
    } finally {
      agentStore.setLoading(false);
    }
  };

  // Handle asking for revisions
  const handleRevisePlan = () => {
    agentStore.setPhase('idle');
    // Focus the textarea so user can type revisions
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }, 100);
  };

  // Handle clearing chat
  const handleClearChat = async () => {
    const appId = appStore.currentApp?._id;
    if (!appId) return;

    try {
      await parseService.agentClearSession(appId);
      await agentStore.clearAllMessages(appId); // Also clear from database
      agentStore.clearAgentState();
    } catch (error: any) {
      console.error('Failed to clear chat:', error);
    }
  };

  // Handle stop button - cancels queue and notifies LLM
  const handleStop = useCallback(async () => {
    const appId = appStore.currentApp?._id;
    if (!appId) {
      agentStore.stop();
      return;
    }

    console.log('[QUEUE] User stopped operation');
    
    // Stop - cancels queue and aborts any in-flight requests
    agentStore.stop();
    
    // Update cancelled message statuses
    for (const item of agentStore.toolQueue.filter(t => t.status === 'cancelled')) {
      const message = agentStore.messages.find(m => m.id === item.messageId);
      if (message?.tool) {
        await agentStore.updateMessage(item.messageId, {
          tool: { ...message.tool, status: 'cancelled' },
        });
      }
    }
    
    // Also update any executing item
    const executingItem = agentStore.toolQueue.find(t => t.status === 'executing');
    if (executingItem) {
      const message = agentStore.messages.find(m => m.id === executingItem.messageId);
      if (message?.tool) {
        await agentStore.updateMessage(executingItem.messageId, {
          tool: { ...message.tool, status: 'cancelled' },
        });
      }
    }

    // Clear queue immediately - don't notify LLM, just stop everything
    agentStore.clearQueue();
  }, []);

  // When not embedded, check if panel should be shown
  if (!embedded && !agentStore.isOpen) return null;

  // Embedded mode: fill container with proper overflow. Non-embedded: not used anymore (keeping for backwards compat)
  const panelClasses = embedded
    ? 'flex flex-col flex-1 min-h-0 overflow-hidden'
    : 'fixed right-0 bottom-10 w-[420px] h-[600px] bg-base-100 border border-base-300 rounded-tl-lg shadow-2xl z-[9999] flex flex-col';

  return (
    <div className={panelClasses}>
      {/* Header - only show when not embedded (embedded mode has its own header) */}
      {!embedded && (
        <div className="p-3 border-b border-base-300 flex items-center justify-between bg-base-200 flex-shrink-0 rounded-tl-lg">
          <h2 className="text-sm font-semibold">AI Agent</h2>
          <div className="flex items-center gap-1">
            <button
              className="btn btn-square btn-xs btn-ghost"
              onClick={handleClearChat}
              disabled={agentStore.messages.length === 0 || !appStore.canEdit}
              title="Clear chat"
            >
              <MdDeleteSweep size={16} />
            </button>
            <button
              className="btn btn-square btn-xs btn-ghost"
              onClick={() => agentStore.close()}
              title="Close"
            >
              <MdClose size={16} />
            </button>
          </div>
        </div>
      )}

      {/* View-only alert */}
      {!appStore.canEdit && (
        <div className="alert alert-info mx-3 mt-3 py-2">
          <MdVisibility size={16} />
          <span className="text-xs">View-only mode - Cannot send messages</span>
        </div>
      )}

      {/* Messages */}
      <div 
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto p-3 space-y-3"
        onScroll={handleScroll}
      >
        {/* Loading more indicator */}
        {agentStore.isLoadingMore && (
          <div className="flex justify-center py-2">
            <span className="loading loading-spinner loading-sm"></span>
          </div>
        )}
        
        {/* Has more indicator */}
        {agentStore.hasMoreMessages && !agentStore.isLoadingMore && agentStore.messages.length > 0 && (
          <div className="text-center text-xs text-base-content/50 py-2">
            Scroll up to load more
          </div>
        )}

        {agentStore.messages.length === 0 && !agentStore.isLoadingMore && (
          <div className="text-center text-base-content/50 text-sm mt-8">
            <p className="font-semibold mb-2">Welcome to AI Agent</p>
            <p>I can help you build your app!</p>
            
            {appStore.currentApp?.plan ? (
              <p className="mt-4 text-xs">
                Click "Implement My Plan" below to get started, or ask me anything!
              </p>
            ) : (
              <>
                <p className="mt-4 text-xs">Try saying:</p>
                <p className="text-xs italic mt-1">"Build me a todo app with categories"</p>
                <p className="text-xs italic">"Add a profile screen"</p>
                <p className="text-xs italic">"Create a data store for user settings"</p>
              </>
            )}
          </div>
        )}

        {agentStore.messages.map((message) => {
          // Tool call messages render as ToolCallCard
          if (message.type === 'tool_call' && message.tool) {
            return (
              <div key={message.id} className="px-1">
                <ToolCallCard 
                  message={message}
                  onApprove={() => handleToolApprove(message)}
                  onDeny={() => handleToolDeny(message)}
                  onHumanActionComplete={(completed, notes) => handleHumanActionComplete(message, completed, notes)}
                />
              </div>
            );
          }

          // Regular text messages
          return (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-lg p-2.5 ${
                  message.role === 'user'
                    ? 'bg-primary text-primary-content'
                    : 'bg-base-200 text-base-content'
                }`}
                style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}
              >
                {message.role === 'assistant' ? (
                  <div className="text-xs leading-relaxed min-w-0" style={{ wordBreak: 'break-word' }}>
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                        ul: ({ children }) => <ul className="list-disc ml-4 mb-2">{children}</ul>,
                        ol: ({ children }) => <ol className="list-decimal ml-4 mb-2">{children}</ol>,
                        li: ({ children }) => <li className="mb-1">{children}</li>,
                        h1: ({ children }) => <h1 className="text-sm font-bold mb-2">{children}</h1>,
                        h2: ({ children }) => <h2 className="text-sm font-bold mb-2">{children}</h2>,
                        h3: ({ children }) => <h3 className="text-xs font-bold mb-1">{children}</h3>,
                        strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                        a: ({ href, children }) => (
                          <a
                            href={href}
                            className="text-primary underline"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {children}
                          </a>
                        ),
                        code({ inline, className, children, ...props }: any) {
                          const match = /language-(\w+)/.exec(className || '');
                          return !inline && match ? (
                            <div className="my-2 overflow-x-auto">
                              <SyntaxHighlighter
                                style={oneDark}
                                language={match[1]}
                                PreTag="div"
                                customStyle={{
                                  margin: 0,
                                  borderRadius: '0.375rem',
                                  fontSize: '0.75rem',
                                  padding: '0.75rem',
                                  background: '#282c34',
                                  border: 'none',
                                }}
                                wrapLongLines={true}
                                {...props}
                              >
                                {String(children).replace(/\n$/, '')}
                              </SyntaxHighlighter>
                            </div>
                          ) : (
                            <code
                              className="bg-base-300 px-1.5 py-0.5 rounded text-xs font-mono"
                              style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}
                              {...props}
                            >
                              {children}
                            </code>
                          );
                        },
                      }}
                    >
                      {message.content}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <>
                    {/* User message text */}
                    <p className="text-xs whitespace-pre-wrap leading-relaxed">{message.content}</p>
                    
                    {/* User message images */}
                    {message.images && message.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {message.images.map((img: any, i: number) => (
                          <img 
                            key={i}
                            src={img.url} 
                            alt={img.name || `Image ${i + 1}`}
                            className="max-w-full max-h-48 rounded border border-primary-content/20 cursor-pointer"
                            onClick={() => window.open(img.url, '_blank')}
                            title={img.name || 'Click to view full size'}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}
                <p className="text-[10px] opacity-60 mt-1">
                  {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>
          );
        })}


        {/* Actions display - show when implementing */}
        {agentStore.pendingActions.length > 0 && agentStore.phase === 'implementing' && (
          <div className="bg-base-200 rounded-lg p-3 border border-primary/30">
            <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
              {agentStore.isExecutingActions ? (
                <>
                  <span className="loading loading-spinner loading-xs text-primary"></span>
                  <span className="text-primary">Implementing...</span>
                </>
              ) : (
                <>
                  <MdPlayArrow size={16} className="text-primary" />
                  <span>Pending Actions</span>
                </>
              )}
            </h4>
            <ul className="text-xs space-y-1.5 max-h-48 overflow-y-auto">
              {agentStore.pendingActions.map((action) => (
                <li key={action.id} className="flex items-start gap-2">
                  {action.status === 'completed' ? (
                    <MdCheckCircle size={14} className="text-success mt-0.5 flex-shrink-0" />
                  ) : action.status === 'error' ? (
                    <MdError size={14} className="text-error mt-0.5 flex-shrink-0" />
                  ) : action.status === 'executing' ? (
                    <span className="loading loading-spinner loading-xs mt-0.5 flex-shrink-0 text-primary"></span>
                  ) : (
                    <MdHourglassEmpty size={14} className="text-base-content/40 mt-0.5 flex-shrink-0" />
                  )}
                  <span className={`${action.status === 'error' ? 'text-error' : action.status === 'completed' ? 'text-base-content/70' : ''}`}>
                    {action.description}
                    {action.error && <span className="block text-error text-[10px]">{action.error}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Phase Status Indicator */}
        {(agentStore.phase === 'thinking' || agentStore.phase === 'continuing') && (
          <div className="flex justify-start">
            <div className="bg-base-200 rounded-lg p-3 flex items-center gap-2">
              <span className="loading loading-dots loading-sm"></span>
              <span className="text-sm text-base-content/70">
                {agentStore.phase === 'thinking' ? 'Thinking...' : 'Checking if more work needed...'}
              </span>
            </div>
          </div>
        )}

        {/* Confirming Phase - Show Implement Button */}
        {agentStore.phase === 'confirming' && !agentStore.isLoading && (
          <div className="bg-primary/10 rounded-lg p-3 border border-primary/30">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Ready to implement?</span>
              <div className="flex gap-2">
                <button
                  className="btn btn-sm btn-primary gap-1"
                  onClick={handleImplementPlan}
                >
                  <MdPlayArrow size={16} />
                  Implement
                </button>
                <button
                  className="btn btn-sm btn-ghost gap-1"
                  onClick={handleRevisePlan}
                >
                  <MdRefresh size={16} />
                  Revise
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Done Phase */}
        {agentStore.phase === 'done' && (
          <div className="bg-success/10 rounded-lg p-3 border border-success/30 flex items-center gap-2">
            <MdCheckCircle size={20} className="text-success" />
            <span className="text-sm font-medium text-success">Done!</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Status Bar */}
      <AgentStatusBar onStop={handleStop} />

      {/* Implement Plan Button - Only visible when chat is empty and app has a plan */}
      {appStore.currentApp?.plan && appStore.canEdit && agentStore.phase === 'idle' && agentStore.messages.length === 0 && (
        <div className="px-3 pt-3 border-t border-base-300 bg-base-200 flex-shrink-0">
          <button
            className="btn btn-primary btn-sm w-full gap-2"
            onClick={() => {
              const plan = appStore.currentApp?.plan;
              if (plan) {
                const planDetails = JSON.stringify({
                  appName: plan.appName,
                  appDescription: plan.appDescription,
                  audience: plan.audience,
                  scale: plan.scale,
                  coreFlow: plan.coreFlow,
                  keyFeatures: plan.keyFeatures,
                  // Legacy fields fallback
                  screens: plan.screens,
                  features: plan.features,
                  theme: plan.theme,
                }, null, 2);
                agentStore.setInput(`[IMPLEMENT_CONFIRMED] Please implement my app plan:\n\`\`\`json\n${planDetails}\n\`\`\``);
                setTimeout(() => handleSendMessage(), 10);
              }
            }}
          >
            <MdRocketLaunch size={16} />
            Implement My Plan
          </button>
        </div>
      )}

      {/* Input Area */}
      <div className="p-3 border-t border-base-300 bg-base-200 flex-shrink-0">
        <ChatInput onSend={handleSendMessage} textareaRef={textareaRef} />
        <div className="flex items-center justify-between mt-2">
          {/* Model selector, cost display, and usage link - aligned left */}
          <div className="flex items-center gap-2">
            <ModelSelector onModelChange={handleModelChange} />
            {appCost !== null && (
              <span className="text-[10px] text-base-content/70 font-mono" title="Total cost for this app">
                ${appCost.toFixed(2)}
              </span>
            )}
            <button
              className="btn btn-xs btn-ghost btn-square"
              onClick={() => window.open(`${window.location.origin}/agent-usage`, '_blank')}
              title="View usage analytics"
            >
              <MdBarChart size={14} />
            </button>
          </div>
          {/* Auto-confirm checkbox */}
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              className="checkbox checkbox-xs checkbox-primary"
              checked={agentStore.autoConfirm}
              onChange={(e) => agentStore.setAutoConfirm(e.target.checked)}
            />
            <span className="text-[10px] text-base-content/70">Auto-confirm</span>
          </label>
        </div>
      </div>
    </div>
  );
});

// Helper function to create a theme from basic color inputs
function createThemeFromColors(
  name: string,
  colors?: {
    primary?: string;
    secondary?: string;
    tertiary?: string;
    error?: string;
    background?: string;
    surface?: string;
  },
  roundness: number = 4
): any {
  const now = Date.now();

  // Default MD3 light colors
  const defaultLightColors = {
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

  // Default MD3 dark colors
  const defaultDarkColors = {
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

  // Apply custom colors if provided
  const lightColors = { ...defaultLightColors };
  const darkColors = { ...defaultDarkColors };

  if (colors) {
    if (colors.primary) {
      lightColors.primary = colors.primary;
      // Generate a lighter version for dark mode
      darkColors.primary = lightenColor(colors.primary, 0.3);
      darkColors.inversePrimary = colors.primary;
    }
    if (colors.secondary) {
      lightColors.secondary = colors.secondary;
      darkColors.secondary = lightenColor(colors.secondary, 0.3);
    }
    if (colors.tertiary) {
      lightColors.tertiary = colors.tertiary;
      darkColors.tertiary = lightenColor(colors.tertiary, 0.3);
    }
    if (colors.error) {
      lightColors.error = colors.error;
      darkColors.error = lightenColor(colors.error, 0.3);
    }
    if (colors.background) {
      lightColors.background = colors.background;
      lightColors.surface = colors.background;
    }
    if (colors.surface) {
      lightColors.surface = colors.surface;
    }
  }

  return {
    id: `theme-${now}`,
    name,
    isBuiltIn: false,
    lightTheme: {
      dark: false,
      version: 3,
      mode: 'adaptive',
      roundness,
      colors: lightColors,
      fonts: {
        displayLarge: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 64, fontSize: 57 },
        displayMedium: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 52, fontSize: 45 },
        displaySmall: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 44, fontSize: 36 },
        headlineLarge: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 40, fontSize: 32 },
        headlineMedium: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 36, fontSize: 28 },
        headlineSmall: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 32, fontSize: 24 },
        titleLarge: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 28, fontSize: 22 },
        titleMedium: { fontFamily: 'System', letterSpacing: 0.15, fontWeight: '500', lineHeight: 24, fontSize: 16 },
        titleSmall: { fontFamily: 'System', letterSpacing: 0.1, fontWeight: '500', lineHeight: 20, fontSize: 14 },
        labelLarge: { fontFamily: 'System', letterSpacing: 0.1, fontWeight: '500', lineHeight: 20, fontSize: 14 },
        labelMedium: { fontFamily: 'System', letterSpacing: 0.5, fontWeight: '500', lineHeight: 16, fontSize: 12 },
        labelSmall: { fontFamily: 'System', letterSpacing: 0.5, fontWeight: '500', lineHeight: 16, fontSize: 11 },
        bodyLarge: { fontFamily: 'System', letterSpacing: 0.15, fontWeight: '400', lineHeight: 24, fontSize: 16 },
        bodyMedium: { fontFamily: 'System', letterSpacing: 0.25, fontWeight: '400', lineHeight: 20, fontSize: 14 },
        bodySmall: { fontFamily: 'System', letterSpacing: 0.4, fontWeight: '400', lineHeight: 16, fontSize: 12 },
      },
      animation: { scale: 1 },
    },
    darkTheme: {
      dark: true,
      version: 3,
      mode: 'adaptive',
      roundness,
      colors: darkColors,
      fonts: {
        displayLarge: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 64, fontSize: 57 },
        displayMedium: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 52, fontSize: 45 },
        displaySmall: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 44, fontSize: 36 },
        headlineLarge: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 40, fontSize: 32 },
        headlineMedium: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 36, fontSize: 28 },
        headlineSmall: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 32, fontSize: 24 },
        titleLarge: { fontFamily: 'System', letterSpacing: 0, fontWeight: '400', lineHeight: 28, fontSize: 22 },
        titleMedium: { fontFamily: 'System', letterSpacing: 0.15, fontWeight: '500', lineHeight: 24, fontSize: 16 },
        titleSmall: { fontFamily: 'System', letterSpacing: 0.1, fontWeight: '500', lineHeight: 20, fontSize: 14 },
        labelLarge: { fontFamily: 'System', letterSpacing: 0.1, fontWeight: '500', lineHeight: 20, fontSize: 14 },
        labelMedium: { fontFamily: 'System', letterSpacing: 0.5, fontWeight: '500', lineHeight: 16, fontSize: 12 },
        labelSmall: { fontFamily: 'System', letterSpacing: 0.5, fontWeight: '500', lineHeight: 16, fontSize: 11 },
        bodyLarge: { fontFamily: 'System', letterSpacing: 0.15, fontWeight: '400', lineHeight: 24, fontSize: 16 },
        bodyMedium: { fontFamily: 'System', letterSpacing: 0.25, fontWeight: '400', lineHeight: 20, fontSize: 14 },
        bodySmall: { fontFamily: 'System', letterSpacing: 0.4, fontWeight: '400', lineHeight: 16, fontSize: 12 },
      },
      animation: { scale: 1 },
    },
    createdAt: now,
    updatedAt: now,
  };
}

// Helper function to lighten a hex color
function lightenColor(hex: string, percent: number): string {
  // Remove # if present
  hex = hex.replace('#', '');

  // Parse the hex values
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  // Lighten
  const newR = Math.min(255, Math.round(r + (255 - r) * percent));
  const newG = Math.min(255, Math.round(g + (255 - g) * percent));
  const newB = Math.min(255, Math.round(b + (255 - b) * percent));

  // Convert back to hex
  return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
}

export default AIAgentPanel;

