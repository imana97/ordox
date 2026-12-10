import { Menu as PaperMenu } from 'react-native-paper';
import type { StyleProp, ViewStyle, TextStyle } from 'react-native';

interface MenuProps {
  props: Record<string, unknown>;
  childrenElements?: React.ReactNode;
}

export const renderMenu = ({ props, childrenElements }: MenuProps) => {
  // Use x,y coordinates as anchor
  const anchorX = typeof props.anchorX === 'number' ? props.anchorX : 100;
  const anchorY = typeof props.anchorY === 'number' ? props.anchorY : 100;

  return (
    <PaperMenu
      visible={props.visible !== false}
      onDismiss={(props.onDismiss as (() => void) | undefined) || (() => {})}
      anchor={{ x: anchorX, y: anchorY }}
      anchorPosition={props.anchorPosition as 'top' | 'bottom' | undefined}
      statusBarHeight={props.statusBarHeight as number | undefined}
      overlayAccessibilityLabel={(props.overlayAccessibilityLabel as string) || 'Close menu'}
      contentStyle={props.contentStyle as StyleProp<ViewStyle>}
      style={props.style as StyleProp<ViewStyle>}
      elevation={props.elevation as 0 | 1 | 2 | 3 | 4 | 5 | undefined}
      mode={(props.mode as 'flat' | 'elevated' | undefined) || 'elevated'}
      keyboardShouldPersistTaps={props.keyboardShouldPersistTaps as boolean | 'always' | 'never' | 'handled' | undefined}
      testID={(props.testID as string) || 'menu'}
    >
      {childrenElements}
    </PaperMenu>
  );
};

export const renderMenuItem = ({ props }: MenuProps) => {
  return (
    <PaperMenu.Item
      title={(props.title as React.ReactNode) || 'Menu Item'}
      leadingIcon={props.leadingIcon as string | undefined}
      trailingIcon={props.trailingIcon as string | undefined}
      disabled={props.disabled as boolean | undefined}
      dense={props.dense as boolean | undefined}
      onPress={(props.onPress as ((e: unknown) => void) | undefined) || (() => {})}
      style={props.style as StyleProp<ViewStyle>}
      containerStyle={props.containerStyle as StyleProp<ViewStyle>}
      contentStyle={props.contentStyle as StyleProp<ViewStyle>}
      titleStyle={props.titleStyle as StyleProp<TextStyle>}
      titleMaxFontSizeMultiplier={props.titleMaxFontSizeMultiplier as number | undefined}
      rippleColor={props.rippleColor as string | undefined}
      background={props.background as Record<string, unknown> | undefined}
      accessibilityLabel={props.accessibilityLabel as string | undefined}
      accessibilityState={props.accessibilityState as Record<string, unknown> | undefined}
      hitSlop={props.hitSlop as number | undefined}
      testID={(props.testID as string) || 'menu-item'}
    />
  );
};

