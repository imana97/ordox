import PropertyCheckbox from '../PropertyCheckbox';
import PropertyGroup from '../PropertyGroup';

interface DividerPropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const DividerProperties = ({ props, onPropChange }: DividerPropertiesProps) => {
  return (
    <PropertyGroup title="Divider">
      <PropertyCheckbox
        label="Left Inset"
        checked={props.leftInset || false}
        onChange={(checked) => onPropChange('leftInset', checked)}
      />
      <PropertyCheckbox
        label="Horizontal Inset"
        checked={props.horizontalInset || false}
        onChange={(checked) => onPropChange('horizontalInset', checked)}
      />
      <PropertyCheckbox
        label="Bold"
        checked={props.bold || false}
        onChange={(checked) => onPropChange('bold', checked)}
      />
    </PropertyGroup>
  );
};

export default DividerProperties;

