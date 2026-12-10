/**
 * Navigation Parser Service
 * Extracts navigation relationships from screens and stores to build app wireframe
 */

/// <reference path="../types.d.ts" />

// ============================================================================
// Types
// ============================================================================

export interface ComponentContext {
  id: string;
  type: string;
  label: string | null;
  path: string;
  siblingIndex: number;
}

export interface NavigationEdge {
  from: string;
  to: string;
  trigger: string;
  method: 'navigate' | 'reset' | 'replace' | 'goBack';
  component?: ComponentContext;
  storeCall?: string;
  traceChain?: string;
}

export interface StoreMethodNavigation {
  target: string;
  method: 'navigate' | 'reset' | 'replace';
}

export interface StoreNavigationMap {
  storeName: string;
  methods: Record<string, StoreMethodNavigation[]>;
}

export interface ScreenNode {
  name: string;
  route: string;
  params: string[];
  components: string[];
}

export interface Wireframe {
  screens: ScreenNode[];
  edges: NavigationEdge[];
  storeNavigations: StoreNavigationMap[];
  warnings: string[];
  generatedAt: string;
}

interface ComponentNode {
  id: string;
  type: string;
  props?: Record<string, unknown>;
  events?: Record<string, string>;
  children?: ComponentNode[];
}

// ============================================================================
// Extraction Functions
// ============================================================================

/**
 * Extract route parameters from a route string
 * e.g., /doc/:docId -> ['docId']
 */
function extractRouteParams(route: string): string[] {
  const paramRegex = /:(\w+)/g;
  const params: string[] = [];
  let match;
  while ((match = paramRegex.exec(route)) !== null) {
    params.push(match[1]);
  }
  return params;
}

/**
 * Extract unique component types from a component tree
 */
function extractComponentTypes(tree: ComponentNode[]): string[] {
  const types = new Set<string>();
  
  function traverse(node: ComponentNode) {
    types.add(node.type);
    if (node.children) {
      node.children.forEach(traverse);
    }
  }
  
  tree.forEach(traverse);
  return Array.from(types);
}

/**
 * Parse navigation calls from a code string
 */
