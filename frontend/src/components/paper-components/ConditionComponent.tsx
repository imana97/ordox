import React, { useContext } from 'react';
import { observer } from 'mobx-react-lite';
import { useDataStores } from './DataProviderComponent';
import { RepeatContext } from './RepeatComponent';
import type { CanvasComponent as CanvasComponentType } from '../../stores/ComponentStore';

interface ConditionComponentProps {
  props: {
    condition?: string | boolean; // binding like "{store.isLoggedIn}" or static boolean
    showWhen?: boolean; // static checkbox - show when true (default) or false
  };
  component: CanvasComponentType;
}

// Forward reference to avoid circular dependency - will be set by CanvasComponent
let CanvasComponentRef: any = null;

export const setCanvasComponentRefForCondition = (ref: any) => {
  CanvasComponentRef = ref;
};

// Helper function to get nested value from object by path
function getNestedValue(obj: any, path: string): any {
  if (!path || !obj) return undefined;
  
  const keys = path.split('.');
  let current = obj;
  
  for (const key of keys) {
    if (current === null || current === undefined) return undefined;
    // Handle method calls (e.g., "hasItems()")
    if (key.endsWith('()')) {
      const methodName = key.slice(0, -2);
      if (typeof current[methodName] === 'function') {
        current = current[methodName]();
      } else {
        return undefined;
      }
    } else {
      current = current[key];
    }
  }
  
  return current;
}

// Evaluate the condition from a binding string or static value
function evaluateCondition(
  condition: string | boolean | undefined,
  context: Record<string, any>,
  showWhen: boolean
): boolean {
  // If no condition set, use showWhen checkbox value
  if (condition === undefined || condition === '') {
    return showWhen;
  }
  
  // Static boolean
  if (typeof condition === 'boolean') {
    return condition;
  }
  
  // Binding string like "{store.isLoggedIn}", "{!store.isLoggedIn}", or "{store.hasItems()}"
  if (typeof condition === 'string') {
    const trimmed = condition.trim();
    
    // Check for binding syntax {path} or {!path} (with negation)
    const bindingMatch = trimmed.match(/^\{(!?)(.+)\}$/);
    if (bindingMatch) {
      const isNegated = bindingMatch[1] === '!';
      const path = bindingMatch[2];
      const value = getNestedValue(context, path);
      const result = Boolean(value);
      return isNegated ? !result : result;
    }
    
    // Plain path without braces (for direct input) - also support negation
    let pathToEvaluate = trimmed;
    let isNegated = false;
    if (trimmed.startsWith('!')) {
      isNegated = true;
      pathToEvaluate = trimmed.slice(1);
    }
    
    const value = getNestedValue(context, pathToEvaluate);
    if (value !== undefined) {
      const result = Boolean(value);
      return isNegated ? !result : result;
    }
    
    // Try to evaluate as literal "true" or "false"
    if (trimmed.toLowerCase() === 'true') return true;
    if (trimmed.toLowerCase() === 'false') return false;
  }
  
  // Default to showWhen if we can't evaluate
  return showWhen;
}

const ConditionComponent: React.FC<ConditionComponentProps> = observer(({ props, component }) => {
  // Support both "condition" (correct) and "if" (legacy/fallback) property names
  const condition = props.condition || (props as any).if;
  const showWhen = props.showWhen ?? true;
  
  // Get data stores and repeat context
  const dataStores = useDataStores();
  const repeatContext = useContext(RepeatContext);
  
  // Merge context
  const context = { ...dataStores, ...repeatContext };
  
  // Evaluate condition
  const shouldShow = evaluateCondition(condition, context, showWhen);
  
  // If no children, render nothing
  if (!component.children || component.children.length === 0) {
    return null;
  }
  
  // If condition is false, don't render children
  if (!shouldShow) {
    return null;
  }
  
  // Render children
  return (
    <>
      {component.children.map((child) => {
        if (!CanvasComponentRef) {
          console.error('CanvasComponent reference not set for Condition');
          return null;
        }
        return <CanvasComponentRef key={child.id} component={child} />;
      })}
    </>
  );
});

export default ConditionComponent;

