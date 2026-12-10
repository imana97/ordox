import { NodeSSH } from 'node-ssh';
import { createHash } from 'node:crypto';
import https from 'https';
import config from '../../config/config';

export const DOCKER_IMAGE_VERSION = process.env.DOKKU_TEMPLATE_IMAGE_TAG || config.DOCKER_IMAGE_VERSION;

function shellArg(value: string): string {
  return "'" + value.replace(/'/g, "'\"'\"'") + "'";
}

function validSubdomain(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 30;
}

function requireSubdomain(value: string): void {
  if (typeof value !== 'string' || !validSubdomain(value)) {
    throw new Error('Invalid Dokku app name');
  }
}

function editorOrigin(): string | undefined {
  if (!process.env.APP_URL) return;
  const url = new URL(process.env.APP_URL);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('APP_URL must be an HTTP(S) URL without credentials');
  }
  return url.origin;
}

export interface DeploymentConfig {
  subdomain: string;
  baseDomain: string;
  parseAppId: string;
  parseMasterKey: string;
  parseJsKey?: string;
  parseServerUrl: string;
  parseDashboardAppName: string;
  parseDashboardUser: string;
  parseDashboardPass: string;
  cookieSessionSecret: string;
  editorApiKey: string;
  expoPublicParseServerUrl?: string;
  expoPublicParseAppId?: string;
  expoPublicParseJsKey?: string;
}

export class DokkuService {
  private static ssh = new NodeSSH();
  private static isConnected = false;

  static deploymentDomain(): string {
    const domain = process.env.DOKKU_BASE_DOMAIN || '';
    if (!domain && !process.env.DOKKU_HOST) return '';
    if (!domain || !process.env.DOKKU_HOST || !process.env.DOKKU_DEPLOYMENT_KEY || !process.env.DOKKU_HOST_KEY_SHA256) {
      throw new Error('Dokku requires DOKKU_BASE_DOMAIN, DOKKU_HOST, DOKKU_DEPLOYMENT_KEY, and DOKKU_HOST_KEY_SHA256');
    }
    if (!/^(?=.{1,253}$)[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)+$/i.test(domain)) {
      throw new Error('DOKKU_BASE_DOMAIN must be a DNS hostname');
    }
    return domain.toLowerCase();
  }

  /**
   * Connect to Dokku server via SSH
   */
  private static async connect(): Promise<void> {
    // Check if connection is actually alive, not just flagged as connected
    if (this.isConnected && this.ssh.isConnected()) {
      return;
    }

    // Reset flag if connection died
    if (this.isConnected && !this.ssh.isConnected()) {
      console.log('SSH connection dropped, reconnecting...');
      this.isConnected = false;
      this.ssh.dispose();
      this.ssh = new NodeSSH();
    }

    const key = process.env.DOKKU_DEPLOYMENT_KEY;
    const host = process.env.DOKKU_HOST;
    const expectedFingerprint = process.env.DOKKU_HOST_KEY_SHA256?.replace(/^SHA256:/, '').replace(/=+$/, '');
    const username = process.env.DOKKU_USER || 'dokku';

    if (!key || !host || !expectedFingerprint) {
      throw new Error('Dokku connection is not configured');
    }
    const privateKey = key.includes('PRIVATE KEY-----') ? key : Buffer.from(key, 'base64').toString('utf8');

    try {
      await this.ssh.connect({
        host,
        username,
        privateKey,
        hostVerifier: hostKey => createHash('sha256').update(hostKey).digest('base64').replace(/=+$/, '') === expectedFingerprint,
      });
    } catch {
      throw new Error('Unable to connect securely to Dokku. Check the configured host, host fingerprint, and SSH key.');
    }

    this.isConnected = true;
  }

  /**
   * Execute a command on Dokku server
   */
  private static async execCommand(command: string, allowStatus?: RegExp): Promise<{ stdout: string; stderr: string }> {
    await this.connect();
    const operation = command.split(' ', 2).join(' ');
    try {
      const result = await this.ssh.execCommand(command);
      if (result.code === 0 || allowStatus?.test(result.stderr || result.stdout)) {
        return { stdout: result.stdout, stderr: result.stderr };
      }
    } catch {
      throw new Error(`Dokku connection failed while running ${operation}`);
    }
    // The remote command and its output may contain per-app credentials.
    throw new Error(`Dokku command failed: ${operation}`);
  }

