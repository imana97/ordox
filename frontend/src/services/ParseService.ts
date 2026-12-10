import Parse from 'parse';

// Initialize Parse SDK
const API_URL = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3001' : window.location.origin))
  .replace(/\/+$/, '');
const PARSE_APP_ID = import.meta.env.VITE_PARSE_APP_ID || 'ordox';
const PARSE_JS_KEY = import.meta.env.VITE_PARSE_JS_KEY || 'javascript-key';

Parse.initialize(PARSE_APP_ID, PARSE_JS_KEY);
Parse.serverURL = `${API_URL}/parse`;
Parse.liveQueryServerURL = `${API_URL.replace('http', 'ws')}/parse`;

// Type definitions
export interface UserData {
  id: string;
  username: string;
  email: string;
  emailVerified: boolean;
  avatar?: string;
  plan?: {
    name: string;
    maxCustomComponents: number;
    storage: number;
    textGenerationLimit: number;
    imageGenerationLimit: number;
  };
  usage?: {
    storageUsed: number;
    textGenerationsUsed: number;
    imageGenerationsUsed: number;
    usageResetDate: Date;
  };
}

export interface AppPlanData {
  id: string;
  appName?: string;
  appDescription?: string; // Comprehensive description of the app
  appIdea?: string; // Legacy field
  audience?: string; // Target audience description
  scale?: string; // Expected user scale
  coreFlow?: string; // Main user journey
  keyFeatures?: string[]; // Key features list
  screens?: Array<{ name: string; description: string }>; // Legacy field
  features?: Array<{ name: string; description: string }>; // Legacy field
  theme?: {
    name: string;
    colors: { primary: string; secondary: string; background: string; surface: string };
  };
}

export interface AppData {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  subdomain: string;
  baseDomain: string;
  deploymentStatus: string;
  deploymentError?: string;
  dockerImageVersion?: string;
  parseServerUrl?: string;
  themeId?: string;
  themeMode?: 'light' | 'dark';
  containerRunning?: boolean; // Default true, updated when user starts/stops container
  createdAt: Date;
  updatedAt: Date;
  // Plan data (if app was created from a plan)
  planId?: string;
  plan?: AppPlanData;
}

