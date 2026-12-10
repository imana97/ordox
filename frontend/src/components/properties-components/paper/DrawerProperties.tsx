import PropertyInput from '../PropertyInput';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyIconPicker from '../PropertyIconPicker';
import PropertyGroup from '../PropertyGroup';
import { componentStore } from '../../../stores/ComponentStore';

interface DrawerPropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const DrawerProperties = ({ componentType, props, onPropChange }: DrawerPropertiesProps) => {
  if (componentType === 'Drawer.Section') {
    return (
      <PropertyGroup title="Drawer Section">
        <PropertyInput
          label="Title"
          type="text"
          value={props.title || ''}
          onChange={(value) => onPropChange('title', value)}
          placeholder="Section Title"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyInput
          label="Test ID"
          type="text"
          value={props.testID || ''}
          onChange={(value) => onPropChange('testID', value)}
          placeholder="drawer-section"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>
    );
  }

  if (componentType === 'Drawer.Item' || componentType === 'Drawer.CollapsedItem') {
    return (
      <PropertyGroup title={componentType}>
        <PropertyInput
          label="Label"
          type="text"
          value={props.label || ''}
          onChange={(value) => onPropChange('label', value)}
          placeholder="Drawer Item"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyIconPicker
          label="Icon"
          value={props.icon || ''}
          onChange={(value) => onPropChange('icon', value)}
          placeholder="menu"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyCheckbox
          label="Active"
          checked={typeof props.active === 'boolean' ? props.active : false}
          onChange={(value) => onPropChange('active', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          bindingValue={typeof props.active === 'string' && props.active.includes('{') ? props.active : undefined}
        />
        <PropertyInput
          label="Accessibility Label"
          type="text"
          value={props.accessibilityLabel || ''}
          onChange={(value) => onPropChange('accessibilityLabel', value)}
          placeholder="Drawer item"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>
    );
  }

  return null;
};

export default DrawerProperties;

