import { makeAutoObservable, runInAction } from 'mobx';
import Parse from 'parse';
import { parseService } from '../services/ParseService';

export interface AppPlan {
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

export interface App {
  _id: string;
  name: string;
  description: string;
  icon?: string; // Parse.File URL
  themeId?: string;
  themeMode: 'light' | 'dark';
  permission: 'owner' | 'edit' | 'view';
  isShared: boolean;
  deploymentStatus?: 'local' | 'pending' | 'deploying' | 'deployed' | 'failed' | 'deleting';
  dockerImageVersion?: string;
  appUrl?: string;
  containerRunning?: boolean; // Default true, updated when user starts/stops container
  createdAt: string;
  updatedAt: string;
  // Plan data (if app was created from a plan)
  planId?: string;
  plan?: AppPlan;
}

export interface AppPermission {
  _id: string;
  appId: string;
  userEmail: string;
  userId?: string;
  permission: 'view' | 'edit';
  grantedBy: string;
  createdAt: string;
  updatedAt: string;
}

class AppStore {
  apps: App[] = [];
  currentApp: App | null = null;
  currentAppPermission: 'owner' | 'edit' | 'view' | null = null;
  appPermissions: AppPermission[] = [];
  isLoading: boolean = false;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private liveQuerySubscription: any = null;

  constructor() {
    makeAutoObservable(this);
  }

  /**
   * Initialize LiveQuery subscription for real-time app updates
   */
  async initLiveQuery() {
    if (this.liveQuerySubscription) return;

    try {
      const user = Parse.User.current();
      if (!user) return;

      // Subscribe to App class for current user's apps
      const AppClass = Parse.Object.extend('App');
      const query = new Parse.Query(AppClass);
      query.equalTo('owner', user);

      this.liveQuerySubscription = await query.subscribe();

      // Handle app updates (e.g., deploymentStatus, containerRunning changes)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.liveQuerySubscription.on('update', (object: any) => {
        runInAction(() => {
          const appId = object.id;
          const app = this.apps.find(a => a._id === appId);
          if (app) {
            app.deploymentStatus = object.get('deploymentStatus');
            app.containerRunning = object.get('containerRunning') ?? true;
            const subdomain = object.get('subdomain');
            const baseDomain = object.get('baseDomain');
            if (subdomain && baseDomain) {
              app.appUrl = `https://${subdomain}.${baseDomain}`;
            }
          }
          // Also update currentApp if it's the same
          if (this.currentApp && this.currentApp._id === appId) {
            this.currentApp.deploymentStatus = object.get('deploymentStatus');
            this.currentApp.containerRunning = object.get('containerRunning') ?? true;
            const subdomain = object.get('subdomain');
            const baseDomain = object.get('baseDomain');
            if (subdomain && baseDomain) {
              this.currentApp.appUrl = `https://${subdomain}.${baseDomain}`;
            }
          }
        });
      });

      // Handle app deletion
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.liveQuerySubscription.on('delete', (object: any) => {
        runInAction(() => {
          const appId = object.id;
          this.apps = this.apps.filter(a => a._id !== appId);
          if (this.currentApp?._id === appId) {
            this.currentApp = null;
            this.currentAppPermission = null;
          }
        });
      });

