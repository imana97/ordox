import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyGroup from '../PropertyGroup';
import { componentStore } from '../../../stores/ComponentStore';

interface DataTablePropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const DataTableProperties = ({ componentType, props, onPropChange }: DataTablePropertiesProps) => {
  // DataTable.Title
  if (componentType === 'DataTable.Title') {
    return (
      <>
        <PropertyGroup title="DataTable.Title">
          <PropertyInput
            label="Children"
            type="text"
            value={props.children || ''}
            onChange={(value) => onPropChange('children', value)}
            placeholder="Column"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyCheckbox
            label="Numeric"
            checked={typeof props.numeric === 'boolean' ? props.numeric : false}
            onChange={(value) => onPropChange('numeric', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.numeric === 'string' && props.numeric.includes('{') ? props.numeric : undefined}
          />
          <PropertySelect
            label="Sort Direction"
            value={props.sortDirection || ''}
            onChange={(value) => onPropChange('sortDirection', value === '' ? undefined : value)}
            options={[
              { value: '', label: 'None' },
              { value: 'ascending', label: 'Ascending' },
              { value: 'descending', label: 'Descending' },
            ]}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Number of Lines"
            type="number"
            value={props.numberOfLines || 1}
            onChange={(value) => onPropChange('numberOfLines', parseInt(value))}
          />
        </PropertyGroup>

        <PropertyGroup title="Accessibility">
          <PropertyInput
            label="Accessibility Label"
            type="text"
            value={props.accessibilityLabel || ''}
            onChange={(value) => onPropChange('accessibilityLabel', value)}
            placeholder="Column accessibility label"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
            placeholder="datatable-title"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>
      </>
    );
  }

  // DataTable.Cell
  if (componentType === 'DataTable.Cell') {
    return (
      <>
        <PropertyGroup title="DataTable.Cell">
          <PropertyInput
            label="Children"
            type="text"
            value={props.children || ''}
            onChange={(value) => onPropChange('children', value)}
            placeholder="Cell"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyCheckbox
            label="Numeric"
            checked={typeof props.numeric === 'boolean' ? props.numeric : false}
            onChange={(value) => onPropChange('numeric', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.numeric === 'string' && props.numeric.includes('{') ? props.numeric : undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Accessibility">
          <PropertyInput
            label="Accessibility Label"
            type="text"
            value={props.accessibilityLabel || ''}
            onChange={(value) => onPropChange('accessibilityLabel', value)}
            placeholder="Cell accessibility label"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
            placeholder="datatable-cell"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>
      </>
    );
  }

  // DataTable.Row
  if (componentType === 'DataTable.Row') {
    return (
      <>
        <PropertyGroup title="DataTable.Row">
          <PropertyColorPicker
            label="Ripple Color"
            value={props.rippleColor || ''}
            onChange={(value) => onPropChange('rippleColor', value)}
            placeholder="rgba(98, 0, 238, 0.12)"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Accessibility">
          <PropertyInput
            label="Accessibility Label"
            type="text"
            value={props.accessibilityLabel || ''}
            onChange={(value) => onPropChange('accessibilityLabel', value)}
            placeholder="Row accessibility label"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
            placeholder="datatable-row"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>
      </>
    );
  }

  // DataTable.Header
  if (componentType === 'DataTable.Header') {
    return (
      <PropertyGroup title="DataTable.Header">
        <PropertyInput
          label="Test ID"
          type="text"
          value={props.testID || ''}
          onChange={(value) => onPropChange('testID', value)}
          placeholder="datatable-header"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>
    );
  }

  // DataTable.Pagination
  if (componentType === 'DataTable.Pagination') {
    return (
      <>
        <PropertyGroup title="Pagination">
          <PropertyInput
            label="Current Page"
            type="number"
            value={props.page || 0}
            onChange={(value) => onPropChange('page', parseInt(value))}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Number of Pages"
            type="number"
            value={props.numberOfPages || 5}
            onChange={(value) => onPropChange('numberOfPages', parseInt(value))}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Label"
            type="text"
            value={props.label || ''}
            onChange={(value) => onPropChange('label', value)}
            placeholder="1-10 of 50"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyCheckbox
            label="Show Fast Pagination Controls"
            checked={typeof props.showFastPaginationControls === 'boolean' ? props.showFastPaginationControls : false}
            onChange={(value) => onPropChange('showFastPaginationControls', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.showFastPaginationControls === 'string' && props.showFastPaginationControls.includes('{') ? props.showFastPaginationControls : undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Items Per Page">
          <PropertyInput
            label="Items Per Page"
            type="number"
            value={props.numberOfItemsPerPage || ''}
            onChange={(value) => onPropChange('numberOfItemsPerPage', value ? parseInt(value) : undefined)}
            placeholder="10"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Items Per Page List (comma-separated)"
            type="text"
            value={props.numberOfItemsPerPageList ? props.numberOfItemsPerPageList.join(', ') : ''}
            onChange={(value) => {
              const list = value
                .split(',')
                .map(v => v.trim())
                .filter(v => v !== '')
                .map(v => parseInt(v))
                .filter(n => !isNaN(n));
              onPropChange('numberOfItemsPerPageList', list.length > 0 ? list : undefined);
            }}
            placeholder="10, 20, 50"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Dropdown Labels">
          <PropertyInput
            label="Select Page Dropdown Label"
            type="text"
            value={props.selectPageDropdownLabel || ''}
            onChange={(value) => onPropChange('selectPageDropdownLabel', value)}
            placeholder="Rows per page"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Accessibility">
          <PropertyInput
            label="Accessibility Label"
            type="text"
            value={props.accessibilityLabel || ''}
            onChange={(value) => onPropChange('accessibilityLabel', value)}
            placeholder="Pagination controls"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Select Page Dropdown Accessibility Label"
            type="text"
            value={props.selectPageDropdownAccessibilityLabel || ''}
            onChange={(value) => onPropChange('selectPageDropdownAccessibilityLabel', value)}
            placeholder="Select page dropdown"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
            placeholder="datatable-pagination"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>
      </>
    );
  }

  // DataTable (container)
  if (componentType === 'DataTable') {
    return (
      <PropertyGroup title="DataTable">
        <PropertyInput
          label="Test ID"
          type="text"
          value={props.testID || ''}
          onChange={(value) => onPropChange('testID', value)}
          placeholder="datatable"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>
    );
  }

  return null;
};

export default DataTableProperties;

