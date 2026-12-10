import { Dialog } from 'react-native-paper';

interface DialogProps {
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
}

export const renderDialog = ({ props, childrenElements }: DialogProps) => {
  return (
    <Dialog
      visible={props.visible}
      onDismiss={props.onDismiss}
      dismissable={props.dismissable}
      dismissableBackButton={props.dismissableBackButton}
      style={props.style}
      theme={props.theme}
      testID={props.testID}
    >
      {childrenElements}
    </Dialog>
  );
};

export const renderDialogContent = ({ props, childrenElements }: DialogProps) => {
  return (
    <Dialog.Content style={props.style}>
      {childrenElements}
    </Dialog.Content>
  );
};

export const renderDialogActions = ({ props, childrenElements }: DialogProps) => {
  return (
    <Dialog.Actions style={props.style}>
      {childrenElements}
    </Dialog.Actions>
  );
};

export const renderDialogTitle = ({ props, childrenElements }: DialogProps) => {
  return (
    <Dialog.Title style={props.style}>
      {childrenElements}
    </Dialog.Title>
  );
};

export const renderDialogScrollArea = ({ props, childrenElements }: DialogProps) => {
  return (
    <Dialog.ScrollArea style={props.style}>
      {childrenElements}
    </Dialog.ScrollArea>
  );
};

export const renderDialogIcon = ({ props }: DialogProps) => {
  return (
    <Dialog.Icon 
      icon={props.icon || 'alert'} 
      size={props.size}
      color={props.color}
    />
  );
};
