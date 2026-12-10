import { ToggleButton } from 'react-native-paper';

interface ToggleButtonProps {
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
}

export const renderToggleButton = ({ props }: ToggleButtonProps) => {
  return (
    <ToggleButton
      icon={props.icon || 'thumb-up'}
      size={props.size}
      iconColor={props.iconColor}
      rippleColor={props.rippleColor}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress || (() => {})}
      value={props.value}
      status={props.status}
      style={props.style}
      testID={props.testID}
    />
  );
};

export const renderToggleButtonGroup = ({ props, childrenElements }: ToggleButtonProps) => {
  return (
    <ToggleButton.Group
      onValueChange={props.onValueChange || (() => {})}
      value={props.value || ''}
    >
      {childrenElements}
    </ToggleButton.Group>
  );
};

export const renderToggleButtonRow = ({ props, childrenElements }: ToggleButtonProps) => {
  return (
    <ToggleButton.Row
      onValueChange={props.onValueChange || (() => {})}
      value={props.value || ''}
    >
      {childrenElements}
    </ToggleButton.Row>
  );
};

