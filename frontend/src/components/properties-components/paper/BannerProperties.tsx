import { useState, useEffect } from 'react';
import CodeEditor from '@uiw/react-textarea-code-editor';
import PropertyInput from '../PropertyInput';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertySelect from '../PropertySelect';
import PropertyIconPicker from '../PropertyIconPicker';
import PropertyGroup from '../PropertyGroup';
import { componentStore } from '../../../stores/ComponentStore';

interface BannerPropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const BannerProperties = ({ props, onPropChange }: BannerPropertiesProps) => {
  const [actionsText, setActionsText] = useState('');
  const [contentStyleText, setContentStyleText] = useState('');
  const [actionsError, setActionsError] = useState('');
  const [styleError, setStyleError] = useState('');

  // Initialize from props
  useEffect(() => {
    setActionsText(JSON.stringify(props.actions || [], null, 2));
  }, [props.actions]);

  useEffect(() => {
    setContentStyleText(JSON.stringify(props.contentStyle || {}, null, 2));
  }, [props.contentStyle]);

  const handleActionsChange = (value: string) => {
    setActionsText(value);
    try {
      JSON.parse(value);
      setActionsError('');
    } catch (e) {
      setActionsError('Invalid JSON');
    }
  };

  const handleContentStyleChange = (value: string) => {
    setContentStyleText(value);
    try {
      JSON.parse(value);
      setStyleError('');
    } catch (e) {
      setStyleError('Invalid JSON');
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

  const handleSaveContentStyle = () => {
    try {
      const parsed = JSON.parse(contentStyleText);
      onPropChange('contentStyle', parsed);
      setStyleError('');
    } catch (e) {
      setStyleError('Invalid JSON');
    }
  };

  return (
    <>
      <PropertyGroup title="Banner">
        <PropertyCheckbox
          label="Visible"
          checked={typeof props.visible === 'boolean' ? props.visible : true}
          onChange={(value) => onPropChange('visible', value)}
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
          bindingValue={typeof props.visible === 'string' && props.visible.includes('{') ? props.visible : undefined}
        />
        
        <PropertyIconPicker
          label="Icon"
          value={props.icon || ''}
          onChange={(value) => onPropChange('icon', value)}
          placeholder="Search icons..."
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />

        <PropertySelect
          label="Elevation"
          value={props.elevation !== undefined ? props.elevation.toString() : '1'}
          onChange={(value) => onPropChange('elevation', parseInt(value))}
          options={[
            { value: '0', label: '0' },
            { value: '1', label: '1' },
            { value: '2', label: '2' },
            { value: '3', label: '3' },
            { value: '4', label: '4' },
            { value: '5', label: '5' },
          ]}
        />

        <PropertyInput
          label="Max Font Size Multiplier"
          type="number"
          value={props.maxFontSizeMultiplier !== undefined ? props.maxFontSizeMultiplier.toString() : ''}
          onChange={(value) => onPropChange('maxFontSizeMultiplier', value ? parseFloat(value) : undefined)}
          placeholder="1.5"
          step="0.1"
          min="1"
        />
      </PropertyGroup>

      <PropertyGroup title="Actions">
        <fieldset className="fieldset">
          <legend className="fieldset-legend text-xs font-medium text-base-content/70">
            Actions (JSON Array)
          </legend>
          <p className="text-xs text-base-content/60 mb-2">
            Array of action items with <code className="text-[10px]">label</code> and <code className="text-[10px]">onPress</code>. Can customize with Button props.
          </p>
          <div className="border border-base-300 rounded-lg overflow-hidden bg-base-200">
            <CodeEditor
              value={actionsText}
              language="json"
              placeholder='[{"label": "Fix it"}]'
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
  {"label": "Fix it"},
  {"label": "Learn more"}
]`}</code></pre>
          </div>
        </fieldset>
      </PropertyGroup>

      <PropertyGroup title="Content Style">
        <fieldset className="fieldset">
          <legend className="fieldset-legend text-xs font-medium text-base-content/70">
            Content Style (JSON Object)
          </legend>
          <p className="text-xs text-base-content/60 mb-2">
            Style of banner's inner content. Use for custom width on wide layouts.
          </p>
          <div className="border border-base-300 rounded-lg overflow-hidden bg-base-200">
            <CodeEditor
              value={contentStyleText}
              language="json"
              placeholder='{"padding": 10}'
              onChange={(e) => handleContentStyleChange(e.target.value)}
              padding={12}
              data-color-mode="light"
              style={{
                fontSize: 12,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                minHeight: '80px',
              }}
            />
          </div>
          {styleError && (
            <p className="text-xs text-error mt-1">{styleError}</p>
          )}
          <button
            className="btn btn-primary btn-sm w-full mt-2"
            onClick={handleSaveContentStyle}
            disabled={!!styleError}
          >
            Save Style
          </button>
          <p className="text-[10px] text-base-content/60 mt-2">
            Example: {`{"padding": 16, "backgroundColor": "#f5f5f5"}`}
          </p>
        </fieldset>
      </PropertyGroup>
    </>
  );
};

export default BannerProperties;

