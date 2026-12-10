import axios from 'axios';

export class EditorApiService {
  /**
   * Create a git snapshot in the template app
   */
  async createSnapshot(
    appUrl: string,
    editorApiKey: string,
    message: string,
    author?: string
  ): Promise<{
    success: boolean;
    message: string;
    snapshot: {
      hash: string;
      message: string;
      author: string;
      timestamp: string;
    };
  }> {
    try {
      const response = await axios.post(
        `${appUrl}/be/editor/snapshot/create`,
        { message, author },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': editorApiKey,
          },
        }
      );
      return response.data;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to create snapshot: ${message}`);
    }
  }

  /**
   * Revert to a git snapshot in the template app
   */
  async revertSnapshot(
    appUrl: string,
    editorApiKey: string,
    commitHash: string,
    hard: boolean = false
  ): Promise<{
    success: boolean;
    message: string;
    snapshot: unknown;
    restarted: boolean;
  }> {
    try {
      const response = await axios.post(
        `${appUrl}/be/editor/snapshot/revert`,
        { hash: commitHash, hard },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': editorApiKey,
          },
        }
      );
      return response.data;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to revert snapshot: ${message}`);
    }
  }

  /**
   * Set git remote URL in the template app
   */
  async setGitRemote(
    appUrl: string,
    editorApiKey: string,
    repoUrl: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await axios.post(
        `${appUrl}/be/editor/git/remote`,
        { url: repoUrl },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': editorApiKey,
          },
        }
      );
      return response.data;
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: { error?: string } }; message?: string };
      const errorDetails = axiosError.response?.data?.error || axiosError.message || 'Unknown error';
      const fullError = axiosError.response?.data ? JSON.stringify(axiosError.response.data) : axiosError.message;
      console.error('Failed to set git remote:', fullError);
      throw new Error(`Failed to set git remote: ${errorDetails}`);
    }
  }

  /**
   * Push code to remote repository
   */
  async pushToRemote(
    appUrl: string,
    editorApiKey: string,
    githubToken: string
  ): Promise<{
    success: boolean;
    message: string;
    branch: string;
    forced: boolean;
  }> {
    try {
      const response = await axios.post(
        `${appUrl}/be/editor/git/push`,
        { token: githubToken },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': editorApiKey,
          },
        }
      );
      return response.data;
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: { error?: string } }; message?: string };
      const errorDetails = axiosError.response?.data?.error || axiosError.message || 'Unknown error';
      const fullError = axiosError.response?.data ? JSON.stringify(axiosError.response.data) : axiosError.message;
      console.error('Failed to push to remote:', fullError);
      throw new Error(`Failed to push to remote: ${errorDetails}`);
    }
  }

  /**
   * Run build check (validates compilation without affecting production)
   */
  async buildCheck(
    appUrl: string,
    editorApiKey: string
  ): Promise<{
    success: boolean;
    output?: string;
    error?: string;
    stderr?: string;
  }> {
    try {
      const response = await axios.post(
        `${appUrl}/be/editor/build-check`,
        {},
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': editorApiKey,
          },
          timeout: 120000, // 2 minutes
        }
      );
      return response.data;
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: { error?: string; stderr?: string } }; message?: string };
      const errorDetails = axiosError.response?.data?.error || axiosError.message || 'Unknown error';
      const stderr = axiosError.response?.data?.stderr;
      throw new Error(`Build check failed: ${errorDetails}${stderr ? '\n' + stderr : ''}`);
    }
  }

  /**
   * Run ESLint to check for code quality issues and React Native best practices
   * @param appUrl - The deployed app URL
   * @param editorApiKey - Editor API key
   * @param targetPath - Optional relative path to lint (e.g., "src/screens/HomeScreen.tsx")
   */
  async lint(
    appUrl: string,
    editorApiKey: string,
    targetPath?: string
  ): Promise<{
    success: boolean;
    output: string;
    errorCount: number;
    warningCount: number;
    path?: string;
  }> {
    try {
      const response = await axios.post(
        `${appUrl}/be/editor/lint`,
        targetPath ? { path: targetPath } : {},
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': editorApiKey,
          },
          timeout: 60000, // 1 minute
        }
      );
      return response.data;
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: { output?: string; errorCount?: number; warningCount?: number } }; message?: string };
      // Lint endpoint returns 200 even on lint errors, so this is a real failure
      const errorDetails = axiosError.message || 'Unknown error';
      throw new Error(`Lint failed: ${errorDetails}`);
    }
  }
}

