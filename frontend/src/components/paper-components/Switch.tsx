import { Switch } from 'react-native-paper';

interface SwitchProps {
  props: Record<string, any>;
}

export const renderSwitch = ({ props }: SwitchProps) => {
  return (
    <Switch
      disabled={props.disabled}
      value={props.value}
      color={props.color}
      onValueChange={props.onValueChange || (() => {})}
      style={props.style}
    />
  );
};

