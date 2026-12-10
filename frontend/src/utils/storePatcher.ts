/**
 * Store Patcher Utility
 * 
 * Provides robust code manipulation for MobX stores with proper handling
 * of strings, template literals, and comments.
 */

export interface PatchResult {
  success: boolean;
  code?: string;
  error?: string;
}

export interface Patch {
  type: 'method' | 'property' | 'computed';
  name: string;
  code?: string;
  action: 'add' | 'replace' | 'delete';
}

/**
 * Find the end position of a class body, properly handling:
 * - Single-quoted strings
 * - Double-quoted strings
 * - Template literals (with nested ${} interpolations)
 * - Single-line comments
 * - Multi-line comments
 * - Regex literals
 * 
 * @param code - The full source code
 * @returns Position info or null if class not found
 */
export function findClassBodyEnd(code: string): { classStart: number; classEnd: number; bodyStart: number } | null {
  // Find class declaration
  const classMatch = code.match(/(?:export\s+)?class\s+\w+(?:\s+extends\s+\w+)?(?:\s+implements\s+[\w,\s]+)?\s*\{/);
  if (!classMatch || classMatch.index === undefined) {
    return null;
  }

  const classStart = classMatch.index;
  const bodyStart = classStart + classMatch[0].length - 1; // Position of opening {
  
  let i = bodyStart + 1; // Start after opening {
  let depth = 1;

  while (i < code.length && depth > 0) {
    const char = code[i];
    const nextChar = code[i + 1];

    // Skip single-line comments
    if (char === '/' && nextChar === '/') {
      i += 2;
      while (i < code.length && code[i] !== '\n') {
        i++;
      }
      continue;
    }

    // Skip multi-line comments
    if (char === '/' && nextChar === '*') {
      i += 2;
      while (i < code.length - 1 && !(code[i] === '*' && code[i + 1] === '/')) {
        i++;
      }
      i += 2; // Skip */
      continue;
    }

    // Skip template literals (with nested ${} handling)
    if (char === '`') {
      i++;
      let templateDepth = 0;
      while (i < code.length) {
        if (code[i] === '\\' && i + 1 < code.length) {
          i += 2; // Skip escaped character
          continue;
        }
        if (code[i] === '`' && templateDepth === 0) {
          i++;
          break;
        }
        if (code[i] === '$' && code[i + 1] === '{') {
          templateDepth++;
          i += 2;
          continue;
        }
        if (code[i] === '}' && templateDepth > 0) {
          templateDepth--;
        }
        i++;
      }
      continue;
    }

    // Skip double-quoted strings
    if (char === '"') {
      i++;
      while (i < code.length && code[i] !== '"') {
        if (code[i] === '\\' && i + 1 < code.length) {
          i += 2; // Skip escaped character
          continue;
        }
        i++;
      }
      i++; // Skip closing quote
      continue;
    }

    // Skip single-quoted strings
    if (char === "'") {
      i++;
      while (i < code.length && code[i] !== "'") {
        if (code[i] === '\\' && i + 1 < code.length) {
          i += 2; // Skip escaped character
          continue;
        }
        i++;
      }
      i++; // Skip closing quote
      continue;
    }

    // Count braces
    if (char === '{') {
      depth++;
    } else if (char === '}') {
      depth--;
    }

    i++;
  }

  if (depth !== 0) {
    return null; // Unbalanced braces
  }

  // i is now one past the closing brace
  return {
    classStart,
    classEnd: i - 1, // Position of closing }
    bodyStart,
  };
}

/**
 * Find the range of a method or computed property in the code.
 * Uses brace counting with string/comment awareness.
 * 
 * @param code - The source code
 * @param memberName - Name of the method/computed to find
 * @param memberType - Type of member ('method' or 'computed')
 * @returns Range { start, end } or null if not found
 */
export function findMemberRange(
  code: string,
  memberName: string,
  memberType: 'method' | 'computed'
): { start: number; end: number } | null {
  let signatureRegex: RegExp;

  if (memberType === 'method') {
    // Match: async methodName(...) { or methodName(...) { or methodName = (...) => {
    signatureRegex = new RegExp(
      `(?:async\\s+)?${memberName}\\s*(?:=\\s*(?:async\\s*)?)?\\([^)]*\\)\\s*(?::\\s*[^{]+)?\\s*(?:=>\\s*)?\\{`
    );
  } else {
    // Match: get propertyName(): Type {
    signatureRegex = new RegExp(`get\\s+${memberName}\\s*\\(\\)\\s*(?::\\s*[^{]+)?\\s*\\{`);
  }

  const match = signatureRegex.exec(code);
  if (!match || match.index === undefined) {
    return null;
  }

  const start = match.index;
  const braceStart = start + match[0].length - 1; // Position of opening {

  // Count braces with string/comment awareness
  let i = braceStart + 1;
  let depth = 1;

  while (i < code.length && depth > 0) {
    const char = code[i];
    const nextChar = code[i + 1];

    // Skip single-line comments
    if (char === '/' && nextChar === '/') {
      i += 2;
      while (i < code.length && code[i] !== '\n') {
        i++;
      }
      continue;
    }

    // Skip multi-line comments
    if (char === '/' && nextChar === '*') {
      i += 2;
      while (i < code.length - 1 && !(code[i] === '*' && code[i + 1] === '/')) {
        i++;
      }
      i += 2;
      continue;
    }

    // Skip template literals
    if (char === '`') {
      i++;
      let templateDepth = 0;
      while (i < code.length) {
        if (code[i] === '\\' && i + 1 < code.length) {
          i += 2;
          continue;
        }
        if (code[i] === '`' && templateDepth === 0) {
          i++;
          break;
        }
        if (code[i] === '$' && code[i + 1] === '{') {
          templateDepth++;
          i += 2;
          continue;
        }
        if (code[i] === '}' && templateDepth > 0) {
          templateDepth--;
        }
        i++;
      }
      continue;
    }

    // Skip double-quoted strings
    if (char === '"') {
      i++;
      while (i < code.length && code[i] !== '"') {
        if (code[i] === '\\' && i + 1 < code.length) {
          i += 2;
          continue;
        }
        i++;
      }
      i++;
      continue;
    }

    // Skip single-quoted strings
    if (char === "'") {
      i++;
      while (i < code.length && code[i] !== "'") {
        if (code[i] === '\\' && i + 1 < code.length) {
          i += 2;
          continue;
        }
        i++;
      }
      i++;
      continue;
    }

    // Count braces
    if (char === '{') {
      depth++;
    } else if (char === '}') {
      depth--;
    }

    i++;
  }

  if (depth !== 0) {
    return null; // Unbalanced braces
  }

  return { start, end: i };
}

/**
 * Find and return the range of a property in the code.
 * Properties are matched as: name: Type = value; or name = value;
 * Handles complex types with angle brackets like Array<{ id: string }>.
 * 
 * @param code - The source code
 * @param propertyName - Name of the property to find
 * @returns Range { start, end } or null if not found
 */
export function findPropertyRange(
  code: string,
  propertyName: string
): { start: number; end: number } | null {
  // Match property start: propertyName followed by optional : Type =
  const startRegex = new RegExp(`(^|\\n)(\\s*)(${propertyName})\\s*(?::|=)`, 'm');
  const startMatch = startRegex.exec(code);
  
  if (!startMatch || startMatch.index === undefined) {
    return null;
  }

  const lineStart = startMatch.index + (startMatch[1] === '\n' ? 1 : 0);
  
  // Find the = sign, handling complex types with angle brackets
  let i = startMatch.index + startMatch[0].length - 1; // Position at : or =
  
  if (code[i] === ':') {
    // Skip over the type annotation, handling nested angle brackets
    i++; // Skip :
    let angleDepth = 0;
    let braceDepth = 0;
    
    while (i < code.length) {
      const char = code[i];
      
      if (char === '<') {
        angleDepth++;
      } else if (char === '>') {
        angleDepth--;
      } else if (char === '{') {
        braceDepth++;
      } else if (char === '}') {
        braceDepth--;
      } else if (char === '=' && angleDepth === 0 && braceDepth === 0) {
        break;
      } else if (char === '\n' && angleDepth === 0 && braceDepth === 0) {
        // Property declaration without = on same line - not a valid property
        return null;
      }
      i++;
    }
    
    if (i >= code.length) {
      return null;
    }
  }
  
  // Now i should be at =
  if (code[i] !== '=') {
    return null;
  }
  
  // Find the end of the value (semicolon or newline)
  i++; // Skip =
  
  // Handle the value part - it could be an array [], object {}, string, etc.
  let bracketDepth = 0;
  let braceDepth = 0;
  let inString = false;
  let stringChar = '';
  
  while (i < code.length) {
    const char = code[i];
    
    // Handle strings
    if (!inString && (char === '"' || char === "'" || char === '`')) {
      inString = true;
      stringChar = char;
      i++;
      continue;
    }
    
    if (inString) {
      if (char === '\\' && i + 1 < code.length) {
        i += 2; // Skip escaped character
        continue;
      }
      if (char === stringChar) {
        inString = false;
      }
      i++;
      continue;
    }
    
    if (char === '[') bracketDepth++;
    else if (char === ']') bracketDepth--;
    else if (char === '{') braceDepth++;
    else if (char === '}') braceDepth--;
    else if (char === ';' && bracketDepth === 0 && braceDepth === 0) {
      i++; // Include the semicolon
      break;
    } else if (char === '\n' && bracketDepth === 0 && braceDepth === 0) {
      break;
    }
    
    i++;
  }

  return { start: lineStart, end: i };
}

/**
 * Apply patches to store code.
 * 
 * @param code - The original store code
 * @param patches - Array of patches to apply
 * @returns Result with updated code or error
 */
export function applyPatches(code: string, patches: Patch[]): PatchResult {
  let modifiedCode = code;

  for (const patch of patches) {
    const { type, name, code: newCode, action } = patch;

    try {
      if (action === 'add') {
        if (!newCode) {
          return { success: false, error: `code is required for add action on "${name}"` };
        }

        const classInfo = findClassBodyEnd(modifiedCode);
        if (!classInfo) {
          return { success: false, error: 'Could not find class body to add to' };
        }

        // Find the indentation used in the class (look at first non-empty line after class start)
        const classBody = modifiedCode.slice(classInfo.bodyStart + 1, classInfo.classEnd);
        const indentMatch = classBody.match(/\n(\s+)\S/);
        const indent = indentMatch ? indentMatch[1] : '  ';

        // Insert before the closing brace with proper indentation
        const insertPos = classInfo.classEnd;
        
        // Ensure the new code has proper indentation
        const indentedCode = newCode
          .split('\n')
          .map((line, idx) => {
            // Don't add extra indent to already indented lines
            if (idx === 0) return indent + line.trimStart();
            if (line.trim() === '') return '';
            return indent + line.trimStart();
          })
          .join('\n');

        modifiedCode =
          modifiedCode.slice(0, insertPos) +
          '\n' + indentedCode + '\n' +
          modifiedCode.slice(insertPos);

      } else if (action === 'replace') {
        if (!newCode) {
          return { success: false, error: `code is required for replace action on "${name}"` };
        }

        if (type === 'method' || type === 'computed') {
          const range = findMemberRange(modifiedCode, name, type);
          if (!range) {
            return {
              success: false,
              error: `${type} "${name}" not found in store. Use action: "add" to create it.`,
            };
          }
          modifiedCode = modifiedCode.slice(0, range.start) + newCode + modifiedCode.slice(range.end);
        } else {
          // Property replacement
          const range = findPropertyRange(modifiedCode, name);
          if (!range) {
            return {
              success: false,
              error: `property "${name}" not found in store. Use action: "add" to create it.`,
            };
          }
          modifiedCode = modifiedCode.slice(0, range.start) + newCode + modifiedCode.slice(range.end);
        }

      } else if (action === 'delete') {
        if (type === 'method' || type === 'computed') {
          const range = findMemberRange(modifiedCode, name, type);
          if (!range) {
            return { success: false, error: `${type} "${name}" not found in store` };
          }
          
          // Remove leading whitespace/newline
          let deleteStart = range.start;
          while (deleteStart > 0 && (modifiedCode[deleteStart - 1] === ' ' || modifiedCode[deleteStart - 1] === '\t')) {
            deleteStart--;
          }
          if (deleteStart > 0 && modifiedCode[deleteStart - 1] === '\n') {
            deleteStart--;
          }
          
          modifiedCode = modifiedCode.slice(0, deleteStart) + modifiedCode.slice(range.end);
        } else {
          // Property deletion
          const range = findPropertyRange(modifiedCode, name);
          if (!range) {
            return { success: false, error: `property "${name}" not found in store` };
          }
          
          // Remove leading whitespace/newline
          let deleteStart = range.start;
          while (deleteStart > 0 && (modifiedCode[deleteStart - 1] === ' ' || modifiedCode[deleteStart - 1] === '\t')) {
            deleteStart--;
          }
          if (deleteStart > 0 && modifiedCode[deleteStart - 1] === '\n') {
            deleteStart--;
          }
          
          modifiedCode = modifiedCode.slice(0, deleteStart) + modifiedCode.slice(range.end);
        }

      } else {
        return { success: false, error: `Unknown action: ${action}` };
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      return { success: false, error: `Failed to apply patch "${name}": ${errorMessage}` };
    }
  }

  return { success: true, code: modifiedCode };
}

