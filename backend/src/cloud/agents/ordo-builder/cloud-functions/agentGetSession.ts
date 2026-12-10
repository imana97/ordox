/**
 * Get chat history for an app
 */

/// <reference path="../../../types.d.ts" />

Parse.Cloud.define('agentGetSession', async (request) => {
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

  // Check if user has access (owner or permission)
  const isOwner = app.get('owner').id === user.id;
  if (!isOwner) {
    const permQuery = new Parse.Query('AppPermission');
    permQuery.equalTo('app', app);
    permQuery.equalTo('userEmail', user.get('email'));
    const permission = await permQuery.first({ useMasterKey: true });
    if (!permission) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'No access to this app');
    }
  }

  // Get chat messages by app pointer
  const chatQuery = new Parse.Query('ChatMessage');
  chatQuery.equalTo('app', app);
  chatQuery.ascending('createdAt');
  chatQuery.limit(100);
  const messages = await chatQuery.find({ useMasterKey: true });

  return {
    messages: messages.map((m: any) => ({
      id: m.id,
      role: m.get('role'),
      content: m.get('content'),
      plan: m.get('plan'),
      actions: m.get('actions'),
      createdAt: m.createdAt,
    })),
  };
});

