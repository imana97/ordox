import { makeAutoObservable, runInAction } from 'mobx';
import { parseService, Parse } from '../services/ParseService';
import { getGravatarUrlSync } from '../utils/gravatar';

export interface User {
  id: string;
  email: string;
  emailVerified: boolean;
  avatar?: string;
  storageUsed: number;
  storageLimit: number;
  plan: string;
}

export interface PlanInfo {
  planName: string;
  customComponents: {
    used: number;
    limit: number;
    remaining: number;
  };
  textGeneration: {
    used: number;
    limit: number;
    remaining: number;
  };
  imageGeneration: {
    used: number;
    limit: number;
    remaining: number;
  };
  storage: {
    used: number;
    limit: number;
    remaining: number;
  };
  usageResetDate: string;
}

class AuthStore {
  user: User | null = null;
  planInfo: PlanInfo | null = null;
  isAuthenticated: boolean = false;
  isLoading: boolean = true;
  isLoggingOut: boolean = false;

  constructor() {
    makeAutoObservable(this);
    this.initAuth();
  }

  private async initAuth() {
    const currentUser = Parse.User.current();
    if (currentUser) {
      try {
        await this.fetchUser();
      } catch (error: any) {
        console.error('Failed to initialize auth:', error);
        // Only logout for authentication errors (invalid session)
        if (error.code === 209 || error.message?.includes('Invalid session') || error.message?.includes('user needs to be authenticated')) {
          console.log('Invalid session detected, logging out');
          await Parse.User.logOut();
          runInAction(() => {
            this.user = null;
            this.planInfo = null;
            this.isAuthenticated = false;
          });
        }
      }
    }
    runInAction(() => {
      this.isLoading = false;
    });
  }

  async fetchUser() {
    const userData = await parseService.getCurrentUserData();
    if (!userData) {
      throw new Error('No user data');
    }
    
    runInAction(() => {
      this.user = {
        id: userData.id,
        email: userData.email,
        emailVerified: userData.emailVerified || false,
        avatar: userData.avatar,
        storageUsed: userData.usage?.storageUsed || 0,
        storageLimit: userData.plan?.storage || 0,
        plan: userData.plan?.name || 'Free',
      };
      
      if (userData.plan && userData.usage) {
        this.planInfo = {
          planName: userData.plan.name,
          customComponents: {
            used: 0, // Will be updated when components are loaded
            limit: userData.plan.maxCustomComponents,
            remaining: userData.plan.maxCustomComponents,
          },
          textGeneration: {
            used: userData.usage.textGenerationsUsed,
            limit: userData.plan.textGenerationLimit,
            remaining: userData.plan.textGenerationLimit - userData.usage.textGenerationsUsed,
          },
          imageGeneration: {
            used: userData.usage.imageGenerationsUsed,
            limit: userData.plan.imageGenerationLimit,
            remaining: userData.plan.imageGenerationLimit - userData.usage.imageGenerationsUsed,
          },
          storage: {
            used: userData.usage.storageUsed,
            limit: userData.plan.storage,
            remaining: userData.plan.storage - userData.usage.storageUsed,
          },
          usageResetDate: userData.usage.usageResetDate?.toISOString() || '',
        };
      }
      
      this.isAuthenticated = true;
    });
    
    // Initialize LiveQuery for real-time updates
    const { appStore } = await import('./AppStore');
    appStore.initLiveQuery();
  }

  async fetchPlanInfo() {
    try {
      const userData = await parseService.getCurrentUserData();
      if (userData?.plan && userData?.usage) {
        runInAction(() => {
          this.planInfo = {
            planName: userData.plan!.name,
            customComponents: {
              used: this.planInfo?.customComponents.used || 0,
              limit: userData.plan!.maxCustomComponents,
              remaining: userData.plan!.maxCustomComponents - (this.planInfo?.customComponents.used || 0),
            },
            textGeneration: {
              used: userData.usage!.textGenerationsUsed,
              limit: userData.plan!.textGenerationLimit,
              remaining: userData.plan!.textGenerationLimit - userData.usage!.textGenerationsUsed,
            },
            imageGeneration: {
              used: userData.usage!.imageGenerationsUsed,
              limit: userData.plan!.imageGenerationLimit,
              remaining: userData.plan!.imageGenerationLimit - userData.usage!.imageGenerationsUsed,
            },
            storage: {
              used: userData.usage!.storageUsed,
              limit: userData.plan!.storage,
              remaining: userData.plan!.storage - userData.usage!.storageUsed,
            },
            usageResetDate: userData.usage!.usageResetDate?.toISOString() || '',
          };
        });
      }
    } catch (error) {
      console.error('Failed to fetch plan info:', error);
    }
  }

  async login(email: string, password: string) {
    const user = await parseService.login(email, password);
    await this.fetchUser();
    return user;
  }

  async loginWithGoogle() {
    const user = await parseService.loginWithGoogle();
    await this.fetchUser();
    return user;
  }

  async register(email: string, password: string) {
    const user = await parseService.register(email, password);
    await this.fetchUser();
    return user;
  }

  async logout() {
    this.isLoggingOut = true;
    try {
      await parseService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
    runInAction(() => {
      this.user = null;
      this.planInfo = null;
      this.isAuthenticated = false;
      this.isLoggingOut = false;
    });
    
    // Disconnect LiveQuery
    import('./AppStore').then(({ appStore }) => {
      appStore.disconnectLiveQuery();
    });
  }

  async forgotPassword(email: string) {
    await parseService.forgotPassword(email);
  }

  get isAIConfigured(): boolean {
    // AI is always available now
    return true;
  }

  get isImageAIConfigured(): boolean {
    // Image AI is always available now
    return true;
  }

  get remainingTextGenerations(): number {
    return this.planInfo?.textGeneration.remaining || 0;
  }

  get remainingImageGenerations(): number {
    return this.planInfo?.imageGeneration.remaining || 0;
  }

  get hasTextGenerationsRemaining(): boolean {
    return this.remainingTextGenerations > 0;
  }

  get hasImageGenerationsRemaining(): boolean {
    return this.remainingImageGenerations > 0;
  }

  /**
   * Returns the user's avatar URL, falling back to Gravatar if no avatar is set
   */
  get avatarUrl(): string | null {
    if (!this.user?.email) return null;
    if (this.user.avatar) return this.user.avatar;
    return getGravatarUrlSync(this.user.email, 80);
  }
}

export const authStore = new AuthStore();
