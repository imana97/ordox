# React Native Paper Component Reference

**Version**: 5.14.5

This document provides a comprehensive reference of all React Native Paper components, their props, accepted types, and default values.

---

## Component Summary

This reference covers **100+ components and sub-components** with complete prop tables, organized into the following categories:

### Core Components (25 + 26 sub-components)
**Main**: ActivityIndicator, Badge, Banner, Button, Card, Checkbox, Chip, Dialog, Divider, FAB, HelperText, Icon, IconButton, Menu, Modal, ProgressBar, RadioButton, Searchbar, Snackbar, Surface, Switch, TextInput, ToggleButton, SegmentedButtons, TouchableRipple

**Sub-components**:
- Card: Content, Actions, Cover, Title
- Checkbox: Android, IOS, Item
- Dialog: Content, Actions, Title, ScrollArea, Icon
- Menu: Item
- RadioButton: Android, IOS, Group, Item
- TextInput: Icon, Affix
- ToggleButton: Group, Row

### Typography (6)
Text (with variants), Caption, Headline, Paragraph, Subheading, Title

### Avatar (3)
Avatar.Icon, Avatar.Image, Avatar.Text

### List (7)
List.Item, List.Accordion, List.AccordionGroup, List.Icon, List.Image, List.Section, List.Subheader

### DataTable (6)
DataTable (container), DataTable.Header, DataTable.Title, DataTable.Row, DataTable.Cell, DataTable.Pagination

### Drawer (3)
Drawer.Item, Drawer.CollapsedItem, Drawer.Section

### Layout (3 + 5 sub-components)
**Main**: Appbar, BottomNavigation, Tooltip

**Sub-components**:
- Appbar: Header, Action, BackAction, Content
- BottomNavigation: Bar

### Advanced FAB (2)
AnimatedFAB, FAB.Group

### Utility (1 + 1 sub-component)
Portal, Portal.Host

---

## Core Components

### ActivityIndicator

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `animating` | `boolean` | `true` | Whether to show the indicator or hide it |
| `color` | `string` | `theme.colors.primary` | The color of the spinner |
| `size` | `'small' \| 'large' \| number` | `'small'` | Size of the indicator |
| `hidesWhenStopped` | `boolean` | `true` | Whether the indicator should hide when not animating |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |
| `theme` | `ThemeProp` | - | Theme override |

---

### Badge

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `visible` | `boolean` | `true` | Whether the badge is visible |
| `children` | `string \| number` | - | Content of the Badge |
| `size` | `number` | `20` | Size of the Badge |
| `style` | `StyleProp<TextStyle>` | - | Style for the badge |
| `theme` | `ThemeProp` | - | Theme override |

---

### Banner

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `visible` | `boolean` | **Required** | Whether banner is currently visible |
| `children` | `React.ReactNode` | **Required** | Content that will be displayed inside banner |
| `icon` | `IconSource` | - | Icon to display for the Banner |
| `actions` | `Array<{label: string} & ButtonProps>` | `[]` | Action items to shown in the banner |
| `contentStyle` | `StyleProp<ViewStyle>` | - | Style of banner's inner content |
| `elevation` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| Animated.Value` | `1` | Banner shadow and background (v5.x theme v3) |
| `maxFontSizeMultiplier` | `number` | - | Largest possible scale a text font can reach |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the banner |
| `theme` | `ThemeProp` | - | Theme override |
| `onShowAnimationFinished` | `Animated.EndCallback` | `() => {}` | Callback after opening animation |
| `onHideAnimationFinished` | `Animated.EndCallback` | `() => {}` | Callback after closing animation |

---

### Button

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `mode` | `'text' \| 'outlined' \| 'contained' \| 'elevated' \| 'contained-tonal'` | `'text'` | Mode of the button |
| `dark` | `boolean` | - | Whether the color is a dark color |
| `compact` | `boolean` | - | Use a compact look |
| `color` | `string` | - | **Deprecated** - use buttonColor or textColor |
| `buttonColor` | `string` | - | Custom button's background color |
| `textColor` | `string` | - | Custom button's text color |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `loading` | `boolean` | - | Whether to show a loading indicator |
| `icon` | `IconSource` | - | Icon to display for the Button |
| `disabled` | `boolean` | - | Whether the button is disabled |
| `children` | `React.ReactNode` | **Required** | Label text of the button |
| `uppercase` | `boolean` | `!theme.isV3` | Make the label text uppercased |
| `background` | `PressableAndroidRippleConfig` | - | Type of background drawable (Android) |
| `accessibilityLabel` | `string` | - | Accessibility label for the button |
| `accessibilityHint` | `string` | - | Accessibility hint for the button |
| `accessibilityRole` | `AccessibilityRole` | `'button'` | Accessibility role for the button |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `onPressIn` | `(e: GestureResponderEvent) => void` | - | Function to execute on press in |
| `onPressOut` | `(e: GestureResponderEvent) => void` | - | Function to execute on press out |
| `onLongPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on long press |
| `delayLongPress` | `number` | - | Milliseconds before executing onLongPress |
| `contentStyle` | `StyleProp<ViewStyle>` | - | Style of button's inner content |
| `maxFontSizeMultiplier` | `number` | - | Largest possible scale a text font can reach |
| `hitSlop` | `TouchableRippleProps['hitSlop']` | - | Additional distance for press detection |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the button |
| `labelStyle` | `StyleProp<TextStyle>` | - | Style for the button text |
| `theme` | `ThemeProp` | - | Theme override |
| `touchableRef` | `React.RefObject<View>` | - | Reference for the touchable |
| `testID` | `string` | `'button'` | testID for testing purposes |

---

