import PropertyInput from '../PropertyInput';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyIconPicker from '../PropertyIconPicker';
import { componentStore } from '../../../stores/ComponentStore';

interface DialogPropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const DialogProperties = ({ componentType, props, onPropChange }: DialogPropertiesProps) => {
  switch (componentType) {
    case 'Dialog':
      return (
        <>
          <PropertyCheckbox
            label="Visible"
            checked={typeof props.visible === 'boolean' ? props.visible : false}
            onChange={(value) => onPropChange('visible', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.visible === 'string' && props.visible.includes('{') ? props.visible : undefined}
          />
          <PropertyCheckbox
            label="Dismissable"
            checked={typeof props.dismissable === 'boolean' ? props.dismissable : true}
            onChange={(value) => onPropChange('dismissable', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.dismissable === 'string' && props.dismissable.includes('{') ? props.dismissable : undefined}
          />
          <PropertyCheckbox
            label="Dismissable Back Button"
            checked={typeof props.dismissableBackButton === 'boolean' ? props.dismissableBackButton : true}
            onChange={(value) => onPropChange('dismissableBackButton', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.dismissableBackButton === 'string' && props.dismissableBackButton.includes('{') ? props.dismissableBackButton : undefined}
          />
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
          />
        </>
      );

    case 'Dialog.Content':
    case 'Dialog.Actions':
    case 'Dialog.ScrollArea':
      return null;

    case 'Dialog.Title':
      return (
        <PropertyInput
          label="Title Text"
          type="text"
          value={props.children || ''}
          onChange={(value) => onPropChange('children', value)}
          placeholder="Dialog Title"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      );

    case 'Dialog.Icon':
      return (
        <>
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
            value={props.size || 24}
            onChange={(value) => onPropChange('size', parseInt(value))}
            min={1}
          />
          <PropertyColorPicker
            label="Color"
            value={props.color || ''}
            onChange={(value) => onPropChange('color', value)}
            placeholder="#2196f3, rgb(33, 150, 243), etc."
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </>
      );

    default:
      return null;
  }
};

export default DialogProperties;

