/**
 * App Cloud Hooks
 * Handles app creation, limits, Dokku deployment, and role-based access control
 */

/// <reference path="../types.d.ts" />

import crypto from 'crypto';
import { DokkuService } from '../services/dokkuService';
import { claimCoupon } from '../utils/couponClaim';
import { getWriteRoleName, getReadRoleName } from '../utils/roleHelper';

const managedFields = [
  'ACL', 'owner', 'subdomain', 'baseDomain', 'parseAppId', 'parseMasterKey', 'parseJsKey',
  'parseServerUrl', 'parseDashboardAppName', 'parseDashboardUser', 'parseDashboardPass',
  'cookieSessionSecret', 'editorApiKey', 'deploymentStatus', 'deploymentError',
  'dockerImageVersion', 'containerStatus', 'containerRunning',
];

/**
 * Generate a random string
 */
function generateRandomString(length = 32): string {
  return crypto.randomBytes(length).toString('hex').slice(0, length);
}

/**
 * Generate a valid subdomain from app name (no suffix - uniqueness checked in beforeSave)
 */
function generateSubdomain(appName: string): string {
  return appName
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30);
}

/**
 * beforeSave: App
 * - Validate and allocate coupon for new apps
 * - Generate Dokku config for new apps
 * - Set owner (ACL will be set in afterSave after roles are created)
 */
Parse.Cloud.beforeSave('App', async (request: any) => {
  const app = request.object;
  const user = request.user;
  
  // Allow master key saves (from afterSave hook updating ACLs)
  if (request.master) {
    return;
  }
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in to create/update apps');
  }
  
  // SECURITY: Require verified email for all app operations
  const fullUser = await new Parse.Query(Parse.User).get(user.id, { useMasterKey: true });
  if (!fullUser.get('emailVerified')) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Email must be verified to create or modify apps');
  }

  if (request.original && managedFields.some(field => app.dirty(field))) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Deployment settings are managed by the server');
  }
  
  // For new apps
  if (!request.original) {
    // Validate and allocate coupon
    const couponCode = app.get('couponCode');
    
    if (!couponCode || typeof couponCode !== 'string') {
      throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Coupon code is required to create an app');
    }
    
    // Normalize code (uppercase, trim)
    const normalizedCode = couponCode.toUpperCase().trim();
    
    // Find the coupon
    const couponQuery = new Parse.Query('Coupon');
    couponQuery.equalTo('code', normalizedCode);
    const coupon = await couponQuery.first({ useMasterKey: true });
    
    const issuedTo = coupon?.get('issuedTo');
    if (!coupon || (issuedTo && issuedTo.id !== user.id)) {
      throw new Parse.Error(Parse.Error.OBJECT_NOT_FOUND, 'Invalid coupon code');
    }
    
    // Check if coupon is available (not used)
    if (coupon.get('usedBy') || coupon.get('usedForApp')) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'This coupon has already been used');
    }
    
    // Remove couponCode from app (don't store it)
    app.unset('couponCode');
    
    // Set owner
    app.set('owner', user);

    // Copy icon from plan if app is created from a plan
    const planPointer = app.get('plan');
    if (planPointer) {
      try {
        await planPointer.fetch({ useMasterKey: true });
        const appIconFile = planPointer.get('appIcon');
        
        if (appIconFile) {
          // appIcon is a Parse.File - we need to duplicate it so app and plan have separate files
          const iconUrl = appIconFile.url();
          
          // Download the file data
          const response = await fetch(iconUrl);
          const buffer = await response.arrayBuffer();
          const uint8Array = new Uint8Array(buffer);
          
          // Create a new Parse.File with the same data
          const fileName = `app-icon.png`;
          const newParseFile = new Parse.File(fileName, Array.from(uint8Array));
          await newParseFile.save({ useMasterKey: true });
          
          // Set the new file on the app
          app.set('icon', newParseFile);
        }
      } catch (error) {
        console.error('Failed to copy icon from plan:', error);
        // Continue app creation even if icon copy fails
      }
    }
    
    // Generate Dokku configuration
    const baseDomain = DokkuService.deploymentDomain();
    
    // Use user-provided subdomain or generate from name
    const appName = app.get('name');
    if (typeof appName !== 'string' || !appName.trim()) {
      throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App name is required');
    }
    let subdomain = app.get('subdomain');
    if (!subdomain) {
      subdomain = generateSubdomain(appName);
    }
    if (typeof subdomain !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(subdomain) || subdomain.length > 30) {
      throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Subdomain must be at most 30 lowercase letters, numbers, or internal hyphens');
    }
    
    // Check subdomain uniqueness
    const existingApp = await new Parse.Query('App')
      .equalTo('subdomain', subdomain)
      .first({ useMasterKey: true });
    
    if (existingApp) {
      throw new Parse.Error(
        Parse.Error.DUPLICATE_VALUE,
        `The subdomain "${subdomain}" is already taken. Please choose a different one.`
      );
    }
    
    app.set('subdomain', subdomain);
    if (baseDomain) {
      app.set('baseDomain', baseDomain);
      app.set('parseServerUrl', `https://${subdomain}.${baseDomain}/be/api`);
    } else {
      app.unset('baseDomain');
      app.unset('parseServerUrl');
    }
    app.set('parseAppId', `app-${generateRandomString(16)}`);
    app.set('parseMasterKey', generateRandomString(32));
    app.set('parseJsKey', generateRandomString(32));
    app.set('parseDashboardAppName', app.get('name'));
    app.set('parseDashboardUser', user.get('email') || user.get('username') || 'admin');
    app.set('parseDashboardPass', generateRandomString(16));
    app.set('cookieSessionSecret', generateRandomString(32));
    app.set('editorApiKey', generateRandomString(32));
    app.set('deploymentStatus', baseDomain ? 'pending' : 'local');
    
    // Set temporary ACL - will be updated in afterSave with roles
    const acl = new Parse.ACL(user);
    acl.setPublicReadAccess(false);
    acl.setPublicWriteAccess(false);
    app.setACL(acl);

    // Reserve only after validating the app, so validation failures leave the coupon usable.
    await claimCoupon(coupon.id, user);
    request.context = request.context || {};
    request.context.pendingCouponId = coupon.id;
  }
});

