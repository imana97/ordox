import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyGroup from '../PropertyGroup';
import { componentStore } from '../../../stores/ComponentStore';

interface RadioButtonPropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const RadioButtonProperties = ({ componentType, props, onPropChange }: RadioButtonPropertiesProps) => {
  if (componentType === 'RadioButton.Group') {
    return (
      <PropertyGroup title="Radio Button Group">
        <PropertyInput
          label="Selected Value"
          type="text"
          value={props.value || ''}
          onChange={(value) => onPropChange('value', value)}
          placeholder="option1"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>
    );
  }

  if (componentType === 'RadioButton' || componentType === 'RadioButton.Android') {
    return (
      <>
        <PropertyGroup title={componentType}>
          <PropertyInput
            label="Value"
            type="text"
            value={props.value || ''}
            onChange={(value) => onPropChange('value', value)}
            placeholder="option"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertySelect
            label="Status"
            value={props.status || ''}
            onChange={(value) => onPropChange('status', value)}
            options={[
              { value: '', label: 'Auto' },
              { value: 'checked', label: 'Checked' },
              { value: 'unchecked', label: 'Unchecked' },
            ]}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyCheckbox
            label="Disabled"
            checked={typeof props.disabled === 'boolean' ? props.disabled : false}
            onChange={(value) => onPropChange('disabled', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.disabled === 'string' && props.disabled.includes('{') ? props.disabled : undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Colors">
          <PropertyColorPicker
            label="Color"
            value={props.color || ''}
            onChange={(value) => onPropChange('color', value)}
            placeholder="#6200ee"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyColorPicker
            label="Unchecked Color"
            value={props.uncheckedColor || ''}
            onChange={(value) => onPropChange('uncheckedColor', value)}
            placeholder="#757575, rgb(117, 117, 117), etc."
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'RadioButton.IOS') {
    return (
      <>
        <PropertyGroup title="RadioButton.IOS">
          <PropertyInput
            label="Value"
            type="text"
            value={props.value || ''}
            onChange={(value) => onPropChange('value', value)}
            placeholder="option"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertySelect
            label="Status"
            value={props.status || ''}
            onChange={(value) => onPropChange('status', value)}
            options={[
              { value: '', label: 'Auto' },
              { value: 'checked', label: 'Checked' },
              { value: 'unchecked', label: 'Unchecked' },
            ]}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyCheckbox
            label="Disabled"
            checked={typeof props.disabled === 'boolean' ? props.disabled : false}
            onChange={(value) => onPropChange('disabled', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.disabled === 'string' && props.disabled.includes('{') ? props.disabled : undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Color">
          <PropertyColorPicker
            label="Color"
            value={props.color || ''}
            onChange={(value) => onPropChange('color', value)}
            placeholder="#6200ee"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'RadioButton.Item') {
    return (
      <>
        <PropertyGroup title="Radio Button Item">
          <PropertyInput
            label="Value"
            type="text"
            value={props.value || ''}
            onChange={(value) => onPropChange('value', value)}
            placeholder="option1"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Label"
            type="text"
            value={props.label || ''}
            onChange={(value) => onPropChange('label', value)}
            placeholder="Radio Option"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertySelect
            label="Position"
            value={props.position || 'trailing'}
            onChange={(value) => onPropChange('position', value)}
            options={[
              { value: 'leading', label: 'Leading' },
              { value: 'trailing', label: 'Trailing' },
            ]}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertySelect
            label="Mode"
            value={props.mode || ''}
            onChange={(value) => onPropChange('mode', value)}
            options={[
              { value: '', label: 'Auto' },
              { value: 'android', label: 'Android' },
              { value: 'ios', label: 'iOS' },
            ]}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyCheckbox
            label="Disabled"
            checked={typeof props.disabled === 'boolean' ? props.disabled : false}
            onChange={(value) => onPropChange('disabled', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.disabled === 'string' && props.disabled.includes('{') ? props.disabled : undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Colors">
          <PropertyColorPicker
            label="Color"
            value={props.color || ''}
            onChange={(value) => onPropChange('color', value)}
            placeholder="#6200ee"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyColorPicker
            label="Unchecked Color"
            value={props.uncheckedColor || ''}
            onChange={(value) => onPropChange('uncheckedColor', value)}
            placeholder="#757575, rgb(117, 117, 117), etc."
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>
      </>
    );
  }

  return null;
};

export default RadioButtonProperties;

