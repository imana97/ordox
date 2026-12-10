/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock Parse FIRST before any imports that use it
vi.mock('parse', () => ({
  default: {
    initialize: vi.fn(),
    serverURL: '',
    liveQueryServerURL: '',
    Object: {
      extend: vi.fn(() => class MockParseObject {
        set = vi.fn();
        save = vi.fn(() => Promise.resolve());
      }),
      createWithoutData: vi.fn(() => ({ id: '' })),
    },
    Cloud: {
      run: vi.fn(() => Promise.resolve({})),
    },
  },
}));

// Mock all other dependencies
vi.mock('../../stores/ComponentStore', () => ({
  componentStore: {},
  ROOT_VIEW_ID: 'root-view-id',
}));
vi.mock('../../stores/ThemeStore', () => ({
  themeStore: {},
}));
vi.mock('../../stores/AppStore', () => ({
  appStore: {},
}));
vi.mock('../../stores/UIStore', () => ({
  uiStore: {},
}));
vi.mock('../../stores/AgentStore', () => ({
  agentStore: {},
}));
vi.mock('../../services/ParseService', () => ({
  parseService: {},
}));
vi.mock('../../services/EditorApiService', () => ({
  editorApiService: {},
}));
vi.mock('../../utils/CodeGenerator', () => ({
  CodeGenerator: {
    generateScreenFile: vi.fn(() => '// Generated code'),
  },
}));
vi.mock('../../utils/screenshotCapture', () => ({
  captureScreenshot: vi.fn(() => Promise.resolve({ success: true, imageData: 'base64data' })),
  getCurrentDeviceDimensions: vi.fn(() => ({ width: 375, height: 812 })),
}));

import type { AgentAction } from '../../types/chat';
import { applyPatches, type Patch } from '../../utils/storePatcher';
import Parse from 'parse';
import { componentStore } from '../../stores/ComponentStore';
import { themeStore } from '../../stores/ThemeStore';
import { appStore } from '../../stores/AppStore';
import { uiStore } from '../../stores/UIStore';
import { agentStore } from '../../stores/AgentStore';
import { parseService } from '../../services/ParseService';
import { editorApiService } from '../../services/EditorApiService';
import { ROOT_VIEW_ID } from '../../stores/ComponentStore';
vi.mock('../../config/devices', () => ({
  getDevice: vi.fn(() => ({
    id: 'iphone-14',
    name: 'iPhone 14',
    category: 'phone',
    width: 375,
    height: 812,
    scale: 3,
    safeArea: { top: 47, bottom: 34, left: 0, right: 0 },
    statusBarHeight: 47,
    cornerRadius: 0,
    hasDynamicIsland: false,
    hasNotch: true,
  })),
}));

