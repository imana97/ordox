import PropertySelect from '../PropertySelect';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyGroup from '../PropertyGroup';
import { componentStore } from '../../../stores/ComponentStore';

interface ActivityIndicatorPropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const ActivityIndicatorProperties = ({ props, onPropChange }: ActivityIndicatorPropertiesProps) => {
  return (
    <>
      <PropertyGroup title="Indicator">
        <PropertyCheckbox
          label="Animating"
          checked={typeof props.animating === 'boolean' ? props.animating : true}
          onChange={(value) => onPropChange('animating', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          bindingValue={typeof props.animating === 'string' && props.animating.includes('{') ? props.animating : undefined}
        />
        <PropertyCheckbox
          label="Hides When Stopped"
          checked={typeof props.hidesWhenStopped === 'boolean' ? props.hidesWhenStopped : true}
          onChange={(value) => onPropChange('hidesWhenStopped', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          bindingValue={typeof props.hidesWhenStopped === 'string' && props.hidesWhenStopped.includes('{') ? props.hidesWhenStopped : undefined}
        />
        <PropertySelect
          label="Size"
          value={props.size || 'small'}
          onChange={(value) => onPropChange('size', value)}
          options={[
            { value: 'small', label: 'Small' },
            { value: 'large', label: 'Large' },
          ]}
        />
      </PropertyGroup>

      <PropertyGroup title="Colors">
        <PropertyColorPicker
          label="Color"
          value={props.color || ''}
          onChange={(value) => onPropChange('color', value || undefined)}
          placeholder="#6200ee"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>
    </>
  );
};

export default ActivityIndicatorProperties;

