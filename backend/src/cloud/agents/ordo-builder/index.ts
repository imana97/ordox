/**
 * Ordo Builder - AI Agent Cloud Functions
 * Powers the AI agent for building React Native apps
 * Uses OpenRouter for multi-model support with Anthropic Claude models
 */

// Import and register all cloud functions
import './functions';

// Export tool definitions and utilities for use by other modules
export { BUILDER_TOOLS } from './tools';
export { countTextTokens, processImage, componentReference, expoPluginReference } from './utils';
export type { ProcessedImage } from './utils';
export { getSystemPrompt } from './prompt';
