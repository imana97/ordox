import { describe, it, expect } from 'vitest';
import { CodeGenerator } from './CodeGenerator';
import type { Screen, CanvasComponent, DataStore } from '../stores/ComponentStore';

// Helper to create a minimal screen
const createScreen = (overrides: Partial<Screen> = {}): Screen => ({
  id: 'test-screen',
  name: 'TestScreen',
  route: '/test',
  components: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
  ...overrides,
});

// Helper to create a minimal component
const createComponent = (overrides: Partial<CanvasComponent> = {}): CanvasComponent => ({
  id: `comp-${Math.random().toString(36).slice(2, 11)}`,
  type: 'View',
  name: 'Test Component',
  props: {},
  children: [],
  ...overrides,
});

// Helper to create a minimal store
const createStore = (name: string): DataStore => ({
  _id: `store-${name}`,
  appId: 'test-app',
  name,
  description: 'Test store',
  draftCode: '',
  publishedCode: `export class ${name} {}`,
  typeMap: null,
  status: 'published',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

describe('CodeGenerator', () => {
  describe('generateScreenFile', () => {
    it('generates a valid screen file with basic components', () => {
      const screen = createScreen({
        components: [
          createComponent({ type: 'Text', props: { children: 'Hello' } }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain("import React, { useEffect } from 'react'");
      expect(code).toContain('import { Text } from \'react-native-paper\'');
      expect(code).toContain('const TestScreenScreen = observer');
      expect(code).toContain('export default TestScreenScreen');
    });

    it('includes store hooks when stores are selected', () => {
      const screen = createScreen({
        stores: ['TodoStore'],
        components: [],
      });
      const stores = [createStore('TodoStore')];

      const code = CodeGenerator.generateScreenFile(screen, stores);
      
      expect(code).toContain("import { useTodoStoreStore } from '../context/StoreContext'");
      expect(code).toContain('const TodoStore = useTodoStoreStore()');
    });
  });

  describe('Import Generation', () => {
    it('excludes Condition from react-native-paper imports', () => {
      const screen = createScreen({
        components: [
          createComponent({ type: 'Condition', props: { condition: '{store.flag}' } }),
          createComponent({ type: 'Button', props: { children: 'Click' } }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('import { Button } from \'react-native-paper\'');
      expect(code).not.toMatch(/import.*Condition.*from 'react-native-paper'/);
    });

    it('excludes Repeat from react-native-paper imports', () => {
      const screen = createScreen({
        components: [
          createComponent({ type: 'Repeat', props: { arrayPath: '{Store.items}' } }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).not.toMatch(/import.*Repeat.*from 'react-native-paper'/);
    });

    it('excludes DataProvider from react-native-paper imports', () => {
      const screen = createScreen({
        components: [
          createComponent({ type: 'DataProvider', props: { storeName: 'TestStore' } }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).not.toMatch(/import.*DataProvider.*from 'react-native-paper'/);
    });

    it('imports components used in render props (left/right)', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'List.Item',
            props: {
              title: 'Item',
              left: '({ color, style }) => <Avatar.Icon icon="star" />',
            },
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('Avatar');
      expect(code).toContain('List');
    });
  });

  describe('Repeat Component (FlatList)', () => {
    it('strips braces from arrayPath', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Repeat',
            props: { arrayPath: '{TodoStore.todos}' },
            children: [createComponent({ type: 'Text', props: { children: '{item.title}' } })],
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      // Should be data={TodoStore.todos || []} not data={{TodoStore.todos} || []}
      expect(code).toContain('data={TodoStore.todos || []}');
      expect(code).not.toContain('data={{TodoStore.todos}');
    });

    it('generates FlatList with renderItem', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Repeat',
            props: { arrayPath: '{Store.items}' },
            children: [createComponent({ type: 'Text', props: { children: '{item.name}' } })],
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('<FlatList');
      expect(code).toContain('renderItem={({ item, index }) =>');
      expect(code).toContain('keyExtractor={(item, index) => index.toString()}');
    });

    it('handles arrayPath without braces', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Repeat',
            props: { arrayPath: 'Store.items' },
            children: [createComponent({ type: 'Text', props: { children: 'test' } })],
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('data={Store.items || []}');
    });

    it('renames destructured item when itemName is specified', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Repeat',
            props: { arrayPath: '{NoteStore.notes}', itemName: 'note' },
            children: [createComponent({ type: 'Text', props: { children: '{note.title}' } })],
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('renderItem={({ item: note, index }) =>');
      expect(code).toContain('{note.title}');
    });

    it('uses keyPath for keyExtractor when specified', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Repeat',
            props: { arrayPath: '{Store.items}', itemName: 'item', keyPath: 'item.id' },
            children: [createComponent({ type: 'Text', props: { children: 'test' } })],
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('keyExtractor={(item) => String(item.id)}');
    });

    it('inlines event handlers when inside Repeat so item is in scope', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Repeat',
            props: { arrayPath: '{NoteStore.notes}', itemName: 'note' },
            children: [
              createComponent({ 
                type: 'Button', 
                props: { children: 'Edit' },
                events: { onPress: '() => NavigationService.navigate("Edit", { id: note.id })' }
              })
            ],
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      // Event should be inlined, not reference a handler
      expect(code).toContain('onPress={() => NavigationService.navigate("Edit", { id: note.id })}');
      // Should NOT generate a separate handler for components inside Repeat
      expect(code).not.toContain('const handle_');
    });
  });

  describe('Condition Component', () => {
    it('converts Condition to conditional rendering', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Condition',
            props: { condition: '{Store.isLoggedIn}' },
            children: [createComponent({ type: 'Text', props: { children: 'Welcome' } })],
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('{Store.isLoggedIn ? (');
      expect(code).toContain(') : null}');
    });

    it('handles static showWhen prop', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Condition',
            props: { showWhen: true },
            children: [createComponent({ type: 'Text', props: { children: 'Always' } })],
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('{true ? (');
      expect(code).toContain(') : null}');
    });

    it('handles Repeat inside Condition without nested braces (non-virtualized)', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Condition',
            props: { condition: '{Store.hasItems}' },
            children: [
              createComponent({
                type: 'Repeat',
                props: { arrayPath: '{Store.items}', useVirtualization: false },
                children: [createComponent({ type: 'Text', props: { children: '{item.name}' } })],
              }),
            ],
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      // Should NOT have nested braces like {condition ? ({...}) : null}
      expect(code).toContain('{Store.hasItems ? (');
      expect(code).toContain('(Store.items || []).map((item, index) =>');
      expect(code).not.toContain('{(Store.items || []).map'); // No brace before the .map
      expect(code).toContain(') : null}');
    });

    it('handles Repeat inside Condition (virtualized FlatList mode)', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Condition',
            props: { condition: '{Store.hasItems}' },
            children: [
              createComponent({
                type: 'Repeat',
                props: { arrayPath: '{Store.items}', useVirtualization: true },
                children: [createComponent({ type: 'Text', props: { children: '{item.name}' } })],
              }),
            ],
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      // FlatList is a JSX element, should work fine
      expect(code).toContain('{Store.hasItems ? (');
      expect(code).toContain('<FlatList');
      expect(code).toContain(') : null}');
    });

    it('handles sibling Condition and Repeat correctly', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Condition',
            props: { condition: '{Store.isLoading}' },
            children: [createComponent({ type: 'Text', props: { children: 'Loading...' } })],
          }),
          createComponent({
            type: 'Repeat',
            props: { arrayPath: '{Store.items}', useVirtualization: false },
            children: [createComponent({ type: 'Text', props: { children: '{item.name}' } })],
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      // Both should be properly formed
      expect(code).toContain('{Store.isLoading ? (');
      expect(code).toContain(') : null}');
      // Sibling Repeat at top level should have braces
      expect(code).toContain('{(Store.items || []).map((item, index) =>');
    });
  });

  describe('Props Generation', () => {
    it('outputs single binding as raw expression (not template literal)', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Button',
            props: { disabled: '{!Store.canSubmit}' },
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      // Should be disabled={!Store.canSubmit} not disabled={`${!Store.canSubmit}`}
      expect(code).toContain('disabled={!Store.canSubmit}');
      expect(code).not.toContain('disabled={`${');
    });

    it('outputs complex boolean expressions as raw expressions', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Button',
            props: { disabled: '{!Store.value || Store.value.trim().length === 0}' },
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('disabled={!Store.value || Store.value.trim().length === 0}');
      expect(code).not.toContain('disabled={`${');
    });

    it('uses template literal for mixed text and bindings', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Text',
            props: { children: 'Hello {user.name}!' },
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('children={`Hello ${user.name}!`}');
    });

    it('handles multiple bindings with text like "{item.name} (x{item.quantity})"', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Text',
            props: { children: '{item.name} (x{item.quantity})' },
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      // Should convert to template literal with proper interpolation
      expect(code).toContain('children={`${item.name} (x${item.quantity})`}');
      // Should NOT produce malformed JSX
      expect(code).not.toContain('children={item.name}');
    });

    it('handles binding that starts and ends with braces but has multiple bindings inside', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Text',
            props: { children: '{item.price} - {item.discount}' },
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('children={`${item.price} - ${item.discount}`}');
    });

    it('outputs arrow functions as raw expressions', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Button',
            props: { onPress: '() => Store.doSomething()' },
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('onPress={() => Store.doSomething()}');
    });

    it('outputs arrow functions with parameters correctly', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'TextInput',
            props: { onChangeText: '(text) => Store.setText(text)' },
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('onChangeText={(text) => Store.setText(text)}');
    });

    it('handles boolean props correctly', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Button',
            props: { disabled: false, loading: true },
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('disabled={false}');
      expect(code).toContain('loading={true}');
    });

    it('handles number props correctly', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'IconButton',
            props: { size: 24 },
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('size={24}');
    });

    it('escapes special characters in string props', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Text',
            props: { children: 'Line 1\nLine 2' },
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      // Should use template literal for newlines
      expect(code).toContain('children={`Line 1\nLine 2`}');
    });
  });

  describe('Lifecycle Hooks', () => {
    it('uses correct store name in lifecycle hooks', () => {
      const screen = createScreen({
        stores: ['TodoStore'],
        lifecycleEvents: {
          onEnter: '(navigation, route) => { TodoStore.fetchTodos(); }',
        },
        components: [],
      });
      const stores = [createStore('TodoStore')];

      const code = CodeGenerator.generateScreenFile(screen, stores);
      
      // Should be TodoStore.fetchTodos not todostoreStore.fetchTodos
      expect(code).toContain('TodoStore.fetchTodos');
      expect(code).not.toContain('todostoreStore');
    });

    it('generates useEffect for onEnter', () => {
      const screen = createScreen({
        lifecycleEvents: {
          onEnter: '(navigation, route) => { Store.load(); }',
        },
        components: [],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain("useEffect(() => {");
      expect(code).toContain('Store.load();');
    });

    it('generates cleanup for onLeave', () => {
      const screen = createScreen({
        lifecycleEvents: {
          onLeave: '(navigation, route) => { Store.cleanup(); }',
        },
        components: [],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain("return () => {");
      expect(code).toContain("Store.cleanup();");
    });

    it('handles route params in onEnter', () => {
      const screen = createScreen({
        lifecycleEvents: {
          onEnter: '(navigation, route) => { UserStore.loadUser(route.params.userId); }',
        },
        components: [],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('UserStore.loadUser(route.params.userId);');
    });
  });

  describe('Screen Name Sanitization', () => {
    it('handles screen names with special characters', () => {
      const screen = createScreen({
        name: 'My Screen!@#$%',
        components: [],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      // Special chars removed, spaces removed, first letter capitalized
      expect(code).toContain('const MyScreenScreen = observer');
    });

    it('handles screen names starting with numbers', () => {
      const screen = createScreen({
        name: '123Screen',
        components: [],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('const ScreenScreen = observer');
    });

    it('capitalizes first letter', () => {
      const screen = createScreen({
        name: 'myscreen',
        components: [],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('const MyscreenScreen = observer');
    });
  });

  describe('Router File Generation', () => {
    it('generates screens config file', () => {
      const screens = [
        createScreen({ name: 'Home', route: '/' }),
        createScreen({ name: 'Profile', route: '/profile' }),
      ];

      const code = CodeGenerator.generateRouterFile(screens);
      
      expect(code).toContain("import HomeScreen from '../screens/HomeScreen'");
      expect(code).toContain("import ProfileScreen from '../screens/ProfileScreen'");
      expect(code).toContain('export const screens: ScreenConfig[]');
      expect(code).toContain("name: 'Home'");
      expect(code).toContain("route: '/'");
    });
  });

  describe('Style Generation', () => {
    it('generates styles for components', () => {
      const screen = createScreen({
        components: [
          createComponent({
            id: 'btn-1',
            type: 'Button',
            props: { style: { marginTop: 10 } },
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('const styles = StyleSheet.create({');
      expect(code).toContain("'btn-1':");
      expect(code).toContain('marginTop: 10');
    });

    it('includes container style from rootViewStyle', () => {
      const screen = createScreen({
        rootViewStyle: { backgroundColor: '#fff', padding: 20 },
        components: [],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('container:');
      expect(code).toContain('backgroundColor: "#fff"');
      expect(code).toContain('padding: 20');
    });
  });

  describe('FlatList Import', () => {
    it('imports FlatList when Repeat is used', () => {
      const screen = createScreen({
        components: [
          createComponent({
            type: 'Repeat',
            props: { arrayPath: '{Store.items}' },
            children: [createComponent({ type: 'Text', props: {} })],
          }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain("import { View, StyleSheet, FlatList } from 'react-native'");
    });

    it('does not import FlatList when Repeat is not used', () => {
      const screen = createScreen({
        components: [
          createComponent({ type: 'Text', props: { children: 'Hello' } }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).not.toContain('FlatList');
    });
  });

  describe('ScrollView Import', () => {
    it('imports ScrollView when used', () => {
      const screen = createScreen({
        components: [
          createComponent({ type: 'ScrollView', props: {}, children: [] }),
        ],
      });

      const code = CodeGenerator.generateScreenFile(screen, []);
      
      expect(code).toContain('ScrollView');
    });
  });
});

