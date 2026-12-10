import PropertyInput from '../PropertyInput';
import PropertyGroup from '../PropertyGroup';
import { componentStore } from '../../../stores/ComponentStore';

interface TooltipPropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
}

const TooltipProperties = ({ props, onPropChange }: TooltipPropertiesProps) => {
  return (
    <PropertyGroup title="Tooltip">
      <PropertyInput
        label="Title"
        type="text"
        value={props.title || ''}
        onChange={(value) => onPropChange('title', value)}
        placeholder="Tooltip text"
        showBindButton={true}
        componentId={componentStore.selectedComponentId || undefined}
      />
      <PropertyInput
        label="Enter Touch Delay (ms)"
        type="number"
        value={props.enterTouchDelay !== undefined ? props.enterTouchDelay : 500}
        onChange={(value) => onPropChange('enterTouchDelay', parseInt(value))}
        placeholder="500"
      />
      <PropertyInput
        label="Leave Touch Delay (ms)"
        type="number"
        value={props.leaveTouchDelay !== undefined ? props.leaveTouchDelay : 1500}
        onChange={(value) => onPropChange('leaveTouchDelay', parseInt(value))}
        placeholder="1500"
      />
      <PropertyInput
        label="Title Max Font Size Multiplier"
        type="number"
        value={props.titleMaxFontSizeMultiplier || ''}
        onChange={(value) => onPropChange('titleMaxFontSizeMultiplier', value ? parseFloat(value) : undefined)}
        placeholder="e.g., 1.5"
      />
    </PropertyGroup>
  );
};

export default TooltipProperties;

