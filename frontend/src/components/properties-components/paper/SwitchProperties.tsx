import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import { componentStore } from '../../../stores/ComponentStore';

interface SwitchPropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const SwitchProperties = ({ props, onPropChange }: SwitchPropertiesProps) => {
  return (
    <>
      <PropertyCheckbox
        label="Value (On/Off)"
        checked={typeof props.value === 'boolean' ? props.value : false}
        onChange={(val) => onPropChange('value', val)}
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
        bindingValue={typeof props.value === 'string' && props.value.includes('{') ? props.value : undefined}
      />
      <PropertyCheckbox
        label="Disabled"
        checked={typeof props.disabled === 'boolean' ? props.disabled : false}
        onChange={(val) => onPropChange('disabled', val)}
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
        bindingValue={typeof props.disabled === 'string' && props.disabled.includes('{') ? props.disabled : undefined}
      />
      <PropertyColorPicker
        label="Color"
        value={props.color || ''}
        onChange={(value) => onPropChange('color', value || undefined)}
        placeholder="#6200ee"
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
      />
    </>
  );
};

export default SwitchProperties;

