import { Snackbar } from 'react-native-paper';

interface SnackbarProps {
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
}

export const renderSnackbar = ({ props, childrenElements }: SnackbarProps) => {
  return (
    <Snackbar
      visible={props.visible !== false}
      action={props.action}
      icon={props.icon}
      rippleColor={props.rippleColor}
      onIconPress={props.onIconPress}
      iconAccessibilityLabel={props.iconAccessibilityLabel || 'Close icon'}
      duration={props.duration !== undefined ? props.duration : 7000}
      onDismiss={props.onDismiss || (() => {})}
      elevation={props.elevation !== undefined ? props.elevation : 2}
      maxFontSizeMultiplier={props.maxFontSizeMultiplier}
      wrapperStyle={props.wrapperStyle}
      contentStyle={props.contentStyle}
      style={props.style}
      theme={props.theme}
      testID={props.testID}
    >
      {childrenElements}
    </Snackbar>
  );
};

