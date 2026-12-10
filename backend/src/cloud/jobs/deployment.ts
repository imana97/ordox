/**
 * Deployment Cloud Jobs
 * Handles async Dokku app deployment and deletion
 */

/// <reference path="../types.d.ts" />
import { DokkuService, DeploymentConfig, DOCKER_IMAGE_VERSION } from '../services/dokkuService';

/**
 * Cloud Job: deployApp
 * Deploys a new app to Dokku infrastructure
 * 
 * Usage: Parse.Cloud.startJob('deployApp', { appId: 'xyz123' })
 * 
 * Status updates are sent via:
 * 1. message() - Job status in _JobStatus class
 * 2. App.deploymentStatus - LiveQuery updates to frontend
 */
Parse.Cloud.job('deployApp', async (request) => {
  const { params, message } = request;
  const { appId } = params;

  if (!appId) {
    throw new Error('appId is required');
  }

  message('Starting deployment...');

  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });

  if (!app) {
    throw new Error(`App ${appId} not found`);
  }

  const subdomain = app.get('subdomain');
  const baseDomain = app.get('baseDomain');

  try {
    // Update status: deploying
    message(`Deploying ${subdomain}.${baseDomain}...`);
    app.set('deploymentStatus', 'deploying');
    await app.save(null, { useMasterKey: true });

    // Build deployment config
    const deployConfig: DeploymentConfig = {
      subdomain,
      baseDomain,
      parseAppId: app.get('parseAppId'),
      parseMasterKey: app.get('parseMasterKey'),
      parseJsKey: app.get('parseJsKey'),
      parseServerUrl: app.get('parseServerUrl'),
      parseDashboardAppName: app.get('parseDashboardAppName'),
      parseDashboardUser: app.get('parseDashboardUser'),
      parseDashboardPass: app.get('parseDashboardPass'),
      cookieSessionSecret: app.get('cookieSessionSecret'),
      editorApiKey: app.get('editorApiKey'),
    };

    // Step 1: Creating Dokku app
    message('Step 1/12: Creating Dokku app...');
    
    // Deploy to Dokku (this is the long-running operation)
    await DokkuService.deployApp(deployConfig);

    // Update status: deployed
    message('Deployment successful!');
    app.set('deploymentStatus', 'deployed');
    app.set('dockerImageVersion', DOCKER_IMAGE_VERSION);
    app.unset('deploymentError');
    await app.save(null, { useMasterKey: true });

    console.log(`✓ App ${appId} (${subdomain}.${baseDomain}) deployed successfully with image v${DOCKER_IMAGE_VERSION}`);

    return {
      success: true,
      appUrl: `https://${subdomain}.${baseDomain}`,
    };

  } catch (error: any) {
    const errorMessage = error.message || 'Unknown deployment error';
    console.error(`✗ Deployment failed for ${appId}:`, errorMessage);

    // Update status: failed
    message(`Deployment failed: ${errorMessage}`);
    app.set('deploymentStatus', 'failed');
    app.set('deploymentError', errorMessage);
    await app.save(null, { useMasterKey: true });

    throw error;
  }
});

/**
 * Cloud Job: deleteApp
 * Full app deletion:
 * 1. Delete Dokku infrastructure first
 * 2. Delete all related MongoDB objects (roles, screens, assets, etc.)
 * 3. Delete the app itself
 * 
 * Usage: Parse.Cloud.startJob('deleteApp', { appId: 'xyz123' })
 * 
 * The app's deploymentStatus should already be "deleting" (set by requestAppDeletion)
 */
