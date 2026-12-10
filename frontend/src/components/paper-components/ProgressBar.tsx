import { ProgressBar } from 'react-native-paper';

interface ProgressBarProps {
  props: Record<string, any>;
}

export const renderProgressBar = ({ props }: ProgressBarProps) => {
  // Handle progress value - can be number, string number, or binding expression
  let progressValue = 0;
  if (props.progress !== undefined) {
    if (typeof props.progress === 'number') {
      progressValue = props.progress;
    } else if (typeof props.progress === 'string') {
      // If it's a binding that's been resolved by resolveTemplateExpressions, it will be a string number
      const parsed = parseFloat(props.progress);
      progressValue = isNaN(parsed) ? 0 : parsed;
    }
  }

  return (
    <ProgressBar
      animatedValue={props.animatedValue}
      progress={progressValue}
      color={props.color}
      indeterminate={props.indeterminate}
      visible={props.visible !== undefined ? props.visible : true}
      fillStyle={props.fillStyle}
      style={props.style}
      testID={props.testID || 'progress-bar'}
    />
  );
};

