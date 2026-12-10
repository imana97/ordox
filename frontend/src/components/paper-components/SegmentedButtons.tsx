import { SegmentedButtons } from 'react-native-paper';

interface SegmentedButtonsProps {
  props: Record<string, any>;
}

export const renderSegmentedButtons = ({ props }: SegmentedButtonsProps) => {
  return (
    <SegmentedButtons
      value={props.value || 'option1'}
      onValueChange={props.onValueChange || (() => {})}
      multiSelect={props.multiSelect || false}
      buttons={props.buttons || []}
      density={props.density}
      style={props.style}
    />
  );
};

