/**
 * Conversation Caching Utilities
 * 
 * Implements rolling checkpoint strategy for Claude prompt caching.
 * Allows caching of conversation history by using stable content (no summarization).
 */

import Anthropic from '@anthropic-ai/sdk';
import { ORDO_BUILDER_CONFIG } from './config';

/**
 * Calculate optimal checkpoint positions for a conversation.
 * 
 * Strategy:
 * - Checkpoint 1 & 2: System prompt + tools (handled separately)
 * - Checkpoint 3: Midpoint anchor (~50% of conversation) - added when > 15 messages
 * - Checkpoint 4: End of last complete turn - moves every request
 * 
 * @param totalMessages Total number of messages in conversation
 * @returns Array of message indices where checkpoints should be placed
 */
export function calculateCheckpointPositions(totalMessages: number): number[] {
  const positions: number[] = [];

  // Only add conversation checkpoints if caching is enabled
  if (!ORDO_BUILDER_CONFIG.caching.systemPrompt) {
    return positions;
  }

  // Checkpoint 3: Midpoint anchor for conversations > 15 messages
  // Place at ~50% to ensure early messages stay cached even with 20-block lookback limit
  if (totalMessages > 15) {
    const midpoint = Math.floor(totalMessages * 0.5);
    positions.push(midpoint);
  }

  // Checkpoint 4: Always add at the last message (will be last complete turn)
  // This ensures the most recent content is cached for next request
  if (totalMessages > 0) {
    positions.push(totalMessages - 1);
  }

  return positions;
}

/**
 * Get cache control object based on config
 */
export function getMessageCacheControl(): { type: 'ephemeral' } {
  return { type: ORDO_BUILDER_CONFIG.caching.ttl as 'ephemeral' };
}

/**
 * Add cache_control to the last content block of a message.
 * Works with both string content and array content blocks.
 */
export function addCacheControlToMessage(
  message: Anthropic.Messages.MessageParam
): Anthropic.Messages.MessageParam {
  const cacheControl = getMessageCacheControl();

  if (typeof message.content === 'string') {
    // Convert string to text block with cache_control
    return {
      ...message,
      content: [
        {
          type: 'text',
          text: message.content,
          cache_control: cacheControl,
        } as Anthropic.Messages.TextBlockParam & { cache_control: { type: 'ephemeral' } },
      ],
    };
  }

  if (Array.isArray(message.content) && message.content.length > 0) {
    // Add cache_control to the last block
    const contentBlocks = [...message.content];
    const lastIndex = contentBlocks.length - 1;
    const lastBlock = contentBlocks[lastIndex];

    // Add cache_control to the last block
    contentBlocks[lastIndex] = {
      ...lastBlock,
      cache_control: cacheControl,
    } as typeof lastBlock & { cache_control: { type: 'ephemeral' } };

    return {
      ...message,
      content: contentBlocks,
    };
  }

  return message;
}

/**
 * Apply cache checkpoints to an array of Claude messages.
 * Modifies messages in place at the calculated checkpoint positions.
 * 
 * @param messages Array of Claude message params
 * @returns The same array with cache_control added at checkpoint positions
 */
export function applyConversationCaching(
  messages: Anthropic.Messages.MessageParam[]
): Anthropic.Messages.MessageParam[] {
  const positions = calculateCheckpointPositions(messages.length);

  for (const pos of positions) {
    if (pos >= 0 && pos < messages.length) {
      messages[pos] = addCacheControlToMessage(messages[pos]);
    }
  }

  return messages;
}

/**
 * Log cache checkpoint info for debugging
 */
export function logCacheCheckpoints(
  totalMessages: number,
  systemPromptCached: boolean,
  toolsCached: boolean
): void {
  const positions = calculateCheckpointPositions(totalMessages);
  
  const checkpoints: string[] = [];
  if (systemPromptCached) checkpoints.push('system');
  if (toolsCached) checkpoints.push('tools');
  if (positions.length > 0) {
    checkpoints.push(`messages[${positions.join(',')}]`);
  }

  console.log(
    `[BUILDER] Cache checkpoints: ${checkpoints.join(' + ')} | ` +
    `Total: ${2 + positions.length}/4 used`
  );
}