  /**
   * Wait for specified milliseconds
   */
  private static async wait(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Wrap a promise with a timeout
   */
  private static async withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    onTimeout: () => T | Promise<T>
  ): Promise<T> {
    let timeoutHandle: NodeJS.Timeout;
    
    const timeoutPromise = new Promise<T>((resolve, reject) => {
      timeoutHandle = setTimeout(() => {
        Promise.resolve().then(onTimeout).then(resolve, reject);
      }, timeoutMs);
    });

    return Promise.race([promise, timeoutPromise]).finally(() => {
      clearTimeout(timeoutHandle);
    });
  }

  /**
   * Check if app is accessible at specified URL
   */
  private static async checkAppHealth(url: string): Promise<boolean> {
    return new Promise((resolve) => {
      const request = https.get(url, (res) => {
        const isSuccess = res.statusCode === 200;
        const isJson = res.headers['content-type']?.includes('application/json');
        res.resume();
        resolve(isSuccess && !!isJson);
      });
      request.setTimeout(10000, () => request.destroy());
      request.on('error', () => resolve(false));
    });
  }

  /**
   * Deploy a new app to Dokku
   */
  static async deployApp(config: DeploymentConfig): Promise<void> {
    const TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

    return this.withTimeout(
      this._deployApp(config),
      TIMEOUT_MS,
      () => {
        throw new Error('Deployment timed out after 30 minutes');
      }
    );
  }

