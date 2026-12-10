/**
 * Run build check on deployed app
 */

/// <reference path="../../../types.d.ts" />

import { getAppForEditor } from "../../../utils/roleHelper";

Parse.Cloud.define('agentBuildCheck', async (request) => {
  const { appId } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }

  const app = await getAppForEditor(appId, request.user);

  const subdomain = app.get('subdomain');
  const baseDomain = app.get('baseDomain');
  const deploymentStatus = app.get('deploymentStatus');
  const editorApiKey = app.get('editorApiKey');

  if (!subdomain || !baseDomain || deploymentStatus !== 'deployed') {
    throw new Parse.Error(Parse.Error.OBJECT_NOT_FOUND, 'App is not deployed yet');
  }

  const appUrl = `https://${subdomain}.${baseDomain}`;

  try {
    const { EditorApiService } = await import('../../../services/editorApiService');
    const editorApi = new EditorApiService();
    
    const result = await editorApi.buildCheck(appUrl, editorApiKey);

    return result;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, `Build check failed: ${message}`);
  }
});
