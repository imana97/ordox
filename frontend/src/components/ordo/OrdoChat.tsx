import { observer } from 'mobx-react-lite';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { MdSend, MdRefresh, MdArrowForward, MdRocketLaunch, MdAutoAwesome, MdLightbulb, MdKeyboardArrowDown } from 'react-icons/md';
import ReactMarkdown from 'react-markdown';
import { ordoStore } from '../../stores/OrdoStore';
import { authStore } from '../../stores/AuthStore';
import CardRenderer from './cards/CardRenderer';

interface OrdoChatProps {
  onLearnMore?: () => void;
  embedded?: boolean;
}

// Typewriter effect component
const TypewriterText = ({ text, onComplete, onProgress }: { text: string; onComplete?: () => void; onProgress?: () => void }) => {
  const [displayedText, setDisplayedText] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  
  // Use refs for callbacks to avoid re-triggering the effect
  const onCompleteRef = useRef(onComplete);
  const onProgressRef = useRef(onProgress);
  
  useEffect(() => {
    onCompleteRef.current = onComplete;
    onProgressRef.current = onProgress;
  }, [onComplete, onProgress]);

  useEffect(() => {
    if (!text) return;
    
    let index = 0;
    setDisplayedText('');
    setIsComplete(false);

    const interval = setInterval(() => {
      if (index < text.length) {
        setDisplayedText(text.slice(0, index + 1));
        index++;
        // Trigger scroll on every ~20 characters or newline
        if (index % 20 === 0 || text[index - 1] === '\n') {
          onProgressRef.current?.();
        }
      } else {
        clearInterval(interval);
        setIsComplete(true);
        onCompleteRef.current?.();
      }
    }, 15); // Speed of typing

    return () => clearInterval(interval);
  }, [text]);

  return (
    <>
      {displayedText}
      {!isComplete && <span className="animate-pulse">|</span>}
    </>
  );
};

// Initial greeting message
const INITIAL_GREETING = "Hey, I'm Ordo - your AI co-builder. Tell me what you want to build and I'll help you plan and create it.";

// Quick action options
const quickActions = [
  { id: 'build', label: "Let's build something", icon: MdRocketLaunch },
  { id: 'learn', label: 'How do you work?', icon: MdAutoAwesome },
  { id: 'plan', label: 'Help me plan an app', icon: MdLightbulb },
];


