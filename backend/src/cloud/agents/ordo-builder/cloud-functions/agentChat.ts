/**
 * Send message to agent and get response
 * Uses Claude API directly with extended thinking, server tools, and prompt caching
 */

/// <reference path="../../../types.d.ts" />

import Anthropic from '@anthropic-ai/sdk';
import { setAppACL } from '../../../utils/roleHelper';
import { getModelForUser } from '../../../services/openrouterService';
import {
  getClaudeClient,
  isClaudeModel,
  isClaudeConfigured,
  getServerTools,
  addToolCaching,
  toClaudeImage,
  getThinkingConfig,
  getContextEditingConfig,
  calculateCost,
  getCacheControl,
  convertToolsToClaude,
  extractToolCalls,
  extractText,
  extractThinking,
} from '../../../services/claudeService';
import { ORDO_BUILDER_CONFIG } from '../config';
import { getActionDescription } from '../../shared/tools';
import { getSystemPrompt } from '../prompt';
import { BUILDER_TOOLS } from '../tools';
import { countTextTokens, processImage } from '../utils';
import { applyConversationCaching, logCacheCheckpoints } from '../caching';

Parse.Cloud.define('agentChat', async (request) => {
  const { appId, message, appContext, conversationHistory, images, modelId } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!appId || !message) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID and message are required');
  }

  const userEmail = user.get('email') || user.get('username');
  console.log(
    `\n[BUILDER] Chat: ${message.substring(0, 60)}${message.length > 60 ? '...' : ''} | Images: ${images?.length || 0}`
  );

  // Check API key
  if (!isClaudeConfigured()) {
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, 'Anthropic API key not configured');
  }

  // Check app access and quota
  const appQuery = new Parse.Query('App');
  appQuery.include('plan');
  const app = await appQuery.get(appId, { useMasterKey: true });

  const isOwner = app.get('owner').id === user.id;
  let canEdit = isOwner;

  if (!isOwner) {
    const permQuery = new Parse.Query('AppPermission');
    permQuery.equalTo('app', app);
    permQuery.equalTo('userEmail', user.get('email'));
    const permission = await permQuery.first({ useMasterKey: true });
    if (!permission) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'No access to this app');
    }
    canEdit = permission.get('permission') === 'edit';
  }

  if (!canEdit) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Edit permission required');
  }

  // Check quota
  const userWithData = await new Parse.Query(Parse.User)
    .include('userPlan')
    .include('userUsage')
    .get(user.id, { useMasterKey: true });

  const plan = userWithData.get('userPlan');
  const usage = userWithData.get('userUsage');

  if (!plan || !usage) {
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, 'User plan or usage not found');
  }

  // Check if usage needs reset
  const resetDate = usage.get('usageResetDate');
  if (resetDate && new Date() > resetDate) {
    usage.set('textGenerationsUsed', 0);
    usage.set('imageGenerationsUsed', 0);
    const newResetDate = new Date();
    newResetDate.setDate(newResetDate.getDate() + 30);
    usage.set('usageResetDate', newResetDate);
    await usage.save(null, { useMasterKey: true });
  }

  const limit = plan.get('textGenerationLimit');
  const used = usage.get('textGenerationsUsed');

  if (used >= limit) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, `AI quota exceeded. Used: ${used}/${limit}`);
  }

  // Save user message
  const ChatMessage = Parse.Object.extend('ChatMessage');
  const userMsg = new ChatMessage();
  userMsg.set('app', app);
  userMsg.set('role', 'user');
  userMsg.set('content', message);

  if (images && images.length > 0) {
    userMsg.set('images', images);
  }

  setAppACL(userMsg, appId, user.id);
  await userMsg.save(null, { useMasterKey: true });

  // Fetch conversation history from database
  interface SimpleMessage {
    role: 'user' | 'assistant';
    content: string;
  }

  const chatQuery = new Parse.Query('ChatMessage');
  chatQuery.equalTo('app', app);
  chatQuery.ascending('createdAt');
  chatQuery.limit(1000);
  const chatMessages = await chatQuery.find({ useMasterKey: true });

  const conversationMessages: SimpleMessage[] = chatMessages.map((m) => ({
    role: m.get('role') as 'user' | 'assistant',
    content: m.get('content'),
  }));

  try {
    // Get model to use
    const userModel = await getModelForUser('agent', modelId || user.get('preferredAgentModel'));
    console.log(
      `[BUILDER] Using model: ${userModel}${modelId ? ' (from request)' : ' (from preference)'}`
    );

    // Get Claude client
    const claude = getClaudeClient();
    const systemPrompt = getSystemPrompt();

    // Build Claude messages
    const claudeMessages: Anthropic.Messages.MessageParam[] = [];

    // Add conversation history
    for (const m of conversationMessages) {
      claudeMessages.push({
        role: m.role,
        content: m.content,
      });
    }

    // Apply conversation caching to history messages (before adding new user message)
    // This puts cache checkpoints on the stable history, not the new input
    if (ORDO_BUILDER_CONFIG.caching.conversation && claudeMessages.length > 0) {
      applyConversationCaching(claudeMessages);
      logCacheCheckpoints(
        claudeMessages.length,
        ORDO_BUILDER_CONFIG.caching.systemPrompt,
        ORDO_BUILDER_CONFIG.caching.tools
      );
    }

    // Add current user message with images if provided
    if (images && images.length > 0) {
      const content: Anthropic.Messages.ContentBlockParam[] = [{ type: 'text', text: message }];

      for (const img of images) {
        try {
          const processed = await processImage(img);

          // Add JSON metadata with original dimensions before each image
          content.push({
            type: 'text',
            text: JSON.stringify({
              imageInfo: {
                originalWidth: processed.originalWidth,
                originalHeight: processed.originalHeight,
                resizedWidth: processed.resizedWidth,
                resizedHeight: processed.resizedHeight,
                wasResized: processed.wasResized,
              },
            }),
          });

          // Add the actual image
          content.push(toClaudeImage(processed.base64, processed.mediaType));
        } catch (error: any) {
          console.error('[BUILDER] Failed to process image:', error.message);
        }
      }

      claudeMessages.push({ role: 'user', content });
    } else {
      claudeMessages.push({ role: 'user', content: message });
    }

    // === Context Analysis ===
    const startTime = Date.now();
    console.log(
      `[BUILDER] Request: ${userModel} | Msgs: ${conversationMessages.length} | Images: ${images?.length || 0}`
    );

    // Build tools: client tools with caching + server tools
    const clientTools = addToolCaching(
      convertToolsToClaude(BUILDER_TOOLS).map((t) => ({ ...t }))
    );
    const serverTools = getServerTools();
    const allTools = [...clientTools, ...serverTools];

    // Build request options
    const requestParams: Anthropic.Messages.MessageCreateParams = {
      model: userModel,
      max_tokens: ORDO_BUILDER_CONFIG.maxTokens,
      tools: allTools as Anthropic.Messages.Tool[],
      messages: claudeMessages,
      // System prompt with caching
      system: ORDO_BUILDER_CONFIG.caching.systemPrompt
        ? [
            {
              type: 'text',
              text: systemPrompt,
              cache_control: getCacheControl(),
            },
          ]
        : systemPrompt,
    };

    // Add extended thinking if enabled
    const thinkingConfig = getThinkingConfig();
    if (thinkingConfig) {
      (requestParams as any).thinking = thinkingConfig;
    }

    // Call Claude API (not streaming, so response is always a Message)
    const response = (await claude.messages.create(requestParams, {
      headers: {
        'anthropic-beta': ORDO_BUILDER_CONFIG.betas.join(','),
      },
    })) as Anthropic.Message;

    // === Process Response ===
    const responseText = extractText(response.content);
    const toolCalls = extractToolCalls(response.content);
    const thinkingBlocks = extractThinking(response.content);

    // Debug: Log raw tool call arguments for large tools
    for (const tc of toolCalls) {
      if (tc.name === 'create_or_update_code') {
        console.log(`[BUILDER] Tool ${tc.name} args types:`, {
          stores: typeof tc.arguments.stores,
          storesIsArray: Array.isArray(tc.arguments.stores),
          screens: typeof tc.arguments.screens,
          screensIsArray: Array.isArray(tc.arguments.screens),
        });
        if (typeof tc.arguments.stores === 'string') {
          console.log(`[BUILDER] WARNING: stores is a string (first 200 chars):`, tc.arguments.stores.substring(0, 200));
        }
      }
    }

    // Build actions from tool calls
    const allActions = toolCalls.map((tc) => ({
      id: tc.id,
      tool: tc.name,
      params: tc.arguments,
      description: getActionDescription(tc.name, tc.arguments),
    }));

    // === Token Usage & Cost ===
    const apiUsage = response.usage;

    // Get server tool usage from API response
    const serverToolUse = (apiUsage as any).server_tool_use;
    const webSearchRequests = serverToolUse?.web_search_requests || 0;
    const costs = calculateCost(userModel, {
      input_tokens: apiUsage.input_tokens,
      output_tokens: apiUsage.output_tokens,
      cache_creation_input_tokens: (apiUsage as any).cache_creation_input_tokens,
      cache_read_input_tokens: (apiUsage as any).cache_read_input_tokens,
    });

    const cacheRead = (apiUsage as any).cache_read_input_tokens || 0;
    const cacheWrite = (apiUsage as any).cache_creation_input_tokens || 0;
    const cacheCreation = (apiUsage as any).cache_creation;
    const cacheWrite5m = cacheCreation?.ephemeral_5m_input_tokens || 0;
    const cacheWrite1h = cacheCreation?.ephemeral_1h_input_tokens || 0;

    console.log(
      `[BUILDER] Response: ${apiUsage.input_tokens}p + ${apiUsage.output_tokens}c = ${apiUsage.input_tokens + apiUsage.output_tokens}t | Cost: $${costs.cost.toFixed(4)} | Cache: ${cacheRead > 0 ? `read ${cacheRead}` : cacheWrite > 0 ? `write ${cacheWrite}` : 'none'}`
    );

    // Log response
    const finishReason = response.stop_reason;
    if (allActions.length > 0) {
      console.log(`[BUILDER] ${allActions.length} tool calls: ${allActions.map((a) => a.tool).join(', ')}`);
    } else if (responseText) {
      console.log(`[BUILDER] Text response: ${responseText.substring(0, 80)}...`);
    }

    if (thinkingBlocks.length > 0) {
      console.log(`[BUILDER] Thinking: ${thinkingBlocks.length} blocks`);
    }

    // === Save Usage to Database ===
    try {
      const systemPromptTokens = countTextTokens(systemPrompt);
      const conversationText = conversationMessages.map((m) => m.content).join('\n');
      const conversationTokens = countTextTokens(conversationText);
      const toolDefinitionsStr = JSON.stringify(allTools);
      const toolDefinitionsChars = toolDefinitionsStr.length;
      const toolDefinitionsTokens = countTextTokens(toolDefinitionsStr);

      const AgentUsage = Parse.Object.extend('AgentUsage');
      const usageRecord = new AgentUsage();
      usageRecord.set('app', app);
      usageRecord.set('user', user);
      usageRecord.set('function', 'agentChat');
      usageRecord.set('model', userModel);

      // System prompt breakdown
      usageRecord.set('systemPromptChars', systemPrompt.length);
      usageRecord.set('systemPromptTokensEst', systemPromptTokens);

      // Conversation breakdown
      const conversationChars = conversationMessages.reduce((sum, m) => sum + m.content.length, 0);
      usageRecord.set('conversationMessages', conversationMessages.length);
      usageRecord.set('conversationChars', conversationChars);
      usageRecord.set('conversationTokensEst', conversationTokens);

      // Image breakdown (actual tokens included in input_tokens from API)
      usageRecord.set('imageCount', images?.length || 0);

      // Tool definitions breakdown
      usageRecord.set('toolCount', allTools.length);
      usageRecord.set('toolDefinitionsChars', toolDefinitionsChars);
      usageRecord.set('toolDefinitionsTokensEst', toolDefinitionsTokens);

      // No tool results in initial chat
      usageRecord.set('toolResultsCount', 0);
      usageRecord.set('toolResultsChars', 0);
      usageRecord.set('toolResultsTokensEst', 0);

      // Actual token usage from API (Claude format)
      usageRecord.set('promptTokens', apiUsage.input_tokens);
      usageRecord.set('completionTokens', apiUsage.output_tokens);
      usageRecord.set('totalTokens', apiUsage.input_tokens + apiUsage.output_tokens);
      usageRecord.set('cacheReadTokens', cacheRead);
      usageRecord.set('cacheWriteTokens', cacheWrite);
      usageRecord.set('cacheWrite5mTokens', cacheWrite5m);
      usageRecord.set('cacheWrite1hTokens', cacheWrite1h);
      // Note: Claude includes image tokens in input_tokens, no separate tracking needed

      // Service tier from API
      usageRecord.set('serviceTier', (apiUsage as any).service_tier || 'standard');

      // Cost breakdown (computed)
      usageRecord.set('cost', costs.cost);
      usageRecord.set('costPrompt', costs.costPrompt);
      usageRecord.set('costCompletion', costs.costCompletion);

      // Cache metrics
      usageRecord.set('cacheSavings', costs.cacheSavings);
      usageRecord.set('cacheHitRate', costs.cacheHitRate);

      // Server tool usage from API
      usageRecord.set('webSearchRequests', webSearchRequests);

      // Response details
      usageRecord.set('responseToolCalls', allActions.length);
      usageRecord.set('responseHasText', responseText.length > 0);

      // Timing
      usageRecord.set('durationMs', Date.now() - startTime);
      usageRecord.set('finishReason', finishReason || 'unknown');

      // Set user-based ACL
      usageRecord.setACL(new Parse.ACL(user));

      await usageRecord.save(null, { useMasterKey: true });
    } catch (saveError: any) {
      console.error('[BUILDER] Failed to save usage record:', saveError.message);
    }

    // Save assistant message
    const assistantMsg = new ChatMessage();
    assistantMsg.set('app', app);
    assistantMsg.set('role', 'assistant');
    assistantMsg.set('content', responseText || 'I will execute the requested actions.');
    assistantMsg.set(
      'toolCalls',
      allActions.map((a) => ({ id: a.id, name: a.tool, input: a.params }))
    );
    assistantMsg.set('actions', allActions.length > 0 ? allActions : null);

    setAppACL(assistantMsg, appId, user.id);
    await assistantMsg.save(null, { useMasterKey: true });

    // Increment usage
    usage.increment('textGenerationsUsed', 1);
    await usage.save(null, { useMasterKey: true });

    // Determine if we should continue (tool calls present)
    const shouldContinue = finishReason === 'tool_use' || allActions.length > 0;

    console.log(`[BUILDER] ========== Chat Complete ==========\n`);

    return {
      type: allActions.length > 0 ? 'actions' : 'message',
      message: responseText,
      actions: allActions.length > 0 ? allActions : null,
      userMessage: {
        id: userMsg.id,
        role: 'user',
        content: message,
        createdAt: userMsg.createdAt,
      },
      assistantMessage: {
        id: assistantMsg.id,
        role: 'assistant',
        content: responseText || 'I will execute the requested actions.',
        actions: allActions.length > 0 ? allActions : null,
        createdAt: assistantMsg.createdAt,
      },
      remaining: limit - usage.get('textGenerationsUsed'),
      stopReason: finishReason,
      shouldContinue,
      model: userModel,
    };
  } catch (error: any) {
    console.error('Claude API error:', error);
    throw new Parse.Error(
      Parse.Error.INTERNAL_SERVER_ERROR,
      `AI error: ${error.message || 'Unknown error'}`
    );
  }
});
