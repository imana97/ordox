/**
 * Template Cloud Functions
 * Handles app template creation, updates, and app creation from templates
 */

/// <reference path="../types.d.ts" />

// Predefined categories for templates
export const TEMPLATE_CATEGORIES = [
  'Productivity',
  'Social',
  'E-commerce',
  'Education',
  'Entertainment',
  'Utility',
  'Health & Fitness',
  'Finance',
  'News & Media',
  'Travel',
  'Food & Drink',
  'Lifestyle',
  'Business',
  'Other',
] as const;

/**
 * Set ACL for a template object
 * - Owner: read + write
 * - w-template-<templateId> role: write (team editors)
 * - r-template-<templateId> role: read (team viewers)
 * - admin role: read + write
 * 
 * Admin will add public read access when approving
 */
function setTemplateACL(template: any, ownerId: string): void {
  const templateId = template.id;
  const acl = new Parse.ACL();
  
  // Owner has full access
  acl.setReadAccess(ownerId, true);
  acl.setWriteAccess(ownerId, true);
  
  // Role-based access (like apps)
  acl.setRoleWriteAccess(`w-template-${templateId}`, true);
  acl.setRoleReadAccess(`r-template-${templateId}`, true);
  
  // Admin role has full access
  acl.setRoleReadAccess('admin', true);
  acl.setRoleWriteAccess('admin', true);
  
  template.setACL(acl);
}

/**
 * Create template roles (like app roles)
 */
async function createTemplateRoles(templateId: string, ownerId: string): Promise<void> {
  // Create write role
  const writeRoleName = `w-template-${templateId}`;
  const writeRole = new Parse.Role(writeRoleName, new Parse.ACL());
  const writeAcl = new Parse.ACL();
  writeAcl.setReadAccess(ownerId, true);
  writeAcl.setWriteAccess(ownerId, true);
  writeRole.setACL(writeAcl);
  await writeRole.save(null, { useMasterKey: true });

  // Create read role (inherits from write role)
  const readRoleName = `r-template-${templateId}`;
  const readRole = new Parse.Role(readRoleName, new Parse.ACL());
  const readAcl = new Parse.ACL();
  readAcl.setReadAccess(ownerId, true);
  readAcl.setWriteAccess(ownerId, true);
  readRole.setACL(readAcl);
  readRole.getRoles().add(writeRole); // Write role members can also read
  await readRole.save(null, { useMasterKey: true });
}

/**
 * Collect app data for template (screens, themes, dataStores, customComponents)
 */
async function collectAppData(app: any) {
  const screensQuery = app.relation('screens').query();
  const screens = await screensQuery.find({ useMasterKey: true });

  const dataStoresQuery = app.relation('dataStores').query();
  const dataStores = await dataStoresQuery.find({ useMasterKey: true });

  const themesQuery = app.relation('themes').query();
  const themes = await themesQuery.find({ useMasterKey: true });

  const componentsQuery = app.relation('customComponents').query();
  const components = await componentsQuery.find({ useMasterKey: true });

  return {
    screens: screens.map((s: any) => s.toJSON()),
    dataStores: dataStores.map((d: any) => d.toJSON()),
    themes: themes.map((t: any) => t.toJSON()),
    customComponents: components.map((c: any) => c.toJSON()),
    selectedThemeId: app.get('themeId'),
    selectedThemeMode: app.get('themeMode'),
  };
}

/**
 * createOrUpdateTemplate - Create or update a template from an app
 * 
 * If template doesn't exist for the app: creates new template with code
 * If template exists: updates info, optionally re-copies code if updateCode is true
 */
