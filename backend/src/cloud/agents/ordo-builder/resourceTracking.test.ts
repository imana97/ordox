/**
 * Unit tests for Resource Tracking
 * Tests all scenarios for extracting resource keys and tracking freshness
 */

import {
  extractResourceKeys,
  resourceKeyToString,
  buildLatestResourceMap,
  checkActionFreshness,
  getResourceFreshness,
  generateSupersededSummary,
  READ_TOOLS,
  UI_TOOLS,
  ActionInfo,
  ResourceKey,
} from './resourceTracking';

describe('extractResourceKeys', () => {
  describe('singleton tools', () => {
    it('should extract singleton key for get_app_context', () => {
      const keys = extractResourceKeys('get_app_context', {});
      expect(keys).toEqual([{ type: 'singleton', name: 'app_context' }]);
    });

    it('should extract singleton key for get_navigation_map', () => {
      const keys = extractResourceKeys('get_navigation_map', {});
      expect(keys).toEqual([{ type: 'singleton', name: 'navigation_map' }]);
    });

    it('should extract singleton key for get_app_logs', () => {
      const keys = extractResourceKeys('get_app_logs', { limit: 50 });
      expect(keys).toEqual([{ type: 'singleton', name: 'app_logs' }]);
    });

    it('should extract singleton key for get_dokku_logs', () => {
      const keys = extractResourceKeys('get_dokku_logs', { lines: 100 });
      expect(keys).toEqual([{ type: 'singleton', name: 'dokku_logs' }]);
    });

    it('should extract singleton key for build_check', () => {
      const keys = extractResourceKeys('build_check', {});
      expect(keys).toEqual([{ type: 'singleton', name: 'build_check' }]);
    });

    it('should extract singleton key for get_database_schema', () => {
      const keys = extractResourceKeys('get_database_schema', {});
      expect(keys).toEqual([{ type: 'singleton', name: 'db_schema' }]);
    });

    it('should extract singleton key for validate_schema', () => {
      const keys = extractResourceKeys('validate_schema', {});
      expect(keys).toEqual([{ type: 'singleton', name: 'validate_schema' }]);
    });

    it('should extract singleton key for get_device_info', () => {
      const keys = extractResourceKeys('get_device_info', {});
      expect(keys).toEqual([{ type: 'singleton', name: 'device_info' }]);
    });
  });

  describe('get_code tool', () => {
    it('should extract individual screen keys', () => {
      const keys = extractResourceKeys('get_code', { screens: ['Home', 'Profile'] });
      expect(keys).toEqual([
        { type: 'screen', name: 'Home' },
        { type: 'screen', name: 'Profile' },
      ]);
    });

    it('should extract individual store keys', () => {
      const keys = extractResourceKeys('get_code', { stores: ['AuthStore', 'CartStore'] });
      expect(keys).toEqual([
        { type: 'store', name: 'AuthStore' },
        { type: 'store', name: 'CartStore' },
      ]);
    });

    it('should extract individual custom component keys', () => {
      const keys = extractResourceKeys('get_code', { customComponents: ['UserCard', 'ProductItem'] });
      expect(keys).toEqual([
        { type: 'customComponent', name: 'UserCard' },
        { type: 'customComponent', name: 'ProductItem' },
      ]);
    });

    it('should extract mixed resource types', () => {
      const keys = extractResourceKeys('get_code', {
        screens: ['Home'],
        stores: ['AuthStore'],
        customComponents: ['UserCard'],
      });
      expect(keys).toHaveLength(3);
      expect(keys).toContainEqual({ type: 'screen', name: 'Home' });
      expect(keys).toContainEqual({ type: 'store', name: 'AuthStore' });
      expect(keys).toContainEqual({ type: 'customComponent', name: 'UserCard' });
    });

    it('should extract screensUsingStore as query', () => {
      const keys = extractResourceKeys('get_code', { screensUsingStore: 'ProductStore' });
      expect(keys).toEqual([{ type: 'query', name: 'screensUsingStore:ProductStore' }]);
    });

    it('should handle empty params', () => {
      const keys = extractResourceKeys('get_code', {});
      expect(keys).toEqual([]);
    });

    it('should handle null params', () => {
      const keys = extractResourceKeys('get_code', null);
      expect(keys).toEqual([]);
    });

    it('should handle undefined params', () => {
      const keys = extractResourceKeys('get_code', undefined);
      expect(keys).toEqual([]);
    });
  });

  describe('get_component_reference tool', () => {
    it('should extract individual component reference keys', () => {
      const keys = extractResourceKeys('get_component_reference', {
        components: ['Button', 'Card', 'TextInput'],
      });
      expect(keys).toEqual([
        { type: 'component_ref', name: 'Button' },
        { type: 'component_ref', name: 'Card' },
        { type: 'component_ref', name: 'TextInput' },
      ]);
    });

    it('should handle empty components array', () => {
      const keys = extractResourceKeys('get_component_reference', { components: [] });
      expect(keys).toEqual([]);
    });
  });

  describe('get_expo_plugin_reference tool', () => {
    it('should extract individual plugin reference keys', () => {
      const keys = extractResourceKeys('get_expo_plugin_reference', {
        plugins: ['expo-camera', 'expo-location'],
      });
      expect(keys).toEqual([
        { type: 'plugin_ref', name: 'expo-camera' },
        { type: 'plugin_ref', name: 'expo-location' },
      ]);
    });
  });

  describe('search_code tool', () => {
    it('should create unique key per query and scope', () => {
      const keys1 = extractResourceKeys('search_code', { query: 'CartStore', scope: 'screens' });
      const keys2 = extractResourceKeys('search_code', { query: 'CartStore', scope: 'stores' });
      const keys3 = extractResourceKeys('search_code', { query: 'AuthStore', scope: 'screens' });

      expect(keys1).toEqual([{ type: 'query', name: 'search:CartStore:screens' }]);
      expect(keys2).toEqual([{ type: 'query', name: 'search:CartStore:stores' }]);
      expect(keys3).toEqual([{ type: 'query', name: 'search:AuthStore:screens' }]);
    });

    it('should default scope to all', () => {
      const keys = extractResourceKeys('search_code', { query: 'something' });
      expect(keys).toEqual([{ type: 'query', name: 'search:something:all' }]);
    });
  });

  describe('lint_code tool', () => {
    it('should create key per path', () => {
      const keys = extractResourceKeys('lint_code', { path: 'src/screens/HomeScreen.tsx' });
      expect(keys).toEqual([{ type: 'query', name: 'lint:src/screens/HomeScreen.tsx' }]);
    });

    it('should default path to all', () => {
      const keys = extractResourceKeys('lint_code', {});
      expect(keys).toEqual([{ type: 'query', name: 'lint:all' }]);
    });
  });

  describe('query_database tool', () => {
    it('should create key per className and where clause', () => {
      const keys = extractResourceKeys('query_database', {
        className: 'Product',
        where: { price: { $gt: 100 } },
      });
      expect(keys).toEqual([{ type: 'query', name: 'db:Product:{"price":{"$gt":100}}' }]);
    });

    it('should handle query without where clause', () => {
      const keys = extractResourceKeys('query_database', { className: 'Category' });
      expect(keys).toEqual([{ type: 'query', name: 'db:Category:' }]);
    });
  });

  describe('validate_bindings tool', () => {
    it('should create key with sorted screens', () => {
      const keys1 = extractResourceKeys('validate_bindings', { screens: ['Profile', 'Home', 'Settings'] });
      const keys2 = extractResourceKeys('validate_bindings', { screens: ['Home', 'Settings', 'Profile'] });
      
      // Both should produce the same key (sorted)
      expect(keys1).toEqual([{ type: 'query', name: 'validate_bindings:Home,Profile,Settings' }]);
      expect(keys2).toEqual([{ type: 'query', name: 'validate_bindings:Home,Profile,Settings' }]);
    });

    it('should default to all when no screens specified', () => {
      const keys = extractResourceKeys('validate_bindings', {});
      expect(keys).toEqual([{ type: 'query', name: 'validate_bindings:all' }]);
    });
  });

  describe('get_store_impact tool', () => {
    it('should create key per store name', () => {
      const keys = extractResourceKeys('get_store_impact', { storeName: 'ProductStore' });
      expect(keys).toEqual([{ type: 'query', name: 'store_impact:ProductStore' }]);
    });
  });

  describe('search_icons tool', () => {
    it('should create key per query and category', () => {
      const keys = extractResourceKeys('search_icons', { query: 'arrow', category: 'Navigation' });
      expect(keys).toEqual([{ type: 'query', name: 'icons:arrow:Navigation' }]);
    });

    it('should handle empty params', () => {
      const keys = extractResourceKeys('search_icons', {});
      expect(keys).toEqual([{ type: 'query', name: 'icons::' }]);
    });
  });

  describe('non-read tools', () => {
    it('should return empty for UI tools', () => {
      for (const tool of UI_TOOLS) {
        const keys = extractResourceKeys(tool, { screenName: 'Home' });
        expect(keys).toEqual([]);
      }
    });

    it('should return empty for write tools', () => {
      const keys = extractResourceKeys('create_or_update_code', {
        screens: [{ name: 'Home' }],
      });
      expect(keys).toEqual([]);
    });
  });
});

