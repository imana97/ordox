import { List } from 'react-native-paper';

interface ListProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  props: Record<string, any>;
  childrenElements?: React.ReactNode;
}

export const renderListAccordion = ({ props, childrenElements }: ListProps) => {
  return (
    <List.Accordion
      id={props.id || 'accordion-1'}
      title={props.title || 'Accordion Title'}
      description={props.description}
      left={props.left}
      right={props.right}
      expanded={props.expanded}
      onPress={props.onPress || (() => {})}
      titleStyle={props.titleStyle}
      descriptionStyle={props.descriptionStyle}
      titleNumberOfLines={props.titleNumberOfLines}
      descriptionNumberOfLines={props.descriptionNumberOfLines}
      titleMaxFontSizeMultiplier={props.titleMaxFontSizeMultiplier}
      descriptionMaxFontSizeMultiplier={props.descriptionMaxFontSizeMultiplier}
      style={props.style}
      testID={props.testID}
    >
      {childrenElements}
    </List.Accordion>
  );
};

export const renderListAccordionGroup = ({ props, childrenElements }: ListProps) => {
  return (
    <List.AccordionGroup
      expandedId={props.expandedId}
      onAccordionPress={props.onAccordionPress || (() => {})}
    >
      {childrenElements}
    </List.AccordionGroup>
  );
};

export const renderListIcon = ({ props }: ListProps) => {
  return (
    <List.Icon
      icon={props.icon || 'folder'}
      color={props.color}
      style={props.style}
    />
  );
};

export const renderListImage = ({ props }: ListProps) => {
  return (
    <List.Image
      source={props.source || { uri: 'https://picsum.photos/100' }}
      style={props.style}
    />
  );
};

export const renderListItem = ({ props }: ListProps) => {
  // Parse left/right if they are function strings
  let leftComponent = undefined;
  let rightComponent = undefined;

  if (props.left && typeof props.left === 'string') {
    try {
      // eslint-disable-next-line no-eval
      leftComponent = eval(`(${props.left})`);
    } catch (e) {
      console.error('Failed to parse left render prop:', e);
    }
  }

  if (props.right && typeof props.right === 'string') {
    try {
      // eslint-disable-next-line no-eval
      rightComponent = eval(`(${props.right})`);
    } catch (e) {
      console.error('Failed to parse right render prop:', e);
    }
  }

  return (
    <List.Item
      title={props.title || 'List Item'}
      description={props.description}
      left={leftComponent}
      right={rightComponent}
      onPress={props.onPress || (() => {})}
      disabled={props.disabled}
      rippleColor={props.rippleColor}
      borderless={props.borderless}
      background={props.background}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityHint={props.accessibilityHint}
      accessibilityRole={props.accessibilityRole}
      accessibilityState={props.accessibilityState}
      style={props.style}
      containerStyle={props.containerStyle}
      contentStyle={props.contentStyle}
      titleStyle={props.titleStyle}
      descriptionStyle={props.descriptionStyle}
      titleNumberOfLines={props.titleNumberOfLines}
      descriptionNumberOfLines={props.descriptionNumberOfLines}
      titleEllipsizeMode={props.titleEllipsizeMode}
      descriptionEllipsizeMode={props.descriptionEllipsizeMode}
      titleMaxFontSizeMultiplier={props.titleMaxFontSizeMultiplier}
      descriptionMaxFontSizeMultiplier={props.descriptionMaxFontSizeMultiplier}
      testID={props.testID}
    />
  );
};

export const renderListSection = ({ props, childrenElements }: ListProps) => {
  return (
    <List.Section
      title={props.title}
      style={props.style}
      titleStyle={props.titleStyle}
      testID={props.testID}
    >
      {childrenElements}
    </List.Section>
  );
};

export const renderListSubheader = ({ props, childrenElements }: ListProps) => {
  return (
    <List.Subheader
      style={props.style}
      testID={props.testID}
    >
      {childrenElements}
    </List.Subheader>
  );
};

