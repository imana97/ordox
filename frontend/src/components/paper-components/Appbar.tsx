import { Appbar } from 'react-native-paper';

interface AppbarProps {
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
}

export const renderAppbar = ({ props, childrenElements }: AppbarProps) => {
  return (
    <Appbar
      dark={props.dark}
      mode={props.mode || 'small'}
      elevated={props.elevated}
      safeAreaInsets={props.safeAreaInsets}
      style={props.style}
    >
      {childrenElements}
    </Appbar>
  );
};

export const renderAppbarHeader = ({ props, childrenElements }: AppbarProps) => {
  return (
    <Appbar.Header
      dark={props.dark}
      statusBarHeight={props.statusBarHeight}
      mode={props.mode || 'small'}
      elevated={props.elevated !== undefined ? props.elevated : false}
      style={props.style}
      testID={props.testID || 'appbar-header'}
    >
      {childrenElements}
    </Appbar.Header>
  );
};

export const renderAppbarAction = ({ props }: AppbarProps) => {
  return (
    <Appbar.Action
      icon={props.icon || 'dots-vertical'}
      color={props.color}
      size={props.size || 24}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress || (() => {})}
      isLeading={props.isLeading}
      rippleColor={props.rippleColor}
      style={props.style}
    />
  );
};

export const renderAppbarBackAction = ({ props }: AppbarProps) => {
  return (
    <Appbar.BackAction
      color={props.color}
      size={props.size || 24}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel || 'Back'}
      onPress={props.onPress || (() => {})}
      style={props.style}
    />
  );
};

export const renderAppbarContent = ({ props }: AppbarProps) => {
  return (
    <Appbar.Content
      title={props.title || 'Title'}
      titleStyle={props.titleStyle}
      subtitle={props.subtitle}
      subtitleStyle={props.subtitleStyle}
      onPress={props.onPress || undefined}
      disabled={props.disabled}
      color={props.color}
      titleMaxFontSizeMultiplier={props.titleMaxFontSizeMultiplier}
      style={props.style}
      testID={props.testID || 'appbar-content'}
    />
  );
};