describe('resourceKeyToString', () => {
  it('should convert resource key to string', () => {
    expect(resourceKeyToString({ type: 'screen', name: 'Home' })).toBe('screen:Home');
    expect(resourceKeyToString({ type: 'store', name: 'AuthStore' })).toBe('store:AuthStore');
    expect(resourceKeyToString({ type: 'singleton', name: 'app_context' })).toBe('singleton:app_context');
  });
});

describe('buildLatestResourceMap', () => {
  it('should track latest fetch for each resource', () => {
    const messages = [
      {
        actions: [
          { id: 'action1', tool: 'get_code', params: { screens: ['Home', 'Profile'] } },
        ],
      },
      {
        actions: [
          { id: 'action2', tool: 'get_code', params: { screens: ['Home'] } }, // Refetch Home
        ],
      },
    ];

    const map = buildLatestResourceMap(messages);

    // Home was refetched in action2
    expect(map.get('screen:Home')).toEqual({ actionId: 'action2', messageIndex: 1 });
    // Profile was only fetched in action1
    expect(map.get('screen:Profile')).toEqual({ actionId: 'action1', messageIndex: 0 });
  });

  it('should handle mixed resource types', () => {
    const messages = [
      {
        actions: [
          { id: 'action1', tool: 'get_code', params: { screens: ['Home'], stores: ['AuthStore'] } },
        ],
      },
      {
        actions: [
          { id: 'action2', tool: 'get_code', params: { stores: ['AuthStore', 'CartStore'] } },
        ],
      },
    ];

    const map = buildLatestResourceMap(messages);

    expect(map.get('screen:Home')).toEqual({ actionId: 'action1', messageIndex: 0 });
    expect(map.get('store:AuthStore')).toEqual({ actionId: 'action2', messageIndex: 1 });
    expect(map.get('store:CartStore')).toEqual({ actionId: 'action2', messageIndex: 1 });
  });

  it('should track singletons correctly', () => {
    const messages = [
      {
        actions: [
          { id: 'action1', tool: 'get_app_context', params: {} },
        ],
      },
      {
        actions: [
          { id: 'action2', tool: 'get_app_context', params: {} },
        ],
      },
    ];

    const map = buildLatestResourceMap(messages);

    expect(map.get('singleton:app_context')).toEqual({ actionId: 'action2', messageIndex: 1 });
  });

  it('should handle messages without actions', () => {
    const messages = [
      { actions: undefined },
      { actions: [{ id: 'action1', tool: 'get_app_context', params: {} }] },
      {}, // No actions property
    ];

    const map = buildLatestResourceMap(messages);

    expect(map.size).toBe(1);
    expect(map.get('singleton:app_context')).toEqual({ actionId: 'action1', messageIndex: 1 });
  });

  it('should ignore non-read tools', () => {
    const messages = [
      {
        actions: [
          { id: 'action1', tool: 'create_or_update_code', params: { screens: [{ name: 'Home' }] } },
          { id: 'action2', tool: 'select_screen', params: { screenName: 'Home' } },
        ],
      },
    ];

    const map = buildLatestResourceMap(messages);

    expect(map.size).toBe(0);
  });
});