      // Handle new apps (if created from another device)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.liveQuerySubscription.on('create', (object: any) => {
        runInAction(() => {
          const newApp = this.parseAppToApp({
            id: object.id,
            name: object.get('name'),
            description: object.get('description'),
            icon: object.get('icon')?.url(), // Get Parse.File URL
            themeId: object.get('themeId'),
            themeMode: object.get('themeMode'),
            deploymentStatus: object.get('deploymentStatus'),
            containerRunning: object.get('containerRunning') ?? true,
            subdomain: object.get('subdomain'),
            baseDomain: object.get('baseDomain'),
            createdAt: object.get('createdAt'),
            updatedAt: object.get('updatedAt'),
          }, 'owner', false);
          
          // Only add if not already in list
          if (!this.apps.find(a => a._id === newApp._id)) {
            this.apps.unshift(newApp);
          }
        });
      });

    } catch (error) {
      console.error('Failed to initialize LiveQuery:', error);
    }
  }

  /**
   * Disconnect LiveQuery subscription
   */
  disconnectLiveQuery() {
    if (this.liveQuerySubscription) {
      this.liveQuerySubscription.unsubscribe();
      this.liveQuerySubscription = null;
    }
  }

  private parseAppToApp(app: any, permission: 'owner' | 'edit' | 'view' = 'owner', isShared: boolean = false): App {
    return {
      _id: app.id,
      name: app.name,
      description: app.description || '',
      icon: app.icon, // Parse.File URL
      themeId: app.themeId,
      themeMode: app.themeMode || 'light',
      permission,
      isShared,
      deploymentStatus: app.deploymentStatus,
      dockerImageVersion: app.dockerImageVersion,
      appUrl: app.subdomain && app.baseDomain ? `https://${app.subdomain}.${app.baseDomain}` : undefined,
      containerRunning: app.containerRunning ?? true, // Default true
      createdAt: app.createdAt?.toISOString?.() || app.createdAt,
      updatedAt: app.updatedAt?.toISOString?.() || app.updatedAt,
      // Include plan data if available
      planId: app.planId,
      plan: app.plan,
    };
  }

  async fetchApps() {
    try {
      runInAction(() => {
        this.isLoading = true;
      });
      
      const ownedApps = await parseService.getApps();
      const sharedApps = await parseService.getSharedApps();
      
      runInAction(() => {
        this.apps = [
          ...ownedApps.map(a => this.parseAppToApp(a, 'owner', false)),
          ...sharedApps.map((a: any) => this.parseAppToApp(a, a.permission || 'view', true)),
        ];
      });

      // Initialize LiveQuery after fetching apps
      await this.initLiveQuery();
    } catch (error) {
      console.error('Failed to fetch apps:', error);
      throw error;
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  }

  async createApp(name: string, subdomain: string, description?: string, planId?: string, couponCode?: string) {
    try {
      const app = await parseService.createApp({ name, subdomain, description, planId, couponCode });
      // Don't add to list here - LiveQuery 'create' event will handle it
      // This prevents duplicate apps from appearing
      return this.parseAppToApp(app, 'owner', false);
    } catch (error: any) {
      if (error.message) {
        throw new Error(error.message);
      }
      throw error;
    }
  }

  async retryDeployment(appId: string) {
    try {
      await parseService.triggerDeployment(appId);
      runInAction(() => {
        const app = this.apps.find(a => a._id === appId);
        if (app) {
          app.deploymentStatus = 'pending';
        }
      });
    } catch (error: any) {
      if (error.message) {
        throw new Error(error.message);
      }
      throw error;
    }
  }

  get ownedAppsCount(): number {
    return this.apps.filter(app => !app.isShared).length;
  }

  async selectApp(appId: string) {
    try {
      const app = await parseService.getApp(appId);
      const existingApp = this.apps.find(a => a._id === appId);
      const permission = existingApp?.permission || 'owner';
      const isShared = existingApp?.isShared || false;
      
      runInAction(() => {
        this.currentApp = this.parseAppToApp(app, permission, isShared);
        this.currentAppPermission = permission;
      });
      
      // Load theme for this app
      const { themeStore } = await import('./ThemeStore');
      await themeStore.loadAppTheme(appId, app.themeId || 'default', app.themeMode || 'light');
    } catch (error) {
      console.error('Failed to select app:', error);
      throw error;
    }
  }

  async updateApp(appId: string, updates: { name?: string; description?: string; themeId?: string; themeMode?: 'light' | 'dark' }) {
    try {
      const app = await parseService.updateApp(appId, updates);
      const existingApp = this.apps.find(a => a._id === appId);
      runInAction(() => {
        this.currentApp = this.parseAppToApp(app, existingApp?.permission || 'owner', existingApp?.isShared || false);
      });
      await this.fetchApps(); // Refresh list
    } catch (error) {
      throw error;
    }
  }

  async deleteApp(appId: string) {
    try {
      // Optimistic update: Set deployment status to 'deleting' immediately
      runInAction(() => {
        const app = this.apps.find(a => a._id === appId);
        if (app) {
          app.deploymentStatus = 'deleting';
        }
        if (this.currentApp?._id === appId) {
          this.currentApp.deploymentStatus = 'deleting';
        }
      });

      await parseService.deleteApp(appId);
      
      // Don't remove from list here - LiveQuery 'delete' event will handle
      // removal when the app is actually deleted from MongoDB
    } catch (error) {
      console.error('App deletion failed:', error);
      // Revert optimistic update on error
      runInAction(() => {
        const app = this.apps.find(a => a._id === appId);
        if (app) {
          app.deploymentStatus = app.appUrl ? 'deployed' : 'failed';
        }
        if (this.currentApp?._id === appId) {
          this.currentApp.deploymentStatus = this.currentApp.appUrl ? 'deployed' : 'failed';
        }
      });
      throw error;
    }
  }

  async fetchPermissions(appId: string) {
    try {
      const permissions = await parseService.getAppPermissions(appId);
      runInAction(() => {
        this.appPermissions = permissions.map((p: any) => ({
          _id: p.id,
          appId,
          userEmail: p.userEmail,
          permission: p.permission,
          grantedBy: '',
          createdAt: p.createdAt?.toISOString?.() || p.createdAt,
          updatedAt: p.createdAt?.toISOString?.() || p.createdAt,
        }));
      });
    } catch (error) {
      console.error('Failed to fetch permissions:', error);
      throw error;
    }
  }

  async grantPermission(appId: string, userEmail: string, permission: 'view' | 'edit') {
    try {
      await parseService.grantPermission(appId, { userEmail, permission });
      await this.fetchPermissions(appId); // Refresh list
    } catch (error) {
      throw error;
    }
  }

  async updatePermission(appId: string, permissionId: string, permission: 'view' | 'edit') {
    try {
      await parseService.updatePermission(appId, permissionId, permission);
      await this.fetchPermissions(appId); // Refresh list
    } catch (error) {
      throw error;
    }
  }

  async revokePermission(appId: string, permissionId: string) {
    try {
      await parseService.revokePermission(appId, permissionId);
      await this.fetchPermissions(appId); // Refresh list
    } catch (error) {
      throw error;
    }
  }

  get canEdit(): boolean {
    return this.currentAppPermission === 'owner' || this.currentAppPermission === 'edit';
  }

  get isOwner(): boolean {
    return this.currentAppPermission === 'owner';
  }

  get canView(): boolean {
    return this.currentAppPermission !== null;
  }
}

export const appStore = new AppStore();
