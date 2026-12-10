import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyGroup from '../PropertyGroup';
import PropertyIconPicker from '../PropertyIconPicker';
import { componentStore } from '../../../stores/ComponentStore';

interface AppbarPropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const AppbarProperties = ({ componentType, props, onPropChange }: AppbarPropertiesProps) => {
  if (componentType === 'Appbar') {
    return (
      <>
        <PropertyGroup title="Appbar">
          <PropertySelect
            label="Mode"
            value={props.mode || 'small'}
            onChange={(value) => onPropChange('mode', value)}
            options={[
              { value: 'small', label: 'Small' },
              { value: 'medium', label: 'Medium' },
              { value: 'large', label: 'Large' },
              { value: 'center-aligned', label: 'Center Aligned' },
            ]}
          />
          <PropertyCheckbox
            label="Dark"
            checked={props.dark || false}
            onChange={(checked) => onPropChange('dark', checked)}
          />
          <PropertyCheckbox
            label="Elevated"
            checked={props.elevated || false}
            onChange={(checked) => onPropChange('elevated', checked)}
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'Appbar.Header') {
    return (
      <>
        <PropertyGroup title="Appbar Header">
          <PropertySelect
            label="Mode"
            value={props.mode || 'small'}
            onChange={(value) => onPropChange('mode', value)}
            options={[
              { value: 'small', label: 'Small' },
              { value: 'medium', label: 'Medium' },
              { value: 'large', label: 'Large' },
              { value: 'center-aligned', label: 'Center Aligned' },
            ]}
          />
          <PropertyCheckbox
            label="Dark"
            checked={props.dark || false}
            onChange={(checked) => onPropChange('dark', checked)}
          />
          <PropertyCheckbox
            label="Elevated"
            checked={props.elevated || false}
            onChange={(checked) => onPropChange('elevated', checked)}
          />
          <PropertyInput
            label="Status Bar Height"
            type="number"
            value={props.statusBarHeight || ''}
            onChange={(value) => onPropChange('statusBarHeight', value ? parseInt(value) : undefined)}
            placeholder="Auto"
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'Appbar.Action') {
    return (
      <>
        <PropertyGroup title="Appbar Action">
          <PropertyIconPicker
            label="Icon"
            value={props.icon || 'dots-vertical'}
            onChange={(value) => onPropChange('icon', value)}
          />
          <PropertyInput
            label="Size"
            type="number"
            value={props.size || 24}
            onChange={(value) => onPropChange('size', parseInt(value))}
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
          <PropertyCheckbox
            label="Is Leading"
            checked={props.isLeading || false}
            onChange={(value) => onPropChange('isLeading', value)}
          />
          <PropertyInput
            label="Accessibility Label"
            type="text"
            value={props.accessibilityLabel || ''}
            onChange={(value) => onPropChange('accessibilityLabel', value)}
            placeholder="Action"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Colors">
          <PropertyColorPicker
            label="Icon Color"
            value={props.color || ''}
            onChange={(value) => onPropChange('color', value)}
            placeholder="#6200ee"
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

  if (componentType === 'Appbar.BackAction') {
    return (
      <>
        <PropertyGroup title="Appbar Back Action">
          <PropertyInput
            label="Size"
            type="number"
            value={props.size || 24}
            onChange={(value) => onPropChange('size', parseInt(value))}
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
          <PropertyInput
            label="Accessibility Label"
            type="text"
            value={props.accessibilityLabel || 'Back'}
            onChange={(value) => onPropChange('accessibilityLabel', value)}
            placeholder="Back"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Colors">
          <PropertyColorPicker
            label="Icon Color"
            value={props.color || ''}
            onChange={(value) => onPropChange('color', value)}
            placeholder="#6200ee"
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'Appbar.Content') {
    return (
      <>
        <PropertyGroup title="Appbar Content">
          <PropertyInput
            label="Title"
            type="text"
            value={props.title || 'Title'}
            onChange={(value) => onPropChange('title', value)}
            placeholder="Title"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Subtitle"
            type="text"
            value={props.subtitle || ''}
            onChange={(value) => onPropChange('subtitle', value)}
            placeholder="Subtitle (deprecated)"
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
          <PropertyInput
            label="Title Max Font Size Multiplier"
            type="number"
            value={props.titleMaxFontSizeMultiplier || ''}
            onChange={(value) => onPropChange('titleMaxFontSizeMultiplier', value ? parseFloat(value) : undefined)}
            placeholder="1.5"
          />
        </PropertyGroup>

        <PropertyGroup title="Colors">
          <PropertyColorPicker
            label="Color"
            value={props.color || ''}
            onChange={(value) => onPropChange('color', value)}
            placeholder="#000000"
          />
        </PropertyGroup>
      </>
    );
  }

  return null;
};

export default AppbarProperties;

