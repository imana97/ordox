import { RadioButton } from 'react-native-paper';

interface RadioButtonProps {
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
}

// RadioButton (base component) - does NOT accept children
export const renderRadioButton = ({ props }: RadioButtonProps) => {
  return (
    <RadioButton
      value={props.value || 'option'}
      status={props.status}
      disabled={props.disabled}
      onPress={props.onPress || (() => {})}
      uncheckedColor={props.uncheckedColor}
      color={props.color}
      testID={props.testID}
    />
  );
};

// RadioButton.Android - does NOT accept children
export const renderRadioButtonAndroid = ({ props }: RadioButtonProps) => {
  return (
    <RadioButton.Android
      value={props.value || 'option'}
      status={props.status}
      disabled={props.disabled}
      onPress={props.onPress || (() => {})}
      uncheckedColor={props.uncheckedColor}
      color={props.color}
      testID={props.testID}
    />
  );
};

// RadioButton.IOS - does NOT accept children
export const renderRadioButtonIOS = ({ props }: RadioButtonProps) => {
  return (
    <RadioButton.IOS
      value={props.value || 'option'}
      status={props.status}
      disabled={props.disabled}
      onPress={props.onPress || (() => {})}
      color={props.color}
      testID={props.testID}
    />
  );
};

export const renderRadioButtonGroup = ({ props, childrenElements }: RadioButtonProps) => {
  return (
    <RadioButton.Group
      onValueChange={props.onValueChange || (() => {})}
      value={props.value || ''}
    >
      {childrenElements}
    </RadioButton.Group>
  );
};

export const renderRadioButtonItem = ({ props }: RadioButtonProps) => {
  return (
    <RadioButton.Item
      value={props.value || 'option'}
      label={props.label || 'Radio Option'}
      disabled={props.disabled}
      onPress={props.onPress || (() => {})}
      onLongPress={props.onLongPress}
      labelStyle={props.labelStyle}
      labelVariant={props.labelVariant}
      labelMaxFontSizeMultiplier={props.labelMaxFontSizeMultiplier}
      position={props.position}
      mode={props.mode}
      status={props.status}
      color={props.color}
      uncheckedColor={props.uncheckedColor}
      rippleColor={props.rippleColor}
      background={props.background}
      accessibilityLabel={props.accessibilityLabel}
      hitSlop={props.hitSlop}
      style={props.style}
      testID={props.testID}
    />
  );
};
