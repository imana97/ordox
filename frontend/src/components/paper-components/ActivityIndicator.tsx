import { ActivityIndicator } from 'react-native-paper';

interface ActivityIndicatorProps {
  props: Record<string, any>;
}

export const renderActivityIndicator = ({ props }: ActivityIndicatorProps) => {
  return (
    <ActivityIndicator
      animating={props.animating !== undefined ? props.animating : true}
      color={props.color}
      size={props.size || 'small'}
      hidesWhenStopped={props.hidesWhenStopped !== undefined ? props.hidesWhenStopped : true}
      style={props.style}
    />
  );
};

