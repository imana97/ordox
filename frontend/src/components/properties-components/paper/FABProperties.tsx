import { useState, useEffect } from 'react';
import CodeEditor from '@uiw/react-textarea-code-editor';
import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyGroup from '../PropertyGroup';
import PropertyIconPicker from '../PropertyIconPicker';
import { componentStore } from '../../../stores/ComponentStore';

interface FABPropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const FABProperties = ({ componentType, props, onPropChange }: FABPropertiesProps) => {
  if (componentType === 'FAB') {
    return (
      <>
        <PropertyGroup title="FAB">
          <PropertyIconPicker
            label="Icon"
            value={props.icon || 'plus'}
            onChange={(value) => onPropChange('icon', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Label (Extended FAB)"
            type="text"
            value={props.label || ''}
            onChange={(value) => onPropChange('label', value)}
            placeholder="Leave empty for standard FAB"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertySelect
            label="Size"
            value={props.size || 'medium'}
            onChange={(value) => onPropChange('size', value)}
            options={[
              { value: 'small', label: 'Small' },
              { value: 'medium', label: 'Medium' },
              { value: 'large', label: 'Large' },
            ]}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertySelect
            label="Mode"
            value={props.mode || 'elevated'}
            onChange={(value) => onPropChange('mode', value)}
            options={[
              { value: 'flat', label: 'Flat' },
              { value: 'elevated', label: 'Elevated' },
            ]}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertySelect
            label="Variant"
            value={props.variant || 'primary'}
            onChange={(value) => onPropChange('variant', value)}
            options={[
              { value: 'primary', label: 'Primary' },
              { value: 'secondary', label: 'Secondary' },
              { value: 'tertiary', label: 'Tertiary' },
              { value: 'surface', label: 'Surface' },
            ]}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyCheckbox
            label="Uppercase"
            checked={typeof props.uppercase === 'boolean' ? props.uppercase : false}
            onChange={(value) => onPropChange('uppercase', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.uppercase === 'string' && props.uppercase.includes('{') ? props.uppercase : undefined}
          />
          <PropertyCheckbox
            label="Animated"
            checked={typeof props.animated === 'boolean' ? props.animated : true}
            onChange={(value) => onPropChange('animated', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.animated === 'string' && props.animated.includes('{') ? props.animated : undefined}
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
            label="Visible"
            checked={typeof props.visible === 'boolean' ? props.visible : true}
            onChange={(value) => onPropChange('visible', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.visible === 'string' && props.visible.includes('{') ? props.visible : undefined}
          />
          <PropertyCheckbox
            label="Loading"
            checked={typeof props.loading === 'boolean' ? props.loading : false}
            onChange={(value) => onPropChange('loading', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.loading === 'string' && props.loading.includes('{') ? props.loading : undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Colors">
          <PropertyColorPicker
            label="Color"
            value={props.color || ''}
            onChange={(value) => onPropChange('color', value)}
            placeholder="#6200ee"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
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

        <PropertyGroup title="Accessibility">
          <PropertyInput
            label="Accessibility Label"
            type="text"
            value={props.accessibilityLabel || ''}
            onChange={(value) => onPropChange('accessibilityLabel', value)}
            placeholder="Auto-generated from label"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Advanced">
          <PropertyInput
            label="Custom Size"
            type="number"
            value={props.customSize || ''}
            onChange={(value) => onPropChange('customSize', value ? parseInt(value) : undefined)}
            placeholder="e.g., 56"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Delay Long Press (ms)"
            type="number"
            value={props.delayLongPress || ''}
            onChange={(value) => onPropChange('delayLongPress', value ? parseInt(value) : undefined)}
            placeholder="Default: 200"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
            placeholder="fab"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'FAB.Group') {
    const [actionsText, setActionsText] = useState('');
    const [actionsError, setActionsError] = useState('');

    // Initialize from props
    useEffect(() => {
      setActionsText(JSON.stringify(props.actions || [], null, 2));
    }, [props.actions]);

    const handleActionsChange = (value: string) => {
      setActionsText(value);
      try {
        JSON.parse(value);
        setActionsError('');
      } catch (e) {
        setActionsError('Invalid JSON');
      }
    };

    const handleSaveActions = () => {
      try {
        const parsed = JSON.parse(actionsText);
        onPropChange('actions', parsed);
        setActionsError('');
      } catch (e) {
        setActionsError('Invalid JSON');
      }
    };

    return (
      <>
        <PropertyGroup title="FAB.Group">
          <PropertyIconPicker
            label="Main Icon"
            value={props.icon || 'plus'}
            onChange={(value) => onPropChange('icon', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Label"
            type="text"
            value={props.label || ''}
            onChange={(value) => onPropChange('label', value)}
            placeholder="Optional label"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyCheckbox
            label="Open (State)"
            checked={typeof props.open === 'boolean' ? props.open : false}
            onChange={(value) => onPropChange('open', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.open === 'string' && props.open.includes('{') ? props.open : undefined}
          />
          <PropertyCheckbox
            label="Visible"
            checked={typeof props.visible === 'boolean' ? props.visible : true}
            onChange={(value) => onPropChange('visible', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.visible === 'string' && props.visible.includes('{') ? props.visible : undefined}
          />
          <PropertySelect
            label="Variant"
            value={props.variant || 'primary'}
            onChange={(value) => onPropChange('variant', value)}
            options={[
              { value: 'primary', label: 'Primary' },
              { value: 'secondary', label: 'Secondary' },
              { value: 'tertiary', label: 'Tertiary' },
              { value: 'surface', label: 'Surface' },
            ]}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Colors">
          <PropertyColorPicker
            label="Color"
            value={props.color || ''}
            onChange={(value) => onPropChange('color', value)}
            placeholder="#6200ee"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyColorPicker
            label="Backdrop Color"
            value={props.backdropColor || ''}
            onChange={(value) => onPropChange('backdropColor', value)}
            placeholder="rgba(0, 0, 0, 0.5)"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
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

        <PropertyGroup title="Long Press">
          <PropertyCheckbox
            label="Toggle Stack on Long Press"
            checked={typeof props.toggleStackOnLongPress === 'boolean' ? props.toggleStackOnLongPress : false}
            onChange={(value) => onPropChange('toggleStackOnLongPress', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.toggleStackOnLongPress === 'string' && props.toggleStackOnLongPress.includes('{') ? props.toggleStackOnLongPress : undefined}
          />
          <PropertyCheckbox
            label="Enable Long Press When Stack Opened"
            checked={typeof props.enableLongPressWhenStackOpened === 'boolean' ? props.enableLongPressWhenStackOpened : false}
            onChange={(value) => onPropChange('enableLongPressWhenStackOpened', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.enableLongPressWhenStackOpened === 'string' && props.enableLongPressWhenStackOpened.includes('{') ? props.enableLongPressWhenStackOpened : undefined}
          />
          <PropertyInput
            label="Delay Long Press (ms)"
            type="number"
            value={props.delayLongPress || 200}
            onChange={(value) => onPropChange('delayLongPress', parseInt(value))}
            placeholder="200"
          />
        </PropertyGroup>

        <PropertyGroup title="Actions">
          <fieldset className="fieldset">
            <legend className="fieldset-legend text-xs font-medium text-base-content/70">
              Actions (JSON Array)
            </legend>
            <p className="text-xs text-base-content/60 mb-2">
              Array of action items with <code className="text-[10px]">icon</code>, <code className="text-[10px]">label</code>, and <code className="text-[10px]">onPress</code>.
            </p>
            <div className="border border-base-300 rounded-lg overflow-hidden bg-base-200">
              <CodeEditor
                value={actionsText}
                language="json"
                placeholder='[{"icon": "star", "label": "Star"}]'
                onChange={(e) => handleActionsChange(e.target.value)}
                padding={12}
                data-color-mode="light"
                style={{
                  fontSize: 12,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                  minHeight: '120px',
                }}
              />
            </div>
            {actionsError && (
              <p className="text-xs text-error mt-1">{actionsError}</p>
            )}
            <button
              className="btn btn-primary btn-sm w-full mt-2"
              onClick={handleSaveActions}
              disabled={!!actionsError}
            >
              Save Actions
            </button>
            <p className="text-[10px] text-base-content/60 mt-2">
              Example:
            </p>
            <div className="mockup-code text-xs mt-1">
              <pre className="px-2"><code>{`[
  { "icon": "star", "label": "Star" },
  { "icon": "email", "label": "Email" },
  { "icon": "bell", "label": "Remind" }
]`}</code></pre>
            </div>
          </fieldset>
          
          <PropertyInput
            label="Accessibility Label"
            type="text"
            value={props.accessibilityLabel || ''}
            onChange={(value) => onPropChange('accessibilityLabel', value)}
            placeholder="FAB Group"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Test ID"
            type="text"
            value={props.testID || ''}
            onChange={(value) => onPropChange('testID', value)}
            placeholder=""
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>
      </>
    );
  }

  return null;
};

export default FABProperties;

