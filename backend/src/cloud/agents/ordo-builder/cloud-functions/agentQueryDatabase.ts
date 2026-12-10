/**
 * Query data from deployed app's Parse database
 */

/// <reference path="../../../types.d.ts" />

import { getAppForEditor } from "../../../utils/roleHelper";

import axios from 'axios';

Parse.Cloud.define('agentQueryDatabase', async (request) => {
  const { appId, className, where, limit = 10, skip, order, keys, include } = request.params;

  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }

  if (!className) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'className is required');
  }

  // Validate className format (prevent injection)
  if (!/^[A-Z][a-zA-Z0-9]*$/.test(className)) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Invalid className format. Must be PascalCase.');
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
    // Build query params
    const params: Record<string, string> = {};
    
    if (where) {
      params.where = JSON.stringify(where);
    }
    
    // Enforce limits
    const maxLimit = Math.min(limit, 100);
    params.limit = String(maxLimit);
    
    if (skip) {
      params.skip = String(skip);
    }
    
    if (order) {
      params.order = order;
    }
    
    if (keys) {
      params.keys = keys;
    }
    
    if (include) {
      params.include = include;
    }
    
    // Also get count
    params.count = '1';

    // Query Parse Server classes endpoint
    const response = await axios.get(`${parseApiUrl}/classes/${className}`, {
      headers: {
        'X-Parse-Application-Id': parseAppId,
        'X-Parse-Master-Key': parseMasterKey,
      },
      params,
      timeout: 15000,
    });

    const results = response.data.results || [];
    const count = response.data.count;

    // Clean up results (remove ACL and internal fields for cleaner output)
    const cleanResults = results.map((obj: any) => {
      const { ACL, ...rest } = obj;
      return rest;
    });

    return {
      success: true,
      className,
      results: cleanResults,
      count,
      returned: cleanResults.length,
      query: {
        where: where || null,
        limit: maxLimit,
        skip: skip || 0,
        order: order || null,
      },
    };
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const message = error.response?.data?.error || error.message;
      
      if (status === 101 || message?.includes('does not exist')) {
        return {
          success: true,
          className,
          results: [],
          count: 0,
          returned: 0,
          message: `Class "${className}" does not exist or has no data`,
        };
      }
      
      throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, `Query failed (${status}): ${message}`);
    }
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, `Query failed: ${message}`);
  }
});
