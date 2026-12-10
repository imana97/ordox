/**
 * Get chat messages for an app
 */

/// <reference path="../../../types.d.ts" />

Parse.Cloud.define('getChatMessages', async (request) => {
  const { appId, limit = 100 } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }

  // Get app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });

  // Query chat messages - get newest first, then reverse for chronological order
  const messageQuery = new Parse.Query('ChatMessage');
  messageQuery.equalTo('app', app);
  messageQuery.descending('createdAt');
  messageQuery.limit(Math.min(limit, 100));

  const messages = await messageQuery.find({ useMasterKey: true });
  
  // Reverse to get chronological order (oldest first) for display
  const chronologicalMessages = messages.reverse();

  return {
    messages: chronologicalMessages.map((msg) => ({
      id: msg.id,
      role: msg.get('role'),
      content: msg.get('content'),
      type: msg.get('type') || 'text',
      tool: msg.get('tool'),
      toolCalls: msg.get('toolCalls'),
      plan: msg.get('plan'),
      actions: msg.get('actions'),
      createdAt: msg.get('createdAt'),
    })),
    hasMore: messages.length === Math.min(limit, 100),
  };
});