describe('checkActionFreshness', () => {
  it('should return all_latest when action is the latest for all resources', () => {
    const action: ActionInfo = { id: 'action1', tool: 'get_code', params: { screens: ['Home'] } };
    const map = new Map([['screen:Home', { actionId: 'action1', messageIndex: 0 }]]);

    expect(checkActionFreshness(action, map)).toBe('all_latest');
  });

  it('should return all_superseded when all resources have been refetched', () => {
    const action: ActionInfo = { id: 'action1', tool: 'get_code', params: { screens: ['Home'] } };
    const map = new Map([['screen:Home', { actionId: 'action2', messageIndex: 1 }]]);

    expect(checkActionFreshness(action, map)).toBe('all_superseded');
  });

  it('should return partial when some resources are latest and some superseded', () => {
    const action: ActionInfo = {
      id: 'action1',
      tool: 'get_code',
      params: { screens: ['Home', 'Profile'] },
    };
    const map = new Map([
      ['screen:Home', { actionId: 'action2', messageIndex: 1 }], // Superseded
      ['screen:Profile', { actionId: 'action1', messageIndex: 0 }], // Still latest
    ]);

    expect(checkActionFreshness(action, map)).toBe('partial');
  });

  it('should return all_latest for non-read tools', () => {
    const action: ActionInfo = { id: 'action1', tool: 'create_or_update_code', params: {} };
    const map = new Map();

    expect(checkActionFreshness(action, map)).toBe('all_latest');
  });

  it('should return all_latest for tools with no extracted resources', () => {
    const action: ActionInfo = { id: 'action1', tool: 'get_code', params: {} };
    const map = new Map();

    expect(checkActionFreshness(action, map)).toBe('all_latest');
  });
});