### Card

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `mode` | `'elevated' \| 'outlined' \| 'contained'` | `'elevated'` | Mode of the Card |
| `children` | `React.ReactNode` | **Required** | Content of the Card |
| `onLongPress` | `() => void` | - | Function to execute on long press |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `onPressIn` | `(e: GestureResponderEvent) => void` | - | Function to execute on press in |
| `onPressOut` | `(e: GestureResponderEvent) => void` | - | Function to execute on press out |
| `delayLongPress` | `number` | - | Milliseconds before executing onLongPress |
| `disabled` | `boolean` | - | Disable all interactions |
| `elevation` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| Animated.Value` | `1` | Card shadow and background |
| `contentStyle` | `StyleProp<ViewStyle>` | - | Style of card's inner content |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the card |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | `'card'` | testID for testing purposes |
| `accessible` | `boolean` | - | Pass down accessible from card props |

---

#### Card.Content

A component to show content inside a Card.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Items inside the Card.Content |
| `style` | `StyleProp<ViewStyle>` | - | Style for the content container |

---

#### Card.Actions

A component to show a list of actions inside a Card.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Items inside the CardActions (typically Buttons) |
| `style` | `StyleProp<ViewStyle>` | - | Style for the actions container |
| `theme` | `ThemeProp` | - | Theme override |

---

#### Card.Cover

A component to show a cover image inside a Card.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `source` | `ImageSourcePropType` | **Required** | Image source (from React Native Image) |
| `style` | `StyleProp<ViewStyle>` | - | Style for the cover |
| `theme` | `ThemeProp` | - | Theme override |

**Note**: Extends all React Native Image props.

---

#### Card.Title

A component to show a title, subtitle and an avatar inside a Card.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `React.ReactNode` | **Required** | Text or component for the title |
| `titleStyle` | `StyleProp<TextStyle>` | - | Style for the title |
| `titleNumberOfLines` | `number` | `1` | Number of lines for the title |
| `titleVariant` | `MD3TypescaleKey` | `'bodyLarge'` | Title text variant (v3 only) |
| `titleMaxFontSizeMultiplier` | `number` | - | Largest possible scale a title font can reach |
| `subtitle` | `React.ReactNode` | - | Text or component for the subtitle |
| `subtitleStyle` | `StyleProp<TextStyle>` | - | Style for the subtitle |
| `subtitleNumberOfLines` | `number` | `1` | Number of lines for the subtitle |
| `subtitleVariant` | `MD3TypescaleKey` | `'bodyMedium'` | Subtitle text variant (v3 only) |
| `subtitleMaxFontSizeMultiplier` | `number` | - | Largest possible scale a subtitle font can reach |
| `left` | `(props: {size: number}) => React.ReactNode` | - | Callback returning React element for left side |
| `leftStyle` | `StyleProp<ViewStyle>` | - | Style for the left element wrapper |
| `right` | `(props: {size: number}) => React.ReactNode` | - | Callback returning React element for right side |
| `rightStyle` | `StyleProp<ViewStyle>` | - | Style for the right element wrapper |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |
| `theme` | `ThemeProp` | - | Theme override |

---

### Checkbox

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `status` | `'checked' \| 'unchecked' \| 'indeterminate'` | **Required** | Status of checkbox |
| `disabled` | `boolean` | - | Whether checkbox is disabled |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `uncheckedColor` | `string` | - | Custom color for unchecked checkbox |
| `color` | `string` | - | Custom color for checkbox |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

#### Checkbox.Android

Checkbox component for Android platform (can be used on any platform).

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `status` | `'checked' \| 'unchecked' \| 'indeterminate'` | **Required** | Status of checkbox |
| `disabled` | `boolean` | - | Whether checkbox is disabled |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `uncheckedColor` | `string` | - | Custom color for unchecked checkbox |
| `color` | `string` | - | Custom color for checkbox |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

**Note**: Extends TouchableRipple props.

---

#### Checkbox.IOS

Checkbox component for iOS platform (can be used on any platform).

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `status` | `'checked' \| 'unchecked' \| 'indeterminate'` | **Required** | Status of checkbox |
| `disabled` | `boolean` | - | Whether checkbox is disabled |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `color` | `string` | - | Custom color for checkbox |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

**Note**: Extends TouchableRipple props.

---

#### Checkbox.Item

Checkbox.Item allows you to press the whole row (item) instead of only the Checkbox.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `status` | `'checked' \| 'unchecked' \| 'indeterminate'` | **Required** | Status of checkbox |
| `label` | `string` | **Required** | Label to be displayed on the item |
| `disabled` | `boolean` | - | Whether checkbox is disabled |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `onLongPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on long press |
| `labelStyle` | `StyleProp<TextStyle>` | - | Style that is passed to Label element |
| `labelVariant` | `MD3TypescaleKey` | `'bodyLarge'` | Label text variant (v3 only) |
| `labelMaxFontSizeMultiplier` | `number` | `1.5` | Largest possible scale a label font can reach |
| `position` | `'leading' \| 'trailing'` | `'trailing'` | Checkbox control position |
| `mode` | `'android' \| 'ios'` | - | Platform mode to use |
| `color` | `string` | - | Custom color for checkbox |
| `uncheckedColor` | `string` | - | Custom color for unchecked checkbox |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `background` | `PressableAndroidRippleConfig` | - | Ripple config (Android) |
| `accessibilityLabel` | `string` | `label` | Accessibility label |
| `hitSlop` | `Insets \| number` | - | Additional distance for press detection |
| `style` | `StyleProp<ViewStyle>` | - | Additional styles for container View |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

### Chip

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `mode` | `'flat' \| 'outlined'` | `'flat'` | Mode of the chip |
| `children` | `React.ReactNode` | **Required** | Text content of the Chip |
| `icon` | `IconSource` | - | Icon to display for the Chip |
| `avatar` | `React.ReactNode` | - | Avatar to display for the Chip |
| `closeIcon` | `IconSource` | - | Icon to display as the close button |
| `selected` | `boolean` | `false` | Whether chip is selected |
| `selectedColor` | `string` | - | Color to style the chip when selected |
| `showSelectedOverlay` | `boolean` | `false` | Whether to display overlay on selected chip (v5.x theme v3) |
| `showSelectedCheck` | `boolean` | `true` | Whether to display default check icon on selected |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `disabled` | `boolean` | `false` | Whether the chip is disabled |
| `background` | `PressableAndroidRippleConfig` | - | Type of background drawable (Android) |
| `accessibilityLabel` | `string` | - | Accessibility label for the chip |
| `closeIconAccessibilityLabel` | `string` | `'Close'` | Accessibility label for the close icon |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `onLongPress` | `() => void` | - | Function to execute on long press |
| `onPressIn` | `(e: GestureResponderEvent) => void` | - | Function to execute on press in |
| `onPressOut` | `(e: GestureResponderEvent) => void` | - | Function to execute on press out |
| `onClose` | `() => void` | - | Function to execute on close button press |
| `delayLongPress` | `number` | - | Milliseconds before executing onLongPress |
| `compact` | `boolean` | - | Sets smaller horizontal paddings (v5.x theme v3) |
| `elevated` | `boolean` | `false` | Whether chip should have the elevation (v5.x theme v3) |
| `textStyle` | `StyleProp<TextStyle>` | - | Style of chip's text |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the chip |
| `hitSlop` | `TouchableRippleProps['hitSlop']` | - | Additional distance for press detection |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | `'chip'` | testID for testing purposes |
| `ellipsizeMode` | `EllipsizeProp` | - | Ellipsize Mode for the children text |
| `maxFontSizeMultiplier` | `number` | - | Largest possible scale a text font can reach |

---

### Dialog

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `dismissable` | `boolean` | `true` | Whether clicking outside the dialog dismisses it |
| `dismissableBackButton` | `boolean` | `dismissable` | Whether clicking Android hardware back button dismisses dialog |
| `onDismiss` | `() => void` | - | Callback when user dismisses the dialog |
| `visible` | `boolean` | **Required** | Whether the dialog is visible |
| `children` | `React.ReactNode` | **Required** | Content of the Dialog |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the dialog |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

#### Dialog.Content

A component to show content in a Dialog.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the DialogContent |
| `style` | `StyleProp<ViewStyle>` | - | Style for the content container |

---

#### Dialog.Actions

A component to show a list of actions in a Dialog.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Action items (typically Buttons) |
| `style` | `StyleProp<ViewStyle>` | - | Style for the actions container |
| `theme` | `ThemeProp` | - | Theme override |

---

#### Dialog.Title

A component to show a title in a Dialog.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Title text for the DialogTitle |
| `style` | `StyleProp<TextStyle>` | - | Style for the title |
| `theme` | `ThemeProp` | - | Theme override |

---

#### Dialog.ScrollArea

A component to show scrollable content in a Dialog. Provides appropriate styling.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Scrollable content (use ScrollView, FlatList, etc.) |
| `style` | `StyleProp<ViewStyle>` | - | Style for the scroll area container |
| `theme` | `ThemeProp` | - | Theme override |

---

#### Dialog.Icon

