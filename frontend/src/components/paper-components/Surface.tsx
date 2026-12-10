import { Surface } from 'react-native-paper';

interface SurfaceProps {
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
}

export const renderSurface = ({ props, childrenElements }: SurfaceProps) => {
  return (
    <Surface
      elevation={props.elevation !== undefined ? props.elevation : 1}
      mode={props.mode || 'elevated'}
      style={props.style}
      testID={props.testID}
    >
      {childrenElements}
    </Surface>
  );
};

