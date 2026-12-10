import { IconButton } from 'react-native-paper';

interface IconButtonProps {
  props: Record<string, any>;
}

export const renderIconButton = ({ props }: IconButtonProps) => {
  return (
    <IconButton
      icon={props.icon || 'plus'}
      mode={props.mode}
      iconColor={props.iconColor}
      containerColor={props.containerColor}
      rippleColor={props.rippleColor}
      selected={props.selected || false}
      size={props.size || 24}
      disabled={props.disabled}
      animated={props.animated || false}
      accessibilityLabel={props.accessibilityLabel}
      contentStyle={props.contentStyle}
      onPress={props.onPress || (() => {})}
      loading={props.loading || false}
      style={props.style}
      testID={props.testID}
    />
  );
};

