import PropertyInput from '../PropertyInput';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertySelect from '../PropertySelect';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyIconPicker from '../PropertyIconPicker';
import { componentStore } from '../../../stores/ComponentStore';

interface ButtonPropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const ButtonProperties = ({ props, onPropChange }: ButtonPropertiesProps) => {
  return (
    <>
      <PropertyInput
        label="Label Text"
        type="text"
        value={props.children || ''}
        onChange={(value) => onPropChange('children', value)}
        placeholder="Button"
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
      />
      <PropertySelect
        label="Mode"
        value={props.mode || 'text'}
        onChange={(value) => onPropChange('mode', value)}
        options={[
          { value: 'text', label: 'Text' },
          { value: 'outlined', label: 'Outlined' },
          { value: 'contained', label: 'Contained' },
          { value: 'elevated', label: 'Elevated' },
          { value: 'contained-tonal', label: 'Contained Tonal' },
        ]}
      />
      <PropertyIconPicker
        label="Icon"
        value={props.icon || ''}
        onChange={(value) => onPropChange('icon', value)}
        placeholder="Search icons..."
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
      />
      <PropertyColorPicker
        label="Button Color"
        value={props.buttonColor || ''}
        onChange={(value) => onPropChange('buttonColor', value)}
        placeholder="#2196f3, rgb(33, 150, 243), etc."
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
      />
      <PropertyColorPicker
        label="Text Color"
        value={props.textColor || ''}
        onChange={(value) => onPropChange('textColor', value)}
        placeholder="#ffffff, white, etc."
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
      />
      <PropertyCheckbox
        label="Loading"
        checked={typeof props.loading === 'boolean' ? props.loading : false}
        onChange={(value) => onPropChange('loading', value)}
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
        bindingValue={typeof props.loading === 'string' && props.loading.includes('{') ? props.loading : undefined}
      />
      <PropertyCheckbox
        label="Disabled"
        checked={typeof props.disabled === 'boolean' ? props.disabled : false}
        onChange={(value) => onPropChange('disabled', value)}
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
        bindingValue={typeof props.disabled === 'string' && props.disabled.includes('{') ? props.disabled : undefined}
      />
      <PropertyCheckbox
        label="Compact"
        checked={typeof props.compact === 'boolean' ? props.compact : false}
        onChange={(value) => onPropChange('compact', value)}
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
        bindingValue={typeof props.compact === 'string' && props.compact.includes('{') ? props.compact : undefined}
      />
      <PropertyCheckbox
        label="Uppercase"
        checked={typeof props.uppercase === 'boolean' ? props.uppercase : false}
        onChange={(value) => onPropChange('uppercase', value)}
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
        bindingValue={typeof props.uppercase === 'string' && props.uppercase.includes('{') ? props.uppercase : undefined}
      />
      <PropertyInput
        label="Accessibility Label"
        type="text"
        value={props.accessibilityLabel || ''}
        onChange={(value) => onPropChange('accessibilityLabel', value)}
        placeholder="Button"
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
      />
      <PropertyInput
        label="Test ID"
        type="text"
        value={props.testID || ''}
        onChange={(value) => onPropChange('testID', value)}
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
      />
    </>
  );
};

export default ButtonProperties;

