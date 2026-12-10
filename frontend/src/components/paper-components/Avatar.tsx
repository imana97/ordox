import { Avatar } from 'react-native-paper';

interface AvatarProps {
  props: Record<string, any>;
}

export const renderAvatarIcon = ({ props }: AvatarProps) => {
  return (
    <Avatar.Icon
      icon={props.icon || 'account'}
      size={props.size || 64}
      color={props.color}
      style={props.style}
    />
  );
};

export const renderAvatarImage = ({ props }: AvatarProps) => {
  return (
    <Avatar.Image
      source={props.source || { uri: 'https://picsum.photos/200' }}
      size={props.size || 64}
      style={props.style}
      onError={props.onError}
      onLayout={props.onLayout}
      onLoad={props.onLoad}
      onLoadEnd={props.onLoadEnd}
      onLoadStart={props.onLoadStart}
    />
  );
};

export const renderAvatarText = ({ props }: AvatarProps) => {
  return (
    <Avatar.Text
      label={props.label || 'AB'}
      size={props.size || 64}
      color={props.color}
      labelStyle={props.labelStyle}
      style={props.style}
      maxFontSizeMultiplier={props.maxFontSizeMultiplier}
    />
  );
};

