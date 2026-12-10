import * as ts from 'typescript';

export interface TypeMapProperty {
  name: string;
  type: string;
  optional: boolean;
}

export interface TypeMapMethodParameter {
  name: string;
  type: string;
  optional: boolean;
}

export interface TypeMapMethod {
  name: string;
  parameters: TypeMapMethodParameter[];
  returnType: string;
}

export interface TypeMap {
  properties: TypeMapProperty[];
  methods: TypeMapMethod[];
  typeDefinitions: Record<string, string>;
}

export class TypeScriptService {
  /**
   * Validate that the code is a valid MobX store
   */
  static validateMobXStore(tsCode: string, className: string): void {
    // Check if class with correct name exists
    if (!tsCode.includes(`class ${className}`)) {
      throw new Error(`Code must contain a class named "${className}"`);
    }

    // Check if makeAutoObservable is called
    if (!tsCode.includes('makeAutoObservable')) {
      throw new Error('MobX store must call makeAutoObservable(this) in constructor');
    }

    // Parse TypeScript to verify basic structure
    const sourceFile = ts.createSourceFile(
      'temp.ts',
      tsCode,
      ts.ScriptTarget.Latest,
      true
    );

    // Find the class declaration and validate structure
    let classFound = false;
    let hasConstructor = false;
    let hasMakeAutoObservable = false;

    const visit = (node: ts.Node) => {
      if (ts.isClassDeclaration(node) && node.name?.text === className) {
        classFound = true;
        
        // Check for constructor
        node.members.forEach(member => {
          if (ts.isConstructorDeclaration(member)) {
            hasConstructor = true;
            // Check if makeAutoObservable is called in constructor
            if (member.body) {
              const constructorText = member.body.getText(sourceFile);
              if (constructorText.includes('makeAutoObservable')) {
                hasMakeAutoObservable = true;
              }
            }
          }
        });
      }
      ts.forEachChild(node, visit);
    };

    visit(sourceFile);

    if (!classFound) {
      throw new Error(`Class "${className}" not found in code`);
    }

    if (!hasConstructor) {
      throw new Error(`Class "${className}" must have a constructor`);
    }

    if (!hasMakeAutoObservable) {
      throw new Error(`Constructor must call makeAutoObservable(this)`);
    }
  }

  /**
   * Extract type map from TypeScript code
   * Extracts only public properties and methods, plus interfaces and type aliases
   */
  static extractTypeMap(tsCode: string, className: string): TypeMap {
    const sourceFile = ts.createSourceFile(
      'temp.ts',
      tsCode,
      ts.ScriptTarget.Latest,
      true
    );

    const properties: TypeMapProperty[] = [];
    const methods: TypeMapMethod[] = [];
    const typeDefinitions: Record<string, string> = {};

    const visit = (node: ts.Node) => {
      // Extract interface declarations
      if (ts.isInterfaceDeclaration(node) && node.name) {
        const interfaceName = node.name.text;
        const interfaceText = node.getText(sourceFile);
        typeDefinitions[interfaceName] = interfaceText;
      }

      // Extract type alias declarations
      if (ts.isTypeAliasDeclaration(node) && node.name) {
        const typeName = node.name.text;
        const typeText = node.getText(sourceFile);
        typeDefinitions[typeName] = typeText;
      }

      if (ts.isClassDeclaration(node) && node.name?.text === className) {
        node.members.forEach(member => {
          // Skip private and protected members
          const modifiers = ts.canHaveModifiers(member) ? ts.getModifiers(member) : undefined;
          const isPrivate = modifiers?.some(
            m => m.kind === ts.SyntaxKind.PrivateKeyword || m.kind === ts.SyntaxKind.ProtectedKeyword
          );
          if (isPrivate) {
            return;
          }

          // Skip constructor
          if (ts.isConstructorDeclaration(member)) {
            return;
          }

          // Extract properties
          if (ts.isPropertyDeclaration(member) && member.name) {
            const propName = member.name.getText(sourceFile);
            let propType = 'any';
            let optional = false;

            if (member.type) {
              propType = member.type.getText(sourceFile);
            } else if (member.initializer) {
              // Infer type from initializer if no explicit type
              propType = this.inferTypeFromInitializer(member.initializer, sourceFile);
            }

            if (member.questionToken) {
              optional = true;
            }

            // Validate that property has explicit type or can be inferred
            if (!member.type && propType === 'any') {
              throw new Error(
                `Property "${propName}" must have an explicit type annotation`
              );
            }

            properties.push({
              name: propName,
              type: propType,
              optional,
            });
          }

          // Extract methods (but not getters/setters separately, treat them as properties)
          if (ts.isMethodDeclaration(member) && member.name) {
            const methodName = member.name.getText(sourceFile);
            const parameters: TypeMapMethodParameter[] = [];
            let returnType = 'void';

            // Extract parameters
            member.parameters.forEach(param => {
              const paramName = param.name.getText(sourceFile);
              let paramType = 'any';
              let paramOptional = false;

              if (param.type) {
                paramType = param.type.getText(sourceFile);
              } else {
                throw new Error(
                  `Parameter "${paramName}" in method "${methodName}" must have an explicit type annotation`
                );
              }

              if (param.questionToken) {
                paramOptional = true;
              }

              parameters.push({
                name: paramName,
                type: paramType,
                optional: paramOptional,
              });
            });

            // Extract return type
            if (member.type) {
              returnType = member.type.getText(sourceFile);
            } else {
              throw new Error(
                `Method "${methodName}" must have an explicit return type annotation`
              );
            }

            methods.push({
              name: methodName,
              parameters,
              returnType,
            });
          }

          // Extract getters (treat as read-only properties)
          if (ts.isGetAccessorDeclaration(member) && member.name) {
            const getterName = member.name.getText(sourceFile);
            let getterType = 'any';

            if (member.type) {
              getterType = member.type.getText(sourceFile);
            } else {
              throw new Error(
                `Getter "${getterName}" must have an explicit return type annotation`
              );
            }

            properties.push({
              name: getterName,
              type: getterType,
              optional: false,
            });
          }
        });
      }
      ts.forEachChild(node, visit);
    };

    visit(sourceFile);

    return { properties, methods, typeDefinitions };
  }

  /**
   * Infer type from initializer expression
   */
  private static inferTypeFromInitializer(initializer: ts.Expression, _sourceFile: ts.SourceFile): string {
    if (ts.isStringLiteral(initializer) || ts.isNoSubstitutionTemplateLiteral(initializer)) {
      return 'string';
    }
    if (ts.isNumericLiteral(initializer)) {
      return 'number';
    }
    if (initializer.kind === ts.SyntaxKind.TrueKeyword || initializer.kind === ts.SyntaxKind.FalseKeyword) {
      return 'boolean';
    }
    if (ts.isArrayLiteralExpression(initializer)) {
      return 'any[]';
    }
    if (ts.isObjectLiteralExpression(initializer)) {
      return 'object';
    }
    if (initializer.kind === ts.SyntaxKind.NullKeyword) {
      return 'null';
    }
    if (initializer.kind === ts.SyntaxKind.UndefinedKeyword) {
      return 'undefined';
    }
    return 'any';
  }
}