// Helper function to create a mock executeAction function
// This simulates the executeAction function from AIAgentPanel.tsx
const createMockExecuteAction = () => {
  return async (action: AgentAction): Promise<{ success: boolean; result?: any }> => {
    const appId = (appStore as any).currentApp?._id;
    if (!appId) throw new Error('No app selected');

    const { tool, params } = action;
    let result: any = {};

    switch (tool) {
      // ============== Batch Update Tool ==============
      case 'create_or_update_code': {
        // Validate array parameters - must be actual arrays, not strings
        const validateArrayParam = (value: any, paramName: string): any[] => {
          if (!value) return [];
          if (Array.isArray(value)) return value;
          throw new Error(`${paramName}: expected array but got ${typeof value}`);
        };
        
        const stores = validateArrayParam(params.stores, 'stores');
        const customComponents = validateArrayParam(params.customComponents, 'customComponents');
        const screens = validateArrayParam(params.screens, 'screens');
        
        if (stores.length === 0 && customComponents.length === 0 && screens.length === 0) {
          throw new Error('create_or_update_code called with no items');
        }
        
        const results: any = { stores: [], customComponents: [], screens: [] };
        
        // Process stores
        if (stores.length > 0) {
          for (const storeData of stores) {
            try {
              let store = (componentStore as any).customDataStores.find((d: any) => d.name === storeData.name);
              const isNew = !store;
              if (!store) {
                store = await (componentStore as any).createDataStore(appId, storeData.name, storeData.description || '');
              }
              await (componentStore as any).updateDataStore(appId, store._id, storeData.code);
              await (editorApiService as any).createOrUpdateFile(`src/stores/${storeData.name}.ts`, storeData.code);
              const validationResult = await (editorApiService as any).validateDataStore(`src/stores/${storeData.name}.ts`);
              if (!validationResult.valid) throw new Error(`Validation failed: ${validationResult.errors?.join('; ')}`);
              await (componentStore as any).publishDataStore(appId, store._id);
              results.stores.push({ name: storeData.name, success: true, isNew });
            } catch (err: any) {
              results.stores.push({ name: storeData.name, success: false, error: err.message });
              throw new Error(`Store "${storeData.name}" failed: ${err.message}`);
            }
          }
        }
        
        // Process custom components
        if (customComponents.length > 0) {
          for (const compData of customComponents) {
            try {
              let comp = (componentStore as any).customComponents.find((c: any) => c.name === compData.name);
              const isNew = !comp;
              if (!comp) {
                const newComp = await (componentStore as any).createCodeBasedCustomComponent({
                  name: compData.name,
                  draftCode: compData.code,
                  properties: [],
                  acceptsChildren: false,
                });
                comp = (componentStore as any).customComponents.find((c: any) => c._id === newComp.id);
              }
              if (!comp) throw new Error(`Failed to create/find component`);
              await (componentStore as any).updateCustomComponent(comp._id, { name: compData.name, draftCode: compData.code });
              await (editorApiService as any).createOrUpdateFile(`src/components/${compData.name}.tsx`, compData.code);
              const validationResult = await (editorApiService as any).validateComponent(`src/components/${compData.name}.tsx`);
              if (!validationResult.valid) throw new Error(`Validation failed: ${validationResult.errors?.join('; ')}`);
              await (componentStore as any).publishCustomComponent(comp._id);
              results.customComponents.push({ name: compData.name, success: true, isNew });
            } catch (err: any) {
              results.customComponents.push({ name: compData.name, success: false, error: err.message });
              throw new Error(`Component "${compData.name}" failed: ${err.message}`);
            }
          }
        }
        
        // Process screens
        let lastProcessedScreen: { id: string; name: string } | null = null;
        if (screens.length > 0) {
          for (const screenData of screens) {
            try {
              let screen = (componentStore as any).screens.find((s: any) => s.name === screenData.name);
              const isNew = !screen;
              if (!screen) {
                const screenId = await (componentStore as any).createScreen(screenData.name, screenData.route);
                screen = (componentStore as any).screens.find((s: any) => s.id === screenId);
              }
              if (!screen) throw new Error(`Failed to create/find screen`);
              (componentStore as any).setActiveScreen(screen.id);
              await (componentStore as any).updateScreen(screen.id, { route: screenData.route, stores: screenData.stores || [] });
              if (screenData.componentTree) {
                const setResult = (componentStore as any).setScreenComponents(screenData.componentTree);
                if (!setResult.success && setResult.error) throw new Error(setResult.error);
              }
              if (screenData.rootViewStyle) (componentStore as any).updateRootViewStyle(screenData.rootViewStyle);
              if (screenData.lifecycle) (componentStore as any).updateScreenLifecycleEvents(screen.id, screenData.lifecycle);
              lastProcessedScreen = { id: screen.id, name: screenData.name };
              results.screens.push({ name: screenData.name, success: true, isNew });
            } catch (err: any) {
              results.screens.push({ name: screenData.name, success: false, error: err.message });
              throw new Error(`Screen "${screenData.name}" failed: ${err.message}`);
            }
          }
          
          // Navigate to the last processed screen (like select_screen behavior)
          if (lastProcessedScreen) {
            (uiStore as any).setActiveResource('screen', lastProcessedScreen.id);
            (componentStore as any).setActiveScreen(lastProcessedScreen.id);
            (componentStore as any).selectComponent(ROOT_VIEW_ID);
          }
        }
        
        result = { success: true, results };
        break;
      }

      // ============== Delete Operations ==============
      case 'delete_screen': {
        const screen = (componentStore as any).screens.find((s: any) => s.name === params.name);
        if (!screen) {
          throw new Error(`Screen "${params.name}" not found`);
        }
        await (componentStore as any).deleteScreen(screen.id);
        result = { success: true, message: `Screen "${params.name}" deleted` };
        break;
      }

      case 'delete_data_store': {
        const store = (componentStore as any).customDataStores.find((d: any) => d.name === params.name);
        if (!store) {
          throw new Error(`Data store "${params.name}" not found`);
        }
        await (componentStore as any).deleteDataStore(appId, store._id);
        result = { success: true, message: `Data store "${params.name}" deleted` };
        break;
      }

      case 'delete_custom_component': {
        const component = (componentStore as any).customComponents.find((c: any) => c.name === params.name);
        if (!component) {
          throw new Error(`Custom component "${params.name}" not found`);
        }
        await (componentStore as any).deleteCustomComponent(component._id);
        result = { success: true, message: `Custom component "${params.name}" deleted` };
        break;
      }

      case 'create_or_update_theme': {
        const existingTheme = (themeStore as any).themes.find((t: any) => t.name === params.name);
        
        if (existingTheme && existingTheme.id !== 'default') {
          await (parseService as any).updateTheme(appId, existingTheme.id, {
            name: params.name,
            theme: { lightTheme: {}, darkTheme: {} },
          });
          await (themeStore as any).fetchThemes(appId);
          await (themeStore as any).setActiveTheme(existingTheme.id);
          result = { success: true, themeId: existingTheme.id, action: 'updated', message: `Theme "${params.name}" updated and applied` };
        } else {
          const themeId = await (themeStore as any).saveTheme({ name: params.name });
          await (themeStore as any).setActiveTheme(themeId);
          result = { success: true, themeId, action: 'created', message: `Theme "${params.name}" created and applied` };
        }
        break;
      }

      case 'delete_theme':
        await (themeStore as any).deleteTheme(params.themeId);
        result = { success: true, message: 'Theme deleted' };
        break;

      case 'set_theme_mode':
        await (themeStore as any).setThemeMode(params.mode);
        result = { success: true, message: `Theme mode set to ${params.mode}` };
        break;

      case 'install_package':
        await (editorApiService as any).installPackage(params.name, params.isDev);
        await (componentStore as any).fetchInstalledPackages();
        result = { success: true, message: `Package "${params.name}" installed` };
        break;

      case 'remove_package':
        await (editorApiService as any).removePackage(params.name);
        await (componentStore as any).fetchInstalledPackages();
        result = { success: true, message: `Package "${params.name}" removed` };
        break;

      case 'create_snapshot':
        await (parseService as any).createSnapshot(appId, params.message);
        result = { success: true, message: `Snapshot created: ${params.message}` };
        break;

      case 'revert_to_snapshot':
        await (parseService as any).restoreSnapshot(params.snapshotId);
        result = { success: true, message: 'Snapshot restored successfully' };
        break;

      case 'get_app_context':
        result = {
          screens: (componentStore as any).screens,
          stores: (componentStore as any).customDataStores,
          themes: (themeStore as any).themes,
        };
        break;

      case 'get_component_reference':
        result = await (parseService as any).getComponentReference(params.components);
        break;

      case 'get_expo_plugin_reference':
        result = await (parseService as any).getExpoPluginReference(params.plugins);
        break;

      case 'get_app_logs': {
        const limit = Math.min(params.limit || 20, 100);
        result = await (parseService as any).agentGetAppLogs(appId, limit);
        break;
      }

      case 'clear_app_logs':
        await (parseService as any).clearAppLogs(appId);
        result = { success: true, message: 'App logs cleared' };
        break;

      case 'get_dokku_logs': {
        const lines = Math.min(params.lines || 100, 500);
        result = await (parseService as any).agentGetDokkuLogs(appId, lines);
        break;
      }

      case 'build_check':
        result = await (parseService as any).agentBuildCheck(appId);
        break;

      case 'lint_code':
        result = await (parseService as any).agentLint(appId, params.path);
        break;

      case 'get_database_schema':
        result = await (parseService as any).agentGetDatabaseSchema(appId);
        break;

      case 'query_database':
        result = await (parseService as any).agentQueryDatabase(appId, {
          className: params.className,
          where: params.where,
          limit: params.limit,
          skip: params.skip,
          order: params.order,
          keys: params.keys,
          include: params.include,
        });
        break;

      case 'validate_schema': {
        // Get database schema from deployed app
        const schemaResult = await (parseService as any).agentGetDatabaseSchema(appId);
        if (!schemaResult.success || !schemaResult.classes) {
          throw new Error('Failed to fetch database schema. Is the app deployed?');
        }
        
        // Map Parse schema by class name
        const parseSchemaMap = new Map<string, Record<string, string>>();
        for (const cls of schemaResult.classes) {
          parseSchemaMap.set(cls.className, cls.fields);
        }
        
        // Type mapping from Parse types to TypeScript types
        const parseToTsType = (parseType: string): string[] => {
          if (parseType === 'String') return ['string'];
          if (parseType === 'Number') return ['number'];
          if (parseType === 'Boolean') return ['boolean'];
          if (parseType === 'Date') return ['Date', 'string'];
          if (parseType === 'Array') return ['any[]', 'Array<any>'];
          if (parseType === 'Object') return ['object', 'Record<string, any>'];
          if (parseType === 'File') return ['any', 'object'];
          if (parseType.startsWith('Pointer<')) return ['any', 'object'];
          if (parseType.startsWith('Relation<')) return ['any', 'object'];
          return ['any'];
        };
        
        // Validate each published store
        const storeValidations = [];
        const publishedStores = (componentStore as any).customDataStores.filter((d: any) => d.publishedCode && d.typeMap);
        
        for (const store of publishedStores) {
          const issues: Array<{ field: string; issue: string; details: string }> = [];
          const inferredClassName = store.name.replace(/Store$/, '');
          const parseFields = parseSchemaMap.get(inferredClassName);
          
          if (!parseFields) {
            storeValidations.push({
              storeName: store.name,
              parseClass: inferredClassName,
              hasParseClass: false,
              issues: [],
              valid: true,
              note: `No Parse class "${inferredClassName}" found. Store may be local-only.`
            });
            continue;
          }
          
          const typeMap = store.typeMap as { properties?: Array<{ name: string; type: string }> } | undefined;
          if (!typeMap?.properties) continue;
          
          for (const prop of typeMap.properties) {
            if (['loading', 'error', 'isLoading', 'isFetching'].includes(prop.name)) continue;
            const parseType = parseFields[prop.name];
            if (!parseType) continue;
            
            const compatibleTypes = parseToTsType(parseType);
            const storeType = prop.type.replace(/\s/g, '').toLowerCase();
            const isCompatible = compatibleTypes.some(ct => 
              storeType.includes(ct.toLowerCase()) || storeType === 'any' || ct === 'any'
            );
            
            if (!isCompatible) {
              issues.push({ field: prop.name, issue: 'type_mismatch', details: `Store type "${prop.type}" vs Parse type "${parseType}"` });
            }
          }
          
          const storeProps = new Set(typeMap.properties.map((p: any) => p.name));
          const builtInFields = ['objectId', 'createdAt', 'updatedAt', 'ACL'];
          for (const [fieldName, fieldType] of Object.entries(parseFields)) {
            if (builtInFields.includes(fieldName)) continue;
            if (!storeProps.has(fieldName)) {
              issues.push({ field: fieldName, issue: 'missing_in_store', details: `Parse field "${fieldName}" (${fieldType}) not found in store` });
            }
          }
          
          storeValidations.push({ storeName: store.name, parseClass: inferredClassName, hasParseClass: true, issues, valid: issues.length === 0 });
        }
        
        const allValid = storeValidations.every((v: any) => v.valid);
        result = { success: true, allValid, storeCount: publishedStores.length, validations: storeValidations };
        break;
      }

      case 'request_human_action':
        // This tool is handled by UI interaction, not executeAction
        // In real flow, handleHumanActionComplete is called when user clicks Completed/Skip
        // For testing, we simulate the result
        result = {
          success: true,
          completed: params._testCompleted !== false,
          status: params._testCompleted !== false ? 'completed' : 'skipped',
          notes: params._testNotes || null,
          message: params._testCompleted !== false 
            ? 'User completed the requested action'
            : 'User skipped the action',
        };
        break;

      case 'search_code': {
        const query = (params.query || '').toLowerCase();
        const scope = params.scope || 'all';
        
        if (!query) throw new Error('query is required');
        
        const matches: any[] = [];
        
        const detectMatchType = (line: string): string => {
          if (line.includes('import ')) return 'import';
          if (line.match(/on[A-Z]\w*\s*[:=]/)) return 'event';
          if (line.includes('{') && line.includes('}')) return 'binding';
          if (line.match(/^\s*(get\s+)?[a-zA-Z_]\w*\s*\(/)) return 'method';
          if (line.match(/^\s*[a-zA-Z_]\w*\s*[:=]/)) return 'property';
          return 'other';
        };
        
        const searchInCode = (code: string, fileName: string, fileType: string) => {
          const lines = code.split('\n');
          lines.forEach((line, idx) => {
            if (line.toLowerCase().includes(query)) {
              const start = Math.max(0, idx - 1);
              const end = Math.min(lines.length - 1, idx + 1);
              const context = lines.slice(start, end + 1).join('\n');
              matches.push({ file: fileName, type: fileType, line: idx + 1, context: context.trim(), matchType: detectMatchType(line) });
            }
          });
        };
        
        if (scope === 'all' || scope === 'screens') {
          const { CodeGenerator } = await import('../../utils/CodeGenerator');
          const publishedStores = (componentStore as any).customDataStores.filter((d: any) => d.publishedCode);
          const publishedComponents = (componentStore as any).customComponents.filter((c: any) => c.publishedCode);
          for (const screen of (componentStore as any).screens) {
            const code = CodeGenerator.generateScreenFile(screen, publishedStores, publishedComponents);
            searchInCode(code, screen.name, 'screen');
          }
        }
        
        if (scope === 'all' || scope === 'stores') {
          for (const store of (componentStore as any).customDataStores) {
            if (store.publishedCode) searchInCode(store.publishedCode, store.name, 'store');
          }
        }
        
        if (scope === 'all' || scope === 'customComponents') {
          for (const comp of (componentStore as any).customComponents) {
            if (comp.publishedCode) searchInCode(comp.publishedCode, comp.name, 'customComponent');
          }
        }
        
        result = {
          query: params.query,
          scope,
          totalMatches: matches.length,
          matches,
          summary: {
            screens: matches.filter((m: any) => m.type === 'screen').length,
            stores: matches.filter((m: any) => m.type === 'store').length,
            customComponents: matches.filter((m: any) => m.type === 'customComponent').length,
          },
        };
        break;
      }

      case 'get_code': {
        const { CodeGenerator } = await import('../../utils/CodeGenerator');
        const publishedStores = (componentStore as any).customDataStores.filter((d: any) => d.publishedCode);
        const publishedComponents = (componentStore as any).customComponents.filter((c: any) => c.publishedCode);
        
        const resultData: any = {};
        
        // Collect screen names to fetch
        let screenNames: string[] = params.screens || [];
        
        // Add screens using a specific store
        if (params.screensUsingStore) {
          const storeName = params.screensUsingStore;
          const screensWithStore = (componentStore as any).screens
            .filter((s: any) => s.stores?.includes(storeName))
            .map((s: any) => s.name);
          screenNames = [...new Set([...screenNames, ...screensWithStore])];
        }
        
        if (screenNames.length > 0) {
          resultData.screens = screenNames.map((name: string) => {
            const screen = (componentStore as any).screens.find((s: any) => s.name === name);
            if (!screen) return { name, error: `Screen "${name}" not found` };
            return {
              name: screen.name,
              route: screen.route,
              stores: screen.stores || [],
              componentTree: screen.components,
              generatedCode: CodeGenerator.generateScreenFile(screen, publishedStores, publishedComponents),
            };
          });
        }
        
        if (params.stores && params.stores.length > 0) {
          resultData.stores = params.stores.map((name: string) => {
            const store = (componentStore as any).customDataStores.find((d: any) => d.name === name);
            if (!store || !store.publishedCode) return { name, error: `Store "${name}" not found or not published` };
            return { name: store.name, description: store.description || '', code: store.publishedCode };
          });
        }
        
        if (params.customComponents && params.customComponents.length > 0) {
          resultData.customComponents = params.customComponents.map((name: string) => {
            const comp = (componentStore as any).customComponents.find((c: any) => c.name === name);
            if (!comp || !comp.publishedCode) return { name, error: `Component "${name}" not found or not published` };
            return { name: comp.name, props: comp.properties, acceptsChildren: comp.acceptsChildren, code: comp.publishedCode };
          });
        }
        
        result = resultData;
        break;
      }

      case 'select_screen': {
        const screen = (componentStore as any).screens.find((s: any) => s.name === params.screenName);
        if (!screen) {
          throw new Error(`Screen "${params.screenName}" not found`);
        }
        (uiStore as any).setActiveResource('screen', screen.id);
        (componentStore as any).setActiveScreen(screen.id);
        (componentStore as any).selectComponent(ROOT_VIEW_ID);
        result = { success: true, message: `Selected screen "${params.screenName}"` };
        break;
      }

      case 'refresh_iframe': {
        const refreshed = (uiStore as any).refreshIframe();
        if (!refreshed) {
          result = { success: false, message: 'No preview iframe available to refresh' };
        } else {
          result = { success: true, message: 'Preview iframe refreshed' };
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
        const { captureScreenshot, getCurrentDeviceDimensions } = await import('../../utils/screenshotCapture');
        const screenshotResult = await captureScreenshot();
        
        if (!screenshotResult.success) {
          throw new Error(screenshotResult.error || 'Failed to capture screenshot');
        }
        
        const screenName = (componentStore as any).activeScreen?.name || 'Unknown';
        const { width, height } = getCurrentDeviceDimensions();
        
        const savedScreenshot = await (parseService as any).saveScreenshot(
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
          base64: savedScreenshot.base64,
          screenName,
          width,
          height,
          message: `Screenshot captured: ${screenName} (${width}x${height})`,
        };
        break;
      }

      case 'get_device_info': {
        const { getDevice } = await import('../../config/devices');
        const device = getDevice((componentStore as any).platform);
        const orientation = (componentStore as any).orientation;
        
        const width = orientation === 'portrait' ? device.width : device.height;
        const height = orientation === 'portrait' ? device.height : device.width;
        
        const safeArea = orientation === 'landscape' && device.landscapeSafeArea 
          ? device.landscapeSafeArea 
          : device.safeArea;
        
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
        };
        break;
      }

      case 'reset_context':
        await (agentStore as any).clearAllMessages(appId);
        result = { 
          success: true, 
          message: `Context cleared. Chat history deleted. Call get_app_context to get fresh state.`,
          reason: params.reason,
        };
        break;

      case 'add_to_wishlist': {
        const AgentWishList = Parse.Object.extend('AgentWishList');
        const wish = new AgentWishList();
        const appObj = Parse.Object.createWithoutData('App');
        appObj.id = appId;
        wish.set('app', appObj);
        wish.set('category', params.category);
        wish.set('description', params.description);
        wish.set('context', params.context);
        wish.set('relatedTool', params.relatedTool || null);
        wish.set('priority', params.priority);
        await wish.save();
        result = { success: true, message: 'Wishlist item added' };
        break;
      }

      case 'patch_components': {
        const screen = (componentStore as any).screens.find((s: any) => s.name === params.screen);
        if (!screen) {
          throw new Error(`Screen "${params.screen}" not found`);
        }
        
        if (!params.updates || !Array.isArray(params.updates) || params.updates.length === 0) {
          throw new Error('updates array is required');
        }
        
        (componentStore as any).setActiveScreen(screen.id);
        
        const updateResults: any[] = [];
        for (const update of params.updates) {
          const component = (componentStore as any).findComponentById(update.componentId);
          if (!component) {
            throw new Error(`Component "${update.componentId}" not found in screen "${params.screen}"`);
          }
          
          if (update.props) {
            (componentStore as any).updateComponentProps(update.componentId, update.props);
          }
          if (update.events) {
            const mergedEvents = { ...component.events, ...update.events };
            (componentStore as any).updateComponentEvents(update.componentId, mergedEvents);
          }
          updateResults.push({ componentId: update.componentId, success: true });
        }
        
        result = {
          success: true,
          results: updateResults,
          summary: `Updated ${updateResults.length} component(s)`,
        };
        break;
      }

      case 'get_store_impact': {
        const storeName = params.storeName;
        if (!storeName) throw new Error('storeName is required');
        
        const screensUsingStore: string[] = [];
        const bindingsFound: any[] = [];
        const methodCalls: any[] = [];
        
        const scanComponents = (components: any[], screenName: string) => {
          for (const comp of components) {
            if (comp.props) {
              for (const [, propValue] of Object.entries(comp.props)) {
                if (typeof propValue === 'string') {
                  const bindingRegex = new RegExp(`\\{${storeName}\\.([^}]+)\\}`, 'g');
                  let match;
                  while ((match = bindingRegex.exec(propValue)) !== null) {
                    bindingsFound.push({
                      screen: screenName,
                      componentId: comp.id,
                      componentType: comp.type,
                      binding: match[0],
                    });
                  }
                }
              }
            }
            if (comp.events) {
              for (const [eventName, eventCode] of Object.entries(comp.events)) {
                if (typeof eventCode === 'string') {
                  const methodRegex = new RegExp(`${storeName}\\.([a-zA-Z_][a-zA-Z0-9_]*)\\s*\\(`, 'g');
                  let match;
                  while ((match = methodRegex.exec(eventCode)) !== null) {
                    methodCalls.push({
                      screen: screenName,
                      componentId: comp.id,
                      event: eventName,
                      call: `${storeName}.${match[1]}()`,
                    });
                  }
                }
              }
            }
            if (comp.children) scanComponents(comp.children, screenName);
          }
        };
        
        for (const screen of (componentStore as any).screens) {
          if (screen.stores?.includes(storeName)) {
            screensUsingStore.push(screen.name);
          }
          scanComponents(screen.components || [], screen.name);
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

      case 'validate_bindings': {
        const targetScreens = params.screens && params.screens.length > 0
          ? (componentStore as any).screens.filter((s: any) => params.screens.includes(s.name))
          : (componentStore as any).screens;
        
        const errors: any[] = [];
        const warnings: any[] = [];
        const publishedStores = (componentStore as any).customDataStores.filter((d: any) => d.publishedCode);
        
        const scanComponents = (components: any[], screen: any) => {
          for (const comp of components) {
            if (comp.props) {
              for (const [, propValue] of Object.entries(comp.props)) {
                if (typeof propValue === 'string') {
                  const bindingRegex = /\{(\w+)\.(\w+)(?:\.[^}]*)?\}/g;
                  let match;
                  while ((match = bindingRegex.exec(propValue)) !== null) {
                    const [fullMatch, storeName] = match;
                    const builtInStores = ['theme', 'NavigationService'];
                    if (builtInStores.includes(storeName)) continue;
                    
                    const store = publishedStores.find((s: any) => s.name === storeName);
                    if (!store) {
                      errors.push({
                        screen: screen.name,
                        componentId: comp.id,
                        binding: fullMatch,
                        error: `Store "${storeName}" not found or not published`,
                      });
                      continue;
                    }
                    
                    if (!screen.stores?.includes(storeName)) {
                      warnings.push({
                        screen: screen.name,
                        componentId: comp.id,
                        binding: fullMatch,
                        warning: `Store "${storeName}" not in screen's stores array`,
                      });
                    }
                  }
                }
              }
            }
            if (comp.children) scanComponents(comp.children, screen);
          }
        };
        
        for (const screen of targetScreens) {
          scanComponents(screen.components || [], screen);
        }
        
        result = {
          success: true,
          valid: errors.length === 0,
          screensValidated: targetScreens.map((s: any) => s.name),
          errors,
          warnings,
        };
        break;
      }

      case 'patch_store': {
        const store = (componentStore as any).customDataStores.find((d: any) => d.name === params.storeName);
        if (!store) {
          throw new Error(`Store "${params.storeName}" not found`);
        }
        
        if (!params.patches || !Array.isArray(params.patches) || params.patches.length === 0) {
          throw new Error('patches array is required');
        }
        
        const code = store.draftCode || store.publishedCode || '';
        if (!code) {
          throw new Error(`Store "${params.storeName}" has no code to patch`);
        }
        
        // Apply patches using robust utility with string/comment-aware brace counting
        const patchResult = applyPatches(code, params.patches as Patch[]);
        
        if (!patchResult.success) {
          throw new Error(patchResult.error || 'Failed to apply patches');
        }
        
        const patchedCode = patchResult.code!;
        await (componentStore as any).updateDataStore(appId, store._id, patchedCode);
        const storePath = `src/stores/${params.storeName}.ts`;
        await (editorApiService as any).createOrUpdateFile(storePath, patchedCode);
        
        const validationResult = await (editorApiService as any).validateDataStore(storePath);
        if (!validationResult.valid) {
          throw new Error(`TypeScript validation failed: ${validationResult.errors?.join('; ')}`);
        }
        
        await (componentStore as any).publishDataStore(appId, store._id);
        
        const patchResults = params.patches.map((p: Patch) => ({
          name: p.name,
          action: p.action,
          success: true,
        }));
        
        result = {
          success: true,
          results: patchResults,
          summary: `Applied ${patchResults.length} patch(es)`,
        };
        break;
      }

      default:
        throw new Error(`Unknown tool: ${tool}`);
    }

    return { success: true, result };
  };
};

describe('Ordo Agent Tools', () => {
  const mockAppId = 'test-app-id';
  const executeAction = createMockExecuteAction();

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup default mocks
    (appStore as any).currentApp = { _id: mockAppId };
    (componentStore as any).customDataStores = [];
    (componentStore as any).screens = [];
    (componentStore as any).customComponents = [];
    (componentStore as any).platform = 'ios';
    (componentStore as any).orientation = 'portrait';
    (componentStore as any).activeScreen = null;
    (themeStore as any).themes = [];
    (uiStore as any).refreshIframe = vi.fn(() => true);
    (uiStore as any).setActiveResource = vi.fn();
    (componentStore as any).setActiveScreen = vi.fn();
    (componentStore as any).selectComponent = vi.fn();
    (componentStore as any).updateRootViewStyle = vi.fn();
    (componentStore as any).setScreenComponents = vi.fn(() => ({ success: true }));
    (componentStore as any).fetchInstalledPackages = vi.fn();
    (parseService as any).saveScreenshot = vi.fn(() => Promise.resolve({
      screenshotId: 'screenshot-1',
      url: 'https://example.com/screenshot.png',
      base64: 'base64data',
    }));
  });

  // NOTE: Tests for deprecated tools (create_or_update_data_store, create_or_update_screen, 
  // create_or_update_custom_component) were removed. These tools have been replaced by 
  // create_or_update_code. See the new patch_components, patch_store tests below.

  describe('Deprecated Compound Tools (Skipped)', () => {
    describe.skip('create_or_update_data_store', () => {
      it('should create a new data store', async () => {
        const mockStore = { _id: 'store-1', name: 'TodoStore', publishedCode: null };
        (componentStore as any).customDataStores = [];
        (componentStore as any).createDataStore = vi.fn(() => Promise.resolve(mockStore));
        (componentStore as any).updateDataStore = vi.fn(() => Promise.resolve());
        (componentStore as any).publishDataStore = vi.fn(() => Promise.resolve());
        (editorApiService as any).createOrUpdateFile = vi.fn(() => Promise.resolve());
        (editorApiService as any).validateDataStore = vi.fn(() => Promise.resolve({ valid: true }));

        const action: AgentAction = {
          id: 'action-1',
          tool: 'create_or_update_data_store',
          params: {
            name: 'TodoStore',
            description: 'Todo items store',
            code: 'export class TodoStore {}',
          },
          description: 'Create data store TodoStore',
        };

        const result = await executeAction(action);

        expect(result.success).toBe(true);
        expect(result.result.isNew).toBe(true);
        expect(result.result.name).toBe('TodoStore');
        expect(componentStore.createDataStore).toHaveBeenCalledWith(mockAppId, 'TodoStore', 'Todo items store');
        expect(componentStore.updateDataStore).toHaveBeenCalled();
        expect(componentStore.publishDataStore).toHaveBeenCalled();
      });

      it('should update an existing data store', async () => {
        const mockStore = { _id: 'store-1', name: 'TodoStore', publishedCode: 'old code' };
        (componentStore as any).customDataStores = [mockStore];
        (componentStore as any).updateDataStore = vi.fn(() => Promise.resolve());
        (componentStore as any).publishDataStore = vi.fn(() => Promise.resolve());
        (editorApiService as any).createOrUpdateFile = vi.fn(() => Promise.resolve());
        (editorApiService as any).validateDataStore = vi.fn(() => Promise.resolve({ valid: true }));

        const action: AgentAction = {
          id: 'action-1',
          tool: 'create_or_update_data_store',
          params: {
            name: 'TodoStore',
            code: 'export class TodoStore { updated = true; }',
          },
          description: 'Update data store TodoStore',
        };

        const result = await executeAction(action);

        expect(result.success).toBe(true);
        expect(result.result.isNew).toBe(false);
        expect(componentStore.updateDataStore).toHaveBeenCalled();
        expect(componentStore.publishDataStore).toHaveBeenCalled();
      });

      it('should throw error on validation failure', async () => {
        const mockStore = { _id: 'store-1', name: 'TodoStore' };
        (componentStore as any).customDataStores = [mockStore];
        (componentStore as any).updateDataStore = vi.fn(() => Promise.resolve());
        (editorApiService as any).createOrUpdateFile = vi.fn(() => Promise.resolve());
        (editorApiService as any).validateDataStore = vi.fn(() => Promise.resolve({
          valid: false,
          errors: ['Syntax error on line 1'],
        }));

        const action: AgentAction = {
          id: 'action-1',
          tool: 'create_or_update_data_store',
          params: {
            name: 'TodoStore',
            code: 'invalid code',
          },
          description: 'Update data store TodoStore',
        };

        await expect(executeAction(action)).rejects.toThrow('TypeScript validation failed');
      });

      it('should handle publish failure gracefully', async () => {
        const mockStore = { _id: 'store-1', name: 'TodoStore' };
        (componentStore as any).customDataStores = [mockStore];
        (componentStore as any).updateDataStore = vi.fn(() => Promise.resolve());
        (componentStore as any).publishDataStore = vi.fn(() => Promise.reject(new Error('Publish failed')));
        (editorApiService as any).createOrUpdateFile = vi.fn(() => Promise.resolve());
        (editorApiService as any).validateDataStore = vi.fn(() => Promise.resolve({ valid: true }));

        const action: AgentAction = {
          id: 'action-1',
          tool: 'create_or_update_data_store',
          params: {
            name: 'TodoStore',
            code: 'export class TodoStore {}',
          },
          description: 'Create data store TodoStore',
        };

        await expect(executeAction(action)).rejects.toThrow('failed to publish');
      });
    });

    describe.skip('create_or_update_screen', () => {
      it('should create a new screen', async () => {
        const mockScreen = { id: 'screen-1', name: 'Home', route: '/home', components: [] };
        (componentStore as any).screens = [];
        (componentStore as any).createScreen = vi.fn(() => {
          (componentStore as any).screens.push(mockScreen);
          return Promise.resolve('screen-1');
        });
        (componentStore as any).updateScreen = vi.fn(() => Promise.resolve());
        (componentStore as any).updateScreenLifecycleEvents = vi.fn();

        const action: AgentAction = {
          id: 'action-1',
          tool: 'create_or_update_screen',
          params: {
            name: 'Home',
            route: '/home',
            componentTree: [
              { type: 'View', props: {}, children: [] },
            ],
          },
          description: 'Create screen Home',
        };

        const result = await executeAction(action);

        expect(result.success).toBe(true);
        expect(result.result.isNew).toBe(true);
        expect(result.result.name).toBe('Home');
        expect(componentStore.createScreen).toHaveBeenCalledWith('Home', '/home');
        expect(componentStore.setActiveScreen).toHaveBeenCalledWith('screen-1');
      });

      it('should validate store bindings', async () => {
        const mockScreen = { id: 'screen-1', name: 'Home', route: '/home', components: [] };
        (componentStore as any).screens = [mockScreen];
        (componentStore as any).customDataStores = [];
        (componentStore as any).updateScreen = vi.fn(() => Promise.resolve());

        const action: AgentAction = {
          id: 'action-1',
          tool: 'create_or_update_screen',
          params: {
            name: 'Home',
            route: '/home',
            stores: ['NonExistentStore'],
            componentTree: [],
          },
          description: 'Create screen Home',
        };

        await expect(executeAction(action)).rejects.toThrow('Stores not found or not published');
      });

      it('should allow built-in stores', async () => {
        const mockScreen = { id: 'screen-1', name: 'Home', route: '/home', components: [] };
        (componentStore as any).screens = [mockScreen];
        (componentStore as any).customDataStores = [];
        (componentStore as any).updateScreen = vi.fn(() => Promise.resolve());

        const action: AgentAction = {
          id: 'action-1',
          tool: 'create_or_update_screen',
          params: {
            name: 'Home',
            route: '/home',
            stores: ['theme', 'NavigationService'],
            componentTree: [],
          },
          description: 'Create screen Home',
        };

        const result = await executeAction(action);
        expect(result.success).toBe(true);
      });
    });

    describe.skip('create_or_update_custom_component', () => {
      it('should create a new custom component', async () => {
        (componentStore as any).customComponents = [];
        (componentStore as any).createCodeBasedCustomComponent = vi.fn(() => Promise.resolve({ id: 'comp-1' }));
        (componentStore as any).updateCustomComponent = vi.fn(() => Promise.resolve());
        (componentStore as any).publishCustomComponent = vi.fn(() => Promise.resolve());
        (editorApiService as any).createOrUpdateFile = vi.fn(() => Promise.resolve());
        (editorApiService as any).validateComponent = vi.fn(() => Promise.resolve({
          valid: true,
          props: [{ name: 'title', type: 'string', required: true, tsType: 'string' }],
          acceptsChildren: false,
        }));

        const action: AgentAction = {
          id: 'action-1',
          tool: 'create_or_update_custom_component',
          params: {
            name: 'CustomCard',
            code: 'export const CustomCard = () => null;',
          },
          description: 'Create custom component CustomCard',
        };

        const result = await executeAction(action);

        expect(result.success).toBe(true);
        expect(result.result.isNew).toBe(true);
        expect(result.result.name).toBe('CustomCard');
        expect(componentStore.createCodeBasedCustomComponent).toHaveBeenCalled();
        expect(componentStore.publishCustomComponent).toHaveBeenCalled();
      });

      it('should throw error on validation failure', async () => {
        (componentStore as any).customComponents = [];
        (componentStore as any).createCodeBasedCustomComponent = vi.fn(() => Promise.resolve({ id: 'comp-1' }));
        (componentStore as any).updateCustomComponent = vi.fn(() => Promise.resolve());
        (editorApiService as any).createOrUpdateFile = vi.fn(() => Promise.resolve());
        (editorApiService as any).validateComponent = vi.fn(() => Promise.resolve({
          valid: false,
          errors: ['Syntax error'],
        }));

        const action: AgentAction = {
          id: 'action-1',
          tool: 'create_or_update_custom_component',
          params: {
            name: 'CustomCard',
            code: 'invalid code',
          },
          description: 'Create custom component CustomCard',
        };

        await expect(executeAction(action)).rejects.toThrow('Custom component validation failed');
      });
    });
  });

  describe('Delete Tools', () => {
    it('should delete a screen', async () => {
      const mockScreen = { id: 'screen-1', name: 'Home' };
      (componentStore as any).screens = [mockScreen];
      (componentStore as any).deleteScreen = vi.fn(() => Promise.resolve());

      const action: AgentAction = {
        id: 'action-1',
        tool: 'delete_screen',
        params: { name: 'Home' },
        description: 'Delete screen Home',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(componentStore.deleteScreen).toHaveBeenCalledWith('screen-1');
    });

    it('should throw error if screen not found', async () => {
      (componentStore as any).screens = [];

      const action: AgentAction = {
        id: 'action-1',
        tool: 'delete_screen',
        params: { name: 'NonExistent' },
        description: 'Delete screen NonExistent',
      };

      await expect(executeAction(action)).rejects.toThrow('Screen "NonExistent" not found');
    });

    it('should delete a data store', async () => {
      const mockStore = { _id: 'store-1', name: 'TodoStore' };
      (componentStore as any).customDataStores = [mockStore];
      (componentStore as any).deleteDataStore = vi.fn(() => Promise.resolve());

      const action: AgentAction = {
        id: 'action-1',
        tool: 'delete_data_store',
        params: { name: 'TodoStore' },
        description: 'Delete data store TodoStore',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(componentStore.deleteDataStore).toHaveBeenCalledWith(mockAppId, 'store-1');
    });

    it('should delete a custom component', async () => {
      const mockComponent = { _id: 'comp-1', name: 'CustomCard' };
      (componentStore as any).customComponents = [mockComponent];
      (componentStore as any).deleteCustomComponent = vi.fn(() => Promise.resolve());

      const action: AgentAction = {
        id: 'action-1',
        tool: 'delete_custom_component',
        params: { name: 'CustomCard' },
        description: 'Delete custom component CustomCard',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(componentStore.deleteCustomComponent).toHaveBeenCalledWith('comp-1');
    });
  });

  describe('Read Tools', () => {
    it('should get app context', async () => {
      (componentStore as any).screens = [{ id: 'screen-1', name: 'Home' }];
      (componentStore as any).customDataStores = [{ _id: 'store-1', name: 'TodoStore' }];
      (themeStore as any).themes = [{ id: 'theme-1', name: 'Default' }];

      const action: AgentAction = {
        id: 'action-1',
        tool: 'get_app_context',
        params: {},
        description: 'Get app context',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.screens).toHaveLength(1);
      expect(result.result.stores).toHaveLength(1);
      expect(result.result.themes).toHaveLength(1);
    });

    it('should get component reference', async () => {
      (parseService as any).getComponentReference = vi.fn(() => Promise.resolve({ Button: {} }));

      const action: AgentAction = {
        id: 'action-1',
        tool: 'get_component_reference',
        params: { components: ['Button'] },
        description: 'Get component reference',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(parseService.getComponentReference).toHaveBeenCalledWith(['Button']);
    });

    it('should get app logs with limit', async () => {
      (parseService as any).agentGetAppLogs = vi.fn(() => Promise.resolve({ logs: [] }));

      const action: AgentAction = {
        id: 'action-1',
        tool: 'get_app_logs',
        params: { limit: 50 },
        description: 'Get app logs',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(parseService.agentGetAppLogs).toHaveBeenCalledWith(mockAppId, 50);
    });

    it('should cap app logs limit at 100', async () => {
      (parseService as any).agentGetAppLogs = vi.fn(() => Promise.resolve({ logs: [] }));

      const action: AgentAction = {
        id: 'action-1',
        tool: 'get_app_logs',
        params: { limit: 200 },
        description: 'Get app logs',
      };

      await executeAction(action);

      expect(parseService.agentGetAppLogs).toHaveBeenCalledWith(mockAppId, 100);
    });

    it('should get database schema', async () => {
      (parseService as any).agentGetDatabaseSchema = vi.fn(() => Promise.resolve({
        success: true,
        classes: [
          { className: 'Product', fields: { name: 'String', price: 'Number' } },
          { className: 'Category', fields: { name: 'String' } },
        ],
        count: 2,
      }));

      const action: AgentAction = {
        id: 'action-1',
        tool: 'get_database_schema',
        params: {},
        description: 'Get database schema',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.classes).toHaveLength(2);
      expect(parseService.agentGetDatabaseSchema).toHaveBeenCalledWith(mockAppId);
    });

    it('should query database with parameters', async () => {
      (parseService as any).agentQueryDatabase = vi.fn(() => Promise.resolve({
        success: true,
        className: 'Product',
        results: [{ objectId: 'prod-1', name: 'Widget', price: 100 }],
        count: 1,
        returned: 1,
      }));

      const action: AgentAction = {
        id: 'action-1',
        tool: 'query_database',
        params: {
          className: 'Product',
          where: { price: { $gt: 50 } },
          limit: 10,
          order: '-createdAt',
        },
        description: 'Query database',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.className).toBe('Product');
      expect(result.result.results).toHaveLength(1);
      expect(parseService.agentQueryDatabase).toHaveBeenCalledWith(mockAppId, {
        className: 'Product',
        where: { price: { $gt: 50 } },
        limit: 10,
        skip: undefined,
        order: '-createdAt',
        keys: undefined,
        include: undefined,
      });
    });

    // Deprecated: get_screen_code replaced by get_code
    it.skip('should get screen code', async () => {
      const mockScreen = {
        id: 'screen-1',
        name: 'Home',
        route: '/home',
        components: [],
        stores: [],
      };
      (componentStore as any).screens = [mockScreen];
      (componentStore as any).customDataStores = [];
      (componentStore as any).customComponents = [];

      const action: AgentAction = {
        id: 'action-1',
        tool: 'get_screen_code',
        params: { name: 'Home' },
        description: 'Get screen code',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.name).toBe('Home');
      expect(result.result.generatedCode).toBeDefined();
    });

    it.skip('should return error for non-existent screen code', async () => {
      (componentStore as any).screens = [];

      const action: AgentAction = {
        id: 'action-1',
        tool: 'get_screen_code',
        params: { name: 'NonExistent' },
        description: 'Get screen code',
      };

      const result = await executeAction(action);

      expect(result.result.error).toContain('does not exist');
    });
  });

  describe('Theme Tools', () => {
    it('should create a new theme', async () => {
      (themeStore as any).themes = [];
      (themeStore as any).saveTheme = vi.fn(() => Promise.resolve('theme-1'));
      (themeStore as any).setActiveTheme = vi.fn(() => Promise.resolve());

      const action: AgentAction = {
        id: 'action-1',
        tool: 'create_or_update_theme',
        params: {
          name: 'Ocean Blue',
          colors: { primary: '#6750A4' },
        },
        description: 'Create theme Ocean Blue',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.action).toBe('created');
      expect(themeStore.saveTheme).toHaveBeenCalled();
      expect(themeStore.setActiveTheme).toHaveBeenCalled();
    });

    it('should update an existing theme', async () => {
      const mockTheme = { id: 'theme-1', name: 'Ocean Blue' };
      (themeStore as any).themes = [mockTheme];
      (parseService as any).updateTheme = vi.fn(() => Promise.resolve());
      (themeStore as any).fetchThemes = vi.fn(() => Promise.resolve());
      (themeStore as any).setActiveTheme = vi.fn(() => Promise.resolve());

      const action: AgentAction = {
        id: 'action-1',
        tool: 'create_or_update_theme',
        params: {
          name: 'Ocean Blue',
          colors: { primary: '#FF0000' },
        },
        description: 'Update theme Ocean Blue',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.action).toBe('updated');
      expect(parseService.updateTheme).toHaveBeenCalled();
    });

    it('should delete a theme', async () => {
      (themeStore as any).deleteTheme = vi.fn(() => Promise.resolve());

      const action: AgentAction = {
        id: 'action-1',
        tool: 'delete_theme',
        params: { themeId: 'theme-1' },
        description: 'Delete theme',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(themeStore.deleteTheme).toHaveBeenCalledWith('theme-1');
    });

    it('should set theme mode', async () => {
      (themeStore as any).setThemeMode = vi.fn(() => Promise.resolve());

      const action: AgentAction = {
        id: 'action-1',
        tool: 'set_theme_mode',
        params: { mode: 'dark' },
        description: 'Set theme mode',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(themeStore.setThemeMode).toHaveBeenCalledWith('dark');
    });
  });

  describe('Package Tools', () => {
    it('should install a package', async () => {
      (editorApiService as any).installPackage = vi.fn(() => Promise.resolve({ success: true }));
      (componentStore as any).fetchInstalledPackages = vi.fn(() => Promise.resolve());

      const action: AgentAction = {
        id: 'action-1',
        tool: 'install_package',
        params: { name: 'lodash', isDev: false },
        description: 'Install package lodash',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(editorApiService.installPackage).toHaveBeenCalledWith('lodash', false);
      expect(componentStore.fetchInstalledPackages).toHaveBeenCalled();
    });

    it('should remove a package', async () => {
      (editorApiService as any).removePackage = vi.fn(() => Promise.resolve({ success: true }));
      (componentStore as any).fetchInstalledPackages = vi.fn(() => Promise.resolve());

      const action: AgentAction = {
        id: 'action-1',
        tool: 'remove_package',
        params: { name: 'lodash' },
        description: 'Remove package lodash',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(editorApiService.removePackage).toHaveBeenCalledWith('lodash');
      expect(componentStore.fetchInstalledPackages).toHaveBeenCalled();
    });
  });

  describe('Snapshot Tools', () => {
    it('should create a snapshot', async () => {
      (parseService as any).createSnapshot = vi.fn(() => Promise.resolve({ id: 'snapshot-1' }));

      const action: AgentAction = {
        id: 'action-1',
        tool: 'create_snapshot',
        params: { message: 'Before major changes' },
        description: 'Create snapshot',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(parseService.createSnapshot).toHaveBeenCalledWith(mockAppId, 'Before major changes');
    });
  });

  describe('UI Interaction Tools', () => {
    it('should select a screen', async () => {
      const mockScreen = { id: 'screen-1', name: 'Home' };
      (componentStore as any).screens = [mockScreen];
      (uiStore as any).setActiveResource = vi.fn();
      (componentStore as any).setActiveScreen = vi.fn();
      (componentStore as any).selectComponent = vi.fn();

      const action: AgentAction = {
        id: 'action-1',
        tool: 'select_screen',
        params: { screenName: 'Home' },
        description: 'Select screen Home',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(uiStore.setActiveResource).toHaveBeenCalledWith('screen', 'screen-1');
      expect(componentStore.setActiveScreen).toHaveBeenCalledWith('screen-1');
      expect(componentStore.selectComponent).toHaveBeenCalledWith(ROOT_VIEW_ID);
    });

    it('should refresh iframe', async () => {
      (uiStore as any).refreshIframe = vi.fn(() => true);

      const action: AgentAction = {
        id: 'action-1',
        tool: 'refresh_iframe',
        params: {},
        description: 'Refresh iframe',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.message).toBe('Preview iframe refreshed');
    });

    it('should handle iframe refresh failure', async () => {
      (uiStore as any).refreshIframe = vi.fn(() => false);

      const action: AgentAction = {
        id: 'action-1',
        tool: 'refresh_iframe',
        params: {},
        description: 'Refresh iframe',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.success).toBe(false);
      expect(result.result.message).toContain('No preview iframe');
    });

    it('should wait for specified seconds', async () => {
      const startTime = Date.now();

      const action: AgentAction = {
        id: 'action-1',
        tool: 'wait',
        params: { seconds: 1 },
        description: 'Wait 1 seconds',
      };

      const result = await executeAction(action);
      const elapsed = Date.now() - startTime;

      expect(result.success).toBe(true);
      expect(elapsed).toBeGreaterThanOrEqual(1000);
      expect(elapsed).toBeLessThan(1100);
    });

    it('should clamp wait time between 1 and 10 seconds', async () => {
      vi.useFakeTimers();
      
      const action1: AgentAction = {
        id: 'action-1',
        tool: 'wait',
        params: { seconds: 0 },
        description: 'Wait 0 seconds',
      };

      const promise1 = executeAction(action1);
      await vi.advanceTimersByTimeAsync(1000);
      const result1 = await promise1;
      expect(result1.result.message).toContain('1 seconds');

      const action2: AgentAction = {
        id: 'action-2',
        tool: 'wait',
        params: { seconds: 20 },
        description: 'Wait 20 seconds',
      };

      const promise2 = executeAction(action2);
      await vi.advanceTimersByTimeAsync(10000);
      const result2 = await promise2;
      expect(result2.result.message).toContain('10 seconds');
      
      vi.useRealTimers();
    });

    it('should take a screenshot', async () => {
      const mockScreen = { id: 'screen-1', name: 'Home' };
      (componentStore as any).activeScreen = mockScreen;
      (parseService as any).saveScreenshot = vi.fn(() => Promise.resolve({
        screenshotId: 'screenshot-1',
        url: 'https://example.com/screenshot.png',
        base64: 'base64data',
      }));

      const action: AgentAction = {
        id: 'action-1',
        tool: 'take_screenshot',
        params: {},
        description: 'Take screenshot',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.screenName).toBe('Home');
      expect(result.result.width).toBe(375);
      expect(result.result.height).toBe(812);
      expect(parseService.saveScreenshot).toHaveBeenCalled();
    });

    it('should get device info', async () => {
      (componentStore as any).platform = 'ios';
      (componentStore as any).orientation = 'portrait';

      const action: AgentAction = {
        id: 'action-1',
        tool: 'get_device_info',
        params: {},
        description: 'Get device info',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.deviceId).toBe('iphone-14');
      expect(result.result.width).toBe(375);
      expect(result.result.height).toBe(812);
      expect(result.result.orientation).toBe('portrait');
    });
  });

  describe('Context Management Tools', () => {
    it('should reset context', async () => {
      (agentStore as any).clearAllMessages = vi.fn(() => Promise.resolve());

      const action: AgentAction = {
        id: 'action-1',
        tool: 'reset_context',
        params: { reason: 'Major rewrite complete' },
        description: 'Reset context',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(agentStore.clearAllMessages).toHaveBeenCalledWith(mockAppId);
      expect(result.result.reason).toBe('Major rewrite complete');
    });
  });

  describe('Human-in-the-Loop Tools', () => {
    it('should handle request_human_action with completed status', async () => {
      const action: AgentAction = {
        id: 'action-1',
        tool: 'request_human_action',
        params: {
          action: 'Click the Add Product button and fill in the form',
          reason: 'Testing the add product flow',
          _testCompleted: true,
          _testNotes: 'Added a test product successfully',
        },
        description: 'Request human action',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.completed).toBe(true);
      expect(result.result.status).toBe('completed');
      expect(result.result.notes).toBe('Added a test product successfully');
    });

    it('should handle request_human_action with skipped status', async () => {
      const action: AgentAction = {
        id: 'action-1',
        tool: 'request_human_action',
        params: {
          action: 'Navigate to settings and enable dark mode',
          reason: 'Testing theme switching',
          _testCompleted: false,
          _testNotes: 'Cannot access settings right now',
        },
        description: 'Request human action',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.completed).toBe(false);
      expect(result.result.status).toBe('skipped');
      expect(result.result.notes).toBe('Cannot access settings right now');
    });

    it('should handle request_human_action without notes', async () => {
      const action: AgentAction = {
        id: 'action-1',
        tool: 'request_human_action',
        params: {
          action: 'Scroll to the bottom of the list',
          _testCompleted: true,
        },
        description: 'Request human action',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.completed).toBe(true);
      expect(result.result.notes).toBeNull();
    });
  });

  describe('patch_components', () => {
    it('should update component props by ID', async () => {
      const mockComponent = {
        id: 'Button-abc123',
        type: 'Button',
        props: { children: 'Old Text' },
        events: {},
        children: [],
      };
      const mockScreen = {
        id: 'screen-1',
        name: 'Home',
        components: [mockComponent],
        stores: [],
      };

      (componentStore as any).screens = [mockScreen];
      (componentStore as any).setActiveScreen = vi.fn();
      (componentStore as any).findComponentById = vi.fn().mockReturnValue(mockComponent);
      (componentStore as any).updateComponentProps = vi.fn();
      (componentStore as any).updateComponentEvents = vi.fn();

      const action: AgentAction = {
        id: 'action-1',
        tool: 'patch_components',
        params: {
          screen: 'Home',
          updates: [
            { componentId: 'Button-abc123', props: { children: 'New Text' } },
          ],
        },
        description: 'Update component',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.results).toHaveLength(1);
      expect(result.result.results[0].success).toBe(true);
      expect((componentStore as any).updateComponentProps).toHaveBeenCalledWith(
        'Button-abc123',
        { children: 'New Text' }
      );
    });

    it('should throw error for non-existent screen', async () => {
      (componentStore as any).screens = [];

      const action: AgentAction = {
        id: 'action-1',
        tool: 'patch_components',
        params: {
          screen: 'NonExistent',
          updates: [{ componentId: 'Button-abc123', props: {} }],
        },
        description: 'Update component',
      };

      await expect(executeAction(action)).rejects.toThrow('Screen "NonExistent" not found');
    });

    it('should throw error for non-existent component', async () => {
      const mockScreen = {
        id: 'screen-1',
        name: 'Home',
        components: [],
        stores: [],
      };

      (componentStore as any).screens = [mockScreen];
      (componentStore as any).setActiveScreen = vi.fn();
      (componentStore as any).findComponentById = vi.fn().mockReturnValue(null);

      const action: AgentAction = {
        id: 'action-1',
        tool: 'patch_components',
        params: {
          screen: 'Home',
          updates: [{ componentId: 'Button-xyz', props: {} }],
        },
        description: 'Update component',
      };

      await expect(executeAction(action)).rejects.toThrow('Component "Button-xyz" not found');
    });
  });

  describe('get_store_impact', () => {
    it('should find screens using a store', async () => {
      const mockScreen = {
        id: 'screen-1',
        name: 'Dashboard',
        stores: ['ProductStore'],
        components: [
          {
            id: 'Text-1',
            type: 'Text',
            props: { children: '{ProductStore.name}' },
            events: {},
            children: [],
          },
          {
            id: 'Button-1',
            type: 'Button',
            props: {},
            events: { onPress: 'ProductStore.loadProducts()' },
            children: [],
          },
        ],
      };

      (componentStore as any).screens = [mockScreen];

      const action: AgentAction = {
        id: 'action-1',
        tool: 'get_store_impact',
        params: { storeName: 'ProductStore' },
        description: 'Get store impact',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.screensUsingStore).toContain('Dashboard');
      expect(result.result.bindingsFound).toHaveLength(1);
      expect(result.result.bindingsFound[0].binding).toBe('{ProductStore.name}');
      expect(result.result.methodCalls).toHaveLength(1);
      expect(result.result.methodCalls[0].call).toBe('ProductStore.loadProducts()');
    });

    it('should return empty results for unused store', async () => {
      (componentStore as any).screens = [];

      const action: AgentAction = {
        id: 'action-1',
        tool: 'get_store_impact',
        params: { storeName: 'UnusedStore' },
        description: 'Get store impact',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.screensUsingStore).toHaveLength(0);
      expect(result.result.bindingsFound).toHaveLength(0);
      expect(result.result.methodCalls).toHaveLength(0);
    });
  });

  describe('validate_bindings', () => {
    it('should detect invalid bindings', async () => {
      const mockScreen = {
        id: 'screen-1',
        name: 'Home',
        stores: [],
        components: [
          {
            id: 'Text-1',
            type: 'Text',
            props: { children: '{NonExistentStore.value}' },
            events: {},
            children: [],
          },
        ],
      };

      (componentStore as any).screens = [mockScreen];
      (componentStore as any).customDataStores = [];

      const action: AgentAction = {
        id: 'action-1',
        tool: 'validate_bindings',
        params: {},
        description: 'Validate bindings',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.valid).toBe(false);
      expect(result.result.errors).toHaveLength(1);
      expect(result.result.errors[0].error).toContain('not found or not published');
    });

    it('should warn when store not in screen stores array', async () => {
      const mockScreen = {
        id: 'screen-1',
        name: 'Home',
        stores: [], // ProductStore not included
        components: [
          {
            id: 'Text-1',
            type: 'Text',
            props: { children: '{ProductStore.name}' },
            events: {},
            children: [],
          },
        ],
      };

      const mockStore = {
        name: 'ProductStore',
        publishedCode: 'class ProductStore { name = "test"; }',
      };

      (componentStore as any).screens = [mockScreen];
      (componentStore as any).customDataStores = [mockStore];

      const action: AgentAction = {
        id: 'action-1',
        tool: 'validate_bindings',
        params: { screens: ['Home'] },
        description: 'Validate bindings',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.warnings).toHaveLength(1);
      expect(result.result.warnings[0].warning).toContain('not in screen\'s stores array');
    });
  });

  describe('patch_store', () => {
    it('should patch a store method', async () => {
      const mockStore = {
        _id: 'store-1',
        name: 'CartStore',
        draftCode: `class CartStore {
  items = [];
  
  addItem(item) {
    this.items.push(item);
  }
}`,
        publishedCode: null,
      };

      (componentStore as any).customDataStores = [mockStore];
      (componentStore as any).updateDataStore = vi.fn().mockResolvedValue(undefined);
      (componentStore as any).publishDataStore = vi.fn().mockResolvedValue(undefined);
      (editorApiService as any).createOrUpdateFile = vi.fn().mockResolvedValue(undefined);
      (editorApiService as any).validateDataStore = vi.fn().mockResolvedValue({ valid: true });

      const action: AgentAction = {
        id: 'action-1',
        tool: 'patch_store',
        params: {
          storeName: 'CartStore',
          patches: [
            {
              type: 'method',
              name: 'addItem',
              code: 'addItem(item) { console.log("Adding"); this.items.push(item); }',
              action: 'replace',
            },
          ],
        },
        description: 'Patch store',
      };

      const result = await executeAction(action);

      expect(result.success).toBe(true);
      expect(result.result.results).toHaveLength(1);
      expect(result.result.results[0].success).toBe(true);
      expect((componentStore as any).updateDataStore).toHaveBeenCalled();
    });

    it('should throw error for non-existent store', async () => {
      (componentStore as any).customDataStores = [];

      const action: AgentAction = {
        id: 'action-1',
        tool: 'patch_store',
        params: {
          storeName: 'NonExistent',
          patches: [{ type: 'method', name: 'test', code: 'test() {}', action: 'add' }],
        },
        description: 'Patch store',
      };

      await expect(executeAction(action)).rejects.toThrow('Store "NonExistent" not found');
    });
  });

  describe('Error Handling', () => {
    it('should throw error when no app is selected', async () => {
      (appStore as any).currentApp = null;

      const action: AgentAction = {
        id: 'action-1',
        tool: 'get_app_context',
        params: {},
        description: 'Get app context',
      };

      await expect(executeAction(action)).rejects.toThrow('No app selected');
    });

    it('should throw error for unknown tool', async () => {
      const action: AgentAction = {
        id: 'action-1',
        tool: 'unknown_tool' as any,
        params: {},
        description: 'Unknown tool',
      };

      await expect(executeAction(action)).rejects.toThrow('Unknown tool');
    });
  });
});