  /**
   * Internal deployment logic
   */
  private static async _deployApp(config: DeploymentConfig): Promise<void> {
    const { subdomain, baseDomain } = config;
    requireSubdomain(subdomain);
    if (baseDomain !== this.deploymentDomain()) {
      throw new Error('App domain does not match the configured Dokku deployment domain');
    }
    const dbName = `${subdomain}-db`;
    const origin = editorOrigin();
    const image = process.env.DOKKU_TEMPLATE_IMAGE || 'ghcr.io/imana97/ordox-template';
    if (!/^[a-z0-9./:_-]+$/.test(image) || !/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/.test(DOCKER_IMAGE_VERSION)) {
      throw new Error('Invalid Dokku template image or tag');
    }

    try {
      // Step 1: Create Dokku app
      console.log(`Step 1: Creating Dokku app: ${subdomain}`);
      await this.execCommand(`dokku apps:create ${subdomain}`);

      // Step 2: Set domain
      console.log(`Step 2: Setting domain: ${subdomain}.${baseDomain}`);
      await this.execCommand(`dokku domains:set ${subdomain} ${subdomain}.${baseDomain}`);

      // Step 3: Create MongoDB service
      console.log(`Step 3: Creating MongoDB service: ${dbName}`);
      await this.execCommand(`dokku mongo:create ${dbName} --image mongo --image-version 8`);

      // Step 4: Link MongoDB to app (creates MONGO_URL automatically)
      console.log(`Step 4: Linking MongoDB to app`);
      await this.execCommand(`dokku mongo:link ${dbName} ${subdomain}`);

      // Step 5: Set environment configs
      console.log(`Step 5: Setting environment variables`);
      
      // Default Expo public URLs to the main Parse Server URL if not provided
      const expoPublicParseServerUrl = config.expoPublicParseServerUrl || `https://${subdomain}.${baseDomain}/be/api`;
      const expoPublicParseAppId = config.expoPublicParseAppId || config.parseAppId;
      const expoPublicParseJsKey = config.expoPublicParseJsKey || config.parseJsKey || '';
      
      const configStr = [
        `PARSE_APP_ID=${config.parseAppId}`,
        `PARSE_MASTER_KEY=${config.parseMasterKey}`,
        `PARSE_JS_KEY=${config.parseJsKey || ''}`,
        `PARSE_SERVER_URL=http://127.0.0.1:3000/be/api`,
        `PARSE_PUBLIC_SERVER_URL=https://${subdomain}.${baseDomain}/be/api`,
        `PARSE_DASHBOARD_APP_NAME=${config.parseDashboardAppName}`,
        `PARSE_DASHBOARD_USER=${config.parseDashboardUser}`,
        `PARSE_DASHBOARD_PASS=${config.parseDashboardPass}`,
        'PARSE_DASHBOARD_TRUST_PROXY=1',
        `PARSE_MASTER_KEY_IPS=${process.env.DOKKU_TEMPLATE_MASTER_KEY_IPS || ''}`,
        `COOKIE_SESSION_SECRET=${config.cookieSessionSecret}`,
        `EXPO_PUBLIC_PARSE_SERVER_URL=${expoPublicParseServerUrl}`,
        `EXPO_PUBLIC_PARSE_APP_ID=${expoPublicParseAppId}`,
        `EXPO_PUBLIC_PARSE_JS_KEY=${expoPublicParseJsKey}`,
        `EDITOR_API_KEY=${config.editorApiKey}`,
        `PORT=3000`,
        `NODE_ENV=production`,
      ];
      if (origin) configStr.push(`EXPO_PUBLIC_ORDOX_EDITOR_ORIGIN=${origin}`);
      
      await this.execCommand(`dokku config:set ${subdomain} ${configStr.map(shellArg).join(' ')}`);

      // Step 6: Create volumes
      console.log(`Step 6: Creating volumes`);
      await this.execCommand(`dokku storage:ensure-directory ${subdomain}-frontend`);
      await this.execCommand(`dokku storage:ensure-directory ${subdomain}-cloud`);
      await this.execCommand(`dokku storage:mount ${subdomain} /var/lib/dokku/data/storage/${subdomain}-frontend:/app/frontend`);
      await this.execCommand(`dokku storage:mount ${subdomain} /var/lib/dokku/data/storage/${subdomain}-cloud:/app/backend/cloud`);

      // Step 7: Configure port mapping
      console.log(`Step 7: Configuring port mapping`);
      await this.execCommand(`dokku ports:set ${subdomain} https:443:3000 http:80:3000 https:19007:19007`);

      // step 8: adding letsencrypt certificate (skip if disabled)
      const skipLetsencrypt = process.env.DOKKU_DEPLOYMENT_STEP_SKIP_LETSENCRYPT === 'true';
      
      if (!skipLetsencrypt) {
        console.log(`Step 8: Adding letsencrypt certificate`);
        await this.execCommand(`dokku letsencrypt:enable ${subdomain}`);
      } else {
        console.log(`Step 8: Skipping letsencrypt (disabled via env)`);
      }

      // Step 9: Configuring nginx for custom settings
      console.log(`Step 9: Configuring nginx for custom settings`);
      await this.execCommand(`dokku nginx:set ${subdomain} client-max-body-size 50m`);
      await this.execCommand(`dokku nginx:set ${subdomain} proxy-read-timeout 600s`);
      await this.execCommand(`dokku nginx:set ${subdomain} proxy-send-timeout 600s`);

      // Step 10: Deploy from Docker image (this command pulls the image automatically)
      console.log(`Step 10: Deploying Docker image`);
      await this.execCommand(`dokku git:from-image ${subdomain} ${shellArg(`${image}:${DOCKER_IMAGE_VERSION}`)}`);

      // Step 11: Wait for app to warm up
      console.log(`Step 11: Waiting 30 seconds for app to warm up...`);
      await this.wait(30000);

      // The health endpoint works whether or not a development preview was enabled.
      const healthUrl = `https://${subdomain}.${baseDomain}/be/health`;
      for (let attempt = 0; attempt < 6; attempt += 1) {
        if (await this.checkAppHealth(healthUrl)) {
          console.log(`Deployment successful: https://${subdomain}.${baseDomain}`);
          return;
        }
        await this.wait(5000);
      }
      throw new Error('The deployed app health endpoint did not respond over HTTPS');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error(`Deployment failed: ${message}`);
      throw error;
    }
  }

