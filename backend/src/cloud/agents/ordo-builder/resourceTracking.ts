/**
 * Resource Tracking for Smart Tool Result Handling
 * 
 * Tracks which resources (screens, stores, components) have been fetched
 * and identifies which fetches are still "latest" vs "superseded".
 */

// Tool categories
export const READ_TOOLS = [
  'get_app_context', 'get_code', 'get_component_reference', 'get_expo_plugin_reference',
  'get_navigation_map', 'search_code', 'get_app_logs', 'get_dokku_logs', 'build_check',
  'lint_code', 'get_database_schema', 'query_database', 'validate_schema', 'validate_bindings',
  'get_store_impact', 'get_device_info', 'search_icons',
];

export const UI_TOOLS = [
  'select_screen', 'refresh_iframe', 'wait', 'take_screenshot', 'clear_app_logs',
];

/**
 * Represents a resource that can be tracked
 */
export interface ResourceKey {
  type: 'screen' | 'store' | 'customComponent' | 'component_ref' | 'plugin_ref' | 'singleton' | 'query';
  name: string;
}

/**
 * Tracking info for when a resource was last fetched
 */
export interface ResourceFetch {
  actionId: string;
  messageIndex: number;
}

/**
 * Extract all resource keys from a tool call
 * Returns an array of resource keys that this tool call fetches
 */
export function extractResourceKeys(toolName: string, params: Record<string, any> | null | undefined): ResourceKey[] {
  const keys: ResourceKey[] = [];
  const p = params || {};

  switch (toolName) {
    // Singleton tools - one resource per tool type
    case 'get_app_context':
      keys.push({ type: 'singleton', name: 'app_context' });
      break;
    case 'get_navigation_map':
      keys.push({ type: 'singleton', name: 'navigation_map' });
      break;
    case 'get_app_logs':
      keys.push({ type: 'singleton', name: 'app_logs' });
      break;
    case 'get_dokku_logs':
      keys.push({ type: 'singleton', name: 'dokku_logs' });
      break;
    case 'build_check':
      keys.push({ type: 'singleton', name: 'build_check' });
      break;
    case 'get_database_schema':
      keys.push({ type: 'singleton', name: 'db_schema' });
      break;
    case 'validate_schema':
      keys.push({ type: 'singleton', name: 'validate_schema' });
      break;
    case 'get_device_info':
      keys.push({ type: 'singleton', name: 'device_info' });
      break;

    // get_code - tracks individual screens, stores, and custom components
    case 'get_code':
      if (Array.isArray(p.screens)) {
        for (const screen of p.screens) {
          keys.push({ type: 'screen', name: String(screen) });
        }
      }
      if (Array.isArray(p.stores)) {
        for (const store of p.stores) {
          keys.push({ type: 'store', name: String(store) });
        }
      }
      if (Array.isArray(p.customComponents)) {
        for (const comp of p.customComponents) {
          keys.push({ type: 'customComponent', name: String(comp) });
        }
      }
      // screensUsingStore is dynamic - we don't know which screens until result
      // Track as a query so it's always considered fresh
      if (p.screensUsingStore) {
        keys.push({ type: 'query', name: `screensUsingStore:${p.screensUsingStore}` });
      }
      break;

    // get_component_reference - tracks each component individually
    case 'get_component_reference':
      if (Array.isArray(p.components)) {
        for (const comp of p.components) {
          keys.push({ type: 'component_ref', name: String(comp) });
        }
      }
      break;

    // get_expo_plugin_reference - tracks each plugin individually
    case 'get_expo_plugin_reference':
      if (Array.isArray(p.plugins)) {
        for (const plugin of p.plugins) {
          keys.push({ type: 'plugin_ref', name: String(plugin) });
        }
      }
      break;

    // search_code - unique per query+scope combination
    case 'search_code':
      keys.push({ type: 'query', name: `search:${p.query || ''}:${p.scope || 'all'}` });
      break;

    // lint_code - per path
    case 'lint_code':
      keys.push({ type: 'query', name: `lint:${p.path || 'all'}` });
      break;

    // query_database - unique per className and where clause
    case 'query_database':
      const whereStr = p.where ? JSON.stringify(p.where) : '';
      keys.push({ type: 'query', name: `db:${p.className || ''}:${whereStr}` });
      break;

    // validate_bindings - per screens array (sorted for consistency)
    case 'validate_bindings':
      const screens = Array.isArray(p.screens) ? [...p.screens].sort().join(',') : 'all';
      keys.push({ type: 'query', name: `validate_bindings:${screens}` });
      break;

    // get_store_impact - per store name
    case 'get_store_impact':
      keys.push({ type: 'query', name: `store_impact:${p.storeName || ''}` });
      break;

    // search_icons - per query+category
    case 'search_icons':
      keys.push({ type: 'query', name: `icons:${p.query || ''}:${p.category || ''}` });
      break;

    default:
      // Unknown read tool - treat as singleton by tool name
      if (READ_TOOLS.includes(toolName)) {
        keys.push({ type: 'singleton', name: toolName });
      }
      break;
  }

  return keys;
}

