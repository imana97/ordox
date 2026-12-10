import { Tooltip } from 'react-native-paper';
import { View, Text } from 'react-native';

interface TooltipProps {
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
}

export const renderTooltip = ({ props, childrenElements }: TooltipProps) => {
  // Tooltip requires a single child element that can accept refs
  // Wrap children in a View to ensure it's a single element
  const tooltipChild = childrenElements ? (
    <View style={{ flexDirection: 'column' }}>
      {childrenElements}
    </View>
  ) : (
    <View style={{ padding: 10, backgroundColor: '#e0e0e0', borderRadius: 4 }}>
      <Text>Hover me</Text>
    </View>
  );

  return (
    <Tooltip
      title={props.title || 'Tooltip text'}
      enterTouchDelay={props.enterTouchDelay !== undefined ? props.enterTouchDelay : 500}
      leaveTouchDelay={props.leaveTouchDelay !== undefined ? props.leaveTouchDelay : 1500}
      titleMaxFontSizeMultiplier={props.titleMaxFontSizeMultiplier}
    >
      {tooltipChild}
    </Tooltip>
  );
};

