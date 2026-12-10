import { makeAutoObservable, runInAction } from 'mobx';
import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';
import type { SavedTheme, CustomTheme } from '../types/theme';
import { parseService } from '../services/ParseService';

class ThemeStore {
  themes: SavedTheme[] = [];
  activeThemeId: string = 'default';
  themeMode: 'light' | 'dark' = 'light';
  isLoading: boolean = false;
  currentAppId: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  get activeTheme(): CustomTheme {
    const savedTheme = this.themes.find(t => t.id === this.activeThemeId);
    
    if (savedTheme) {
      const theme = this.themeMode === 'light' ? savedTheme.lightTheme : savedTheme.darkTheme;
      // Ensure the theme has required properties
      if (theme && theme.colors) {
        return theme;
      }
    }
    
    // Default theme - return the actual theme objects directly
    return this.themeMode === 'light' ? MD3LightTheme : MD3DarkTheme;
  }

  get isCustomTheme(): boolean {
    const theme = this.themes.find(t => t.id === this.activeThemeId);
    return theme ? !theme.isBuiltIn : false;
  }

  async loadAppTheme(appId: string, themeId: string, themeMode: 'light' | 'dark') {
    try {
      runInAction(() => {
        this.currentAppId = appId;
        this.activeThemeId = themeId;
        this.themeMode = themeMode;
        this.isLoading = true;
      });

      // Fetch app-specific themes
      await this.fetchThemes(appId);
    } catch (error) {
      console.error('Failed to load app theme:', error);
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  }

  async setThemeMode(mode: 'light' | 'dark') {
    if (!this.currentAppId) return;

    runInAction(() => {
      this.themeMode = mode;
    });

    try {
      // Save to backend
      await parseService.updateApp(this.currentAppId, { themeMode: mode });
      
      // Sync theme to template app
      const { componentStore } = await import('./ComponentStore');
      await componentStore.syncThemeToEditor();
    } catch (error) {
      console.error('Failed to save theme mode:', error);
    }
  }

  async setActiveTheme(themeId: string) {
    if (!this.currentAppId) return;

    runInAction(() => {
      this.activeThemeId = themeId;
    });

    try {
      // Save to backend
      await parseService.updateApp(this.currentAppId, { themeId });
      
      // Sync theme to template app
      const { componentStore } = await import('./ComponentStore');
      await componentStore.syncThemeToEditor();
    } catch (error) {
      console.error('Failed to save theme selection:', error);
    }
  }

  async fetchThemes(appId: string) {
    try {
      runInAction(() => {
        this.isLoading = true;
      });
      const themes = await parseService.getThemes(appId);
      runInAction(() => {
        this.themes = themes.map((t) => ({
          id: t.id,
          name: t.name,
          isBuiltIn: false,
          lightTheme: t.theme?.lightTheme,
          darkTheme: t.theme?.darkTheme,
          createdAt: new Date(t.createdAt).getTime(),
          updatedAt: new Date(t.updatedAt).getTime(),
        }));
      });
    } catch (error) {
      console.error('Failed to fetch themes:', error);
    } finally {
      runInAction(() => {
        this.isLoading = false;
      });
    }
  }

  async saveTheme(theme: SavedTheme) {
    if (!this.currentAppId) {
      throw new Error('No app selected');
    }

    try {
      const savedTheme = await parseService.createTheme(this.currentAppId, {
        name: theme.name,
        theme: {
          lightTheme: theme.lightTheme,
          darkTheme: theme.darkTheme,
        },
        isDefault: false,
      });

      // Add to local list
      runInAction(() => {
        this.themes.push({
          id: savedTheme.id,
          name: savedTheme.name,
          isBuiltIn: false,
          lightTheme: savedTheme.theme?.lightTheme,
          darkTheme: savedTheme.theme?.darkTheme,
          createdAt: new Date(savedTheme.createdAt).getTime(),
          updatedAt: new Date(savedTheme.updatedAt).getTime(),
        });
      });

      // Sync theme to template app if it's now active
      if (this.activeThemeId === savedTheme.id) {
        const { componentStore } = await import('./ComponentStore');
        await componentStore.syncThemeToEditor();
      }

      return savedTheme.id;
    } catch (error) {
      console.error('Failed to save theme:', error);
      throw error;
    }
  }

  async deleteTheme(themeId: string) {
    if (!this.currentAppId) {
      throw new Error('No app selected');
    }

    try {
      await parseService.deleteTheme(this.currentAppId, themeId);
      runInAction(() => {
        this.themes = this.themes.filter(t => t.id !== themeId);
        
        if (this.activeThemeId === themeId) {
          this.activeThemeId = 'default';
          // Save to backend
          if (this.currentAppId) {
            parseService.updateApp(this.currentAppId, { themeId: 'default' });
          }
        }
      });
    } catch (error) {
      console.error('Failed to delete theme:', error);
      throw error;
    }
  }

  createThemeFromCurrent(name: string): SavedTheme {
    const currentTheme = this.activeTheme;
    const now = Date.now();
    
    return {
      id: `theme-${now}`,
      name,
      isBuiltIn: false,
      lightTheme: {
        ...MD3LightTheme,
        ...currentTheme,
        version: 3,
        dark: false,
      },
      darkTheme: {
        ...MD3DarkTheme,
        ...currentTheme,
        version: 3,
        dark: true,
      },
      createdAt: now,
      updatedAt: now,
    };
  }
}

export const themeStore = new ThemeStore();
