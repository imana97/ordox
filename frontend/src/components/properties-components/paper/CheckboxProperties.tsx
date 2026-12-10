import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyGroup from '../PropertyGroup';
import { componentStore } from '../../../stores/ComponentStore';

interface CheckboxPropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const CheckboxProperties = ({ componentType, props, onPropChange }: CheckboxPropertiesProps) => {
  if (componentType === 'Checkbox' || componentType === 'Checkbox.Android') {
    return (
      <>
        <PropertyGroup title={componentType}>
          <PropertySelect
            label="Status"
            value={props.status || 'unchecked'}
            onChange={(value) => onPropChange('status', value)}
            options={[
              { value: 'checked', label: 'Checked' },
              { value: 'unchecked', label: 'Unchecked' },
              { value: 'indeterminate', label: 'Indeterminate' },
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
          />
          <PropertyColorPicker
            label="Unchecked Color"
            value={props.uncheckedColor || ''}
            onChange={(value) => onPropChange('uncheckedColor', value)}
            placeholder="#757575, rgb(117, 117, 117), etc."
          />
        </PropertyGroup>

        <PropertyGroup title="Testing">
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
            placeholder="checkbox-test-id"
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'Checkbox.IOS') {
    return (
      <>
        <PropertyGroup title="Checkbox.IOS">
          <PropertySelect
            label="Status"
            value={props.status || 'unchecked'}
            onChange={(value) => onPropChange('status', value)}
            options={[
              { value: 'checked', label: 'Checked' },
              { value: 'unchecked', label: 'Unchecked' },
              { value: 'indeterminate', label: 'Indeterminate' },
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
          />
        </PropertyGroup>

        <PropertyGroup title="Testing">
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
            placeholder="checkbox-test-id"
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'Checkbox.Item') {
    return (
      <>
        <PropertyGroup title="Checkbox Item">
          <PropertyInput
            label="Label"
            type="text"
            value={props.label || ''}
            onChange={(value) => onPropChange('label', value)}
            placeholder="Checkbox label"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertySelect
            label="Status"
            value={props.status || 'unchecked'}
            onChange={(value) => onPropChange('status', value)}
            options={[
              { value: 'checked', label: 'Checked' },
              { value: 'unchecked', label: 'Unchecked' },
              { value: 'indeterminate', label: 'Indeterminate' },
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

        <PropertyGroup title="Layout">
          <PropertySelect
            label="Position"
            value={props.position || 'trailing'}
            onChange={(value) => onPropChange('position', value)}
            options={[
              { value: 'leading', label: 'Leading' },
              { value: 'trailing', label: 'Trailing' },
            ]}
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
          />
        </PropertyGroup>

        <PropertyGroup title="Colors">
          <PropertyColorPicker
            label="Color"
            value={props.color || ''}
            onChange={(value) => onPropChange('color', value)}
            placeholder="#6200ee"
          />
          <PropertyColorPicker
            label="Unchecked Color"
            value={props.uncheckedColor || ''}
            onChange={(value) => onPropChange('uncheckedColor', value)}
            placeholder="#757575, rgb(117, 117, 117), etc."
          />
          <PropertyColorPicker
            label="Ripple Color"
            value={props.rippleColor || ''}
            onChange={(value) => onPropChange('rippleColor', value)}
            placeholder="rgba(0, 0, 0, 0.12)"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Accessibility">
          <PropertyInput
            label="Accessibility Label"
            type="text"
            value={props.accessibilityLabel || ''}
            onChange={(value) => onPropChange('accessibilityLabel', value)}
            placeholder="Checkbox label"
          />
        </PropertyGroup>

        <PropertyGroup title="Testing">
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
            placeholder="checkbox-item-test-id"
          />
        </PropertyGroup>
      </>
    );
  }

  return null;
};

export default CheckboxProperties;

