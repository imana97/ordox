import PropertyInput from '../PropertyInput';
import PropertyGroup from '../PropertyGroup';
import PropertyIconPicker from '../PropertyIconPicker';
import PropertyColorPicker from '../PropertyColorPicker';
import { componentStore } from '../../../stores/ComponentStore';

interface AvatarPropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const AvatarProperties = ({ componentType, props, onPropChange }: AvatarPropertiesProps) => {
  if (componentType === 'Avatar.Icon') {
    return (
      <>
        <PropertyGroup title="Avatar Icon">
          <PropertyIconPicker
            label="Icon"
            value={props.icon || ''}
            onChange={(value) => onPropChange('icon', value)}
            placeholder="Search icons..."
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Size"
            type="number"
            value={props.size || 64}
            onChange={(value) => onPropChange('size', Number(value))}
            placeholder="64"
          />
          <PropertyColorPicker
            label="Color"
            value={props.color || ''}
            onChange={(value) => onPropChange('color', value)}
            placeholder="#fff, rgb(255, 255, 255), etc."
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'Avatar.Image') {
    return (
      <>
        <PropertyGroup title="Avatar Image">
          <PropertyInput
            label="Image URL"
            type="text"
            value={props.source?.uri || ''}
            onChange={(value) => onPropChange('source', { uri: value })}
            placeholder="https://example.com/avatar.jpg"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Size"
            type="number"
            value={props.size || 64}
            onChange={(value) => onPropChange('size', Number(value))}
            placeholder="64"
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'Avatar.Text') {
    return (
      <>
        <PropertyGroup title="Avatar Text">
          <PropertyInput
            label="Label"
            type="text"
            value={props.label || ''}
            onChange={(value) => onPropChange('label', value)}
            placeholder="AB"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Size"
            type="number"
            value={props.size || 64}
            onChange={(value) => onPropChange('size', Number(value))}
            placeholder="64"
          />
          <PropertyColorPicker
            label="Color"
            value={props.color || ''}
            onChange={(value) => onPropChange('color', value)}
            placeholder="#fff, rgb(255, 255, 255), etc."
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>
      </>
    );
  }

  return null;
};

export default AvatarProperties;
