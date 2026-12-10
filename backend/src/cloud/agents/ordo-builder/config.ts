/**
 * Centralized configuration for the Ordo-Builder agent.
 * All agent settings are defined here for easy management.
 */

export const ORDO_BUILDER_CONFIG = {
  // Model settings
  maxTokens: 8192,

  // Extended thinking
  thinking: {
    enabled: false,
    budgetTokens: 5000,
  },

  // Caching settings
  caching: {
    systemPrompt: true,
    tools: true,
    conversation: true, // Cache conversation history with rolling checkpoints
    ttl: 'ephemeral' as 'ephemeral' | 'ephemeral_1h', // 5 min or 1 hour
  },

  // Context editing
  contextEditing: {
    enabled: false,
    clearAtTokens: 100000,
    minTokensToClear: 10000,
  },

  // Server-side tools
  serverTools: {
    webSearch: {
      enabled: false,
      maxUses: 3,
      allowedDomains: [
        'callstack.github.io/react-native-paper',
        'reactnative.dev',
        'mobx.js.org',
      ],
    },
    codeExecution: {
      enabled: false,
    },
    memory: {
      enabled: false,
    },
  },

  // Image settings
  images: {
    maxDimension: 512, // Longest side limit, maintains aspect ratio
  },

  // Pricing (per million tokens) for cost calculation
  // Source: https://www.anthropic.com/pricing (December 2025)
  // Using model aliases - pricing applies to all snapshots
  pricing: {
    // Haiku 4.5 - Fastest, most cost-efficient
    'claude-haiku-4-5': {
      input: 1.0,
      output: 5.0,
      cacheWrite: 1.25,
      cacheRead: 0.1,
    },
    // Sonnet 4.5 - Balanced intelligence, cost, speed
    'claude-sonnet-4-5': {
      input: 3.0,
      output: 15.0,
      cacheWrite: 3.75,
      cacheRead: 0.3,
    },
    // Opus 4.5 - Most intelligent, complex tasks
    'claude-opus-4-5': {
      input: 5.0,
      output: 25.0,
      cacheWrite: 6.25,
      cacheRead: 0.5,
    },
  },

  // Beta features
  // Note: structured-outputs-2025-11-13 removed - requires additionalProperties: false on all objects
  betas: [
    'code-execution-2025-08-25',
    'context-management-2025-06-27',
  ] as const,
} as const;

export type OrdoBuilderConfig = typeof ORDO_BUILDER_CONFIG;
export type ModelPricing = (typeof ORDO_BUILDER_CONFIG.pricing)[keyof typeof ORDO_BUILDER_CONFIG.pricing];

