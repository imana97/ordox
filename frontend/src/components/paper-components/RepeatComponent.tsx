import React, { useMemo, createContext, useContext } from 'react';
import { observer } from 'mobx-react-lite';
import { useDataStores } from './DataProviderComponent';
import type { CanvasComponent as CanvasComponentType } from '../../stores/ComponentStore';

// Context for repeat item data - provides current item and index to children
export const RepeatContext = createContext<Record<string, any>>({});

// Hook for accessing repeat context in child components
export const useRepeatContext = () => useContext(RepeatContext);

interface RepeatComponentProps {
  props: {
    arrayPath?: string;
    itemName?: string;
    keyPath?: string;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    filterBy?: string;
  };
  component: CanvasComponentType;
}

// Forward reference to avoid circular dependency - will be set by CanvasComponent
let CanvasComponentRef: any = null;

export const setCanvasComponentRefForRepeat = (ref: any) => {
  CanvasComponentRef = ref;
};

// Helper function to get nested value from object by path
function getNestedValue(obj: any, path: string): any {
  if (!path || !obj) return undefined;
  
  const keys = path.split('.');
  let current = obj;
  
  for (const key of keys) {
    if (current === null || current === undefined) return undefined;
    current = current[key];
  }
  
  return current;
}

// Helper function to safely evaluate filter expression
function evaluateFilter(item: any, index: number, filterExpression: string, itemName: string): boolean {
  if (!filterExpression) return true;
  
  try {
    // Create a function that evaluates the filter with item and index in scope
    const fn = new Function(itemName, 'index', `return ${filterExpression}`);
    return fn(item, index);
  } catch (error) {
    console.error('Filter evaluation error:', error);
    return true; // On error, include the item
  }
}

// Helper function to sort array
function sortArray(array: any[], sortBy: string, sortOrder: 'asc' | 'desc', itemName: string): any[] {
  if (!sortBy) return array;
  
  return [...array].sort((a, b) => {
    try {
      // Extract the field path (remove itemName prefix if present)
      const fieldPath = sortBy.startsWith(`${itemName}.`) 
        ? sortBy.substring(itemName.length + 1) 
        : sortBy;
      
      const aValue = getNestedValue(a, fieldPath);
      const bValue = getNestedValue(b, fieldPath);
      
      // Handle null/undefined
      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;
      
      // Compare values
      let comparison = 0;
      if (aValue > bValue) comparison = 1;
      else if (aValue < bValue) comparison = -1;
      
      return sortOrder === 'asc' ? comparison : -comparison;
    } catch (error) {
      console.error('Sort error:', error);
      return 0;
    }
  });
}

const RepeatComponent: React.FC<RepeatComponentProps> = observer(({ props, component }) => {
  const { arrayPath, keyPath, limit, sortBy, sortOrder = 'asc', filterBy } = props;
  // Ensure itemName defaults to 'item' even if empty string is passed
  const itemName = props.itemName || 'item';
  
  // Get parent stores and repeat context
  const dataStores = useDataStores();
  const parentRepeatContext = useContext(RepeatContext);

  // Get array data from stores
  // Note: We don't use useMemo here because we need MobX to track array changes
  // The observer wrapper will ensure this recalculates when observables change
  const getArrayData = () => {
    if (!arrayPath) {
      return [];
    }

    try {
      // Merge stores with repeat context (for nested repeats)
      const context = { ...dataStores, ...parentRepeatContext };
      const data = getNestedValue(context, arrayPath);
      
      if (!Array.isArray(data)) {
        return [];
      }
      
      // Access array length to ensure MobX tracks array changes
      void data.length;
      
      return data;
    } catch (error) {
      console.error(`Repeat: Failed to resolve array path "${arrayPath}"`, error);
      return [];
    }
  };
  
  const arrayData = getArrayData();

  // Process array: filter, sort, limit
  const processedData = useMemo(() => {
    let result = arrayData;
    
    // Apply filter
    if (filterBy) {
      result = result.filter((item, index) => evaluateFilter(item, index, filterBy, itemName));
    }
    
    // Apply sorting
    if (sortBy) {
      result = sortArray(result, sortBy, sortOrder, itemName);
    }
    
    // Apply limit
    if (limit !== undefined && limit > 0) {
      result = result.slice(0, limit);
    }
    
    return result;
  }, [arrayData, filterBy, sortBy, sortOrder, limit, itemName]);

  // If no children, render nothing
  if (!component.children || component.children.length === 0) {
    return null;
  }

  // If no data, render nothing
  if (processedData.length === 0) {
    return null;
  }

  return (
    <>
      {processedData.map((item, index) => {
        // Generate key
        let key: string | number;
        if (keyPath) {
          try {
            const keyValue = getNestedValue({ [itemName]: item, index }, keyPath);
            key = keyValue !== undefined ? String(keyValue) : index;
          } catch {
            key = index;
          }
        } else {
          key = index;
        }

        // Create context for this iteration
        const repeatContext = {
          ...parentRepeatContext,
          [itemName]: item,
          index,
        };

        // Render children with repeat context
        return (
          <RepeatContext.Provider key={key} value={repeatContext}>
            {component.children.map((child) => {
              if (!CanvasComponentRef) {
                console.error('CanvasComponent reference not set for Repeat');
                return null;
              }
              return <CanvasComponentRef key={child.id} component={child} />;
            })}
          </RepeatContext.Provider>
        );
      })}
    </>
  );
});

export default RepeatComponent;

