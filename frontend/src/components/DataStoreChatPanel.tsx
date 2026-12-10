import { observer } from 'mobx-react-lite';
import { useState, useRef, useEffect } from 'react';
import { MdSend, MdDeleteSweep, MdKeyboardDoubleArrowRight } from 'react-icons/md';
import { appStore } from '../stores/AppStore';
import type { ChatMessage } from '../types/chat';

interface DataStoreChatPanelProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onSendMessage: (content: string) => void;
  onClearChat: () => void;
  onMinimize: () => void;
}

const DataStoreChatPanel = observer(({ messages, isLoading, onSendMessage, onClearChat, onMinimize }: DataStoreChatPanelProps) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const canEdit = appStore.canEdit;

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    const trimmed = inputText.trim();
    if (!trimmed || !canEdit || isLoading) return;

    onSendMessage(trimmed);
    setInputText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full bg-base-100">
      {/* Header */}
      <div className="px-3 py-2 border-b border-base-300 bg-base-200 flex items-center justify-between flex-shrink-0">
        <h3 className="text-xs font-semibold">AI Assistant</h3>
        <div className="flex gap-1">
          <button
            className="btn btn-xs btn-ghost btn-square"
            onClick={onMinimize}
            title="Hide AI Assistant"
          >
            <MdKeyboardDoubleArrowRight size={14} />
          </button>
          <button
            className="btn btn-xs btn-ghost btn-square"
            onClick={onClearChat}
            disabled={!canEdit || messages.length === 0}
            title={!canEdit ? 'View-only mode' : 'Clear chat'}
          >
            <MdDeleteSweep size={14} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 ? (
          <div className="text-center text-xs text-base-content/50 mt-8">
            <p>No messages yet.</p>
            <p className="mt-2">Ask the AI to help with your store!</p>
          </div>
        ) : (
          messages.map((message, index) => (
            <div
              key={`${message.id || index}-${message.createdAt}`}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] px-3 py-2 rounded-lg text-xs ${
                  message.role === 'user'
                    ? 'bg-primary text-primary-content'
                    : 'bg-base-200 text-base-content'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{message.content}</p>
              </div>
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-base-200 px-3 py-2 rounded-lg">
              <span className="loading loading-dots loading-xs"></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-base-300 p-2 flex-shrink-0">
        {!canEdit ? (
          <div className="text-xs text-center text-base-content/50 py-2">
            View-only mode - Chat disabled
          </div>
        ) : (
          <div className="flex gap-2">
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask AI to modify the store..."
              className="textarea textarea-sm textarea-bordered flex-1 min-h-[2.5rem] max-h-24 resize-none"
              disabled={isLoading}
              rows={1}
            />
            <button
              className="btn btn-sm btn-primary btn-square"
              onClick={handleSend}
              disabled={!inputText.trim() || isLoading}
              title="Send message"
            >
              <MdSend size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

export default DataStoreChatPanel;

