/**
 * Interpolates variables in text like {item.name}, {index}, {Todo.property}
 * 
 * @param text - The text containing variables to interpolate
 * @param context - Object containing data stores and repeat context (item, index)
 * @returns The interpolated text
 */
export function interpolateVariables(text: string, context: Record<string, any>): string {
  if (typeof text !== 'string') return String(text);
  
  // Find all patterns like {variable}, {variable.property}, {variable.nested.property}
  const variablePattern = /\{([a-zA-Z_$][a-zA-Z0-9_$]*(?:\.[a-zA-Z_$][a-zA-Z0-9_$]*)*)\}/g;
  
  return text.replace(variablePattern, (match, path) => {
    try {
      // Split path into parts (e.g., "item.name" -> ["item", "name"])
      const parts = path.split('.');
      let value = context;
      
      // Navigate through the path
      for (const part of parts) {
        if (value === null || value === undefined) {
          return match; // Keep original if path doesn't exist
        }
        value = value[part];
      }
      
      // Return the value or the original match if undefined
      if (value === null || value === undefined) {
        return match;
      }
      
      return String(value);
    } catch (error) {
      return match; // Keep original on error
    }
  });
}

/**
 * Helper to get nested value from an object by path
 */
export function getNestedValue(obj: any, path: string): any {
  if (!path || !obj) return undefined;
  
  const keys = path.split('.');
  let current = obj;
  
  for (const key of keys) {
    if (current === null || current === undefined) return undefined;
    current = current[key];
  }
  
  return current;
}

