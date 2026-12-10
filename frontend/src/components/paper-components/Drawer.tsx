import { Drawer } from 'react-native-paper';

interface DrawerProps {
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
}

export const renderDrawerSection = ({ props, childrenElements }: DrawerProps) => {
  return (
    <Drawer.Section
      title={props.title || ''}
      style={props.style}
      testID={props.testID}
    >
      {childrenElements}
    </Drawer.Section>
  );
};

export const renderDrawerItem = ({ props }: DrawerProps) => {
  return (
    <Drawer.Item
      label={props.label || 'Drawer Item'}
      active={props.active}
      onPress={props.onPress || (() => {})}
      accessibilityLabel={props.accessibilityLabel}
      style={props.style}
    />
  );
};

export const renderDrawerCollapsedItem = ({ props }: DrawerProps) => {
  return (
    <Drawer.CollapsedItem
      label={props.label || 'Item'}
      active={props.active}
      onPress={props.onPress || (() => {})}
      accessibilityLabel={props.accessibilityLabel}
      style={props.style}
    />
  );
};

