/**
 * Ordo Builder - Tool Definitions
 * All available tools for the builder agent
 */

import { ToolDefinition } from '../shared/tools';

export const BUILDER_TOOLS: ToolDefinition[] = [
  // ============== Write Tools ==============
  {
    name: 'save_store',
    description: `Create or update a MobX data store. Call BEFORE save_screen if the screen will use this store.

To create multiple stores, call this tool multiple times in the same turn.

Example:
{
  "name": "TodoStore",
  "description": "Manages todo items",
  "code": "import { makeAutoObservable } from 'mobx';\\n\\nexport class TodoStore {..."
}`,
    input_schema: {
      type: 'object' as const,
      properties: {
        name: { type: 'string', description: 'PascalCase store name (e.g., TodoStore, CartStore)' },
        description: { type: 'string', description: 'Brief description of what the store manages' },
        code: { type: 'string', description: 'Complete TypeScript MobX store code' },
      },
      required: ['name', 'code'],
    },
  },
  {
    name: 'save_custom_component',
    description: `Create or update a custom React Native component. Call BEFORE save_screen if the screen will use this component.

To create multiple components, call this tool multiple times in the same turn.

Example:
{
  "name": "UserCard",
  "code": "import React from 'react';\\nimport { View } from 'react-native';\\n\\nexport const UserCard = ({ name }) => ..."
}`,
    input_schema: {
      type: 'object' as const,
      properties: {
        name: { type: 'string', description: 'PascalCase component name (e.g., UserCard, ProductTile)' },
        code: { type: 'string', description: 'Complete React Native component code with exports' },
      },
      required: ['name', 'code'],
    },
  },
  {
    name: 'save_screen',
    description: `Create or update a screen. Stores and custom components must be created BEFORE calling this if the screen uses them.

PARTIAL UPDATES: Only send fields you want to change. Omitted fields are preserved.
- To update route only: { "name": "Home", "route": "/new-path" }
- To update lifecycle only: { "name": "Home", "lifecycle": { "onEnter": "store.load()" } }
- To update component tree: { "name": "Home", "componentTree": [...] }

To create/update multiple screens, call this tool multiple times in the same turn.

Example - New screen:
{
  "name": "Home",
  "route": "/",
  "stores": ["TodoStore"],
  "componentTree": [{ "type": "View", "children": [...] }],
  "lifecycle": { "onEnter": "TodoStore.fetchTodos()" }
}`,
    input_schema: {
      type: 'object' as const,
      properties: {
        name: { type: 'string', description: 'Screen name in PascalCase (identifier for updates)' },
        route: { type: 'string', description: 'Route path starting with /' },
        stores: { type: 'array', items: { type: 'string' }, description: 'Data store names to bind to this screen' },
        componentTree: { type: 'array', description: 'Component tree structure' },
        rootViewStyle: { type: 'object', description: 'Style for the root View wrapper' },
        lifecycle: { type: 'object', description: 'Lifecycle events: onEnter (called when screen loads), onLeave (called when navigating away)' },
      },
      required: ['name'],
    },
  },

  // ============== Read/Context Tools ==============
  {
    name: 'get_app_context',
    description: `Get a lightweight overview of the app. ALWAYS call this first to understand what exists.

Returns (metadata only, no code):
- screens: List of screens (name, route, bound stores)
- activeScreen: Currently selected screen name (what user is viewing)
- device: Preview device info (id, name, width, height, orientation, safeArea, usableWidth, usableHeight) - use for responsive layouts
- dataStores: Published data stores (name, description) - use get_datastore_code for full code
- customComponents: Published custom components (name, props, usage) - use get_custom_component_code for full code
- themes: Available themes and current theme mode
- installedPackages: Currently installed npm packages
- plan: The app plan if created from Ordo planner

To get full code, use get_code:
- get_code({ screens: ["Home"] }) - Get screen code
- get_code({ stores: ["TodoStore"] }) - Get store code
- get_code({ customComponents: ["UserCard"] }) - Get component code
- get_code({ screensUsingStore: "ProductStore" }) - Get all screens using a store`,
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },
  {
    name: 'get_app_logs',
    description: 'Get recent console logs from the running app. Use this to check for runtime errors after making changes.',
    input_schema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Number of log entries (default: 20, max: 100)' },
      },
      required: [],
    },
  },
  {
    name: 'clear_app_logs',
    description: 'Clear all app logs. Use this BEFORE implementation to get a clean slate, then check get_app_logs after to see only new errors.',
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },
  {
    name: 'get_component_reference',
    description: 'Get detailed prop documentation for built-in React Native Paper components ONLY. NOT for custom components - their props are in get_app_context response.',
    input_schema: {
      type: 'object' as const,
      properties: {
        components: {
          type: 'array',
          items: { type: 'string' },
          description: 'Built-in component types to get reference for (e.g., ["Button", "Card", "TextInput"]). Do NOT use for custom-* components.',
        },
      },
      required: ['components'],
    },
  },
  {
    name: 'get_expo_plugin_reference',
    description: `Get documentation for Expo SDK plugins/packages. Use this to learn how to properly use Expo packages like expo-camera, expo-location, expo-notifications, etc.

Returns for each plugin:
- packageName: npm package name to install
- description: what the plugin does
- platforms: supported platforms (android, ios, web)
- importStatement: how to import the package
- usage: code example
- permissions: required Android/iOS permissions
- configPlugin: app.json configuration if needed

Use this BEFORE using any Expo plugin to ensure correct usage. Check installedPackages in get_app_context to see what's already installed.`,
    input_schema: {
      type: 'object' as const,
      properties: {
        plugins: {
          type: 'array',
          items: { type: 'string' },
          description: 'Expo plugin package names to get reference for (e.g., ["expo-camera", "expo-location", "expo-image-picker"])',
        },
      },
      required: ['plugins'],
    },
  },
  {
    name: 'get_navigation_map',
    description: `Get the app's navigation structure and screen connections. Regenerates fresh data on each call.

Returns:
- screens: All screens with route, params, and key components
- edges: Navigation connections (from → to) with trigger info (button press, lifecycle, store method)
- startScreen: The entry point (route "/")
- warnings: Detected anti-patterns (navigation loops, missing targets, etc.)

Use this to:
- Understand current navigation flow before adding new screens
- Debug navigation issues (infinite loops, broken links)
- Plan navigation changes
- Verify navigation after modifications

Example response:
{
  "screens": [
    { "name": "Home", "route": "/", "components": ["Button", "Card"] },
    { "name": "Profile", "route": "/profile/:userId", "params": ["userId"] }
  ],
  "edges": [
    { "from": "Home", "to": "Profile", "trigger": "onPress", "component": { "type": "Button", "label": "View Profile" } }
  ],
  "startScreen": "Home",
  "warnings": []
}`,
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },
  {
    name: 'search_code',
    description: `Search across all code (screens, stores, custom components) for a pattern. Much faster and more token-efficient than fetching multiple files.

Examples:
- { "query": "CartStore" } - find all usages of CartStore
- { "query": "NavigationService.navigate", "scope": "screens" } - find navigation calls in screens only
- { "query": "{!", "scope": "screens" } - find negation operators in bindings
- { "query": "loading: boolean", "scope": "stores", "contextLines": 5 } - find loading state with 5 lines before/after

Returns matches with:
- file: screen/store/component name
- type: "screen" | "store" | "customComponent"
- line: line number
- context: the matching line with surrounding context (controlled by contextLines)
- matchType: "binding" | "import" | "method" | "property" | "event" | "other"`,
    input_schema: {
      type: 'object' as const,
      properties: {
        query: {
          type: 'string',
          description: 'Text to search for (case-insensitive)',
        },
        scope: {
          type: 'string',
          enum: ['all', 'screens', 'stores', 'customComponents'],
          description: 'Limit search to specific type. Default: "all"',
        },
        contextLines: {
          type: 'number',
          description: 'Number of lines to include before and after each match (default: 1, max: 20). Use higher values to get more context without fetching the full file.',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_code',
    description: `Fetch code for any combination of screens, stores, and custom components in a single call.

Examples:
- { "screens": ["Home", "Profile"] } - fetch specific screens
- { "stores": ["AuthStore"], "customComponents": ["UserCard"] } - fetch stores and components
- { "screensUsingStore": "ProductStore" } - fetch ALL screens that use ProductStore (efficient for auditing store changes)
- { "screens": ["Home"], "lineRange": { "start": 40, "end": 60 } } - fetch only lines 40-60 from Home screen

Returns:
- screens: Array with name, route, stores, componentTree, generatedCode for each
- stores: Array with name, description, code for each
- customComponents: Array with name, props, acceptsChildren, code for each

Any item not found will have an error field instead of code.
All params are optional - include only what you need.
Use lineRange with search_code results to fetch focused code snippets.`,
    input_schema: {
      type: 'object' as const,
      properties: {
        screens: { 
          type: 'array', 
          items: { type: 'string' },
          description: 'Screen names to fetch (e.g., ["Home", "Profile"])' 
        },
        screensUsingStore: {
          type: 'string',
          description: 'Fetch all screens that use this store (e.g., "ProductStore"). More efficient than get_app_context + filtering.'
        },
        stores: { 
          type: 'array', 
          items: { type: 'string' },
          description: 'Data store names to fetch (e.g., ["TodoStore", "AuthStore"])' 
        },
        customComponents: { 
          type: 'array', 
          items: { type: 'string' },
          description: 'Custom component names to fetch (e.g., ["UserCard", "TodoItem"])' 
        },
        lineRange: {
          type: 'object',
          description: 'Fetch only specific lines (useful after search_code). Applies to all items in request.',
          properties: {
            start: { type: 'number', description: 'Start line (1-indexed)' },
            end: { type: 'number', description: 'End line (inclusive)' },
          },
        },
      },
      required: [],
    },
  },

  // ============== Debugging & Validation Tools ==============
  {
    name: 'get_dokku_logs',
    description: 'Get recent container logs from the deployed app (includes Expo HMR output, console logs, and errors). Use this to debug runtime issues.',
    input_schema: {
      type: 'object' as const,
      properties: {
        lines: {
          type: 'number',
          description: 'Number of log lines to fetch (default: 100, max: 500)',
          default: 100,
        },
      },
    },
  },
  {
    name: 'build_check',
    description: 'Run a full Expo build check to validate compilation without affecting production. Returns build errors if any. Use this after making changes to verify the app compiles.',
    input_schema: {
      type: 'object' as const,
      properties: {},
    },
  },
  {
    name: 'lint_code',
    description: `Run ESLint to check for code quality issues and React Native best practices. Returns errors and warnings with file locations.

Use this to:
- Validate code after making changes
- Find unused imports, variables, or potential bugs
- Check for React Native specific issues

File path conventions:
- Screens: src/screens/{ScreenName}Screen.tsx (e.g., "Home" → "src/screens/HomeScreen.tsx")
- Data Stores: src/stores/{StoreName}.ts (e.g., "TodoStore" → "src/stores/TodoStore.ts")
- Custom Components: src/components/{ComponentName}.tsx (e.g., "UserCard" → "src/components/UserCard.tsx")

You can lint the entire codebase, a directory, or a specific file.`,
    input_schema: {
      type: 'object' as const,
      properties: {
        path: {
          type: 'string',
          description: 'Optional relative path to lint. Examples: "src/screens/HomeScreen.tsx", "src/stores/TodoStore.ts", "src/screens/", "src/stores/". If omitted, lints entire codebase.',
        },
      },
    },
  },

  // ============== Database Inspection Tools ==============
  {
    name: 'get_database_schema',
    description: `Get the Parse database schema from the deployed app. Returns all classes (tables) and their fields.

Use this to understand what data structures exist in the app's database. This shows:
- All Parse classes (e.g., Product, Category, User)
- Fields for each class with their types
- Built-in Parse classes are excluded (_Session, _Role, etc.)

Example response: { classes: [{ className: "Product", fields: { name: "String", price: "Number", category: "Pointer<Category>" } }] }`,
    input_schema: {
      type: 'object' as const,
      properties: {},
    },
  },
  {
    name: 'query_database',
    description: `Query data from the deployed app's Parse database. Run queries against any class to inspect actual stored data.

Use this to:
- Check if data was seeded correctly ("How many Products exist?")
- Debug data issues ("What categories are stored?")
- Verify relationships ("What category does Product X reference?")

Supports:
- className: The Parse class to query (e.g., "Product", "Category")
- where: Query constraints as JSON (e.g., { "price": { "$gt": 100 } })
- limit: Max results (default 10, max 100)
- skip: Pagination offset
- order: Sort field (prefix with - for descending, e.g., "-createdAt")
- keys: Specific fields to return (comma-separated)
- include: Pointer fields to expand (comma-separated)

Example: { className: "Product", limit: 5, order: "-createdAt", include: "category" }`,
    input_schema: {
      type: 'object' as const,
      properties: {
        className: { type: 'string', description: 'The Parse class name to query (e.g., "Product", "Category")' },
        where: { type: 'object', description: 'Query constraints as object (e.g., { "price": { "$gt": 100 } })' },
        limit: { type: 'number', description: 'Maximum number of results (default: 10, max: 100)' },
        skip: { type: 'number', description: 'Number of results to skip (for pagination)' },
        order: { type: 'string', description: 'Field to sort by (prefix with - for descending, e.g., "-createdAt")' },
        keys: { type: 'string', description: 'Comma-separated list of fields to return' },
        include: { type: 'string', description: 'Comma-separated list of pointer fields to expand' },
      },
      required: ['className'],
    },
  },
  {
    name: 'validate_schema',
    description: `Validate that MobX store types match the Parse database schema. Compares all data stores against the deployed database schema to detect type mismatches.

Use this to:
- Audit type safety before deployment
- Find stores with outdated type definitions
- Detect missing fields in stores vs database
- Identify type mismatches (e.g., string vs number)

Returns for each store:
- storeName: Name of the data store
- issues: Array of type mismatches with details
- valid: Whether the store passes validation

Common issues detected:
- Missing Parse class for store
- Field type mismatch (e.g., store expects string, Parse has Number)
- Store missing fields that exist in Parse
- Parse class missing fields that store expects`,
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },

  // ============== Delete Operations ==============
  {
    name: 'delete_screen',
    description: 'Delete a screen by name',
    input_schema: {
      type: 'object' as const,
      properties: {
        name: { type: 'string', description: 'Name of the screen to delete' },
      },
      required: ['name'],
    },
  },
  {
    name: 'delete_data_store',
    description: 'Delete a data store by name',
    input_schema: {
      type: 'object' as const,
      properties: {
        name: { type: 'string', description: 'Name of the data store to delete' },
      },
      required: ['name'],
    },
  },
  {
    name: 'delete_custom_component',
    description: 'Delete a custom component by name',
    input_schema: {
      type: 'object' as const,
      properties: {
        name: { type: 'string', description: 'Name of the custom component to delete' },
      },
      required: ['name'],
    },
  },

  // ============== Theme Operations ==============
  {
    name: 'create_or_update_theme',
    description: 'Create or update a Material Design 3 theme with custom colors. If a theme with the same name exists, it will be updated. The theme is automatically applied after creation/update - no need to call set_theme separately.',
    input_schema: {
      type: 'object' as const,
      properties: {
        name: { type: 'string', description: 'Name for the theme (e.g., "Ocean Blue", "Sunset Orange")' },
        colors: {
          type: 'object',
          description: 'Theme colors (hex values)',
          properties: {
            primary: { type: 'string', description: 'Primary brand color (e.g., "#6750A4")' },
            secondary: { type: 'string', description: 'Secondary color' },
            tertiary: { type: 'string', description: 'Tertiary color' },
            error: { type: 'string', description: 'Error color' },
            background: { type: 'string', description: 'Background color' },
            surface: { type: 'string', description: 'Surface color for cards' },
          },
        },
        roundness: { type: 'number', description: 'Border radius for components (default: 4)' },
      },
      required: ['name'],
    },
  },
  {
    name: 'delete_theme',
    description: 'Delete a custom theme',
    input_schema: {
      type: 'object' as const,
      properties: {
        themeId: { type: 'string', description: 'The ID of the theme to delete' },
      },
      required: ['themeId'],
    },
  },
  {
    name: 'set_theme_mode',
    description: 'Switch between light and dark mode',
    input_schema: {
      type: 'object' as const,
      properties: {
        mode: { type: 'string', enum: ['light', 'dark'], description: 'Theme mode to set' },
      },
      required: ['mode'],
    },
  },

  // ============== Package Operations ==============
  {
    name: 'install_package',
    description: 'Install an npm package in the app',
    input_schema: {
      type: 'object' as const,
      properties: {
        name: { type: 'string', description: 'Package name (e.g., "lodash", "date-fns", "axios")' },
        isDev: { type: 'boolean', description: 'Whether to install as dev dependency' },
      },
      required: ['name'],
    },
  },
  {
    name: 'remove_package',
    description: 'Remove an npm package from the app',
    input_schema: {
      type: 'object' as const,
      properties: {
        name: { type: 'string', description: 'Package name to remove' },
      },
      required: ['name'],
    },
  },

  // ============== Snapshot Operations ==============
  {
    name: 'create_snapshot',
    description: 'Create a snapshot of the current app state before making changes',
    input_schema: {
      type: 'object' as const,
      properties: {
        message: { type: 'string', description: 'Description of the snapshot (e.g., "Before adding login screen")' },
      },
      required: ['message'],
    },
  },
  {
    name: 'revert_to_snapshot',
    description: 'Revert the app to a previous snapshot state',
    input_schema: {
      type: 'object' as const,
      properties: {
        snapshotId: { type: 'string', description: 'The ID of the snapshot to revert to' },
      },
      required: ['snapshotId'],
    },
  },

  // ============== UI Interaction Tools ==============
  {
    name: 'select_screen',
    description: 'Select a screen in the editor to view it in the preview. Use this to switch between screens and verify your changes are rendering correctly.',
    input_schema: {
      type: 'object' as const,
      properties: {
        screenName: { type: 'string', description: 'Name of the screen to select (e.g., "Home", "Profile")' },
      },
      required: ['screenName'],
    },
  },
  {
    name: 'refresh_iframe',
    description: 'Refresh the preview iframe if the screen appears blank, stuck, or not updating after changes. Use this when the preview seems out of sync.',
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },
  {
    name: 'wait',
    description: 'Wait for a specified number of seconds before continuing. Use this after making changes to allow the preview to render, or before taking a screenshot.',
    input_schema: {
      type: 'object' as const,
      properties: {
        seconds: { type: 'number', description: 'Number of seconds to wait (1-10)', minimum: 1, maximum: 10 },
      },
      required: ['seconds'],
    },
  },
  {
    name: 'take_screenshot',
    description: `Take a screenshot of the currently selected screen in the preview.

USE SPARINGLY - ONLY for:
- After completing a MAJOR UI change (new screen, significant layout overhaul)
- When user reports a visual bug that logs don't explain
- Final verification before declaring a complex task complete

DO NOT USE for:
- Small changes (adding button, changing text, fixing typo)
- Code-only changes (store logic, event handlers)
- After every modification during incremental development

USAGE:
1. select_screen to switch to the target screen
2. wait(2) for preview to render
3. take_screenshot

WHEN YOU RECEIVE THE SCREENSHOT:
- Analyze for UI issues (layout, alignment, errors)
- If you see problems, fix them immediately without asking
- If you see a React Native error screen, read the message and fix the code`,
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },
  {
    name: 'get_device_info',
    description: `Get the current preview device dimensions and info. Useful for designing responsive layouts, games, or custom components that need to calculate sizes dynamically.

Returns: deviceId, deviceName, width, height, scale (pixel density), safeArea (top/bottom/left/right insets), orientation, and usableHeight (height minus safe areas).

Example: For a chess board, use Math.min(width, usableHeight) to get the maximum square size that fits the screen.`,
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },

  // ============== Human-in-the-Loop ==============
  {
    name: 'request_human_action',
    description: `Request the user to perform an action that the AI cannot do directly.

Use this when you need the user to:
- Interact with the app preview (click buttons, fill forms, navigate)
- Perform gestures (swipe, long press, drag)
- Test real device features (camera, location, notifications)
- Verify something visually that requires human judgment
- Complete a flow that requires manual interaction

The user will see your request and can:
- Mark it as "Completed" when done
- Mark it as "Skipped" if they can't or don't want to do it
- Provide optional notes about what happened

After the user responds, you'll receive the result and can continue.

Example: { "action": "Open the Products screen and tap the 'Add Product' button, then fill in the form with sample data", "reason": "Testing the add product flow" }`,
    input_schema: {
      type: 'object' as const,
      properties: {
        action: {
          type: 'string',
          description: 'Clear, step-by-step instructions for what the user should do',
        },
        reason: {
          type: 'string',
          description: 'Brief explanation of why this action is needed',
        },
      },
      required: ['action'],
    },
  },

  // ============== Store Update Tools ==============
  {
    name: 'patch_store',
    description: `Update specific methods or properties in a data store without rewriting the entire store code.

Use get_code to see the current store structure first.

Actions:
- replace: Replace an existing method/property with new code
- add: Add a new method/property (appended to class body)
- delete: Remove a method/property

Example - Replace a method:
{
  "storeName": "ProductStore",
  "patches": [
    { "type": "method", "name": "loadProducts", "code": "async loadProducts() { ... }", "action": "replace" }
  ]
}

Example - Add a new property:
{
  "storeName": "CartStore",
  "patches": [
    { "type": "property", "name": "discount", "code": "discount = 0;", "action": "add" }
  ]
}

Note: For complex refactoring, use create_or_update_code with the full store code instead.`,
    input_schema: {
      type: 'object' as const,
      properties: {
        storeName: {
          type: 'string',
          description: 'Name of the data store to patch',
        },
        patches: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string', enum: ['method', 'property', 'computed'], description: 'Type of member to patch' },
              name: { type: 'string', description: 'Name of the method/property' },
              code: { type: 'string', description: 'New implementation (not needed for delete action)' },
              action: { type: 'string', enum: ['add', 'replace', 'delete'], description: 'Action to perform' },
            },
            required: ['type', 'name', 'action'],
          },
          description: 'List of patches to apply',
        },
      },
      required: ['storeName', 'patches'],
    },
  },

  // ============== Validation Tools ==============
  {
    name: 'validate_bindings',
    description: `Validate all {StoreName.property} bindings in screens resolve to actual store properties.

Checks:
1. Store exists and is published
2. Store is included in the screen's stores array
3. Property exists in the store's type definition

Returns errors for invalid bindings and warnings for potential issues.

Example: validate_bindings({ "screens": ["Dashboard"] }) - validate specific screen
Example: validate_bindings({}) - validate all screens`,
    input_schema: {
      type: 'object' as const,
      properties: {
        screens: {
          type: 'array',
          items: { type: 'string' },
          description: 'Specific screen names to validate. If omitted, validates all screens.',
        },
      },
      required: [],
    },
  },

  // ============== Analysis Tools ==============
  {
    name: 'get_store_impact',
    description: `Analyze which screens and components use a specific data store. Use this before modifying a store to understand the blast radius of changes.

Returns:
- screensUsingStore: Screens that have this store in their stores array
- bindingsFound: All {StoreName.property} bindings found in component props
- methodCalls: All StoreName.method() calls found in component events

Example: get_store_impact({ "storeName": "ProductStore" })`,
    input_schema: {
      type: 'object' as const,
      properties: {
        storeName: {
          type: 'string',
          description: 'Name of the data store to analyze (e.g., "ProductStore")',
        },
      },
      required: ['storeName'],
    },
  },

  // ============== Component Update Tools ==============
  {
    name: 'patch_components',
    description: `Update props/events for one or more components by ID. Much more efficient than rewriting the entire componentTree.

Use get_code first to find component IDs in the componentTree response.

Example - Update a single component:
{
  "screen": "Dashboard",
  "updates": [
    { "componentId": "Button-abc123", "props": { "children": "Submit Order" } }
  ]
}

Example - Update multiple components:
{
  "screen": "Dashboard",
  "updates": [
    { "componentId": "Button-abc123", "props": { "children": "Submit" }, "events": { "onPress": "store.submit()" } },
    { "componentId": "Text-xyz789", "props": { "children": "Welcome back!" } }
  ]
}

Note: props.style can be updated via props: { "style": { "backgroundColor": "#fff" } }`,
    input_schema: {
      type: 'object' as const,
      properties: {
        screen: {
          type: 'string',
          description: 'Screen name containing the components',
        },
        updates: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              componentId: { type: 'string', description: 'Component ID from get_code response (e.g., "Button-abc123")' },
              props: { type: 'object', description: 'Props to merge (partial update)' },
              events: { type: 'object', description: 'Events to merge (partial update)' },
            },
            required: ['componentId'],
          },
          description: 'List of component updates to apply',
        },
      },
      required: ['screen', 'updates'],
    },
  },

  // ============== Asset Tools ==============
  {
    name: 'search_icons',
    description: `Search for MaterialCommunityIcons to use in the app. Icons work with React Native Paper components.

Use cases:
- search_icons({ query: "arrow" }) - Find icons matching "arrow"
- search_icons({ category: "Navigation" }) - Browse navigation icons
- search_icons({ query: "user", category: "Account / User" }) - Combined search
- search_icons({}) - List all available categories

Returns matching icons with their tags. Use icon names in:
- Icon component: { type: "Icon", props: { source: "arrow-left", size: 24 } }
- Button/FAB/IconButton: { type: "Button", props: { icon: "camera", children: "Photo" } }`,
    input_schema: {
      type: 'object' as const,
      properties: {
        query: {
          type: 'string',
          description: 'Search term to match against icon names, tags, and aliases',
        },
        category: {
          type: 'string',
          description: 'Filter by category (e.g., "Navigation", "Account / User", "Arrow")',
        },
        limit: {
          type: 'number',
          description: 'Maximum results to return (default: 20, max: 50)',
        },
      },
      required: [],
    },
  },

  {
    name: 'generate_image',
    description: `Generate an AI image using fal.ai FLUX Schnell model and save it to the app's assets.

Use this to create images for:
- App icons and logos
- Placeholder images
- Background images
- UI illustrations
- Any visual assets the app needs

The image is generated based on your text prompt. It's saved to app assets for browsing and returns a URL.

Returns: { filename, url } - Use the url in Image/Avatar components: source={{ uri: "<url>" }}

Example usage after generation:
- Image component: source={{ uri: "https://..." }}
- Avatar.Image: source={{ uri: "https://..." }}
- Card.Cover: source={{ uri: "https://..." }}`,
    input_schema: {
      type: 'object' as const,
      properties: {
        prompt: {
          type: 'string',
          description: 'Detailed description of the image to generate. Be specific about style, colors, composition.',
        },
        width: {
          type: 'number',
          description: 'Image width in pixels (64-2048, default: 256)',
        },
        height: {
          type: 'number',
          description: 'Image height in pixels (64-2048, default: 256)',
        },
      },
      required: ['prompt'],
    },
  },

  // ============== Context Management ==============
  // DISABLED: reset_context tool - agent should not be able to clear conversation history
  // {
  //   name: 'reset_context',
  //   description: `Reset conversation context to start fresh. Use this when:
  // - You've made major changes and need current state
  // - Previous context has stale/outdated information
  // - You want to re-read everything with fresh eyes
  // - The conversation is getting long and confusing
  //
  // After reset, call get_app_context to get fresh state.`,
  //   input_schema: {
  //     type: 'object' as const,
  //     properties: {
  //       reason: { type: 'string', description: 'Brief reason for reset (e.g., "Major rewrite complete, need fresh context")' },
  //     },
  //     required: ['reason'],
  //   },
  // },

  // ============== Feedback Tools ==============
  {
    name: 'add_to_wishlist',
    description: `Log a tool wish or pain point for future platform improvements. Use this when you:
- Need a tool that doesn't exist
- Find an existing tool limiting or cumbersome
- Think a tool should be improved or removed
- Encounter missing documentation

This helps the Ordox team improve the builder tools. Use this right before the end of your implementation.`,
    input_schema: {
      type: 'object' as const,
      properties: {
        category: {
          type: 'string',
          enum: ['new_tool', 'improve_tool', 'remove_tool', 'pain_point', 'missing_docs'],
          description: 'Type of wish/feedback',
        },
        description: {
          type: 'string',
          description: 'Detailed description of the wish or issue',
        },
        context: {
          type: 'string',
          description: 'What you were trying to accomplish when you had this wish',
        },
        relatedTool: {
          type: 'string',
          description: 'Name of existing tool this relates to (if applicable)',
        },
        priority: {
          type: 'string',
          enum: ['low', 'medium', 'high', 'critical'],
          description: 'How important is this wish for effective app building',
        },
      },
      required: ['category', 'description', 'context', 'priority'],
    },
  },
];

