import PropertyInput from '../PropertyInput';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyGroup from '../PropertyGroup';
import PropertyIconPicker from '../PropertyIconPicker';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertySelect from '../PropertySelect';
import { componentStore } from '../../../stores/ComponentStore';

interface ListPropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const ListProperties = ({ componentType, props, onPropChange }: ListPropertiesProps) => {
  if (componentType === 'List.Accordion') {
    return (
      <>
        <PropertyGroup title="List Accordion">
          <PropertyInput
            label="ID"
            type="text"
            value={props.id || ''}
            onChange={(value) => onPropChange('id', value)}
            placeholder="accordion-1"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Title"
            type="text"
            value={props.title || ''}
            onChange={(value) => onPropChange('title', value)}
            placeholder="Accordion Title"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Description"
            type="text"
            value={props.description || ''}
            onChange={(value) => onPropChange('description', value)}
            placeholder="Description text"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyCheckbox
            label="Expanded"
            checked={typeof props.expanded === 'boolean' ? props.expanded : false}
            onChange={(value) => onPropChange('expanded', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.expanded === 'string' && props.expanded.includes('{') ? props.expanded : undefined}
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'List.AccordionGroup') {
    return (
      <PropertyGroup title="List Accordion Group">
        <PropertyInput
          label="Expanded ID"
          type="text"
          value={props.expandedId || ''}
          onChange={(value) => onPropChange('expandedId', value)}
          placeholder="accordion-1"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <p className="text-sm text-base-content/60">
          Container for managing multiple List.Accordion components.
        </p>
      </PropertyGroup>
    );
  }

  if (componentType === 'List.Icon') {
    return (
      <PropertyGroup title="List Icon">
        <PropertyIconPicker
          label="Icon"
          value={props.icon || ''}
          onChange={(value) => onPropChange('icon', value)}
          placeholder="Search icons..."
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <PropertyColorPicker
          label="Color"
          value={props.color || ''}
          onChange={(value) => onPropChange('color', value)}
          placeholder="#6200ee"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>
    );
  }

  if (componentType === 'List.Image') {
    return (
      <PropertyGroup title="List Image">
        <PropertyInput
          label="Image URL"
          type="text"
          value={props.source?.uri || ''}
          onChange={(value) => onPropChange('source', { uri: value })}
          placeholder="https://example.com/image.jpg"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>
    );
  }

  if (componentType === 'List.Item') {
    // Parse left/right render props to extract type and props
    const getComponentConfig = (renderProp: string | undefined): { type: string; props: Record<string, any> } => {
      if (!renderProp || typeof renderProp !== 'string' || renderProp.trim() === '') {
        return { type: 'none', props: {} };
      }

      // Match patterns like: (props) => <Avatar.Icon icon="account" size={40} />
      const avatarIconMatch = renderProp.match(/<Avatar\.Icon\s+([^/>]+)\s*\/?>/);
      const avatarImageMatch = renderProp.match(/<Avatar\.Image\s+([^/>]+)\s*\/?>/);
      const avatarTextMatch = renderProp.match(/<Avatar\.Text\s+([^/>]+)\s*\/?>/);
      const listIconMatch = renderProp.match(/<List\.Icon\s+([^/>]+)\s*\/?>/);
      const listImageMatch = renderProp.match(/<List\.Image\s+([^/>]+)\s*\/?>/);

      const extractProps = (propsString: string): Record<string, any> => {
        const props: Record<string, any> = {};
        // Extract icon="value"
        const iconMatch = propsString.match(/icon=["']([^"']+)["']/);
        if (iconMatch) props.icon = iconMatch[1];
        // Extract size={number}
        const sizeMatch = propsString.match(/size=\{(\d+)\}/);
        if (sizeMatch) props.size = parseInt(sizeMatch[1]);
        // Extract label="value"
        const labelMatch = propsString.match(/label=["']([^"']+)["']/);
        if (labelMatch) props.label = labelMatch[1];
        // Extract source={{ uri: "url" }}
        const sourceMatch = propsString.match(/source=\{\{\s*uri:\s*["']([^"']+)["']\s*\}\}/);
        if (sourceMatch) props.source = { uri: sourceMatch[1] };
        // Extract color (can be props.color or literal)
        const colorMatch = propsString.match(/color=(?:\{props\.color\}|["']([^"']+)["'])/);
        if (colorMatch && colorMatch[1]) props.color = colorMatch[1];

        return props;
      };

      if (avatarIconMatch) {
        return { type: 'avatar-icon', props: extractProps(avatarIconMatch[1]) };
      } else if (avatarImageMatch) {
        return { type: 'avatar-image', props: extractProps(avatarImageMatch[1]) };
      } else if (avatarTextMatch) {
        return { type: 'avatar-text', props: extractProps(avatarTextMatch[1]) };
      } else if (listIconMatch) {
        return { type: 'list-icon', props: extractProps(listIconMatch[1]) };
      } else if (listImageMatch) {
        return { type: 'list-image', props: extractProps(listImageMatch[1]) };
      }

      // If we have a non-empty string that doesn't match any pattern, still return 'none'
      return { type: 'none', props: {} };
    };

    const leftConfig = getComponentConfig(props.left);
    const rightConfig = getComponentConfig(props.right);

    const generateRenderProp = (type: string, componentProps: Record<string, any>): string | undefined => {
      if (type === 'none') return undefined;

      if (type === 'avatar-icon') {
        const icon = componentProps.icon || 'account';
        const size = componentProps.size || 40;
        const color = componentProps.color ? `color="${componentProps.color}"` : 'color={props.color}';
        return `(props) => <Avatar.Icon icon="${icon}" size={${size}} ${color} />`;
      } else if (type === 'avatar-image') {
        const uri = componentProps.source?.uri || 'https://picsum.photos/200';
        const size = componentProps.size || 40;
        return `(props) => <Avatar.Image source={{ uri: "${uri}" }} size={${size}} />`;
      } else if (type === 'avatar-text') {
        const label = componentProps.label || 'AB';
        const size = componentProps.size || 40;
        const color = componentProps.color ? `color="${componentProps.color}"` : 'color={props.color}';
        return `(props) => <Avatar.Text label="${label}" size={${size}} ${color} />`;
      } else if (type === 'list-icon') {
        const icon = componentProps.icon || 'folder';
        const color = componentProps.color ? `color="${componentProps.color}"` : 'color={props.color}';
        return `(props) => <List.Icon icon="${icon}" ${color} />`;
      } else if (type === 'list-image') {
        const uri = componentProps.source?.uri || 'https://picsum.photos/100';
        return `(props) => <List.Image source={{ uri: "${uri}" }} />`;
      }

      return undefined;
    };

    const handleLeftTypeChange = (type: string) => {
      if (type === 'none') {
        onPropChange('left', undefined);
      } else {
        const defaultProps: Record<string, any> = type.includes('avatar') ? { size: 40 } : {};
        if (type === 'list-icon') {
          defaultProps.icon = 'folder';
        } else if (type === 'list-image') {
          defaultProps.source = { uri: 'https://picsum.photos/100' };
        } else if (type === 'avatar-icon') {
          defaultProps.icon = 'account';
        } else if (type === 'avatar-text') {
          defaultProps.label = 'AB';
        } else if (type === 'avatar-image') {
          defaultProps.source = { uri: 'https://picsum.photos/200' };
        }
        const renderProp = generateRenderProp(type, defaultProps);
        onPropChange('left', renderProp);
      }
    };

    const handleRightTypeChange = (type: string) => {
      if (type === 'none') {
        onPropChange('right', undefined);
      } else {
        const defaultProps: Record<string, any> = type.includes('avatar') ? { size: 40 } : {};
        if (type === 'list-icon') {
          defaultProps.icon = 'folder';
        } else if (type === 'list-image') {
          defaultProps.source = { uri: 'https://picsum.photos/100' };
        } else if (type === 'avatar-icon') {
          defaultProps.icon = 'account';
        } else if (type === 'avatar-text') {
          defaultProps.label = 'AB';
        } else if (type === 'avatar-image') {
          defaultProps.source = { uri: 'https://picsum.photos/200' };
        }
        const renderProp = generateRenderProp(type, defaultProps);
        onPropChange('right', renderProp);
      }
    };

    const handleLeftPropChange = (key: string, value: any) => {
      const newProps = { ...leftConfig.props, [key]: value };
      const renderProp = generateRenderProp(leftConfig.type, newProps);
      onPropChange('left', renderProp);
    };

    const handleRightPropChange = (key: string, value: any) => {
      const newProps = { ...rightConfig.props, [key]: value };
      const renderProp = generateRenderProp(rightConfig.type, newProps);
      onPropChange('right', renderProp);
    };

    return (
      <>
        <PropertyGroup title="Content">
          <PropertyInput
            label="Title"
            type="text"
            value={props.title || ''}
            onChange={(value) => onPropChange('title', value)}
            placeholder="List Item"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Description"
            type="text"
            value={props.description || ''}
            onChange={(value) => onPropChange('description', value)}
            placeholder="Description text"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Left Icon/Avatar">
          <PropertySelect
            label="Component Type"
            value={leftConfig.type}
            onChange={handleLeftTypeChange}
            options={[
              { value: 'none', label: 'None' },
              { value: 'list-icon', label: 'List.Icon' },
              { value: 'avatar-icon', label: 'Avatar.Icon' },
              { value: 'avatar-image', label: 'Avatar.Image' },
              { value: 'avatar-text', label: 'Avatar.Text' },
              { value: 'list-image', label: 'List.Image' },
            ]}
          />
          
          {leftConfig.type === 'avatar-icon' && (
            <>
              <PropertyIconPicker
                label="Icon"
                value={leftConfig.props.icon || 'account'}
                onChange={(value) => handleLeftPropChange('icon', value)}
                placeholder="Search icons..."
              />
              <PropertyInput
                label="Size"
                type="number"
                value={leftConfig.props.size || 40}
                onChange={(value) => handleLeftPropChange('size', parseInt(value))}
                placeholder="40"
                min="16"
                max="128"
              />
              <PropertyColorPicker
                label="Color"
                value={leftConfig.props.color || ''}
                onChange={(value) => handleLeftPropChange('color', value)}
                placeholder="Uses theme color if empty"
              />
            </>
          )}

          {leftConfig.type === 'avatar-image' && (
            <>
              <PropertyInput
                label="Image URL"
                type="text"
                value={leftConfig.props.source?.uri || ''}
                onChange={(value) => handleLeftPropChange('source', { uri: value })}
                placeholder="https://example.com/avatar.jpg"
                showBindButton={true}
                componentId={componentStore.selectedComponentId || undefined}
              />
              <PropertyInput
                label="Size"
                type="number"
                value={leftConfig.props.size || 40}
                onChange={(value) => handleLeftPropChange('size', parseInt(value))}
                placeholder="40"
                min="16"
                max="128"
              />
            </>
          )}

          {leftConfig.type === 'avatar-text' && (
            <>
              <PropertyInput
                label="Label"
                type="text"
                value={leftConfig.props.label || 'AB'}
                onChange={(value) => handleLeftPropChange('label', value)}
                placeholder="AB"
                showBindButton={true}
                componentId={componentStore.selectedComponentId || undefined}
              />
              <PropertyInput
                label="Size"
                type="number"
                value={leftConfig.props.size || 40}
                onChange={(value) => handleLeftPropChange('size', parseInt(value))}
                placeholder="40"
                min="16"
                max="128"
              />
              <PropertyColorPicker
                label="Color"
                value={leftConfig.props.color || ''}
                onChange={(value) => handleLeftPropChange('color', value)}
                placeholder="Uses theme color if empty"
              />
            </>
          )}

          {leftConfig.type === 'list-icon' && (
            <>
              <PropertyIconPicker
                label="Icon"
                value={leftConfig.props.icon || 'folder'}
                onChange={(value) => handleLeftPropChange('icon', value)}
                placeholder="Search icons..."
              />
              <PropertyColorPicker
                label="Color"
                value={leftConfig.props.color || ''}
                onChange={(value) => handleLeftPropChange('color', value)}
                placeholder="Uses theme color if empty"
              />
            </>
          )}

          {leftConfig.type === 'list-image' && (
            <PropertyInput
              label="Image URL"
              type="text"
              value={leftConfig.props.source?.uri || ''}
              onChange={(value) => handleLeftPropChange('source', { uri: value })}
              placeholder="https://example.com/image.jpg"
              showBindButton={true}
              componentId={componentStore.selectedComponentId || undefined}
            />
          )}
        </PropertyGroup>

        <PropertyGroup title="Right Icon/Avatar">
          <PropertySelect
            label="Component Type"
            value={rightConfig.type}
            onChange={handleRightTypeChange}
            options={[
              { value: 'none', label: 'None' },
              { value: 'list-icon', label: 'List.Icon' },
              { value: 'avatar-icon', label: 'Avatar.Icon' },
              { value: 'avatar-image', label: 'Avatar.Image' },
              { value: 'avatar-text', label: 'Avatar.Text' },
              { value: 'list-image', label: 'List.Image' },
            ]}
          />
          
          {rightConfig.type === 'avatar-icon' && (
            <>
              <PropertyIconPicker
                label="Icon"
                value={rightConfig.props.icon || 'account'}
                onChange={(value) => handleRightPropChange('icon', value)}
                placeholder="Search icons..."
              />
              <PropertyInput
                label="Size"
                type="number"
                value={rightConfig.props.size || 40}
                onChange={(value) => handleRightPropChange('size', parseInt(value))}
                placeholder="40"
                min="16"
                max="128"
              />
              <PropertyColorPicker
                label="Color"
                value={rightConfig.props.color || ''}
                onChange={(value) => handleRightPropChange('color', value)}
                placeholder="Uses theme color if empty"
              />
            </>
          )}

          {rightConfig.type === 'avatar-image' && (
            <>
              <PropertyInput
                label="Image URL"
                type="text"
                value={rightConfig.props.source?.uri || ''}
                onChange={(value) => handleRightPropChange('source', { uri: value })}
                placeholder="https://example.com/avatar.jpg"
                showBindButton={true}
                componentId={componentStore.selectedComponentId || undefined}
              />
              <PropertyInput
                label="Size"
                type="number"
                value={rightConfig.props.size || 40}
                onChange={(value) => handleRightPropChange('size', parseInt(value))}
                placeholder="40"
                min="16"
                max="128"
              />
            </>
          )}

          {rightConfig.type === 'avatar-text' && (
            <>
              <PropertyInput
                label="Label"
                type="text"
                value={rightConfig.props.label || 'AB'}
                onChange={(value) => handleRightPropChange('label', value)}
                placeholder="AB"
                showBindButton={true}
                componentId={componentStore.selectedComponentId || undefined}
              />
              <PropertyInput
                label="Size"
                type="number"
                value={rightConfig.props.size || 40}
                onChange={(value) => handleRightPropChange('size', parseInt(value))}
                placeholder="40"
                min="16"
                max="128"
              />
              <PropertyColorPicker
                label="Color"
                value={rightConfig.props.color || ''}
                onChange={(value) => handleRightPropChange('color', value)}
                placeholder="Uses theme color if empty"
              />
            </>
          )}

          {rightConfig.type === 'list-icon' && (
            <>
              <PropertyIconPicker
                label="Icon"
                value={rightConfig.props.icon || 'folder'}
                onChange={(value) => handleRightPropChange('icon', value)}
                placeholder="Search icons..."
              />
              <PropertyColorPicker
                label="Color"
                value={rightConfig.props.color || ''}
                onChange={(value) => handleRightPropChange('color', value)}
                placeholder="Uses theme color if empty"
              />
            </>
          )}

          {rightConfig.type === 'list-image' && (
            <PropertyInput
              label="Image URL"
              type="text"
              value={rightConfig.props.source?.uri || ''}
              onChange={(value) => handleRightPropChange('source', { uri: value })}
              placeholder="https://example.com/image.jpg"
              showBindButton={true}
              componentId={componentStore.selectedComponentId || undefined}
            />
          )}
        </PropertyGroup>

        <PropertyGroup title="State">
          <PropertyCheckbox
            label="Disabled"
            checked={typeof props.disabled === 'boolean' ? props.disabled : false}
            onChange={(value) => onPropChange('disabled', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.disabled === 'string' && props.disabled.includes('{') ? props.disabled : undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Appearance">
          <PropertyColorPicker
            label="Ripple Color"
            value={props.rippleColor || ''}
            onChange={(value) => onPropChange('rippleColor', value)}
            placeholder="#rgba(0, 0, 0, .32)"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyCheckbox
            label="Borderless"
            checked={typeof props.borderless === 'boolean' ? props.borderless : false}
            onChange={(value) => onPropChange('borderless', value)}
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
            bindingValue={typeof props.borderless === 'string' && props.borderless.includes('{') ? props.borderless : undefined}
          />
        </PropertyGroup>

        <PropertyGroup title="Text Configuration">
          <PropertyInput
            label="Title Lines"
            type="number"
            value={props.titleNumberOfLines || ''}
            onChange={(value) => onPropChange('titleNumberOfLines', value)}
            placeholder="1"
            min="1"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Description Lines"
            type="number"
            value={props.descriptionNumberOfLines || ''}
            onChange={(value) => onPropChange('descriptionNumberOfLines', value)}
            placeholder="2"
            min="1"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Title Ellipsize Mode"
            type="text"
            value={props.titleEllipsizeMode || ''}
            onChange={(value) => onPropChange('titleEllipsizeMode', value)}
            placeholder="tail, head, middle, clip"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Description Ellipsize Mode"
            type="text"
            value={props.descriptionEllipsizeMode || ''}
            onChange={(value) => onPropChange('descriptionEllipsizeMode', value)}
            placeholder="tail, head, middle, clip"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Title Max Font Size Multiplier"
            type="number"
            value={props.titleMaxFontSizeMultiplier || ''}
            onChange={(value) => onPropChange('titleMaxFontSizeMultiplier', value)}
            placeholder="1.5"
            step="0.1"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Description Max Font Size Multiplier"
            type="number"
            value={props.descriptionMaxFontSizeMultiplier || ''}
            onChange={(value) => onPropChange('descriptionMaxFontSizeMultiplier', value)}
            placeholder="1.5"
            step="0.1"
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
            placeholder="Accessible label"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Accessibility Hint"
            type="text"
            value={props.accessibilityHint || ''}
            onChange={(value) => onPropChange('accessibilityHint', value)}
            placeholder="Hint text"
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
          <PropertyInput
            label="Accessibility Role"
            type="text"
            value={props.accessibilityRole || ''}
            onChange={(value) => onPropChange('accessibilityRole', value)}
            placeholder="button, link, etc."
            showBindButton={true}
            componentId={componentStore.selectedComponentId || undefined}
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'List.Section') {
    return (
      <PropertyGroup title="List Section">
        <PropertyInput
          label="Title"
          type="text"
          value={props.title || ''}
          onChange={(value) => onPropChange('title', value)}
          placeholder="Section Title"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
        <p className="text-sm text-base-content/60">
          Container for grouping related list items.
        </p>
      </PropertyGroup>
    );
  }

  if (componentType === 'List.Subheader') {
    return (
      <PropertyGroup title="List Subheader">
        <PropertyInput
          label="Text"
          type="text"
          value={props.children || ''}
          onChange={(value) => onPropChange('children', value)}
          placeholder="Subheader"
          showBindButton={true}
          componentId={componentStore.selectedComponentId || undefined}
        />
      </PropertyGroup>
    );
  }

  return null;
};

export default ListProperties;

