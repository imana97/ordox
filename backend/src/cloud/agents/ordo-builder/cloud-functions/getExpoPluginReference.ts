/**
 * Get Expo plugin reference documentation for specified packages
 * Returns usage documentation for Expo SDK plugins
 */

/// <reference path="../../../types.d.ts" />

import { expoPluginReference } from '../utils';

Parse.Cloud.define('getExpoPluginReference', async (request) => {
  const { plugins } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!plugins || !Array.isArray(plugins) || plugins.length === 0) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Plugins array is required');
  }

  const result: Record<string, any> = {};

  for (const pluginName of plugins) {
    if (expoPluginReference[pluginName]) {
      result[pluginName] = expoPluginReference[pluginName];
    } else {
      // Try to find by partial match (e.g., "camera" -> "expo-camera")
      const matchingKey = Object.keys(expoPluginReference).find(
        key => key.toLowerCase().includes(pluginName.toLowerCase()) ||
               pluginName.toLowerCase().includes(key.replace('expo-', '').toLowerCase())
      );
      if (matchingKey) {
        result[pluginName] = expoPluginReference[matchingKey];
      } else {
        result[pluginName] = { error: `Plugin "${pluginName}" not found in reference. Available plugins: ${Object.keys(expoPluginReference).slice(0, 10).join(', ')}...` };
      }
    }
  }

  return result;
});