/**
 * Convert a ResourceKey to a string for use as a Map key
 */
export function resourceKeyToString(key: ResourceKey): string {
  return `${key.type}:${key.name}`;
}

/**
 * Action info from a chat message
 */
export interface ActionInfo {
  id: string;
  tool: string;
  params: Record<string, any>;
}

/**
 * Build a map of latest resource fetches from conversation history
 * Returns a Map where:
 * - Key: resource key string (e.g., "screen:Home", "store:AuthStore")
 * - Value: { actionId, messageIndex } of the LATEST fetch for that resource
 */
export function buildLatestResourceMap(
  messages: Array<{ actions?: ActionInfo[] }>,
): Map<string, ResourceFetch> {
  const latestFetch = new Map<string, ResourceFetch>();

  for (let msgIdx = 0; msgIdx < messages.length; msgIdx++) {
    const msg = messages[msgIdx];
    const actions = msg.actions;
    if (!actions || !Array.isArray(actions)) continue;

    for (const action of actions) {
      if (!READ_TOOLS.includes(action.tool)) continue;

      const resourceKeys = extractResourceKeys(action.tool, action.params);
      for (const key of resourceKeys) {
        const keyStr = resourceKeyToString(key);
        // Later messages overwrite earlier ones (last one wins)
        latestFetch.set(keyStr, { actionId: action.id, messageIndex: msgIdx });
      }
    }
  }

  return latestFetch;
}

/**
 * Check if an action's resources are all superseded (have later fetches)
 * Returns:
 * - 'all_latest': All resources in this action are still the latest fetch
 * - 'all_superseded': All resources have been fetched again later
 * - 'partial': Some resources are latest, some are superseded
 */
export function checkActionFreshness(
  action: ActionInfo,
  latestResourceMap: Map<string, ResourceFetch>,
): 'all_latest' | 'all_superseded' | 'partial' {
  if (!READ_TOOLS.includes(action.tool)) {
    return 'all_latest'; // Non-read tools don't have freshness concept
  }

  const resourceKeys = extractResourceKeys(action.tool, action.params);
  
  if (resourceKeys.length === 0) {
    return 'all_latest'; // No resources tracked = consider fresh
  }

  let latestCount = 0;
  let supersededCount = 0;

  for (const key of resourceKeys) {
    const keyStr = resourceKeyToString(key);
    const latestFetch = latestResourceMap.get(keyStr);
    
    if (latestFetch && latestFetch.actionId === action.id) {
      latestCount++;
    } else {
      supersededCount++;
    }
  }

  if (latestCount === resourceKeys.length) {
    return 'all_latest';
  } else if (supersededCount === resourceKeys.length) {
    return 'all_superseded';
  } else {
    return 'partial';
  }
}

/**
 * Get list of resources that are still latest vs superseded for an action
 */
export function getResourceFreshness(
  action: ActionInfo,
  latestResourceMap: Map<string, ResourceFetch>,
): { latest: ResourceKey[]; superseded: ResourceKey[] } {
  const resourceKeys = extractResourceKeys(action.tool, action.params);
  const latest: ResourceKey[] = [];
  const superseded: ResourceKey[] = [];

  for (const key of resourceKeys) {
    const keyStr = resourceKeyToString(key);
    const latestFetch = latestResourceMap.get(keyStr);
    
    if (latestFetch && latestFetch.actionId === action.id) {
      latest.push(key);
    } else {
      superseded.push(key);
    }
  }

  return { latest, superseded };
}

/**
 * Generate a summary message for superseded resources
 */
export function generateSupersededSummary(action: ActionInfo): string {
  switch (action.tool) {
    case 'get_code':
      const parts: string[] = [];
      if (action.params?.screens?.length) {
        parts.push(`screens: ${action.params.screens.join(', ')}`);
      }
      if (action.params?.stores?.length) {
        parts.push(`stores: ${action.params.stores.join(', ')}`);
      }
      if (action.params?.customComponents?.length) {
        parts.push(`components: ${action.params.customComponents.join(', ')}`);
      }
      return `Code fetched (${parts.join('; ')}) - superseded by later fetch`;
    
    case 'get_component_reference':
      return `Component reference (${action.params?.components?.join(', ') || ''}) - superseded by later fetch`;
    
    case 'get_expo_plugin_reference':
      return `Plugin reference (${action.params?.plugins?.join(', ') || ''}) - superseded by later fetch`;
    
    case 'search_code':
      return `Search results for "${action.params?.query || ''}" - superseded by later search`;
    
    case 'get_app_context':
      return 'App context - superseded by later fetch';
    
    case 'get_app_logs':
      return 'App logs - superseded by later fetch';
    
    case 'get_dokku_logs':
      return 'Dokku logs - superseded by later fetch';
    
    case 'build_check':
      return 'Build check - superseded by later check';
    
    default:
      return `${action.tool} result - superseded by later call`;
  }
}