A component to show an icon in a Dialog (v3 only).

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Name of the icon to show |
| `size` | `number` | `24` | Optional icon size |
| `color` | `string` | `theme.colors.secondary` | Custom color for action icon |
| `theme` | `ThemeProp` | - | Theme override |

---

### Divider

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `leftInset` | `boolean` | - | Whether divider has a left inset |
| `horizontalInset` | `boolean` | `false` | Whether divider has a horizontal inset on both sides (v5.x theme v3) |
| `bold` | `boolean` | `false` | Whether divider should be bolded (v5.x theme v3) |
| `style` | `StyleProp<ViewStyle>` | - | Style for the divider |
| `theme` | `ThemeProp` | - | Theme override |

---

### FAB (Floating Action Button)

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | - | Icon to display for the FAB |
| `label` | `string` | - | Optional label for extended FAB |
| `uppercase` | `boolean` | `!theme.isV3` | Make the label text uppercased |
| `background` | `PressableAndroidRippleConfig` | - | Type of background drawable (Android) |
| `accessibilityLabel` | `string` | `label` | Accessibility label for the FAB |
| `accessibilityState` | `AccessibilityState` | - | Accessibility state for the FAB |
| `animated` | `boolean` | `true` | Whether an icon change is animated |
| `small` | `boolean` | - | **Deprecated** - use size="small" |
| `color` | `string` | - | Custom color for the icon and label |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `disabled` | `boolean` | - | Whether FAB is disabled |
| `visible` | `boolean` | `true` | Whether FAB is currently visible |
| `loading` | `boolean` | - | Whether to show a loading indicator |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `onLongPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on long press |
| `delayLongPress` | `number` | - | Milliseconds before executing onLongPress |
| `size` | `'small' \| 'medium' \| 'large'` | `'medium'` | Size of the FAB (v5.x theme v3) |
| `customSize` | `number` | - | Custom size for the FAB |
| `mode` | `'flat' \| 'elevated'` | `'elevated'` | Mode of the FAB (v5.x theme v3) |
| `variant` | `'primary' \| 'secondary' \| 'tertiary' \| 'surface'` | `'primary'` | Color mappings variant (v5.x theme v3) |
| `labelMaxFontSizeMultiplier` | `number` | - | Largest possible scale a label font can reach |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the FAB |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | `'fab'` | testID for testing purposes |

---

### HelperText

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `type` | `'error' \| 'info'` | **Required** | Type of the helper text |
| `children` | `React.ReactNode` | **Required** | Text content of the HelperText |
| `visible` | `boolean` | `true` | Whether to display the helper text |
| `padding` | `'none' \| 'normal'` | `'normal'` | Whether to apply padding to the helper text |
| `disabled` | `boolean` | - | Whether the text input tied with helper text is disabled |
| `style` | `StyleProp<TextStyle>` | - | Style for the helper text |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

### Icon

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `source` | `IconSource` | **Required** | Icon to display |
| `color` | `string` | `theme.colors.onSurface` (v3) or `theme.colors.text` (v2) | Color of the icon |
| `size` | `number` | **Required** | Size of icon |
| `allowFontScaling` | `boolean` | - | Whether font scaling is allowed |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

### IconButton

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Icon to display |
| `mode` | `'outlined' \| 'contained' \| 'contained-tonal'` | - | Mode of the icon button (v5.x theme v3) |
| `iconColor` | `string` | - | Color of the icon |
| `containerColor` | `string` | - | Background color of the icon container |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `selected` | `boolean` | `false` | Whether icon button is selected (v5.x theme v3) |
| `size` | `number` | `24` | Size of the icon |
| `disabled` | `boolean` | - | Whether the button is disabled |
| `animated` | `boolean` | `false` | Whether an icon change is animated |
| `accessibilityLabel` | `string` | - | Accessibility label for the button |
| `contentStyle` | `StyleProp<ViewStyle>` | - | Style of button's inner content |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the button |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | `'icon-button'` | testID for testing purposes |
| `loading` | `boolean` | `false` | Whether to show a loading indicator |

---

### Menu

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `visible` | `boolean` | **Required** | Whether the Menu is currently visible |
| `anchor` | `React.ReactNode \| { x: number; y: number }` | **Required** | The anchor to open the menu from |
| `anchorPosition` | `'top' \| 'bottom'` | - | Whether menu should open at top or bottom of anchor |
| `statusBarHeight` | `number` | - | Extra margin for translucent status bar on Android |
| `onDismiss` | `() => void` | - | Callback when Menu is dismissed |
| `overlayAccessibilityLabel` | `string` | `'Close menu'` | Accessibility label for the overlay |
| `children` | `React.ReactNode` | **Required** | Content of the Menu |
| `contentStyle` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style of menu's inner content |
| `style` | `StyleProp<ViewStyle>` | - | Style for the menu |
| `elevation` | `MD3Elevation` | `2` | Elevation level of menu's content (v5.x theme v3) |
| `mode` | `'flat' \| 'elevated'` | `'elevated'` | Mode of the menu's content (v5.x theme v3) |
| `theme` | `ThemeProp` | - | Theme override |
| `keyboardShouldPersistTaps` | `ScrollViewProps['keyboardShouldPersistTaps']` | - | Inner ScrollView prop |
| `testID` | `string` | `'menu'` | testID for testing purposes |

---

#### Menu.Item

A component to show a single list item inside a Menu.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `React.ReactNode` | **Required** | Title text for the MenuItem |
| `leadingIcon` | `IconSource` | - | Leading icon to display for the MenuItem |
| `trailingIcon` | `IconSource` | - | Trailing icon to display (v3 only) |
| `disabled` | `boolean` | - | Whether the item is disabled |
| `dense` | `boolean` | - | Sets min height with densed layout (v3 only) |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `style` | `StyleProp<ViewStyle>` | - | Style for root TouchableRipple container |
| `containerStyle` | `StyleProp<ViewStyle>` | - | Style for outermost container |
| `contentStyle` | `StyleProp<ViewStyle>` | - | Style for content container |
| `titleStyle` | `StyleProp<TextStyle>` | - | Style for Title element |
| `titleMaxFontSizeMultiplier` | `number` | `1.5` | Largest possible scale a title font can reach |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `background` | `PressableAndroidRippleConfig` | - | Feedback drawable (Android) |
| `accessibilityLabel` | `string` | - | Accessibility label |
| `accessibilityState` | `AccessibilityState` | - | Accessibility state |
| `hitSlop` | `Insets \| number` | - | Additional distance for press detection |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | `'menu-item'` | testID for testing purposes |

---

### Modal

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `dismissable` | `boolean` | `true` | Whether clicking outside the modal dismisses it |
| `dismissableBackButton` | `boolean` | `dismissable` | Whether clicking Android hardware back button dismisses dialog |
| `onDismiss` | `() => void` | `() => {}` | Callback when user dismisses the modal |
| `overlayAccessibilityLabel` | `string` | `'Close modal'` | Accessibility label for the overlay |
| `visible` | `boolean` | **Required** | Whether the modal is visible |
| `children` | `React.ReactNode` | **Required** | Content of the Modal |
| `contentContainerStyle` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the content of the modal |
| `style` | `StyleProp<ViewStyle>` | - | Style for the wrapper of the modal |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | `'modal'` | testID for testing purposes |

---

### ProgressBar

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `animatedValue` | `number` | - | Animated value (between 0 and 1) |
| `progress` | `number` | `0` | Progress value (between 0 and 1) |
| `color` | `string` | `theme.colors.primary` | Color of the progress bar |
| `indeterminate` | `boolean` | - | If the progress bar will show indeterminate progress |
| `visible` | `boolean` | `true` | Whether to show the ProgressBar |
| `fillStyle` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style of filled part of the ProgressBar |
| `style` | `StyleProp<ViewStyle>` | - | Style for the progress bar |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | `'progress-bar'` | testID for testing purposes |

---

### RadioButton

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `string` | **Required** | Value of the radio button |
| `status` | `'checked' \| 'unchecked'` | - | Status of radio button |
| `disabled` | `boolean` | - | Whether radio is disabled |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `uncheckedColor` | `string` | - | Custom color for unchecked radio |
| `color` | `string` | - | Custom color for radio |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

#### RadioButton.Android

Radio button component for Android platform (can be used on any platform).

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `string` | **Required** | Value of the radio button |
| `status` | `'checked' \| 'unchecked'` | - | Status of radio button |
| `disabled` | `boolean` | - | Whether radio is disabled |
| `onPress` | `(param?: any) => void` | - | Function to execute on press |
| `uncheckedColor` | `string` | - | Custom color for unchecked radio |
| `color` | `string` | - | Custom color for radio |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

**Note**: Extends TouchableRipple props.

---

#### RadioButton.IOS

Radio button component for iOS platform (can be used on any platform).

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `string` | **Required** | Value of the radio button |
| `status` | `'checked' \| 'unchecked'` | - | Status of radio button |
| `disabled` | `boolean` | - | Whether radio is disabled |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `color` | `string` | - | Custom color for radio |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

**Note**: Extends TouchableRipple props.

---

#### RadioButton.Group

Radio button group allows control of a group of radio buttons.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `onValueChange` | `(value: string) => void` | **Required** | Function to execute on selection change |
| `value` | `string` | **Required** | Value of the currently selected radio button |
| `children` | `React.ReactNode` | **Required** | React elements containing radio buttons |

---

#### RadioButton.Item

RadioButton.Item allows you to press the whole row (item) instead of only the RadioButton.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `string` | **Required** | Value of the radio button |
| `label` | `string` | **Required** | Label to be displayed on the item |
| `disabled` | `boolean` | - | Whether radio is disabled |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `onLongPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on long press |
| `labelStyle` | `StyleProp<TextStyle>` | - | Style that is passed to Label element |
| `labelVariant` | `MD3TypescaleKey` | `'bodyLarge'` | Label text variant (v3 only) |
| `labelMaxFontSizeMultiplier` | `number` | - | Largest possible scale a label font can reach |
| `position` | `'leading' \| 'trailing'` | `'trailing'` | Radio button control position |
| `mode` | `'android' \| 'ios'` | - | Whether to use Android or iOS RadioButton |
| `status` | `'checked' \| 'unchecked'` | - | Status of radio button |
| `color` | `string` | - | Custom color for radio |
| `uncheckedColor` | `string` | - | Custom color for unchecked radio |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `background` | `PressableAndroidRippleConfig` | - | Feedback drawable (Android) |
| `accessibilityLabel` | `string` | `label` | Accessibility label |
| `hitSlop` | `Insets \| number` | - | Additional distance for press detection |
| `style` | `StyleProp<ViewStyle>` | - | Additional styles for container View |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

