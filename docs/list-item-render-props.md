# List.Item Render Props Enhancement

## Overview

Enhanced List.Item to support Avatar components (Avatar.Icon, Avatar.Image, Avatar.Text) in addition to List.Icon and List.Image for the left/right render props. This enables richer UI patterns like user lists with avatars, messaging conversations, and contact lists.

## What Changed

### 1. Component Definitions (ComponentStore.ts)

**List.Item**:
- Changed `acceptsChildren: true` → `acceptsChildren: false`
- Removed `maxChildren: 2`
- Added `left: undefined` and `right: undefined` to defaultProps

**List.Icon & List.Image**:
- Removed `requiredParent: ['List.Item']` restriction
- These components can now be used anywhere

### 2. Canvas Renderer (List.tsx)

**Before**: Children-based approach
```typescript
// First child becomes left, second becomes right
const leftComponent = childrenArray[0] ? () => childrenArray[0] : undefined;
const rightComponent = childrenArray[1] ? () => childrenArray[1] : undefined;
```

**After**: Function string evaluation
```typescript
// Parse left/right if they are function strings
let leftComponent = undefined;
let rightComponent = undefined;

if (props.left && typeof props.left === 'string') {
  try {
    leftComponent = eval(`(${props.left})`);
  } catch (e) {
    console.error('Failed to parse left render prop:', e);
  }
}
```

### 3. Properties Panel (ListProperties.tsx)

Added comprehensive render prop editor with:
- Dropdown to select component type (None, List.Icon, Avatar.Icon, Avatar.Image, Avatar.Text, List.Image)
- Context-aware property editors based on selected type
- Automatic generation of render prop function strings
- Support for icon selection, size, color, image URLs, and labels

### 4. Code Generator (CodeGenerator.ts)

**No changes needed** - Already supported:
- Detects arrow functions in string props (lines 427-435)
- Extracts component references from render prop strings for imports (lines 137-151)
- Outputs function strings as raw JSX expressions

### 5. Component Reference (componentReference.json)

Updated List.Item documentation to clarify that left/right can use Avatar components:
```json
"left": {
  "description": "Callback returning React element for left side. Use Avatar.Icon, Avatar.Image, Avatar.Text, List.Icon, or List.Image"
}
```

## Usage

### In Builder UI

1. Select a List.Item component
2. In Properties Panel, find "Left Icon/Avatar" or "Right Icon/Avatar" section
3. Choose component type from dropdown:
   - **None**: No left/right element
   - **List.Icon**: Material icon with theme color
   - **Avatar.Icon**: Circular avatar with icon
   - **Avatar.Image**: Circular avatar with image
   - **Avatar.Text**: Circular avatar with initials
   - **List.Image**: Square/rectangular image

4. Configure properties based on type:
   - **Icon types**: Icon name, size, color
   - **Image types**: Image URL, size
   - **Text type**: Label text, size, color

### Generated Code Examples

**Avatar.Icon (left)**:
```tsx
<List.Item
  title="John Doe"
  description="Software Engineer"
  left={(props) => <Avatar.Icon icon="account" size={40} color={props.color} />}
/>
```

**Avatar.Image (left) + List.Icon (right)**:
```tsx
<List.Item
  title="Jane Smith"
  description="Online"
  left={(props) => <Avatar.Image source={{ uri: "https://example.com/avatar.jpg" }} size={40} />}
  right={(props) => <List.Icon icon="chevron-right" color={props.color} />}
/>
```

**Avatar.Text (left)**:
```tsx
<List.Item
  title="Alice Johnson"
  description="Last seen 2 hours ago"
  left={(props) => <Avatar.Text label="AJ" size={40} color={props.color} />}
/>
```

## Technical Details

### Render Prop Format

All render props are stored as function strings:
```typescript
left: '(props) => <Avatar.Icon icon="account" size={40} color={props.color} />'
```

These strings are:
1. Evaluated at runtime in the canvas using `eval()` (safe in builder context)
2. Parsed by the properties panel to extract type and props
3. Output directly as JSX expressions in code generation

### Color Handling

The `color` prop can be:
- **Theme color**: `color={props.color}` (uses color passed by List.Item from theme)
- **Custom color**: `color="#ff5722"` (uses specific color)

The properties panel shows "Uses theme color if empty" when no custom color is set.

### Security Note

The canvas uses `eval()` to parse function strings. This is acceptable because:
- Runs only in the builder (not production apps)
- Input is controlled by the property editor (not user-generated)
- Generated code doesn't use `eval()` (outputs proper JSX)

## Backward Compatibility

**Breaking Change**: Existing List.Item components that used children (List.Icon, List.Image) will need to be migrated. The children-based approach no longer works.

**Migration**: 
- Old apps with List.Item children will not display left/right content correctly
- Users need to re-configure using the new properties panel UI
- Consider adding a migration script if many existing apps use this pattern

## Benefits

1. **Richer UI**: Avatars provide better visual hierarchy than icons
2. **Consistent API**: Follows React Native Paper's actual API
3. **Flexibility**: Supports all avatar types and list icon/image types
4. **Visual Editing**: Full property editor support (no manual code needed)
5. **Clean Code**: Generated code uses proper render props (not children hack)

## Future Enhancements

1. **Custom render props**: Allow users to write custom JSX in a code editor
2. **More components**: Support Badge, Chip, or other components in render props
3. **Drag-and-drop**: Allow dragging Avatar components into left/right slots
4. **Preview improvement**: Show avatar/icon preview in properties panel
5. **Migration tool**: Auto-convert old children-based List.Item to new format

