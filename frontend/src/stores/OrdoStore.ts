import { makeAutoObservable, runInAction } from 'mobx';
import { parseService } from '../services/ParseService';
import { authStore } from './AuthStore';

// Card types
export interface CardOption {
  id: string;
  label: string;
  description?: string;
  icon?: string;
}

export interface CardDefinition {
  type: 'choice' | 'theme' | 'confirm' | 'slider';
  id: string;
  title?: string;
  options?: CardOption[];
  // For choice cards
  multiSelect?: boolean;
  // For theme cards
  colors?: { primary: string; secondary: string; background: string; surface: string };
  themeName?: string;
  themes?: Array<{ name: string; colors: { primary: string; secondary: string; background: string; surface: string } }>;
  // For slider cards
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  defaultValue?: number;
}

export interface OrdoMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  cards?: CardDefinition[];
  cardResponse?: any;
  createdAt: Date;
}

export interface OrdoPlanData {
  id: string;
  sessionId?: string; // Optional - not used for logged-in users
  status: 'draft' | 'completed' | 'converted' | 'implemented';
  appName?: string;
  appDescription?: string; // Comprehensive description of the app
  appIdea?: string; // Legacy field
  audience?: string; // Target audience description
  scale?: string; // Expected user scale
  coreFlow?: string; // Main user journey
  keyFeatures?: string[]; // Key features list
  customerType?: string;
  screens?: Array<{ name: string; description: string }>; // Legacy field
  features?: Array<{ name: string; description: string }>; // Legacy field
  theme?: {
    name: string;
    colors: { primary: string; secondary: string; background: string; surface: string };
  };
  userFlow?: any;
  // Creator info (for anonymous users)
  creatorName?: string;
  creatorEmail?: string;
  occupation?: string;
  industry?: string;
  codingExperience?: string;
  // App icon
  appIcon?: string; // URL to the generated app icon
  createdAt: Date;
  updatedAt: Date;
}

const SESSION_COOKIE_NAME = 'ordo_session_id';
const PLAN_COOKIE_NAME = 'ordo_plan_id';

class OrdoStore {
  // Session
  sessionId: string = '';
  planId: string = '';

  // Messages
  messages: OrdoMessage[] = [];

  // Plan data
  plan: OrdoPlanData | null = null;

  // UI state
  isLoading = false;
  isInitialized = false;
  error: string | null = null;

  // Input
  input = '';

  // Card selection state
  selectedCardValues: Record<string, any> = {};

  constructor() {
    makeAutoObservable(this);
    this.initSession();
  }

  /**
   * Initialize or restore session from cookie
   */
  private initSession() {
    // Try to get existing session from cookie
    const existingSession = this.getCookie(SESSION_COOKIE_NAME);
    
    if (existingSession) {
      this.sessionId = existingSession;
      // Try to restore plan ID
      const existingPlan = this.getCookie(PLAN_COOKIE_NAME);
      if (existingPlan) {
        this.planId = existingPlan;
      }
      // Load existing session
      this.loadSession();
    } else {
      // Create new session
      this.sessionId = this.generateSessionId();
      this.setCookie(SESSION_COOKIE_NAME, this.sessionId, 7); // 7 days
      runInAction(() => {
        this.isInitialized = true;
      });
    }
  }

  /**
   * Generate a unique session ID
   */
  private generateSessionId(): string {
    return 'ordo_' + Date.now() + '_' + Math.random().toString(36).substring(2, 15);
  }