### Searchbar

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `placeholder` | `string` | - | Hint text shown when the input is empty |
| `value` | `string` | **Required** | The value of the text input |
| `onChangeText` | `(query: string) => void` | - | Callback when the text input's text changes |
| `mode` | `'bar' \| 'view'` | `'bar'` | Search layout mode (v5.x theme v3) |
| `icon` | `IconSource` | - | Icon name for the left icon button |
| `iconColor` | `string` | - | Custom color for icon |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `onIconPress` | `(e: GestureResponderEvent) => void` | - | Callback if left icon acts as button |
| `onClearIconPress` | `(e: GestureResponderEvent) => void` | - | Callback for close icon button |
| `searchAccessibilityLabel` | `string` | `'search'` | Accessibility label for the button |
| `clearIcon` | `IconSource` | - | Custom icon for clear button |
| `clearAccessibilityLabel` | `string` | `'clear'` | Accessibility label for the clear button |
| `traileringIcon` | `IconSource` | - | Icon name for the right trailering icon (v5.x theme v3) |
| `traileringIconColor` | `string` | - | Custom color for the right trailering icon (v5.x theme v3) |
| `traileringRippleColor` | `ColorValue` | - | Color of trailering icon ripple effect (v5.x theme v3) |
| `onTraileringIconPress` | `(e: GestureResponderEvent) => void` | - | Callback on right trailering icon press (v5.x theme v3) |
| `traileringIconAccessibilityLabel` | `string` | - | Accessibility label for trailering icon |
| `right` | `(props) => React.ReactNode` | - | Custom React element to display on right (v5.x theme v3) |
| `showDivider` | `boolean` | `true` | Whether to show Divider at bottom (v5.x theme v3) |
| `elevation` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| Animated.Value` | `0` | Searchbar shadow and background (v5.x theme v3) |
| `inputStyle` | `StyleProp<TextStyle>` | - | Style of the TextInput component |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the searchbar |
| `loading` | `Boolean` | `false` | Custom flag for replacing clear button with activity indicator |
| `testID` | `string` | `'search-bar'` | testID for testing purposes |
| `theme` | `ThemeProp` | - | Theme override |

---

### Snackbar

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `visible` | `boolean` | **Required** | Whether the Snackbar is currently visible |
| `action` | `ButtonProps & { label: string }` | - | Label and press callback for the action button |
| `icon` | `IconSource` | - | Icon to display when onIconPress is defined (v5.x theme v3) |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect (v5.x theme v3) |
| `onIconPress` | `() => void` | - | Function to execute on icon button press (v5.x theme v3) |
| `iconAccessibilityLabel` | `string` | `'Close icon'` | Accessibility label for the icon button (v5.x theme v3) |
| `duration` | `number` | `7000` | Duration for which the Snackbar is shown |
| `onDismiss` | `() => void` | **Required** | Callback when Snackbar is dismissed |
| `children` | `React.ReactNode` | **Required** | Text content of the Snackbar |
| `elevation` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| Animated.Value` | `2` | Snackbar shadow and background (v5.x theme v3) |
| `maxFontSizeMultiplier` | `number` | - | Largest possible scale a text font can reach |
| `wrapperStyle` | `StyleProp<ViewStyle>` | - | Style for the wrapper of the snackbar |
| `contentStyle` | `StyleProp<ViewStyle>` | - | Style for the content of the snackbar |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the snackbar |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

**Static constants**:
- `Snackbar.DURATION_SHORT` = `4000`
- `Snackbar.DURATION_MEDIUM` = `7000`
- `Snackbar.DURATION_LONG` = `10000`

---

