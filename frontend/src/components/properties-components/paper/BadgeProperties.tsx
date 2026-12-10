import PropertyInput from '../PropertyInput';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyGroup from '../PropertyGroup';
import { componentStore } from '../../../stores/ComponentStore';

interface BadgePropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const BadgeProperties = ({ props, onPropChange }: BadgePropertiesProps) => {
  return (
    <PropertyGroup title="Badge">
      <PropertyInput
        label="Content"
        type="text"
        value={props.children || ''}
        onChange={(value) => onPropChange('children', value)}
        placeholder="5"
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
      />
      <PropertyInput
        label="Size"
        type="number"
        value={props.size?.toString() || '20'}
        onChange={(value) => onPropChange('size', parseInt(value) || 20)}
        placeholder="20"
      />
      <PropertyCheckbox
        label="Visible"
        checked={typeof props.visible === 'boolean' ? props.visible : true}
        onChange={(value) => onPropChange('visible', value)}
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
        bindingValue={typeof props.visible === 'string' && props.visible.includes('{') ? props.visible : undefined}
      />
    </PropertyGroup>
  );
};

export default BadgeProperties;

