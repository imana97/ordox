# Adding React Native Paper Components

This guide provides step-by-step instructions for adding new React Native Paper components to the component builder.

## Prerequisites

Before adding a component, consult the `frontend/docs/paper-component-ref.md` file to understand:
- Available props for the component
- Default values
- Whether the component accepts children (has a `children` prop)
- Sub-components (e.g., Card.Content, Card.Actions, RadioButton.Group, RadioButton.Item)

## Step-by-Step Process

### 1. Update ComponentStore.ts

Add component definitions to the `availableComponents` array in `/frontend/src/stores/ComponentStore.ts`.

**Important Rules:**
- Keep Layout components (View, ScrollView) at the top
- Sort Paper Components alphabetically by `displayName`
- Set `acceptsChildren: true` ONLY if the component has a `children` prop in the Paper documentation
- Include ALL props from the `paper-component-ref.md` documentation in `defaultProps`
- Each prop should have its documented default value or sensible defaults
- Use empty string `''` for string props, `false` for booleans, `0` for numbers, `undefined` for optional objects/functions
- The `style` prop is ALWAYS included (typically `{}`)
- For components with `requiredParent`, specify an array of valid parent component types
- For components that can ONLY be placed at root level (like Modal), set `onlyRoot: true`

**Example - Adding RadioButton components:**

```typescript
{
  id: 'radiobutton',
  type: 'RadioButton',
  displayName: 'RadioButton',
  category: 'Paper Components',
  acceptsChildren: false,
  requiredParent: ['RadioButton.Group'],
  defaultProps: {
    value: 'option',
    status: undefined,
    disabled: false,
    onPress: undefined,
    uncheckedColor: undefined,
    color: undefined,
    testID: undefined,
  },
},
{
  id: 'radiobutton-group',
  type: 'RadioButton.Group',
  displayName: 'RadioButton.Group',
  category: 'Paper Components',
  acceptsChildren: true,  // Has children prop
  defaultProps: {
    onValueChange: undefined,
    value: '',
  },
},
{
  id: 'radiobutton-item',
  type: 'RadioButton.Item',
  displayName: 'RadioButton.Item',
  category: 'Paper Components',
  acceptsChildren: false,  // No children prop
  requiredParent: ['RadioButton.Group'],
  defaultProps: {
    value: 'option',
    label: 'Radio Option',
    disabled: false,
    onPress: undefined,
    onLongPress: undefined,
    labelStyle: {},
    labelVariant: undefined,
    labelMaxFontSizeMultiplier: undefined,
    position: 'trailing',
    mode: undefined,
    status: undefined,
    color: undefined,
    uncheckedColor: undefined,
    rippleColor: undefined,
    background: undefined,
    accessibilityLabel: undefined,
    hitSlop: undefined,
    style: {},
    testID: undefined,
  },
},
```

### 2. Create Component Renderer File

Create a new file in `/frontend/src/components/paper-components/[ComponentName].tsx`.

**Template:**

```typescript
import { ComponentName } from 'react-native-paper';

interface ComponentProps {
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
}

// For components that accept children
export const renderComponentName = ({ props, childrenElements }: ComponentProps) => {
  return (
    <ComponentName
      prop1={props.prop1 || 'default'}
      prop2={props.prop2}
      disabled={props.disabled}
      onPress={props.onPress || (() => {})}
      style={props.style}
    >
      {childrenElements}
    </ComponentName>
  );
};

// For components that do NOT accept children
export const renderComponentNameItem = ({ props }: ComponentProps) => {
  return (
    <ComponentName.Item
      value={props.value || 'option'}
      label={props.label || 'Label'}
      disabled={props.disabled}
      color={props.color}
      style={props.style}
    />
  );
};
```

**Key Points:**
- Simple, clean render functions
- Pass ALL props from `props` object to the Paper component
- Use `props.propName` to access each prop (NOT destructuring)
- Provide sensible defaults for required props using `||` operator
- For event handlers (onPress, onValueChange, onDismiss), provide empty function: `props.onPress || (() => {})`
- For string props with defaults: `props.mode || 'text'`
- For optional props, pass directly: `props.disabled`, `props.color`, `props.testID`
- For props with undefined as default, use: `props.icon || undefined` or just `props.icon`
- Components that accept children receive `childrenElements` and render it
- Selection and styling are handled automatically by CanvasComponent.tsx

