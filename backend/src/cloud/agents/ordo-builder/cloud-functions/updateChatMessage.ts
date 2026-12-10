/**
 * Update a chat message (for updating tool status/result)
 */

/// <reference path="../../../types.d.ts" />

Parse.Cloud.define('updateChatMessage', async (request) => {
  const { messageId, updates } = request.params;

  if (!messageId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Message ID is required');
  }

  if (!updates) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Updates are required');
  }

  // Get message
  const messageQuery = new Parse.Query('ChatMessage');
  const message = await messageQuery.get(messageId, { useMasterKey: true });

  // Update allowed fields
  if (updates.tool !== undefined) {
    message.set('tool', updates.tool);
    // Log tool status change
    const toolName = updates.tool.name || 'unknown';
    const toolStatus = updates.tool.status || 'unknown';
    if (toolStatus === 'approved') {
      console.log(`[BUILDER] Tool APPROVED by user: ${toolName}`);
    } else if (toolStatus === 'denied') {
      console.log(`[BUILDER] Tool DENIED by user: ${toolName}`);
    } else if (toolStatus === 'executed') {
      console.log(`[BUILDER] Tool executed successfully: ${toolName}`);
    } else if (toolStatus === 'failed') {
      console.log(`[BUILDER] Tool execution FAILED: ${toolName} - ${updates.tool.error || 'unknown error'}`);
    }
  }

  if (updates.content !== undefined) {
    message.set('content', updates.content);
  }

  if (updates.type !== undefined) {
    message.set('type', updates.type);
  }

  await message.save(null, { useMasterKey: true });

  return {
    id: message.id,
    role: message.get('role'),
    content: message.get('content'),
    type: message.get('type'),
    tool: message.get('tool'),
    createdAt: message.get('createdAt'),
    updatedAt: message.get('updatedAt'),
  };
});

