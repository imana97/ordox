import { Button } from 'react-native-paper';

interface ButtonProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  props: Record<string, any>;
}

export const renderButton = ({ props }: ButtonProps) => {
  return (
    <Button
      mode={props.mode || 'text'}
      dark={props.dark}
      compact={props.compact}
      buttonColor={props.buttonColor || undefined}
      textColor={props.textColor || undefined}
      rippleColor={props.rippleColor || undefined}
      loading={props.loading}
      icon={props.icon || undefined}
      disabled={props.disabled}
      uppercase={props.uppercase}
      accessibilityLabel={props.accessibilityLabel || undefined}
      accessibilityHint={props.accessibilityHint || undefined}
      onPress={props.onPress || (() => {})}
      contentStyle={props.contentStyle}
      style={props.style}
      labelStyle={props.labelStyle}
      testID={props.testID || 'button'}
    >
      {props.children || 'Button'}
    </Button>
  );
};