### Surface

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the Surface |
| `elevation` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| Animated.Value` | `1` | Changes shadows and background (v5.x theme v3) |
| `mode` | `'flat' \| 'elevated'` | `'elevated'` | Mode of the Surface (v5.x theme v3) |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the surface |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | `'surface'` | testID for testing purposes |

---

### Switch

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `disabled` | `boolean` | - | Disable toggling the switch |
| `value` | `boolean` | - | Value of the switch, true means 'on', false means 'off' |
| `color` | `string` | - | Custom color for switch |
| `onValueChange` | `Function` | - | Callback called with the new value when it changes |
| `style` | `StyleProp<ViewStyle>` | - | Style for the switch |
| `theme` | `ThemeProp` | - | Theme override |

---

### TextInput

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
| `cursorColor` | `string` | - | Cursor color of the input (Android only) |
| `underlineColor` | `string` | - | Inactive underline color of the input |
| `activeUnderlineColor` | `string` | - | Active underline color of the input |
| `outlineColor` | `string` | - | Inactive outline color of the input |
| `activeOutlineColor` | `string` | - | Active outline color of the input |
| `textColor` | `string` | - | Color of the text in the input |
| `dense` | `boolean` | `false` | Sets min height with densed layout |
| `multiline` | `boolean` | `false` | Whether the input can have multiple lines |
| `numberOfLines` | `number` | - | Number of lines to show in the input (Android only) |
| `onFocus` | `(args: any) => void` | - | Callback when the text input is focused |
| `onBlur` | `(args: any) => void` | - | Callback when the text input is blurred |
| `render` | `(props: RenderProps) => React.ReactNode` | - | Callback to render a custom input component |
| `value` | `string` | - | Value of the text input |
| `style` | `StyleProp<TextStyle>` | - | Style for the input |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |
| `contentStyle` | `StyleProp<TextStyle>` | - | Pass custom style directly to the input |
| `outlineStyle` | `StyleProp<ViewStyle>` | - | Style override for outlined wrapper |
| `underlineStyle` | `StyleProp<ViewStyle>` | - | Style override for underlined wrapper |
| `editable` | `boolean` | `true` | Whether the input is editable |

---

#### TextInput.Icon

A component to render a leading / trailing icon in the TextInput.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Icon to show |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `forceTextInputFocus` | `boolean` | `true` | Whether the TextInput will focus after onPress |
| `color` | `string \| ((isTextInputFocused: boolean) => string)` | - | Color of the icon or function returning color |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `disabled` | `boolean` | - | Whether the icon button is disabled |
| `style` | `StyleProp<ViewStyle>` | - | Style for the icon container |
| `theme` | `ThemeProp` | - | Theme override |

---

#### TextInput.Affix

A component to render a leading / trailing text in the TextInput.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | **Required** | Text to show |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `onLayout` | `(event: LayoutChangeEvent) => void` | - | Callback for layout changes |
| `accessibilityLabel` | `string` | `text` | Accessibility label |
| `textStyle` | `StyleProp<TextStyle>` | - | Style that is passed to the Text element |
| `theme` | `ThemeProp` | - | Theme override |

---

### ToggleButton

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Icon to display for the ToggleButton |
| `size` | `number` | - | Size of the icon |
| `iconColor` | `string` | - | Custom text color for button |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `disabled` | `boolean` | - | Whether the button is disabled |
| `accessibilityLabel` | `string` | - | Accessibility label for the ToggleButton |
| `onPress` | `(value?: GestureResponderEvent \| string) => void` | - | Function to execute on press |
| `value` | `string` | - | Value of button |
| `status` | `'checked' \| 'unchecked'` | - | Status of button |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the button |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

#### ToggleButton.Group

Group of toggle buttons with single or multiple selection.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `onValueChange` | `(value: string) => void` | **Required** | Function to execute on selection change |
| `value` | `string` | **Required** | Value of the currently selected toggle button |
| `children` | `React.ReactNode` | **Required** | React elements containing toggle buttons |
| `style` | `StyleProp<ViewStyle>` | - | Style for the group container |
| `theme` | `ThemeProp` | - | Theme override |

---

#### ToggleButton.Row

Group of toggle buttons displayed in a row.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | React elements containing toggle buttons |
| `style` | `StyleProp<ViewStyle>` | - | Style for the row container |
| `theme` | `ThemeProp` | - | Theme override |

---

### SegmentedButtons

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `value` | `string \| string[]` | **Required** | Value of the currently selected segmented button(s) |
| `onValueChange` | `(value: string \| string[]) => void` | **Required** | Function to execute on selection change |
| `multiSelect` | `boolean` | `false` | Support multiple selected options |
| `buttons` | `Array<ButtonConfig>` | **Required** | Buttons to display as options |
| `density` | `'regular' \| 'small' \| 'medium' \| 'high'` | - | Density applied to the height |
| `style` | `StyleProp<ViewStyle>` | - | Style for the segmented buttons |
| `theme` | `ThemeProp` | - | Theme override |

**Button Config**: `{ value, icon?, disabled?, accessibilityLabel?, checkedColor?, uncheckedColor?, onPress?, label?, showSelectedCheck?, style?, labelStyle?, testID? }`

---

### TouchableRipple

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `borderless` | `boolean` | `false` | Whether to render the ripple outside the view bounds |
| `background` | `Object` | - | Type of background drawable (Android) |
| `centered` | `boolean` | - | Whether to start the ripple at the center (Web) |
| `disabled` | `boolean` | - | Whether to prevent interaction with the touchable |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `onLongPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on long press |
| `onPressIn` | `(e: GestureResponderEvent) => void` | - | Function to execute on press in |
| `onPressOut` | `(e: GestureResponderEvent) => void` | - | Function to execute on press out |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect (Android >= 5.0 and Web) |
| `underlayColor` | `string` | - | Color of the underlay for highlight effect (Android < 5.0 and iOS) |
| `children` | `React.ReactNode \| ((state) => React.ReactNode)` | **Required** | Content of the TouchableRipple |
| `style` | `StyleProp<ViewStyle> \| ((state) => StyleProp<ViewStyle>)` | - | Style for the touchable |
| `theme` | `ThemeProp` | - | Theme override |

**Static property**: `TouchableRipple.supported` = `true`

---

## Typography Components

### Text

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `variant` | `VariantProp` | - | Variant defines appropriate text styles (v5.x theme v3) |
| `children` | `React.ReactNode` | **Required** | Text content |
| `style` | `StyleProp<TextStyle>` | - | Style for the text |
| `theme` | `ThemeProp` | - | Theme override |

**Available variants** (v5.x theme v3):
- Display: `displayLarge`, `displayMedium`, `displaySmall`
- Headline: `headlineLarge`, `headlineMedium`, `headlineSmall`
- Title: `titleLarge`, `titleMedium`, `titleSmall`
- Label: `labelLarge`, `labelMedium`, `labelSmall`
- Body: `bodyLarge`, `bodyMedium`, `bodySmall`

**Legacy components** (theme v2): `Caption`, `Headline`, `Paragraph`, `Subheading`, `Title`

---

## Avatar Components

### Avatar.Icon

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Icon to display for the Avatar |
| `size` | `number` | `64` | Size of the avatar |
| `color` | `string` | - | Custom color for the icon |
| `style` | `StyleProp<ViewStyle>` | - | Style for the avatar |
| `theme` | `ThemeProp` | - | Theme override |

### Avatar.Image

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `source` | `ImageSourcePropType` | **Required** | Image source for the Avatar |
| `size` | `number` | `64` | Size of the avatar |
| `style` | `StyleProp<ViewStyle>` | - | Style for the avatar |
| `theme` | `ThemeProp` | - | Theme override |
| `onError` | `(error) => void` | - | Callback on image load error |
| `onLayout` | `(event) => void` | - | Callback on layout change |
| `onLoad` | `() => void` | - | Callback on image load success |
| `onLoadEnd` | `() => void` | - | Callback when image loading ends |
| `onLoadStart` | `() => void` | - | Callback when image loading starts |