describe('getResourceFreshness', () => {
  it('should categorize resources into latest and superseded', () => {
    const action: ActionInfo = {
      id: 'action1',
      tool: 'get_code',
      params: { screens: ['Home', 'Profile', 'Settings'] },
    };
    const map = new Map([
      ['screen:Home', { actionId: 'action2', messageIndex: 1 }], // Superseded
      ['screen:Profile', { actionId: 'action1', messageIndex: 0 }], // Latest
      ['screen:Settings', { actionId: 'action3', messageIndex: 2 }], // Superseded
    ]);

    const result = getResourceFreshness(action, map);

    expect(result.latest).toEqual([{ type: 'screen', name: 'Profile' }]);
    expect(result.superseded).toHaveLength(2);
    expect(result.superseded).toContainEqual({ type: 'screen', name: 'Home' });
    expect(result.superseded).toContainEqual({ type: 'screen', name: 'Settings' });
  });
});

describe('generateSupersededSummary', () => {
  it('should generate summary for get_code with screens', () => {
    const action: ActionInfo = {
      id: 'action1',
      tool: 'get_code',
      params: { screens: ['Home', 'Profile'] },
    };

    const summary = generateSupersededSummary(action);

    expect(summary).toContain('screens: Home, Profile');
    expect(summary).toContain('superseded');
  });

  it('should generate summary for get_code with mixed resources', () => {
    const action: ActionInfo = {
      id: 'action1',
      tool: 'get_code',
      params: { screens: ['Home'], stores: ['AuthStore'] },
    };

    const summary = generateSupersededSummary(action);

    expect(summary).toContain('screens: Home');
    expect(summary).toContain('stores: AuthStore');
  });

  it('should generate summary for get_component_reference', () => {
    const action: ActionInfo = {
      id: 'action1',
      tool: 'get_component_reference',
      params: { components: ['Button', 'Card'] },
    };

    const summary = generateSupersededSummary(action);

    expect(summary).toContain('Component reference');
    expect(summary).toContain('Button, Card');
  });

  it('should generate summary for singleton tools', () => {
    const action: ActionInfo = { id: 'action1', tool: 'get_app_context', params: {} };

    const summary = generateSupersededSummary(action);

    expect(summary).toContain('App context');
    expect(summary).toContain('superseded');
  });
});

