/**
 * Get available models for a given type
 */

/// <reference path="../../../types.d.ts" />

import { getModelsConfig } from '../../../services/openrouterService';

Parse.Cloud.define('getAvailableModels', async (request) => {
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  // Refetch user from database to get latest preferences (session might be stale)
  const freshUser = await new Parse.Query(Parse.User).get(user.id, { useMasterKey: true });

  const config = await getModelsConfig();
  
  // First model in each list is the default
  const defaultAgent = config.agent[0]?.id || config.defaults.agent;
  const defaultText = config.text[0]?.id || config.defaults.text;
  const defaultImage = config.image[0]?.id || config.defaults.image;
  
  return {
    agent: config.agent,
    text: config.text,
    image: config.image,
    defaults: {
      agent: defaultAgent,
      text: defaultText,
      image: defaultImage,
    },
    userPreferences: {
      agent: freshUser.get('preferredAgentModel') || defaultAgent,
      text: freshUser.get('preferredTextModel') || defaultText,
      image: freshUser.get('preferredImageModel') || defaultImage,
    },
  };
});

