import { TextInput } from 'react-native-paper';
import React from 'react';

interface CanvasComponent {
  id: string;
  name: string;
  type: string;
  props: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  children: CanvasComponent[];
  parentId?: string;
  isCollapsed?: boolean;
  events?: Record<string, string>;
}

interface TextInputProps {
  props: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  childrenElements?: React.ReactNode;
  childComponents?: CanvasComponent[];
}

export const renderTextInput = ({ props, childComponents }: TextInputProps) => {
  // Extract Icon and Affix components from children for left/right props
  let leftComponent = props.left;
  let rightComponent = props.right;
  
  if (childComponents && childComponents.length > 0) {
    // First child goes to left, second to right
    if (childComponents.length >= 1) {
      const firstChild = childComponents[0];
      if (firstChild.type === 'TextInput.Icon') {
        leftComponent = (
          <TextInput.Icon
            icon={firstChild.props.icon || 'magnify'}
            onPress={firstChild.props.onPress || undefined}
            forceTextInputFocus={firstChild.props.forceTextInputFocus !== false}
            color={firstChild.props.color}
            rippleColor={firstChild.props.rippleColor}
            disabled={firstChild.props.disabled}
            style={firstChild.props.style}
          />
        );
      } else if (firstChild.type === 'TextInput.Affix') {
        leftComponent = (
          <TextInput.Affix
            text={firstChild.props.text || ''}
            onPress={firstChild.props.onPress || undefined}
            onLayout={firstChild.props.onLayout || undefined}
            accessibilityLabel={firstChild.props.accessibilityLabel}
            textStyle={firstChild.props.textStyle}
          />
        );
      }
    }
    
    if (childComponents.length >= 2) {
      const secondChild = childComponents[1];
      if (secondChild.type === 'TextInput.Icon') {
        rightComponent = (
          <TextInput.Icon
            icon={secondChild.props.icon || 'magnify'}
            onPress={secondChild.props.onPress || undefined}
            forceTextInputFocus={secondChild.props.forceTextInputFocus !== false}
            color={secondChild.props.color}
            rippleColor={secondChild.props.rippleColor}
            disabled={secondChild.props.disabled}
            style={secondChild.props.style}
          />
        );
      } else if (secondChild.type === 'TextInput.Affix') {
        rightComponent = (
          <TextInput.Affix
            text={secondChild.props.text || ''}
            onPress={secondChild.props.onPress || undefined}
            onLayout={secondChild.props.onLayout || undefined}
            accessibilityLabel={secondChild.props.accessibilityLabel}
            textStyle={secondChild.props.textStyle}
          />
        );
      }
    }
  }

  return (
    <TextInput
      mode={props.mode || 'flat'}
      left={leftComponent}
      right={rightComponent}
      disabled={props.disabled}
      label={props.label}
      placeholder={props.placeholder}
      error={props.error}
      onChangeText={props.onChangeText || undefined}
      selectionColor={props.selectionColor}
      cursorColor={props.cursorColor}
      underlineColor={props.underlineColor}
      activeUnderlineColor={props.activeUnderlineColor}
      outlineColor={props.outlineColor}
      activeOutlineColor={props.activeOutlineColor}
      textColor={props.textColor}
      dense={props.dense}
      multiline={props.multiline}
      numberOfLines={props.numberOfLines}
      onFocus={props.onFocus || undefined}
      onBlur={props.onBlur || undefined}
      render={props.render}
      value={props.value || ''}
      style={props.style}
      contentStyle={props.contentStyle}
      outlineStyle={props.outlineStyle}
      underlineStyle={props.underlineStyle}
      editable={props.editable !== false}
      testID={props.testID}
    />
  );
};

export const renderTextInputIcon = ({ props }: TextInputProps) => {
  return (
    <TextInput.Icon
      icon={props.icon || 'magnify'}
      onPress={props.onPress || undefined}
      forceTextInputFocus={props.forceTextInputFocus !== false}
      color={props.color}
      rippleColor={props.rippleColor}
      disabled={props.disabled}
      style={props.style}
    />
  );
};

export const renderTextInputAffix = ({ props }: TextInputProps) => {
  return (
    <TextInput.Affix
      text={props.text || ''}
      onPress={props.onPress || undefined}
      onLayout={props.onLayout || undefined}
      accessibilityLabel={props.accessibilityLabel}
      textStyle={props.textStyle}
    />
  );
};

