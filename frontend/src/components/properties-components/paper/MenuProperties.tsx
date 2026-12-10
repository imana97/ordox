import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyGroup from '../PropertyGroup';
import PropertyIconPicker from '../PropertyIconPicker';
import { componentStore } from '../../../stores/ComponentStore';

interface MenuPropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const MenuProperties = ({ componentType, props, onPropChange }: MenuPropertiesProps) => {
  if (componentType === 'Menu') {
    return (
      <>
        <PropertyGroup title="Menu">
          <PropertyCheckbox
            label="Visible"
            checked={typeof props.visible === 'boolean' ? props.visible : true}
            onChange={(value) => onPropChange('visible', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.visible === 'string' && props.visible.includes('{') ? props.visible : undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Position">
          <PropertyInput
            label="Anchor X"
            type="number"
            value={props.anchorX?.toString() || '100'}
            onChange={(value) => onPropChange('anchorX', parseInt(value) || 100)}
            placeholder="100"
          />
          <PropertyInput
            label="Anchor Y"
            type="number"
            value={props.anchorY?.toString() || '100'}
            onChange={(value) => onPropChange('anchorY', parseInt(value) || 100)}
            placeholder="100"
          />
          <PropertySelect
            label="Anchor Position"
            value={props.anchorPosition || ''}
            onChange={(value) => onPropChange('anchorPosition', value || undefined)}
            options={[
              { value: '', label: 'Auto' },
              { value: 'top', label: 'Top' },
              { value: 'bottom', label: 'Bottom' },
            ]}
          />
        </PropertyGroup>

        <PropertyGroup title="Appearance">
          <PropertySelect
            label="Mode"
            value={props.mode || 'elevated'}
            onChange={(value) => onPropChange('mode', value)}
            options={[
              { value: 'elevated', label: 'Elevated' },
              { value: 'flat', label: 'Flat' },
            ]}
          />
          <PropertyInput
            label="Elevation"
            type="number"
            value={props.elevation?.toString() || '2'}
            onChange={(value) => onPropChange('elevation', parseInt(value) || 2)}
            placeholder="0-5"
          />
        </PropertyGroup>

        <PropertyGroup title="Accessibility">
          <PropertyInput
            label="Overlay Label"
            type="text"
            value={props.overlayAccessibilityLabel || ''}
            onChange={(value) => onPropChange('overlayAccessibilityLabel', value)}
            placeholder="Close menu"
          />
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
            placeholder="menu"
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'Menu.Item') {
    return (
      <>
        <PropertyGroup title="Menu Item">
          <PropertyInput
            label="Title"
            type="text"
            value={props.title || ''}
            onChange={(value) => onPropChange('title', value)}
            placeholder="Menu Item"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyIconPicker
            label="Leading Icon"
            value={props.leadingIcon || ''}
            onChange={(value) => onPropChange('leadingIcon', value || undefined)}
            placeholder="None"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyIconPicker
            label="Trailing Icon"
            value={props.trailingIcon || ''}
            onChange={(value) => onPropChange('trailingIcon', value || undefined)}
            placeholder="None"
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
          <PropertyCheckbox
            label="Dense"
            checked={typeof props.dense === 'boolean' ? props.dense : false}
            onChange={(value) => onPropChange('dense', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.dense === 'string' && props.dense.includes('{') ? props.dense : undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Typography">
          <PropertyInput
            label="Max Font Size Multiplier"
            type="number"
            value={props.titleMaxFontSizeMultiplier?.toString() || ''}
            onChange={(value) => onPropChange('titleMaxFontSizeMultiplier', value ? parseFloat(value) : undefined)}
            placeholder="1.5"
          />
        </PropertyGroup>

        <PropertyGroup title="Accessibility">
          <PropertyInput
            label="Accessibility Label"
            type="text"
            value={props.accessibilityLabel || ''}
            onChange={(value) => onPropChange('accessibilityLabel', value)}
            placeholder="Auto"
          />
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
            placeholder="menu-item"
          />
        </PropertyGroup>
      </>
    );
  }

  return null;
};

export default MenuProperties;

