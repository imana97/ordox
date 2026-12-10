export interface EventDefinition {
  name: string;
  signature: string;
  description: string;
}

export const componentEvents: Record<string, EventDefinition[]> = {
  // Appbar.Action
  'Appbar.Action': [
    { name: 'onPress', signature: '() => void', description: 'Function to execute on press' },
  ],

  // Appbar.BackAction
  'Appbar.BackAction': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
  ],

  // Appbar.Content
  'Appbar.Content': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
  ],

  // Banner
  'Banner': [
    { name: 'onShowAnimationFinished', signature: 'Animated.EndCallback', description: 'Callback after opening animation' },
    { name: 'onHideAnimationFinished', signature: 'Animated.EndCallback', description: 'Callback after closing animation' },
  ],

  // Button
  'Button': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
    { name: 'onPressIn', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press in' },
    { name: 'onPressOut', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press out' },
    { name: 'onLongPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on long press' },
  ],

  // Card
  'Card': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
    { name: 'onPressIn', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press in' },
    { name: 'onPressOut', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press out' },
    { name: 'onLongPress', signature: '() => void', description: 'Function to execute on long press' },
  ],

  // Checkbox
  'Checkbox': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
  ],

  // Checkbox.Android
  'Checkbox.Android': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
  ],

  // Checkbox.IOS
  'Checkbox.IOS': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
  ],

  // Chip
  'Chip': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
    { name: 'onLongPress', signature: '() => void', description: 'Function to execute on long press' },
    { name: 'onPressIn', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press in' },
    { name: 'onPressOut', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press out' },
    { name: 'onClose', signature: '() => void', description: 'Function to execute on close button press' },
  ],

  // Dialog
  'Dialog': [
    { name: 'onDismiss', signature: '() => void', description: 'Callback when user dismisses the dialog' },
  ],

  // Drawer.Item
  'Drawer.Item': [
    { name: 'onPress', signature: '() => void', description: 'Function to execute on press' },
  ],

  // Drawer.CollapsedItem
  'Drawer.CollapsedItem': [
    { name: 'onPress', signature: '() => void', description: 'Function to execute on press' },
  ],

  // FAB
  'FAB': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
    { name: 'onLongPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on long press' },
  ],

  // IconButton
  'IconButton': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
  ],

  // List.Accordion
  'List.Accordion': [
    { name: 'onPress', signature: '() => void', description: 'Function to execute on press' },
  ],

  // List.AccordionGroup
  'List.AccordionGroup': [
    { name: 'onAccordionPress', signature: '(expandedId: string | number) => void', description: 'Function called when accordion is pressed' },
  ],

  // List.Item
  'List.Item': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
  ],

  // Menu
  'Menu': [
    { name: 'onDismiss', signature: '() => void', description: 'Callback when Menu is dismissed' },
  ],

  // Menu.Item
  'Menu.Item': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
  ],

  // Modal
  'Modal': [
    { name: 'onDismiss', signature: '() => void', description: 'Callback when user dismisses the modal' },
  ],

  // RadioButton
  'RadioButton': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
  ],

  // RadioButton.Android
  'RadioButton.Android': [
    { name: 'onPress', signature: '(param?: any) => void', description: 'Function to execute on press' },
  ],

  // RadioButton.IOS
  'RadioButton.IOS': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
  ],

  // RadioButton.Group
  'RadioButton.Group': [
    { name: 'onValueChange', signature: '(value: string) => void', description: 'Function to execute on selection change' },
  ],

  // RadioButton.Item
  'RadioButton.Item': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
    { name: 'onLongPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on long press' },
  ],

  // Searchbar
  'Searchbar': [
    { name: 'onChangeText', signature: '(query: string) => void', description: 'Callback when the text input\'s text changes' },
    { name: 'onIconPress', signature: '(e: GestureResponderEvent) => void', description: 'Callback if left icon acts as button' },
    { name: 'onClearIconPress', signature: '(e: GestureResponderEvent) => void', description: 'Callback for close icon button' },
    { name: 'onTraileringIconPress', signature: '(e: GestureResponderEvent) => void', description: 'Callback on right trailering icon press' },
  ],

  // SegmentedButtons
  'SegmentedButtons': [
    { name: 'onValueChange', signature: '(value: string | string[]) => void', description: 'Function to execute on selection change' },
  ],

  // Snackbar
  'Snackbar': [
    { name: 'onDismiss', signature: '() => void', description: 'Callback when Snackbar is dismissed' },
    { name: 'onIconPress', signature: '() => void', description: 'Function to execute on icon button press' },
    { name: 'action.onPress', signature: '() => void', description: 'Function to execute when action button is pressed' },
  ],

  // Switch
  'Switch': [
    { name: 'onValueChange', signature: '(value: boolean) => void', description: 'Callback called with the new value when it changes' },
  ],

  // TextInput
  'TextInput': [
    { name: 'onChangeText', signature: '(text: string) => void', description: 'Callback when text input\'s text changes' },
    { name: 'onFocus', signature: '(e: any) => void', description: 'Callback when the text input is focused' },
    { name: 'onBlur', signature: '(e: any) => void', description: 'Callback when the text input is blurred' },
    { name: 'onSubmitEditing', signature: '(e: any) => void', description: 'Callback when submit button is pressed' },
  ],

  // ToggleButton
  'ToggleButton': [
    { name: 'onPress', signature: '(value?: GestureResponderEvent | string) => void', description: 'Function to execute on press' },
  ],

  // ToggleButton.Group
  'ToggleButton.Group': [
    { name: 'onValueChange', signature: '(value: string) => void', description: 'Function to execute on selection change' },
  ],

  // TouchableRipple
  'TouchableRipple': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
    { name: 'onLongPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on long press' },
    { name: 'onPressIn', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press in' },
    { name: 'onPressOut', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press out' },
  ],

  // Avatar.Image
  'Avatar.Image': [
    { name: 'onError', signature: '(error: any) => void', description: 'Callback on image load error' },
    { name: 'onLayout', signature: '(event: any) => void', description: 'Callback on layout change' },
    { name: 'onLoad', signature: '() => void', description: 'Callback on image load success' },
    { name: 'onLoadEnd', signature: '() => void', description: 'Callback when image loading ends' },
    { name: 'onLoadStart', signature: '() => void', description: 'Callback when image loading starts' },
  ],

  // Checkbox.Item
  'Checkbox.Item': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
    { name: 'onLongPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on long press' },
  ],

  // DataTable.Title
  'DataTable.Title': [
    { name: 'onPress', signature: '() => void', description: 'Function to execute on press' },
  ],

  // DataTable.Row
  'DataTable.Row': [
    { name: 'onPress', signature: '() => void', description: 'Function to execute on press' },
    { name: 'onLongPress', signature: '() => void', description: 'Function to execute on long press' },
  ],

  // DataTable.Cell
  'DataTable.Cell': [
    { name: 'onPress', signature: '() => void', description: 'Function to execute on press' },
    { name: 'onLongPress', signature: '() => void', description: 'Function to execute on long press' },
  ],

  // DataTable.Pagination
  'DataTable.Pagination': [
    { name: 'onPageChange', signature: '(page: number) => void', description: 'Function called when page changes' },
    { name: 'onItemsPerPageChange', signature: '(numberOfItemsPerPage: number) => void', description: 'Function called when items per page changes' },
    { name: 'dropdownItemLabel', signature: '(props: {item: number}) => string', description: 'Label function for dropdown items (returns string)' },
  ],

  // AnimatedFAB
  'AnimatedFAB': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
    { name: 'onLongPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on long press' },
  ],

  // FAB.Group
  'FAB.Group': [
    { name: 'onStateChange', signature: '(state: { open: boolean }) => void', description: 'Callback on opening and closing the speed dial' },
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on pressing the FAB' },
    { name: 'onLongPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on long press' },
  ],

  // BottomNavigation
  'BottomNavigation': [
    { name: 'onIndexChange', signature: '(index: number) => void', description: 'Callback on tab change' },
    { name: 'onTabPress', signature: '(props: any) => void', description: 'Function to execute on tab press' },
    { name: 'onTabLongPress', signature: '(props: any) => void', description: 'Function to execute on tab long press' },
  ],

  // BottomNavigation.Bar
  'BottomNavigation.Bar': [
    { name: 'onTabPress', signature: '(props: any) => void', description: 'Function to execute on tab press' },
    { name: 'onTabLongPress', signature: '(props: any) => void', description: 'Function to execute on tab long press' },
  ],

  // TextInput.Icon
  'TextInput.Icon': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
  ],

  // TextInput.Affix
  'TextInput.Affix': [
    { name: 'onPress', signature: '(e: GestureResponderEvent) => void', description: 'Function to execute on press' },
    { name: 'onLayout', signature: '(event: LayoutChangeEvent) => void', description: 'Callback for layout changes' },
  ],
};

export function getComponentEvents(componentType: string, customComponentProperties?: Array<{ name: string; type: string; tsType: string }>): EventDefinition[] {
  // Check if this is a custom component
  if (componentType.startsWith('custom-') && customComponentProperties) {
    // Return function properties as events
    return customComponentProperties
      .filter(prop => prop.type === 'function')
      .map(prop => ({
        name: prop.name,
        signature: prop.tsType || '() => void',
        description: `Custom component function: ${prop.name}`,
      }));
  }
  
  return componentEvents[componentType] || [];
}

// Screen lifecycle events (simplified - runs in useEffect hook)
export const screenLifecycleEvents: EventDefinition[] = [
  {
    name: 'onEnter',
    signature: '(navigation: any, route: any) => void',
    description: 'Called when screen mounts (runs in useEffect)',
  },
  {
    name: 'onLeave',
    signature: '() => void',
    description: 'Called when screen unmounts (runs in useEffect cleanup)',
  },
];

