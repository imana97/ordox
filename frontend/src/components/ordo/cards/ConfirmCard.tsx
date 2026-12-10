import { observer } from 'mobx-react-lite';
import { MdCheck, MdClose } from 'react-icons/md';

interface ConfirmCardProps {
  id: string;
  title: string;
  description?: string;
  onConfirm: (confirmed: boolean) => void;
  disabled?: boolean;
  yesLabel?: string;
  noLabel?: string;
}

const ConfirmCard = observer(({
  id: _id,
  title,
  description,
  onConfirm,
  disabled = false,
  yesLabel = 'Yes',
  noLabel = 'No',
}: ConfirmCardProps) => {
  return (
    <div className="bg-base-200 rounded-lg p-3 border border-base-300">
      <p className="text-sm font-medium mb-1">{title}</p>
      
      {description && (
        <p className="text-xs text-base-content/60 mb-3">{description}</p>
      )}
      
      <div className="flex gap-2">
        <button
          onClick={() => onConfirm(true)}
          disabled={disabled}
          className={`btn btn-primary btn-sm flex-1 gap-1 ${disabled ? 'btn-disabled' : ''}`}
        >
          <MdCheck size={16} />
          {yesLabel}
        </button>
        
        <button
          onClick={() => onConfirm(false)}
          disabled={disabled}
          className={`btn btn-ghost btn-sm flex-1 gap-1 ${disabled ? 'btn-disabled' : ''}`}
        >
          <MdClose size={16} />
          {noLabel}
        </button>
      </div>
    </div>
  );
});

export default ConfirmCard;