describe('All READ_TOOLS coverage', () => {
  it('should have key extraction for all READ_TOOLS', () => {
    // Verify every READ_TOOL produces at least one key with appropriate params
    const toolParams: Record<string, any> = {
      'get_app_context': {},
      'get_code': { screens: ['Home'] },
      'get_component_reference': { components: ['Button'] },
      'get_expo_plugin_reference': { plugins: ['expo-camera'] },
      'get_navigation_map': {},
      'search_code': { query: 'test' },
      'get_app_logs': {},
      'get_dokku_logs': {},
      'build_check': {},
      'lint_code': {},
      'get_database_schema': {},
      'query_database': { className: 'Test' },
      'validate_schema': {},
      'validate_bindings': {},
      'get_store_impact': { storeName: 'TestStore' },
      'get_device_info': {},
      'search_icons': { query: 'arrow' },
    };

    for (const tool of READ_TOOLS) {
      const params = toolParams[tool] || {};
      const keys = extractResourceKeys(tool, params);
      expect(keys.length).toBeGreaterThan(0);
    }
  });

  it('should return empty keys for tools not in READ_TOOLS', () => {
    const writeTool = extractResourceKeys('create_or_update_code', { screens: [{ name: 'Home' }] });
    expect(writeTool).toEqual([]);

    const deleteTool = extractResourceKeys('delete_screen', { name: 'Home' });
    expect(deleteTool).toEqual([]);

    const uiTool = extractResourceKeys('select_screen', { screenName: 'Home' });
    expect(uiTool).toEqual([]);
  });
});

