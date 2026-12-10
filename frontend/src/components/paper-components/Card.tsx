import { Card } from 'react-native-paper';
import React from 'react';

interface CardProps {
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
}

export const renderCard = ({ props, childrenElements }: CardProps) => {
  return (
    <Card
      mode={props.mode}
      elevation={props.elevation}
      disabled={props.disabled}
      accessible={props.accessible}
      contentStyle={props.contentStyle}
      testID={props.testID}
      onPress={props.onPress}
      onLongPress={props.onLongPress}
      delayLongPress={props.delayLongPress}
      style={props.style}
    >
      {childrenElements}
    </Card>
  );
};

export const renderCardContent = ({ props, childrenElements }: CardProps) => {
  return (
    <Card.Content style={props.style}>
      {childrenElements}
    </Card.Content>
  );
};

export const renderCardActions = ({ props, childrenElements }: CardProps) => {
  return (
    <Card.Actions style={props.style}>
      {childrenElements}
    </Card.Actions>
  );
};

export const renderCardCover = ({ props }: CardProps) => {
  return (
    <Card.Cover 
      source={props.source} 
      style={props.style}
      theme={props.theme}
    />
  );
};

export const renderCardTitle = ({ props }: CardProps) => {
  return (
    <Card.Title
      title={props.title || 'Card Title'}
      subtitle={props.subtitle || undefined}
      titleStyle={props.titleStyle}
      titleNumberOfLines={props.titleNumberOfLines}
      titleVariant={props.titleVariant}
      titleMaxFontSizeMultiplier={props.titleMaxFontSizeMultiplier}
      subtitleStyle={props.subtitleStyle}
      subtitleNumberOfLines={props.subtitleNumberOfLines}
      subtitleVariant={props.subtitleVariant}
      subtitleMaxFontSizeMultiplier={props.subtitleMaxFontSizeMultiplier}
      left={props.left}
      leftStyle={props.leftStyle}
      right={props.right}
      rightStyle={props.rightStyle}
      style={props.style}
      theme={props.theme}
    />
  );
};
