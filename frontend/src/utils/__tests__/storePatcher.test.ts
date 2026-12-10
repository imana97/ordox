import { describe, it, expect } from 'vitest';
import {
  findClassBodyEnd,
  findMemberRange,
  findPropertyRange,
  applyPatches,
} from '../storePatcher';
import type { Patch } from '../storePatcher';

describe('storePatcher', () => {
  describe('findClassBodyEnd', () => {
    it('should find class body end for simple class', () => {
      const code = `class TodoStore {
  todos = [];
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      expect(result!.classStart).toBe(0);
      expect(result!.classEnd).toBe(code.lastIndexOf('}'));
    });

    it('should find class body end for exported class', () => {
      const code = `export class TodoStore {
  todos = [];
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      expect(result!.classStart).toBe(0);
    });

    it('should handle class with interface before it', () => {
      const code = `interface Todo {
  id: string;
  title: string;
}

export class TodoStore {
  todos: Todo[] = [];
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      // Class should start at "export class", not at "interface"
      expect(code.slice(result!.classStart, result!.classStart + 12)).toBe('export class');
      // classEnd should be the last } which closes the class
      expect(code[result!.classEnd]).toBe('}');
      expect(result!.classEnd).toBe(code.lastIndexOf('}'));
    });

    it('should handle nested braces in methods', () => {
      const code = `class Store {
  method() {
    if (true) {
      while (false) {
        for (let i = 0; i < 10; i++) {
          console.log(i);
        }
      }
    }
  }
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      expect(code[result!.classEnd]).toBe('}');
      expect(result!.classEnd).toBe(code.lastIndexOf('}'));
    });

    it('should skip braces in single-line comments', () => {
      const code = `class Store {
  method() {
    // This comment has { and } braces
    return true;
  }
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      expect(result!.classEnd).toBe(code.lastIndexOf('}'));
    });

    it('should skip braces in multi-line comments', () => {
      const code = `class Store {
  method() {
    /* 
     * This comment has { and } braces
     * and spans multiple lines
     */
    return true;
  }
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      expect(result!.classEnd).toBe(code.lastIndexOf('}'));
    });

    it('should skip braces in double-quoted strings', () => {
      const code = `class Store {
  method() {
    const x = "This string has { and } braces";
    return x;
  }
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      expect(result!.classEnd).toBe(code.lastIndexOf('}'));
    });

    it('should skip braces in single-quoted strings', () => {
      const code = `class Store {
  method() {
    const x = 'This string has { and } braces';
    return x;
  }
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      expect(result!.classEnd).toBe(code.lastIndexOf('}'));
    });

    it('should skip braces in template literals', () => {
      const code = `class Store {
  method() {
    const x = \`This template has { and } braces\`;
    return x;
  }
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      expect(result!.classEnd).toBe(code.lastIndexOf('}'));
    });

    it('should handle nested template literal interpolations', () => {
      const code = `class Store {
  method() {
    const x = \`outer \${ inner ? \`nested \${ deep }\` : 'other' } end\`;
    return x;
  }
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      expect(result!.classEnd).toBe(code.lastIndexOf('}'));
    });

    it('should handle escaped quotes in strings', () => {
      const code = `class Store {
  method() {
    const x = "escaped \\" quote { brace }";
    const y = 'escaped \\' quote { brace }';
    return x + y;
  }
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      expect(result!.classEnd).toBe(code.lastIndexOf('}'));
    });

    it('should handle real-world MobX store structure', () => {
      const code = `import { makeAutoObservable, runInAction } from 'mobx';

interface Todo {
  id: string;
  title: string;
}

export class TodoStore {
  todos: Todo[] = [];
  loading = false;

  constructor() {
    makeAutoObservable(this);
  }

  get isEmpty(): boolean {
    return this.todos.length === 0;
  }

  async fetchTodos(): Promise<void> {
    this.loading = true;
    try {
      const results = await fetch('/api/todos');
      runInAction(() => {
        this.todos = results;
        this.loading = false;
      });
    } catch (err) {
      runInAction(() => {
        this.loading = false;
      });
    }
  }
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      expect(code.slice(result!.classStart, result!.classStart + 12)).toBe('export class');
      expect(result!.classEnd).toBe(code.lastIndexOf('}'));
    });

    it('should return null for code without class', () => {
      const code = `const x = { foo: 'bar' };`;
      const result = findClassBodyEnd(code);
      expect(result).toBeNull();
    });

    it('should return null for unbalanced braces', () => {
      const code = `class Store {
  method() {
    // Missing closing brace
  }`;
      const result = findClassBodyEnd(code);
      expect(result).toBeNull();
    });

    it('should handle class extending another class', () => {
      const code = `export class TodoStore extends BaseStore {
  todos = [];
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      expect(result!.classEnd).toBe(code.lastIndexOf('}'));
    });

    it('should handle class implementing interface', () => {
      const code = `export class TodoStore implements ITodoStore {
  todos = [];
}`;
      const result = findClassBodyEnd(code);
      expect(result).not.toBeNull();
      expect(result!.classEnd).toBe(code.lastIndexOf('}'));
    });
  });

  describe('findMemberRange', () => {
    it('should find a simple method', () => {
      const code = `class Store {
  addItem(item) {
    this.items.push(item);
  }
}`;
      const result = findMemberRange(code, 'addItem', 'method');
      expect(result).not.toBeNull();
      const method = code.slice(result!.start, result!.end);
      expect(method).toContain('addItem');
      expect(method).toContain('this.items.push(item)');
    });

    it('should find an async method', () => {
      const code = `class Store {
  async fetchData() {
    const result = await fetch('/api');
    return result;
  }
}`;
      const result = findMemberRange(code, 'fetchData', 'method');
      expect(result).not.toBeNull();
      const method = code.slice(result!.start, result!.end);
      expect(method).toContain('async fetchData');
    });

    it('should find a method with type annotations', () => {
      const code = `class Store {
  addItem(item: string): void {
    this.items.push(item);
  }
}`;
      const result = findMemberRange(code, 'addItem', 'method');
      expect(result).not.toBeNull();
      const method = code.slice(result!.start, result!.end);
      expect(method).toContain('addItem');
    });

    it('should find a computed property (getter)', () => {
      const code = `class Store {
  get count(): number {
    return this.items.length;
  }
}`;
      const result = findMemberRange(code, 'count', 'computed');
      expect(result).not.toBeNull();
      const getter = code.slice(result!.start, result!.end);
      expect(getter).toContain('get count');
    });

    it('should handle method with nested braces in strings', () => {
      const code = `class Store {
  formatItem() {
    return \`item { \${this.name} }\`;
  }
}`;
      const result = findMemberRange(code, 'formatItem', 'method');
      expect(result).not.toBeNull();
      const method = code.slice(result!.start, result!.end);
      expect(method).toContain('formatItem');
      expect(method).toContain('return');
    });

    it('should return null for non-existent method', () => {
      const code = `class Store {
  existingMethod() {}
}`;
      const result = findMemberRange(code, 'nonExistent', 'method');
      expect(result).toBeNull();
    });
  });

  describe('findPropertyRange', () => {
    it('should find a simple property', () => {
      const code = `class Store {
  items = [];
}`;
      const result = findPropertyRange(code, 'items');
      expect(result).not.toBeNull();
      const prop = code.slice(result!.start, result!.end);
      expect(prop.trim()).toBe('items = [];');
    });

    it('should find a property with type annotation', () => {
      const code = `class Store {
  items: string[] = [];
}`;
      const result = findPropertyRange(code, 'items');
      expect(result).not.toBeNull();
      const prop = code.slice(result!.start, result!.end);
      expect(prop).toContain('items: string[]');
    });

    it('should find a property with complex type', () => {
      const code = `class Store {
  todos: Array<{ id: string; title: string }> = [];
}`;
      const result = findPropertyRange(code, 'todos');
      expect(result).not.toBeNull();
    });

    it('should return null for non-existent property', () => {
      const code = `class Store {
  items = [];
}`;
      const result = findPropertyRange(code, 'nonExistent');
      expect(result).toBeNull();
    });
  });

  describe('applyPatches', () => {
    describe('add action', () => {
      it('should add a method to the end of the class', () => {
        const code = `class Store {
  items = [];
}`;
        const patches: Patch[] = [
          {
            type: 'method',
            name: 'addItem',
            code: 'addItem(item) {\n  this.items.push(item);\n}',
            action: 'add',
          },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(true);
        expect(result.code).toContain('addItem(item)');
        expect(result.code).toContain('this.items.push(item)');
        // Method should be before the closing brace
        const classEndIndex = result.code!.lastIndexOf('}');
        const methodIndex = result.code!.indexOf('addItem');
        expect(methodIndex).toBeLessThan(classEndIndex);
      });

      it('should add method with correct indentation', () => {
        const code = `export class TodoStore {
  todos = [];

  get count() {
    return this.todos.length;
  }
}`;
        const patches: Patch[] = [
          {
            type: 'method',
            name: 'addTodo',
            code: 'addTodo(item) {\n  this.todos.push(item);\n}',
            action: 'add',
          },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(true);
        // Check the code compiles (roughly check indentation)
        expect(result.code).toContain('  addTodo');
      });

      it('should NOT insert method between interface and class', () => {
        const code = `interface Todo {
  id: string;
  title: string;
}

export class TodoStore {
  todos: Todo[] = [];
}`;
        const patches: Patch[] = [
          {
            type: 'method',
            name: 'addTodo',
            code: 'addTodo(item: Todo) {\n  this.todos.push(item);\n}',
            action: 'add',
          },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(true);
        
        // The method should be INSIDE the class, not between interface and class
        const classStartIndex = result.code!.indexOf('export class TodoStore');
        const methodIndex = result.code!.indexOf('addTodo');
        
        // Method should be after the class declaration
        expect(methodIndex).toBeGreaterThan(classStartIndex);
        // Method should NOT be between interface end and class start
        expect(methodIndex).not.toBeLessThan(classStartIndex);
      });

      it('should handle real-world TodoStore scenario', () => {
        const code = `import { makeAutoObservable, runInAction } from 'mobx';
import Parse from 'parse/react-native.js';

interface Todo {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export class TodoStore {
  todos: Todo[] = [];
  inputValue: string = '';
  loading: boolean = false;
  error: string = '';
  selectedTodoId: string = '';

  constructor() {
    makeAutoObservable(this);
  }

  get todoCount(): number {
    return this.todos.length;
  }

  async fetchTodos(): Promise<void> {
    this.loading = true;
    try {
      const query = new Parse.Query('Todo');
      const results = await query.find();
      runInAction(() => {
        this.todos = results.map(r => ({
          id: r.id,
          title: r.get('title'),
          completed: r.get('completed') || false,
          createdAt: r.createdAt?.toISOString() || new Date().toISOString(),
        }));
        this.loading = false;
      });
    } catch (err) {
      runInAction(() => {
        this.error = 'Failed to load todos';
        this.loading = false;
      });
    }
  }
}`;

        const patches: Patch[] = [
          {
            type: 'method',
            name: 'initializeDialog',
            code: 'initializeDialog(): void {\n  this.selectedTodoId = \'\';\n}',
            action: 'add',
          },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(true);
        
        // Method should be added inside the class
        expect(result.code).toContain('initializeDialog(): void');
        
        // Method should be AFTER the class starts
        const classStart = result.code!.indexOf('export class TodoStore');
        const methodIndex = result.code!.indexOf('initializeDialog');
        expect(methodIndex).toBeGreaterThan(classStart);
        
        // Method should be BEFORE the class ends
        const classEnd = result.code!.lastIndexOf('}');
        expect(methodIndex).toBeLessThan(classEnd);
        
        // Make sure the interface is still intact
        expect(result.code).toContain('interface Todo {');
        expect(result.code).toContain('export class TodoStore {');
        
        // Verify the overall structure is valid
        const lines = result.code!.split('\n');
        let braceCount = 0;
        let inClass = false;
        for (const line of lines) {
          if (line.includes('export class TodoStore')) {
            inClass = true;
          }
          if (inClass) {
            braceCount += (line.match(/\{/g) || []).length;
            braceCount -= (line.match(/\}/g) || []).length;
          }
        }
        // After the class, braces should be balanced
        expect(braceCount).toBe(0);
      });

      it('should fail when adding without code', () => {
        const code = `class Store { }`;
        const patches: Patch[] = [
          { type: 'method', name: 'test', action: 'add' },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(false);
        expect(result.error).toContain('code is required');
      });
    });

    describe('replace action', () => {
      it('should replace an existing method', () => {
        const code = `class Store {
  items = [];

  addItem(item) {
    this.items.push(item);
  }
}`;
        const patches: Patch[] = [
          {
            type: 'method',
            name: 'addItem',
            code: 'addItem(item) {\n    console.log("Adding");\n    this.items.push(item);\n  }',
            action: 'replace',
          },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(true);
        expect(result.code).toContain('console.log("Adding")');
        expect(result.code).toContain('this.items.push(item)');
      });

      it('should replace a computed property', () => {
        const code = `class Store {
  items = [];

  get count() {
    return this.items.length;
  }
}`;
        const patches: Patch[] = [
          {
            type: 'computed',
            name: 'count',
            code: 'get count(): number {\n    return this.items.filter(i => i.active).length;\n  }',
            action: 'replace',
          },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(true);
        expect(result.code).toContain('filter(i => i.active)');
      });

      it('should replace a property', () => {
        const code = `class Store {
  items = [];
  count = 0;
}`;
        const patches: Patch[] = [
          {
            type: 'property',
            name: 'count',
            code: 'count = 10;',
            action: 'replace',
          },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(true);
        expect(result.code).toContain('count = 10');
        expect(result.code).not.toContain('count = 0');
      });

      it('should fail when replacing non-existent method', () => {
        const code = `class Store {
  existingMethod() {}
}`;
        const patches: Patch[] = [
          {
            type: 'method',
            name: 'nonExistent',
            code: 'nonExistent() {}',
            action: 'replace',
          },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(false);
        expect(result.error).toContain('not found');
        expect(result.error).toContain('Use action: "add"');
      });
    });

    describe('delete action', () => {
      it('should delete a method', () => {
        const code = `class Store {
  items = [];

  addItem(item) {
    this.items.push(item);
  }

  removeItem(id) {
    this.items = this.items.filter(i => i.id !== id);
  }
}`;
        const patches: Patch[] = [
          { type: 'method', name: 'addItem', action: 'delete' },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(true);
        expect(result.code).not.toContain('addItem');
        expect(result.code).toContain('removeItem');
      });

      it('should delete a property', () => {
        const code = `class Store {
  items = [];
  count = 0;
  name = 'test';
}`;
        const patches: Patch[] = [
          { type: 'property', name: 'count', action: 'delete' },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(true);
        expect(result.code).not.toContain('count = 0');
        expect(result.code).toContain('items = []');
        expect(result.code).toContain("name = 'test'");
      });

      it('should fail when deleting non-existent method', () => {
        const code = `class Store {
  existingMethod() {}
}`;
        const patches: Patch[] = [
          { type: 'method', name: 'nonExistent', action: 'delete' },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(false);
        expect(result.error).toContain('not found');
      });
    });

    describe('multiple patches', () => {
      it('should apply multiple patches in sequence', () => {
        const code = `class Store {
  items = [];
  count = 0;

  addItem(item) {
    this.items.push(item);
  }
}`;
        const patches: Patch[] = [
          { type: 'property', name: 'count', action: 'delete' },
          {
            type: 'method',
            name: 'addItem',
            code: 'addItem(item) {\n    console.log("Adding");\n    this.items.push(item);\n  }',
            action: 'replace',
          },
          {
            type: 'method',
            name: 'clear',
            code: 'clear() {\n    this.items = [];\n  }',
            action: 'add',
          },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(true);
        expect(result.code).not.toContain('count = 0');
        expect(result.code).toContain('console.log("Adding")');
        expect(result.code).toContain('clear()');
      });

      it('should stop on first failure', () => {
        const code = `class Store {
  items = [];
}`;
        const patches: Patch[] = [
          {
            type: 'method',
            name: 'valid',
            code: 'valid() {}',
            action: 'add',
          },
          {
            type: 'method',
            name: 'nonExistent',
            code: 'replaced() {}',
            action: 'replace', // This will fail
          },
          {
            type: 'method',
            name: 'anotherValid',
            code: 'anotherValid() {}',
            action: 'add',
          },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(false);
        expect(result.error).toContain('nonExistent');
      });
    });

    describe('edge cases', () => {
      it('should handle method with arrow function style', () => {
        const code = `class Store {
  addItem = (item) => {
    this.items.push(item);
  }
}`;
        // Note: Current implementation might not handle arrow function methods perfectly
        // This test documents expected behavior
        const result = findMemberRange(code, 'addItem', 'method');
        // Arrow function methods are tricky, this is a known limitation
        expect(result).not.toBeNull();
      });

      it('should handle async arrow function method', () => {
        const code = `class Store {
  fetchData = async () => {
    return await fetch('/api');
  }
}`;
        const result = findMemberRange(code, 'fetchData', 'method');
        expect(result).not.toBeNull();
      });

      it('should handle empty class', () => {
        const code = `class Store {}`;
        const patches: Patch[] = [
          {
            type: 'method',
            name: 'test',
            code: 'test() {}',
            action: 'add',
          },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(true);
        expect(result.code).toContain('test()');
      });

      it('should handle class with only constructor', () => {
        const code = `class Store {
  constructor() {
    makeAutoObservable(this);
  }
}`;
        const patches: Patch[] = [
          {
            type: 'method',
            name: 'doSomething',
            code: 'doSomething() {\n    console.log("done");\n  }',
            action: 'add',
          },
        ];

        const result = applyPatches(code, patches);
        expect(result.success).toBe(true);
        expect(result.code).toContain('doSomething()');
        expect(result.code).toContain('constructor()');
      });

      it('should handle method with JSON-like object in body', () => {
        const code = `class Store {
  getData() {
    return {
      name: "test",
      config: {
        nested: {
          deep: true
        }
      }
    };
  }
}`;
        const result = findMemberRange(code, 'getData', 'method');
        expect(result).not.toBeNull();
        const method = code.slice(result!.start, result!.end);
        expect(method).toContain('return {');
        expect(method).toContain('deep: true');
      });
    });
  });
});