function parseNavigationCalls(code: string): Array<{ target: string; method: 'navigate' | 'reset' | 'replace' }> {
  const results: Array<{ target: string; method: 'navigate' | 'reset' | 'replace' }> = [];
  const navRegex = /NavigationService\.(navigate|reset|replace)\(['"](\w+)['"]/g;
  
  let match;
  while ((match = navRegex.exec(code)) !== null) {
    results.push({
      method: match[1] as 'navigate' | 'reset' | 'replace',
      target: match[2]
    });
  }
  
  return results;
}

/**
 * Parse store method calls from a code string
 */
function parseStoreMethodCalls(code: string): Array<{ store: string; method: string }> {
  const results: Array<{ store: string; method: string }> = [];
  const storeRegex = /(\w+Store)\.(\w+)\(/g;
  
  let match;
  while ((match = storeRegex.exec(code)) !== null) {
    results.push({
      store: match[1],
      method: match[2]
    });
  }
  
  return results;
}

/**
 * Extract navigation edges from a component tree
 */
export function extractFromComponentTree(
  tree: ComponentNode[],
  screenName: string
): { edges: NavigationEdge[]; storeCalls: Array<{ trigger: string; store: string; method: string; component: ComponentContext }> } {
  const edges: NavigationEdge[] = [];
  const storeCalls: Array<{ trigger: string; store: string; method: string; component: ComponentContext }> = [];
  
  function traverse(
    node: ComponentNode,
    path: string[],
    siblingCounts: Map<string, number>
  ) {
    // Track sibling index
    const count = siblingCounts.get(node.type) || 0;
    siblingCounts.set(node.type, count + 1);
    
    // Build path string
    const pathStr = [...path, `${node.type}[${count + 1}]`].join(' > ');
    
    // Get label from children prop
    const label = typeof node.props?.children === 'string'
      ? node.props.children
      : null;
    
    const componentContext: ComponentContext = {
      id: node.id,
      type: node.type,
      label,
      path: pathStr,
      siblingIndex: count + 1
    };
    
    if (node.events) {
      for (const [eventName, handler] of Object.entries(node.events)) {
        if (typeof handler !== 'string') continue;
        
        // Find direct navigation calls
        const navCalls = parseNavigationCalls(handler);
        for (const nav of navCalls) {
          edges.push({
            from: screenName,
            to: nav.target,
            trigger: eventName,
            method: nav.method,
            component: componentContext
          });
        }
        
        // Check for goBack
        if (handler.includes('NavigationService.goBack()')) {
          edges.push({
            from: screenName,
            to: '__BACK__',
            trigger: eventName,
            method: 'goBack',
            component: componentContext
          });
        }
        
        // Find store method calls
        const storeMethodCalls = parseStoreMethodCalls(handler);
        for (const call of storeMethodCalls) {
          storeCalls.push({
            trigger: eventName,
            store: call.store,
            method: call.method,
            component: componentContext
          });
        }
      }
    }
    
    // Recurse into children with fresh sibling counts
    if (node.children) {
      const childCounts = new Map<string, number>();
      for (const child of node.children) {
        traverse(child, [...path, node.type], childCounts);
      }
    }
  }
  
  const rootCounts = new Map<string, number>();
  for (const node of tree) {
    traverse(node, [], rootCounts);
  }
  
  return { edges, storeCalls };
}

/**
 * Extract navigation edges from lifecycle handlers
 */
export function extractFromLifecycle(
  lifecycleEvents: { onEnter?: string; onLeave?: string } | null,
  screenName: string
): { edges: NavigationEdge[]; storeCalls: Array<{ trigger: string; store: string; method: string }> } {
  const edges: NavigationEdge[] = [];
  const storeCalls: Array<{ trigger: string; store: string; method: string }> = [];
  
  if (!lifecycleEvents) return { edges, storeCalls };
  
  const handlers: Array<{ name: string; code: string }> = [];
  if (lifecycleEvents.onEnter) handlers.push({ name: 'onEnter', code: lifecycleEvents.onEnter });
  if (lifecycleEvents.onLeave) handlers.push({ name: 'onLeave', code: lifecycleEvents.onLeave });
  
  for (const handler of handlers) {
    // Find direct navigation calls
    const navCalls = parseNavigationCalls(handler.code);
    for (const nav of navCalls) {
      edges.push({
        from: screenName,
        to: nav.target,
        trigger: handler.name,
        method: nav.method
      });
    }
    
    // Check for goBack
    if (handler.code.includes('NavigationService.goBack()')) {
      edges.push({
        from: screenName,
        to: '__BACK__',
        trigger: handler.name,
        method: 'goBack'
      });
    }
    
    // Find store method calls
    const storeMethodCalls = parseStoreMethodCalls(handler.code);
    for (const call of storeMethodCalls) {
      storeCalls.push({
        trigger: handler.name,
        store: call.store,
        method: call.method
      });
    }
  }
  
  return { edges, storeCalls };
}

/**
 * Extract navigation map from store code
 */
export function extractFromStoreCode(code: string, storeName: string): StoreNavigationMap {
  const methods: Record<string, StoreMethodNavigation[]> = {};
  
  if (!code) return { storeName, methods };
  
  // Simple regex to find method definitions and their bodies
  // This handles both regular and async methods
  // Pattern: methodName(...) { ... } or methodName = (...) => { ... }
  const methodPatterns = [
    // Regular methods: async? methodName(...) { ... }
    /(?:async\s+)?(\w+)\s*\([^)]*\)\s*(?::\s*[^{]+)?\s*\{([\s\S]*?)(?=\n\s*(?:async\s+)?(?:get\s+|set\s+)?\w+\s*[\(<]|\n\s*\}$|\n\})/g,
    // Arrow methods: methodName = async? (...) => { ... }
    /(\w+)\s*=\s*(?:async\s*)?\([^)]*\)\s*(?::\s*[^=]+)?\s*=>\s*\{([\s\S]*?)(?=\n\s*\w+\s*=|\n\s*\}$|\n\})/g
  ];
  
  for (const pattern of methodPatterns) {
    let match;
    while ((match = pattern.exec(code)) !== null) {
      const methodName = match[1];
      const methodBody = match[2];
      
      // Skip constructor and lifecycle methods
      if (methodName === 'constructor') continue;
      
      const navCalls = parseNavigationCalls(methodBody);
      if (navCalls.length > 0) {
        methods[methodName] = navCalls.map(nav => ({
          target: nav.target,
          method: nav.method
        }));
      }
    }
  }
  
  return { storeName, methods };
}

/**
 * Trace store method calls to their actual navigation targets
 */
export function traceStoreMethodCalls(
  storeCalls: Array<{ trigger: string; store: string; method: string; component?: ComponentContext; screenName: string }>,
  storeNavMaps: StoreNavigationMap[]
): NavigationEdge[] {
  const tracedEdges: NavigationEdge[] = [];
  
  for (const call of storeCalls) {
    const storeMap = storeNavMaps.find(s => s.storeName === call.store);
    if (storeMap?.methods[call.method]) {
      for (const nav of storeMap.methods[call.method]) {
        tracedEdges.push({
          from: call.screenName,
          to: nav.target,
          trigger: call.trigger,
          method: nav.method,
          component: call.component,
          storeCall: `${call.store}.${call.method}()`,
          traceChain: `${call.component ? `${call.component.type} ${call.trigger}` : call.trigger} -> ${call.store}.${call.method}()`
        });
      }
    }
  }
  
  return tracedEdges;
}

/**
 * Detect anti-patterns in the wireframe
 */
export function detectAntiPatterns(wireframe: Wireframe): string[] {
  const warnings: string[] = [];
  const screenNames = new Set(wireframe.screens.map(s => s.name));
  
  for (const edge of wireframe.edges) {
    // Skip goBack edges
    if (edge.to === '__BACK__') continue;
    
    // Self-navigation detection
    if (edge.from === edge.to) {
      const location = edge.component
        ? `${edge.component.type} "${edge.component.label || edge.component.id}"`
        : edge.trigger;
      warnings.push(
        `Self-navigation: "${edge.from}" navigates to itself via ${location}${edge.storeCall ? ` (${edge.storeCall})` : ''}`
      );
    }
    
    // Navigation to non-existent screen
    if (!screenNames.has(edge.to)) {
      warnings.push(
        `Missing screen: "${edge.from}" navigates to non-existent screen "${edge.to}"`
      );
    }
  }
  
  return warnings;
}

/**
 * Build complete wireframe for an app
 */
export async function buildWireframe(appId: string): Promise<Wireframe> {
  // Fetch the app first
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  // Fetch all screens for this app via relation
  const screensRelation = app.relation('screens');
  const screenQuery = screensRelation.query();
  const screens = await screenQuery.find({ useMasterKey: true });
  
  // Fetch all data stores for this app via relation
  const storesRelation = app.relation('dataStores');
  const storeQuery = storesRelation.query();
  const stores = await storeQuery.find({ useMasterKey: true });
  
  // Build store navigation maps
  const storeNavMaps: StoreNavigationMap[] = [];
  for (const store of stores) {
    const code = store.get('publishedCode') || store.get('draftCode') || '';
    const storeMap = extractFromStoreCode(code, store.get('name'));
    if (Object.keys(storeMap.methods).length > 0) {
      storeNavMaps.push(storeMap);
    }
  }
  
  // Build screen nodes and collect edges
  const screenNodes: ScreenNode[] = [];
  const allEdges: NavigationEdge[] = [];
  const allStoreCalls: Array<{ trigger: string; store: string; method: string; component?: ComponentContext; screenName: string }> = [];
  
  for (const screen of screens) {
    const screenName = screen.get('name');
    const route = screen.get('route') || '/';
    const components = screen.get('components') || [];
    const lifecycleEvents = screen.get('lifecycleEvents') || null;
    
    // Build screen node
    screenNodes.push({
      name: screenName,
      route,
      params: extractRouteParams(route),
      components: extractComponentTypes(components)
    });
    
    // Extract from component tree
    const { edges: treeEdges, storeCalls: treeStoreCalls } = extractFromComponentTree(components, screenName);
    allEdges.push(...treeEdges);
    allStoreCalls.push(...treeStoreCalls.map(c => ({ ...c, screenName })));
    
    // Extract from lifecycle
    const { edges: lifecycleEdges, storeCalls: lifecycleStoreCalls } = extractFromLifecycle(lifecycleEvents, screenName);
    allEdges.push(...lifecycleEdges);
    allStoreCalls.push(...lifecycleStoreCalls.map(c => ({ ...c, screenName })));
  }
  
  // Trace store method calls to their navigation targets
  const tracedEdges = traceStoreMethodCalls(allStoreCalls, storeNavMaps);
  allEdges.push(...tracedEdges);
  
  // Build initial wireframe
  const wireframe: Wireframe = {
    screens: screenNodes,
    edges: allEdges,
    storeNavigations: storeNavMaps,
    warnings: [],
    generatedAt: new Date().toISOString()
  };
  
  // Detect anti-patterns
  wireframe.warnings = detectAntiPatterns(wireframe);
  
  return wireframe;
}

/**
 * Regenerate wireframe for an app and save it
 */
export async function regenerateWireframe(appId: string): Promise<void> {
  try {
    const wireframe = await buildWireframe(appId);
    
    // Update app with new wireframe
    const appQuery = new Parse.Query('App');
    const app = await appQuery.get(appId, { useMasterKey: true });
    app.set('wireframe', wireframe);
    await app.save(null, { useMasterKey: true });
    
    console.log(`Wireframe regenerated for app ${appId}: ${wireframe.screens.length} screens, ${wireframe.edges.length} edges, ${wireframe.warnings.length} warnings`);
  } catch (error) {
    console.error(`Failed to regenerate wireframe for app ${appId}:`, error);
  }
}