### Avatar.Text

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | **Required** | Initials to display for the Avatar |
| `size` | `number` | `64` | Size of the avatar |
| `color` | `string` | - | Custom color for the text |
| `labelStyle` | `StyleProp<TextStyle>` | - | Style for the label text |
| `style` | `StyleProp<ViewStyle>` | - | Style for the avatar |
| `theme` | `ThemeProp` | - | Theme override |
| `maxFontSizeMultiplier` | `number` | - | Largest possible scale a font can reach |

---

## List Components

### List.Item

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `React.ReactNode \| ((props) => React.ReactNode)` | **Required** | Title text for the list item |
| `description` | `React.ReactNode \| ((props) => React.ReactNode)` | - | Description text for the list item |
| `left` | `(props: { color, style }) => React.ReactNode` | - | Callback returning React element for left side |
| `right` | `(props: { color, style? }) => React.ReactNode` | - | Callback returning React element for right side |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `style` | `StyleProp<ViewStyle>` | - | Style for the TouchableRipple container |
| `containerStyle` | `StyleProp<ViewStyle>` | - | Style for the outer container |
| `contentStyle` | `StyleProp<ViewStyle>` | - | Style for the content container |
| `titleStyle` | `StyleProp<TextStyle>` | - | Style for Title element |
| `descriptionStyle` | `StyleProp<TextStyle>` | - | Style for Description element |
| `titleNumberOfLines` | `number` | `1` | Max number of lines for Title |
| `descriptionNumberOfLines` | `number` | `2` | Max number of lines for Description |
| `titleEllipsizeMode` | `EllipsizeProp` | - | Ellipsize mode for the Title |
| `descriptionEllipsizeMode` | `EllipsizeProp` | - | Ellipsize mode for the Description |
| `titleMaxFontSizeMultiplier` | `number` | - | Largest possible scale for title font |
| `descriptionMaxFontSizeMultiplier` | `number` | - | Largest possible scale for description font |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

#### List.Accordion

A component used to display an expandable list item.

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
| `titleNumberOfLines` | `number` | `1` | Max number of lines for Title |
| `descriptionNumberOfLines` | `number` | `2` | Max number of lines for Description |
| `titleEllipsizeMode` | `EllipsizeProp` | - | Ellipsize mode for the Title |
| `descriptionEllipsizeMode` | `EllipsizeProp` | - | Ellipsize mode for the Description |
| `titleMaxFontSizeMultiplier` | `number` | - | Largest possible scale for title font |
| `descriptionMaxFontSizeMultiplier` | `number` | - | Largest possible scale for description font |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

#### List.AccordionGroup

Manages the expansion state for a group of List.Accordion components.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `expandedId` | `string \| number` | - | ID of the currently expanded accordion |
| `onAccordionPress` | `(expandedId: string \| number) => void` | - | Function called when accordion is pressed |
| `children` | `React.ReactNode` | **Required** | List.Accordion components |
| `theme` | `ThemeProp` | - | Theme override |

---

#### List.Icon

A component to show an icon in a List.Item.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Icon to show |
| `color` | `string` | - | Color for the icon |
| `style` | `StyleProp<ViewStyle>` | - | Style for the icon wrapper |
| `theme` | `ThemeProp` | - | Theme override |

---

#### List.Image

A component to show an image in a List.Item.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `source` | `ImageSourcePropType` | **Required** | Image source (from React Native Image) |
| `style` | `StyleProp<ViewStyle>` | - | Style for the image |
| `theme` | `ThemeProp` | - | Theme override |

---

#### List.Section

A component to group related list items.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `string` | - | Title text for the section |
| `children` | `React.ReactNode` | **Required** | Content of the section |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |
| `titleStyle` | `StyleProp<TextStyle>` | - | Style for the title |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

#### List.Subheader

A component to show a subheader in a list.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the subheader |
| `style` | `StyleProp<ViewStyle>` | - | Style for the subheader |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

## DataTable Components

### DataTable

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the DataTable |
| `style` | `StyleProp<ViewStyle>` | - | Style for the data table |

---

#### DataTable.Header

Header component for DataTable.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | DataTable.Title components |
| `style` | `StyleProp<ViewStyle>` | - | Style for the header container |
| `theme` | `ThemeProp` | - | Theme override |

---

#### DataTable.Title

Title component for DataTable header.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Text content of the title |
| `numeric` | `boolean` | `false` | Whether content is numeric (right-aligned) |
| `onPress` | `() => void` | - | Function to execute on press |
| `sortDirection` | `'ascending' \| 'descending'` | - | Sort direction indicator |
| `numberOfLines` | `number` | `1` | Max number of lines for the title |
| `textStyle` | `StyleProp<TextStyle>` | - | Style for the title text |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |
| `maxFontSizeMultiplier` | `number` | - | Largest possible scale a font can reach |
| `accessibilityLabel` | `string` | - | Accessibility label |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

#### DataTable.Row

Row component for DataTable.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | DataTable.Cell components |
| `onPress` | `() => void` | - | Function to execute on press |
| `onLongPress` | `() => void` | - | Function to execute on long press |
| `style` | `StyleProp<ViewStyle>` | - | Style for the row container |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `accessibilityLabel` | `string` | - | Accessibility label |
| `accessibilityState` | `AccessibilityState` | - | Accessibility state |
| `accessibilityRole` | `AccessibilityRole` | - | Accessibility role |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

#### DataTable.Cell

Cell component for DataTable.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the cell |
| `numeric` | `boolean` | `false` | Whether content is numeric (right-aligned) |
| `onPress` | `() => void` | - | Function to execute on press |
| `onLongPress` | `() => void` | - | Function to execute on long press |
| `style` | `StyleProp<ViewStyle>` | - | Style for the cell container |
| `textStyle` | `StyleProp<TextStyle>` | - | Style for the cell text |
| `maxFontSizeMultiplier` | `number` | - | Largest possible scale a font can reach |
| `accessibilityLabel` | `string` | - | Accessibility label |
| `accessibilityState` | `AccessibilityState` | - | Accessibility state |
| `accessibilityRole` | `AccessibilityRole` | - | Accessibility role |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

#### DataTable.Pagination

Pagination component for DataTable.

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
| `selectPageDropdownLabel` | `React.ReactNode` | - | Label for page dropdown |
| `dropdownItemLabel` | `(props: {item: number}) => string` | - | Label function for dropdown items |
| `accessibilityLabel` | `string` | - | Accessibility label for pagination controls |
| `selectPageDropdownAccessibilityLabel` | `string` | - | Accessibility label for page dropdown |
| `style` | `StyleProp<ViewStyle>` | - | Style for the pagination container |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

## Drawer Components

### Drawer.Item

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | **Required** | Label text of the drawer item |
| `icon` | `IconSource` | - | Icon to display for the drawer item |
| `active` | `boolean` | - | Whether to highlight the drawer item as active |
| `onPress` | `() => void` | - | Function to execute on press |
| `accessibilityLabel` | `string` | - | Accessibility label for the button |
| `style` | `StyleProp<ViewStyle>` | - | Style for the drawer item |
| `theme` | `ThemeProp` | - | Theme override |