  /**
   * Rollback/delete an app from Dokku
   */
  static async rollbackApp(subdomain: string): Promise<void> {
    const TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

    return this.withTimeout(
      this._rollbackApp(subdomain),
      TIMEOUT_MS,
      () => {
        console.log(`Rollback timed out after 30 minutes, considering it complete`);
      }
    );
  }

  /**
   * Internal rollback logic
   */
  private static async _rollbackApp(subdomain: string): Promise<void> {
    requireSubdomain(subdomain);
    const dbName = `${subdomain}-db`;

    console.log(`Rolling back deployment: ${subdomain}`);

    // Step 0: Stop the app
    console.log(`Step 0: Stopping Dokku app`);
    try {
      await this.execCommand(`dokku ps:stop ${subdomain}`);
    } catch {
      // Ignore stop errors (app might not be running)
    }

    // Step 1: Disable and cleanup letsencrypt (skip if disabled)
    const skipLetsencrypt = process.env.DOKKU_DEPLOYMENT_STEP_SKIP_LETSENCRYPT === 'true';
    if (!skipLetsencrypt) {
      console.log(`Step 1: Disabling and cleaning up letsencrypt`);
      try {
        await this.execCommand(`dokku letsencrypt:disable ${subdomain}`);
      } catch {
        // Ignore disable errors (might not be enabled)
      }
      try {
        await this.execCommand(`dokku letsencrypt:cleanup ${subdomain}`);
      } catch {
        // Ignore cleanup errors
      }
    } else {
      console.log(`Step 1: Skipping letsencrypt cleanup (disabled via env)`);
    }

    // Step 2: Unmount volumes
    console.log(`Step 2: Unmounting volumes`);
    try {
      await this.execCommand(`dokku storage:unmount ${subdomain} /var/lib/dokku/data/storage/${subdomain}-frontend:/app/frontend`);
      await this.execCommand(`dokku storage:unmount ${subdomain} /var/lib/dokku/data/storage/${subdomain}-cloud:/app/backend/cloud`);
    } catch {
      // Ignore unmount errors
    }

    // Step 3: Unlink MongoDB
    console.log(`Step 3: Unlinking MongoDB service`);
    try {
      await this.execCommand(`dokku mongo:unlink ${dbName} ${subdomain}`);
    } catch {
      // Ignore unlink errors
    }

    // Step 4: Delete MongoDB service
    console.log(`Step 4: Deleting MongoDB service`);
    try {
      await this.execCommand(`dokku mongo:destroy ${dbName} --force`);
    } catch {
      // Ignore destroy errors
    }

    // Step 5: Delete app
    console.log(`Step 5: Deleting Dokku app`);
    try {
      await this.execCommand(`dokku apps:destroy ${subdomain} --force`);
    } catch {
      // Ignore app deletion errors
    }

    // Step 6: Delete storage directories
    console.log(`Step 6: Deleting storage directories`);
    try {
      await this.execCommand(`sudo rm -rf /var/lib/dokku/data/storage/${subdomain}-frontend`);
      await this.execCommand(`sudo rm -rf /var/lib/dokku/data/storage/${subdomain}-cloud`);
    } catch {
      // Ignore storage deletion errors
    }

    console.log(`Rollback complete`);
  }

  /**
   * Check if a subdomain/app is available (doesn't exist in Dokku)
   */
  static async checkSubdomainAvailable(subdomain: string): Promise<boolean> {
    requireSubdomain(subdomain);
    try {
      await this.connect();
      const result = await this.ssh.execCommand(`dokku apps:exists ${subdomain}`);
      // Exit code 0 = app exists (not available)
      // Exit code 1 = app doesn't exist (available)
      return result.code !== 0;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Failed to check subdomain availability:', message);
      // If we can't check, assume it's available and let the deployment fail if it's not
      return true;
    }
  }

