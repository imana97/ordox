import { FAB } from 'react-native-paper';

interface ComponentProps {
  props: Record<string, any>;
}

export const renderFAB = ({ props }: ComponentProps) => {
  return (
    <FAB
      icon={props.icon || 'plus'}
      label={props.label || undefined}
      uppercase={props.uppercase}
      background={props.background}
      accessibilityLabel={props.accessibilityLabel || undefined}
      accessibilityState={props.accessibilityState}
      animated={props.animated}
      color={props.color || undefined}
      rippleColor={props.rippleColor || undefined}
      disabled={props.disabled}
      visible={props.visible}
      loading={props.loading}
      onPress={props.onPress || (() => {})}
      onLongPress={props.onLongPress || undefined}
      delayLongPress={props.delayLongPress}
      size={props.size || 'medium'}
      customSize={props.customSize}
      mode={props.mode || 'elevated'}
      variant={props.variant || 'primary'}
      labelMaxFontSizeMultiplier={props.labelMaxFontSizeMultiplier}
      style={props.style}
      testID={props.testID || 'fab'}
    />
  );
};

export const renderFABGroup = ({ props }: ComponentProps) => {
  return (
    <FAB.Group
      actions={props.actions || []}
      icon={props.icon || 'plus'}
      open={props.open || false}
      onStateChange={props.onStateChange || (() => {})}
      visible={props.visible}
      accessibilityLabel={props.accessibilityLabel || undefined}
      color={props.color || undefined}
      backdropColor={props.backdropColor || undefined}
      rippleColor={props.rippleColor || undefined}
      onPress={props.onPress || undefined}
      onLongPress={props.onLongPress || undefined}
      toggleStackOnLongPress={props.toggleStackOnLongPress}
      delayLongPress={props.delayLongPress}
      enableLongPressWhenStackOpened={props.enableLongPressWhenStackOpened}
      style={props.style}
      fabStyle={props.fabStyle}
      variant={props.variant || 'primary'}
      label={props.label || undefined}
      testID={props.testID || undefined}
    />
  );
};

