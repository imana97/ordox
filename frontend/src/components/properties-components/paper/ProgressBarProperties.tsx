import PropertyInput from '../PropertyInput';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyGroup from '../PropertyGroup';
import { componentStore } from '../../../stores/ComponentStore';

interface ProgressBarPropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const ProgressBarProperties = ({ props, onPropChange }: ProgressBarPropertiesProps) => {
  return (
    <>
      <PropertyGroup title="Progress">
        <PropertyInput
          label="Progress (0-1)"
          type="text"
          value={props.progress !== undefined ? String(props.progress) : '0'}
          onChange={(value) => {
            // Store the raw value - it will be resolved at render time
            onPropChange('progress', value);
          }}
          placeholder="0.5 or {Store.progress}"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          numberOnly={true}
        />
        <PropertyCheckbox
          label="Indeterminate"
          checked={typeof props.indeterminate === 'boolean' ? props.indeterminate : false}
          onChange={(value) => onPropChange('indeterminate', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          bindingValue={typeof props.indeterminate === 'string' && props.indeterminate.includes('{') ? props.indeterminate : undefined}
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

      <PropertyGroup title="Appearance">
        <PropertyColorPicker
          label="Color"
          value={props.color || ''}
          onChange={(value) => onPropChange('color', value)}
          placeholder="#6200ee"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>
    </>
  );
};

export default ProgressBarProperties;

