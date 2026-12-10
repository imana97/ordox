/**
 * Get Dokku logs for an app
 */

/// <reference path="../../../types.d.ts" />

import { getAppForEditor } from "../../../utils/roleHelper";

Parse.Cloud.define('agentGetDokkuLogs', async (request) => {
  const { appId, lines = 100 } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }

  const maxLines = Math.min(lines, 500);

  const app = await getAppForEditor(appId, request.user);

  const subdomain = app.get('subdomain');
  const deploymentStatus = app.get('deploymentStatus');

  if (!subdomain || deploymentStatus !== 'deployed') {
    throw new Parse.Error(Parse.Error.OBJECT_NOT_FOUND, 'App is not deployed yet');
  }

  try {
    const { DokkuService } = await import('../../../services/dokkuService');
    const logs = await DokkuService.getAppLogs(subdomain, maxLines);

    return {
      logs,
      subdomain,
      lines: maxLines,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, `Failed to fetch logs: ${message}`);
  }
});
