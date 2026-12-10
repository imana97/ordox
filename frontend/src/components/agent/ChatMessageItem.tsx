import { observer } from 'mobx-react-lite';
import type { ChatMessage } from '../../types/chat';
import ToolCallCard from './ToolCallCard';
import { MarkdownRenderer } from '../MarkdownRenderer';
import { MdPerson, MdSmartToy } from 'react-icons/md';

interface ChatMessageItemProps {
  message: ChatMessage;
  onApprove?: () => void;
  onDeny?: () => void;
  onHumanActionComplete?: (completed: boolean, notes?: string) => void;
}

const ChatMessageItem = observer(({ message, onApprove, onDeny, onHumanActionComplete }: ChatMessageItemProps) => {
  const isUser = message.role === 'user';
  const isToolCall = message.type === 'tool_call' || message.type === 'tool_denied';

  // Tool call message
  if (isToolCall && message.tool) {
    return (
      <div className="px-3 py-2">
        <ToolCallCard 
          message={message}
          onApprove={onApprove}
          onDeny={onDeny}
          onHumanActionComplete={onHumanActionComplete}
        />
      </div>
    );
  }

  // Regular text message
  return (
    <div className={`flex gap-3 px-3 py-3 ${isUser ? 'bg-base-200' : ''}`}>
      {/* Avatar */}
      <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
        isUser ? 'bg-primary text-primary-content' : 'bg-base-300'
      }`}>
        {isUser ? <MdPerson size={18} /> : <MdSmartToy size={18} />}
      </div>
      
      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium text-base-content/60 mb-1">
          {isUser ? 'You' : 'Agent'}
        </div>
        <div className="prose prose-sm max-w-none">
          <MarkdownRenderer content={message.content} />
        </div>
      </div>
    </div>
  );
});

export default ChatMessageItem;
