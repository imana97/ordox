import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyGroup from '../PropertyGroup';
import PropertyIconPicker from '../PropertyIconPicker';
import { componentStore } from '../../../stores/ComponentStore';

interface ToggleButtonPropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const ToggleButtonProperties = ({ componentType, props, onPropChange }: ToggleButtonPropertiesProps) => {
  if (componentType === 'ToggleButton') {
    return (
      <>
        <PropertyGroup title="Toggle Button">
          <PropertyIconPicker
            label="Icon"
            value={props.icon || ''}
            onChange={(value) => onPropChange('icon', value)}
            placeholder="Search icons..."
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Value"
            type="text"
            value={props.value || ''}
            onChange={(value) => onPropChange('value', value)}
            placeholder="button-value"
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
          <PropertyInput
            label="Size"
            type="number"
            value={props.size || ''}
            onChange={(value) => onPropChange('size', value ? Number(value) : undefined)}
            placeholder="24"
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
            label="Icon Color"
            value={props.iconColor || ''}
            onChange={(value) => onPropChange('iconColor', value)}
            placeholder="rgb(98, 0, 238)"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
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
      </>
    );
  }

  if (componentType === 'ToggleButton.Group') {
    return (
      <PropertyGroup title="Toggle Button Group">
        <PropertyInput
          label="Selected Value"
          type="text"
          value={props.value || ''}
          onChange={(value) => onPropChange('value', value)}
          placeholder="button1"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>
    );
  }

  if (componentType === 'ToggleButton.Row') {
    return (
      <PropertyGroup title="Toggle Button Row">
        <p className="text-sm text-base-content/60">
          Container for displaying toggle buttons in a row. Add ToggleButton components as children.
        </p>
      </PropertyGroup>
    );
  }

  return null;
};

export default ToggleButtonProperties;

