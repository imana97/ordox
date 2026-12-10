import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { MdCheck } from 'react-icons/md';

export interface ChoiceOption {
  id: string;
  label: string;
  description?: string;
  icon?: string;
}

interface ChoiceCardProps {
  id: string;
  title?: string;
  options: ChoiceOption[];
  multiSelect?: boolean;
  onSelect: (value: string | string[]) => void;
  disabled?: boolean;
}

const ChoiceCard = observer(({
  id: _id,
  title,
  options,
  multiSelect = false,
  onSelect,
  disabled = false,
}: ChoiceCardProps) => {
  const [selected, setSelected] = useState<string[]>([]);

  const handleOptionClick = (optionId: string) => {
    if (disabled) return;

    let newSelected: string[];
    
    if (multiSelect) {
      if (selected.includes(optionId)) {
        newSelected = selected.filter(id => id !== optionId);
      } else {
        newSelected = [...selected, optionId];
      }
    } else {
      newSelected = [optionId];
    }
    
    setSelected(newSelected);
  };

  const handleSubmit = () => {
    if (selected.length === 0) return;
    
    if (multiSelect) {
      onSelect(selected);
    } else {
      onSelect(selected[0]);
    }
  };

  return (
    <div className="bg-base-200 rounded-lg p-3 border border-base-300">
      {title && (
        <p className="text-xs font-medium text-base-content/70 mb-2">{title}</p>
      )}
      
      {/* Chip-style options */}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isSelected = selected.includes(option.id);
          
          return (
            <button
              key={option.id}
              onClick={() => handleOptionClick(option.id)}
              disabled={disabled}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-all ${
                isSelected
                  ? 'bg-primary text-primary-content'
                  : 'bg-base-300 text-base-content hover:bg-base-content/10'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              {isSelected && <MdCheck size={14} />}
              {option.label}
            </button>
          );
        })}
      </div>
      
      {/* Submit button - only show when selection made */}
      {selected.length > 0 && (
        <button
          onClick={handleSubmit}
          disabled={disabled}
          className="btn btn-primary btn-sm w-full mt-3"
        >
          {multiSelect && selected.length > 1 
            ? `Continue (${selected.length})` 
            : 'Continue'}
        </button>
      )}
    </div>
  );
});

export default ChoiceCard;
