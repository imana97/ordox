/**
 * Claude API Service
 * Direct integration with Anthropic's Claude API for the ordo-builder agent.
 */

import Anthropic from '@anthropic-ai/sdk';
import { ORDO_BUILDER_CONFIG } from '../agents/ordo-builder/config';

let anthropic: Anthropic | undefined;

/**
 * Get the Anthropic client instance
 */
export function getClaudeClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is required for Claude features');
  anthropic ??= new Anthropic({ apiKey });
  return anthropic;
}

/**
 * Check if a model ID is a Claude model (direct API)
 */
export function isClaudeModel(modelId: string): boolean {
  return modelId.startsWith('claude-');
}

/**
 * Build server-side tools from config
 */
export function getServerTools(): Anthropic.Messages.Tool[] {
  const tools: Anthropic.Messages.Tool[] = [];
  const config = ORDO_BUILDER_CONFIG.serverTools;

  if (config.webSearch.enabled) {
    tools.push({
      type: 'web_search_20250305',
      name: 'web_search',
      max_uses: config.webSearch.maxUses,
      allowed_domains: config.webSearch.allowedDomains,
    } as any);
  }

  if (config.codeExecution.enabled) {
    tools.push({
      type: 'code_execution_20250825',
      name: 'code_execution',
    } as any);
  }

  if (config.memory.enabled) {
    tools.push({
      type: 'memory_20250818',
      name: 'memory',
    } as any);
  }

  return tools;
}

/**
 * Add cache_control to tools (on last tool only for optimal caching)
 */
export function addToolCaching<T extends { cache_control?: { type: string } }>(
  tools: T[]
): T[] {
  if (!ORDO_BUILDER_CONFIG.caching.tools || tools.length === 0) return tools;
  return tools.map((t, i) =>
    i === tools.length - 1 ? { ...t, cache_control: getCacheControl() } : t
  );
}

/**
 * Get cache control object for system prompt
 */
export function getCacheControl(): { type: 'ephemeral' } {
  // Type assertion needed because SDK only recognizes 'ephemeral' literal
  // even though 'ephemeral_1h' is valid at runtime
  return { type: ORDO_BUILDER_CONFIG.caching.ttl as 'ephemeral' };
}

/**
 * Convert base64 image to Claude image format
 */
export function toClaudeImage(
  base64: string,
  mediaType: 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp' = 'image/png'
): Anthropic.Messages.ImageBlockParam {
  return {
    type: 'image',
    source: {
      type: 'base64',
      media_type: mediaType,
      data: base64,
    },
  };
}

/**
 * Build thinking configuration from settings
 */
export function getThinkingConfig(): Anthropic.Messages.ThinkingConfigParam | undefined {
  if (!ORDO_BUILDER_CONFIG.thinking.enabled) return undefined;
  return {
    type: 'enabled',
    budget_tokens: ORDO_BUILDER_CONFIG.thinking.budgetTokens,
  };
}

/**
 * Build context editing configuration from settings
 */
export function getContextEditingConfig(): any {
  if (!ORDO_BUILDER_CONFIG.contextEditing.enabled) return undefined;
  return {
    strategies: [
      {
        type: 'clear_tool_uses_20250919',
        clear_at_tokens: ORDO_BUILDER_CONFIG.contextEditing.clearAtTokens,
        min_tokens_to_clear: ORDO_BUILDER_CONFIG.contextEditing.minTokensToClear,
      },
    ],
  };
}

/**
 * Usage response from Claude API
 * Based on SDK: Anthropic.Messages.Usage
 */
export interface ClaudeUsage {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
  cache_creation?: {
    ephemeral_5m_input_tokens: number;
    ephemeral_1h_input_tokens: number;
  } | null;
  server_tool_use?: {
    web_search_requests: number;
  } | null;
  service_tier?: 'standard' | 'priority' | 'batch' | null;
}

/**
 * Calculated cost breakdown
 */
export interface CostBreakdown {
  cost: number;
  costPrompt: number;
  costCompletion: number;
  cacheSavings: number;
  cacheHitRate: number;
}

/**
 * Calculate cost from usage (Claude API doesn't return cost directly)
 * 
 * Claude API returns:
 * - input_tokens: Non-cached input tokens (billed at input rate)
 * - cache_read_input_tokens: Tokens read from cache (billed at cache_read rate)
 * - cache_creation_input_tokens: Tokens written to cache (billed at cache_write rate)
 * - output_tokens: Output tokens (billed at output rate)
 * 
 * Total tokens sent = input_tokens + cache_read_input_tokens
 */
export function calculateCost(modelId: string, usage: ClaudeUsage): CostBreakdown {
  const pricing =
    ORDO_BUILDER_CONFIG.pricing[modelId as keyof typeof ORDO_BUILDER_CONFIG.pricing] ||
    ORDO_BUILDER_CONFIG.pricing['claude-haiku-4-5'];

  const inputTokens = usage.input_tokens || 0; // Non-cached input
  const cacheWrite = usage.cache_creation_input_tokens || 0;
  const cacheRead = usage.cache_read_input_tokens || 0;
  const outputTokens = usage.output_tokens || 0;

  // Cost calculation - each token type has its own rate
  const costInput = (inputTokens / 1_000_000) * pricing.input;
  const costCacheWrite = (cacheWrite / 1_000_000) * pricing.cacheWrite;
  const costCacheRead = (cacheRead / 1_000_000) * pricing.cacheRead;
  const costOutput = (outputTokens / 1_000_000) * pricing.output;

  // Total tokens for calculating cache hit rate
  const totalInputTokens = inputTokens + cacheRead;

  // Cache savings = what we would have paid if cache_read tokens were billed at input rate
  const cacheSavings = (cacheRead / 1_000_000) * (pricing.input - pricing.cacheRead);

  return {
    cost: costInput + costCacheWrite + costCacheRead + costOutput,
    costPrompt: costInput + costCacheWrite + costCacheRead,
    costCompletion: costOutput,
    cacheSavings,
    cacheHitRate: totalInputTokens > 0 ? cacheRead / totalInputTokens : 0,
  };
}

/**
 * Convert OpenAI-style tools to Claude format
 */
export function convertToolsToClaude(
  tools: Array<{
    name: string;
    description: string;
    input_schema: Record<string, any>;
  }>
): Anthropic.Messages.Tool[] {
  return tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    input_schema: tool.input_schema as Anthropic.Messages.Tool.InputSchema,
  }));
}

/**
 * Extract tool calls from Claude response content
 */
export function extractToolCalls(
  content: Anthropic.Messages.ContentBlock[]
): Array<{ id: string; name: string; arguments: Record<string, any> }> {
  return content
    .filter((block): block is Anthropic.Messages.ToolUseBlock => block.type === 'tool_use')
    .map((block) => ({
      id: block.id,
      name: block.name,
      arguments: block.input as Record<string, any>,
    }));
}

/**
 * Extract text from Claude response content
 */
export function extractText(content: Anthropic.Messages.ContentBlock[]): string {
  return content
    .filter((block): block is Anthropic.Messages.TextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('');
}

/**
 * Extract thinking blocks from Claude response content
 */
export function extractThinking(
  content: Anthropic.Messages.ContentBlock[]
): Anthropic.Messages.ThinkingBlock[] {
  return content.filter(
    (block): block is Anthropic.Messages.ThinkingBlock => block.type === 'thinking'
  );
}

/**
 * Check if the API key is configured
 */
export function isClaudeConfigured(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