### 3. Update CanvasComponent.tsx

Add imports and switch cases for your new components.

**Add import at the top:**

```typescript
import { 
  renderRadioButton, 
  renderRadioButtonAndroid,
  renderRadioButtonIOS,
  renderRadioButtonGroup, 
  renderRadioButtonItem 
} from './paper-components/RadioButton';
```

**Add cases to the switch statement inside `renderComponent()`:**

```typescript
case 'RadioButton':
  return (
    <div style={wrapperStyle}>
      {renderRadioButton({ props: mergedProps })}
    </div>
  );

case 'RadioButton.Android':
  return (
    <div style={wrapperStyle}>
      {renderRadioButtonAndroid({ props: mergedProps })}
    </div>
  );

case 'RadioButton.IOS':
  return (
    <div style={wrapperStyle}>
      {renderRadioButtonIOS({ props: mergedProps })}
    </div>
  );

case 'RadioButton.Group':
  return (
    <div style={wrapperStyle}>
      {renderRadioButtonGroup({ props: mergedProps, childrenElements })}
    </div>
  );

case 'RadioButton.Item':
  return (
    <div style={wrapperStyle}>
      {renderRadioButtonItem({ props: mergedProps })}
    </div>
  );
```

**Important Notes:** 
- Use `mergedProps` NOT `props` (mergedProps includes event handlers from component.events)
- `wrapperStyle` handles selection outline automatically
- Components that accept children need `childrenElements` passed
- Each case must be wrapped with `<div style={wrapperStyle}>`
- Sort cases alphabetically to match the imports order

### 4. Create Properties Component File

Create a new file in `/frontend/src/components/properties-components/paper/[ComponentName]Properties.tsx`.

**Template for components with multiple sub-components:**

```typescript
import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertyGroup from '../PropertyGroup';

interface ComponentPropertiesProps {
  componentType: string;
  props: Record<string, any>;
  onPropChange: (propName: string, value: any) => void;
}

const ComponentProperties = ({ componentType, props, onPropChange }: ComponentPropertiesProps) => {
  if (componentType === 'ComponentName.Group') {
    return (
      <PropertyGroup title="Component Group">
        <PropertyInput
          label="Value"
          type="text"
          value={props.value || ''}
          onChange={(value) => onPropChange('value', value)}
          placeholder="option1"
        />
      </PropertyGroup>
    );
  }

  if (componentType === 'ComponentName' || componentType === 'ComponentName.Android') {
    return (
      <>
        <PropertyGroup title={componentType}>
          <PropertyInput
            label="Value"
            type="text"
            value={props.value || ''}
            onChange={(value) => onPropChange('value', value)}
            placeholder="option"
          />
          <PropertySelect
            label="Status"
            value={props.status || ''}
            onChange={(value) => onPropChange('status', value)}
            options={[
              { value: '', label: 'Auto' },
              { value: 'checked', label: 'Checked' },
              { value: 'unchecked', label: 'Unchecked' },
            ]}
          />
          <PropertyCheckbox
            label="Disabled"
            checked={props.disabled || false}
            onChange={(checked) => onPropChange('disabled', checked)}
          />
        </PropertyGroup>

        <PropertyGroup title="Colors">
          <PropertyInput
            label="Color"
            type="text"
            value={props.color || ''}
            onChange={(value) => onPropChange('color', value)}
            placeholder="#6200ee"
          />
        </PropertyGroup>
      </>
    );
  }

  if (componentType === 'ComponentName.Item') {
    return (
      <PropertyGroup title="Component Item">
        <PropertyInput
          label="Label"
          type="text"
          value={props.label || ''}
          onChange={(value) => onPropChange('label', value)}
          placeholder="Label"
        />
        <PropertyCheckbox
          label="Disabled"
          checked={props.disabled || false}
          onChange={(checked) => onPropChange('disabled', checked)}
        />
      </PropertyGroup>
    );
  }

  return null;
};

export default ComponentProperties;
```

**Template for simple components:**

