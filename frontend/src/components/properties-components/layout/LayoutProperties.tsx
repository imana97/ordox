import PropertyInput from '../PropertyInput';
import PropertySelect from '../PropertySelect';
import PropertyColorPicker from '../PropertyColorPicker';
import PropertyGroup from '../PropertyGroup';
import StyleEditor from '../StyleEditor';

interface LayoutPropertiesProps {
  componentType: string;
  style: Record<string, unknown>;
  contentContainerStyle?: Record<string, unknown>;
  acceptsChildren?: boolean;
  onStyleChange: (styleKey: string, value: unknown) => void;
  onContentContainerStyleChange?: (styleKey: string, value: unknown) => void;
}

const LayoutProperties = ({ 
  componentType, 
  style, 
  contentContainerStyle,
  acceptsChildren = false,
  onStyleChange,
  onContentContainerStyleChange
}: LayoutPropertiesProps) => {
  const isScrollView = componentType === 'ScrollView' || componentType === 'KeyboardAwareScrollView';
  
  // For ScrollView, flex container properties go in contentContainerStyle
  const flexContainerStyle = isScrollView ? (contentContainerStyle || {}) : style;
  const handleFlexContainerChange = isScrollView && onContentContainerStyleChange 
    ? onContentContainerStyleChange 
    : onStyleChange;
  
  return (
    <>
      {acceptsChildren && (
        <PropertyGroup title={isScrollView ? "Content Container (Flex)" : "Flex Container"}>
          <PropertySelect
            label="Flex Direction"
            value={(flexContainerStyle?.flexDirection as string) || 'column'}
            onChange={(value) => handleFlexContainerChange('flexDirection', value)}
            options={[
              { value: 'row', label: 'Row' },
              { value: 'row-reverse', label: 'Row Reverse' },
              { value: 'column', label: 'Column' },
              { value: 'column-reverse', label: 'Column Reverse' },
            ]}
          />
          <PropertySelect
            label="Justify Content"
            value={(flexContainerStyle?.justifyContent as string) || 'flex-start'}
            onChange={(value) => handleFlexContainerChange('justifyContent', value)}
            options={[
              { value: 'flex-start', label: 'Flex Start' },
              { value: 'flex-end', label: 'Flex End' },
              { value: 'center', label: 'Center' },
              { value: 'space-between', label: 'Space Between' },
              { value: 'space-around', label: 'Space Around' },
              { value: 'space-evenly', label: 'Space Evenly' },
            ]}
          />
          <PropertySelect
            label="Align Items"
            value={(flexContainerStyle?.alignItems as string) || 'stretch'}
            onChange={(value) => handleFlexContainerChange('alignItems', value)}
            options={[
              { value: 'flex-start', label: 'Flex Start' },
              { value: 'flex-end', label: 'Flex End' },
              { value: 'center', label: 'Center' },
              { value: 'stretch', label: 'Stretch' },
              { value: 'baseline', label: 'Baseline' },
            ]}
          />
          <PropertySelect
            label="Flex Wrap"
            value={(flexContainerStyle?.flexWrap as string) || 'nowrap'}
            onChange={(value) => handleFlexContainerChange('flexWrap', value)}
            options={[
              { value: 'nowrap', label: 'No Wrap' },
              { value: 'wrap', label: 'Wrap' },
              { value: 'wrap-reverse', label: 'Wrap Reverse' },
            ]}
          />
          <PropertySelect
            label="Align Content"
            value={(flexContainerStyle?.alignContent as string) || 'flex-start'}
            onChange={(value) => handleFlexContainerChange('alignContent', value)}
            options={[
              { value: 'flex-start', label: 'Flex Start' },
              { value: 'flex-end', label: 'Flex End' },
              { value: 'center', label: 'Center' },
              { value: 'stretch', label: 'Stretch' },
              { value: 'space-between', label: 'Space Between' },
              { value: 'space-around', label: 'Space Around' },
            ]}
          />
          <PropertyInput
            label="Gap"
            type="number"
            value={(flexContainerStyle?.gap as number) || ''}
            onChange={(value) => handleFlexContainerChange('gap', value ? Number.parseInt(value) : undefined)}
            placeholder="0, 8, 16, etc."
          />
        </PropertyGroup>
      )}

      <PropertyGroup title="Colors">
        <PropertyColorPicker
          label="Background Color"
          value={(style?.backgroundColor as string) || ''}
          onChange={(value) => onStyleChange('backgroundColor', value)}
          placeholder="#2196f3, rgb(33, 150, 243), etc."
        />
      </PropertyGroup>

      <StyleEditor />
    </>
  );
};

export default LayoutProperties;
