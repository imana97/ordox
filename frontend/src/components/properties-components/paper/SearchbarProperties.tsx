import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyGroup from '../PropertyGroup';
import PropertyIconPicker from '../PropertyIconPicker';
import { componentStore } from '../../../stores/ComponentStore';

interface SearchbarPropertiesProps {
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const SearchbarProperties = ({ props, onPropChange }: SearchbarPropertiesProps) => {
  return (
    <>
      <PropertyGroup title="Searchbar">
        <PropertyInput
          label="Placeholder"
          type="text"
          value={props.placeholder || ''}
          onChange={(value) => onPropChange('placeholder', value)}
          placeholder="Search"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyInput
          label="Value"
          type="text"
          value={props.value || ''}
          onChange={(value) => onPropChange('value', value)}
          placeholder="Search text"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertySelect
          label="Mode"
          value={props.mode || 'bar'}
          onChange={(value) => onPropChange('mode', value)}
          options={[
            { value: 'bar', label: 'Bar' },
            { value: 'view', label: 'View' },
          ]}
        />
        <PropertyCheckbox
          label="Loading"
          checked={typeof props.loading === 'boolean' ? props.loading : false}
          onChange={(value) => onPropChange('loading', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          bindingValue={typeof props.loading === 'string' && props.loading.includes('{') ? props.loading : undefined}
        />
        <PropertyCheckbox
          label="Show Divider"
          checked={typeof props.showDivider === 'boolean' ? props.showDivider : true}
          onChange={(value) => onPropChange('showDivider', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          bindingValue={typeof props.showDivider === 'string' && props.showDivider.includes('{') ? props.showDivider : undefined}
        />
      </PropertyGroup>

      <PropertyGroup title="Icons">
        <PropertyIconPicker
          label="Icon"
          value={props.icon || ''}
          onChange={(value) => onPropChange('icon', value)}
          placeholder="Search icons..."
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyIconPicker
          label="Clear Icon"
          value={props.clearIcon || ''}
          onChange={(value) => onPropChange('clearIcon', value)}
          placeholder="Search icons..."
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyIconPicker
          label="Trailing Icon"
          value={props.traileringIcon || ''}
          onChange={(value) => onPropChange('traileringIcon', value)}
          placeholder="Search icons..."
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>

      <PropertyGroup title="Colors">
        <PropertyColorPicker
          label="Icon Color"
          value={props.iconColor || ''}
          onChange={(value) => onPropChange('iconColor', value)}
          placeholder="#666666"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyColorPicker
          label="Trailing Icon Color"
          value={props.traileringIconColor || ''}
          onChange={(value) => onPropChange('traileringIconColor', value)}
          placeholder="#666666"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>

      <PropertyGroup title="Elevation">
        <PropertySelect
          label="Elevation"
          value={String(props.elevation || 0)}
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
      </PropertyGroup>
    </>
  );
};

export default SearchbarProperties;