```typescript
import PropertyInput from '../PropertyInput';
import PropertyCheckbox from '../PropertyCheckbox';
import PropertySelect from '../PropertySelect';

interface ComponentPropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const ComponentProperties = ({ props, onPropChange }: ComponentPropertiesProps) => {
  return (
    <>
      <PropertyInput
        label="Label"
        type="text"
        value={props.label || ''}
        onChange={(value) => onPropChange('label', value)}
        placeholder="Label"
      />
      <PropertySelect
        label="Mode"
        value={props.mode || 'default'}
        onChange={(value) => onPropChange('mode', value)}
        options={[
          { value: 'option1', label: 'Option 1' },
          { value: 'option2', label: 'Option 2' },
        ]}
      />
      <PropertyCheckbox
        label="Disabled"
        checked={props.disabled || false}
        onChange={(checked) => onPropChange('disabled', checked)}
      />
    </>
  );
};

export default ComponentProperties;
```

**Available Property Components:**
- `<PropertyInput>` - Text/number inputs (type: 'text', 'number', 'email', etc.)
- `<PropertySelect>` - Dropdown selects with options array
- `<PropertyCheckbox>` - Checkboxes for boolean values
- `<PropertyColorPicker>` - Color picker input
- `<PropertyIconPicker>` - Icon picker from Material Community Icons
- `<PropertyGroup>` - Groups related properties with optional title

**Key Patterns:**
- For components with multiple variants, use `if` statements checking `componentType`
- For simple single components, no `componentType` check needed
- Use `PropertyGroup` to organize related properties (especially for components with many props)
- Always provide defaults: `props.value || ''`, `props.disabled || false`
- Number inputs need `parseInt()` or `parseFloat()`: `onChange={(value) => onPropChange('elevation', parseInt(value))}`
- For optional inputs, use empty string as default: `props.testID || ''`

### 5. Update PropertiesPanel.tsx

Add import and integration for your properties component.

**Step 1: Add import at the top (around line 9-18):**

```typescript
import ComponentProperties from './properties-components/paper/ComponentProperties';
```

**Step 2: Add to `isPaperComponent` check (around line 147):**

```typescript
const isPaperComponent = selectedComponent.type.startsWith('Card') || 
  selectedComponent.type.startsWith('Dialog') ||
  selectedComponent.type.startsWith('RadioButton') ||
  selectedComponent.type.startsWith('ToggleButton') ||
  selectedComponent.type.startsWith('Avatar') ||
  selectedComponent.type.startsWith('List') ||
  selectedComponent.type.startsWith('ComponentName') ||  // Add this line
  ['Button', 'TextInput', 'Text', 'Title', 'Paragraph', 'IconButton', 'Switch', 'Checkbox', 'Divider', 'Surface', 'Modal', 'Searchbar'].includes(selectedComponent.type);
```

**Step 3: Add to `renderComponentSpecificProps()` function (around line 163-210):**

For components with multiple sub-components (use `componentType` prop):
```typescript
// ComponentName components
if (type.startsWith('ComponentName')) {
  return <ComponentProperties componentType={type} props={props} onPropChange={handlePropChange} />;
}
```

For simple single components (no `componentType` prop):
```typescript
// ComponentName component
if (type === 'ComponentName') {
  return <ComponentProperties props={props} onPropChange={handlePropChange} />;
}
```

**Integration Patterns:**
- **Multi-variant components** (RadioButton, Card, Dialog, List): Use `componentType={type}` prop and check with `.startsWith()`
- **Simple components** (Button, Modal, Searchbar): No `componentType` prop and check with exact match
- Sort alphabetically in both `isPaperComponent` and `renderComponentSpecificProps()` for consistency

### 6. Add Event Handlers (Optional)

If your component has interactive events (onPress, onValueChange, onDismiss, etc.), add them to `/frontend/src/config/componentEvents.ts`.

**Example for RadioButton components:**