---

#### Drawer.CollapsedItem

Collapsed drawer item displays only an icon.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | **Required** | Label text of the drawer item |
| `icon` | `IconSource` | - | Icon to display for the drawer item |
| `active` | `boolean` | - | Whether to highlight the drawer item as active |
| `onPress` | `() => void` | - | Function to execute on press |
| `accessibilityLabel` | `string` | - | Accessibility label for the button |
| `style` | `StyleProp<ViewStyle>` | - | Style for the drawer item |
| `theme` | `ThemeProp` | - | Theme override |

---

#### Drawer.Section

A component to group drawer items.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `string` | - | Title text for the section |
| `children` | `React.ReactNode` | **Required** | Content of the section |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | - | testID for testing purposes |

---

## Advanced FAB Components

### AnimatedFAB

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Icon to display for the FAB |
| `label` | `string` | **Required** | Label for extended FAB |
| `extended` | `boolean` | **Required** | Whether FAB should start animation to extend |
| `uppercase` | `boolean` | `!theme.isV3` | Make the label text uppercased |
| `background` | `PressableAndroidRippleConfig` | - | Type of background drawable (Android) |
| `accessibilityLabel` | `string` | `label` | Accessibility label for the FAB |
| `accessibilityState` | `AccessibilityState` | - | Accessibility state for the FAB |
| `color` | `string` | - | Custom color for the icon and label |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `disabled` | `boolean` | - | Whether FAB is disabled |
| `visible` | `boolean` | `true` | Whether FAB is currently visible |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `onLongPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on long press |
| `delayLongPress` | `number` | - | Milliseconds before executing onLongPress |
| `iconMode` | `'static' \| 'dynamic'` | `'dynamic'` | Whether icon should be translated or static |
| `animateFrom` | `'left' \| 'right'` | `'right'` | Direction animation should be performed from |
| `labelMaxFontSizeMultiplier` | `number` | - | Largest possible scale a label font can reach |
| `variant` | `'primary' \| 'secondary' \| 'tertiary' \| 'surface'` | `'primary'` | Color mappings variant (v5.x theme v3) |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the FAB |
| `hitSlop` | `TouchableRippleProps['hitSlop']` | - | Additional distance for press detection |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | `'animated-fab'` | testID for testing purposes |

---

### FAB.Group

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `actions` | `Array<ActionConfig>` | **Required** | Action items to display in speed dial |
| `icon` | `IconSource` | **Required** | Icon to display for the FAB |
| `open` | `boolean` | **Required** | Whether the speed dial is open |
| `onStateChange` | `(state: { open: boolean }) => void` | **Required** | Callback on opening and closing the speed dial |
| `visible` | `boolean` | **Required** | Whether FAB is currently visible |
| `accessibilityLabel` | `string` | - | Accessibility label for the FAB |
| `color` | `string` | - | Custom color for the FAB |
| `backdropColor` | `string` | - | Custom backdrop color for opened speed dial |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on pressing the FAB |
| `onLongPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on long press |
| `toggleStackOnLongPress` | `boolean` | - | Makes actions stack appear on long press |
| `delayLongPress` | `number` | `200` | Changes the delay for long press reaction |
| `enableLongPressWhenStackOpened` | `boolean` | `false` | Allows for onLongPress when stack is opened |
| `style` | `StyleProp<ViewStyle>` | - | Style for the group |
| `fabStyle` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the FAB button |
| `variant` | `'primary' \| 'secondary' \| 'tertiary' \| 'surface'` | `'primary'` | Color mappings variant (v5.x theme v3) |
| `theme` | `ThemeProp` | - | Theme override |
| `label` | `string` | - | Optional label for FAB |
| `testID` | `string` | - | testID for testing purposes |

**Action Config**: `{ icon, label?, color?, labelTextColor?, accessibilityLabel?, accessibilityHint?, style?, containerStyle?, wrapperStyle?, labelStyle?, labelMaxFontSizeMultiplier?, onPress, onLongPress?, size?, testID?, rippleColor? }`

---

## Utility Components

### Portal

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the Portal |
| `theme` | `InternalTheme` | - | Theme override |

**Note**: Portal is automatically included in `PaperProvider`. Use it to render components above other elements (similar to Modal).

---

#### Portal.Host

Portal host renders all of its children Portal elements. If you're using the Provider component, it already includes Portal.Host.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactNode` | **Required** | Content of the app |

**Note**: Portal elements under your app are rendered alongside your app and will appear above it like a Modal.

---

## Layout Components

### Appbar

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `dark` | `boolean` | - | Whether the background color is a dark color |
| `children` | `React.ReactNode` | **Required** | Content of the Appbar |
| `mode` | `'small' \| 'medium' \| 'large' \| 'center-aligned'` | `'small'` | Mode of the Appbar (v5.x theme v3) |
| `elevated` | `boolean` | - | Whether Appbar background should have elevation (v5.x theme v3) |
| `safeAreaInsets` | `{ bottom?: number; top?: number; left?: number; right?: number }` | - | Safe area insets for the Appbar |
| `theme` | `ThemeProp` | - | Theme override |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the appbar |

---

#### Appbar.Header

A component to use as a header at the top of the screen.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `dark` | `boolean` | - | Whether the background color is a dark color |
| `statusBarHeight` | `number` | Auto (SafeArea) | Extra padding for translucent status bar |
| `mode` | `'small' \| 'medium' \| 'large' \| 'center-aligned'` | iOS: `'center-aligned'`, Android: `'small'` | Mode of the Appbar (v3 only) |
| `elevated` | `boolean` | `false` | Whether Appbar background should have elevation (v3 only) |
| `children` | `React.ReactNode` | **Required** | Content of the header |
| `theme` | `ThemeProp` | - | Theme override |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the header |
| `testID` | `string` | `'appbar-header'` | testID for testing purposes |

---

#### Appbar.Action

A component used to display an action item in the appbar.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `icon` | `IconSource` | **Required** | Name of the icon to show |
| `color` | `string` | Auto | Custom color for action icon |
| `size` | `number` | `24` | Optional icon size |
| `disabled` | `boolean` | - | Whether the button is disabled |
| `accessibilityLabel` | `string` | - | Accessibility label for the button |
| `onPress` | `() => void` | - | Function to execute on press |
| `isLeading` | `boolean` | - | Whether it's the leading button (v3 only) |
| `rippleColor` | `ColorValue` | - | Color of the ripple effect |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the action button |
| `theme` | `ThemeProp` | - | Theme override |

---

#### Appbar.BackAction

A component used to display a back button in the appbar.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `color` | `string` | Auto | Custom color for back icon |
| `size` | `number` | `24` | Optional icon size |
| `disabled` | `boolean` | - | Whether the button is disabled |
| `accessibilityLabel` | `string` | `'Back'` | Accessibility label for the button |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the back button |

---

#### Appbar.Content

