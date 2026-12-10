import { Divider } from 'react-native-paper';

interface DividerProps {
  props: Record<string, any>;
}

export const renderDivider = ({ props }: DividerProps) => {
  return (
    <Divider
      leftInset={props.leftInset}
      horizontalInset={props.horizontalInset}
      bold={props.bold}
      style={props.style}
    />
  );
};

