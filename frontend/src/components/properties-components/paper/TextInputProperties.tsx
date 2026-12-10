import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyGroup from '../PropertyGroup';
import PropertyIconPicker from '../PropertyIconPicker';
import { componentStore } from '../../../stores/ComponentStore';

interface TextInputPropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const TextInputProperties = ({ componentType, props, onPropChange }: TextInputPropertiesProps) => {
  if (componentType === 'TextInput') {
    return (
      <>
        <PropertyGroup title="Basic">
          <PropertySelect
            label="Mode"
            value={props.mode || 'flat'}
            onChange={(value) => onPropChange('mode', value)}
            options={[
              { value: 'flat', label: 'Flat' },
              { value: 'outlined', label: 'Outlined' },
            ]}
          />
          <PropertyInput
            label="Label"
            type="text"
            value={props.label || ''}
            onChange={(value) => onPropChange('label', value)}
            placeholder="Field Label"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Placeholder"
            type="text"
            value={props.placeholder || ''}
            onChange={(value) => onPropChange('placeholder', value)}
            placeholder="Placeholder text"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Value"
            type="text"
            value={props.value || ''}
            onChange={(value) => onPropChange('value', value)}
            placeholder="Input value"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="State">
          <PropertyCheckbox
            label="Disabled"
            checked={typeof props.disabled === 'boolean' ? props.disabled : false}
            onChange={(value) => onPropChange('disabled', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.disabled === 'string' && props.disabled.includes('{') ? props.disabled : undefined}
          />
          <PropertyCheckbox
            label="Error"
            checked={typeof props.error === 'boolean' ? props.error : false}
            onChange={(value) => onPropChange('error', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.error === 'string' && props.error.includes('{') ? props.error : undefined}
          />
          <PropertyCheckbox
            label="Editable"
            checked={typeof props.editable === 'boolean' ? props.editable : true}
            onChange={(value) => onPropChange('editable', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.editable === 'string' && props.editable.includes('{') ? props.editable : undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Layout">
          <PropertyCheckbox
            label="Dense"
            checked={typeof props.dense === 'boolean' ? props.dense : false}
            onChange={(value) => onPropChange('dense', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.dense === 'string' && props.dense.includes('{') ? props.dense : undefined}
          />
          <PropertyCheckbox
            label="Multiline"
            checked={typeof props.multiline === 'boolean' ? props.multiline : false}
            onChange={(value) => onPropChange('multiline', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.multiline === 'string' && props.multiline.includes('{') ? props.multiline : undefined}
          />
          {props.multiline && (
            <PropertyInput
              label="Number of Lines"
              type="number"
              value={props.numberOfLines || ''}
              onChange={(value) => onPropChange('numberOfLines', value ? parseInt(value) : undefined)}
              placeholder="Auto"
            />
          )}
        </PropertyGroup>

        <PropertyGroup title="Colors">
          <PropertyColorPicker
            label="Text Color"
            value={props.textColor || ''}
            onChange={(value) => onPropChange('textColor', value)}
            placeholder="#000000"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyColorPicker
            label="Selection Color"
            value={props.selectionColor || ''}
            onChange={(value) => onPropChange('selectionColor', value)}
            placeholder="#6200ee"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyColorPicker
            label="Cursor Color (Android)"
            value={props.cursorColor || ''}
            onChange={(value) => onPropChange('cursorColor', value)}
            placeholder="#6200ee"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>

        {props.mode === 'flat' && (
          <PropertyGroup title="Underline Colors">
            <PropertyColorPicker
              label="Underline Color"
              value={props.underlineColor || ''}
              onChange={(value) => onPropChange('underlineColor', value)}
              placeholder="Default"
              showBindButton={true}
              componentId={componentStore.selectedComponentId || undefined}
            />
            <PropertyColorPicker
              label="Active Underline Color"
              value={props.activeUnderlineColor || ''}
              onChange={(value) => onPropChange('activeUnderlineColor', value)}
              placeholder="Primary color"
              showBindButton={true}
              componentId={componentStore.selectedComponentId || undefined}
            />
          </PropertyGroup>
        )}

        {props.mode === 'outlined' && (
          <PropertyGroup title="Outline Colors">
            <PropertyColorPicker
              label="Outline Color"
              value={props.outlineColor || ''}
              onChange={(value) => onPropChange('outlineColor', value)}
              placeholder="Default"
              showBindButton={true}
              componentId={componentStore.selectedComponentId || undefined}
            />
            <PropertyColorPicker
              label="Active Outline Color"
              value={props.activeOutlineColor || ''}
              onChange={(value) => onPropChange('activeOutlineColor', value)}
              placeholder="Primary color"
              showBindButton={true}
              componentId={componentStore.selectedComponentId || undefined}
            />
          </PropertyGroup>
        )}

        <PropertyGroup title="Testing">
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
            placeholder="test-id"
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'TextInput.Icon') {
    return (
      <PropertyGroup title="TextInput Icon">
        <PropertyIconPicker
          label="Icon"
          value={props.icon || 'magnify'}
          onChange={(value) => onPropChange('icon', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyColorPicker
          label="Color"
          value={props.color || ''}
          onChange={(value) => onPropChange('color', value)}
          placeholder="Auto"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyColorPicker
          label="Ripple Color"
          value={props.rippleColor || ''}
          onChange={(value) => onPropChange('rippleColor', value)}
          placeholder="Auto"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyCheckbox
          label="Force Text Input Focus"
          checked={typeof props.forceTextInputFocus === 'boolean' ? props.forceTextInputFocus : true}
          onChange={(value) => onPropChange('forceTextInputFocus', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          bindingValue={typeof props.forceTextInputFocus === 'string' && props.forceTextInputFocus.includes('{') ? props.forceTextInputFocus : undefined}
        />
        <PropertyCheckbox
          label="Disabled"
          checked={typeof props.disabled === 'boolean' ? props.disabled : false}
          onChange={(value) => onPropChange('disabled', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          bindingValue={typeof props.disabled === 'string' && props.disabled.includes('{') ? props.disabled : undefined}
        />
      </PropertyGroup>
    );
  }

  if (componentType === 'TextInput.Affix') {
    return (
      <PropertyGroup title="TextInput Affix">
        <PropertyInput
          label="Text"
          type="text"
          value={props.text || ''}
          onChange={(value) => onPropChange('text', value)}
          placeholder="Prefix/Suffix"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyInput
          label="Accessibility Label"
          type="text"
          value={props.accessibilityLabel || ''}
          onChange={(value) => onPropChange('accessibilityLabel', value)}
          placeholder="Auto"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>
    );
  }

  return null;
};

export default TextInputProperties;

