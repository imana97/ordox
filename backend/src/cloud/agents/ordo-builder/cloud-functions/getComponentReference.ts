/**
 * Get component reference documentation for specified component types
 * Returns prop documentation for React Native Paper components
 */

/// <reference path="../../../types.d.ts" />

import { componentReference } from '../utils';

Parse.Cloud.define('getComponentReference', async (request) => {
  const { components } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!components || !Array.isArray(components) || components.length === 0) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Components array is required');
  }

  const result: Record<string, any> = {};

  for (const componentType of components) {
    if (componentReference[componentType]) {
      result[componentType] = componentReference[componentType];
    } else {
      result[componentType] = { error: `Component "${componentType}" not found in reference` };
    }
  }

  return result;
});

