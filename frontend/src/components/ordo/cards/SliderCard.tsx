import { observer } from 'mobx-react-lite';
import { useState } from 'react';

interface SliderCardProps {
  id: string;
  title?: string;
  label?: string;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  onSelect: (value: number) => void;
  disabled?: boolean;
}

const SliderCard = observer(({
  id: _id,
  title,
  label,
  min,
  max,
  step = 1,
  defaultValue,
  onSelect,
  disabled = false,
}: SliderCardProps) => {
  const [value, setValue] = useState(defaultValue ?? Math.floor((min + max) / 2));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValue(Number(e.target.value));
  };

  const handleSubmit = () => {
    onSelect(value);
  };

  return (
    <div className="bg-base-200 rounded-lg p-3 border border-base-300">
      {title && (
        <p className="text-xs font-medium text-base-content/70 mb-2">{title}</p>
      )}
      
      {/* Value display */}
      <div className="flex items-baseline justify-center gap-1 mb-2">
        <span className="text-2xl font-bold text-primary">{value}</span>
        {label && <span className="text-xs text-base-content/60">{label}</span>}
      </div>
      
      {/* Slider */}
      <div className="px-1">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={handleChange}
          disabled={disabled}
          className="range range-primary range-sm w-full"
        />
        
        {/* Min/Max labels */}
        <div className="flex justify-between mt-0.5">
          <span className="text-[10px] text-base-content/40">{min}</span>
          <span className="text-[10px] text-base-content/40">{max}</span>
        </div>
      </div>
      
      {/* Submit button */}
      <button
        onClick={handleSubmit}
        disabled={disabled}
        className="btn btn-primary btn-sm w-full mt-2"
      >
        Continue
      </button>
    </div>
  );
});

export default SliderCard;
