/**
 * Screenshot Cloud Functions
 * Handles saving and retrieving app screenshots for AI analysis
 */

/// <reference path="../types.d.ts" />

import { setAppACL } from '../utils/roleHelper';

/**
 * Save a screenshot for an app
 * Receives base64 image data and stores it as a Parse File
 */
Parse.Cloud.define('saveScreenshot', async (request) => {
  const { appId, imageData, screenName, width, height } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!appId || !imageData) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID and image data are required');
  }

  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });

  // Check access
  const isOwner = app.get('owner').id === user.id;
  let canEdit = isOwner;

  if (!isOwner) {
    const permQuery = new Parse.Query('AppPermission');
    permQuery.equalTo('app', app);
    permQuery.equalTo('userEmail', user.get('email'));
    const permission = await permQuery.first({ useMasterKey: true });
    if (!permission) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'No access to this app');
    }
    canEdit = permission.get('permission') === 'edit';
  }

  if (!canEdit) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Edit permission required');
  }

  // Extract base64 data (remove data URL prefix if present)
  const base64Match = imageData.match(/^data:image\/(\w+);base64,(.+)$/);
  const base64Data = base64Match ? base64Match[2] : imageData;
  const imageType = base64Match ? base64Match[1] : 'png';

  // Create Parse File from base64
  const fileName = `screenshot-${Date.now()}.${imageType}`;
  const parseFile = new Parse.File(fileName, { base64: base64Data }, `image/${imageType}`);
  await parseFile.save({ useMasterKey: true });

  // Create AppScreenshot record
  const AppScreenshot = Parse.Object.extend('AppScreenshot');
  const screenshot = new AppScreenshot();
  screenshot.set('app', app);
  screenshot.set('screenName', screenName || 'Unknown');
  screenshot.set('width', width || 0);
  screenshot.set('height', height || 0);
  screenshot.set('file', parseFile);
  setAppACL(screenshot, appId, user.id);
  await screenshot.save(null, { useMasterKey: true });

  // Add to app's screenshots relation
  const screenshotsRelation = app.relation('screenshots');
  screenshotsRelation.add(screenshot);
  await app.save(null, { useMasterKey: true });

  console.log(`[Screenshot] Saved screenshot for app ${appId}: ${parseFile.url()}`);

  return {
    success: true,
    screenshotId: screenshot.id,
    url: parseFile.url(),
    base64: base64Data, // Return base64 for agent to use
    screenName: screenName || 'Unknown',
    width,
    height,
    message: `Screenshot captured: ${screenName || 'Unknown'} (${width}x${height})`,
  };
});

/**
 * Get recent screenshots for an app
 */
Parse.Cloud.define('getScreenshots', async (request) => {
  const { appId, limit = 10 } = request.params;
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

  // Get screenshots via relation
  const screenshotsQuery = app.relation('screenshots').query();
  screenshotsQuery.descending('createdAt');
  screenshotsQuery.limit(Math.min(limit, 50));
  const screenshots = await screenshotsQuery.find({ useMasterKey: true });

  return {
    screenshots: screenshots.map(s => ({
      id: s.id,
      screenName: s.get('screenName'),
      width: s.get('width'),
      height: s.get('height'),
      url: s.get('file')?.url(),
      createdAt: s.createdAt,
    })),
  };
});

/**
 * Delete old screenshots (cleanup)
 */
Parse.Cloud.define('deleteScreenshot', async (request) => {
  const { appId, screenshotId } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!appId || !screenshotId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID and screenshot ID are required');
  }

  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });

  // Check ownership
  if (app.get('owner').id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only owner can delete screenshots');
  }

  // Delete the screenshot
  const screenshotQuery = new Parse.Query('AppScreenshot');
  const screenshot = await screenshotQuery.get(screenshotId, { useMasterKey: true });
  
  // Remove from relation
  const screenshotsRelation = app.relation('screenshots');
  screenshotsRelation.remove(screenshot);
  await app.save(null, { useMasterKey: true });
  
  // Delete the record
  await screenshot.destroy({ useMasterKey: true });

  return { success: true };
});

console.log('Screenshot cloud functions loaded');

