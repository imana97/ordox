import { Icon } from 'react-native-paper';

interface IconProps {
  props: Record<string, any>;
}

export const renderIcon = ({ props }: IconProps) => {
  return (
    <Icon
      source={props.source || 'star'}
      size={props.size || 24}
      color={props.color}
      allowFontScaling={props.allowFontScaling}
      testID={props.testID}
    />
  );
};