Parse.Cloud.define('createOrUpdateTemplate', async (request) => {
  const { appId, title, description, keywords, category, updateCode } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!appId || !title || !category) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID, title, and category are required');
  }

  // Validate category
  if (!TEMPLATE_CATEGORIES.includes(category)) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, `Invalid category. Must be one of: ${TEMPLATE_CATEGORIES.join(', ')}`);
  }

  // Get the app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });

  // Verify ownership
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can create/update templates');
  }

  // Check if template already exists for this app
  const templateQuery = new Parse.Query('AppTemplate');
  templateQuery.equalTo('sourceApp', app);
  let template = await templateQuery.first({ useMasterKey: true });

  const isNewTemplate = !template;

  if (isNewTemplate) {
    // Create new template
    const AppTemplate = Parse.Object.extend('AppTemplate');
    template = new AppTemplate();
    template.set('sourceApp', app);
    template.set('author', user);
    template.set('version', 1);
    template.set('mixCount', 0);

    // Copy app data for new templates
    const appData = await collectAppData(app);
    template.set('screens', appData.screens);
    template.set('themes', appData.themes);
    template.set('dataStores', appData.dataStores);
    template.set('customComponents', appData.customComponents);
    template.set('selectedThemeId', appData.selectedThemeId);
    template.set('selectedThemeMode', appData.selectedThemeMode);
  } else if (updateCode) {
    // Re-copy app data and increment version
    const appData = await collectAppData(app);
    template.set('screens', appData.screens);
    template.set('themes', appData.themes);
    template.set('dataStores', appData.dataStores);
    template.set('customComponents', appData.customComponents);
    template.set('selectedThemeId', appData.selectedThemeId);
    template.set('selectedThemeMode', appData.selectedThemeMode);
    template.increment('version');
  }

  // Update info fields (always)
  template.set('title', title);
  template.set('description', description || '');
  template.set('keywords', keywords || []);
  template.set('category', category);

  // Save first to get the ID (needed for roles on new templates)
  await template.save(null, { useMasterKey: true });

  if (isNewTemplate) {
    // Create roles for new template
    await createTemplateRoles(template.id, user.id);
  }

  // Set/update ACL (removes public read if it was approved before)
  setTemplateACL(template, user.id);
  await template.save(null, { useMasterKey: true });

  console.log(`[Template] ${isNewTemplate ? 'Created' : 'Updated'} template ${template.id} for app ${appId}`);

  return {
    template: template.toJSON(),
    isNew: isNewTemplate,
    version: template.get('version'),
  };
});

/**
 * uploadTemplateImage - Upload display image for a template
 */
Parse.Cloud.define('uploadTemplateImage', async (request) => {
  const { templateId, imageBase64, fileName } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!templateId || !imageBase64 || !fileName) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Template ID, image data, and file name are required');
  }

  // Get the template
  const templateQuery = new Parse.Query('AppTemplate');
  const template = await templateQuery.get(templateId, { useMasterKey: true });

  // Verify ownership
  const author = template.get('author');
  if (author.id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the author can update the template');
  }

  // Create and save the file
  const parseFile = new Parse.File(fileName, { base64: imageBase64 });
  await parseFile.save({ useMasterKey: true });

  // Update template
  template.set('displayImage', parseFile);
  
  // Reset ACL (removes public read)
  setTemplateACL(template, user.id);
  await template.save(null, { useMasterKey: true });

  return {
    success: true,
    imageUrl: parseFile.url(),
  };
});

// getTemplate removed - use Parse SDK directly from frontend

/**
 * getMyTemplate - Get the current user's template for an app
 */
Parse.Cloud.define('getMyTemplate', async (request) => {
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

  // Check if template exists for this app
  const templateQuery = new Parse.Query('AppTemplate');
  templateQuery.equalTo('sourceApp', app);
  const template = await templateQuery.first({ useMasterKey: true });

  if (!template) {
    return { template: null };
  }

  // Check if template is approved (has public read access)
  const acl = template.getACL();
  const isApproved = acl?.getPublicReadAccess() || false;

  return {
    template: {
      id: template.id,
      title: template.get('title'),
      description: template.get('description'),
      keywords: template.get('keywords'),
      category: template.get('category'),
      displayImage: template.get('displayImage')?.url(),
      version: template.get('version'),
      isApproved,
      createdAt: template.get('createdAt'),
      updatedAt: template.get('updatedAt'),
    },
  };
});

/**
 * createAppFromTemplate - Create a new app from a template
 */
