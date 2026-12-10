/**
 * Deployment Cloud Functions
 * Handles Dokku deployment status and management
 */

/// <reference path="../types.d.ts" />
import { DokkuService } from '../services/dokkuService';

/**
 * getDeploymentStatus - Check Dokku deployment status
 */
Parse.Cloud.define('getDeploymentStatus', async (request) => {
  const { appId } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }
  
  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  // Verify ownership or permission
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    // Check for permission
    const permQuery = new Parse.Query('AppPermission');
    permQuery.equalTo('app', app);
    permQuery.equalTo('userEmail', user.get('email'));
    permQuery.equalTo('grantedBy', owner);
    const permission = await permQuery.first({ useMasterKey: true });
    
    if (!permission) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'No access to this app');
    }
  }
  
  return {
    status: app.get('deploymentStatus'),
    error: app.get('deploymentError'),
    subdomain: app.get('subdomain'),
    baseDomain: app.get('baseDomain'),
    url: `https://${app.get('subdomain')}.${app.get('baseDomain')}`,
  };
});

/**
 * triggerDeployment - Trigger a new deployment
 */
Parse.Cloud.define('triggerDeployment', async (request) => {
  const { appId } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }
  
  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  // Verify ownership
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can trigger deployments');
  }
  
  // Check current status
  const currentStatus = app.get('deploymentStatus');
  if (currentStatus === 'deploying') {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Deployment already in progress');
  }
  const baseDomain = DokkuService.deploymentDomain();
  if (!baseDomain) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Dokku deployment is not configured');
  }
  
  // Local apps receive their deployment address when Dokku is first enabled.
  if (!app.get('baseDomain')) {
    app.set('baseDomain', baseDomain);
    app.set('parseServerUrl', `https://${app.get('subdomain')}.${baseDomain}/be/api`);
  }
  app.set('deploymentStatus', 'pending');
  app.unset('deploymentError');
  await app.save(null, { useMasterKey: true });
  
  try {
    await Parse.Cloud.startJob('deployApp', { appId });
  } catch {
    app.set('deploymentStatus', 'failed');
    app.set('deploymentError', 'Failed to start deployment job');
    await app.save(null, { useMasterKey: true });
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, 'Failed to start deployment job');
  }
  
  return {
    status: 'pending',
    message: 'Deployment started',
  };
});

/**
 * getAppLogs - Get logs for an app
 * @param since - Optional timestamp to filter logs from (for agent feedback)
 */
Parse.Cloud.define('getAppLogs', async (request) => {
  const { appId, limit = 100, since } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }
  
  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  // Verify ownership or permission
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    const permQuery = new Parse.Query('AppPermission');
    permQuery.equalTo('app', app);
    permQuery.equalTo('userEmail', user.get('email'));
    permQuery.equalTo('grantedBy', owner);
    const permission = await permQuery.first({ useMasterKey: true });
    
    if (!permission) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'No access to this app');
    }
  }
  
  // Get logs from relation
  const logsQuery = app.relation('logs').query();
  logsQuery.descending('timestamp');
  logsQuery.limit(limit);
  
  // Filter by timestamp if provided
  if (since) {
    logsQuery.greaterThan('timestamp', new Date(since));
  }
  
  const logs = await logsQuery.find({ useMasterKey: true });
  
  return {
    logs: logs.map(log => ({
      id: log.id,
      level: log.get('level'),
      args: log.get('args'),
      timestamp: log.get('timestamp'),
    })),
  };
});

/**
 * clearAppLogs - Clear all logs for an app
 */
Parse.Cloud.define('clearAppLogs', async (request) => {
  const { appId } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }
  
  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  // Verify ownership
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can clear logs');
  }
  
  // Delete ALL logs (loop to handle > 100 logs)
  let totalDeleted = 0;
  let hasMore = true;
  
  while (hasMore) {
    const logsQuery = app.relation('logs').query();
    logsQuery.limit(1000);
    const logs = await logsQuery.find({ useMasterKey: true });
    
    if (logs.length === 0) {
      hasMore = false;
    } else {
      await Parse.Object.destroyAll(logs, { useMasterKey: true });
      totalDeleted += logs.length;
      hasMore = logs.length === 1000;
    }
  }
  
  console.log(`[LOGS] Cleared ${totalDeleted} logs for app ${appId}`);
  
  return {
    success: true,
    deletedCount: totalDeleted,
  };
});

/**
 * addAppLog - Add a log entry
 * Supports two auth methods:
 * 1. Session auth (user is logged in) - for frontend
 * 2. API key auth (editorApiKey) - for deployed apps
 */
Parse.Cloud.define('addAppLog', async (request) => {
  const { appId, level, args, timestamp, editorApiKey } = request.params;
  const user = request.user;
  
  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }
  
  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  // Authenticate: either via user session or API key
  if (editorApiKey) {
    // API key auth (deployed apps)
    if (app.get('editorApiKey') !== editorApiKey) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Invalid API key');
    }
  } else if (user) {
    // Session auth (frontend) - check user has access to this app
    const owner = app.get('owner');
    if (owner.id !== user.id) {
      // Check if user has permission via roles
      const writeRoleName = `w-app-${appId}`;
      const roleQuery = new Parse.Query('_Role');
      roleQuery.equalTo('name', writeRoleName);
      const role = await roleQuery.first({ useMasterKey: true });
      
      if (!role) {
        throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Access denied');
      }
      
      const usersRelation = role.getUsers();
      const userInRole = await usersRelation.query().equalTo('objectId', user.id).first({ useMasterKey: true });
      
      if (!userInRole) {
        throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Access denied');
      }
    }
  } else {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Authentication required');
  }
  
  // Create log entry
  const AppLog = Parse.Object.extend('AppLog');
  const log = new AppLog();
  log.set('level', level || 'log');
  log.set('args', args || []);
  log.set('timestamp', timestamp ? new Date(timestamp) : new Date());
  
  // Set ACL - inherit from app owner with role access
  const owner = app.get('owner');
  const acl = new Parse.ACL(owner);
  acl.setRoleWriteAccess(`w-app-${appId}`, true);
  acl.setRoleReadAccess(`r-app-${appId}`, true);
  log.setACL(acl);
  
  await log.save(null, { useMasterKey: true });
  
  // Add to app's logs relation
  const logsRelation = app.relation('logs');
  logsRelation.add(log);
  await app.save(null, { useMasterKey: true });
  
  return { success: true };
});

