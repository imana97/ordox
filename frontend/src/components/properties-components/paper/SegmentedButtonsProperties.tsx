import { observer } from 'mobx-react-lite';
import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyGroup from '../PropertyGroup';
import PropertyIconPicker from '../PropertyIconPicker';
import { MdAdd, MdDelete, MdExpandMore, MdExpandLess } from 'react-icons/md';
import { useState } from 'react';

interface ButtonConfig {
  value: string;
  label: string;
  icon?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  checkedColor?: string;
  uncheckedColor?: string;
  onPress?: () => void;
  showSelectedCheck?: boolean;
  style?: Record<string, unknown>;
  labelStyle?: Record<string, unknown>;
  testID?: string;
}

interface SegmentedButtonsPropertiesProps {
  props: Record<string, unknown>;
  onPropChange: (propName: string, value: unknown) => void;
}

const SegmentedButtonsProperties = observer(({ props, onPropChange }: SegmentedButtonsPropertiesProps) => {
  const [expandedButtons, setExpandedButtons] = useState<Set<number>>(new Set([0]));
  
  const buttons = Array.isArray(props.buttons) ? (props.buttons as ButtonConfig[]) : [];
  const multiSelect = props.multiSelect || false;

  const toggleButtonExpand = (index: number) => {
    const newExpanded = new Set(expandedButtons);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedButtons(newExpanded);
  };

  const addButton = () => {
    const newButton: ButtonConfig = {
      value: `option${buttons.length + 1}`,
      label: `Option ${buttons.length + 1}`,
      icon: undefined,
      disabled: false,
      accessibilityLabel: undefined,
      checkedColor: undefined,
      uncheckedColor: undefined,
      onPress: undefined,
      showSelectedCheck: undefined,
      style: {},
      labelStyle: {},
      testID: undefined,
    };
    onPropChange('buttons', [...buttons, newButton]);
  };

  const removeButton = (index: number) => {
    const newButtons = buttons.filter((_: ButtonConfig, i: number) => i !== index);
    onPropChange('buttons', newButtons);
    
    // Update expanded state
    const newExpanded = new Set(expandedButtons);
    newExpanded.delete(index);
    setExpandedButtons(newExpanded);
  };

  const updateButton = (index: number, field: string, value: unknown) => {
    const newButtons = [...buttons];
    newButtons[index] = { ...newButtons[index], [field]: value };
    onPropChange('buttons', newButtons);
  };

  const handleValueChange = (value: string) => {
    if (multiSelect) {
      // Parse comma-separated values for multi-select
      const values = value.split(',').map(v => v.trim()).filter(v => v);
      onPropChange('value', values);
    } else {
      onPropChange('value', value);
    }
  };

  const getCurrentValue = () => {
    if (multiSelect && Array.isArray(props.value)) {
      return (props.value as string[]).join(', ');
    }
    return (props.value as string) || '';
  };

  return (
    <>
      <PropertyGroup title="General">
        <PropertyCheckbox
          label="Multi Select"
          checked={multiSelect as boolean}
          onChange={(checked) => {
            onPropChange('multiSelect', checked);
            // Reset value when switching modes
            if (checked) {
              onPropChange('value', [props.value || 'option1']);
            } else {
              onPropChange('value', Array.isArray(props.value) ? props.value[0] : props.value);
            }
          }}
        />
        
        <PropertyInput
          label={multiSelect ? "Selected Values (comma-separated)" : "Selected Value"}
          type="text"
          value={getCurrentValue()}
          onChange={handleValueChange}
          placeholder={multiSelect ? "option1, option2" : "option1"}
        />

        <PropertySelect
          label="Density"
          value={(props.density as string) || ''}
          onChange={(value) => onPropChange('density', value || undefined)}
          options={[
            { value: '', label: 'Default' },
            { value: 'regular', label: 'Regular' },
            { value: 'small', label: 'Small' },
            { value: 'medium', label: 'Medium' },
            { value: 'high', label: 'High' },
          ]}
        />
      </PropertyGroup>

      <PropertyGroup title="Buttons">
        <div className="space-y-2">
          {buttons.map((button: ButtonConfig, index: number) => {
            const isExpanded = expandedButtons.has(index);
            
            return (
              <div key={index} className="card bg-base-200 shadow-sm">
                <div className="card-body p-3">
                  <div className="flex items-center justify-between mb-2">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm flex-1 justify-start"
                      onClick={() => toggleButtonExpand(index)}
                    >
                      {isExpanded ? <MdExpandLess className="mr-2" /> : <MdExpandMore className="mr-2" />}
                      <span className="font-semibold">{button.label || `Button ${index + 1}`}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm btn-square text-error"
                      onClick={() => removeButton(index)}
                      title="Remove button"
                    >
                      <MdDelete size={18} />
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="space-y-2 mt-2">
                      <PropertyInput
                        label="Value"
                        type="text"
                        value={button.value || ''}
                        onChange={(value) => updateButton(index, 'value', value)}
                        placeholder="option1"
                      />

                      <PropertyInput
                        label="Label"
                        type="text"
                        value={button.label || ''}
                        onChange={(value) => updateButton(index, 'label', value)}
                        placeholder="Option 1"
                      />

                      <PropertyIconPicker
                        label="Icon"
                        value={button.icon || ''}
                        onChange={(value) => updateButton(index, 'icon', value || undefined)}
                      />

                      <PropertyCheckbox
                        label="Disabled"
                        checked={button.disabled || false}
                        onChange={(checked) => updateButton(index, 'disabled', checked)}
                      />

                      <PropertyCheckbox
                        label="Show Selected Check"
                        checked={button.showSelectedCheck !== false}
                        onChange={(checked) => updateButton(index, 'showSelectedCheck', checked ? undefined : false)}
                      />

                      <PropertyInput
                        label="Checked Color"
                        type="text"
                        value={button.checkedColor || ''}
                        onChange={(value) => updateButton(index, 'checkedColor', value || undefined)}
                        placeholder="#6200ee"
                      />

                      <PropertyInput
                        label="Unchecked Color"
                        type="text"
                        value={button.uncheckedColor || ''}
                        onChange={(value) => updateButton(index, 'uncheckedColor', value || undefined)}
                        placeholder="#666"
                      />

                      <PropertyInput
                        label="Accessibility Label"
                        type="text"
                        value={button.accessibilityLabel || ''}
                        onChange={(value) => updateButton(index, 'accessibilityLabel', value || undefined)}
                        placeholder="Select option"
                      />

                      <PropertyInput
                        label="Test ID"
                        type="text"
                        value={button.testID || ''}
                        onChange={(value) => updateButton(index, 'testID', value || undefined)}
                        placeholder="button-test-id"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <button
            type="button"
            className="btn btn-primary btn-sm w-full"
            onClick={addButton}
          >
            <MdAdd size={18} />
            Add Button
          </button>
        </div>
      </PropertyGroup>
    </>
  );
});

export default SegmentedButtonsProperties;

