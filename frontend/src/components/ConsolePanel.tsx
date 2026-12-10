import { observer } from 'mobx-react-lite';
import { useEffect, useRef, useState } from 'react';
import { MdClose, MdDelete } from 'react-icons/md';
import { uiStore } from '../stores/UIStore';
import { parseService } from '../services/ParseService';
import { componentStore } from '../stores/ComponentStore';
import { showToast } from '../utils/toast';
import { isPreviewMessage } from '../utils/previewFrame';

interface ConsoleMessage {
  type: 'console';
  level: 'log' | 'info' | 'warn' | 'error';
  args: string[];
  timestamp: number;
}

const ConsolePanel = observer(() => {
  const [messages, setMessages] = useState<ConsoleMessage[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load persisted logs when panel opens
  useEffect(() => {
    const loadLogs = async () => {
      if (!componentStore.currentAppId) return;
      
      try {
        const response = await parseService.getAppLogs(componentStore.currentAppId);
        const persistedLogs = response.logs.map((log: any) => ({
          type: 'console' as const,
          level: log.level,
          args: log.args,
          timestamp: new Date(log.timestamp).getTime(),
        }));
        setMessages(persistedLogs);
      } catch (error) {
        console.error('Failed to load logs:', error);
      }
    };

    if (uiStore.consolePanelOpen) {
      loadLogs();
    }
  }, [uiStore.consolePanelOpen]);

  // Listen for console messages from iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!isPreviewMessage(event, uiStore.canvas.iframeRef)) return;
      const message = event.data;
      if (message?.type === 'console'
          && ['log', 'info', 'warn', 'error'].includes(message.level)
          && Array.isArray(message.args) && message.args.every((arg: unknown) => typeof arg === 'string')
          && Number.isFinite(message.timestamp)) {
        
        // Add to state immediately for real-time display
        setMessages((prev) => [...prev, message]);
        
        // Save to API for persistence
        if (componentStore.currentAppId) {
          parseService.saveAppLog(componentStore.currentAppId, {
            level: message.level,
            args: message.args,
            timestamp: message.timestamp,
          }).catch((error) => {
            console.error('Failed to save log to API:', error);
          });
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length]);

  // Auto-scroll when panel opens
  useEffect(() => {
    if (uiStore.consolePanelOpen && messagesEndRef.current) {
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    }
  }, [uiStore.consolePanelOpen]);

  const handleClear = async () => {
    if (!componentStore.currentAppId) return;
    
    try {
      await parseService.clearAppLogs(componentStore.currentAppId);
      setMessages([]);
      showToast('Console cleared', 'success');
    } catch (error) {
      console.error('Failed to clear logs:', error);
      showToast('Failed to clear logs', 'error');
    }
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { hour12: false });
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'error':
        return 'text-error';
      case 'warn':
        return 'text-warning';
      case 'info':
        return 'text-info';
      default:
        return 'text-base-content';
    }
  };

  const getLevelBg = (level: string) => {
    switch (level) {
      case 'error':
        return 'bg-error/10';
      case 'warn':
        return 'bg-warning/10';
      case 'info':
        return 'bg-info/10';
      default:
        return 'bg-base-200';
    }
  };

  if (!uiStore.consolePanelOpen) return null;

  // Console panel positioned at right edge (chat is now embedded in properties panel)
  const rightOffset = 'right-0';

  return (
    <div className={`fixed ${rightOffset} bottom-10 w-[420px] h-[600px] bg-base-100 border border-base-300 rounded-tl-lg shadow-2xl z-[9999] flex flex-col transition-all duration-300`}>
      {/* Header */}
      <div className="p-3 border-b border-base-300 flex items-center justify-between bg-base-200 flex-shrink-0 rounded-tl-lg">
        <h2 className="text-sm font-semibold">Console</h2>
        <div className="flex items-center gap-1">
          <button
            className="btn btn-square btn-xs btn-ghost"
            onClick={handleClear}
            title="Clear console"
          >
            <MdDelete size={16} />
          </button>
          <button
            className="btn btn-square btn-xs btn-ghost"
            onClick={() => uiStore.closeConsolePanel()}
            title="Close console"
          >
            <MdClose size={16} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-center text-base-content/50">
            <p className="text-sm">No console output yet</p>
          </div>
        ) : (
          <>
            {messages.map((message, index) => (
              <div
                key={index}
                className={`p-2 rounded text-xs font-mono ${getLevelBg(message.level)}`}
              >
                <div className="flex items-start gap-2">
                  <span className="text-base-content/50 text-[10px] flex-shrink-0">
                    {formatTime(message.timestamp)}
                  </span>
                  <span className={`uppercase font-semibold flex-shrink-0 ${getLevelColor(message.level)}`}>
                    [{message.level}]
                  </span>
                  <div className={`flex-1 break-all ${getLevelColor(message.level)}`}>
                    {message.args.join(' ')}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>
    </div>
  );
});

export default ConsolePanel;