  /**
   * Load existing session from backend
   */
  async loadSession() {
    if (!this.sessionId) return;

    try {
      runInAction(() => {
        this.isLoading = true;
        this.error = null;
      });

      const result = await parseService.ordoGetSession(this.sessionId);

      runInAction(() => {
        if (result.plan) {
          this.plan = {
            id: result.plan.id,
            sessionId: result.plan.sessionId,
            status: result.plan.status,
            appName: result.plan.appName,
            appDescription: result.plan.appDescription,
            appIdea: result.plan.appIdea,
            audience: result.plan.audience,
            scale: result.plan.scale,
            coreFlow: result.plan.coreFlow,
            keyFeatures: result.plan.keyFeatures,
            customerType: result.plan.customerType,
            screens: result.plan.screens,
            features: result.plan.features,
            theme: result.plan.theme,
            userFlow: result.plan.userFlow,
            creatorName: result.plan.creatorName,
            creatorEmail: result.plan.creatorEmail,
            occupation: result.plan.occupation,
            industry: result.plan.industry,
            codingExperience: result.plan.codingExperience,
            appIcon: result.plan.appIcon,
            createdAt: new Date(result.plan.createdAt),
            updatedAt: new Date(result.plan.updatedAt),
          };
          this.planId = result.plan.id;
          this.setCookie(PLAN_COOKIE_NAME, result.plan.id, 7);
        }

        this.messages = result.messages.map((m: any) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          cards: m.cards,
          cardResponse: m.cardResponse,
          createdAt: new Date(m.createdAt),
        }));

        this.isLoading = false;
        this.isInitialized = true;
      });
    } catch (error: any) {
      console.error('Failed to load Ordo session:', error);
      runInAction(() => {
        this.isLoading = false;
        this.isInitialized = true;
        this.error = error.message || 'Failed to load session';
      });
    }
  }

  /**
   * Check if user is logged in
   */
  get isLoggedIn(): boolean {
    return authStore.isAuthenticated;
  }

  /**
   * Send a message to Ordo
   * For logged-in users: uses planId directly
   * For anonymous users: uses sessionId
   */
  async sendMessage(content?: string, cardResponse?: any) {
    const messageContent = content || this.input.trim();
    
    if (!messageContent && !cardResponse) return;

    try {
      runInAction(() => {
        this.isLoading = true;
        this.error = null;
        this.input = '';
        
        // Add user message immediately for responsiveness
        if (messageContent) {
          this.messages.push({
            id: 'temp-' + Date.now(),
            role: 'user',
            content: messageContent,
            cardResponse,
            createdAt: new Date(),
          });
        }
      });

      // For logged-in users, pass planId; for anonymous, pass sessionId
      const result = await parseService.ordoChat(
        this.isLoggedIn ? undefined : this.sessionId,
        messageContent,
        cardResponse,
        this.isLoggedIn ? this.planId : undefined
      );

      runInAction(() => {
        // Update plan ID
        if (result.planId && !this.planId) {
          this.planId = result.planId;
          this.setCookie(PLAN_COOKIE_NAME, result.planId, 7);
        }

        // Remove temp message and add real one
        this.messages = this.messages.filter(m => !m.id.startsWith('temp-'));
        
        // Add user message (if it was text)
        if (messageContent) {
          this.messages.push({
            id: 'user-' + Date.now(),
            role: 'user',
            content: messageContent,
            cardResponse,
            createdAt: new Date(),
          });
        }

        // Add assistant message
        this.messages.push({
          id: result.message.id,
          role: 'assistant',
          content: result.message.content,
          cards: result.message.cards || undefined,
          createdAt: new Date(result.message.createdAt),
        });

        // Update plan if complete
        if (result.plan) {
          this.plan = {
            ...this.plan,
            id: this.planId,
            sessionId: this.sessionId,
            status: 'completed',
            appName: result.plan.appName,
            appDescription: result.plan.appDescription,
            appIdea: result.plan.appIdea,
            audience: result.plan.audience,
            scale: result.plan.scale,
            coreFlow: result.plan.coreFlow,
            keyFeatures: result.plan.keyFeatures,
            screens: result.plan.screens,
            features: result.plan.features,
            theme: result.plan.theme,
            creatorName: result.plan.creator?.name,
            creatorEmail: result.plan.creator?.email,
            occupation: result.plan.creator?.occupation,
            industry: result.plan.creator?.industry,
            codingExperience: result.plan.creator?.codingExperience,
            createdAt: this.plan?.createdAt || new Date(),
            updatedAt: new Date(),
          } as OrdoPlanData;
        }

        // Update appIcon if returned
        if (result.iconUrl && this.plan) {
          this.plan.appIcon = result.iconUrl;
        }

        // Clear card selections
        this.selectedCardValues = {};
        this.isLoading = false;
      });

      return result;
    } catch (error: any) {
      console.error('Failed to send message to Ordo:', error);
      runInAction(() => {
        this.isLoading = false;
        this.error = error.message || 'Failed to send message';
        // Remove temp message
        this.messages = this.messages.filter(m => !m.id.startsWith('temp-'));
      });
      throw error;
    }
  }

  /**
   * Submit card response
   */
  async submitCardResponse(cardId: string, value: any) {
    runInAction(() => {
      this.selectedCardValues[cardId] = value;
    });

    // Format the response nicely for the chat
    let displayText = '';
    if (typeof value === 'boolean') {
      displayText = value ? 'Yes' : 'No';
    } else if (Array.isArray(value)) {
      displayText = value.join(', ');
    } else if (typeof value === 'object' && value.themeName) {
      // Theme selection
      displayText = value.themeName;
    } else if (typeof value === 'object' && value.label) {
      displayText = value.label;
    } else if (typeof value === 'object') {
      // Generic object - try to extract a meaningful display value
      displayText = value.name || value.title || JSON.stringify(value);
    } else {
      displayText = String(value);
    }

    await this.sendMessage(displayText, { cardId, value });
  }

  /**
   * Set input value
   */
  setInput(value: string) {
    this.input = value;
  }

  /**
   * Add a local message (for pre-defined responses that don't need API)
   */
  addLocalMessage(role: 'user' | 'assistant', content: string) {
    runInAction(() => {
      this.messages.push({
        id: `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        role,
        content,
        createdAt: new Date(),
      });
    });
  }

  /**
   * Clear session and start fresh
   * For logged-in users: creates a new plan linked to user
   * For anonymous users: clears session and generates new sessionId
   */
  async clearSession() {
    try {
      if (this.isLoggedIn) {
        // For logged-in users: start a new plan
        const result = await parseService.ordoStartNewPlan();
        runInAction(() => {
          this.messages = [];
          this.plan = null;
          this.planId = result.planId;
          this.sessionId = result.sessionId; // Update sessionId with new plan's sessionId
          this.selectedCardValues = {};
          this.error = null;
        });
        // Update cookies with new session and plan ID
        this.setCookie(SESSION_COOKIE_NAME, result.sessionId, 7);
        this.setCookie(PLAN_COOKIE_NAME, result.planId, 7);
      } else {
        // For anonymous users: clear session from backend first
        if (this.sessionId) {
          await parseService.ordoClearSession(this.sessionId);
        }
        
        // Generate new session ID FIRST
        const newSessionId = this.generateSessionId();
        
        // Clear local state
        runInAction(() => {
          this.messages = [];
          this.plan = null;
          this.planId = '';
          this.selectedCardValues = {};
          this.error = null;
          this.sessionId = newSessionId; // Update sessionId in store
        });

        // Update cookies with new session ID and delete old plan
        this.setCookie(SESSION_COOKIE_NAME, newSessionId, 7);
        this.deleteCookie(PLAN_COOKIE_NAME);
      }
    } catch (error) {
      console.error('Failed to clear session:', error);
    }
  }

  /**
   * Start a new plan (for logged-in users)
   * Leaves existing completed plans in library
   */
  async startNewPlan() {
    if (!this.isLoggedIn) {
      // For anonymous users, just clear session
      return this.clearSession();
    }

    try {
      const result = await parseService.ordoStartNewPlan();
      runInAction(() => {
        this.messages = [];
        this.plan = null;
        this.planId = result.planId;
        this.selectedCardValues = {};
        this.error = null;
      });
    } catch (error) {
      console.error('Failed to start new plan:', error);
      throw error;
    }
  }

  /**
   * Get plan ID from cookie (used after signup)
   */
  getPlanIdFromCookie(): string | null {
    return this.getCookie(PLAN_COOKIE_NAME);
  }

  /**
   * Clear plan cookie after it's been linked to user
   */
  clearPlanCookie() {
    this.deleteCookie(PLAN_COOKIE_NAME);
  }

  /**
   * Check if plan is complete and ready to build
   */
  get isComplete(): boolean {
    return this.plan?.status === 'completed';
  }

  /**
   * Get the last assistant message with cards
   */
  get lastCardsMessage(): OrdoMessage | null {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const msg = this.messages[i];
      if (msg.role === 'assistant' && msg.cards && msg.cards.length > 0) {
        return msg;
      }
    }
    return null;
  }

  // Cookie helpers
  private setCookie(name: string, value: string, days: number) {
    const expires = new Date();
    expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
  }

  private getCookie(name: string): string | null {
    const nameEQ = name + '=';
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i];
      while (c.charAt(0) === ' ') c = c.substring(1, c.length);
      if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
    }
    return null;
  }

  private deleteCookie(name: string) {
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
  }
}

export const ordoStore = new OrdoStore();
