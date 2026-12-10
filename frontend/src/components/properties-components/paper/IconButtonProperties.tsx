import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyIconPicker from '../PropertyIconPicker';
import PropertyGroup from '../PropertyGroup';
import { componentStore } from '../../../stores/ComponentStore';

interface IconButtonPropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const IconButtonProperties = ({ props, onPropChange }: IconButtonPropertiesProps) => {
  return (
    <>
      <PropertyGroup title="Icon Button">
        <PropertyIconPicker
          label="Icon"
          value={props.icon || 'plus'}
          onChange={(value) => onPropChange('icon', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertySelect
          label="Mode"
          value={props.mode || ''}
          onChange={(value) => onPropChange('mode', value || undefined)}
          options={[
            { value: '', label: 'Default' },
            { value: 'outlined', label: 'Outlined' },
            { value: 'contained', label: 'Contained' },
            { value: 'contained-tonal', label: 'Contained Tonal' },
          ]}
        />
        <PropertyInput
          label="Size"
          type="number"
          value={props.size?.toString() || '24'}
          onChange={(value) => onPropChange('size', parseInt(value) || 24)}
          placeholder="24"
        />
        <PropertyCheckbox
          label="Selected"
          checked={typeof props.selected === 'boolean' ? props.selected : false}
          onChange={(value) => onPropChange('selected', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          bindingValue={typeof props.selected === 'string' && props.selected.includes('{') ? props.selected : undefined}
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
          label="Animated"
          checked={typeof props.animated === 'boolean' ? props.animated : false}
          onChange={(value) => onPropChange('animated', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          bindingValue={typeof props.animated === 'string' && props.animated.includes('{') ? props.animated : undefined}
        />
        <PropertyCheckbox
          label="Loading"
          checked={typeof props.loading === 'boolean' ? props.loading : false}
          onChange={(value) => onPropChange('loading', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          bindingValue={typeof props.loading === 'string' && props.loading.includes('{') ? props.loading : undefined}
        />
      </PropertyGroup>

      <PropertyGroup title="Colors">
        <PropertyColorPicker
          label="Icon Color"
          value={props.iconColor || ''}
          onChange={(value) => onPropChange('iconColor', value || undefined)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyColorPicker
          label="Container Color"
          value={props.containerColor || ''}
          onChange={(value) => onPropChange('containerColor', value || undefined)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyColorPicker
          label="Ripple Color"
          value={props.rippleColor || ''}
          onChange={(value) => onPropChange('rippleColor', value || undefined)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>

      <PropertyGroup title="Accessibility">
        <PropertyInput
          label="Accessibility Label"
          type="text"
          value={props.accessibilityLabel || ''}
          onChange={(value) => onPropChange('accessibilityLabel', value || undefined)}
          placeholder="Button description"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyInput
          label="Test ID"
          type="text"
          value={props.testID || ''}
          onChange={(value) => onPropChange('testID', value || undefined)}
          placeholder="icon-button"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>
    </>
  );
};

export default IconButtonProperties;

