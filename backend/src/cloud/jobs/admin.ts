/**
 * Admin Cloud Jobs
 * Dangerous operations - use with caution
 */

/// <reference path="../types.d.ts" />

import { DokkuService } from '../services/dokkuService';

/**
 * Job: wipeAllData
 * Deletes all data from all classes (except system classes)
 * 
 * WARNING: This is destructive and cannot be undone!
 */
Parse.Cloud.job('wipeAllData', async (request: any) => {
  const { message } = request;
  
  message('Starting data wipe...');
  
  // Classes to delete (order matters for relations)
  const classesToDelete = [
    // App-related classes first (they have relations)
    'ChatMessage',
    'AppLog',
    'AppHistory',
    'AppSnapshot',
    'AppScreen',
    'AppDataStore',
    'AppTheme',
    'AppCustomComponent',
    'AppPermission',
    // Then App itself
    'App',
    // Coupon-related (before users since they reference users)
    'CouponRequest',
    'Coupon',
    // User-related
    'UserUsage',
    'UserPreference',
    // Roles (before users)
    '_Role',
    // Sessions
    '_Session',
    // Users last
    '_User',
    // Plans last (will be re-seeded on restart)
    'Plan',
  ];
  
  let totalDeleted = 0;
  
  for (const className of classesToDelete) {
    try {
      message(`Deleting ${className}...`);
      
      let deletedFromClass = 0;
      let hasMore = true;
      
      while (hasMore) {
        const query = new Parse.Query(className);
        query.limit(100);
        const objects = await query.find({ useMasterKey: true });
        
        if (objects.length === 0) {
          hasMore = false;
        } else {
          await Parse.Object.destroyAll(objects, { useMasterKey: true });
          deletedFromClass += objects.length;
          totalDeleted += objects.length;
        }
      }
      
      message(`Deleted ${deletedFromClass} objects from ${className}`);
      console.log(`[wipeAllData] Deleted ${deletedFromClass} objects from ${className}`);
      
    } catch (error: any) {
      // Class might not exist or be empty
      console.log(`[wipeAllData] Skipping ${className}: ${error.message}`);
      message(`Skipped ${className}: ${error.message}`);
    }
  }
  
  message(`Data wipe complete. Total deleted: ${totalDeleted} objects`);
  console.log(`[wipeAllData] Complete. Total deleted: ${totalDeleted} objects`);
  
  return { success: true, totalDeleted };
});

/**
 * Job: cleanupOrphanedDokkuApps
 * Find and delete Dokku apps that don't exist in the Parse App class
 * 
 * WARNING: This will delete Dokku apps that are not tracked in the database!
 */
Parse.Cloud.job('cleanupOrphanedDokkuApps', async (request: any) => {
  const { message } = request;
  
  message('Starting orphaned Dokku apps cleanup...');
  console.log('[cleanupOrphanedDokkuApps] Starting...');
  
  try {
    // Step 1: Get all Dokku apps
    message('Fetching Dokku apps list...');
    const dokkuApps = await DokkuService.listApps();
    console.log(`[cleanupOrphanedDokkuApps] Found ${dokkuApps.length} Dokku apps`);
    message(`Found ${dokkuApps.length} Dokku apps on server`);
    
    // Step 2: Get all Parse App subdomains
    message('Fetching Parse apps...');
    const query = new Parse.Query('App');
    query.select('subdomain');
    query.limit(10000);
    const parseApps = await query.find({ useMasterKey: true });
    const parseSubdomains = new Set(parseApps.map(app => app.get('subdomain')).filter(Boolean));
    console.log(`[cleanupOrphanedDokkuApps] Found ${parseSubdomains.size} Parse apps`);
    message(`Found ${parseSubdomains.size} Parse apps in database`);
    
    // Step 3: Find orphaned apps (in Dokku but not in Parse)
    const orphanedApps = dokkuApps.filter(app => !parseSubdomains.has(app));
    console.log(`[cleanupOrphanedDokkuApps] Found ${orphanedApps.length} orphaned apps: ${orphanedApps.join(', ')}`);
    message(`Found ${orphanedApps.length} orphaned Dokku apps: ${orphanedApps.join(', ')}`);
    
    if (orphanedApps.length === 0) {
      message('No orphaned apps to clean up');
      return { success: true, deleted: 0, orphanedApps: [] };
    }
    
    // Step 4: Delete orphaned apps
    let deleted = 0;
    const errors: string[] = [];
    
    for (const subdomain of orphanedApps) {
      try {
        message(`Deleting orphaned app: ${subdomain}...`);
        console.log(`[cleanupOrphanedDokkuApps] Deleting: ${subdomain}`);
        await DokkuService.rollbackApp(subdomain);
        deleted++;
        message(`Deleted: ${subdomain}`);
      } catch (error: any) {
        const errMsg = `Failed to delete ${subdomain}: ${error.message}`;
        console.error(`[cleanupOrphanedDokkuApps] ${errMsg}`);
        errors.push(errMsg);
        message(errMsg);
      }
    }
    
    message(`Cleanup complete. Deleted ${deleted}/${orphanedApps.length} orphaned apps`);
    console.log(`[cleanupOrphanedDokkuApps] Complete. Deleted ${deleted}/${orphanedApps.length}`);
    
    return { success: true, deleted, total: orphanedApps.length, orphanedApps, errors };
  } catch (error: any) {
    const errMsg = `Cleanup failed: ${error.message}`;
    console.error(`[cleanupOrphanedDokkuApps] ${errMsg}`);
    message(errMsg);
    throw error;
  }
});

