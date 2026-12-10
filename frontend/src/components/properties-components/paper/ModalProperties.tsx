import PropertyInput from '../PropertyInput';
import PropertyCheckbox from '../PropertyCheckbox';
import { componentStore } from '../../../stores/ComponentStore';

interface ModalPropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

// Helper to check if value is a binding string
const isBinding = (value: any): boolean => 
  typeof value === 'string' && value.includes('{') && value.includes('}');

// Helper to get boolean value from prop (handles both boolean and binding)
const getBooleanValue = (value: any, defaultValue: boolean): boolean => {
  if (isBinding(value)) return defaultValue; // When bound, show default in checkbox
  return value !== false && value !== 'false';
};

const ModalProperties = ({ props, onPropChange }: ModalPropertiesProps) => {
  return (
    <>
      <PropertyCheckbox
        label="Visible"
        checked={getBooleanValue(props.visible, false)}
        onChange={(value) => onPropChange('visible', value)}
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
        bindingValue={isBinding(props.visible) ? props.visible : undefined}
      />
      <PropertyCheckbox
        label="Dismissable"
        checked={getBooleanValue(props.dismissable, true)}
        onChange={(value) => onPropChange('dismissable', value)}
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
        bindingValue={isBinding(props.dismissable) ? props.dismissable : undefined}
      />
      <PropertyCheckbox
        label="Dismissable Back Button"
        checked={getBooleanValue(props.dismissableBackButton, true)}
        onChange={(value) => onPropChange('dismissableBackButton', value)}
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
        bindingValue={isBinding(props.dismissableBackButton) ? props.dismissableBackButton : undefined}
      />
      <PropertyInput
        label="Overlay Accessibility Label"
        type="text"
        value={props.overlayAccessibilityLabel || ''}
        onChange={(value) => onPropChange('overlayAccessibilityLabel', value)}
        placeholder="Close modal"
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
      />
      <PropertyInput
        label="Test ID"
        type="text"
        value={props.testID || ''}
        onChange={(value) => onPropChange('testID', value)}
        placeholder="modal"
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
      />
    </>
  );
};

export default ModalProperties;

