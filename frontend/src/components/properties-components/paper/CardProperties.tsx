import PropertyInput from '../PropertyInput';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertySelect from '../PropertySelect';
import { componentStore } from '../../../stores/ComponentStore';

interface CardPropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const CardProperties = ({ componentType, props, onPropChange }: CardPropertiesProps) => {
  switch (componentType) {
    case 'Card':
      return (
        <>
          <PropertySelect
            label="Mode"
            value={props.mode || 'elevated'}
            onChange={(value) => onPropChange('mode', value)}
            options={[
              { value: 'elevated', label: 'Elevated' },
              { value: 'outlined', label: 'Outlined' },
              { value: 'contained', label: 'Contained' },
            ]}
          />
          <PropertyInput
            label="Elevation"
            type="number"
            value={props.elevation || 1}
            onChange={(value) => onPropChange('elevation', parseInt(value))}
            min={0}
            max={5}
          />
          <PropertyCheckbox
            label="Disabled"
            checked={typeof props.disabled === 'boolean' ? props.disabled : false}
            onChange={(value) => onPropChange('disabled', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.disabled === 'string' && props.disabled.includes('{') ? props.disabled : undefined}
          />
          <PropertyCheckbox
            label="Accessible"
            checked={props.accessible !== false}
            onChange={(value) => onPropChange('accessible', value)}
          />
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
          />
        </>
      );

    case 'Card.Content':
    case 'Card.Actions':
      return null;

    case 'Card.Cover':
      return (
        <PropertyInput
          label="Image Source URI"
          type="text"
          value={props.source?.uri || ''}
          onChange={(value) => onPropChange('source', { uri: value })}
          placeholder="https://example.com/image.jpg"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      );

    case 'Card.Title':
      return (
        <>
          <PropertyInput
            label="Title"
            type="text"
            value={props.title || ''}
            onChange={(value) => onPropChange('title', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Subtitle"
            type="text"
            value={props.subtitle || ''}
            onChange={(value) => onPropChange('subtitle', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Title Number of Lines"
            type="number"
            value={props.titleNumberOfLines || 1}
            onChange={(value) => onPropChange('titleNumberOfLines', parseInt(value))}
            min={1}
          />
          <PropertyInput
            label="Title Variant"
            type="text"
            value={props.titleVariant || 'bodyLarge'}
            onChange={(value) => onPropChange('titleVariant', value)}
            placeholder="bodyLarge, titleMedium, etc."
          />
          <PropertyInput
            label="Subtitle Number of Lines"
            type="number"
            value={props.subtitleNumberOfLines || 1}
            onChange={(value) => onPropChange('subtitleNumberOfLines', parseInt(value))}
            min={1}
          />
          <PropertyInput
            label="Subtitle Variant"
            type="text"
            value={props.subtitleVariant || 'bodyMedium'}
            onChange={(value) => onPropChange('subtitleVariant', value)}
            placeholder="bodyMedium, labelSmall, etc."
          />
        </>
      );

    default:
      return null;
  }
};

export default CardProperties;

