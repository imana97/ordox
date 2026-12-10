/**
 * Editor API Proxy Cloud Functions
 * Proxies requests to deployed Dokku apps without exposing editorApiKey to frontend
 */

/// <reference path="../types.d.ts" />

import axios from 'axios';
import { getAppForEditor } from '../utils/roleHelper';

/**
 * Helper: Get app with editorApiKey and verify edit permission
 */
async function getAppForEditing(appId: string, user: any): Promise<{
  app: any;
  appUrl: string;
  editorApiKey: string;
}> {
  const app = await getAppForEditor(appId, user);

  const subdomain = app.get('subdomain');
  const baseDomain = app.get('baseDomain');
  const editorApiKey = app.get('editorApiKey');

  if (!subdomain || !baseDomain) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'App not deployed');
  }

  if (!editorApiKey) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Editor API key not configured');
  }

  const appUrl = `https://${subdomain}.${baseDomain}`;

  return { app, appUrl, editorApiKey };
}

// ============== File Operations ==============

/**
 * Create or update a file in the deployed app
 */
Parse.Cloud.define('editorCreateFile', async (request) => {
  const { appId, filePath, content } = request.params;

  if (!appId || !filePath || content === undefined) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId, filePath, and content are required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.post(
    `${appUrl}/be/editor/file`,
    { path: filePath, content },
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
    }
  );

  return response.data;
});

/**
 * Batch update multiple files
 */
Parse.Cloud.define('editorBatchUpdateFiles', async (request) => {
  const { appId, files } = request.params;

  if (!appId || !files || !Array.isArray(files)) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId and files array are required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.post(
    `${appUrl}/be/editor/files/batch`,
    { files },
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
    }
  );

  return response.data;
});

/**
 * Delete a file
 */
Parse.Cloud.define('editorDeleteFile', async (request) => {
  const { appId, filePath } = request.params;

  if (!appId || !filePath) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId and filePath are required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.delete(
    `${appUrl}/be/editor/file`,
    {
      data: { path: filePath },
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
    }
  );

  return response.data;
});

// ============== Asset Operations ==============

/**
 * List all assets
 */
Parse.Cloud.define('editorListAssets', async (request) => {
  const { appId } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.get(
    `${appUrl}/be/editor/assets`,
    {
      headers: {
        'x-api-key': editorApiKey,
      },
    }
  );

  return response.data;
});

/**
 * Get a specific asset
 */
Parse.Cloud.define('editorGetAsset', async (request) => {
  const { appId, filename } = request.params;

  if (!appId || !filename) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId and filename are required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.get(
    `${appUrl}/be/editor/asset`,
    {
      params: { filename },
      headers: {
        'x-api-key': editorApiKey,
      },
    }
  );

  return response.data;
});

/**
 * Upload an asset
 */
Parse.Cloud.define('editorUploadAsset', async (request) => {
  const { appId, filename, content } = request.params;

  if (!appId || !filename || !content) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId, filename, and content are required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.post(
    `${appUrl}/be/editor/asset`,
    { filename, content },
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
    }
  );

  return response.data;
});

/**
 * Delete an asset
 */
Parse.Cloud.define('editorDeleteAsset', async (request) => {
  const { appId, filename } = request.params;

  if (!appId || !filename) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId and filename are required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  await axios.delete(
    `${appUrl}/be/editor/asset`,
    {
      data: { filename },
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
    }
  );

  return { success: true };
});

// ============== Git Operations ==============

/**
 * Set git remote URL
 */
Parse.Cloud.define('editorSetGitRemote', async (request) => {
  const { appId, remoteUrl } = request.params;

  if (!appId || !remoteUrl) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId and remoteUrl are required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.post(
    `${appUrl}/be/editor/git/remote`,
    { url: remoteUrl },
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
    }
  );

  return response.data;
});

/**
 * Push to git remote
 */
Parse.Cloud.define('editorPushToRemote', async (request) => {
  const { appId, githubToken } = request.params;

  if (!appId || !githubToken) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId and githubToken are required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.post(
    `${appUrl}/be/editor/git/push`,
    { token: githubToken },
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
    }
  );

  return response.data;
});

// ============== Expo Operations ==============

/**
 * Start Expo server
 */
Parse.Cloud.define('editorExpoStart', async (request) => {
  const { appId } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  await axios.post(
    `${appUrl}/be/editor/expo/start`,
    {},
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
    }
  );

  return { success: true };
});

/**
 * Stop Expo server
 */
Parse.Cloud.define('editorExpoStop', async (request) => {
  const { appId } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  await axios.post(
    `${appUrl}/be/editor/expo/stop`,
    {},
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
    }
  );

  return { success: true };
});

/**
 * Restart Expo server
 */
Parse.Cloud.define('editorExpoRestart', async (request) => {
  const { appId } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  await axios.post(
    `${appUrl}/be/editor/expo/restart`,
    {},
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
    }
  );

  return { success: true };
});

/**
 * Get Expo server status
 */
Parse.Cloud.define('editorExpoStatus', async (request) => {
  const { appId } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.get(
    `${appUrl}/be/editor/expo/status`,
    {
      headers: {
        'x-api-key': editorApiKey,
      },
    }
  );

  return response.data;
});

// ============== Config Operations ==============

/**
 * Get app.json configuration
 */
Parse.Cloud.define('editorGetAppConfig', async (request) => {
  const { appId } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.get(
    `${appUrl}/be/editor/app-config`,
    {
      headers: {
        'x-api-key': editorApiKey,
      },
    }
  );

  return response.data;
});

/**
 * Update app.json configuration
 */
