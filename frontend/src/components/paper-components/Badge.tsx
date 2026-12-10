import { Badge } from 'react-native-paper';

interface BadgeProps {
  props: Record<string, any>;
}

export const renderBadge = ({ props }: BadgeProps) => {
  return (
    <Badge
      visible={props.visible !== undefined ? props.visible : true}
      size={props.size || 20}
      style={props.style}
    >
      {props.children || '5'}
    </Badge>
  );
};