/**
 * containerStart - Start a Dokku container
 */
Parse.Cloud.define('containerStart', async (request) => {
  const { appId } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }
  
  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  // Verify ownership
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can control containers');
  }
  
  const subdomain = app.get('subdomain');
  
  if (!subdomain) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'App has not been deployed yet');
  }
  
  try {
    // Start MongoDB first, then the app container
    console.log(`[CONTAINER] Starting MongoDB service for ${subdomain}`);
    await DokkuService.startMongoService(subdomain);
    
    console.log(`[CONTAINER] Starting container for ${subdomain}`);
    await DokkuService.startContainer(subdomain);
    
    // Update app status
    app.set('containerStatus', 'running');
    app.set('containerRunning', true);
    app.set('containerStartedAt', new Date());
    await app.save(null, { useMasterKey: true });
    
    console.log(`[CONTAINER] Successfully started MongoDB and container for ${subdomain}`);
    return { success: true, message: 'Container and MongoDB started' };
  } catch (error: any) {
    console.error(`[CONTAINER] Failed to start ${subdomain}:`, error.message);
    throw new Parse.Error(Parse.Error.SCRIPT_FAILED, error.message || 'Failed to start container');
  }
});

/**
 * containerStop - Stop a Dokku container
 */
Parse.Cloud.define('containerStop', async (request) => {
  const { appId } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }
  
  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  // Verify ownership
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can control containers');
  }
  
  const subdomain = app.get('subdomain');
  
  if (!subdomain) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'App has not been deployed yet');
  }
  
  try {
    // Stop the app container first, then MongoDB
    console.log(`[CONTAINER] Stopping container for ${subdomain}`);
    await DokkuService.stopContainer(subdomain);
    
    console.log(`[CONTAINER] Stopping MongoDB service for ${subdomain}`);
    await DokkuService.stopMongoService(subdomain);
    
    // Update app status
    app.set('containerStatus', 'stopped');
    app.set('containerRunning', false);
    app.set('containerStoppedAt', new Date());
    await app.save(null, { useMasterKey: true });
    
    console.log(`[CONTAINER] Successfully stopped container and MongoDB for ${subdomain}`);
    return { success: true, message: 'Container and MongoDB stopped' };
  } catch (error: any) {
    console.error(`[CONTAINER] Failed to stop ${subdomain}:`, error.message);
    throw new Parse.Error(Parse.Error.SCRIPT_FAILED, error.message || 'Failed to stop container');
  }
});

/**
 * containerRestart - Restart a Dokku container
 */
Parse.Cloud.define('containerRestart', async (request) => {
  const { appId } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }
  
  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  // Verify ownership
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can control containers');
  }
  
  const subdomain = app.get('subdomain');
  
  if (!subdomain) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'App has not been deployed yet');
  }
  
  try {
    await DokkuService.restartContainer(subdomain);
    
    // Update app status
    app.set('containerStatus', 'running');
    app.set('containerRunning', true);
    app.set('containerStartedAt', new Date());
    await app.save(null, { useMasterKey: true });
    
    console.log(`[CONTAINER] Restarted container for ${subdomain}`);
    return { success: true, message: 'Container restarted' };
  } catch (error: any) {
    console.error(`[CONTAINER] Failed to restart ${subdomain}:`, error.message);
    throw new Parse.Error(Parse.Error.SCRIPT_FAILED, error.message || 'Failed to restart container');
  }
});

/**
 * getContainerStatus - Get container running status
 */
Parse.Cloud.define('getContainerStatus', async (request) => {
  const { appId } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }
  
  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  // Verify ownership or permission
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    const permQuery = new Parse.Query('AppPermission');
    permQuery.equalTo('app', app);
    permQuery.equalTo('userEmail', user.get('email'));
    permQuery.equalTo('grantedBy', owner);
    const permission = await permQuery.first({ useMasterKey: true });
    
    if (!permission) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'No access to this app');
    }
  }
  
  const subdomain = app.get('subdomain');
  const deploymentStatus = app.get('deploymentStatus');
  
  // If not deployed, return not running
  if (!subdomain || deploymentStatus !== 'deployed') {
    return { running: false, deployed: false };
  }
  
  try {
    const running = await DokkuService.getContainerStatus(subdomain);
    
    // Sync stored status with actual status
    const storedStatus = app.get('containerStatus');
    const actualStatus = running ? 'running' : 'stopped';
    if (storedStatus !== actualStatus) {
      app.set('containerStatus', actualStatus);
      app.set('containerRunning', running);
      if (running) {
        app.set('containerStartedAt', new Date());
      } else {
        app.set('containerStoppedAt', new Date());
      }
      await app.save(null, { useMasterKey: true });
    }
    
    return { running, deployed: true };
  } catch (error: any) {
    console.error(`[CONTAINER] Failed to get status for ${subdomain}:`, error.message);
    return { running: false, deployed: true, error: error.message };
  }
});