/**
 * afterSave: App
 * - Complete coupon allocation for new apps
 * - Create roles for new apps (w-app-<appId> and r-app-<appId>)
 * - Update app ACL with role-based permissions
 * - Trigger Dokku deployment job for new apps
 */
Parse.Cloud.afterSave('App', async (request) => {
  const app = request.object;
  const user = request.user;
  
  // For new apps, create roles and update ACL
  if (!request.original && user) {
    try {
      const appId = app.id;
      
      // Complete coupon allocation - set usedForApp now that we have the app ID
      const pendingCouponId = request.context?.pendingCouponId;
      if (pendingCouponId) {
        const couponQuery = new Parse.Query('Coupon');
        const coupon = await couponQuery.get(pendingCouponId, { useMasterKey: true });
        coupon.set('usedForApp', app.toPointer());
        await coupon.save(null, { useMasterKey: true });
      }
      
      const writeRoleName = getWriteRoleName(appId);
      const readRoleName = getReadRoleName(appId);
      
      // Create write role (w-app-<appId>)
      // Role ACL: public can read (to find role), only master key can write
      const writeRoleACL = new Parse.ACL();
      writeRoleACL.setPublicReadAccess(true);
      const writeRole = new Parse.Role(writeRoleName, writeRoleACL);
      writeRole.getUsers().add(user);
      await writeRole.save(null, { useMasterKey: true });
      
      // Create read role (r-app-<appId>)
      const readRoleACL = new Parse.ACL();
      readRoleACL.setPublicReadAccess(true);
      const readRole = new Parse.Role(readRoleName, readRoleACL);
      readRole.getUsers().add(user);
      await readRole.save(null, { useMasterKey: true });
      
      // Update app ACL with role-based permissions
      const acl = new Parse.ACL();
      acl.setReadAccess(user.id, true);
      acl.setWriteAccess(user.id, true);
      acl.setRoleWriteAccess(writeRoleName, true);
      acl.setRoleReadAccess(readRoleName, true);
      app.setACL(acl);
      await app.save(null, { useMasterKey: true });
      
      console.log(`New app created: ${app.get('name')} (${app.get('subdomain')}) with roles`);

      if (!app.get('baseDomain')) return;
      
      // Trigger Dokku deployment job (fire-and-forget)
      // The job will update app.deploymentStatus via LiveQuery
      try {
        await Parse.Cloud.startJob('deployApp', { appId });
        console.log(`Deployment job started for app ${appId}`);
      } catch (jobError) {
        console.error('Failed to start deployment job:', jobError);
        // Update status to failed if job couldn't start
        app.set('deploymentStatus', 'failed');
        app.set('deploymentError', 'Failed to start deployment job');
        await app.save(null, { useMasterKey: true });
      }
      
    } catch (error) {
      console.error('Error creating roles for app:', error);
    }
  }
});

/**
 * beforeDelete: App
 * Only allows deletion via master key (from the deleteApp job)
 * Users must use the requestAppDeletion Cloud Function
 */
Parse.Cloud.beforeDelete('App', async (request) => {
  // Only allow deletion via master key (from the job)
  if (!request.master) {
    throw new Parse.Error(
      Parse.Error.OPERATION_FORBIDDEN, 
      'Use the requestAppDeletion function to delete apps'
    );
  }
  
  // The job handles all cleanup before calling destroy with master key
  console.log(`App being deleted: ${request.object.get('name')}`);
});

/**
 * Cloud Function: requestAppDeletion
 * User-facing function to delete an app
 * Sets status to "deleting" and starts the deletion job
 * 
 * Flow:
 * 1. Validate ownership
 * 2. Set status = "deleting" (LiveQuery notifies frontend)
 * 3. Start deleteApp job
 * 4. Return immediately to user
 * 5. Job: Delete Dokku -> Delete related objects -> Delete app
 */
Parse.Cloud.define('requestAppDeletion', async (request) => {
  const { appId } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }
  
  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  // Validate ownership
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can delete this app');
  }
  
  // Check if already deleting
  const currentStatus = app.get('deploymentStatus');
  if (currentStatus === 'deleting') {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'App is already being deleted');
  }
  
  // Set status to "deleting" - LiveQuery will notify frontend
  app.set('deploymentStatus', 'deleting');
  await app.save(null, { useMasterKey: true });
  
  console.log(`App deletion requested: ${app.get('name')} (${app.get('subdomain')})`);
  
  // Start the deletion job (fire-and-forget)
  try {
    await Parse.Cloud.startJob('deleteApp', { appId });
    console.log(`Deletion job started for app ${appId}`);
  } catch (jobError) {
    console.error('Failed to start deletion job:', jobError);
    // Revert status
    app.set('deploymentStatus', 'failed');
    app.set('deploymentError', 'Failed to start deletion job');
    await app.save(null, { useMasterKey: true });
    throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, 'Failed to start deletion');
  }
  
  return { 
    success: true, 
    message: 'App deletion started',
    status: 'deleting'
  };
});
