/**
 * Agent Get Navigation Map
 * Returns the app's navigation structure with fresh regeneration
 */

/// <reference path="../../../types.d.ts" />

import { buildWireframe } from '../../../services/navigationParserService';

interface NavigationMapResult {
  screens: Array<{
    name: string;
    route: string;
    params: string[];
    components: string[];
  }>;
  edges: Array<{
    from: string;
    to: string;
    trigger: string;
    component?: {
      type: string;
      label: string | null;
    };
    storeCall?: string;
  }>;
  startScreen: string | null;
  warnings: string[];
  generatedAt: string;
}

Parse.Cloud.define('agentGetNavigationMap', async (request): Promise<NavigationMapResult> => {
  const { appId } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }

  // Verify user has access to the app
  const appQuery = new Parse.Query('App');
  try {
    await appQuery.get(appId, { sessionToken: user.getSessionToken() });
  } catch {
    throw new Parse.Error(Parse.Error.OBJECT_NOT_FOUND, 'App not found or access denied');
  }

  // Build fresh wireframe
  const wireframe = await buildWireframe(appId);

  // Find the start screen (route "/")
  const startScreen = wireframe.screens.find(s => s.route === '/')?.name || 
                     (wireframe.screens.length > 0 ? wireframe.screens[0].name : null);

  // Transform edges to simpler format for agent
  const edges = wireframe.edges
    .filter(e => e.to !== '__BACK__') // Filter out goBack edges
    .map(e => ({
      from: e.from,
      to: e.to,
      trigger: e.trigger,
      component: e.component ? {
        type: e.component.type,
        label: e.component.label,
      } : undefined,
      storeCall: e.storeCall,
    }));

  // Transform screens to simpler format
  const screens = wireframe.screens.map(s => ({
    name: s.name,
    route: s.route,
    params: s.params,
    components: s.components,
  }));

  return {
    screens,
    edges,
    startScreen,
    warnings: wireframe.warnings,
    generatedAt: wireframe.generatedAt,
  };
});

