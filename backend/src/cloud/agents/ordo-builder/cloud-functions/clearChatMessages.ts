/**
 * Clear chat messages for an app
 */

/// <reference path="../../../types.d.ts" />

Parse.Cloud.define('clearChatMessages', async (request) => {
  const { appId } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }

  // Get app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });

  // Delete ALL chat messages (loop to handle large amounts)
  let totalDeleted = 0;
  let hasMore = true;
  
  while (hasMore) {
    const messageQuery = new Parse.Query('ChatMessage');
    messageQuery.equalTo('app', app);
    messageQuery.limit(1000);
    const messages = await messageQuery.find({ useMasterKey: true });
    
    if (messages.length === 0) {
      hasMore = false;
    } else {
      await Parse.Object.destroyAll(messages, { useMasterKey: true });
      totalDeleted += messages.length;
      hasMore = messages.length === 1000;
    }
  }

  console.log(`[BUILDER] Chat cleared for app ${appId} (${totalDeleted} messages deleted)`);

  return {
    deleted: totalDeleted,
  };
});

