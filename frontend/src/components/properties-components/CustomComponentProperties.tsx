import { useState, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { MdLink } from 'react-icons/md';
import { componentStore, type CustomComponentProperty } from '../../stores/ComponentStore';
import PropertyInput from './PropertyInput';
import PropertyCheckbox from './PropertyCheckbox';
import PropertyColorPicker from './PropertyColorPicker';
import PropertyGroup from './PropertyGroup';
import PropertyBindingDropdown from './PropertyBindingDropdown';
import CodeEditor from '@uiw/react-textarea-code-editor';

interface CustomComponentPropertiesProps {
  componentId: string;
  customComponentId: string;
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const CustomComponentProperties = observer(({
  componentId,
  customComponentId,
  props,
  onPropChange,
}: CustomComponentPropertiesProps) => {
  // State for bind dropdowns - keyed by prop name
  const [openBindDropdown, setOpenBindDropdown] = useState<string | null>(null);
  const bindButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Get the custom component definition (customComponentId is actually the name now)
  const customComponent = componentStore.getCustomComponentByName(customComponentId);
  
  if (!customComponent) {
    return (
      <div className="text-sm text-base-content/60 p-3">
        Custom component not found
      </div>
    );
  }

  // Separate properties by type for grouping
  const styleProps: CustomComponentProperty[] = [];
  const regularProps: CustomComponentProperty[] = [];
  
  for (const prop of customComponent.properties) {
    if (prop.type === 'function') {
      // Function props are handled in Events tab
      continue;
    }
    if (prop.type === 'style') {
      styleProps.push(prop);
    } else {
      regularProps.push(prop);
    }
  }

  // Helper to check if value has a binding
  const hasBinding = (value: unknown) => 
    typeof value === 'string' && value.includes('{') && value.includes('}');

  // Helper to handle binding selection for CodeEditor fields
  const handleBindingSelect = (propName: string, binding: string) => {
    onPropChange(propName, binding);
    setOpenBindDropdown(null);
  };

  const renderPropertyEditor = (prop: CustomComponentProperty) => {
    const { name, type, required, tsType } = prop;
    const value = props[name];
    const isBound = hasBinding(value);

    switch (type) {
      case 'string':
        return (
          <PropertyInput
            key={name}
            label={`${name}${required ? ' *' : ''}`}
            type="text"
            value={value || ''}
            onChange={(v) => onPropChange(name, v)}
            showBindButton
            componentId={componentId}
          />
        );

      case 'number':
        return (
          <PropertyInput
            key={name}
            label={`${name}${required ? ' *' : ''}`}
            type="number"
            value={value ?? ''}
            onChange={(v) => onPropChange(name, v === '' ? undefined : Number(v))}
            showBindButton
            componentId={componentId}
            numberOnly
          />
        );

      case 'boolean':
        return (
          <PropertyCheckbox
            key={name}
            label={`${name}${required ? ' *' : ''}`}
            checked={value || false}
            onChange={(v) => onPropChange(name, v)}
            showBindButton
            componentId={componentId}
          />
        );

      case 'date':
        return (
          <PropertyInput
            key={name}
            label={`${name}${required ? ' *' : ''} (ISO date string)`}
            type="text"
            value={value || ''}
            onChange={(v) => onPropChange(name, v)}
            placeholder="2024-01-01T00:00:00.000Z"
            showBindButton
            componentId={componentId}
          />
        );

      case 'array':
        return (
          <div key={name} className="mb-3">
            <fieldset className="fieldset w-full">
              <legend className="fieldset-legend text-xs font-medium">
                {name}{required ? ' *' : ''} (JSON Array)
                {isBound && <span className="ml-2 text-primary font-mono text-xs">{value}</span>}
              </legend>
              <div className="join w-full">
                <button
                  ref={(el) => { bindButtonRefs.current[name] = el; }}
                  type="button"
                  className={`btn btn-sm btn-square join-item ${isBound ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setOpenBindDropdown(openBindDropdown === name ? null : name)}
                  title={isBound ? 'Change binding' : 'Bind to store property'}
                >
                  <MdLink size={16} />
                </button>
                <div className="flex-1 join-item overflow-hidden">
                  <CodeEditor
                    value={isBound ? '' : (typeof value === 'string' ? value : JSON.stringify(value || [], null, 2))}
                    language="json"
                    placeholder={isBound ? '(bound)' : '[]'}
                    disabled={isBound}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value);
                        onPropChange(name, parsed);
                      } catch {
                        onPropChange(name, e.target.value);
                      }
                    }}
                    padding={8}
                    style={{
                      fontSize: 12,
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                      minHeight: '60px',
                      opacity: isBound ? 0.5 : 1,
                    }}
                    data-color-mode="dark"
                  />
                </div>
              </div>
              <PropertyBindingDropdown
                componentId={componentId}
                onSelect={(binding) => handleBindingSelect(name, binding)}
                arrayOnly
                isOpen={openBindDropdown === name}
                onClose={() => setOpenBindDropdown(null)}
                anchorRef={{ current: bindButtonRefs.current[name] }}
              />
            </fieldset>
          </div>
        );

      case 'object':
        return (
          <div key={name} className="mb-3">
            <fieldset className="fieldset w-full">
              <legend className="fieldset-legend text-xs font-medium">
                {name}{required ? ' *' : ''} ({tsType || 'Object'})
                {isBound && <span className="ml-2 text-primary font-mono text-xs">{value}</span>}
              </legend>
              <div className="join w-full">
                <button
                  ref={(el) => { bindButtonRefs.current[name] = el; }}
                  type="button"
                  className={`btn btn-sm btn-square join-item ${isBound ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setOpenBindDropdown(openBindDropdown === name ? null : name)}
                  title={isBound ? 'Change binding' : 'Bind to store property'}
                >
                  <MdLink size={16} />
                </button>
                <div className="flex-1 join-item overflow-hidden">
                  <CodeEditor
                    value={isBound ? '' : (typeof value === 'string' ? value : JSON.stringify(value || {}, null, 2))}
                    language="json"
                    placeholder={isBound ? '(bound)' : '{}'}
                    disabled={isBound}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value);
                        onPropChange(name, parsed);
                      } catch {
                        onPropChange(name, e.target.value);
                      }
                    }}
                    padding={8}
                    style={{
                      fontSize: 12,
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                      minHeight: '60px',
                      opacity: isBound ? 0.5 : 1,
                    }}
                    data-color-mode="dark"
                  />
                </div>
              </div>
              <PropertyBindingDropdown
                componentId={componentId}
                onSelect={(binding) => handleBindingSelect(name, binding)}
                isOpen={openBindDropdown === name}
                onClose={() => setOpenBindDropdown(null)}
                anchorRef={{ current: bindButtonRefs.current[name] }}
              />
            </fieldset>
          </div>
        );

      case 'style':
        // Check if it's a color-related style
        if (tsType?.toLowerCase().includes('color')) {
          return (
            <PropertyColorPicker
              key={name}
              label={`${name}${required ? ' *' : ''}`}
              value={value || ''}
              onChange={(v) => onPropChange(name, v)}
              showBindButton
              componentId={componentId}
            />
          );
        }
        // For ViewStyle, TextStyle, etc. use JSON editor with bind button
        return (
          <div key={name} className="mb-3">
            <fieldset className="fieldset w-full">
              <legend className="fieldset-legend text-xs font-medium">
                {name}{required ? ' *' : ''} ({tsType || 'Style'})
                {isBound && <span className="ml-2 text-primary font-mono text-xs">{value}</span>}
              </legend>
              <div className="join w-full">
                <button
                  ref={(el) => { bindButtonRefs.current[name] = el; }}
                  type="button"
                  className={`btn btn-sm btn-square join-item ${isBound ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setOpenBindDropdown(openBindDropdown === name ? null : name)}
                  title={isBound ? 'Change binding' : 'Bind to store property'}
                >
                  <MdLink size={16} />
                </button>
                <div className="flex-1 join-item overflow-hidden">
                  <CodeEditor
                    value={isBound ? '' : (typeof value === 'string' ? value : JSON.stringify(value || {}, null, 2))}
                    language="json"
                    placeholder={isBound ? '(bound)' : '{}'}
                    disabled={isBound}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value);
                        onPropChange(name, parsed);
                      } catch {
                        onPropChange(name, e.target.value);
                      }
                    }}
                    padding={8}
                    style={{
                      fontSize: 12,
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                      minHeight: '60px',
                      opacity: isBound ? 0.5 : 1,
                    }}
                    data-color-mode="dark"
                  />
                </div>
              </div>
              <PropertyBindingDropdown
                componentId={componentId}
                onSelect={(binding) => handleBindingSelect(name, binding)}
                isOpen={openBindDropdown === name}
                onClose={() => setOpenBindDropdown(null)}
                anchorRef={{ current: bindButtonRefs.current[name] }}
              />
            </fieldset>
          </div>
        );

      default:
        return (
          <PropertyInput
            key={name}
            label={`${name}${required ? ' *' : ''}`}
            type="text"
            value={typeof value === 'object' ? JSON.stringify(value) : (value || '')}
            onChange={(v) => onPropChange(name, v)}
            showBindButton
            componentId={componentId}
          />
        );
    }
  };

  return (
    <>
      {regularProps.length > 0 && (
        <PropertyGroup title="Properties">
          {regularProps.map(renderPropertyEditor)}
        </PropertyGroup>
      )}
      
      {styleProps.length > 0 && (
        <PropertyGroup title="Style Properties">
          {styleProps.map(renderPropertyEditor)}
        </PropertyGroup>
      )}
      
      {customComponent.properties.length === 0 && (
        <div className="text-sm text-base-content/60 p-3">
          This component has no configurable properties
        </div>
      )}
    </>
  );
});

export default CustomComponentProperties;

