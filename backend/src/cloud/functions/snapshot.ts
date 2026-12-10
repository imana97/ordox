/**
 * Snapshot Cloud Functions
 * Handles app version snapshots (create and restore)
 */

/// <reference path="../types.d.ts" />

import crypto from 'crypto';

/**
 * Generate a short commit hash
 */
function generateCommitHash(): string {
  return crypto.randomBytes(10).toString('hex');
}

/**
 * createSnapshot - Create a version snapshot of an app
 */
Parse.Cloud.define('createSnapshot', async (request) => {
  const { appId, message } = request.params;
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
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can create snapshots');
  }
  
  // Step 1: Create git snapshot FIRST (if deployed)
  // This ensures we fail early before creating Parse records
  let gitSnapshot = null;
  if (app.get('deploymentStatus') === 'deployed') {
    const appUrl = `https://${app.get('subdomain')}.${app.get('baseDomain')}`;
    const editorApiKey = app.get('editorApiKey');
    
    // Format author as "Name <email>" for git
    const username = user.get('username') || 'User';
    const email = user.get('email') || 'user@ordox.dev';
    const author = `${username} <${email}>`;
    
    try {
      const { EditorApiService } = await import('../services/editorApiService');
      const editorApi = new EditorApiService();
      gitSnapshot = await editorApi.createSnapshot(
        appUrl, 
        editorApiKey, 
        message || 'Manual snapshot',
        author
      );
      console.log(`[Snapshot] Git snapshot created: ${gitSnapshot.snapshot?.hash?.substring(0, 7)}`);
    } catch (error) {
      console.error('[Snapshot] Failed to create git snapshot:', error);
      throw new Parse.Error(
        Parse.Error.INTERNAL_SERVER_ERROR,
        `Failed to sync with deployed app: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
  
  // Step 2: Collect all related data
  const screensQuery = app.relation('screens').query();
  const screens = await screensQuery.find({ useMasterKey: true });
  
  const dataStoresQuery = app.relation('dataStores').query();
  const dataStores = await dataStoresQuery.find({ useMasterKey: true });
  
  const themesQuery = app.relation('themes').query();
  const themes = await themesQuery.find({ useMasterKey: true });
  
  const componentsQuery = app.relation('customComponents').query();
  const components = await componentsQuery.find({ useMasterKey: true });
  
  // Step 3: Create Parse snapshot
  const AppHistory = Parse.Object.extend('AppHistory');
  const snapshot = new AppHistory();
  
  // Use git commit hash if available, otherwise generate one
  const commitHash = gitSnapshot?.snapshot?.hash || generateCommitHash();
  snapshot.set('commitHash', commitHash);
  snapshot.set('message', message || 'Manual snapshot');
  snapshot.set('author', user);
  
  // Store serialized data
  snapshot.set('screens', screens.map(s => s.toJSON()));
  snapshot.set('dataStores', dataStores.map(d => d.toJSON()));
  snapshot.set('themes', themes.map(t => t.toJSON()));
  snapshot.set('components', components.map(c => c.toJSON()));
  
  // Set ACL
  const acl = new Parse.ACL(user);
  acl.setPublicReadAccess(false);
  snapshot.setACL(acl);
  
  await snapshot.save(null, { useMasterKey: true });
  
  // Add to app's histories relation
  const historiesRelation = app.relation('histories');
  historiesRelation.add(snapshot);
  await app.save(null, { useMasterKey: true });
  
  console.log(`[Snapshot] Parse snapshot created: ${commitHash.substring(0, 7)}`);
  
  return {
    snapshot: snapshot.toJSON(),
    gitSnapshot: gitSnapshot?.snapshot || null,
    summary: {
      screens: screens.length,
      dataStores: dataStores.length,
      themes: themes.length,
      components: components.length,
    },
  };
});

/**
 * restoreSnapshot - Restore an app from a snapshot
 */
Parse.Cloud.define('restoreSnapshot', async (request) => {
  const { appId, snapshotId, hard = false } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId || !snapshotId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID and snapshot ID are required');
  }
  
  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  // Verify ownership
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can restore snapshots');
  }
  
  // Get the snapshot
  const snapshotQuery = new Parse.Query('AppHistory');
  const snapshot = await snapshotQuery.get(snapshotId, { useMasterKey: true });
  
  // Revert git state FIRST (this restores all files atomically)
  let gitRevert = null;
  if (app.get('deploymentStatus') === 'deployed') {
    try {
      const appUrl = `https://${app.get('subdomain')}.${app.get('baseDomain')}`;
      const editorApiKey = app.get('editorApiKey');
      const commitHash = snapshot.get('commitHash');
      
      const { EditorApiService } = await import('../services/editorApiService');
      const editorApi = new EditorApiService();
      gitRevert = await editorApi.revertSnapshot(appUrl, editorApiKey, commitHash, hard);
      console.log(`[Snapshot] Git reverted to ${commitHash.substring(0, 7)} (hard: ${hard})`);
    } catch (error) {
      // Fail the restore if git revert fails - we don't want Parse and git to be out of sync
      console.error('[Snapshot] Failed to revert git:', error);
      throw new Parse.Error(
        Parse.Error.INTERNAL_SERVER_ERROR,
        `Failed to revert deployed app: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
  
  // Delete current data
  const currentScreensQuery = app.relation('screens').query();
  const currentScreens = await currentScreensQuery.find({ useMasterKey: true });
  await Parse.Object.destroyAll(currentScreens, { useMasterKey: true });
  
  const currentDataStoresQuery = app.relation('dataStores').query();
  const currentDataStores = await currentDataStoresQuery.find({ useMasterKey: true });
  await Parse.Object.destroyAll(currentDataStores, { useMasterKey: true });
  
  const currentThemesQuery = app.relation('themes').query();
  const currentThemes = await currentThemesQuery.find({ useMasterKey: true });
  await Parse.Object.destroyAll(currentThemes, { useMasterKey: true });
  
  const currentComponentsQuery = app.relation('customComponents').query();
  const currentComponents = await currentComponentsQuery.find({ useMasterKey: true });
  await Parse.Object.destroyAll(currentComponents, { useMasterKey: true });
  
  // Restore screens
  const screensData = snapshot.get('screens') || [];
  const AppScreen = Parse.Object.extend('AppScreen');
  const newScreens: any[] = [];
  
  for (const screenData of screensData) {
    const screen = new AppScreen();
    screen.set('name', screenData.name);
    screen.set('route', screenData.route);
    screen.set('components', screenData.components);
    screen.set('rootViewStyle', screenData.rootViewStyle);
    screen.set('lifecycleEvents', screenData.lifecycleEvents);
    screen.set('storeNames', screenData.storeNames || []);
    
    const acl = new Parse.ACL(user);
    screen.setACL(acl);
    
    await screen.save(null, { useMasterKey: true });
    newScreens.push(screen);
  }
  
  // Add screens to app relation
  const screensRelation = app.relation('screens');
  for (const screen of newScreens) {
    screensRelation.add(screen);
  }
  
  // Restore data stores
  const dataStoresData = snapshot.get('dataStores') || [];
  const AppDataStore = Parse.Object.extend('AppDataStore');
  const newDataStores: any[] = [];
  
  for (const storeData of dataStoresData) {
    const store = new AppDataStore();
    store.set('name', storeData.name);
    store.set('description', storeData.description);
    store.set('draftCode', storeData.draftCode);
    store.set('publishedCode', storeData.publishedCode);
    store.set('typeMap', storeData.typeMap);
    store.set('status', storeData.status);
    
    const acl = new Parse.ACL(user);
    store.setACL(acl);
    
    await store.save(null, { useMasterKey: true });
    newDataStores.push(store);
  }
  
  // Add data stores to app relation
  const dataStoresRelation = app.relation('dataStores');
  for (const store of newDataStores) {
    dataStoresRelation.add(store);
  }
  
  // Restore themes
  const themesData = snapshot.get('themes') || [];
  const AppTheme = Parse.Object.extend('AppTheme');
  const newThemes: any[] = [];
  
  for (const themeData of themesData) {
    const theme = new AppTheme();
    theme.set('name', themeData.name);
    theme.set('theme', themeData.theme);
    
    const acl = new Parse.ACL(user);
    theme.setACL(acl);
    
    await theme.save(null, { useMasterKey: true });
    newThemes.push(theme);
  }
  
  // Add themes to app relation
  const themesRelation = app.relation('themes');
  for (const theme of newThemes) {
    themesRelation.add(theme);
  }
  
  // Restore custom components
  const componentsData = snapshot.get('components') || [];
  const AppCustomComponent = Parse.Object.extend('AppCustomComponent');
  const newComponents: any[] = [];
  
  for (const compData of componentsData) {
    const component = new AppCustomComponent();
    component.set('name', compData.name);
    component.set('draftCode', compData.draftCode);
    component.set('publishedCode', compData.publishedCode);
    component.set('packages', compData.packages);
    component.set('properties', compData.properties);
    component.set('acceptsChildren', compData.acceptsChildren || false);
    
    const acl = new Parse.ACL(user);
    component.setACL(acl);
    
    await component.save(null, { useMasterKey: true });
    newComponents.push(component);
  }
  
  // Add components to app relation
  const componentsRelation = app.relation('customComponents');
  for (const component of newComponents) {
    componentsRelation.add(component);
  }
  
  // Save app with all relations
  await app.save(null, { useMasterKey: true });
  
  return {
    success: true,
    restoredFrom: snapshot.get('commitHash'),
    hard,
    gitReverted: gitRevert !== null,
    summary: {
      screens: newScreens.length,
      dataStores: newDataStores.length,
      themes: newThemes.length,
      components: newComponents.length,
    },
  };
});

/**
 * listSnapshots - Get all snapshots for an app
 */
Parse.Cloud.define('listSnapshots', async (request) => {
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
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can view snapshots');
  }
  
  // Get snapshots
  const historiesQuery = app.relation('histories').query();
  historiesQuery.descending('createdAt');
  historiesQuery.include('author');
  
  const snapshots = await historiesQuery.find({ useMasterKey: true });
  
  return {
    snapshots: snapshots.map(s => ({
      id: s.id,
      commitHash: s.get('commitHash'),
      message: s.get('message'),
      author: s.get('author')?.get('username'),
      createdAt: s.get('createdAt'),
      summary: {
        screens: (s.get('screens') || []).length,
        dataStores: (s.get('dataStores') || []).length,
        themes: (s.get('themes') || []).length,
        components: (s.get('components') || []).length,
      },
    })),
  };
});

