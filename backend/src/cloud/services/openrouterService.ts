/**
 * OpenRouter Service
 * Unified AI provider using OpenRouter API
 */

/// <reference path="../types.d.ts" />

import OpenAI from 'openai';

// Models config type
export interface ModelsConfig {
  defaults: { agent: string; text: string; image: string };
  agent: Array<{ id: string; name: string; provider: string }>;
  'ordo-planner'?: Array<{ id: string; name: string; provider: string }>;
  text: Array<{ id: string; name: string; provider: string }>;
  image: Array<{ id: string; name: string; provider: string }>;
}

// Fallback defaults if Parse.Config is not available
const defaultModelsConfig: ModelsConfig = {
  defaults: {
    agent: 'google/gemini-2.0-flash-exp:free',
    text: 'amazon/nova-2-lite-v1:free',
    image: 'black-forest-labs/flux.2-flex',
  },
  agent: [],
  'ordo-planner': [],
  text: [],
  image: [],
};

// Cached config
let cachedModelsConfig: ModelsConfig | null = null;
let cacheTimestamp: number = 0;
const CACHE_TTL = 60 * 1000; // 1 minute cache

let openrouter: OpenAI | undefined;

/**
 * Get the OpenRouter client instance
 */
export function getOpenRouterClient(): OpenAI {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error('OPENROUTER_API_KEY is required for OpenRouter features');
  openrouter ??= new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey,
    defaultHeaders: {
      ...(process.env.APP_URL ? { 'HTTP-Referer': process.env.APP_URL } : {}),
      'X-Title': 'Ordox',
    },
  });
  return openrouter;
}

/**
 * Get models configuration from Parse.Config (with caching)
 */
export async function getModelsConfig(): Promise<ModelsConfig> {
  const now = Date.now();
  
  // Return cached config if still valid
  if (cachedModelsConfig && (now - cacheTimestamp) < CACHE_TTL) {
    return cachedModelsConfig;
  }
  
  try {
    // Check if Parse is initialized (has applicationId set)
    if (!Parse.applicationId) {
      console.warn('[Models] Parse not initialized, using fallback defaults');
      return defaultModelsConfig;
    }
    
    const config = await Parse.Config.get({ useMasterKey: true });
    const models = config.get('models') as ModelsConfig | undefined;
    
    if (models) {
      cachedModelsConfig = models;
      cacheTimestamp = now;
      return models;
    }
  } catch (error) {
    console.warn('[Models] Failed to fetch from Parse.Config:', error);
  }
  
  return defaultModelsConfig;
}

/**
 * Get the model to use for a given type, with user preference override
 */
export async function getModelForUser(
  type: 'agent' | 'text' | 'image' | 'ordo-planner',
  userPreference?: string
): Promise<string> {
  const modelsConfig = await getModelsConfig();
  const modelsList = modelsConfig[type] || [];
  const validModels = modelsList.map((m) => m.id);
  
  // If user has a preference and it's a valid model for this type, use it
  if (userPreference && validModels.includes(userPreference)) {
    return userPreference;
  }
  
  // Use first model in the list as default (or fallback to hardcoded default)
  const defaultType = type === 'ordo-planner' ? 'agent' : type;
  return modelsList[0]?.id || modelsConfig.defaults[defaultType];
}

/**
 * Check if OpenRouter is configured
 */
export function isOpenRouterConfigured(): boolean {
  return !!process.env.OPENROUTER_API_KEY;
}

/**
 * Convert Anthropic tool format to OpenAI tool format
 */
export function convertToolsToOpenAI(
  anthropicTools: Array<{
    name: string;
    description: string;
    input_schema: Record<string, any>;
  }>
): OpenAI.Chat.Completions.ChatCompletionTool[] {
  return anthropicTools.map((tool) => ({
    type: 'function' as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.input_schema,
    },
  }));
}

/**
 * Attempt to repair malformed JSON from LLM output
 * Common issues: missing closing brackets, trailing commas, truncated strings
 */
export function repairJSON(jsonStr: string): string {
  let repaired = jsonStr.trim();
  
  // Count brackets
  const openBraces = (repaired.match(/{/g) || []).length;
  const closeBraces = (repaired.match(/}/g) || []).length;
  const openBrackets = (repaired.match(/\[/g) || []).length;
  const closeBrackets = (repaired.match(/\]/g) || []).length;
  
  // Remove trailing commas before closing brackets
  repaired = repaired.replace(/,(\s*[}\]])/g, '$1');
  
  // If string ends with incomplete property (e.g., "key": or "key": "), try to close it
  if (/:\s*$/.test(repaired)) {
    repaired += 'null';
  }
  if (/:\s*"[^"]*$/.test(repaired)) {
    repaired += '"';
  }
  
  // Add missing closing brackets/braces
  const missingBrackets = openBrackets - closeBrackets;
  const missingBraces = openBraces - closeBraces;
  
  if (missingBrackets > 0) {
    repaired += ']'.repeat(missingBrackets);
  }
  if (missingBraces > 0) {
    repaired += '}'.repeat(missingBraces);
  }
  
  return repaired;
}

/**
 * Result of extracting tool calls, includes error info for retry logic
 */
export interface ExtractToolCallsResult {
  toolCalls: Array<{ id: string; name: string; arguments: Record<string, any> }>;
  parseErrors: number;
  totalToolCalls: number;
}

/**
 * Extract tool calls from OpenAI response with JSON repair
 */
export function extractToolCalls(
  response: OpenAI.Chat.Completions.ChatCompletion
): Array<{ id: string; name: string; arguments: Record<string, any> }> {
  const result = extractToolCallsWithErrors(response);
  return result.toolCalls;
}

/**
 * Extract tool calls with detailed error info for retry logic
 */
export function extractToolCallsWithErrors(
  response: OpenAI.Chat.Completions.ChatCompletion
): ExtractToolCallsResult {
  const toolCalls: Array<{ id: string; name: string; arguments: Record<string, any> }> = [];
  let parseErrors = 0;
  let totalToolCalls = 0;
  
  const message = response.choices[0]?.message;
  if (message?.tool_calls) {
    totalToolCalls = message.tool_calls.length;
    
    for (const toolCall of message.tool_calls) {
      if (toolCall.type === 'function') {
        const argsStr = toolCall.function.arguments || '{}';
        
        // Try parsing directly first
        try {
          toolCalls.push({
            id: toolCall.id,
            name: toolCall.function.name,
            arguments: JSON.parse(argsStr),
          });
          continue;
        } catch (e) {
          // Direct parse failed, try repair
        }
        
        // Try with JSON repair
        try {
          const repairedArgs = repairJSON(argsStr);
          const parsed = JSON.parse(repairedArgs);
          console.log(`[JSON Repair] Successfully repaired JSON for tool: ${toolCall.function.name}`);
          toolCalls.push({
            id: toolCall.id,
            name: toolCall.function.name,
            arguments: parsed,
          });
        } catch (e) {
          console.error(`[JSON Repair] Failed to repair JSON for tool ${toolCall.function.name}:`, e);
          console.error(`[JSON Repair] Original args (first 500 chars): ${argsStr.substring(0, 500)}`);
          parseErrors++;
        }
      }
    }
  }
  
  return { toolCalls, parseErrors, totalToolCalls };
}

export default openrouter;


