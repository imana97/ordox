import { Checkbox } from 'react-native-paper';

interface ComponentProps {
  props: Record<string, any>;
  storeContext?: Record<string, any>;
}

// Helper to resolve prop that can be boolean, string binding, or undefined
const resolveBooleanProp = (value: any, defaultValue: boolean, context?: Record<string, any>): boolean => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    // Check for binding like "{Store.property}"
    const bindingMatch = value.match(/^\{(.+)\}$/);
    if (bindingMatch && context) {
      const path = bindingMatch[1];
      const parts = path.split('.');
      let result: any = context;
      for (const part of parts) {
        result = result?.[part];
        if (result === undefined) break;
      }
      if (typeof result === 'boolean') return result;
    }
    if (value.toLowerCase() === 'true') return true;
    if (value.toLowerCase() === 'false') return false;
  }
  return defaultValue;
};

// Helper to resolve status prop
const resolveStatusProp = (
  value: any,
  defaultValue: 'checked' | 'unchecked' | 'indeterminate'
): 'checked' | 'unchecked' | 'indeterminate' => {
  if (typeof value === 'string' && ['checked', 'unchecked', 'indeterminate'].includes(value)) {
    return value as 'checked' | 'unchecked' | 'indeterminate';
  }
  return defaultValue;
};

export const renderCheckbox = ({ props, storeContext }: ComponentProps) => {
  const status = resolveStatusProp(props.status, 'unchecked');
  const disabled = resolveBooleanProp(props.disabled, false, storeContext);

  return (
    <Checkbox
      status={status}
      disabled={disabled}
      onPress={props.onPress || (() => {})}
      uncheckedColor={props.uncheckedColor || undefined}
      color={props.color || undefined}
      testID={props.testID || undefined}
    />
  );
};

export const renderCheckboxAndroid = ({ props, storeContext }: ComponentProps) => {
  const status = resolveStatusProp(props.status, 'unchecked');
  const disabled = resolveBooleanProp(props.disabled, false, storeContext);

  return (
    <Checkbox.Android
      status={status}
      disabled={disabled}
      onPress={props.onPress || (() => {})}
      uncheckedColor={props.uncheckedColor || undefined}
      color={props.color || undefined}
      testID={props.testID || undefined}
    />
  );
};

export const renderCheckboxIOS = ({ props, storeContext }: ComponentProps) => {
  const status = resolveStatusProp(props.status, 'unchecked');
  const disabled = resolveBooleanProp(props.disabled, false, storeContext);

  return (
    <Checkbox.IOS
      status={status}
      disabled={disabled}
      onPress={props.onPress || (() => {})}
      color={props.color || undefined}
      testID={props.testID || undefined}
    />
  );
};

export const renderCheckboxItem = ({ props, storeContext }: ComponentProps) => {
  const status = resolveStatusProp(props.status, 'unchecked');
  const disabled = resolveBooleanProp(props.disabled, false, storeContext);

  return (
    <Checkbox.Item
      status={status}
      label={props.label || 'Checkbox'}
      disabled={disabled}
      onPress={props.onPress || (() => {})}
      onLongPress={props.onLongPress || undefined}
      labelStyle={props.labelStyle || {}}
      labelVariant={props.labelVariant || undefined}
      labelMaxFontSizeMultiplier={props.labelMaxFontSizeMultiplier || 1.5}
      position={props.position || 'trailing'}
      mode={props.mode || undefined}
      color={props.color || undefined}
      uncheckedColor={props.uncheckedColor || undefined}
      rippleColor={props.rippleColor || undefined}
      background={props.background || undefined}
      accessibilityLabel={props.accessibilityLabel || undefined}
      hitSlop={props.hitSlop || undefined}
      style={props.style}
      testID={props.testID || undefined}
    />
  );
};

