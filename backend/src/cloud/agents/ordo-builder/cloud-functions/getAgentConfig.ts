/**
 * Get agent configuration for frontend
 */

/// <reference path="../../../types.d.ts" />

import agentConfig from '../../../../config/agent-config';

Parse.Cloud.define('getAgentConfig', async (request) => {
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  return {
    maxIterations: agentConfig.maxIterations,
    repetitiveLoopThreshold: agentConfig.repetitiveLoopThreshold,
    maxTokens: agentConfig.maxTokens,
    reasoningEffort: agentConfig.reasoningEffort,
  };
});

