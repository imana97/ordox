import PropertyInput from './PropertyInput';
import PropertyCheckbox from './PropertyCheckbox';
import PropertyGroup from './PropertyGroup';

interface ConditionPropertiesProps {
  props: Record<string, any>;
  onPropChange: (key: string, value: any) => void;
  componentId?: string;
}

const ConditionProperties = ({ props, onPropChange, componentId }: ConditionPropertiesProps) => {
  return (
    <>
      <PropertyGroup title="Condition">
        <PropertyInput
          label="Condition"
          type="text"
          value={props.condition || props.if || ''}
          onChange={(value) => onPropChange('condition', value)}
          placeholder="{store.isLoggedIn}"
          showBindButton
          componentId={componentId}
        />
        <div className="text-xs text-base-content/60 px-1 -mt-1">
          Bind to a boolean property or method. Leave empty to use checkbox below.
        </div>
        
        <PropertyCheckbox
          label="Show When True"
          checked={props.showWhen !== false}
          onChange={(checked) => onPropChange('showWhen', checked)}
        />
        <div className="text-xs text-base-content/60 px-1 -mt-1">
          Used when no binding is set. Check to show, uncheck to hide.
        </div>
      </PropertyGroup>
    </>
  );
};

export default ConditionProperties;

