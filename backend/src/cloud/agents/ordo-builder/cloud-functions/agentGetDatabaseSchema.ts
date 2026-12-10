/**
 * Get database schema from deployed app's Parse server
 */

/// <reference path="../../../types.d.ts" />

import { getAppForEditor } from "../../../utils/roleHelper";

import axios from 'axios';

Parse.Cloud.define('agentGetDatabaseSchema', async (request) => {
  const { appId } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }

  const app = await getAppForEditor(appId, request.user);

  const subdomain = app.get('subdomain');
  const baseDomain = app.get('baseDomain');
  const parseMasterKey = app.get('parseMasterKey');
  const parseAppId = app.get('parseAppId');
  const deploymentStatus = app.get('deploymentStatus');

  if (deploymentStatus !== 'deployed') {
    throw new Parse.Error(Parse.Error.OBJECT_NOT_FOUND, 'App is not deployed yet');
  }

  if (!subdomain || !baseDomain || !parseMasterKey || !parseAppId) {
    throw new Parse.Error(Parse.Error.OBJECT_NOT_FOUND, 'Parse credentials not configured');
  }

  // Construct the actual Parse API URL (deployed at /be/api)
  const parseApiUrl = `https://${subdomain}.${baseDomain}/be/api`;

  try {
    // Query Parse Server schema endpoint
    const response = await axios.get(`${parseApiUrl}/schemas`, {
      headers: {
        'X-Parse-Application-Id': parseAppId,
        'X-Parse-Master-Key': parseMasterKey,
      },
      timeout: 10000,
    });

    // Filter out internal Parse classes
    const internalClasses = ['_User', '_Role', '_Session', '_Installation', '_Product', '_PushStatus', '_JobStatus', '_JobSchedule', '_Hooks', '_GlobalConfig', '_Audience', '_Idempotency'];
    
    const classes = (response.data.results || [])
      .filter((schema: any) => !internalClasses.includes(schema.className))
      .map((schema: any) => {
        // Format fields with types
        const fields: Record<string, string> = {};
        for (const [fieldName, fieldDef] of Object.entries(schema.fields || {})) {
          const def = fieldDef as any;
          if (def.type === 'Pointer') {
            fields[fieldName] = `Pointer<${def.targetClass}>`;
          } else if (def.type === 'Relation') {
            fields[fieldName] = `Relation<${def.targetClass}>`;
          } else if (def.type === 'Array') {
            fields[fieldName] = 'Array';
          } else {
            fields[fieldName] = def.type;
          }
        }
        
        return {
          className: schema.className,
          fields,
        };
      });

    return {
      success: true,
      classes,
      count: classes.length,
    };
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const message = error.response?.data?.error || error.message;
      throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, `Failed to fetch schema (${status}): ${message}`);
    }
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, `Failed to fetch schema: ${message}`);
  }
});
