interface PropertyInputGroupProps {
  label: string;
  values: {
    top: number | string;
    right: number | string;
    bottom: number | string;
    left: number | string;
  };
  onChange: (side: 'top' | 'right' | 'bottom' | 'left', value: number) => void;
  placeholder?: string;
}

const PropertyInputGroup = ({ label, values, onChange, placeholder = '0' }: PropertyInputGroupProps) => {
  return (
    <fieldset className="fieldset w-full">
      <legend className="fieldset-legend text-xs font-medium">{label}</legend>
      <div className="grid grid-cols-4 gap-1">
        <div>
          <input
            className="input input-sm w-full text-xs px-2"
            type="number"
            value={values.top}
            onChange={(e) => onChange('top', parseInt(e.target.value) || 0)}
            placeholder={placeholder}
            title="Top"
          />
          <div className="text-[10px] text-center mt-0.5 text-base-content/60">T</div>
        </div>
        <div>
          <input
            className="input input-sm w-full text-xs px-2"
            type="number"
            value={values.right}
            onChange={(e) => onChange('right', parseInt(e.target.value) || 0)}
            placeholder={placeholder}
            title="Right"
          />
          <div className="text-[10px] text-center mt-0.5 text-base-content/60">R</div>
        </div>
        <div>
          <input
            className="input input-sm w-full text-xs px-2"
            type="number"
            value={values.bottom}
            onChange={(e) => onChange('bottom', parseInt(e.target.value) || 0)}
            placeholder={placeholder}
            title="Bottom"
          />
          <div className="text-[10px] text-center mt-0.5 text-base-content/60">B</div>
        </div>
        <div>
          <input
            className="input input-sm w-full text-xs px-2"
            type="number"
            value={values.left}
            onChange={(e) => onChange('left', parseInt(e.target.value) || 0)}
            placeholder={placeholder}
            title="Left"
          />
          <div className="text-[10px] text-center mt-0.5 text-base-content/60">L</div>
        </div>
      </div>
    </fieldset>
  );
};

export default PropertyInputGroup;
