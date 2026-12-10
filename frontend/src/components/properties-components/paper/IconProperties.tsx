import PropertyInput from '../PropertyInput';
import PropertyIconPicker from '../PropertyIconPicker';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyGroup from '../PropertyGroup';
import { componentStore } from '../../../stores/ComponentStore';

interface IconPropertiesProps {
  props: Record<string, unknown>;
  onPropChange: (key: string, value: unknown) => void;
}

const IconProperties = ({ props, onPropChange }: IconPropertiesProps) => {
  return (
    <>
      <PropertyGroup title="Icon">
        <PropertyIconPicker
          label="Icon Source"
          value={(props.source as string) || 'star'}
          onChange={(value) => onPropChange('source', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyInput
          label="Size"
          type="number"
          value={(props.size as number) || 24}
          onChange={(value) => onPropChange('size', parseInt(value))}
          placeholder="24"
        />
        <PropertyColorPicker
          label="Color"
          value={(props.color as string) || ''}
          onChange={(value) => onPropChange('color', value)}
          placeholder="#6200ee"
        />
        <PropertyCheckbox
          label="Allow Font Scaling"
          checked={(props.allowFontScaling as boolean) || false}
          onChange={(checked) => onPropChange('allowFontScaling', checked)}
        />
        <PropertyInput
          label="Test ID"
          type="text"
          value={(props.testID as string) || ''}
          onChange={(value) => onPropChange('testID', value)}
          placeholder="test-id"
        />
      </PropertyGroup>
    </>
  );
};

export default IconProperties;

