import { observer } from 'mobx-react-lite';
import { useState, useEffect } from 'react';
import { MdClose } from 'react-icons/md';
import { uiStore } from '../stores/UIStore';
import { componentStore } from '../stores/ComponentStore';
import { showToast } from '../utils/toast';

const DEFAULT_COMPONENT_CODE = `import React from 'react';
import { View, ViewStyle, TextStyle } from 'react-native';
import { Text } from 'react-native-paper';

interface MyComponentProps {
  title: string;
  subtitle?: string;
  containerStyle?: ViewStyle;
  titleStyle?: TextStyle;
}

const MyComponent = ({
  title,
  subtitle,
  containerStyle,
  titleStyle,
}: MyComponentProps) => {
  return (
    <View style={containerStyle}>
      <Text style={titleStyle}>{title}</Text>
      {subtitle && <Text>{subtitle}</Text>}
    </View>
  );
};

export default MyComponent;
`;

const CustomComponentModal = observer(() => {
  const { isOpen } = uiStore.customComponentModal;
  
  const [name, setName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      setName('');
    }
  }, [isOpen]);

  const validatePascalCase = (value: string): boolean => {
    const pascalCaseRegex = /^[A-Z][a-zA-Z0-9]*$/;
    return pascalCaseRegex.test(value);
  };

  const isNameDuplicate = (value: string): boolean => {
    return componentStore.customComponents.some(
      c => c.name.toLowerCase() === value.toLowerCase()
    );
  };

  const handleCreate = async () => {
    if (!name.trim()) {
      showToast('Please enter a component name', 'error');
      return;
    }

    if (!validatePascalCase(name.trim())) {
      showToast('Component name must be PascalCase (e.g., MyComponent)', 'error');
      return;
    }

    if (isNameDuplicate(name.trim())) {
      showToast('A component with this name already exists', 'error');
      return;
    }

    setIsCreating(true);
    try {
      // Generate default code with the component name
      const defaultCode = DEFAULT_COMPONENT_CODE.replace(/MyComponent/g, name.trim());
      
      // Create the component with default code
      const result = await componentStore.createCodeBasedCustomComponent({
        name: name.trim(),
        draftCode: defaultCode,
        properties: [
          { name: 'title', type: 'string', required: true, tsType: 'string' },
          { name: 'subtitle', type: 'string', required: false, tsType: 'string' },
          { name: 'containerStyle', type: 'style', required: false, tsType: 'ViewStyle' },
          { name: 'titleStyle', type: 'style', required: false, tsType: 'TextStyle' },
        ],
        acceptsChildren: false,
      });

      showToast('Component created successfully!', 'success');
      uiStore.closeCustomComponentModal();
      
      // Switch to the new component in the editor
      if (result.id) {
        uiStore.setActiveResource('component', result.id);
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to create component';
      showToast(errorMessage, 'error');
    } finally {
      setIsCreating(false);
    }
  };

  const handleClose = () => {
    if (!isCreating) {
      uiStore.closeCustomComponentModal();
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !isCreating) {
      handleClose();
    }
  };

  if (!isOpen) return null;

  const isValid = name.trim() && validatePascalCase(name.trim()) && !isNameDuplicate(name.trim());

  return (
    <dialog className="modal modal-open" onClick={handleOverlayClick}>
      <div className="modal-box max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">Create Custom Component</h3>
          <button
            className="btn btn-ghost btn-square btn-sm"
            onClick={handleClose}
            disabled={isCreating}
          >
            <MdClose size={20} />
          </button>
        </div>

        {/* Usage info */}
        <p className="text-sm text-base-content/70 mb-4">
          {componentStore.customComponentsCount}/5 custom components used.
        </p>

        {/* Component Name */}
        <fieldset className="fieldset w-full">
          <legend className="fieldset-legend">
            Component Name <span className="text-error">*</span>
          </legend>
          <input
            type="text"
            placeholder="e.g., TodoItem, FancyCard"
            className={`input w-full ${
              name && !validatePascalCase(name) ? 'input-error' : 
              name && isNameDuplicate(name) ? 'input-error' : ''
            }`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isCreating}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter' && isValid && !isCreating) {
                handleCreate();
              }
            }}
          />
          <label className="label">
            <span className="label-text-alt text-xs">
              {name && !validatePascalCase(name) 
                ? 'Must be PascalCase: start with capital letter (e.g., MyComponent)'
                : name && isNameDuplicate(name)
                ? 'A component with this name already exists'
                : 'Must be PascalCase (e.g., TodoItem, FancyCard)'}
            </span>
          </label>
        </fieldset>

        {/* Footer */}
        <div className="modal-action mt-6">
          <button
            className="btn btn-ghost"
            onClick={handleClose}
            disabled={isCreating}
          >
            Cancel
          </button>
          <button
            className="btn btn-primary w-24"
            onClick={handleCreate}
            disabled={isCreating || !isValid}
          >
            {isCreating ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
              </>
            ) : (
              'Create'
            )}
          </button>
        </div>
      </div>
      <form method="dialog" className="modal-backdrop" onClick={handleClose}>
        <button>close</button>
      </form>
    </dialog>
  );
});

export default CustomComponentModal;
