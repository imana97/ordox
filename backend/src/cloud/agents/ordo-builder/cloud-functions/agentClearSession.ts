/**
 * Clear agent session and chat history
 */

/// <reference path="../../../types.d.ts" />

Parse.Cloud.define('agentClearSession', async (request) => {
  const { appId } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }

  // Check app access
  const appQuery = new Parse.Query('App');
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

  // Delete ALL chat messages by app pointer (loop to handle > 100 messages)
  let totalDeleted = 0;
  let hasMore = true;
  
  while (hasMore) {
    const chatQuery = new Parse.Query('ChatMessage');
    chatQuery.equalTo('app', app);
    chatQuery.limit(1000);
    const messages = await chatQuery.find({ useMasterKey: true });
    
    if (messages.length === 0) {
      hasMore = false;
    } else {
      await Parse.Object.destroyAll(messages, { useMasterKey: true });
      totalDeleted += messages.length;
      // If we got less than 1000, we're done
      hasMore = messages.length === 1000;
    }
  }

  console.log(`[BUILDER] Session cleared for app ${appId} (${totalDeleted} messages deleted)`);
  return { success: true, message: 'Chat cleared', deleted: totalDeleted };
});

