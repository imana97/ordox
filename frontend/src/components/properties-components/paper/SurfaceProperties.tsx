import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyGroup from '../PropertyGroup';

interface SurfacePropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const SurfaceProperties = ({ props, onPropChange }: SurfacePropertiesProps) => {
  return (
    <PropertyGroup title="Surface">
      <PropertyInput
        label="Elevation"
        type="number"
        value={props.elevation !== undefined ? props.elevation : 1}
        onChange={(value) => onPropChange('elevation', parseInt(value) || 0)}
        placeholder="0-5"
      />
      <PropertySelect
        label="Mode"
        value={props.mode || 'elevated'}
        onChange={(value) => onPropChange('mode', value)}
        options={[
          { value: 'flat', label: 'Flat' },
          { value: 'elevated', label: 'Elevated' },
        ]}
      />
      <PropertyInput
        label="Test ID"
        type="text"
        value={props.testID || ''}
        onChange={(value) => onPropChange('testID', value)}
        placeholder="surface"
      />
    </PropertyGroup>
  );
};

export default SurfaceProperties;

