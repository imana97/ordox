import { Banner } from 'react-native-paper';

interface BannerProps {
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
}

export const renderBanner = ({ props, childrenElements }: BannerProps) => {
  return (
    <Banner
      visible={props.visible !== undefined ? props.visible : true}
      icon={props.icon || undefined}
      actions={props.actions || []}
      contentStyle={props.contentStyle}
      elevation={props.elevation !== undefined ? props.elevation : 1}
      maxFontSizeMultiplier={props.maxFontSizeMultiplier}
      onShowAnimationFinished={props.onShowAnimationFinished || undefined}
      onHideAnimationFinished={props.onHideAnimationFinished || undefined}
      style={props.style}
    >
      {childrenElements}
    </Banner>
  );
};

