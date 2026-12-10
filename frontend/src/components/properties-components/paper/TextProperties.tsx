import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyGroup from '../PropertyGroup';
import { componentStore } from '../../../stores/ComponentStore';

interface TextPropertiesProps {
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const TextProperties = ({ props, onPropChange }: TextPropertiesProps) => {
  return (
    <>
      <PropertyGroup title="Text">
        <PropertyInput
          label="Content"
          type="text"
          value={props.children || ''}
          onChange={(value) => onPropChange('children', value)}
          placeholder="Text content"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertySelect
          label="Variant"
          value={props.variant || ''}
          onChange={(value) => onPropChange('variant', value || undefined)}
          options={[
            { value: '', label: 'Default' },
            { value: 'displayLarge', label: 'Display Large' },
            { value: 'displayMedium', label: 'Display Medium' },
            { value: 'displaySmall', label: 'Display Small' },
            { value: 'headlineLarge', label: 'Headline Large' },
            { value: 'headlineMedium', label: 'Headline Medium' },
            { value: 'headlineSmall', label: 'Headline Small' },
            { value: 'titleLarge', label: 'Title Large' },
            { value: 'titleMedium', label: 'Title Medium' },
            { value: 'titleSmall', label: 'Title Small' },
            { value: 'labelLarge', label: 'Label Large' },
            { value: 'labelMedium', label: 'Label Medium' },
            { value: 'labelSmall', label: 'Label Small' },
            { value: 'bodyLarge', label: 'Body Large' },
            { value: 'bodyMedium', label: 'Body Medium' },
            { value: 'bodySmall', label: 'Body Small' },
          ]}
        />
      </PropertyGroup>
    </>
  );
};

export default TextProperties;