const OrdoChat = observer(({ onLearnMore, embedded = false }: OrdoChatProps) => {
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [showQuickActions, setShowQuickActions] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [typingMessageId, setTypingMessageId] = useState<string | null>(null);
  
  // Track message IDs that existed when session was initialized (shouldn't animate these)
  const initialMessageIdsRef = useRef<Set<string> | null>(null);
  // Track which messages we've already animated
  const animatedMessageIdsRef = useRef<Set<string>>(new Set());

  // Scroll to bottom function - use scrollTop for embedded to avoid scrolling outer page
  const scrollToBottom = () => {
    if (embedded && messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    } else if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    scrollToBottom();
  }, [ordoStore.messages.length, ordoStore.isLoading, isTyping]);

  // Focus input on mount
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  // Capture initial message IDs once session is initialized
  useEffect(() => {
    if (ordoStore.isInitialized && initialMessageIdsRef.current === null) {
      // Store all message IDs that existed at initialization - these shouldn't animate
      initialMessageIdsRef.current = new Set(ordoStore.messages.map(m => m.id));
    }
  }, [ordoStore.isInitialized]);

  // Hide quick actions when conversation starts
  useEffect(() => {
    if (ordoStore.messages.length > 0) {
      setShowQuickActions(false);
    }
  }, [ordoStore.messages.length]);

  // Track typing animation for NEW assistant messages only
  useEffect(() => {
    // Only process if session is initialized
    if (!ordoStore.isInitialized || initialMessageIdsRef.current === null) {
      return;
    }
    
    // Skip animation for the final "plan is ready" message
    if (ordoStore.isComplete) {
      return;
    }
    
    const lastMessage = ordoStore.messages[ordoStore.messages.length - 1];
    if (!lastMessage || lastMessage.role !== 'assistant') {
      return;
    }
    
    // Don't animate if this message existed at initialization
    if (initialMessageIdsRef.current.has(lastMessage.id)) {
      return;
    }
    
    // Don't animate if we've already animated this message
    if (animatedMessageIdsRef.current.has(lastMessage.id)) {
      return;
    }
    
    // This is a new message - animate it
    setIsTyping(true);
    setTypingMessageId(lastMessage.id);
    animatedMessageIdsRef.current.add(lastMessage.id);
  }, [ordoStore.messages, ordoStore.isInitialized, ordoStore.isComplete]);

  const handleSend = () => {
    const content = ordoStore.input.trim();
    if (!content || ordoStore.isLoading) return;
    ordoStore.sendMessage(content);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCardResponse = (cardId: string, value: any) => {
    if (ordoStore.isLoading) return;
    ordoStore.submitCardResponse(cardId, value);
  };

  const handleQuickAction = (actionId: string) => {
    setShowQuickActions(false);
    
    let message = '';
    switch (actionId) {
      case 'build':
        message = "Let's build something";
        break;
      case 'learn':
        message = "How do you work?";
        break;
      case 'plan':
        message = "Help me plan an app idea";
        break;
    }
    ordoStore.sendMessage(message);
  };

  const handleStartBuilding = () => {
    if (authStore.isAuthenticated) {
      navigate('/apps?plan=' + ordoStore.planId);
    } else {
      navigate('/signup?plan=' + ordoStore.planId);
    }
  };

  const handleStartOver = () => {
    setShowQuickActions(true);
    setIsTyping(false);
    setTypingMessageId(null);
    ordoStore.clearSession();
  };

  const handleTypingComplete = () => {
    setIsTyping(false);
  };

  // Embedded mode - simpler layout without header/footer
  if (embedded) {
    return (
      <div className="h-full flex flex-col">
        {/* Messages */}
        <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Initial greeting */}
          {ordoStore.messages.length === 0 && !ordoStore.isLoading && (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <img 
                  src="/brand/ordo-agent.png" 
                  alt="Ordo" 
                  className="w-8 h-8 rounded-full flex-shrink-0"
                />
                <div className="flex-1">
                  <p className="text-sm font-medium mb-1">Ordo</p>
                  <p className="text-base-content/80">
                    <TypewriterText text={INITIAL_GREETING} onProgress={scrollToBottom} />
                  </p>
                </div>
              </div>
              
              {/* Quick actions */}
              {showQuickActions && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {quickActions.map((action) => (
                    <button
                      key={action.id}
                      onClick={() => handleQuickAction(action.id)}
                      className="btn btn-sm btn-outline gap-2"
                    >
                      <action.icon size={16} />
                      {action.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Messages */}
          {ordoStore.messages.map((message, index) => {
            const isUser = message.role === 'user';
            const isLastAssistant = !isUser && index === ordoStore.messages.length - 1;
            const showCards = isLastAssistant && message.cards && message.cards.length > 0 && !isTyping;
            const shouldAnimate = isLastAssistant && message.id === typingMessageId && isTyping;

            return (
              <div key={message.id} className="flex items-start gap-3">
                {!isUser && (
                  <img 
                    src="/brand/ordo-agent.png" 
                    alt="Ordo" 
                    className="w-8 h-8 rounded-full flex-shrink-0"
                  />
                )}
                {isUser && <div className="w-8" />}
                <div className={`flex-1 ${isUser ? 'text-right' : ''}`}>
                  {isUser ? (
                    <div className="inline-block bg-primary text-primary-content rounded-2xl rounded-tr-sm px-4 py-2 text-left">
                      {message.content}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm font-medium mb-1">Ordo</p>
                      <div className="prose prose-sm max-w-none">
                        {shouldAnimate ? (
                          <p className="text-base-content/80">
                            <TypewriterText 
                              text={message.content} 
                              onComplete={handleTypingComplete}
                              onProgress={scrollToBottom}
                            />
                          </p>
                        ) : (
                          <ReactMarkdown
                            components={{
                              p: ({ children }) => <p className="mb-2 last:mb-0 text-base-content/80">{children}</p>,
                              strong: ({ children }) => <strong className="text-primary font-semibold">{children}</strong>,
                              ul: ({ children }) => <ul className="list-disc ml-4 mb-2 space-y-1">{children}</ul>,
                              ol: ({ children }) => <ol className="list-decimal ml-4 mb-2 space-y-1">{children}</ol>,
                              li: ({ children }) => <li className="text-base-content/80">{children}</li>,
                            }}
                          >
                            {message.content}
                          </ReactMarkdown>
                        )}
                      </div>
                      {showCards && (
                        <CardRenderer
                          cards={message.cards!}
                          onCardResponse={handleCardResponse}
                          disabled={ordoStore.isLoading}
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Loading */}
          {ordoStore.isLoading && (
            <div className="flex items-center gap-2">
              <span className="loading loading-dots loading-sm"></span>
              <span className="text-sm text-base-content/60">Ordo is thinking...</span>
            </div>
          )}

          {/* Error */}
          {ordoStore.error && !ordoStore.isLoading && (
            <div className="alert alert-error">
              <span className="text-sm">
                {ordoStore.error.includes('429') 
                  ? 'Rate limit reached. Please wait and try again.'
                  : 'Something went wrong. Please try again.'}
              </span>
            </div>
          )}

          {/* Plan complete */}
          {ordoStore.isComplete && !ordoStore.isLoading && (
            <div className="card bg-primary/10 border border-primary/20">
              <div className="card-body p-4 text-center">
                {ordoStore.plan?.appIcon && (
                  <img 
                    src={ordoStore.plan.appIcon} 
                    alt={ordoStore.plan.appName || 'App'}
                    className="w-16 h-16 rounded-xl mx-auto mb-2"
                  />
                )}
                <h3 className="font-bold">Your App Plan is Ready!</h3>
                <p className="text-sm text-base-content/70">
                  {ordoStore.plan?.appName} is ready to be built.
                </p>
                <button onClick={handleStartBuilding} className="btn btn-primary btn-sm mt-2 gap-2">
                  Start Building <MdArrowForward />
                </button>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 border-t border-base-300">
          <div className="flex gap-2">
            <textarea
              ref={inputRef}
              className="textarea textarea-bordered flex-1 resize-none text-base"
              placeholder="Type your message..."
              value={ordoStore.input}
              onChange={(e) => ordoStore.setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={ordoStore.isLoading || isTyping}
            />
            <button
              onClick={handleSend}
              disabled={ordoStore.isLoading || !ordoStore.input.trim() || isTyping}
              className="btn btn-primary btn-square"
            >
              <MdSend size={18} />
            </button>
          </div>
          {(ordoStore.messages.length > 0 || !showQuickActions) && (
            <button
              onClick={handleStartOver}
              className="btn btn-ghost btn-xs mt-2 gap-1 mx-auto flex"
            >
              <MdRefresh size={14} />
              Start over
            </button>
          )}
        </div>
      </div>
    );
  }

  // Full-screen mode (original)
  return (
    <div className="h-[100dvh] bg-neutral-950 text-white flex flex-col">
      {/* Animated background */}
      <div className="fixed inset-0 pointer-events-none">
        <div 
          className="absolute w-[600px] h-[600px] rounded-full blur-[150px] opacity-15"
          style={{
            background: 'linear-gradient(135deg, #06b6d4 0%, #a855f7 100%)',
            left: '20%',
            top: '10%',
          }}
        />
        <div 
          className="absolute w-[400px] h-[400px] rounded-full blur-[120px] opacity-15"
          style={{
            background: 'linear-gradient(135deg, #a855f7 0%, #06b6d4 100%)',
            right: '10%',
            bottom: '20%',
          }}
        />
      </div>

      {/* Full screen chat container */}
      <div className="relative z-10 flex flex-col flex-1 min-h-0">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/10 bg-white/5 backdrop-blur-xl flex-shrink-0">
          {/* Left: Ordox branding */}
          <div className="flex items-center gap-2">
            <img src="/brand/ordox-logo-sm.png" alt="Ordox" className="w-7 h-7 sm:w-8 sm:h-8" loading="eager" />
            <span className="font-syne font-bold text-lg sm:text-xl">Ordox</span>
          </div>
          
          {/* Center: Ordo avatar */}
          <div className="flex items-center gap-2 sm:gap-3">
            <img 
              src="/brand/ordo-agent.png" 
              alt="Ordo" 
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex-shrink-0 shadow-lg shadow-cyan-500/20"
            />
            <div className="hidden sm:block">
              <h1 className="font-syne font-bold text-sm sm:text-base leading-tight">Ordo</h1>
              <p className="text-xs text-neutral-400">Mobile App Engineer</p>
            </div>
          </div>
          
          {/* Right: Learn More */}
          {onLearnMore && (
            <button
              onClick={onLearnMore}
              className="flex items-center gap-1 font-mono text-xs sm:text-sm text-neutral-400 hover:text-cyan-400 transition-colors"
            >
              <span className="hidden sm:inline">Learn More</span>
              <MdKeyboardArrowDown size={18} className="rotate-90 sm:rotate-0" />
            </button>
          )}
          {!onLearnMore && <div className="w-20" />}
        </div>

        {/* Messages - scrollable */}
        <div className="flex-1 overflow-y-auto space-y-4 p-4 sm:p-6">
          {/* Initial greeting (always shown if no messages) */}
          {ordoStore.messages.length === 0 && !ordoStore.isLoading && (
            <div className="flex justify-start">
              <div className="max-w-[90%] text-neutral-100">
                <div className="space-y-5">
                  <p className="text-base leading-relaxed">
                    <TypewriterText text={INITIAL_GREETING} onProgress={scrollToBottom} />
                  </p>
                  
                  {/* Quick action buttons */}
                  {showQuickActions && (
                    <div className="flex flex-wrap gap-3 mt-5 animate-fade-in">
                      {quickActions.map((action) => (
                        <button
                          key={action.id}
                          onClick={() => handleQuickAction(action.id)}
                          className="group flex items-center gap-2.5 px-5 py-3 bg-white/10 hover:bg-white/20 border border-white/10 hover:border-cyan-500/50 rounded-xl text-sm font-medium transition-all hover:scale-105"
                        >
                          <action.icon size={18} className="text-cyan-400" />
                          {action.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {ordoStore.messages.map((message, index) => {
            const isUser = message.role === 'user';
            const isLastAssistant = !isUser && index === ordoStore.messages.length - 1;
            const showCards = isLastAssistant && message.cards && message.cards.length > 0 && !isTyping;
            const shouldAnimate = isLastAssistant && message.id === typingMessageId && isTyping;

            return (
              <div
                key={message.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] ${
                    isUser
                      ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-2xl rounded-tr-sm px-4 py-3'
                      : 'text-neutral-100'
                  }`}
                >
                  {isUser ? (
                    <p className="text-base">{message.content}</p>
                  ) : (
                    <div className="space-y-3">
                      {/* Message content with typewriter effect for latest message */}
                      <div className="prose prose-invert max-w-none">
                        {shouldAnimate ? (
                          <p className="mb-2 last:mb-0 text-base leading-relaxed whitespace-pre-line">
                            <TypewriterText 
                              text={message.content} 
                              onComplete={handleTypingComplete}
                              onProgress={scrollToBottom}
                            />
                          </p>
                        ) : (
                          <ReactMarkdown
                            components={{
                              p: ({ children }) => <p className="mb-3 last:mb-0 text-base leading-relaxed">{children}</p>,
                              strong: ({ children }) => <strong className="text-cyan-400 font-semibold">{children}</strong>,
                              ul: ({ children }) => <ul className="list-disc ml-4 mb-3 space-y-1.5">{children}</ul>,
                              ol: ({ children }) => <ol className="list-decimal ml-4 mb-3 space-y-1.5">{children}</ol>,
                              li: ({ children }) => <li className="text-base">{children}</li>,
                            }}
                          >
                            {message.content}
                          </ReactMarkdown>
                        )}
                      </div>

                      {/* Cards - only show on last message after typing completes */}
                      {showCards && (
                        <CardRenderer
                          cards={message.cards!}
                          onCardResponse={handleCardResponse}
                          disabled={ordoStore.isLoading}
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Loading indicator */}
          {ordoStore.isLoading && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 text-neutral-400">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-cyan-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-xs">Ordo is thinking...</span>
              </div>
            </div>
          )}

          {/* Error display */}
          {ordoStore.error && !ordoStore.isLoading && (
            <div className="flex justify-start">
              <div className="bg-red-500/20 border border-red-500/30 rounded-xl p-4 max-w-[85%]">
                <p className="text-sm text-red-400 mb-2">
                  {ordoStore.error.includes('429') 
                    ? 'Rate limit reached. Please wait a moment and try again.'
                    : 'Something went wrong. Please try again.'}
                </p>
                <button
                  onClick={() => {
                    ordoStore.error = null;
                  }}
                  className="text-xs text-neutral-400 hover:text-white transition-colors"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Plan complete - CTA */}
          {ordoStore.isComplete && !ordoStore.isLoading && (
            <div className="bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border border-cyan-500/30 rounded-2xl p-6 text-center">
              {/* App Icon */}
              {ordoStore.plan?.appIcon && (
                <div className="mb-4 flex justify-center">
                  <img 
                    src={ordoStore.plan.appIcon} 
                    alt={`${ordoStore.plan.appName || 'App'} icon`}
                    className="w-24 h-24 rounded-2xl shadow-lg shadow-cyan-500/20 border border-white/10"
                  />
                </div>
              )}
              <h3 className="font-syne font-bold text-xl mb-2">Your App Plan is Ready!</h3>
              <p className="text-sm text-neutral-300 mb-4">
                {ordoStore.plan?.appName && (
                  <span className="text-cyan-400 font-semibold">{ordoStore.plan.appName}</span>
                )}
                {' '}is ready to be built. Click below to start creating it.
              </p>
              <button
                onClick={handleStartBuilding}
                className="group inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-syne font-bold text-lg rounded-full hover:scale-105 transition-all"
              >
                Start Building Now
                <MdArrowForward size={24} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="p-3 sm:p-4 border-t border-white/10 bg-white/5 backdrop-blur-xl flex-shrink-0">
          <div className="flex items-end gap-2 sm:gap-3 max-w-4xl mx-auto">
            <textarea
              ref={inputRef}
              className="flex-1 bg-white/10 border border-white/10 text-white placeholder-neutral-500 resize-none focus:outline-none focus:border-cyan-500/50 text-sm rounded-xl px-3 sm:px-4 py-2.5 sm:py-3"
              placeholder="Type your message..."
              value={ordoStore.input}
              onChange={(e) => ordoStore.setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={ordoStore.isLoading || isTyping}
              style={{
                minHeight: '42px',
                maxHeight: '100px',
              }}
            />
            <button
              onClick={handleSend}
              disabled={ordoStore.isLoading || !ordoStore.input.trim() || isTyping}
              className="flex-shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-r from-cyan-500 to-purple-500 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed hover:scale-105 transition-transform"
            >
              <MdSend size={18} />
            </button>
          </div>

          {/* Start over button */}
          {(ordoStore.messages.length > 0 || !showQuickActions) && (
            <button
              onClick={handleStartOver}
              className="mt-2 sm:mt-3 mx-auto text-xs text-neutral-500 hover:text-neutral-300 flex items-center gap-1 transition-colors"
            >
              <MdRefresh size={14} />
              Start over
            </button>
          )}
          
          {/* Footer links */}
          <nav className="flex items-center justify-center gap-3 sm:gap-4 mt-3 pt-3 border-t border-white/5 flex-wrap">
            <Link to="/docs" className="text-xs text-neutral-500 hover:text-cyan-400 transition-colors">Docs</Link>
            <button
              onClick={() => {
                if (authStore.isAuthenticated) {
                  window.location.href = '/apps';
                } else {
                  window.location.href = '/signup';
                }
              }}
              className="text-xs text-neutral-500 hover:text-cyan-400 transition-colors"
            >
              {authStore.isAuthenticated ? 'Open App' : 'Sign In'}
            </button>
            <span className="text-neutral-700">·</span>
            <Link to="/about" className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors">About</Link>
            <Link to="/faq" className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors">FAQ</Link>
            <Link to="/privacy" className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors">Privacy</Link>
            <Link to="/terms" className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors">Terms</Link>
          </nav>
        </div>
      </div>

      {/* Animation styles */}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  );
});

export default OrdoChat;