```typescript
export const COMPONENT_EVENTS: Record<string, ComponentEvent[]> = {
  // ... existing components
  'RadioButton': [
    {
      name: 'onPress',
      description: 'Callback function called when radio button is pressed',
      defaultCode: '() => {\n  console.log("Radio button pressed");\n}',
    },
  ],
  'RadioButton.Group': [
    {
      name: 'onValueChange',
      description: 'Callback function called when the selected value changes',
      defaultCode: '(value) => {\n  console.log("Selected value:", value);\n}',
    },
  ],
  'RadioButton.Item': [
    {
      name: 'onPress',
      description: 'Callback function called when the item is pressed',
      defaultCode: '() => {\n  console.log("Radio item pressed");\n}',
    },
  ],
};
```

**Common Event Patterns:**
- `onPress`: User taps/clicks the component
- `onValueChange`: Value/selection changes (for inputs, selectors)
- `onChangeText`: Text input changes
- `onDismiss`: Modal/dialog is dismissed
- `onLongPress`: User long-presses the component

**Important:**
- Event handlers are stored as code strings in `component.events`
- CanvasComponent.tsx automatically merges event handlers into `mergedProps`
- Event handlers are editable in the EventEditor panel when component is selected

### 7. Test Your Component

After implementation, test the following:

- [ ] Component appears in the palette under "Paper Components"
- [ ] Component is alphabetically sorted in the palette
- [ ] Component can be dragged onto the canvas
- [ ] Component can be selected (shows blue outline with shadow)
- [ ] If accepts children: Can drop other components inside
- [ ] If has requiredParent: Cannot be dropped outside valid parent
- [ ] Properties Panel shows component-specific props when selected
- [ ] Props can be edited and updates are reflected on canvas in real-time
- [ ] Style editor shows JSON editor for style prop
- [ ] Event editor shows available events (if any were configured)
- [ ] Component displays correctly with various prop values
- [ ] Component respects theme colors and dark mode
- [ ] Component exports correctly to code (click Export in TopBar)

## Determining if Component Accepts Children

According to `paper-component-ref.md`, a component accepts children if:

1. It has a `children` prop listed in its prop table
2. The `children` prop type is `React.ReactNode` or similar
3. The component is designed to wrap other components

**Examples:**
- ✅ `RadioButton.Group`: Has `children: React.ReactNode` (Required) → `acceptsChildren: true`
- ✅ `Card`: Has `children: React.ReactNode` (Required) → `acceptsChildren: true`
- ✅ `Dialog.Content`: Container for dialog content → `acceptsChildren: true`
- ❌ `RadioButton.Item`: No children prop, uses `label` → `acceptsChildren: false`
- ❌ `Button`: Has `children` but only for label text (string) → `acceptsChildren: false`
- ❌ `Avatar.Icon`: Display component, no children → `acceptsChildren: false`

## Common Patterns

### Container Components (Accept Children)
Examples: Card, Dialog, RadioButton.Group, ToggleButton.Group, List.Section

**Pattern:**
```typescript
export const renderContainer = ({ props, childrenElements }: ComponentProps) => {
  return (
    <Container
      value={props.value || ''}
      onValueChange={props.onValueChange || (() => {})}
      style={props.style}
    >
      {childrenElements}
    </Container>
  );
};
```

### Display/Interactive Components (No Children)
Examples: Button, RadioButton.Item, Avatar.Icon, Text, Searchbar

**Pattern:**
```typescript
export const renderComponent = ({ props }: ComponentProps) => {
  return (
    <Component
      label={props.label || 'Default Label'}
      value={props.value || ''}
      disabled={props.disabled}
      onPress={props.onPress || (() => {})}
      color={props.color}
      icon={props.icon || undefined}
      style={props.style}
    />
  );
};
```

### Components with Text Content
Examples: Button, Dialog.Title, Text

**Pattern:**
```typescript
export const renderTextComponent = ({ props, childrenElements }: ComponentProps) => {
  return (
    <Component style={props.style}>
      {childrenElements || props.children || 'Default Text'}
    </Component>
  );
};
```

## Reference Implementations

**Good examples to reference:**
- `/frontend/src/components/paper-components/RadioButton.tsx` - Multiple sub-components with clean patterns
- `/frontend/src/components/paper-components/ToggleButton.tsx` - Simple, minimal implementations
- `/frontend/src/components/paper-components/Card.tsx` - Complex component family with many sub-components
- `/frontend/src/components/paper-components/Dialog.tsx` - Mix of containers and display components
- `/frontend/src/components/properties-components/paper/RadioButtonProperties.tsx` - Comprehensive properties with PropertyGroup
- `/frontend/src/components/properties-components/paper/ButtonProperties.tsx` - Simple single-component properties
- `/frontend/src/components/properties-components/paper/CardProperties.tsx` - Switch-based multi-component properties

