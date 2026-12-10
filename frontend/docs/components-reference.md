# Complete Component Reference

This page provides a comprehensive API reference for all React Native Paper components available in Ordox. For component usage and examples, see the [Component Overview](components-overview).

## Quick Navigation

- [Layout Components](#layout-components)
- [Paper Components](#paper-components)
  - [Core Components](#core-components)
  - [Typography](#typography)
  - [Avatar](#avatar)
  - [List](#list)
  - [DataTable](#datatable)
  - [Drawer](#drawer)
  - [Layout & Navigation](#layout--navigation)
  - [Advanced FAB](#advanced-fab)
  - [Utility](#utility)

---

## Layout Components

### View

Container component for building UI layouts.

| Prop | Type | Description |
|------|------|-------------|
| `style` | ViewStyle | Flexbox layout, colors, spacing, borders |
| `children` | ReactNode | Child components |

**Styling Properties** (via `style` prop):
- Layout: `flexDirection`, `justifyContent`, `alignItems`, `flex`, `flexWrap`
- Spacing: `padding`, `margin`, `paddingHorizontal`, `paddingVertical`, etc.
- Colors: `backgroundColor`, `borderColor`
- Borders: `borderWidth`, `borderRadius`, `borderStyle`

### ScrollView

Scrollable container for content that exceeds screen height.

| Prop | Type | Description |
|------|------|-------------|
| `style` | ViewStyle | Container style |
| `contentContainerStyle` | ViewStyle | Style for scrollable content |
| `children` | ReactNode | Child components |
| `horizontal` | boolean | Enable horizontal scrolling |

---

## Paper Components

### Core Components

#### ActivityIndicator

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `animating` | `boolean` | `true` | Whether to show the indicator or hide it |
| `color` | `string` | `theme.colors.primary` | The color of the spinner |
| `size` | `'small' \| 'large' \| number` | `'small'` | Size of the indicator |
| `hidesWhenStopped` | `boolean` | `true` | Whether the indicator should hide when not animating |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |

#### Badge

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `visible` | `boolean` | `true` | Whether the badge is visible |
| `children` | `string \| number` | - | Content of the Badge |
| `size` | `number` | `20` | Size of the Badge |
| `style` | `StyleProp<TextStyle>` | - | Style for the badge |

#### Banner

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `visible` | `boolean` | **Required** | Whether banner is currently visible |
| `children` | `React.ReactNode` | **Required** | Content that will be displayed inside banner |
| `icon` | `IconSource` | - | Icon to display for the Banner |
| `actions` | `Array<{label: string} & ButtonProps>` | `[]` | Action items to shown in the banner |
| `contentStyle` | `StyleProp<ViewStyle>` | - | Style of banner's inner content |
| `elevation` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| Animated.Value` | `1` | Banner shadow and background (v5.x theme v3) |

#### Button

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `mode` | `'text' \| 'outlined' \| 'contained' \| 'elevated' \| 'contained-tonal'` | `'text'` | Mode of the button |
| `dark` | `boolean` | - | Whether the color is a dark color |
| `compact` | `boolean` | - | Use a compact look |
| `buttonColor` | `string` | - | Custom button's background color |
| `textColor` | `string` | - | Custom button's text color |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `loading` | `boolean` | - | Whether to show a loading indicator |
| `icon` | `IconSource` | - | Icon to display for the Button |
| `disabled` | `boolean` | - | Whether the button is disabled |
| `children` | `React.ReactNode` | **Required** | Label text of the button |
| `uppercase` | `boolean` | `!theme.isV3` | Make the label text uppercased |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `contentStyle` | `StyleProp<ViewStyle>` | - | Style of button's inner content |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the button |
| `labelStyle` | `StyleProp<TextStyle>` | - | Style for the button text |

#### Card

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `mode` | `'elevated' \| 'outlined' \| 'contained'` | `'elevated'` | Mode of the Card |
| `children` | `React.ReactNode` | **Required** | Content of the Card |
| `onLongPress` | `() => void` | - | Function to execute on long press |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `disabled` | `boolean` | - | Disable all interactions |
| `elevation` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| Animated.Value` | `1` | Card shadow and background |
| `contentStyle` | `StyleProp<ViewStyle>` | - | Style of card's inner content |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the card |

**Card Sub-components**:

##### Card.Content

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Items inside the Card.Content |
| `style` | `StyleProp<ViewStyle>` | - | Style for the content container |

##### Card.Actions

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Items inside the CardActions (typically Buttons) |
| `style` | `StyleProp<ViewStyle>` | - | Style for the actions container |

##### Card.Cover

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `source` | `ImageSourcePropType` | **Required** | Image source (from React Native Image) |
| `style` | `StyleProp<ViewStyle>` | - | Style for the cover |

##### Card.Title

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `React.ReactNode` | **Required** | Text or component for the title |
| `titleStyle` | `StyleProp<TextStyle>` | - | Style for the title |
| `titleNumberOfLines` | `number` | `1` | Number of lines for the title |
| `subtitle` | `React.ReactNode` | - | Text or component for the subtitle |
| `subtitleStyle` | `StyleProp<TextStyle>` | - | Style for the subtitle |
| `subtitleNumberOfLines` | `number` | `1` | Number of lines for the subtitle |
| `left` | `(props: {size: number}) => React.ReactNode` | - | Callback returning React element for left side |
| `right` | `(props: {size: number}) => React.ReactNode` | - | Callback returning React element for right side |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |

#### Checkbox

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `status` | `'checked' \| 'unchecked' \| 'indeterminate'` | **Required** | Status of checkbox |
| `disabled` | `boolean` | - | Whether checkbox is disabled |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `uncheckedColor` | `string` | - | Custom color for unchecked checkbox |
| `color` | `string` | - | Custom color for checkbox |

**Checkbox Sub-components**:

##### Checkbox.Android

Platform-specific Android checkbox component with same props as Checkbox.

##### Checkbox.IOS

Platform-specific iOS checkbox component with same props as Checkbox.

##### Checkbox.Item

Checkbox with label that allows pressing the whole row.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `status` | `'checked' \| 'unchecked' \| 'indeterminate'` | **Required** | Status of checkbox |
| `label` | `string` | **Required** | Label to be displayed on the item |
| `disabled` | `boolean` | - | Whether checkbox is disabled |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `position` | `'leading' \| 'trailing'` | `'trailing'` | Checkbox control position |
| `mode` | `'android' \| 'ios'` | - | Platform mode to use |
| `color` | `string` | - | Custom color for checkbox |
| `style` | `StyleProp<ViewStyle>` | - | Additional styles for container View |

#### Chip

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `mode` | `'flat' \| 'outlined'` | `'flat'` | Mode of the chip |
| `children` | `React.ReactNode` | **Required** | Text content of the Chip |
| `icon` | `IconSource` | - | Icon to display for the Chip |
| `avatar` | `React.ReactNode` | - | Avatar to display for the Chip |
| `closeIcon` | `IconSource` | - | Icon to display as the close button |
| `selected` | `boolean` | `false` | Whether chip is selected |
| `selectedColor` | `string` | - | Color to style the chip when selected |
| `showSelectedOverlay` | `boolean` | `false` | Whether to display overlay on selected chip |
| `showSelectedCheck` | `boolean` | `true` | Whether to display default check icon on selected |
| `disabled` | `boolean` | `false` | Whether the chip is disabled |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `onClose` | `() => void` | - | Function to execute on close button press |
| `compact` | `boolean` | - | Sets smaller horizontal paddings |
| `elevated` | `boolean` | `false` | Whether chip should have the elevation |
| `textStyle` | `StyleProp<TextStyle>` | - | Style of chip's text |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the chip |

#### Dialog

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `dismissable` | `boolean` | `true` | Whether clicking outside the dialog dismisses it |
| `dismissableBackButton` | `boolean` | `dismissable` | Whether clicking Android hardware back button dismisses dialog |
| `onDismiss` | `() => void` | - | Callback when user dismisses the dialog |
| `visible` | `boolean` | **Required** | Whether the dialog is visible |
| `children` | `React.ReactNode` | **Required** | Content of the Dialog |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the dialog |

**Dialog Sub-components**:

##### Dialog.Content

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the DialogContent |
| `style` | `StyleProp<ViewStyle>` | - | Style for the content container |

##### Dialog.Actions

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Action items (typically Buttons) |
| `style` | `StyleProp<ViewStyle>` | - | Style for the actions container |

##### Dialog.Title

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Title text for the DialogTitle |
| `style` | `StyleProp<TextStyle>` | - | Style for the title |

##### Dialog.ScrollArea

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Scrollable content (use ScrollView, FlatList, etc.) |
| `style` | `StyleProp<ViewStyle>` | - | Style for the scroll area container |

##### Dialog.Icon

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Name of the icon to show |
| `size` | `number` | `24` | Optional icon size |
| `color` | `string` | `theme.colors.secondary` | Custom color for action icon |

#### Divider

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `leftInset` | `boolean` | - | Whether divider has a left inset |
| `horizontalInset` | `boolean` | `false` | Whether divider has a horizontal inset on both sides |
| `bold` | `boolean` | `false` | Whether divider should be bolded |
| `style` | `StyleProp<ViewStyle>` | - | Style for the divider |

#### FAB (Floating Action Button)

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | - | Icon to display for the FAB |
| `label` | `string` | - | Optional label for extended FAB |
| `uppercase` | `boolean` | `!theme.isV3` | Make the label text uppercased |
| `color` | `string` | - | Custom color for the icon and label |
| `disabled` | `boolean` | - | Whether FAB is disabled |
| `visible` | `boolean` | `true` | Whether FAB is currently visible |
| `loading` | `boolean` | - | Whether to show a loading indicator |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `size` | `'small' \| 'medium' \| 'large'` | `'medium'` | Size of the FAB |
| `customSize` | `number` | - | Custom size for the FAB |
| `mode` | `'flat' \| 'elevated'` | `'elevated'` | Mode of the FAB |
| `variant` | `'primary' \| 'secondary' \| 'tertiary' \| 'surface'` | `'primary'` | Color mappings variant |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the FAB |

#### HelperText

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `type` | `'error' \| 'info'` | **Required** | Type of the helper text |
| `children` | `React.ReactNode` | **Required** | Text content of the HelperText |
| `visible` | `boolean` | `true` | Whether to display the helper text |
| `padding` | `'none' \| 'normal'` | `'normal'` | Whether to apply padding to the helper text |
| `disabled` | `boolean` | - | Whether the text input tied with helper text is disabled |
| `style` | `StyleProp<TextStyle>` | - | Style for the helper text |

#### Icon

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `source` | `IconSource` | **Required** | Icon to display |
| `color` | `string` | `theme.colors.onSurface` (v3) or `theme.colors.text` (v2) | Color of the icon |
| `size` | `number` | **Required** | Size of icon |
| `allowFontScaling` | `boolean` | - | Whether font scaling is allowed |

#### IconButton

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Icon to display |
| `mode` | `'outlined' \| 'contained' \| 'contained-tonal'` | - | Mode of the icon button |
| `iconColor` | `string` | - | Color of the icon |
| `containerColor` | `string` | - | Background color of the icon container |
| `selected` | `boolean` | `false` | Whether icon button is selected |
| `size` | `number` | `24` | Size of the icon |
| `disabled` | `boolean` | - | Whether the button is disabled |
| `animated` | `boolean` | `false` | Whether an icon change is animated |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `loading` | `boolean` | `false` | Whether to show a loading indicator |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the button |

#### Menu

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `visible` | `boolean` | **Required** | Whether the Menu is currently visible |
| `anchor` | `React.ReactNode \| { x: number; y: number }` | **Required** | The anchor to open the menu from |
| `anchorPosition` | `'top' \| 'bottom'` | - | Whether menu should open at top or bottom of anchor |
| `onDismiss` | `() => void` | - | Callback when Menu is dismissed |
| `children` | `React.ReactNode` | **Required** | Content of the Menu |
| `contentStyle` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style of menu's inner content |
| `style` | `StyleProp<ViewStyle>` | - | Style for the menu |
| `elevation` | `MD3Elevation` | `2` | Elevation level of menu's content |
| `mode` | `'flat' \| 'elevated'` | `'elevated'` | Mode of the menu's content |

**Menu Sub-components**:

##### Menu.Item

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `React.ReactNode` | **Required** | Title text for the MenuItem |
| `leadingIcon` | `IconSource` | - | Leading icon to display for the MenuItem |
| `trailingIcon` | `IconSource` | - | Trailing icon to display |
| `disabled` | `boolean` | - | Whether the item is disabled |
| `dense` | `boolean` | - | Sets min height with densed layout |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `style` | `StyleProp<ViewStyle>` | - | Style for root TouchableRipple container |
| `titleStyle` | `StyleProp<TextStyle>` | - | Style for Title element |

#### Modal

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `dismissable` | `boolean` | `true` | Whether clicking outside the modal dismisses it |
| `dismissableBackButton` | `boolean` | `dismissable` | Whether clicking Android hardware back button dismisses dialog |
| `onDismiss` | `() => void` | `() => {}` | Callback when user dismisses the modal |
| `visible` | `boolean` | **Required** | Whether the modal is visible |
| `children` | `React.ReactNode` | **Required** | Content of the Modal |
| `contentContainerStyle` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the content of the modal |
| `style` | `StyleProp<ViewStyle>` | - | Style for the wrapper of the modal |

#### ProgressBar

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `animatedValue` | `number` | - | Animated value (between 0 and 1) |
| `progress` | `number` | `0` | Progress value (between 0 and 1) |
| `color` | `string` | `theme.colors.primary` | Color of the progress bar |
| `indeterminate` | `boolean` | - | If the progress bar will show indeterminate progress |
| `visible` | `boolean` | `true` | Whether to show the ProgressBar |
| `style` | `StyleProp<ViewStyle>` | - | Style for the progress bar |

#### RadioButton

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `string` | **Required** | Value of the radio button |
| `status` | `'checked' \| 'unchecked'` | - | Status of radio button |
| `disabled` | `boolean` | - | Whether radio is disabled |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `uncheckedColor` | `string` | - | Custom color for unchecked radio |
| `color` | `string` | - | Custom color for radio |

**RadioButton Sub-components**:

##### RadioButton.Android

Platform-specific Android radio button with same props as RadioButton.

##### RadioButton.IOS

Platform-specific iOS radio button with same props as RadioButton.

##### RadioButton.Group

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `onValueChange` | `(value: string) => void` | **Required** | Function to execute on selection change |
| `value` | `string` | **Required** | Value of the currently selected radio button |
| `children` | `React.ReactNode` | **Required** | React elements containing radio buttons |

##### RadioButton.Item

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `string` | **Required** | Value of the radio button |
| `label` | `string` | **Required** | Label to be displayed on the item |
| `disabled` | `boolean` | - | Whether radio is disabled |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `position` | `'leading' \| 'trailing'` | `'trailing'` | Radio button control position |
| `mode` | `'android' \| 'ios'` | - | Whether to use Android or iOS RadioButton |
| `color` | `string` | - | Custom color for radio |
| `style` | `StyleProp<ViewStyle>` | - | Additional styles for container View |

#### Searchbar

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `placeholder` | `string` | - | Hint text shown when the input is empty |
| `value` | `string` | **Required** | The value of the text input |
| `onChangeText` | `(query: string) => void` | - | Callback when the text input's text changes |
| `mode` | `'bar' \| 'view'` | `'bar'` | Search layout mode |
| `icon` | `IconSource` | - | Icon name for the left icon button |
| `iconColor` | `string` | - | Custom color for icon |
| `onIconPress` | `(e: GestureResponderEvent) => void` | - | Callback if left icon acts as button |
| `clearIcon` | `IconSource` | - | Custom icon for clear button |
| `showDivider` | `boolean` | `true` | Whether to show Divider at bottom |
| `elevation` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| Animated.Value` | `0` | Searchbar shadow and background |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the searchbar |
| `loading` | `Boolean` | `false` | Custom flag for replacing clear button with activity indicator |

#### Snackbar

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `visible` | `boolean` | **Required** | Whether the Snackbar is currently visible |
| `action` | `ButtonProps & { label: string }` | - | Label and press callback for the action button |
| `icon` | `IconSource` | - | Icon to display when onIconPress is defined |
| `onIconPress` | `() => void` | - | Function to execute on icon button press |
| `duration` | `number` | `7000` | Duration for which the Snackbar is shown |
| `onDismiss` | `() => void` | **Required** | Callback when Snackbar is dismissed |
| `children` | `React.ReactNode` | **Required** | Text content of the Snackbar |
| `elevation` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| Animated.Value` | `2` | Snackbar shadow and background |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the snackbar |

**Static constants**:
- `Snackbar.DURATION_SHORT` = `4000`
- `Snackbar.DURATION_MEDIUM` = `7000`
- `Snackbar.DURATION_LONG` = `10000`

#### Surface

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the Surface |
| `elevation` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| Animated.Value` | `1` | Changes shadows and background |
| `mode` | `'flat' \| 'elevated'` | `'elevated'` | Mode of the Surface |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the surface |

#### Switch

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `disabled` | `boolean` | - | Disable toggling the switch |
| `value` | `boolean` | - | Value of the switch, true means 'on', false means 'off' |
| `color` | `string` | - | Custom color for switch |
| `onValueChange` | `Function` | - | Callback called with the new value when it changes |
| `style` | `StyleProp<ViewStyle>` | - | Style for the switch |

#### TextInput

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `mode` | `'flat' \| 'outlined'` | `'flat'` | Mode of the TextInput |
| `left` | `React.ReactNode` | - | Adornment placed on the left side |
| `right` | `React.ReactNode` | - | Adornment placed on the right side |
| `disabled` | `boolean` | `false` | If true, user won't be able to interact |
| `label` | `TextInputLabelProp` | - | The text or component to use for the floating label |
| `placeholder` | `string` | - | Placeholder for the input |
| `error` | `boolean` | `false` | Whether to style the TextInput with error style |
| `onChangeText` | `Function` | - | Callback when text input's text changes |
| `selectionColor` | `string` | - | Selection color of the input |
| `underlineColor` | `string` | - | Inactive underline color of the input |
| `activeUnderlineColor` | `string` | - | Active underline color of the input |
| `outlineColor` | `string` | - | Inactive outline color of the input |
| `activeOutlineColor` | `string` | - | Active outline color of the input |
| `textColor` | `string` | - | Color of the text in the input |
| `dense` | `boolean` | `false` | Sets min height with densed layout |
| `multiline` | `boolean` | `false` | Whether the input can have multiple lines |
| `numberOfLines` | `number` | - | Number of lines to show in the input (Android only) |
| `value` | `string` | - | Value of the text input |
| `style` | `StyleProp<TextStyle>` | - | Style for the input |
| `editable` | `boolean` | `true` | Whether the input is editable |

**TextInput Sub-components**:

##### TextInput.Icon

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Icon to show |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `forceTextInputFocus` | `boolean` | `true` | Whether the TextInput will focus after onPress |
| `color` | `string \| ((isTextInputFocused: boolean) => string)` | - | Color of the icon or function returning color |
| `disabled` | `boolean` | - | Whether the icon button is disabled |
| `style` | `StyleProp<ViewStyle>` | - | Style for the icon container |

##### TextInput.Affix

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | **Required** | Text to show |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `textStyle` | `StyleProp<TextStyle>` | - | Style that is passed to the Text element |

#### ToggleButton

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Icon to display for the ToggleButton |
| `size` | `number` | - | Size of the icon |
| `iconColor` | `string` | - | Custom text color for button |
| `disabled` | `boolean` | - | Whether the button is disabled |
| `onPress` | `(value?: GestureResponderEvent \| string) => void` | - | Function to execute on press |
| `value` | `string` | - | Value of button |
| `status` | `'checked' \| 'unchecked'` | - | Status of button |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the button |

**ToggleButton Sub-components**:

##### ToggleButton.Group

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `onValueChange` | `(value: string) => void` | **Required** | Function to execute on selection change |
| `value` | `string` | **Required** | Value of the currently selected toggle button |
| `children` | `React.ReactNode` | **Required** | React elements containing toggle buttons |
| `style` | `StyleProp<ViewStyle>` | - | Style for the group container |

##### ToggleButton.Row

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | React elements containing toggle buttons |
| `style` | `StyleProp<ViewStyle>` | - | Style for the row container |

#### SegmentedButtons

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `string \| string[]` | **Required** | Value of the currently selected segmented button(s) |
| `onValueChange` | `(value: string \| string[]) => void` | **Required** | Function to execute on selection change |
| `multiSelect` | `boolean` | `false` | Support multiple selected options |
| `buttons` | `Array<ButtonConfig>` | **Required** | Buttons to display as options |
| `density` | `'regular' \| 'small' \| 'medium' \| 'high'` | - | Density applied to the height |
| `style` | `StyleProp<ViewStyle>` | - | Style for the segmented buttons |

**Button Config**: `{ value, icon?, disabled?, accessibilityLabel?, checkedColor?, uncheckedColor?, onPress?, label?, showSelectedCheck?, style?, labelStyle?, testID? }`

#### TouchableRipple

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `borderless` | `boolean` | `false` | Whether to render the ripple outside the view bounds |
| `centered` | `boolean` | - | Whether to start the ripple at the center (Web) |
| `disabled` | `boolean` | - | Whether to prevent interaction with the touchable |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `onLongPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on long press |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect (Android >= 5.0 and Web) |
| `underlayColor` | `string` | - | Color of the underlay for highlight effect (Android < 5.0 and iOS) |
| `children` | `React.ReactNode \| ((state) => React.ReactNode)` | **Required** | Content of the TouchableRipple |
| `style` | `StyleProp<ViewStyle> \| ((state) => StyleProp<ViewStyle>)` | - | Style for the touchable |

---

### Typography

#### Text

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `variant` | `VariantProp` | - | Variant defines appropriate text styles (v5.x theme v3) |
| `children` | `React.ReactNode` | **Required** | Text content |
| `style` | `StyleProp<TextStyle>` | - | Style for the text |

**Available variants** (v5.x theme v3):
- Display: `displayLarge`, `displayMedium`, `displaySmall`
- Headline: `headlineLarge`, `headlineMedium`, `headlineSmall`
- Title: `titleLarge`, `titleMedium`, `titleSmall`
- Label: `labelLarge`, `labelMedium`, `labelSmall`
- Body: `bodyLarge`, `bodyMedium`, `bodySmall`

**Legacy components** (theme v2): `Caption`, `Headline`, `Paragraph`, `Subheading`, `Title`

---

### Avatar

#### Avatar.Icon

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Icon to display for the Avatar |
| `size` | `number` | `64` | Size of the avatar |
| `color` | `string` | - | Custom color for the icon |
| `style` | `StyleProp<ViewStyle>` | - | Style for the avatar |

#### Avatar.Image

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `source` | `ImageSourcePropType` | **Required** | Image source for the Avatar |
| `size` | `number` | `64` | Size of the avatar |
| `style` | `StyleProp<ViewStyle>` | - | Style for the avatar |
| `onError` | `(error) => void` | - | Callback on image load error |
| `onLoad` | `() => void` | - | Callback on image load success |

#### Avatar.Text

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | **Required** | Initials to display for the Avatar |
| `size` | `number` | `64` | Size of the avatar |
| `color` | `string` | - | Custom color for the text |
| `labelStyle` | `StyleProp<TextStyle>` | - | Style for the label text |
| `style` | `StyleProp<ViewStyle>` | - | Style for the avatar |

---

### List

#### List.Item

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `React.ReactNode \| ((props) => React.ReactNode)` | **Required** | Title text for the list item |
| `description` | `React.ReactNode \| ((props) => React.ReactNode)` | - | Description text for the list item |
| `left` | `(props: { color, style }) => React.ReactNode` | - | Callback returning React element for left side |
| `right` | `(props: { color, style? }) => React.ReactNode` | - | Callback returning React element for right side |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `style` | `StyleProp<ViewStyle>` | - | Style for the TouchableRipple container |
| `titleStyle` | `StyleProp<TextStyle>` | - | Style for Title element |
| `descriptionStyle` | `StyleProp<TextStyle>` | - | Style for Description element |
| `titleNumberOfLines` | `number` | `1` | Max number of lines for Title |
| `descriptionNumberOfLines` | `number` | `2` | Max number of lines for Description |

#### List.Accordion

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `React.ReactNode` | **Required** | Title text for the list accordion |
| `description` | `React.ReactNode` | - | Description text for the list accordion |
| `left` | `(props) => React.ReactNode` | - | Callback returning React element for left side |
| `right` | `(props) => React.ReactNode` | - | Callback returning React element for right side |
| `expanded` | `boolean` | - | Whether the accordion is expanded (controlled) |
| `onPress` | `() => void` | - | Function to execute on press |
| `children` | `React.ReactNode` | **Required** | Content of the accordion |
| `titleStyle` | `StyleProp<TextStyle>` | - | Style for Title element |
| `descriptionStyle` | `StyleProp<TextStyle>` | - | Style for Description element |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |

#### List.AccordionGroup

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `expandedId` | `string \| number` | - | ID of the currently expanded accordion |
| `onAccordionPress` | `(expandedId: string \| number) => void` | - | Function called when accordion is pressed |
| `children` | `React.ReactNode` | **Required** | List.Accordion components |

#### List.Icon

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Icon to show |
| `color` | `string` | - | Color for the icon |
| `style` | `StyleProp<ViewStyle>` | - | Style for the icon wrapper |

#### List.Image

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `source` | `ImageSourcePropType` | **Required** | Image source (from React Native Image) |
| `style` | `StyleProp<ViewStyle>` | - | Style for the image |

#### List.Section

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `string` | - | Title text for the section |
| `children` | `React.ReactNode` | **Required** | Content of the section |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |
| `titleStyle` | `StyleProp<TextStyle>` | - | Style for the title |

#### List.Subheader

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the subheader |
| `style` | `StyleProp<ViewStyle>` | - | Style for the subheader |

---

### DataTable

#### DataTable

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the DataTable |
| `style` | `StyleProp<ViewStyle>` | - | Style for the data table |

#### DataTable.Header

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | DataTable.Title components |
| `style` | `StyleProp<ViewStyle>` | - | Style for the header container |

#### DataTable.Title

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Text content of the title |
| `numeric` | `boolean` | `false` | Whether content is numeric (right-aligned) |
| `onPress` | `() => void` | - | Function to execute on press |
| `sortDirection` | `'ascending' \| 'descending'` | - | Sort direction indicator |
| `numberOfLines` | `number` | `1` | Max number of lines for the title |
| `textStyle` | `StyleProp<TextStyle>` | - | Style for the title text |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |

#### DataTable.Row

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | DataTable.Cell components |
| `onPress` | `() => void` | - | Function to execute on press |
| `onLongPress` | `() => void` | - | Function to execute on long press |
| `style` | `StyleProp<ViewStyle>` | - | Style for the row container |

#### DataTable.Cell

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the cell |
| `numeric` | `boolean` | `false` | Whether content is numeric (right-aligned) |
| `onPress` | `() => void` | - | Function to execute on press |
| `style` | `StyleProp<ViewStyle>` | - | Style for the cell container |
| `textStyle` | `StyleProp<TextStyle>` | - | Style for the cell text |

#### DataTable.Pagination

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `page` | `number` | **Required** | Current page index |
| `numberOfPages` | `number` | **Required** | Total number of pages |
| `onPageChange` | `(page: number) => void` | **Required** | Function called when page changes |
| `label` | `React.ReactNode` | - | Label text to display |
| `numberOfItemsPerPageList` | `number[]` | - | Options for items per page |
| `numberOfItemsPerPage` | `number` | - | Current items per page |
| `onItemsPerPageChange` | `(numberOfItemsPerPage: number) => void` | - | Function called when items per page changes |
| `showFastPaginationControls` | `boolean` | `false` | Whether to show first/last page buttons |
| `style` | `StyleProp<ViewStyle>` | - | Style for the pagination container |

---

### Drawer

#### Drawer.Item

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | **Required** | Label text of the drawer item |
| `icon` | `IconSource` | - | Icon to display for the drawer item |
| `active` | `boolean` | - | Whether to highlight the drawer item as active |
| `onPress` | `() => void` | - | Function to execute on press |
| `style` | `StyleProp<ViewStyle>` | - | Style for the drawer item |

#### Drawer.CollapsedItem

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | **Required** | Label text of the drawer item |
| `icon` | `IconSource` | - | Icon to display for the drawer item |
| `active` | `boolean` | - | Whether to highlight the drawer item as active |
| `onPress` | `() => void` | - | Function to execute on press |
| `style` | `StyleProp<ViewStyle>` | - | Style for the drawer item |

#### Drawer.Section

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `string` | - | Title text for the section |
| `children` | `React.ReactNode` | **Required** | Content of the section |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |

---

### Layout & Navigation

#### Appbar

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `dark` | `boolean` | - | Whether the background color is a dark color |
| `children` | `React.ReactNode` | **Required** | Content of the Appbar |
| `mode` | `'small' \| 'medium' \| 'large' \| 'center-aligned'` | `'small'` | Mode of the Appbar |
| `elevated` | `boolean` | - | Whether Appbar background should have elevation |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the appbar |

**Appbar Sub-components**:

##### Appbar.Header

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `dark` | `boolean` | - | Whether the background color is a dark color |
| `statusBarHeight` | `number` | Auto (SafeArea) | Extra padding for translucent status bar |
| `mode` | `'small' \| 'medium' \| 'large' \| 'center-aligned'` | iOS: `'center-aligned'`, Android: `'small'` | Mode of the Appbar |
| `elevated` | `boolean` | `false` | Whether Appbar background should have elevation |
| `children` | `React.ReactNode` | **Required** | Content of the header |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the header |

##### Appbar.Action

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Name of the icon to show |
| `color` | `string` | Auto | Custom color for action icon |
| `size` | `number` | `24` | Optional icon size |
| `disabled` | `boolean` | - | Whether the button is disabled |
| `onPress` | `() => void` | - | Function to execute on press |
| `isLeading` | `boolean` | - | Whether it's the leading button |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the action button |

##### Appbar.BackAction

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `color` | `string` | Auto | Custom color for back icon |
| `size` | `number` | `24` | Optional icon size |
| `disabled` | `boolean` | - | Whether the button is disabled |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the back button |

##### Appbar.Content

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `React.ReactNode` | **Required** | Text or component for the title |
| `titleStyle` | `StyleProp<TextStyle>` | - | Style for the title (if string) |
| `subtitle` | `React.ReactNode` | - | Text for the subtitle (deprecated in v5.x) |
| `subtitleStyle` | `StyleProp<TextStyle>` | - | Style for the subtitle (deprecated in v5.x) |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `disabled` | `boolean` | - | If true, disable all interactions |
| `color` | `string` | Auto | Custom color for the text |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |

#### BottomNavigation

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `shifting` | `boolean` | `false` (v3) or `true` if >3 tabs | Whether the shifting style is used |
| `labeled` | `boolean` | `true` | Whether to show labels in tabs |
| `compact` | `boolean` | `!theme.isV3` | Whether tabs should be spread across entire width |
| `navigationState` | `NavigationState<Route>` | **Required** | State for the bottom navigation |
| `onIndexChange` | `(index: number) => void` | **Required** | Callback on tab change |
| `renderScene` | `(props) => React.ReactNode` | **Required** | Callback which returns a react element to render as page |
| `renderIcon` | `(props) => React.ReactNode` | - | Callback which returns a React Element for tab icon |
| `renderLabel` | `(props) => React.ReactNode` | - | Callback which returns React Element for tab label |
| `activeColor` | `string` | - | Custom color for icon and label in the active tab |
| `inactiveColor` | `string` | - | Custom color for icon and label in the inactive tab |
| `sceneAnimationEnabled` | `boolean` | `false` | Whether animation is enabled for scenes transitions |
| `keyboardHidesNavigationBar` | `boolean` | `Platform.OS === 'android'` | Whether the bottom navigation bar is hidden when keyboard is shown |
| `barStyle` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the bottom navigation bar |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |

##### BottomNavigation.Bar

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `navigationState` | `NavigationState<Route>` | **Required** | State for the bottom navigation (index and routes) |
| `onTabPress` | `(props) => void` | **Required** | Function to execute on tab press |
| `shifting` | `boolean` | `false` (v3) or based on tab count | Whether the shifting style is used |
| `labeled` | `boolean` | `true` | Whether to show labels in tabs |
| `compact` | `boolean` | `!theme.isV3` | Whether tabs should be spread across entire width |
| `renderIcon` | `(props) => React.ReactNode` | - | Callback returning React Element for tab icon |
| `renderLabel` | `(props) => React.ReactNode` | - | Callback returning React Element for tab label |
| `activeColor` | `string` | Auto | Custom color for icon and label in the active tab |
| `inactiveColor` | `string` | Auto | Custom color for icon and label in the inactive tab |
| `keyboardHidesNavigationBar` | `boolean` | `Platform.OS === 'android'` | Whether the bar is hidden when keyboard shown |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the navigation bar |

#### Tooltip

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactElement` | **Required** | Tooltip reference element |
| `enterTouchDelay` | `number` | `500` | Milliseconds before showing the tooltip |
| `leaveTouchDelay` | `number` | `1500` | Milliseconds after user stops touching before hiding |
| `title` | `string` | **Required** | Tooltip title |

---

### Advanced FAB

#### AnimatedFAB

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Icon to display for the FAB |
| `label` | `string` | **Required** | Label for extended FAB |
| `extended` | `boolean` | **Required** | Whether FAB should start animation to extend |
| `uppercase` | `boolean` | `!theme.isV3` | Make the label text uppercased |
| `color` | `string` | - | Custom color for the icon and label |
| `disabled` | `boolean` | - | Whether FAB is disabled |
| `visible` | `boolean` | `true` | Whether FAB is currently visible |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `iconMode` | `'static' \| 'dynamic'` | `'dynamic'` | Whether icon should be translated or static |
| `animateFrom` | `'left' \| 'right'` | `'right'` | Direction animation should be performed from |
| `variant` | `'primary' \| 'secondary' \| 'tertiary' \| 'surface'` | `'primary'` | Color mappings variant |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the FAB |

#### FAB.Group

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `actions` | `Array<ActionConfig>` | **Required** | Action items to display in speed dial |
| `icon` | `IconSource` | **Required** | Icon to display for the FAB |
| `open` | `boolean` | **Required** | Whether the speed dial is open |
| `onStateChange` | `(state: { open: boolean }) => void` | **Required** | Callback on opening and closing the speed dial |
| `visible` | `boolean` | **Required** | Whether FAB is currently visible |
| `color` | `string` | - | Custom color for the FAB |
| `backdropColor` | `string` | - | Custom backdrop color for opened speed dial |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on pressing the FAB |
| `label` | `string` | - | Optional label for FAB |
| `variant` | `'primary' \| 'secondary' \| 'tertiary' \| 'surface'` | `'primary'` | Color mappings variant |
| `style` | `StyleProp<ViewStyle>` | - | Style for the group |
| `fabStyle` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the FAB button |

**Action Config**: `{ icon, label?, color?, labelTextColor?, accessibilityLabel?, accessibilityHint?, style?, containerStyle?, wrapperStyle?, labelStyle?, labelMaxFontSizeMultiplier?, onPress, onLongPress?, size?, testID?, rippleColor? }`

---

### Utility

#### Portal

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the Portal |

**Note**: Portal is automatically included in `PaperProvider`. Use it to render components above other elements (similar to Modal).

#### Portal.Host

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the app |

**Note**: Portal elements under your app are rendered alongside your app and will appear above it like a Modal.

---

## Using Components in Ordox

1. **Drag from Palette**: Find the component in the left sidebar and drag it onto the canvas
2. **Configure Props**: Select the component and edit properties in the right panel
3. **Style**: Use the Properties Panel to adjust styles (colors, spacing, typography)
4. **Preview**: See changes in real-time on the canvas

## Next Steps

- **[Component Overview](components-overview)**: Learn about component categories and use cases
- **[Themes & Styling](themes)**: Customize component appearance