A component used to display a title and optional subtitle in an appbar.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `React.ReactNode` | **Required** | Text or component for the title |
| `titleStyle` | `StyleProp<TextStyle>` | - | Style for the title (if string) |
| `titleRef` | `React.RefObject<TextRef>` | - | Reference for the title |
| `subtitle` | `React.ReactNode` | - | Text for the subtitle (deprecated in v5.x) |
| `subtitleStyle` | `StyleProp<TextStyle>` | - | Style for the subtitle (deprecated in v5.x) |
| `onPress` | `(e: GestureResponderEvent) => void` | - | Function to execute on press |
| `disabled` | `boolean` | - | If true, disable all interactions |
| `color` | `string` | Auto | Custom color for the text |
| `titleMaxFontSizeMultiplier` | `number` | - | Largest possible scale a title font can reach |
| `mode` | `'small' \| 'medium' \| 'large' \| 'center-aligned'` | `'small'` | Mode of the content (internal) |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | `'appbar-content'` | testID for testing purposes |

---

### BottomNavigation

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
| `renderTouchable` | `(props) => React.ReactNode` | - | Callback which returns a React element as touchable |
| `getAccessibilityLabel` | `(props) => string \| undefined` | - | Get accessibility label for the tab button |
| `getBadge` | `(props) => boolean \| number \| string \| undefined` | - | Get badge for the tab |
| `getColor` | `(props) => string \| undefined` | - | Get color for the tab |
| `getLabelText` | `(props) => string \| undefined` | - | Get label text for the tab |
| `getLazy` | `(props) => boolean \| undefined` | `route.lazy` | Get lazy for the current screen |
| `getTestID` | `(props) => string \| undefined` | - | Get the id to locate this tab button in tests |
| `onTabPress` | `(props) => void` | - | Function to execute on tab press |
| `onTabLongPress` | `(props) => void` | - | Function to execute on tab long press |
| `activeColor` | `string` | - | Custom color for icon and label in the active tab |
| `inactiveColor` | `string` | - | Custom color for icon and label in the inactive tab |
| `sceneAnimationEnabled` | `boolean` | `false` | Whether animation is enabled for scenes transitions |
| `sceneAnimationType` | `'opacity' \| 'shifting'` | `'opacity'` | The scene animation effect |
| `sceneAnimationEasing` | `EasingFunction` | - | The scene animation Easing |
| `keyboardHidesNavigationBar` | `boolean` | `Platform.OS === 'android'` | Whether the bottom navigation bar is hidden when keyboard is shown |
| `safeAreaInsets` | `{ top?: number; right?: number; bottom?: number; left?: number }` | - | Safe area insets for the tab bar |
| `barStyle` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the bottom navigation bar |
| `labelMaxFontSizeMultiplier` | `number` | `1` | Largest possible scale a label font can reach |
| `style` | `StyleProp<ViewStyle>` | - | Style for the container |
| `activeIndicatorStyle` | `StyleProp<ViewStyle>` | - | Style for the active indicator |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | `'bottom-navigation'` | testID for testing purposes |

**Static methods**: `BottomNavigation.SceneMap()`

---

#### BottomNavigation.Bar

A standalone navigation bar that can be used with React Navigation's Bottom Tabs Navigator.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `navigationState` | `NavigationState<Route>` | **Required** | State for the bottom navigation (index and routes) |
| `onTabPress` | `(props) => void` | **Required** | Function to execute on tab press |
| `shifting` | `boolean` | `false` (v3) or based on tab count | Whether the shifting style is used |
| `labeled` | `boolean` | `true` | Whether to show labels in tabs |
| `compact` | `boolean` | `!theme.isV3` | Whether tabs should be spread across entire width |
| `renderIcon` | `(props) => React.ReactNode` | - | Callback returning React Element for tab icon |
| `renderLabel` | `(props) => React.ReactNode` | - | Callback returning React Element for tab label |
| `renderTouchable` | `(props) => React.ReactNode` | `<Touchable />` | Callback returning React element as touchable |
| `getAccessibilityLabel` | `(props) => string \| undefined` | `route.accessibilityLabel` | Get accessibility label for the tab button |
| `getBadge` | `(props) => boolean \| number \| string \| undefined` | `route.badge` | Get badge for the tab |
| `getColor` | `(props) => string \| undefined` | `route.color` | Get color for the tab |
| `getLabelText` | `(props) => string \| undefined` | `route.title` | Get label text for the tab |
| `getTestID` | `(props) => string \| undefined` | `route.testID` | Get the id to locate this tab button in tests |
| `onTabLongPress` | `(props) => void` | - | Function to execute on tab long press |
| `activeColor` | `string` | Auto | Custom color for icon and label in the active tab |
| `inactiveColor` | `string` | Auto | Custom color for icon and label in the inactive tab |
| `keyboardHidesNavigationBar` | `boolean` | `Platform.OS === 'android'` | Whether the bar is hidden when keyboard shown |
| `safeAreaInsets` | `{ top?: number; right?: number; bottom?: number; left?: number }` | Auto (SafeArea) | Safe area insets for the tab bar |
| `style` | `Animated.WithAnimatedValue<StyleProp<ViewStyle>>` | - | Style for the navigation bar |
| `activeIndicatorStyle` | `StyleProp<ViewStyle>` | - | Style for the active indicator (v3 only) |
| `labelMaxFontSizeMultiplier` | `number` | `1` | Largest possible scale a label font can reach |
| `animationEasing` | `EasingFunction` | - | The scene animation Easing |
| `theme` | `ThemeProp` | - | Theme override |
| `testID` | `string` | `'bottom-navigation-bar'` | testID for testing purposes |

**Route object properties:**
- `key`: unique key (required)
- `title`: tab label text
- `focusedIcon`: icon for focused tab
- `unfocusedIcon`: icon for unfocused tab (v3)
- `badge`: badge to show (boolean, string, or number)
- `color`: background color for shifting (v2)
- `accessibilityLabel`: accessibility label
- `testID`: test id

---

### Tooltip

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `children` | `React.ReactElement` | **Required** | Tooltip reference element |
| `enterTouchDelay` | `number` | `500` | Milliseconds before showing the tooltip |
| `leaveTouchDelay` | `number` | `1500` | Milliseconds after user stops touching before hiding |
| `title` | `string` | **Required** | Tooltip title |
| `titleMaxFontSizeMultiplier` | `number` | - | Largest possible scale a title font can reach |
| `theme` | `ThemeProp` | - | Theme override |

---

## Type Definitions Reference

### Common Types

```typescript
// Icon source can be a string, image, object with direction, or a function
type IconSource = 
  | string 
  | ImageSourcePropType 
  | { source: string | ImageSourcePropType; direction: 'rtl' | 'ltr' | 'auto' }
  | ((props: { color: string; size: number }) => React.ReactNode)

// Theme override
type ThemeProp = any

// Elevation levels for v3
type MD3Elevation = 0 | 1 | 2 | 3 | 4 | 5

// Ellipsize modes
type EllipsizeProp = 'head' | 'middle' | 'tail' | 'clip'
```

---

## Notes

1. **Theme Version**: Many props are marked as "Available in v5.x with theme version 3" which indicates they only work when using Material Design 3 theme.

2. **Deprecated Props**: Some props like `Button.color` are deprecated and replaced with more specific props like `buttonColor` and `textColor`.

3. **Platform-Specific**: Some props like `cursorColor` only work on specific platforms (Android).

4. **Sub-components**: Many components have sub-components accessible via dot notation (e.g., `Card.Content`, `Dialog.Actions`).

5. **Default Values**: Values marked with `-` have no default or inherit from theme/context.

6. **Type Imports**: All components accept standard React Native props that are not listed here (e.g., View props, TextInput props).

---

**Generated from React Native Paper v5.14.5**