  /**
   * Get app logs from Dokku
   */
  static async getAppLogs(subdomain: string, lines: number = 100): Promise<string> {
    requireSubdomain(subdomain);
    if (!Number.isInteger(lines) || lines < 1 || lines > 500) throw new Error('Log line count must be between 1 and 500');
    try {
      await this.connect();
      const result = await this.ssh.execCommand(`dokku logs ${subdomain} -n ${lines}`);
      
      // Return logs even if exit code is non-zero (logs might still be present)
      return result.stdout || result.stderr || '';
    } catch (error: unknown) {
      // Reset connection flag on error so next call will reconnect
      this.isConnected = false;
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Failed to get app logs:', message);
      throw new Error(`Failed to get app logs: ${message}`);
    }
  }

  /**
   * List all Dokku apps
   */
  static async listApps(): Promise<string[]> {
    // System apps that should never be touched
    const EXCLUDED_APPS = ['dragly', 'ordox'];
    
    try {
      await this.connect();
      const result = await this.ssh.execCommand('dokku apps:list');
      
      // Parse output: first line is header "=====> My Apps", rest are app names
      const lines = result.stdout.split('\n').filter(line => line.trim());
      // Skip header line(s) that start with "===>" and exclude system apps
      const apps = lines
        .filter(line => !line.startsWith('===>'))
        .map(line => line.trim())
        .filter(app => !EXCLUDED_APPS.includes(app));
      
      return apps;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Failed to list Dokku apps:', message);
      throw new Error(`Failed to list Dokku apps: ${message}`);
    }
  }

  /**
   * Start a Dokku container
   */
  static async startContainer(subdomain: string): Promise<void> {
    requireSubdomain(subdomain);
    await this.connect();
    console.log(`Starting container: ${subdomain}`);
    await this.execCommand(`dokku ps:start ${subdomain}`);
  }

  /**
   * Stop a Dokku container
   */
  static async stopContainer(subdomain: string): Promise<void> {
    requireSubdomain(subdomain);
    await this.connect();
    console.log(`Stopping container: ${subdomain}`);
    await this.execCommand(`dokku ps:stop ${subdomain}`);
  }

  /**
   * Restart a Dokku container
   */
  static async restartContainer(subdomain: string): Promise<void> {
    requireSubdomain(subdomain);
    await this.connect();
    console.log(`Restarting container: ${subdomain}`);
    await this.execCommand(`dokku ps:restart ${subdomain}`);
  }

  /**
   * Get container running status
   */
  static async getContainerStatus(subdomain: string): Promise<boolean> {
    requireSubdomain(subdomain);
    await this.connect();
    try {
      const result = await this.execCommand(`dokku ps:report ${subdomain} --running`);
      console.log(`[CONTAINER STATUS] ${subdomain} - stdout: "${result.stdout}" stderr: "${result.stderr}"`);
      // Output is like "true" or "false"
      return result.stdout.trim().toLowerCase() === 'true';
    } catch (error) {
      console.error(`[CONTAINER STATUS] ${subdomain} - error:`, error);
      // If command fails, assume not running
      return false;
    }
  }

  /**
   * Start MongoDB service for an app
   */
  static async startMongoService(subdomain: string): Promise<void> {
    requireSubdomain(subdomain);
    await this.connect();
    const dbName = `${subdomain}-db`;
    console.log(`Starting MongoDB service: ${dbName}`);
    await this.execCommand(`dokku mongo:start ${dbName}`, /already (?:running|started)/i);
    console.log(`MongoDB service started: ${dbName}`);
  }

  /**
   * Stop MongoDB service for an app
   */
  static async stopMongoService(subdomain: string): Promise<void> {
    requireSubdomain(subdomain);
    await this.connect();
    const dbName = `${subdomain}-db`;
    console.log(`Stopping MongoDB service: ${dbName}`);
    await this.execCommand(`dokku mongo:stop ${dbName}`, /already stopped|not running/i);
    console.log(`MongoDB service stopped: ${dbName}`);
  }

  /**
   * Disconnect SSH connection
   */
  static disconnect(): void {
    if (this.isConnected) {
      this.ssh.dispose();
      this.isConnected = false;
    }
  }
}

