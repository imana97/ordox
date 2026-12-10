/**
 * AgentUsage Cloud Hooks
 * Updates AgentUsageAggregate records when usage is recorded
 */

/// <reference path="../types.d.ts" />

/**
 * afterSave: AgentUsage
 * - Increment app-level aggregate
 * - Increment user-level aggregate
 */
Parse.Cloud.afterSave('AgentUsage', async (request) => {
  // Only process new records (not updates)
  if (request.original) return;

  const usage = request.object;
  const app = usage.get('app');
  const user = usage.get('user');

  if (!app || !user) {
    console.error('[AgentUsage Hook] Missing app or user pointer');
    return;
  }

  const func = usage.get('function') || '';
  const isChatRequest = func === 'agentChat';

  // Values to increment
  const increments = {
    totalRequests: 1,
    chatRequests: isChatRequest ? 1 : 0,
    continueRequests: isChatRequest ? 0 : 1,
    totalCost: usage.get('cost') || 0,
    totalTokens: usage.get('totalTokens') || 0,
    totalPromptTokens: usage.get('promptTokens') || 0,
    totalCompletionTokens: usage.get('completionTokens') || 0,
    totalCacheRead: usage.get('cacheReadTokens') || 0,
    totalCacheWrite: usage.get('cacheWriteTokens') || 0,
    totalDurationMs: usage.get('durationMs') || 0,
    totalToolCalls: usage.get('responseToolCalls') || 0,
    totalSystemPromptTokensEst: usage.get('systemPromptTokensEst') || 0,
    totalConversationTokensEst: usage.get('conversationTokensEst') || 0,
    totalImageTokensEst: usage.get('imageTokensEst') || 0,
    totalToolDefinitionsTokensEst: usage.get('toolDefinitionsTokensEst') || 0,
    totalToolResultsTokensEst: usage.get('toolResultsTokensEst') || 0,
    // Claude API specific
    totalCacheWrite5m: usage.get('cacheWrite5mTokens') || 0,
    totalCacheWrite1h: usage.get('cacheWrite1hTokens') || 0,
    totalWebSearchRequests: usage.get('webSearchRequests') || 0,
    totalCacheSavings: usage.get('cacheSavings') || 0,
  };

  try {
    // Update app-level aggregate
    await upsertAggregate(user, app, 'app', increments);

    // Update user-level aggregate (no app)
    await upsertAggregate(user, null, 'user', increments);
  } catch (error) {
    console.error('[AgentUsage Hook] Error updating aggregates:', error);
  }
});

/**
 * Upsert an aggregate record with atomic increments
 */
async function upsertAggregate(
  user: any,
  app: any | null,
  scope: 'app' | 'user',
  increments: Record<string, number>
): Promise<void> {
  const AgentUsageAggregate = Parse.Object.extend('AgentUsageAggregate');

  // Find existing aggregate
  const query = new Parse.Query('AgentUsageAggregate');
  query.equalTo('user', user);
  query.equalTo('scope', scope);
  if (scope === 'app' && app) {
    query.equalTo('app', app);
  } else if (scope === 'user') {
    query.doesNotExist('app');
  }

  let aggregate = await query.first({ useMasterKey: true });

  if (!aggregate) {
    // Create new aggregate
    aggregate = new AgentUsageAggregate();
    aggregate.set('user', user);
    aggregate.set('scope', scope);
    if (scope === 'app' && app) {
      aggregate.set('app', app);
    }

    // Set initial values
    for (const [key, value] of Object.entries(increments)) {
      aggregate.set(key, value);
    }

    // Set ACL - user can read, only server can write
    const acl = new Parse.ACL();
    acl.setReadAccess(user.id, true);
    acl.setWriteAccess(user.id, false);
    aggregate.setACL(acl);

    await aggregate.save(null, { useMasterKey: true });
  } else {
    // Increment existing values
    for (const [key, value] of Object.entries(increments)) {
      if (value !== 0) {
        aggregate.increment(key, value);
      }
    }
    await aggregate.save(null, { useMasterKey: true });
  }
}