## Troubleshooting

**Component doesn't show in palette:**
- Verify `category: 'Paper Components'` is set in ComponentStore.ts
- Check component is in `availableComponents` array
- Ensure alphabetical sorting (should be after previous component, before next)
- Clear browser cache and reload

**Can't drop children into component:**
- Ensure `acceptsChildren: true` in ComponentStore.ts
- Verify `childrenElements` parameter is included in render function signature
- Check `childrenElements` is rendered in JSX: `{childrenElements}`
- Ensure switch case in CanvasComponent.tsx passes `childrenElements`

**Props not updating on canvas:**
- Verify props are accessed via `props` object, not destructured
- Check Properties component is imported in PropertiesPanel.tsx
- Ensure component type is in `isPaperComponent` check
- Verify `handlePropChange` is called with correct prop name
- Check render function in paper-components uses `props.propName`
- Use `mergedProps` in CanvasComponent.tsx switch cases, not `props`

**Selection doesn't work:**
- Selection is automatic via `wrapperStyle` in CanvasComponent.tsx
- Ensure switch case wraps component with `<div style={wrapperStyle}>`
- No special handling needed in render functions

**Component not exporting correctly:**
- Check CodeGenerator.ts has case for component type (or falls back to generic)
- Verify component props are standard React Native props
- Test with simple props first, then add complex props

**Events not working:**
- Ensure event is defined in `/frontend/src/config/componentEvents.ts`
- Use `mergedProps` in CanvasComponent.tsx (contains merged event handlers)
- Provide fallback function in render: `props.onPress || (() => {})`
- Check event is listed in EventEditor for the component

**Theme colors not applying:**
- React Native Paper components automatically use theme from ThemeStore
- No manual theme handling needed in render functions
- Test with theme switcher in TopBar

## Post-Implementation Guidelines

After completing the implementation:

1. **Build Verification (Optional)**: Only run `npm run build` if specifically requested or if you want to verify compilation
   - Run from frontend folder: `cd frontend && npm run build`
2. **Do NOT run the application** (no `npm run dev`) unless explicitly requested by the user
3. **Do NOT create documentation files** (no markdown files, READMEs, or other docs after implementation)
4. **Provide brief confirmation** - A simple checklist or summary is sufficient

## Implementation Checklist

When adding a new Paper component, follow this checklist:

- [ ] Step 1: Added component definition(s) to ComponentStore.ts `availableComponents`
- [ ] Step 2: Created render function(s) in `/frontend/src/components/paper-components/[ComponentName].tsx`
- [ ] Step 3: Added imports and switch cases to CanvasComponent.tsx
- [ ] Step 4: Created properties component in `/frontend/src/components/properties-components/paper/[ComponentName]Properties.tsx`
- [ ] Step 5: Updated PropertiesPanel.tsx (import, `isPaperComponent`, `renderComponentSpecificProps`)
- [ ] Step 6: (Optional) Added event handlers to `/frontend/src/config/componentEvents.ts`
- [ ] Step 7: Tested all functionality using checklist above

## Quick Reference

**File Locations:**
- Component definitions: `/frontend/src/stores/ComponentStore.ts`
- Render functions: `/frontend/src/components/paper-components/[ComponentName].tsx`
- Canvas integration: `/frontend/src/components/CanvasComponent.tsx`
- Properties UI: `/frontend/src/components/properties-components/paper/[ComponentName]Properties.tsx`
- Properties integration: `/frontend/src/components/PropertiesPanel.tsx`
- Event definitions: `/frontend/src/config/componentEvents.ts`

**Key Principles:**
- Use `props.propName` NOT destructuring in render functions
- Use `mergedProps` NOT `props` in CanvasComponent.tsx switch cases
- Always wrap with `<div style={wrapperStyle}>` in switch cases
- Pass `childrenElements` for components that accept children
- Sort alphabetically everywhere for consistency
- Provide sensible defaults with `||` operator
