import PropertyInput from '../PropertyInput';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyGroup from '../PropertyGroup';
import PropertyIconPicker from '../PropertyIconPicker';
import PropertySelect from '../PropertySelect';
import { componentStore } from '../../../stores/ComponentStore';

interface SnackbarPropertiesProps {
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const SnackbarProperties = ({ props, onPropChange }: SnackbarPropertiesProps) => {
  return (
    <>
      <PropertyGroup title="Snackbar">
        <PropertyInput
          label="Message"
          type="text"
          value={props.children || ''}
          onChange={(value) => onPropChange('children', value)}
          placeholder="Snackbar message"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyCheckbox
          label="Visible"
          checked={typeof props.visible === 'boolean' ? props.visible : true}
          onChange={(value) => onPropChange('visible', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          bindingValue={typeof props.visible === 'string' && props.visible.includes('{') ? props.visible : undefined}
        />
        <PropertyInput
          label="Duration (ms)"
          type="number"
          value={String(props.duration || 7000)}
          onChange={(value) => onPropChange('duration', parseInt(value))}
          placeholder="7000"
        />
      </PropertyGroup>

      <PropertyGroup title="Action Button">
        <PropertyInput
          label="Action Label"
          type="text"
          value={props.action?.label || ''}
          onChange={(value) => {
            const newAction = { ...(props.action || {}), label: value };
            onPropChange('action', value ? newAction : undefined);
          }}
          placeholder="Undo"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>

      <PropertyGroup title="Icon">
        <PropertyIconPicker
          label="Icon"
          value={props.icon || ''}
          onChange={(value) => onPropChange('icon', value)}
          placeholder="Search icons..."
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyInput
          label="Icon Accessibility Label"
          type="text"
          value={props.iconAccessibilityLabel || ''}
          onChange={(value) => onPropChange('iconAccessibilityLabel', value)}
          placeholder="Close icon"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>

      <PropertyGroup title="Styling">
        <PropertySelect
          label="Elevation"
          value={String(props.elevation !== undefined ? props.elevation : 2)}
          onChange={(value) => onPropChange('elevation', Number(value))}
          options={[
            { value: '0', label: '0' },
            { value: '1', label: '1' },
            { value: '2', label: '2' },
            { value: '3', label: '3' },
            { value: '4', label: '4' },
            { value: '5', label: '5' },
          ]}
        />
        <PropertyColorPicker
          label="Ripple Color"
          value={props.rippleColor || ''}
          onChange={(value) => onPropChange('rippleColor', value)}
          placeholder="rgba(0, 0, 0, 0.32)"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>

      <PropertyGroup title="Positioning (Wrapper Style)">
        <div className="text-xs text-base-content/70 mb-2">
          Tip: Use absolute positioning to place at bottom
        </div>
        <PropertyInput
          label="Position Bottom (px)"
          type="number"
          value={String(props.wrapperStyle?.bottom || 0)}
          onChange={(value) => {
            const newStyle = { ...(props.wrapperStyle || {}), position: 'absolute', bottom: parseInt(value), left: 0, right: 0 };
            onPropChange('wrapperStyle', newStyle);
          }}
          placeholder="0"
        />
      </PropertyGroup>
    </>
  );
};

export default SnackbarProperties;