Parse.Cloud.define('editorUpdateAppConfig', async (request) => {
  const { appId, config } = request.params;

  if (!appId || !config) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId and config are required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  await axios.post(
    `${appUrl}/be/editor/app-config`,
    { config },
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
    }
  );

  return { success: true };
});

/**
 * Get installed packages
 */
Parse.Cloud.define('editorGetPackages', async (request) => {
  const { appId } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.get(
    `${appUrl}/be/editor/packages`,
    {
      headers: {
        'x-api-key': editorApiKey,
      },
    }
  );

  return response.data;
});

/**
 * Install a package
 */
Parse.Cloud.define('editorInstallPackage', async (request) => {
  const { appId, packageName, dev } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }

  if (!packageName) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'packageName is required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.post(
    `${appUrl}/be/editor/package/install`,
    { package: packageName, dev: !!dev },
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
    }
  );

  return response.data;
});

/**
 * Remove a package
 */
Parse.Cloud.define('editorRemovePackage', async (request) => {
  const { appId, packageName } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }

  if (!packageName) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'packageName is required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.delete(
    `${appUrl}/be/editor/package/remove`,
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
      data: { package: packageName },
    }
  );

  return response.data;
});

/**
 * Repair packages (fix corrupted node_modules)
 */
Parse.Cloud.define('editorRepairPackages', async (request) => {
  const { appId } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.post(
    `${appUrl}/be/editor/package/repair`,
    {},
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
      timeout: 180000, // 3 minute timeout for repair
    }
  );

  return response.data;
});

/**
 * Publish app (build production)
 */
Parse.Cloud.define('editorPublish', async (request) => {
  const { appId } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.post(
    `${appUrl}/be/editor/publish`,
    {},
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
    }
  );

  return response.data;
});

/**
 * Push to GitHub
 */
Parse.Cloud.define('pushToGitHub', async (request) => {
  const { appId } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }

  const { appUrl, editorApiKey, app } = await getAppForEditing(appId, request.user);

  // Get GitHub config from app
  const githubRepoUrl = app.get('githubRepoUrl');
  const githubToken = app.get('githubToken');

  if (!githubRepoUrl) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'GitHub repository URL not configured. Go to App Settings > GitHub to set it up.');
  }

  if (!githubToken) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'GitHub token not configured. Go to App Settings > GitHub to set it up.');
  }

  // First, ensure remote is set
  try {
    await axios.post(
      `${appUrl}/be/editor/git/remote`,
      { url: githubRepoUrl },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': editorApiKey,
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
        timeout: 60000,
      }
    );
  } catch (error: any) {
    // Ignore if remote already exists or other non-critical errors
    const errorMsg = error.response?.data?.error || error.message || '';
    if (!errorMsg.includes('already exists') && !errorMsg.includes('maxBuffer')) {
      throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, errorMsg || 'Failed to set remote');
    }
  }

  // Push to GitHub
  console.log(`[GitHub Push] Pushing to GitHub for app ${appId}, repo: ${githubRepoUrl}`);
  
  try {
    const response = await axios.post(
      `${appUrl}/be/editor/git/push`,
      { token: githubToken },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': editorApiKey,
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
        timeout: 120000, // 2 minute timeout for push
      }
    );

    console.log(`[GitHub Push] Success for app ${appId}:`, response.data);
    return response.data;
  } catch (error: any) {
    // Extract detailed error from response
    const statusCode = error.response?.status;
    const responseData = error.response?.data;
    const errorMessage = responseData?.error || error.message;
    const gitOutput = responseData?.output || '';
    
    console.error(`[GitHub Push] Failed for app ${appId}:`, {
      statusCode,
      errorMessage,
      gitOutput,
      responseData,
    });
    
    // Provide detailed error message
    let detailedError = `GitHub push failed: ${errorMessage}`;
    if (gitOutput) {
      detailedError += ` | Git output: ${gitOutput}`;
    }
    
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, detailedError);
  }
});

// ============== Component Validation ==============

/**
 * Validate a custom component by compiling a test file
 */
Parse.Cloud.define('editorValidateComponent', async (request) => {
  const { appId, componentPath } = request.params;

  if (!appId || !componentPath) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId and componentPath are required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.post(
    `${appUrl}/be/editor/validate-component`,
    { componentPath },
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
      timeout: 60000, // 1 minute timeout for TypeScript compilation
    }
  );

  return response.data;
});

// ============== Data Store Validation ==============

/**
 * Validate a data store by compiling and extracting type information
 */
Parse.Cloud.define('editorValidateDataStore', async (request) => {
  const { appId, storePath } = request.params;

  if (!appId || !storePath) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId and storePath are required');
  }

  const { appUrl, editorApiKey } = await getAppForEditing(appId, request.user);

  const response = await axios.post(
    `${appUrl}/be/editor/validate-datastore`,
    { storePath },
    {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': editorApiKey,
      },
      timeout: 60000, // 1 minute timeout for TypeScript compilation
    }
  );

  return response.data;
});

/**
 * Regenerate navigation wireframe for an app
 * Called when user wants to manually refresh the wireframe
 */
Parse.Cloud.define('regenerateWireframe', async (request) => {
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
  const app = await appQuery.get(appId, { sessionToken: user.getSessionToken() });

  if (!app) {
    throw new Parse.Error(Parse.Error.OBJECT_NOT_FOUND, 'App not found');
  }

  // Import and call the regeneration function
  const { regenerateWireframe } = await import('../services/navigationParserService');
  await regenerateWireframe(appId);

  // Fetch the updated wireframe
  const updatedApp = await appQuery.get(appId, { useMasterKey: true });
  const wireframe = updatedApp.get('wireframe');

  return {
    success: true,
    wireframe,
  };
});

