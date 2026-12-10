/**
 * Continue agent conversation after frontend executes tool calls
 * Called when frontend has executed actions and wants Claude to continue
 * Uses Claude API directly with native tool_result images and extended thinking
 */

/// <reference path="../../../types.d.ts" />

import Anthropic from '@anthropic-ai/sdk';
import { setAppACL } from '../../../utils/roleHelper';
import { getModelForUser } from '../../../services/openrouterService';
import {
  getClaudeClient,
  isClaudeConfigured,
  getServerTools,
  addToolCaching,
  toClaudeImage,
  getThinkingConfig,
  calculateCost,
  convertToolsToClaude,
  extractToolCalls,
  extractText,
  extractThinking,
  getCacheControl,
} from '../../../services/claudeService';
import { ORDO_BUILDER_CONFIG } from '../config';
import { getActionDescription } from '../../shared/tools';
import { getSystemPrompt } from '../prompt';
import { BUILDER_TOOLS } from '../tools';
import { countTextTokens, processImage } from '../utils';
import {
  READ_TOOLS,
  UI_TOOLS,
  ActionInfo,
} from '../resourceTracking';
import {
  applyConversationCaching,
  logCacheCheckpoints,
} from '../caching';

Parse.Cloud.define('agentContinue', async (request) => {
  const { appId, toolResults, appContext, conversationHistory, appLogs, modelId } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }

  const userEmail = user.get('email') || user.get('username');
  console.log(`\n[BUILDER] Continue: ${toolResults?.length || 0} tool results`);

  if (toolResults && toolResults.length > 0) {
    const successCount = toolResults.filter((tr: any) => tr.success).length;
    console.log(`[BUILDER] Results: ${successCount} success, ${toolResults.length - successCount} errors`);
  }

  // Check API key
  if (!isClaudeConfigured()) {
    console.log(`[BUILDER] Claude not configured - skipping continuation`);
    return { success: true, message: 'Actions completed', actions: null, shouldContinue: false };
  }

  // Get app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });

  // Check quota
  const userWithData = await new Parse.Query(Parse.User)
    .include('userPlan')
    .include('userUsage')
    .get(user.id, { useMasterKey: true });

  const plan = userWithData.get('userPlan');
  const usage = userWithData.get('userUsage');

  if (!plan || !usage) {
    return { success: true, message: 'Actions completed', actions: null, shouldContinue: false };
  }

  const limit = plan.get('textGenerationLimit');
  const used = usage.get('textGenerationsUsed');

  if (used >= limit) {
    return { success: true, message: 'Quota exceeded', actions: null, shouldContinue: false };
  }

  // Fetch conversation history from database
  const chatQuery = new Parse.Query('ChatMessage');
  chatQuery.equalTo('app', app);
  chatQuery.ascending('createdAt');
  chatQuery.limit(1000);
  const chatMessages = await chatQuery.find({ useMasterKey: true });

  if (chatMessages.length === 0) {
    return { success: true, message: 'All actions completed successfully!', actions: null, shouldContinue: false };
  }

  // Find the last assistant message with actions
  const lastAssistantWithActions = [...chatMessages]
    .reverse()
    .find((m) => m.get('role') === 'assistant' && m.get('actions') && m.get('actions').length > 0);

  if (!lastAssistantWithActions) {
    return { success: true, message: 'All actions completed successfully!', actions: null, shouldContinue: false };
  }

  // Get model to use
  const userModel = await getModelForUser('agent', modelId || user.get('preferredAgentModel'));
  console.log(
    `[BUILDER] Continue using model: ${userModel}${modelId ? ' (from request)' : ' (from preference)'}`
  );

  const continuationPrompt = `

<continuation>
Previous actions have been executed. Now decide:
1. If DONE: Check if you encountered any tool limitations or wishes during this implementation. If yes, call add_to_wishlist BEFORE providing your summary. Then provide brief summary with no further tool calls.
2. If MORE WORK needed: Include tool calls immediately
3. If ERRORS found: Include fix tool calls immediately
Never say "Let me check/fix/debug..." without the accompanying tool call.
</continuation>`;

  const systemPrompt = getSystemPrompt() + continuationPrompt;

  // Helper to summarize write tool results
  const summarizeWriteResult = (tool: string, params: any, success: boolean, result?: any): string => {
    if (!success) return `Failed: ${tool}`;
    switch (tool) {
      case 'create_or_update_code': {
        const parts: string[] = [];
        if (params?.stores?.length) parts.push(`${params.stores.length} store(s)`);
        if (params?.customComponents?.length) parts.push(`${params.customComponents.length} component(s)`);
        if (params?.screens?.length) parts.push(`${params.screens.length} screen(s)`);
        return parts.length ? `Created/updated ${parts.join(', ')}` : 'Created/updated code';
      }
      case 'create_or_update_theme':
        return `Created/updated theme "${params?.name}"`;
      case 'delete_screen':
        return `Deleted screen "${params?.name}"`;
      case 'delete_data_store':
        return `Deleted store "${params?.name}"`;
      case 'delete_custom_component':
        return `Deleted component "${params?.name}"`;
      case 'delete_theme':
        return `Deleted theme`;
      case 'install_package':
        return `Installed package "${params?.name}"`;
      case 'remove_package':
        return `Removed package "${params?.name}"`;
      case 'create_snapshot':
        return `Created snapshot`;
      case 'revert_to_snapshot':
        return `Reverted to snapshot`;
      case 'set_theme_mode':
        return `Set theme mode to "${params?.mode}"`;
      case 'patch_store':
        return `Patched store "${params?.storeName}"`;
      case 'patch_components':
        return `Patched components in "${params?.screen}"`;
      case 'generate_image': {
        const path = result?.path || result?.filename;
        return path ? `Generated image: ${path}` : 'Generated image';
      }
      default:
        return `Executed ${tool}`;
    }
  };

  // Collect all tool_call messages with their results
  const toolCallMessages = chatMessages.filter((m) => m.get('type') === 'tool_call' && m.get('tool'));

  // Build result map from persisted tool results
  const toolResultsMap = new Map<string, any>();
  for (const tcm of toolCallMessages) {
    const tool = tcm.get('tool');
    if (tool && tool.status === 'executed' && tool.result) {
      const toolId = tool.id || tcm.id;
      let result = tool.result;
      if (typeof result === 'string') {
        try {
          result = JSON.parse(result);
        } catch {
          /* keep as string */
        }
      }
      toolResultsMap.set(toolId, result);
    }
  }

  // Add new results from current call
  for (const tr of toolResults || []) {
    toolResultsMap.set(tr.id, tr.success ? tr.result : { error: tr.error });
  }

  // Build Claude messages
  // Note: We no longer summarize superseded tool results - keeping original content
  // enables conversation caching (stable content = cache hits)
  const claudeMessages: Anthropic.Messages.MessageParam[] = [];
  let imageCount = 0;

  for (let i = 0; i < chatMessages.length; i++) {
    const m = chatMessages[i];
    const role = m.get('role');
    const content = m.get('content');
    const actions = m.get('actions');
    const msgType = m.get('type');

    // Skip individual tool_call messages
    if (msgType === 'tool_call') {
      continue;
    }

    if (role === 'user') {
      claudeMessages.push({ role: 'user', content });
    } else if (role === 'assistant') {
      if (actions && actions.length > 0) {
        // Assistant message with tool calls - build content blocks
        const contentBlocks: Anthropic.Messages.ContentBlockParam[] = [];
        
        if (content) {
          contentBlocks.push({ type: 'text', text: content });
        }

        // Add tool_use blocks
        for (const action of actions) {
          contentBlocks.push({
            type: 'tool_use',
            id: action.id,
            name: action.tool,
            input: action.params,
          });
        }

        claudeMessages.push({ role: 'assistant', content: contentBlocks });

        const isCurrentBatch = m.id === lastAssistantWithActions.id;

        // Build tool_result messages
        const toolResultBlocks: Anthropic.Messages.ToolResultBlockParam[] = [];

        for (const action of actions) {
          const isReadTool = READ_TOOLS.includes(action.tool);
          const isUITool = UI_TOOLS.includes(action.tool);

          let resultContent: Anthropic.Messages.ToolResultBlockParam['content'];

          if (isCurrentBatch) {
            // CURRENT BATCH: Always include full results
            const tr = (toolResults || []).find((r: any) => r.id === action.id);
            if (tr) {
              // Debug: Log screenshot detection
              if (action.tool === 'take_screenshot') {
                console.log(`[BUILDER] Screenshot tool result:`, {
                  hasResult: !!tr.result,
                  hasBase64: !!tr.result?.base64,
                  base64Length: tr.result?.base64?.length || 0,
                  resultKeys: tr.result ? Object.keys(tr.result) : [],
                });
              }
              
              // Handle screenshots with native image support in tool_result
              if (action.tool === 'take_screenshot' && tr.success && tr.result?.base64) {
                const screenshotData = tr.result;
                imageCount++;

                // Process screenshot - resize if needed while keeping original dimensions
                const processed = await processImage({
                  base64: screenshotData.base64,
                  type: 'image/png',
                  width: screenshotData.width,
                  height: screenshotData.height,
                });

                // Native tool_result with image - includes original device dimensions
                resultContent = [
                  {
                    type: 'text',
                    text: JSON.stringify({
                      success: true,
                      message: screenshotData.message || 'Screenshot captured',
                      screenName: screenshotData.screenName,
                      deviceWidth: processed.originalWidth,
                      deviceHeight: processed.originalHeight,
                      resizedWidth: processed.resizedWidth,
                      resizedHeight: processed.resizedHeight,
                      wasResized: processed.wasResized,
                    }),
                  },
                  toClaudeImage(processed.base64, processed.mediaType),
                ];
              } else {
                resultContent = JSON.stringify(
                  tr.success
                    ? { success: true, result: tr.result || 'Action completed' }
                    : { error: tr.error || 'Action failed' }
                );
              }
            } else {
              resultContent = JSON.stringify({ success: true, result: 'Action completed' });
            }
          } else if (isReadTool) {
            // READ TOOLS: Always use original stored result (no summarization)
            // This keeps content stable for conversation caching
            const storedResult = toolResultsMap.get(action.id);
            if (storedResult) {
              resultContent = JSON.stringify({ success: true, result: storedResult });
            } else {
              resultContent = JSON.stringify({ success: true, result: 'Data retrieved' });
            }
          } else if (isUITool) {
            // UI TOOLS: Brief summary for old batches
            if (action.tool === 'take_screenshot') {
              resultContent = JSON.stringify({ success: true, summary: 'Screenshot captured' });
            } else if (action.tool === 'select_screen') {
              resultContent = JSON.stringify({
                success: true,
                summary: `Selected screen "${action.params?.screenName}"`,
              });
            } else if (action.tool === 'wait') {
              resultContent = JSON.stringify({
                success: true,
                summary: `Waited ${action.params?.seconds}s`,
              });
            } else {
              resultContent = JSON.stringify({ success: true, summary: 'UI action completed' });
            }
          } else {
            // WRITE TOOLS: Include brief summary
            const storedResult = toolResultsMap.get(action.id);
            const success = storedResult && !storedResult.error;
            resultContent = JSON.stringify({
              success,
              summary: summarizeWriteResult(action.tool, action.params, success, storedResult),
            });
          }

          toolResultBlocks.push({
            type: 'tool_result',
            tool_use_id: action.id,
            content: resultContent,
          });
        }

        // Add tool results as user message
        claudeMessages.push({ role: 'user', content: toolResultBlocks });
      } else {
        // Regular assistant text message
        const lastMsg = claudeMessages[claudeMessages.length - 1];
        if (lastMsg?.role === 'assistant' && typeof lastMsg.content === 'string') {
          // Merge consecutive assistant messages
          claudeMessages[claudeMessages.length - 1] = {
            role: 'assistant',
            content: lastMsg.content + '\n' + content,
          };
        } else if (lastMsg?.role !== 'user' || !Array.isArray(lastMsg.content)) {
          // Safe to add
          claudeMessages.push({ role: 'assistant', content });
        }
      }
    }
  }

  // Apply conversation caching (adds cache_control to messages at checkpoint positions)
  if (ORDO_BUILDER_CONFIG.caching.conversation) {
    applyConversationCaching(claudeMessages);
    logCacheCheckpoints(
      claudeMessages.length,
      ORDO_BUILDER_CONFIG.caching.systemPrompt,
      ORDO_BUILDER_CONFIG.caching.tools
    );
  }

  try {
    // === Context Analysis ===
    const startTime = Date.now();
    const totalChars = claudeMessages.reduce((sum, m) => {
      const contentLen =
        typeof m.content === 'string' ? m.content.length : JSON.stringify(m.content).length;
      return sum + contentLen;
    }, 0);

    console.log(`[BUILDER] ===== Context Analysis (Continue) =====`);
    console.log(`[BUILDER] Request to: ${userModel}`);
    console.log(`[BUILDER] --- Input Breakdown ---`);
    console.log(`[BUILDER]   System prompt: ${systemPrompt.length.toLocaleString()} chars`);
    console.log(`[BUILDER]   Messages: ${claudeMessages.length} total (${totalChars.toLocaleString()} chars)`);
    console.log(`[BUILDER]   Images in tool results: ${imageCount}`);

    // Get Claude client
    const claude = getClaudeClient();

    // Build tools
    const clientTools = addToolCaching(convertToolsToClaude(BUILDER_TOOLS).map((t) => ({ ...t })));
    const serverTools = getServerTools();
    const allTools = [...clientTools, ...serverTools];

    // Build request
    const requestParams: Anthropic.Messages.MessageCreateParams = {
      model: userModel,
      max_tokens: ORDO_BUILDER_CONFIG.maxTokens,
      tools: allTools as Anthropic.Messages.Tool[],
      messages: claudeMessages,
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
        console.log(`[BUILDER] Continue - Tool ${tc.name} args types:`, {
          stores: typeof tc.arguments.stores,
          storesIsArray: Array.isArray(tc.arguments.stores),
          screens: typeof tc.arguments.screens,
          screensIsArray: Array.isArray(tc.arguments.screens),
        });
        if (typeof tc.arguments.stores === 'string') {
          console.log(`[BUILDER] Continue - WARNING: stores is a string (first 200 chars):`, tc.arguments.stores.substring(0, 200));
        }
      }
    }

    const newActions = toolCalls.map((tc) => ({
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
      `[BUILDER] Continue: ${apiUsage.input_tokens}p + ${apiUsage.output_tokens}c = ${apiUsage.input_tokens + apiUsage.output_tokens}t | Cost: $${costs.cost.toFixed(4)} | Cache: ${cacheRead > 0 ? `read ${cacheRead}` : cacheWrite > 0 ? `write ${cacheWrite}` : 'none'}`
    );

    // Log response
    const finishReason = response.stop_reason;
    if (newActions.length > 0) {
      console.log(`[BUILDER] ${newActions.length} more tool calls: ${newActions.map((a) => a.tool).join(', ')}`);
    } else {
      console.log(`[BUILDER] Complete`);
    }

    if (thinkingBlocks.length > 0) {
      console.log(`[BUILDER] Thinking: ${thinkingBlocks.length} blocks`);
    }

    // === Save Usage to Database ===
    try {
      const systemPromptTokens = countTextTokens(systemPrompt);
      const conversationContent = claudeMessages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => (typeof m.content === 'string' ? m.content : JSON.stringify(m.content)))
        .join('\n');
      const conversationTokens = countTextTokens(conversationContent);

      const toolDefinitionsStr = JSON.stringify(allTools);
      const toolDefinitionsChars = toolDefinitionsStr.length;
      const toolDefinitionsTokens = countTextTokens(toolDefinitionsStr);

      // Count tool result messages
      const toolResultMessages = claudeMessages.filter(
        (m) => m.role === 'user' && Array.isArray(m.content) && m.content[0]?.type === 'tool_result'
      );
      const toolResultsChars = toolResultMessages
        .map((m) => JSON.stringify(m.content))
        .join('\n').length;
      const toolResultsTokens = countTextTokens(toolResultsChars.toString());

      const AgentUsage = Parse.Object.extend('AgentUsage');
      const usageRecord = new AgentUsage();
      usageRecord.set('app', app);
      usageRecord.set('user', user);
      usageRecord.set('function', 'agentContinue');
      usageRecord.set('model', userModel);

      // System prompt breakdown
      usageRecord.set('systemPromptChars', systemPrompt.length);
      usageRecord.set('systemPromptTokensEst', systemPromptTokens);

      // Conversation breakdown
      usageRecord.set('conversationMessages', claudeMessages.length);
      usageRecord.set('conversationChars', totalChars);
      usageRecord.set('conversationTokensEst', conversationTokens);

      // Image breakdown (actual tokens included in input_tokens from API)
      usageRecord.set('imageCount', imageCount);

      // Tool definitions breakdown
      usageRecord.set('toolCount', allTools.length);
      usageRecord.set('toolDefinitionsChars', toolDefinitionsChars);
      usageRecord.set('toolDefinitionsTokensEst', toolDefinitionsTokens);

      // Tool results breakdown
      usageRecord.set('toolResultsCount', toolResultMessages.length);
      usageRecord.set('toolResultsChars', toolResultsChars);
      usageRecord.set('toolResultsTokensEst', toolResultsTokens);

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
      usageRecord.set('responseToolCalls', newActions.length);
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

    // Save continuation message
    let savedMessage: any = null;
    if (responseText || newActions.length > 0) {
      const ChatMessage = Parse.Object.extend('ChatMessage');
      const continueMsg = new ChatMessage();
      continueMsg.set('app', app);
      continueMsg.set('role', 'assistant');
      continueMsg.set('content', responseText || 'Continuing with more changes...');
      continueMsg.set(
        'toolCalls',
        newActions.length > 0
          ? newActions.map((a) => ({
              id: a.id,
              name: a.tool,
              input: a.params,
            }))
          : null
      );
      continueMsg.set('actions', newActions.length > 0 ? newActions : null);

      setAppACL(continueMsg, appId, user.id);
      await continueMsg.save(null, { useMasterKey: true });
      savedMessage = continueMsg;
    }

    // Increment usage
    usage.increment('textGenerationsUsed', 1);
    await usage.save(null, { useMasterKey: true });

    const shouldContinue = finishReason === 'tool_use' || newActions.length > 0;

    console.log(`[BUILDER] ========== Continue Complete ==========\n`);

    return {
      success: true,
      message: responseText || (newActions.length > 0 ? 'Continuing...' : 'All done!'),
      actions: newActions.length > 0 ? newActions : null,
      assistantMessage: savedMessage
        ? {
            id: savedMessage.id,
            role: 'assistant',
            content: savedMessage.get('content'),
            actions: savedMessage.get('actions'),
            createdAt: savedMessage.createdAt,
          }
        : null,
      stopReason: finishReason,
      shouldContinue,
      model: userModel,
    };
  } catch (error: any) {
    console.error('[BUILDER] Continue error:', error.message || error);
    if (error.response) {
      console.error('[BUILDER] Error response status:', error.response.status);
      console.error(
        '[BUILDER] Error response data:',
        JSON.stringify(error.response.data || error.response.body, null, 2)
      );
    }
    if (error.error) {
      console.error('[BUILDER] Error details:', JSON.stringify(error.error, null, 2));
    }
    throw new Parse.Error(
      Parse.Error.INTERNAL_SERVER_ERROR,
      `Agent continue error: ${error.message || 'Unknown error'}`
    );
  }
});
