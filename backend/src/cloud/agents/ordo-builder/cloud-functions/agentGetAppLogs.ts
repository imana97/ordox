/**
 * Agent tool: Get app logs from Parse
 * Used by the agent to check runtime errors
 */

/// <reference path="../../../types.d.ts" />

import { getAppForEditor } from "../../../utils/roleHelper";

Parse.Cloud.define('agentGetAppLogs', async (request) => {
  const { appId, limit = 20 } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }

  const app = await getAppForEditor(appId, request.user);

  // Get logs from relation
  const logsQuery = app.relation('logs').query();
  logsQuery.descending('timestamp');
  logsQuery.limit(Math.min(limit, 100));

  const logs = await logsQuery.find({ useMasterKey: true });

  if (logs.length === 0) {
    return {
      logs: [],
      count: 0,
      message: 'No console logs found',
    };
  }

  const formattedLogs = logs.map((log) => ({
    level: log.get('level'),
    message: Array.isArray(log.get('args')) ? log.get('args').join(' ') : String(log.get('args')),
    timestamp: log.get('timestamp'),
  }));

  // Count errors and warnings
  const errorCount = logs.filter((l) => l.get('level') === 'error').length;
  const warnCount = logs.filter((l) => l.get('level') === 'warn').length;

  return {
    logs: formattedLogs,
    count: logs.length,
    errorCount,
    warnCount,
    message:
      errorCount > 0
        ? `Found ${errorCount} error(s) and ${warnCount} warning(s) in the last ${logs.length} logs`
        : logs.length > 0
          ? `Retrieved ${logs.length} log entries (${warnCount} warnings)`
          : 'No logs found',
  };
});
