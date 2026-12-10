import Parse from 'parse';

/**
 * Editor API Service
 * Proxies editor API calls through Parse Cloud Functions
 * editorApiKey is never exposed to the frontend
 */
class EditorApiService {
  private appId: string | null = null;

  /**
   * Set the current app ID for all subsequent calls
   */
  setAppId(appId: string | null) {
    this.appId = appId;
  }

  /**
   * Get the current app ID or throw if not set
   */
  private getAppId(): string {
    if (!this.appId) {
      throw new Error('App ID not set. Call setAppId first.');
    }
    return this.appId;
  }

  // ============== File Operations ==============

  /**
   * Create or update a file in the deployed app
   */
  async createOrUpdateFile(filePath: string, content: string): Promise<void> {
    await Parse.Cloud.run('editorCreateFile', {
      appId: this.getAppId(),
      filePath,
      content,
    });
  }

  /**
   * Batch create or update multiple files
   */
  async batchUpdateFiles(
    files: Array<{ path: string; content: string }>
  ): Promise<{ filesWritten: number; paths: string[]; errors?: any[] }> {
    return await Parse.Cloud.run('editorBatchUpdateFiles', {
      appId: this.getAppId(),
      files,
    });
  }

  /**
   * Delete a file
   */
  async deleteFile(filePath: string): Promise<void> {
    await Parse.Cloud.run('editorDeleteFile', {
      appId: this.getAppId(),
      filePath,
    });
  }

  // ============== Asset Operations ==============

  /**
   * List all assets
   */
  async listAssets(): Promise<{
    assets: Array<{
      filename: string;
      size: number;
      modified: string;
      extension: string;
    }>;
  }> {
    return await Parse.Cloud.run('editorListAssets', {
      appId: this.getAppId(),
    });
  }

  /**
   * Get a specific asset
   */
  async getAsset(filename: string): Promise<{
    filename: string;
    content: string;
    mimeType: string;
    size: number;
  }> {
    return await Parse.Cloud.run('editorGetAsset', {
      appId: this.getAppId(),
      filename,
    });
  }

  /**
   * Upload an asset
   */
  async uploadAsset(
    filename: string,
    base64Content: string
  ): Promise<{ success: boolean; filename: string; message: string; size: number }> {
    return await Parse.Cloud.run('editorUploadAsset', {
      appId: this.getAppId(),
      filename,
      content: base64Content,
    });
  }

  /**
   * Delete an asset
   */
  async deleteAsset(filename: string): Promise<void> {
    await Parse.Cloud.run('editorDeleteAsset', {
      appId: this.getAppId(),
      filename,
    });
  }

  // ============== Git Operations ==============

  /**
   * Set git remote URL
   */
  async setGitRemote(remoteUrl: string): Promise<{
    success: boolean;
    message: string;
    remote: string;
    url: string;
  }> {
    return await Parse.Cloud.run('editorSetGitRemote', {
      appId: this.getAppId(),
      remoteUrl,
    });
  }

  /**
   * Push to remote
   */
  async pushToRemote(githubToken: string): Promise<{
    success: boolean;
    message: string;
    branch: string;
    output: string;
    forced: boolean;
  }> {
    return await Parse.Cloud.run('editorPushToRemote', {
      appId: this.getAppId(),
      githubToken,
    });
  }

  // ============== Expo Operations ==============

  /**
   * Start Expo server
   */
  async startExpoServer(): Promise<void> {
    await Parse.Cloud.run('editorExpoStart', {
      appId: this.getAppId(),
    });
  }

  /**
   * Stop Expo server
   */
  async stopExpoServer(): Promise<void> {
    await Parse.Cloud.run('editorExpoStop', {
      appId: this.getAppId(),
    });
  }

  /**
   * Restart Expo server
   */
  async restartExpoServer(): Promise<void> {
    await Parse.Cloud.run('editorExpoRestart', {
      appId: this.getAppId(),
    });
  }

  /**
   * Get Expo server status
   */
  async getExpoServerStatus(): Promise<{ running: boolean }> {
    return await Parse.Cloud.run('editorExpoStatus', {
      appId: this.getAppId(),
    });
  }

  // ============== Config Operations ==============

  /**
   * Get app.json configuration
   */
  async getAppConfig(): Promise<any> {
    const response = await Parse.Cloud.run('editorGetAppConfig', {
      appId: this.getAppId(),
    });
    return response.content;
  }

  /**
   * Update app.json configuration
   */
  async updateAppConfig(config: any): Promise<void> {
    await Parse.Cloud.run('editorUpdateAppConfig', {
      appId: this.getAppId(),
      config,
    });
  }

  /**
   * Get installed packages
   */
  async getInstalledPackages(): Promise<{
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
  }> {
    return await Parse.Cloud.run('editorGetPackages', {
      appId: this.getAppId(),
    });
  }

  /**
   * Install a package
   */
  async installPackage(packageName: string, dev?: boolean): Promise<{ success: boolean; message: string }> {
    return await Parse.Cloud.run('editorInstallPackage', {
      appId: this.getAppId(),
      packageName,
      dev,
    });
  }

  /**
   * Remove a package
   */
  async removePackage(packageName: string): Promise<{ success: boolean; message: string }> {
    return await Parse.Cloud.run('editorRemovePackage', {
      appId: this.getAppId(),
      packageName,
    });
  }

  /**
   * Repair corrupted node_modules (run after failed package installs)
   */
  async repairPackages(): Promise<{ success: boolean; message: string; expoRunning: boolean }> {
    return await Parse.Cloud.run('editorRepairPackages', {
      appId: this.getAppId(),
    });
  }

  /**
   * Publish the app
   */
  async publishApp(): Promise<{ buildPath: string }> {
    return await Parse.Cloud.run('editorPublish', {
      appId: this.getAppId(),
    });
  }

  // ============== Component Validation ==============

  /**
   * Validate a custom component by compiling a test file
   * @param componentPath - Path to the component file (e.g., "src/components/TodoItem.tsx")
   * @returns Validation result with extracted props or errors
   */
  async validateComponent(componentPath: string): Promise<{
    valid: boolean;
    props?: Array<{
      name: string;
      type: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array' | 'function' | 'style';
      required: boolean;
      tsType: string;
    }>;
    acceptsChildren?: boolean;
    errors?: string[];
  }> {
    return await Parse.Cloud.run('editorValidateComponent', {
      appId: this.getAppId(),
      componentPath,
    });
  }

  // ============== Data Store Validation ==============

  /**
   * Validate a data store by compiling it
   * @param storePath - Path to the store file (e.g., "src/stores/UserStore.ts")
   * @returns Validation result with errors if any
   */
  async validateDataStore(storePath: string): Promise<{
    valid: boolean;
    errors?: string[];
  }> {
    return await Parse.Cloud.run('editorValidateDataStore', {
      appId: this.getAppId(),
      storePath,
    });
  }
}

export const editorApiService = new EditorApiService();