/**
 * Job: cleanupStuckApps
 * Delete apps that have been in 'deploying' or 'deleting' status for more than 3 hours
 * 
 * This helps clean up apps that got stuck during deployment or deletion
 */
Parse.Cloud.job('cleanupStuckApps', async (request: any) => {
  const { message } = request;
  
  message('Starting stuck apps cleanup...');
  console.log('[cleanupStuckApps] Starting...');
  
  const THREE_HOURS_AGO = new Date(Date.now() - 3 * 60 * 60 * 1000);
  
  try {
    // Find apps stuck in deploying/deleting status for more than 3 hours
    const query = new Parse.Query('App');
    query.containedIn('deploymentStatus', ['pending', 'deploying', 'deleting']);
    query.lessThan('updatedAt', THREE_HOURS_AGO);
    query.limit(100);
    
    const stuckApps = await query.find({ useMasterKey: true });
    
    console.log(`[cleanupStuckApps] Found ${stuckApps.length} stuck apps`);
    message(`Found ${stuckApps.length} apps stuck for more than 3 hours`);
    
    if (stuckApps.length === 0) {
      message('No stuck apps to clean up');
      return { success: true, deleted: 0, stuckApps: [] };
    }
    
    let deleted = 0;
    const deletedApps: string[] = [];
    const errors: string[] = [];
    
    for (const app of stuckApps) {
      const subdomain = app.get('subdomain');
      const name = app.get('name');
      const status = app.get('deploymentStatus');
      const lastUpdated = app.updatedAt;
      
      try {
        message(`Processing stuck app: ${name} (${subdomain}) - status: ${status}, last updated: ${lastUpdated}`);
        console.log(`[cleanupStuckApps] Processing: ${name} (${subdomain}), status: ${status}`);
        
        // Try to rollback Dokku app if it exists
        try {
          message(`Rolling back Dokku app: ${subdomain}...`);
          await DokkuService.rollbackApp(subdomain);
        } catch (dokkuError: any) {
          console.log(`[cleanupStuckApps] Dokku rollback error (continuing): ${dokkuError.message}`);
        }
        
        // Delete related objects
        message(`Deleting related objects for: ${name}...`);
        
        // Delete screens
        const screensQuery = new Parse.Query('AppScreen');
        screensQuery.equalTo('app', app);
        const screens = await screensQuery.find({ useMasterKey: true });
        if (screens.length > 0) {
          await Parse.Object.destroyAll(screens, { useMasterKey: true });
        }
        
        // Delete themes
        const themesQuery = new Parse.Query('AppTheme');
        themesQuery.equalTo('app', app);
        const themes = await themesQuery.find({ useMasterKey: true });
        if (themes.length > 0) {
          await Parse.Object.destroyAll(themes, { useMasterKey: true });
        }
        
        // Delete data stores
        const dataStoresQuery = new Parse.Query('AppDataStore');
        dataStoresQuery.equalTo('app', app);
        const dataStores = await dataStoresQuery.find({ useMasterKey: true });
        if (dataStores.length > 0) {
          await Parse.Object.destroyAll(dataStores, { useMasterKey: true });
        }
        
        // Delete permissions
        const permissionsQuery = new Parse.Query('AppPermission');
        permissionsQuery.equalTo('app', app);
        const permissions = await permissionsQuery.find({ useMasterKey: true });
        if (permissions.length > 0) {
          await Parse.Object.destroyAll(permissions, { useMasterKey: true });
        }
        
        // Delete the app itself
        await app.destroy({ useMasterKey: true });
        
        deleted++;
        deletedApps.push(`${name} (${subdomain})`);
        message(`Deleted: ${name} (${subdomain})`);
        console.log(`[cleanupStuckApps] Deleted: ${name} (${subdomain})`);
        
      } catch (error: any) {
        const errMsg = `Failed to delete ${name} (${subdomain}): ${error.message}`;
        console.error(`[cleanupStuckApps] ${errMsg}`);
        errors.push(errMsg);
        message(errMsg);
      }
    }
    
    message(`Cleanup complete. Deleted ${deleted}/${stuckApps.length} stuck apps`);
    console.log(`[cleanupStuckApps] Complete. Deleted ${deleted}/${stuckApps.length}`);
    
    return { success: true, deleted, total: stuckApps.length, deletedApps, errors };
  } catch (error: any) {
    const errMsg = `Cleanup failed: ${error.message}`;
    console.error(`[cleanupStuckApps] ${errMsg}`);
    message(errMsg);
    throw error;
  }
});