export interface ScreenData {
  id: string;
  name: string;
  route: string;
  components: any[];
  rootViewStyle?: any;
  lifecycleEvents?: any;
  stores?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ThemeData {
  id: string;
  name: string;
  theme: any;
  isDefault?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

class ParseService {
  // ============== Helper Functions ==============

  /**
   * Set role-based ACL for app-related objects
   * ACL pattern: owner read/write, w-app-<appId> write, r-app-<appId> read
   */
  private setAppACL(object: Parse.Object, appId: string): void {
    const user = Parse.User.current();
    if (!user) return;
    
    const acl = new Parse.ACL();
    acl.setReadAccess(user.id!, true);
    acl.setWriteAccess(user.id!, true);
    acl.setRoleWriteAccess(`w-app-${appId}`, true);
    acl.setRoleReadAccess(`r-app-${appId}`, true);
    object.setACL(acl);
  }

  // ============== Auth ==============
  
  async register(email: string, password: string): Promise<Parse.User> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = new Parse.User();
    // Use email as username - email is the source of truth
    user.set('username', normalizedEmail);
    user.set('email', normalizedEmail);
    user.set('password', password);
    return await user.signUp();
  }

  async login(email: string, password: string): Promise<Parse.User> {
    // Email is the username, so login directly with email
    const normalizedEmail = email.toLowerCase().trim();
    return await Parse.User.logIn(normalizedEmail, password);
  }

  async loginWithGoogle(): Promise<Parse.User> {
    const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    
    if (!googleClientId) {
      throw new Error('Google OAuth not configured. Set VITE_GOOGLE_CLIENT_ID in .env');
    }

    const { credential, payload } = await this.obtainGoogleCredential(googleClientId);
    
    if (!payload.sub) {
      throw new Error('Google user id missing from credential');
    }

    const authData = { id: payload.sub, id_token: credential };
    const user = await Parse.User.logInWith('google', { authData });

    // Sync profile from Google
    await this.syncGoogleProfile(user, payload);
    
    return user;
  }

  private async obtainGoogleCredential(googleClientId: string): Promise<{
    credential: string;
    payload: { sub: string; email?: string; name?: string; given_name?: string; family_name?: string };
  }> {
    const google = (window as any).google;
    
    if (!google?.accounts?.id) {
      throw new Error('Google Identity Services not loaded. Please refresh the page.');
    }

    return new Promise((resolve, reject) => {
      const container = document.createElement('div');
      let cleaned = false;

      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        container.remove();
      };

      const fail = (error: Error) => {
        cleanup();
        reject(error);
      };

      try {
        container.style.position = 'fixed';
        container.style.top = '-9999px';
        container.style.left = '-9999px';
        document.body.appendChild(container);

        google.accounts.id.initialize({
          client_id: googleClientId,
          ux_mode: 'popup',
          callback: (response: any) => {
            try {
              cleanup();

              if (!response?.credential) {
                throw new Error('Google credential not found');
              }

              const payload = this.decodeGoogleJwt(response.credential);
              resolve({ credential: response.credential, payload });
            } catch (error) {
              fail(error instanceof Error ? error : new Error('Google authentication failed'));
            }
          },
        });

        google.accounts.id.renderButton(container, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          logo_alignment: 'left',
        });

        setTimeout(() => {
          const button = container.querySelector('div[role="button"]') as HTMLElement | null;
          if (button) {
            button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          } else {
            fail(new Error('Failed to render Google sign-in button'));
          }
        }, 50);
      } catch (error) {
        fail(error instanceof Error ? error : new Error('Google sign-in initialization failed'));
      }
    });
  }

  private decodeGoogleJwt(token: string): { sub: string; email?: string; name?: string; given_name?: string; family_name?: string } {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid Google credential');
    }

    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const decoded = decodeURIComponent(
      atob(base64)
        .split('')
        .map(char => `%${('00' + char.charCodeAt(0).toString(16)).slice(-2)}`)
        .join('')
    );

    return JSON.parse(decoded);
  }

  private async syncGoogleProfile(
    user: Parse.User,
    payload: { sub: string; email?: string; name?: string; given_name?: string; family_name?: string }
  ) {
    if (payload.email) {
      const normalizedEmail = payload.email.toLowerCase();
      user.set('email', normalizedEmail);
      user.set('username', normalizedEmail);
    }

    if (payload.name) {
      user.set('displayName', payload.name.trim());
    }

    await user.save();
  }

  async logout(): Promise<void> {
    await Parse.User.logOut();
  }

  async forgotPassword(email: string): Promise<void> {
    await Parse.User.requestPasswordReset(email);
  }

  async resendVerificationEmail(email: string): Promise<void> {
    // Parse Server handles this via the requestEmailVerification endpoint
    await Parse.User.requestEmailVerification(email);
  }

  getCurrentUser(): Parse.User | null {
    return Parse.User.current();
  }

  async getCurrentUserData(): Promise<UserData | null> {
    const user = Parse.User.current();
    if (!user) return null;

    // Fetch with includes
    const query = new Parse.Query(Parse.User);
    query.include('userPlan');
    query.include('userUsage');
    const fullUser = await query.get(user.id!);

    const plan = fullUser.get('userPlan');
    const usage = fullUser.get('userUsage');

    return {
      id: fullUser.id!,
      username: fullUser.get('username'),
      email: fullUser.get('email'),
      emailVerified: fullUser.get('emailVerified') || false,
      avatar: fullUser.get('avatar'),
      plan: plan ? {
        name: plan.get('name'),
        maxCustomComponents: plan.get('maxCustomComponents'),
        storage: plan.get('storage'),
        textGenerationLimit: plan.get('textGenerationLimit'),
        imageGenerationLimit: plan.get('imageGenerationLimit'),
      } : undefined,
      usage: usage ? {
        storageUsed: usage.get('storageUsed'),
        textGenerationsUsed: usage.get('textGenerationsUsed'),
        imageGenerationsUsed: usage.get('imageGenerationsUsed'),
        usageResetDate: usage.get('usageResetDate'),
      } : undefined,
    };
  }

  // ============== Apps ==============

  async getApps(): Promise<AppData[]> {
    const query = new Parse.Query('App');
    query.equalTo('owner', Parse.User.current());
    query.descending('createdAt');
    const apps = await query.find();
    
    return apps.map(app => this.parseObjectToAppData(app));
  }

  async getSharedApps(): Promise<(AppData & { permission?: string })[]> {
    const user = Parse.User.current();
    if (!user) return [];

    // Find permissions for current user's email with app included
    const permQuery = new Parse.Query('AppPermission');
    permQuery.equalTo('userEmail', user.get('email'));
    permQuery.include('app');
    const permissions = await permQuery.find();

    // Get the apps from the permission's app pointer
    const apps: (AppData & { permission?: string })[] = [];
    for (const perm of permissions) {
      const app = perm.get('app');
      if (app) {
        apps.push({
          ...this.parseObjectToAppData(app),
          permission: perm.get('permission'),
        });
      }
    }
    
    return apps;
  }

  async createApp(data: { name: string; subdomain?: string; description?: string; planId?: string; couponCode?: string }): Promise<AppData> {
    const App = Parse.Object.extend('App');
    const app = new App();
    app.set('name', data.name);
    if (data.subdomain) app.set('subdomain', data.subdomain);
    if (data.description) app.set('description', data.description);
    if (data.couponCode) app.set('couponCode', data.couponCode);
    
    // Set plan pointer if creating from plan
    if (data.planId) {
      const OrdoPlan = Parse.Object.extend('OrdoPlan');
      const plan = OrdoPlan.createWithoutData(data.planId);
      app.set('plan', plan);
    }
    
    const saved = await app.save();
    return this.parseObjectToAppData(saved);
  }

  async getApp(appId: string): Promise<AppData> {
    const query = new Parse.Query('App');
    query.include('plan'); // Include the plan pointer
    const app = await query.get(appId);
    return this.parseObjectToAppData(app);
  }

  async updateApp(appId: string, data: { name?: string; description?: string; themeId?: string; themeMode?: 'light' | 'dark' }): Promise<AppData> {
    const query = new Parse.Query('App');
    const app = await query.get(appId);
    if (data.name) app.set('name', data.name);
    if (data.description !== undefined) app.set('description', data.description);
    if (data.themeId !== undefined) app.set('themeId', data.themeId);
    if (data.themeMode) app.set('themeMode', data.themeMode);
    const saved = await app.save();
    return this.parseObjectToAppData(saved);
  }

  async deleteApp(appId: string): Promise<{ success: boolean; message: string; status: string }> {
    // Call the Cloud Function which sets status to "deleting" and starts the job
    // The job will: 1) Delete Dokku, 2) Delete related objects, 3) Delete app
    // Frontend receives updates via LiveQuery
    return await Parse.Cloud.run('requestAppDeletion', { appId });
  }

  private parseObjectToAppData(app: Parse.Object): AppData {
    const planObj = app.get('plan');
    let plan: AppPlanData | undefined;
    
    if (planObj) {
      plan = {
        id: planObj.id,
        appName: planObj.get('appName'),
        appDescription: planObj.get('appDescription'),
        appIdea: planObj.get('appIdea'),
        audience: planObj.get('audience'),
        scale: planObj.get('scale'),
        coreFlow: planObj.get('coreFlow'),
        keyFeatures: planObj.get('keyFeatures'),
        screens: planObj.get('screens'),
        features: planObj.get('features'),
        theme: planObj.get('theme'),
      };
    }
    
    const iconFile = app.get('icon');
    
    return {
      id: app.id!,
      name: app.get('name'),
      description: app.get('description'),
      icon: iconFile?.url(), // Get Parse.File URL
      subdomain: app.get('subdomain'),
      baseDomain: app.get('baseDomain'),
      deploymentStatus: app.get('deploymentStatus'),
      deploymentError: app.get('deploymentError'),
      dockerImageVersion: app.get('dockerImageVersion'),
      parseServerUrl: app.get('parseServerUrl'),
      themeId: app.get('themeId'),
      themeMode: app.get('themeMode'),
      containerRunning: app.get('containerRunning') ?? true, // Default true
      createdAt: app.get('createdAt'),
      updatedAt: app.get('updatedAt'),
      planId: planObj?.id,
      plan,
    };
  }

  // ============== Screens ==============

  async getScreens(appId: string): Promise<ScreenData[]> {
    const appQuery = new Parse.Query('App');
    const app = await appQuery.get(appId);
    const screensRelation = app.relation('screens');
    const screens = await screensRelation.query().ascending('createdAt').find();
    return screens.map(s => this.parseObjectToScreenData(s));
  }

  async createScreen(appId: string, data: { name: string; route: string; components?: any[]; rootViewStyle?: any }): Promise<ScreenData> {
    const AppScreen = Parse.Object.extend('AppScreen');
    const screen = new AppScreen();
    screen.set('name', data.name);
    screen.set('route', data.route);
    screen.set('components', data.components || []);
    if (data.rootViewStyle) screen.set('rootViewStyle', data.rootViewStyle);
    
    // Set role-based ACL
    this.setAppACL(screen, appId);
    
    const saved = await screen.save();
    
    // Add to app's screens relation
    const appQuery = new Parse.Query('App');
    const app = await appQuery.get(appId);
    const relation = app.relation('screens');
    relation.add(saved);
    await app.save();
    
    return this.parseObjectToScreenData(saved);
  }

  async getScreen(_appId: string, screenId: string): Promise<ScreenData> {
    const query = new Parse.Query('AppScreen');
    const screen = await query.get(screenId);
    return this.parseObjectToScreenData(screen);
  }

  async updateScreen(_appId: string, screenId: string, data: { name?: string; route?: string; components?: any[]; rootViewStyle?: any; lifecycleEvents?: any; stores?: string[] }): Promise<ScreenData> {
    const query = new Parse.Query('AppScreen');
    const screen = await query.get(screenId);
    if (data.name !== undefined) screen.set('name', data.name);
    if (data.route !== undefined) screen.set('route', data.route);
    if (data.components !== undefined) screen.set('components', data.components);
    if (data.rootViewStyle !== undefined) screen.set('rootViewStyle', data.rootViewStyle);
    if (data.lifecycleEvents !== undefined) screen.set('lifecycleEvents', data.lifecycleEvents);
    if (data.stores !== undefined) screen.set('storeNames', data.stores);
    const saved = await screen.save();
    return this.parseObjectToScreenData(saved);
  }

  async deleteScreen(appId: string, screenId: string): Promise<void> {
    const query = new Parse.Query('AppScreen');
    const screen = await query.get(screenId);
    
    // Remove from app's screens relation
    const appQuery = new Parse.Query('App');
    const app = await appQuery.get(appId);
    const relation = app.relation('screens');
    relation.remove(screen);
    await app.save();
    
    await screen.destroy();
  }

  private parseObjectToScreenData(screen: Parse.Object): ScreenData {
    return {
      id: screen.id!,
      name: screen.get('name'),
      route: screen.get('route'),
      components: screen.get('components') || [],
      rootViewStyle: screen.get('rootViewStyle'),
      lifecycleEvents: screen.get('lifecycleEvents'),
      stores: screen.get('storeNames'),
      createdAt: screen.get('createdAt'),
      updatedAt: screen.get('updatedAt'),
    };
  }

  // ============== Themes ==============

  async getThemes(appId: string): Promise<ThemeData[]> {
    const appQuery = new Parse.Query('App');
    const app = await appQuery.get(appId);
    const themesRelation = app.relation('themes');
    const themes = await themesRelation.query().find();
    return themes.map(t => this.parseObjectToThemeData(t));
  }

  async createTheme(appId: string, data: { name: string; theme: any; isDefault?: boolean }): Promise<ThemeData> {
    const AppTheme = Parse.Object.extend('AppTheme');
    const theme = new AppTheme();
    theme.set('name', data.name);
    theme.set('theme', data.theme);
    if (data.isDefault) theme.set('isDefault', true);
    
    // Set role-based ACL
    this.setAppACL(theme, appId);
    
    const saved = await theme.save();

    // Add to app's themes relation
    const appQuery = new Parse.Query('App');
    const app = await appQuery.get(appId);
    const relation = app.relation('themes');
    relation.add(saved);
    await app.save();

    return this.parseObjectToThemeData(saved);
  }

  async getTheme(_appId: string, themeId: string): Promise<ThemeData> {
    const query = new Parse.Query('AppTheme');
    const theme = await query.get(themeId);
    return this.parseObjectToThemeData(theme);
  }

  async updateTheme(_appId: string, themeId: string, data: { name?: string; theme?: any; isDefault?: boolean }): Promise<ThemeData> {
    const query = new Parse.Query('AppTheme');
    const theme = await query.get(themeId);
    if (data.name !== undefined) theme.set('name', data.name);
    if (data.theme !== undefined) theme.set('theme', data.theme);
    if (data.isDefault !== undefined) theme.set('isDefault', data.isDefault);
    const saved = await theme.save();
    return this.parseObjectToThemeData(saved);
  }

  async deleteTheme(appId: string, themeId: string): Promise<void> {
    const query = new Parse.Query('AppTheme');
    const theme = await query.get(themeId);
    
    // Remove from app's themes relation
    const appQuery = new Parse.Query('App');
    const app = await appQuery.get(appId);
    const relation = app.relation('themes');
    relation.remove(theme);
    await app.save();
    
    await theme.destroy();
  }

  private parseObjectToThemeData(theme: Parse.Object): ThemeData {
    return {
      id: theme.id!,
      name: theme.get('name'),
      theme: theme.get('theme'),
      isDefault: theme.get('isDefault'),
      createdAt: theme.get('createdAt'),
      updatedAt: theme.get('updatedAt'),
    };
  }

  // ============== Data Stores ==============

  async getDataStores(appId: string) {
    const appQuery = new Parse.Query('App');
    const app = await appQuery.get(appId);
    const relation = app.relation('dataStores');
    const stores = await relation.query().find();
    return stores.map(s => ({
      id: s.id!,
      name: s.get('name'),
      description: s.get('description'),
      draftCode: s.get('draftCode'),
      publishedCode: s.get('publishedCode'),
      typeMap: s.get('typeMap'),
      status: s.get('status'),
      createdAt: s.get('createdAt'),
      updatedAt: s.get('updatedAt'),
    }));
  }

  async getDataStore(_appId: string, storeId: string) {
    const query = new Parse.Query('AppDataStore');
    const store = await query.get(storeId);
    return {
      id: store.id!,
      name: store.get('name'),
      description: store.get('description'),
      draftCode: store.get('draftCode'),
      publishedCode: store.get('publishedCode'),
      typeMap: store.get('typeMap'),
      status: store.get('status'),
    };
  }

  async createDataStore(appId: string, data: { name: string; description: string }) {
    // Check if a store with this name already exists for this app
    const checkAppQuery = new Parse.Query('App');
    const checkApp = await checkAppQuery.get(appId);
    const existingStoresRelation = checkApp.relation('dataStores');
    const existingQuery = existingStoresRelation.query();
    existingQuery.equalTo('name', data.name);
    const existingStore = await existingQuery.first();
    
    if (existingStore) {
      throw new Error(`A data store named "${data.name}" already exists. Please use a different name.`);
    }
    
    const AppDataStore = Parse.Object.extend('AppDataStore');
    const store = new AppDataStore();
    store.set('name', data.name);
    store.set('description', data.description);
    store.set('status', 'draft');
    
    // Set role-based ACL
    this.setAppACL(store, appId);
    
    const saved = await store.save();

    // Add to app's dataStores relation
    const appQuery = new Parse.Query('App');
    const app = await appQuery.get(appId);
    const relation = app.relation('dataStores');
    relation.add(saved);
    await app.save();

    return {
      id: saved.id!,
      name: saved.get('name'),
      description: saved.get('description'),
      status: saved.get('status'),
    };
  }

  async updateDataStore(_appId: string, storeId: string, data: { draftCode: string }) {
    const query = new Parse.Query('AppDataStore');
    const store = await query.get(storeId);
    store.set('draftCode', data.draftCode);
    const saved = await store.save();
    return {
      id: saved.id!,
      draftCode: saved.get('draftCode'),
    };
  }

  async deleteDataStore(appId: string, storeId: string): Promise<void> {
    const query = new Parse.Query('AppDataStore');
    const store = await query.get(storeId);
    
    const appQuery = new Parse.Query('App');
    const app = await appQuery.get(appId);
    const relation = app.relation('dataStores');
    relation.remove(store);
    await app.save();
    
    await store.destroy();
  }

  async publishDataStore(_appId: string, storeId: string) {
    // Call cloud function which validates TypeScript and extracts typeMap
    const result = await Parse.Cloud.run('publishDataStore', { storeId });
    return {
      dataStore: {
        id: result.dataStore.id,
        status: result.dataStore.status,
        publishedCode: result.dataStore.publishedCode,
        typeMap: result.dataStore.typeMap,
      }
    };
  }

  async reviewDataStore(_appId: string, storeId: string) {
    // This would typically call an AI to review the code
    // For now, return the current code
    const query = new Parse.Query('AppDataStore');
    const store = await query.get(storeId);
    return {
      review: {
        improvedCode: store.get('draftCode'),
        suggestions: [],
      }
    };
  }

  async applyReview(_appId: string, storeId: string, data: { improvedCode: string }) {
    const query = new Parse.Query('AppDataStore');
    const store = await query.get(storeId);
    store.set('draftCode', data.improvedCode);
    const saved = await store.save();
    return {
      dataStore: {
        id: saved.id!,
        draftCode: saved.get('draftCode'),
      }
    };
  }

  async getDataStoreChat(_appId: string, _storeId: string) {
    // For now, return empty messages - chat will be stored in a separate class
    return { messages: [] };
  }

  async sendDataStoreChatMessage(_appId: string, _storeId: string, data: { content: string; currentCode: string }) {
    // Call AI chat function
    const result = await parseService.dataStoreChatResponse(
      '', // storeName - would need to fetch
      data.currentCode,
      [{ role: 'user', content: data.content }]
    );
    
    return {
      message: { role: 'assistant', content: result.content || '' },
      improvedCode: result.improvedCode,
    };
  }

  async clearDataStoreChat(_appId: string, _storeId: string): Promise<void> {
    // No-op for now since chat is ephemeral
  }

  // ============== AI (Cloud Functions) ==============

  async generateStyle(data: { prompt: string; componentType: string; currentStyle?: any }) {
    return await Parse.Cloud.run('generateStyle', data);
  }

  async refinePrompt(prompt: string) {
    return await Parse.Cloud.run('refinePrompt', { prompt });
  }

  async generateImage(data: { prompt: string; width?: number; height?: number }) {
    return await Parse.Cloud.run('generateImage', data) as { base64: string; url: string; objectId: string };
  }

  async searchIcons(data: { query?: string; category?: string; limit?: number }) {
    return await Parse.Cloud.run('searchIcons', data);
  }

  async generateDataStore(storeName: string, description: string) {
    return await Parse.Cloud.run('generateDataStore', { storeName, description });
  }

  async dataStoreChatResponse(storeName: string, currentCode: string, messages: Array<{ role: string; content: string }>) {
    return await Parse.Cloud.run('dataStoreChatResponse', { storeName, currentCode, messages });
  }

  // ============== Snapshots (Cloud Functions) ==============

  async createSnapshot(appId: string, message: string) {
    return await Parse.Cloud.run('createSnapshot', { appId, message });
  }

  async listSnapshots(appId: string) {
    return await Parse.Cloud.run('listSnapshots', { appId });
  }

  async restoreSnapshot(appId: string, snapshotId: string, hard: boolean = false) {
    return await Parse.Cloud.run('restoreSnapshot', { appId, snapshotId, hard });
  }

  // ============== Deployment (Cloud Functions) ==============

  async getDeploymentStatus(appId: string) {
    return await Parse.Cloud.run('getDeploymentStatus', { appId });
  }

  async triggerDeployment(appId: string) {
    return await Parse.Cloud.run('triggerDeployment', { appId });
  }

  async getAppLogs(appId: string, limit = 100, since?: number) {
    return await Parse.Cloud.run('getAppLogs', { appId, limit, since });
  }

  async clearAppLogs(appId: string) {
    return await Parse.Cloud.run('clearAppLogs', { appId });
  }

  // ============== Container Control ==============

  async getContainerStatus(appId: string): Promise<{ running: boolean; deployed: boolean; error?: string }> {
    return await Parse.Cloud.run('getContainerStatus', { appId });
  }

  async containerStart(appId: string): Promise<{ success: boolean; message: string }> {
    return await Parse.Cloud.run('containerStart', { appId });
  }

  async containerStop(appId: string): Promise<{ success: boolean; message: string }> {
    return await Parse.Cloud.run('containerStop', { appId });
  }

  async containerRestart(appId: string): Promise<{ success: boolean; message: string }> {
    return await Parse.Cloud.run('containerRestart', { appId });
  }

  // ============== Permissions ==============

  async getAppPermissions(appId: string) {
    return await Parse.Cloud.run('getAppPermissions', { appId });
  }

  async grantPermission(appId: string, data: { userEmail: string; permission: 'view' | 'edit' }) {
    return await Parse.Cloud.run('grantPermission', {
      appId,
      userEmail: data.userEmail,
      permission: data.permission,
    });
  }

  async updatePermission(appId: string, permissionId: string, permission: 'view' | 'edit') {
    return await Parse.Cloud.run('updatePermission', {
      appId,
      permissionId,
      permission,
    });
  }

  async revokePermission(appId: string, permissionId: string): Promise<void> {
    await Parse.Cloud.run('revokePermission', { appId, permissionId });
  }

  async acceptPermissionInvitations(): Promise<{ accepted: number }> {
    return await Parse.Cloud.run('acceptPermissionInvitation');
  }

  // ============== Chat ==============

  async getChatHistory(appId: string, options?: { limit?: number; beforeDate?: Date }) {
    const limit = options?.limit || 50;
    
    // Query by app pointer
    const appPointer = Parse.Object.extend('App').createWithoutData(appId);
    const chatQuery = new Parse.Query('ChatMessage');
    chatQuery.equalTo('app', appPointer);
    chatQuery.descending('createdAt'); // Get newest first for pagination
    chatQuery.limit(limit);
    
    // If beforeDate provided, get messages older than that
    if (options?.beforeDate) {
      chatQuery.lessThan('createdAt', options.beforeDate);
    }
    
    const messages = await chatQuery.find();
    
    // Reverse to get chronological order (oldest first)
    const chronologicalMessages = messages.reverse();
    
    return {
      messages: chronologicalMessages.map(m => ({
        id: m.id!,
        role: m.get('role'),
        content: m.get('content'),
        actions: m.get('actions') || null,
        createdAt: m.get('createdAt'),
      })),
      hasMore: messages.length === limit,
    };
  }

  // ============== Agent ==============

  async agentGetSession(appId: string) {
    return await Parse.Cloud.run('agentGetSession', { appId });
  }

  async agentChat(
    appId: string, 
    message: string, 
    appContext?: any, 
    confirmed?: boolean, 
    conversationHistory?: { role: string; content: string }[],
    images?: Array<{ url: string; name: string; type: string; size: number; width?: number; height?: number }>,
    modelId?: string
  ) {
    return await Parse.Cloud.run('agentChat', {
      appId,
      message,
      appContext,
      confirmed,
      conversationHistory,
      images,
      modelId,
    });
  }

  async agentClearSession(appId: string) {
    return await Parse.Cloud.run('agentClearSession', { appId });
  }

  async agentContinue(
    appId: string, 
    toolResults: any[], 
    appContext?: any, 
    conversationHistory?: { role: string; content: string }[],
    appLogs?: { level: string; args: string[]; timestamp: string }[],
    modelId?: string
  ) {
    return await Parse.Cloud.run('agentContinue', {
      appId,
      toolResults,
      appContext,
      conversationHistory,
      appLogs,
      modelId,
    });
  }

  async agentGetAppLogs(appId: string, limit = 20) {
    return await Parse.Cloud.run('agentGetAppLogs', { appId, limit });
  }

  async agentGetDokkuLogs(appId: string, lines = 100) {
    return await Parse.Cloud.run('agentGetDokkuLogs', { appId, lines });
  }

  async agentGetNavigationMap(appId: string) {
    return await Parse.Cloud.run('agentGetNavigationMap', { appId });
  }

  async agentBuildCheck(appId: string) {
    return await Parse.Cloud.run('agentBuildCheck', { appId });
  }

  async agentLint(appId: string, path?: string) {
    return await Parse.Cloud.run('agentLint', { appId, path });
  }

  async agentGetDatabaseSchema(appId: string) {
    return await Parse.Cloud.run('agentGetDatabaseSchema', { appId });
  }

  async agentQueryDatabase(appId: string, params: {
    className: string;
    where?: Record<string, any>;
    limit?: number;
    skip?: number;
    order?: string;
    keys?: string;
    include?: string;
  }) {
    return await Parse.Cloud.run('agentQueryDatabase', { appId, ...params });
  }

  // ============== Screenshots ==============

  async saveScreenshot(appId: string, imageData: string, screenName: string, width: number, height: number) {
    return await Parse.Cloud.run('saveScreenshot', { appId, imageData, screenName, width, height });
  }

  async getScreenshots(appId: string, limit = 10) {
    return await Parse.Cloud.run('getScreenshots', { appId, limit });
  }

  async deleteScreenshot(appId: string, screenshotId: string) {
    return await Parse.Cloud.run('deleteScreenshot', { appId, screenshotId });
  }

  // ============== Image Upload ==============

  async uploadImageForChat(_appId: string, file: File): Promise<{ url: string; name: string; type: string; size: number; width?: number; height?: number }> {
    // Convert file to Parse.File
    const parseFile = new Parse.File(file.name, file);
    await parseFile.save();

    // Try to get image dimensions
    let width: number | undefined;
    let height: number | undefined;
    
    if (file.type.startsWith('image/')) {
      try {
        const dimensions = await new Promise<{ width: number; height: number }>((resolve) => {
          const img = new Image();
          img.onload = () => resolve({ width: img.width, height: img.height });
          img.onerror = () => resolve({ width: 0, height: 0 });
          img.src = URL.createObjectURL(file);
        });
        width = dimensions.width;
        height = dimensions.height;
      } catch (error) {
        console.warn('Failed to get image dimensions:', error);
      }
    }

    return {
      url: parseFile.url()!,
      name: file.name,
      type: file.type,
      size: file.size,
      width,
      height,
    };
  }

  async getComponentReference(components: string[]): Promise<Record<string, any>> {
    return await Parse.Cloud.run('getComponentReference', { components });
  }

  async getExpoPluginReference(plugins: string[]): Promise<Record<string, any>> {
    return await Parse.Cloud.run('getExpoPluginReference', { plugins });
  }

  // ============== Custom Components ==============

  async getCustomComponents(appId: string) {
    const appQuery = new Parse.Query('App');
    const app = await appQuery.get(appId);
    const relation = app.relation('customComponents');
    const components = await relation.query().find();
    return components.map(c => ({
      id: c.id!,
      name: c.get('name'),
      draftCode: c.get('draftCode'),
      publishedCode: c.get('publishedCode'),
      packages: c.get('packages'),
      properties: c.get('properties') || [],
      acceptsChildren: c.get('acceptsChildren') || false,
      createdAt: c.get('createdAt'),
    }));
  }

  async createCustomComponent(appId: string, data: { 
    name: string; 
    draftCode: string; 
    packages?: any[]; 
    properties?: any[];
    acceptsChildren?: boolean;
  }) {
    const AppCustomComponent = Parse.Object.extend('AppCustomComponent');
    const component = new AppCustomComponent();
    component.set('name', data.name);
    component.set('draftCode', data.draftCode);
    // publishedCode is set separately when user publishes
    component.set('packages', data.packages || []);
    component.set('properties', data.properties || []);
    component.set('acceptsChildren', data.acceptsChildren || false);
    
    // Set role-based ACL
    this.setAppACL(component, appId);
    
    const saved = await component.save();

    // Add to app's customComponents relation
    const appQuery = new Parse.Query('App');
    const app = await appQuery.get(appId);
    const relation = app.relation('customComponents');
    relation.add(saved);
    await app.save();

    return {
      id: saved.id!,
      name: saved.get('name'),
      draftCode: saved.get('draftCode'),
      properties: saved.get('properties'),
      acceptsChildren: saved.get('acceptsChildren'),
    };
  }

  async updateCustomComponent(_appId: string, componentId: string, data: {
    name?: string;
    draftCode?: string;
    packages?: any[];
    properties?: any[];
    acceptsChildren?: boolean;
  }) {
    const query = new Parse.Query('AppCustomComponent');
    const component = await query.get(componentId);
    
    if (data.name !== undefined) component.set('name', data.name);
    if (data.draftCode !== undefined) component.set('draftCode', data.draftCode);
    if (data.packages !== undefined) component.set('packages', data.packages);
    if (data.properties !== undefined) component.set('properties', data.properties);
    if (data.acceptsChildren !== undefined) component.set('acceptsChildren', data.acceptsChildren);
    
    const saved = await component.save();

    return {
      id: saved.id!,
      name: saved.get('name'),
      draftCode: saved.get('draftCode'),
      properties: saved.get('properties'),
      acceptsChildren: saved.get('acceptsChildren'),
    };
  }

  async deleteCustomComponent(appId: string, componentId: string): Promise<void> {
    const query = new Parse.Query('AppCustomComponent');
    const component = await query.get(componentId);
    
    const appQuery = new Parse.Query('App');
    const app = await appQuery.get(appId);
    const relation = app.relation('customComponents');
    relation.remove(component);
    await app.save();
    
    await component.destroy();
  }

  async publishCustomComponent(_appId: string, componentId: string): Promise<{
    id: string;
    publishedCode: string;
  }> {
    const query = new Parse.Query('AppCustomComponent');
    const component = await query.get(componentId);
    
    const draftCode = component.get('draftCode');
    if (!draftCode) {
      throw new Error('No draft code to publish');
    }
    
    component.set('publishedCode', draftCode);
    const saved = await component.save();
    
    return {
      id: saved.id!,
      publishedCode: saved.get('publishedCode'),
    };
  }

  // ============== App Config (GitHub) ==============

  async getAppConfig(appId: string) {
    const query = new Parse.Query('App');
    const app = await query.get(appId);
    const subdomain = app.get('subdomain');
    const baseDomain = app.get('baseDomain');
    const appUrl = subdomain && baseDomain ? `https://${subdomain}.${baseDomain}` : '';
    return {
      config: {
        githubRepoUrl: app.get('githubRepoUrl') || '',
        hasGithubToken: !!app.get('githubToken'),
        subdomain,
        baseDomain,
        parseAppId: app.get('parseAppId'),
        parseServerUrl: app.get('parseServerUrl'),
        parseDashboardUser: app.get('parseDashboardUser'),
        parseDashboardPass: app.get('parseDashboardPass'),
        appUrl,
        dashboardUrl: appUrl ? `${appUrl}/be/dashboard` : '',
        deploymentStatus: app.get('deploymentStatus') || 'unknown',
      }
    };
  }

  async updateGitHubConfig(appId: string, repoUrl: string, githubToken: string) {
    const query = new Parse.Query('App');
    const app = await query.get(appId);
    app.set('githubRepoUrl', repoUrl);
    app.set('githubToken', githubToken);
    await app.save();
    return { success: true };
  }

  async deleteGitHubConfig(appId: string) {
    const query = new Parse.Query('App');
    const app = await query.get(appId);
    app.unset('githubRepoUrl');
    app.unset('githubToken');
    await app.save();
    return { success: true };
  }

  async pushToGitHub(appId: string): Promise<{ message: string; forced: boolean }> {
    const result = await Parse.Cloud.run('pushToGitHub', { appId });
    return {
      message: result.message || 'Pushed successfully',
      forced: result.forced || false,
    };
  }

  // ============== Password Reset ==============

  async resetPassword(_token: string, _newPassword: string) {
    // Parse doesn't use tokens for password reset in the same way
    // This is handled by Parse's built-in password reset flow
    throw new Error('Password reset is handled by Parse email flow');
  }

  // ============== App Logs ==============

  async saveAppLog(appId: string, log: { level: string; args: string[]; timestamp: number }) {
    return await Parse.Cloud.run('addAppLog', {
      appId,
      level: log.level,
      args: log.args,
      timestamp: log.timestamp,
    });
  }

  // ============== Snapshots (Aliases) ==============

  async revertToSnapshot(appId: string, snapshotId: string, hard: boolean = false) {
    return await this.restoreSnapshot(appId, snapshotId, hard);
  }

  // ============== AI Models ==============

  async getAvailableModels(): Promise<{
    agent: Array<{ id: string; name: string; provider: string }>;
    text: Array<{ id: string; name: string; provider: string }>;
    image: Array<{ id: string; name: string; provider: string }>;
    defaults: { agent: string; text: string; image: string };
    userPreferences: { agent: string; text: string; image: string };
  }> {
    return await Parse.Cloud.run('getAvailableModels');
  }

  async setPreferredModel(
    type: 'agent' | 'text' | 'image',
    modelId: string
  ): Promise<{ success: boolean }> {
    return await Parse.Cloud.run('setPreferredModel', { type, modelId });
  }

  async getAgentConfig(): Promise<{
    maxIterations: number;
    repetitiveLoopThreshold: number;
    maxTokens: number;
    reasoningEffort: string;
  }> {
    return await Parse.Cloud.run('getAgentConfig');
  }

  // ============== Chat Messages ==============

  async saveChatMessage(
    appId: string,
    message: {
      role: 'user' | 'assistant' | 'system';
      content: string;
      type?: 'text' | 'tool_call' | 'tool_denied';
      tool?: {
        name: string;
        params: Record<string, any>;
        status: 'pending' | 'queued' | 'approved' | 'denied' | 'executed' | 'failed' | 'cancelled';
        result?: any;
        error?: string;
      };
      toolCalls?: any[];
      plan?: any;
      actions?: any[];
    }
  ): Promise<{
    id: string;
    role: string;
    content: string;
    type: string;
    tool?: any;
    createdAt: Date;
  }> {
    return await Parse.Cloud.run('saveChatMessage', { appId, message });
  }

  async getChatMessages(
    appId: string,
    limit = 100
  ): Promise<{
    messages: Array<{
      id: string;
      role: 'user' | 'assistant' | 'system';
      content: string;
      type: 'text' | 'tool_call' | 'tool_denied';
      tool?: {
        name: string;
        params: Record<string, any>;
        status: 'pending' | 'queued' | 'approved' | 'denied' | 'executed' | 'failed' | 'cancelled';
        result?: any;
        error?: string;
      };
      toolCalls?: any[];
      plan?: any;
      actions?: any[];
      createdAt: Date;
    }>;
    hasMore: boolean;
  }> {
    return await Parse.Cloud.run('getChatMessages', { appId, limit });
  }

  async updateChatMessage(
    messageId: string,
    updates: {
      tool?: {
        name: string;
        params: Record<string, any>;
        status: 'pending' | 'queued' | 'approved' | 'denied' | 'executed' | 'failed' | 'cancelled';
        result?: any;
        error?: string;
      };
      content?: string;
      type?: string;
    }
  ): Promise<{
    id: string;
    role: string;
    content: string;
    type: string;
    tool?: any;
    createdAt: Date;
    updatedAt: Date;
  }> {
    return await Parse.Cloud.run('updateChatMessage', { messageId, updates });
  }

  async clearChatMessages(appId: string): Promise<{ deleted: number }> {
    return await Parse.Cloud.run('clearChatMessages', { appId });
  }

  // ============== Ordo Planner ==============

  async ordoChat(
    sessionId?: string,
    message?: string,
    cardResponse?: any,
    planId?: string
  ): Promise<{
    planId: string;
    iconUrl?: string | null;
    message: {
      id: string;
      role: 'assistant';
      content: string;
      cards: any[] | null;
      createdAt: Date;
    };
    plan: any | null;
    isComplete: boolean;
  }> {
    return await Parse.Cloud.run('ordoChat', { sessionId, message, cardResponse, planId });
  }

  async ordoGetSession(sessionId: string): Promise<{
    plan: any | null;
    messages: any[];
  }> {
    return await Parse.Cloud.run('ordoGetSession', { sessionId });
  }

  async ordoGetPlan(planId: string): Promise<any> {
    return await Parse.Cloud.run('ordoGetPlan', { planId });
  }

  async ordoLinkPlanToUser(planId: string): Promise<{
    success: boolean;
    planId: string;
    appName?: string;
    appIdea?: string;
    screens?: any[];
    features?: any[];
    theme?: any;
  }> {
    return await Parse.Cloud.run('ordoLinkPlanToUser', { planId });
  }

  async ordoClearSession(sessionId: string): Promise<{ success: boolean }> {
    return await Parse.Cloud.run('ordoClearSession', { sessionId });
  }

  async ordoStartNewPlan(): Promise<{ planId: string; sessionId: string; status: string }> {
    return await Parse.Cloud.run('ordoStartNewPlan');
  }

  async ordoGetUserPlans(): Promise<Array<{
    id: string;
    appName?: string;
    appIdea?: string;
    appIcon?: string;
    screens?: any[];
    features?: any[];
    theme?: any;
    createdAt: Date;
    updatedAt: Date;
  }>> {
    return await Parse.Cloud.run('ordoGetUserPlans');
  }

  async ordoLinkPlanToApp(planId: string, appId: string): Promise<{ success: boolean }> {
    return await Parse.Cloud.run('ordoLinkPlanToApp', { planId, appId });
  }

  async ordoDeletePlan(planId: string): Promise<{ success: boolean }> {
    return await Parse.Cloud.run('ordoDeletePlan', { planId });
  }

  // ============== Templates ==============

  async createOrUpdateTemplate(data: {
    appId: string;
    title: string;
    description?: string;
    keywords?: string[];
    category: string;
    updateCode?: boolean;
  }): Promise<{
    template: any;
    isNew: boolean;
    version: number;
  }> {
    return await Parse.Cloud.run('createOrUpdateTemplate', data);
  }

  async uploadTemplateImage(templateId: string, imageBase64: string, fileName: string): Promise<{
    success: boolean;
    imageUrl: string;
  }> {
    return await Parse.Cloud.run('uploadTemplateImage', { templateId, imageBase64, fileName });
  }

  async getMyTemplate(appId: string): Promise<{
    template: {
      id: string;
      title: string;
      description: string;
      keywords: string[];
      category: string;
      displayImage?: string;
      version: number;
      isApproved: boolean;
      createdAt: Date;
      updatedAt: Date;
    } | null;
  }> {
    return await Parse.Cloud.run('getMyTemplate', { appId });
  }

  async getTemplate(templateId: string): Promise<{
    template: {
      id: string;
      title: string;
      description: string;
      keywords: string[];
      category: string;
      displayImage?: string;
      version: number;
      author: {
        id: string;
        displayName?: string;
        avatar?: string;
      };
      createdAt: Date;
      updatedAt: Date;
    };
  }> {
    const query = new Parse.Query('AppTemplate');
    query.include('author');
    const template = await query.get(templateId);
    
    const author = template.get('author');
    return {
      template: {
        id: template.id!,
        title: template.get('title'),
        description: template.get('description'),
        keywords: template.get('keywords') || [],
        category: template.get('category'),
        displayImage: template.get('displayImage')?.url(),
        version: template.get('version'),
        author: {
          id: author?.id,
          displayName: author?.get('displayName'),
          avatar: author?.get('avatar'),
        },
        createdAt: template.get('createdAt'),
        updatedAt: template.get('updatedAt'),
      },
    };
  }

  async getTemplateCategories(): Promise<{ categories: string[] }> {
    return await Parse.Cloud.run('getTemplateCategories');
  }

  async createAppFromTemplate(templateId: string, name: string, subdomain: string, description?: string, couponCode?: string): Promise<{
    success: boolean;
    appId: string;
    appName: string;
    subdomain: string;
    baseDomain: string;
    deploymentStatus: string;
    summary: {
      screens: number;
      dataStores: number;
      themes: number;
      customComponents: number;
    };
  }> {
    return await Parse.Cloud.run('createAppFromTemplate', { templateId, name, subdomain, description, couponCode });
  }

  /**
   * Fetch public templates (approved templates with public read access)
   * Uses Parse SDK directly since ACL handles visibility
   */
  async getPublicTemplates(): Promise<Array<{
    id: string;
    title: string;
    description: string;
    keywords: string[];
    category: string;
    displayImage?: string;
    version: number;
    author: {
      id: string;
      displayName?: string;
      avatar?: string;
    };
    createdAt: Date;
    updatedAt: Date;
  }>> {
    const query = new Parse.Query('AppTemplate');
    query.include('author');
    query.descending('createdAt');
    query.limit(50);
    
    // ACL will automatically filter - only public read templates will be returned
    const templates = await query.find();
    
    return templates.map(t => ({
      id: t.id!,
      title: t.get('title'),
      description: t.get('description'),
      keywords: t.get('keywords') || [],
      category: t.get('category'),
      displayImage: t.get('displayImage')?.url(),
      version: t.get('version'),
      author: {
        id: t.get('author')?.id,
        displayName: t.get('author')?.get('displayName'),
        avatar: t.get('author')?.get('avatar'),
      },
      createdAt: t.get('createdAt'),
      updatedAt: t.get('updatedAt'),
    }));
  }
}

export const parseService = new ParseService();
export { Parse };

