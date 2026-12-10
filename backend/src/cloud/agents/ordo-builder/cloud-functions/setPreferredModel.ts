/**
 * Update user's preferred model
 */

/// <reference path="../../../types.d.ts" />

import { getModelsConfig } from '../../../services/openrouterService';

Parse.Cloud.define('setPreferredModel', async (request) => {
  const { type, modelId } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!type || !modelId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Type and modelId are required');
  }

  const config = await getModelsConfig();
  const validTypes = ['agent', 'text', 'image'] as const;
  
  if (!validTypes.includes(type as any)) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Invalid type. Must be agent, text, or image');
  }

  const validModels = config[type as 'agent' | 'text' | 'image'].map((m) => m.id);
  if (!validModels.includes(modelId)) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, `Invalid model for type ${type}`);
  }

  const fieldName = `preferred${type.charAt(0).toUpperCase() + type.slice(1)}Model`;
  user.set(fieldName, modelId);
  await user.save(null, { useMasterKey: true });

  return { success: true, [fieldName]: modelId };
});

