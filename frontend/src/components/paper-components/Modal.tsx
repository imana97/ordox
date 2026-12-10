import { Modal } from 'react-native-paper';

interface ModalProps {
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
  storeContext?: Record<string, any>; // For evaluating bindings in preview
}

// Helper to resolve prop that can be boolean, string binding, or undefined
const resolveBooleanProp = (value: any, defaultValue: boolean, context?: Record<string, any>): boolean => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    // Check for binding like "{Store.property}"
    const bindingMatch = value.match(/^\{(.+)\}$/);
    if (bindingMatch && context) {
      // Try to resolve binding from context
      const path = bindingMatch[1];
      const parts = path.split('.');
      let result: any = context;
      for (const part of parts) {
        result = result?.[part];
        if (result === undefined) break;
      }
      if (typeof result === 'boolean') return result;
    }
    // Handle string "true"/"false"
    if (value.toLowerCase() === 'true') return true;
    if (value.toLowerCase() === 'false') return false;
  }
  return defaultValue;
};

export const renderModal = ({ props, childrenElements, storeContext }: ModalProps) => {
  const visible = resolveBooleanProp(props.visible, false, storeContext);
  const dismissable = resolveBooleanProp(props.dismissable, true, storeContext);
  const dismissableBackButton = resolveBooleanProp(props.dismissableBackButton, dismissable, storeContext);

  return (
    <Modal
      dismissable={dismissable}
      dismissableBackButton={dismissableBackButton}
      onDismiss={props.onDismiss || (() => {})}
      overlayAccessibilityLabel={props.overlayAccessibilityLabel || 'Close modal'}
      visible={visible}
      contentContainerStyle={props.contentContainerStyle}
      style={props.style}
      testID={props.testID || 'modal'}
    >
      {childrenElements}
    </Modal>
  );
};
