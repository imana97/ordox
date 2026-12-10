import { Searchbar } from 'react-native-paper';

interface SearchbarProps {
  props: Record<string, any>;
}

export const renderSearchbar = ({ props }: SearchbarProps) => {
  return (
    <Searchbar
      placeholder={props.placeholder || 'Search'}
      value={props.value || ''}
      onChangeText={props.onChangeText || (() => {})}
      mode={props.mode}
      icon={props.icon}
      iconColor={props.iconColor}
      rippleColor={props.rippleColor}
      onIconPress={props.onIconPress}
      onClearIconPress={props.onClearIconPress}
      searchAccessibilityLabel={props.searchAccessibilityLabel}
      clearIcon={props.clearIcon}
      clearAccessibilityLabel={props.clearAccessibilityLabel}
      traileringIcon={props.traileringIcon}
      traileringIconColor={props.traileringIconColor}
      traileringRippleColor={props.traileringRippleColor}
      onTraileringIconPress={props.onTraileringIconPress}
      traileringIconAccessibilityLabel={props.traileringIconAccessibilityLabel}
      right={props.right}
      showDivider={props.showDivider}
      elevation={props.elevation}
      inputStyle={props.inputStyle}
      style={props.style}
      loading={props.loading}
      testID={props.testID}
    />
  );
};