Parse.Cloud.job('deleteApp', async (request) => {
  const { params, message } = request;
  const { appId } = params;

  if (!appId) {
    throw new Error('appId is required');
  }

  message('Starting app deletion...');

  // Get the app
  const appQuery = new Parse.Query('App');
  let app;
  try {
    app = await appQuery.get(appId, { useMasterKey: true });
  } catch {
    message('App not found, may already be deleted');
    return { success: true, message: 'App already deleted' };
  }

  const subdomain = app.get('subdomain');
  const appName = app.get('name');

  try {
    // Step 1: Delete Dokku infrastructure
    if (subdomain && app.get('baseDomain')) {
      message(`Step 1/3: Deleting Dokku app (${subdomain})...`);
      try {
        await DokkuService.rollbackApp(subdomain);
        console.log(`✓ Dokku app ${subdomain} deleted`);
      } catch (dokkuError: any) {
        // Log but continue - Dokku might not exist or already deleted
        console.error(`Dokku deletion error (continuing): ${dokkuError.message}`);
        message(`Dokku cleanup: ${dokkuError.message} (continuing...)`);
      }
    } else {
      message('Step 1/3: No subdomain, skipping Dokku deletion');
    }

    // Step 2: Delete all related MongoDB objects
    message('Step 2/3: Cleaning up database...');
    
    // Delete roles
    const writeRoleName = `w-app-${appId}`;
    const readRoleName = `r-app-${appId}`;
    
    try {
      const writeRoleQuery = new Parse.Query('_Role');
      writeRoleQuery.equalTo('name', writeRoleName);
      const writeRole = await writeRoleQuery.first({ useMasterKey: true });
      if (writeRole) {
        await writeRole.destroy({ useMasterKey: true });
      }
    } catch { /* ignore */ }
    
    try {
      const readRoleQuery = new Parse.Query('_Role');
      readRoleQuery.equalTo('name', readRoleName);
      const readRole = await readRoleQuery.first({ useMasterKey: true });
      if (readRole) {
        await readRole.destroy({ useMasterKey: true });
      }
    } catch { /* ignore */ }
    
    // Delete permissions
    try {
      const permissionsQuery = app.relation('permissions').query();
      const permissions = await permissionsQuery.find({ useMasterKey: true });
      if (permissions.length > 0) {
        await Parse.Object.destroyAll(permissions, { useMasterKey: true });
      }
    } catch { /* ignore */ }
    
    // Delete screens
    try {
      const screensQuery = app.relation('screens').query();
      const screens = await screensQuery.find({ useMasterKey: true });
      if (screens.length > 0) {
        await Parse.Object.destroyAll(screens, { useMasterKey: true });
      }
    } catch { /* ignore */ }
    
    // Delete assets
    try {
      const assetsQuery = app.relation('assets').query();
      const assets = await assetsQuery.find({ useMasterKey: true });
      if (assets.length > 0) {
        await Parse.Object.destroyAll(assets, { useMasterKey: true });
      }
    } catch { /* ignore */ }
    
    // Delete themes
    try {
      const themesQuery = app.relation('themes').query();
      const themes = await themesQuery.find({ useMasterKey: true });
      if (themes.length > 0) {
        await Parse.Object.destroyAll(themes, { useMasterKey: true });
      }
    } catch { /* ignore */ }
    
    // Delete data stores
    try {
      const dataStoresQuery = app.relation('dataStores').query();
      const dataStores = await dataStoresQuery.find({ useMasterKey: true });
      if (dataStores.length > 0) {
        await Parse.Object.destroyAll(dataStores, { useMasterKey: true });
      }
    } catch { /* ignore */ }
    
    // Delete chat messages
    try {
      const chatQuery = new Parse.Query('ChatMessage');
      chatQuery.equalTo('app', app);
      const chatMessages = await chatQuery.find({ useMasterKey: true });
      if (chatMessages.length > 0) {
        await Parse.Object.destroyAll(chatMessages, { useMasterKey: true });
      }
    } catch { /* ignore */ }
    
    // Delete histories
    try {
      const historiesQuery = app.relation('histories').query();
      const histories = await historiesQuery.find({ useMasterKey: true });
      if (histories.length > 0) {
        await Parse.Object.destroyAll(histories, { useMasterKey: true });
      }
    } catch { /* ignore */ }
    
    // Delete logs
    try {
      const logsQuery = app.relation('logs').query();
      const logs = await logsQuery.find({ useMasterKey: true });
      if (logs.length > 0) {
        await Parse.Object.destroyAll(logs, { useMasterKey: true });
      }
    } catch { /* ignore */ }
    
    // Delete custom components
    try {
      const componentsQuery = app.relation('customComponents').query();
      const components = await componentsQuery.find({ useMasterKey: true });
      if (components.length > 0) {
        await Parse.Object.destroyAll(components, { useMasterKey: true });
      }
    } catch { /* ignore */ }
    
    // Legacy coupons can be reused after deletion. Operator-issued coupons are single-use.
    try {
      const couponQuery = new Parse.Query('Coupon');
      couponQuery.equalTo('usedForApp', app.toPointer());
      const coupon = await couponQuery.first({ useMasterKey: true });
      
      if (coupon) {
        if (!coupon.get('issuedTo')) {
          coupon.unset('usedBy');
          coupon.unset('usedAt');
        }
        coupon.unset('usedForApp');
        await coupon.save(null, { useMasterKey: true });
      }
    } catch (couponError: any) {
      console.error(`Coupon cleanup error (continuing): ${couponError.message}`);
    }

    // Step 3: Delete the app itself
    message('Step 3/3: Deleting app record...');
    await app.destroy({ useMasterKey: true });

    message('Deletion complete!');
    console.log(`✓ App ${appName} (${subdomain}) fully deleted`);

    return { success: true };

  } catch (error: any) {
    const errorMessage = error.message || 'Unknown deletion error';
    console.error(`✗ Deletion failed for ${appId}:`, errorMessage);
    message(`Deletion failed: ${errorMessage}`);
    
    // Try to update app status to failed
    try {
      app.set('deploymentStatus', 'failed');
      app.set('deploymentError', `Deletion failed: ${errorMessage}`);
      await app.save(null, { useMasterKey: true });
    } catch { /* app might be partially deleted */ }
    
    throw error;
  }
});

