/**
 * Save a chat message to the database
 */

/// <reference path="../../../types.d.ts" />

Parse.Cloud.define('saveChatMessage', async (request) => {
  const { appId, message } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }

  if (!message || !message.role) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Message with role is required');
  }

  // Get app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });

  // Create chat message
  const ChatMessage = Parse.Object.extend('ChatMessage');
  const chatMessage = new ChatMessage();

  chatMessage.set('app', app);
  chatMessage.set('role', message.role);
  chatMessage.set('content', message.content || '');
  chatMessage.set('type', message.type || 'text');

  if (message.tool) {
    chatMessage.set('tool', message.tool);
  }

  if (message.toolCalls) {
    chatMessage.set('toolCalls', message.toolCalls);
  }

  if (message.plan) {
    chatMessage.set('plan', message.plan);
  }

  if (message.actions) {
    chatMessage.set('actions', message.actions);
  }

  await chatMessage.save(null, { useMasterKey: true });

  // Log based on message type
  if (message.type === 'tool_call' && message.tool) {
    console.log(`[BUILDER] Tool call saved: ${message.tool.name} (status: ${message.tool.status})`);
  }

  return {
    id: chatMessage.id,
    role: chatMessage.get('role'),
    content: chatMessage.get('content'),
    type: chatMessage.get('type'),
    tool: chatMessage.get('tool'),
    createdAt: chatMessage.get('createdAt'),
  };
});