Parse.Cloud.define('createAppFromTemplate', async (request) => {
  const { templateId, name, subdomain, description, couponCode } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!templateId || !name || !subdomain) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Template ID, app name, and subdomain are required');
  }

  if (!couponCode) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Coupon code is required to create an app');
  }

  // Apply the template's ACL with the caller's identity before copying any content.
  const sessionToken = user.getSessionToken();
  if (!sessionToken) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'An authenticated session is required');
  }
  const templateQuery = new Parse.Query('AppTemplate');
  const template = await templateQuery.get(templateId, { sessionToken });

  // Create the new app (the beforeSave hook will handle coupon validation, Dokku config, etc.)
  const App = Parse.Object.extend('App');
  const app = new App();
  app.set('name', name);
  app.set('subdomain', subdomain); // User-provided subdomain
  app.set('couponCode', couponCode); // For validation in beforeSave hook
  if (description) app.set('description', description);
  app.set('sourceTemplate', template);

  // Copy theme settings from template
  if (template.get('selectedThemeId')) {
    app.set('themeId', template.get('selectedThemeId'));
  }
  if (template.get('selectedThemeMode')) {
    app.set('themeMode', template.get('selectedThemeMode'));
  }

  // Save app first (beforeSave hook will set owner, subdomain, etc.)
  await app.save(null, { sessionToken });

  // Wait for afterSave to complete (roles created)
  // Small delay to ensure roles are ready
  await new Promise(resolve => setTimeout(resolve, 500));

  // Now copy template data to the app
  const ownerId = user.id;
  const appId = app.id;

  // Copy screens
  const screensData = template.get('screens') || [];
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
    acl.setRoleWriteAccess(`w-app-${appId}`, true);
    acl.setRoleReadAccess(`r-app-${appId}`, true);
    screen.setACL(acl);

    await screen.save(null, { useMasterKey: true });
    newScreens.push(screen);
  }

  // Add screens to app relation
  const screensRelation = app.relation('screens');
  for (const screen of newScreens) {
    screensRelation.add(screen);
  }

  // Copy data stores
  const dataStoresData = template.get('dataStores') || [];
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
    acl.setRoleWriteAccess(`w-app-${appId}`, true);
    acl.setRoleReadAccess(`r-app-${appId}`, true);
    store.setACL(acl);

    await store.save(null, { useMasterKey: true });
    newDataStores.push(store);
  }

  // Add data stores to app relation
  const dataStoresRelation = app.relation('dataStores');
  for (const store of newDataStores) {
    dataStoresRelation.add(store);
  }

  // Copy themes
  const themesData = template.get('themes') || [];
  const AppTheme = Parse.Object.extend('AppTheme');
  const newThemes: any[] = [];

  for (const themeData of themesData) {
    const theme = new AppTheme();
    theme.set('name', themeData.name);
    theme.set('theme', themeData.theme);

    const acl = new Parse.ACL(user);
    acl.setRoleWriteAccess(`w-app-${appId}`, true);
    acl.setRoleReadAccess(`r-app-${appId}`, true);
    theme.setACL(acl);

    await theme.save(null, { useMasterKey: true });
    newThemes.push(theme);
  }

  // Add themes to app relation
  const themesRelation = app.relation('themes');
  for (const theme of newThemes) {
    themesRelation.add(theme);
  }

  // Copy custom components
  const componentsData = template.get('customComponents') || [];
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
    acl.setRoleWriteAccess(`w-app-${appId}`, true);
    acl.setRoleReadAccess(`r-app-${appId}`, true);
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

  // Increment template mix count
  template.increment('mixCount');
  await template.save(null, { useMasterKey: true });

  // Fetch fresh app data (includes subdomain set by beforeSave hook)
  const freshApp = await new Parse.Query('App').get(app.id, { useMasterKey: true });

  console.log(`[Template] Created app ${app.id} from template ${templateId}`);

  return {
    success: true,
    appId: freshApp.id,
    appName: freshApp.get('name'),
    subdomain: freshApp.get('subdomain'),
    baseDomain: freshApp.get('baseDomain'),
    deploymentStatus: freshApp.get('deploymentStatus'),
    summary: {
      screens: newScreens.length,
      dataStores: newDataStores.length,
      themes: newThemes.length,
      customComponents: newComponents.length,
    },
  };
});

/**
 * getTemplateCategories - Get list of available categories
 */
Parse.Cloud.define('getTemplateCategories', async () => {
  return {
    categories: TEMPLATE_CATEGORIES,
  };
});