describe('Integration scenarios', () => {
  describe('Scenario: Agent fetches Home, then Settings, then Home again', () => {
    it('should correctly identify Home as superseded in first fetch', () => {
      const messages = [
        {
          actions: [
            { id: 'a1', tool: 'get_code', params: { screens: ['Home'] } },
          ],
        },
        {
          actions: [
            { id: 'a2', tool: 'get_code', params: { screens: ['Settings'] } },
          ],
        },
        {
          actions: [
            { id: 'a3', tool: 'get_code', params: { screens: ['Home'] } }, // Refetch
          ],
        },
      ];

      const map = buildLatestResourceMap(messages);

      // First Home fetch is superseded
      const firstAction = messages[0].actions![0];
      expect(checkActionFreshness(firstAction, map)).toBe('all_superseded');

      // Settings is still latest
      const secondAction = messages[1].actions![0];
      expect(checkActionFreshness(secondAction, map)).toBe('all_latest');

      // Second Home fetch is latest
      const thirdAction = messages[2].actions![0];
      expect(checkActionFreshness(thirdAction, map)).toBe('all_latest');
    });
  });

  describe('Scenario: Agent fetches overlapping sets', () => {
    it('should correctly identify partial freshness', () => {
      const messages = [
        {
          actions: [
            { id: 'a1', tool: 'get_code', params: { screens: ['Home', 'Profile', 'Settings'] } },
          ],
        },
        {
          actions: [
            { id: 'a2', tool: 'get_code', params: { screens: ['Home', 'Cart'] } },
          ],
        },
      ];

      const map = buildLatestResourceMap(messages);

      // First action: Profile and Settings are latest, Home is superseded
      const firstAction = messages[0].actions![0];
      expect(checkActionFreshness(firstAction, map)).toBe('partial');

      const firstFreshness = getResourceFreshness(firstAction, map);
      expect(firstFreshness.latest).toHaveLength(2); // Profile, Settings
      expect(firstFreshness.superseded).toHaveLength(1); // Home

      // Second action: Home and Cart are latest
      const secondAction = messages[1].actions![0];
      expect(checkActionFreshness(secondAction, map)).toBe('all_latest');
    });
  });

  describe('Scenario: Multiple tool types in same message', () => {
    it('should track each tool independently', () => {
      const messages = [
        {
          actions: [
            { id: 'a1', tool: 'get_app_context', params: {} },
            { id: 'a2', tool: 'get_code', params: { screens: ['Home'] } },
          ],
        },
        {
          actions: [
            { id: 'a3', tool: 'get_app_context', params: {} }, // Refetch context
          ],
        },
      ];

      const map = buildLatestResourceMap(messages);

      expect(map.get('singleton:app_context')?.actionId).toBe('a3');
      expect(map.get('screen:Home')?.actionId).toBe('a2');

      // First get_app_context is superseded
      expect(checkActionFreshness(messages[0].actions![0], map)).toBe('all_superseded');
      // get_code is still latest
      expect(checkActionFreshness(messages[0].actions![1], map)).toBe('all_latest');
    });
  });

  describe('Scenario: Component references fetched multiple times', () => {
    it('should track each component independently', () => {
      const messages = [
        {
          actions: [
            { id: 'a1', tool: 'get_component_reference', params: { components: ['Button', 'Card'] } },
          ],
        },
        {
          actions: [
            { id: 'a2', tool: 'get_component_reference', params: { components: ['Button', 'TextInput'] } },
          ],
        },
      ];

      const map = buildLatestResourceMap(messages);

      expect(map.get('component_ref:Button')?.actionId).toBe('a2'); // Superseded
      expect(map.get('component_ref:Card')?.actionId).toBe('a1'); // Still latest
      expect(map.get('component_ref:TextInput')?.actionId).toBe('a2'); // New

      // First action is partial (Card latest, Button superseded)
      expect(checkActionFreshness(messages[0].actions![0], map)).toBe('partial');
    });
  });

  describe('Scenario: Mixed screens, stores, and components in get_code', () => {
    it('should track each resource type independently', () => {
      const messages = [
        {
          actions: [
            { id: 'a1', tool: 'get_code', params: { 
              screens: ['Home', 'Profile'], 
              stores: ['AuthStore', 'UserStore'],
              customComponents: ['Avatar']
            } },
          ],
        },
        {
          actions: [
            { id: 'a2', tool: 'get_code', params: { 
              screens: ['Home'],  // Refetch Home only
              stores: ['CartStore'], // New store
            } },
          ],
        },
      ];

      const map = buildLatestResourceMap(messages);

      // Check individual resources
      expect(map.get('screen:Home')?.actionId).toBe('a2'); // Superseded by a2
      expect(map.get('screen:Profile')?.actionId).toBe('a1'); // Still latest
      expect(map.get('store:AuthStore')?.actionId).toBe('a1'); // Still latest
      expect(map.get('store:UserStore')?.actionId).toBe('a1'); // Still latest
      expect(map.get('store:CartStore')?.actionId).toBe('a2'); // New in a2
      expect(map.get('customComponent:Avatar')?.actionId).toBe('a1'); // Still latest

      // First action is partial (Home superseded, rest latest)
      const firstAction = messages[0].actions![0];
      expect(checkActionFreshness(firstAction, map)).toBe('partial');

      const freshness = getResourceFreshness(firstAction, map);
      expect(freshness.latest).toHaveLength(4); // Profile, AuthStore, UserStore, Avatar
      expect(freshness.superseded).toHaveLength(1); // Home
    });
  });

  describe('Scenario: screensUsingStore query', () => {
    it('should track screensUsingStore as unique query', () => {
      const messages = [
        {
          actions: [
            { id: 'a1', tool: 'get_code', params: { screensUsingStore: 'ProductStore' } },
          ],
        },
        {
          actions: [
            { id: 'a2', tool: 'get_code', params: { screensUsingStore: 'CartStore' } },
          ],
        },
        {
          actions: [
            { id: 'a3', tool: 'get_code', params: { screensUsingStore: 'ProductStore' } }, // Refetch
          ],
        },
      ];

      const map = buildLatestResourceMap(messages);

      expect(map.get('query:screensUsingStore:ProductStore')?.actionId).toBe('a3');
      expect(map.get('query:screensUsingStore:CartStore')?.actionId).toBe('a2');

      // First ProductStore query is superseded
      expect(checkActionFreshness(messages[0].actions![0], map)).toBe('all_superseded');
      // CartStore query is still latest
      expect(checkActionFreshness(messages[1].actions![0], map)).toBe('all_latest');
      // Second ProductStore query is latest
      expect(checkActionFreshness(messages[2].actions![0], map)).toBe('all_latest');
    });
  });

  describe('Scenario: Complex multi-round conversation', () => {
    it('should correctly handle a realistic conversation flow', () => {
      const messages = [
        // Round 1: Initial context + fetch screens
        {
          actions: [
            { id: 'a1', tool: 'get_app_context', params: {} },
            { id: 'a2', tool: 'get_code', params: { screens: ['Home', 'Products'] } },
          ],
        },
        // Round 2: User asks to modify Products, agent fetches store
        {
          actions: [
            { id: 'a3', tool: 'get_code', params: { stores: ['ProductStore'] } },
          ],
        },
        // Round 3: Agent modifies and refetches to verify
        {
          actions: [
            { id: 'a4', tool: 'get_code', params: { screens: ['Products'], stores: ['ProductStore'] } },
          ],
        },
        // Round 4: Agent needs context again
        {
          actions: [
            { id: 'a5', tool: 'get_app_context', params: {} },
          ],
        },
      ];

      const map = buildLatestResourceMap(messages);

      // app_context: a1 superseded, a5 latest
      expect(checkActionFreshness(messages[0].actions![0], map)).toBe('all_superseded');
      expect(checkActionFreshness(messages[3].actions![0], map)).toBe('all_latest');

      // Round 1 get_code: Home still latest, Products superseded
      expect(checkActionFreshness(messages[0].actions![1], map)).toBe('partial');
      const r1Freshness = getResourceFreshness(messages[0].actions![1], map);
      expect(r1Freshness.latest.map(r => r.name)).toContain('Home');
      expect(r1Freshness.superseded.map(r => r.name)).toContain('Products');

      // Round 2 get_code: ProductStore superseded
      expect(checkActionFreshness(messages[1].actions![0], map)).toBe('all_superseded');

      // Round 3 get_code: Products and ProductStore are both latest
      expect(checkActionFreshness(messages[2].actions![0], map)).toBe('all_latest');
    });
  });

  describe('Scenario: Empty or malformed actions', () => {
    it('should handle messages with no actions gracefully', () => {
      const messages = [
        { actions: [] },
        { actions: undefined },
        { actions: null },
        { actions: [{ id: 'a1', tool: 'get_app_context', params: {} }] },
      ];

      const map = buildLatestResourceMap(messages as any);

      expect(map.size).toBe(1);
      expect(map.get('singleton:app_context')?.actionId).toBe('a1');
    });

    it('should handle actions with missing params', () => {
      const messages = [
        {
          actions: [
            { id: 'a1', tool: 'get_code', params: undefined },
            { id: 'a2', tool: 'get_code', params: null },
            { id: 'a3', tool: 'get_code', params: {} },
          ],
        },
      ];

      // Should not throw
      const map = buildLatestResourceMap(messages as any);
      expect(map.size).toBe(0); // No resources extracted from empty params
    });
  });

  describe('Scenario: search_code with different scopes', () => {
    it('should track searches by query+scope combination', () => {
      const messages = [
        {
          actions: [
            { id: 'a1', tool: 'search_code', params: { query: 'loading', scope: 'screens' } },
          ],
        },
        {
          actions: [
            { id: 'a2', tool: 'search_code', params: { query: 'loading', scope: 'stores' } },
          ],
        },
        {
          actions: [
            { id: 'a3', tool: 'search_code', params: { query: 'loading', scope: 'screens' } }, // Refetch
          ],
        },
      ];

      const map = buildLatestResourceMap(messages);

      // Same query, different scope = different keys
      expect(map.get('query:search:loading:screens')?.actionId).toBe('a3');
      expect(map.get('query:search:loading:stores')?.actionId).toBe('a2');

      // First screens search is superseded
      expect(checkActionFreshness(messages[0].actions![0], map)).toBe('all_superseded');
      // stores search is still latest
      expect(checkActionFreshness(messages[1].actions![0], map)).toBe('all_latest');
    });
  });

  describe('Scenario: Expo plugin references', () => {
    it('should track each plugin independently', () => {
      const messages = [
        {
          actions: [
            { id: 'a1', tool: 'get_expo_plugin_reference', params: { plugins: ['expo-camera', 'expo-location'] } },
          ],
        },
        {
          actions: [
            { id: 'a2', tool: 'get_expo_plugin_reference', params: { plugins: ['expo-camera', 'expo-notifications'] } },
          ],
        },
      ];

      const map = buildLatestResourceMap(messages);

      expect(map.get('plugin_ref:expo-camera')?.actionId).toBe('a2'); // Superseded
      expect(map.get('plugin_ref:expo-location')?.actionId).toBe('a1'); // Still latest
      expect(map.get('plugin_ref:expo-notifications')?.actionId).toBe('a2'); // New

      // First action is partial
      expect(checkActionFreshness(messages[0].actions![0], map)).toBe('partial');
    });
  });
});