/**
 * Cloud Job: redeployApp
 * Redeploys an existing app (useful after config changes)
 */
Parse.Cloud.job('redeployApp', async (request) => {
  const { params, message } = request;
  const { appId } = params;

  if (!appId) {
    throw new Error('appId is required');
  }

  message('Starting redeployment...');

  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });

  if (!app) {
    throw new Error(`App ${appId} not found`);
  }

  const subdomain = app.get('subdomain');

  try {
    // Step 1: Rollback existing
    message('Step 1/2: Removing existing deployment...');
    app.set('deploymentStatus', 'redeploying');
    await app.save(null, { useMasterKey: true });

    await DokkuService.rollbackApp(subdomain);

    // Step 2: Deploy fresh
    message('Step 2/2: Deploying fresh...');
    
    const deployConfig: DeploymentConfig = {
      subdomain,
      baseDomain: app.get('baseDomain'),
      parseAppId: app.get('parseAppId'),
      parseMasterKey: app.get('parseMasterKey'),
      parseJsKey: app.get('parseJsKey'),
      parseServerUrl: app.get('parseServerUrl'),
      parseDashboardAppName: app.get('parseDashboardAppName'),
      parseDashboardUser: app.get('parseDashboardUser'),
      parseDashboardPass: app.get('parseDashboardPass'),
      cookieSessionSecret: app.get('cookieSessionSecret'),
      editorApiKey: app.get('editorApiKey'),
    };

    await DokkuService.deployApp(deployConfig);

    message('Redeployment successful!');
    app.set('deploymentStatus', 'deployed');
    app.set('dockerImageVersion', DOCKER_IMAGE_VERSION);
    app.unset('deploymentError');
    await app.save(null, { useMasterKey: true });

    return { success: true };

  } catch (error: any) {
    const errorMessage = error.message || 'Unknown error';
    message(`Redeployment failed: ${errorMessage}`);
    app.set('deploymentStatus', 'failed');
    app.set('deploymentError', errorMessage);
    await app.save(null, { useMasterKey: true });
    throw error;
  }
});

