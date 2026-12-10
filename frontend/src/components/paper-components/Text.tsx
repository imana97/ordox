import { Text } from 'react-native-paper';

interface TextProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  props: Record<string, any>;
}

export const renderText = ({ props }: TextProps) => {
  return (
    <Text
      variant={props.variant}
      style={props.style}
    >
      {props.children || 'Text'}
    </Text>
  );
};

