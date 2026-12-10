/**
 * AI Agent Configuration
 * Tune these settings to control agent behavior
 */

export const agentConfig = {
  // === Iteration Limits ===
  /** Max iterations before stopping (prevents infinite loops) */
  maxIterations: 10,
  
  /** Max same-tool calls in a row before detecting a loop */
  repetitiveLoopThreshold: 10,

  // === Model Settings ===
  /** Max tokens for agent responses (32k to handle large screen trees) */
  maxTokens: 32768,
  
  /** Reasoning effort level for models that support it (e.g., Grok 4.1)
   * Options: 'xhigh', 'high', 'medium', 'low', 'minimal', 'none'
   */
  reasoningEffort: 'medium' as 'xhigh' | 'high' | 'medium' | 'low' | 'minimal' | 'none',

  // === Timeouts ===
  /** Timeout for API calls in milliseconds */
  apiTimeoutMs: 120000, // 2 minutes

  // === Logging ===
  /** Log agent tool calls and results */
  logToolCalls: true,
  
  /** Log full conversation history sent to model */
  logConversationHistory: true,
};

export default agentConfig;

