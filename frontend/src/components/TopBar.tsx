import { observer } from 'mobx-react-lite';
import { Link, useNavigate } from 'react-router-dom';
import { MdLogout, MdVisibility, MdEdit, MdDelete, MdSettings, MdPlayArrow, MdStop, MdRefresh, MdExpandMore, MdStorage, MdPublish, MdHistory, MdSave, MdExtension, MdLightMode, MdDarkMode, MdImage, MdPeople, MdCloud, MdCode, MdInfo, MdDns, MdAccountTree } from 'react-icons/md';
import { FaGithub } from 'react-icons/fa';
import { componentStore } from '../stores/ComponentStore';
import { appStore } from '../stores/AppStore';
import { authStore } from '../stores/AuthStore';
import ThemeEditorModal from './ThemeEditorModal';
import { showConfirm } from './ConfirmModal';
import { themeStore } from '../stores/ThemeStore';
import { uiStore } from '../stores/UIStore';
import type { SavedTheme } from '../types/theme';
import { showToast } from '../utils/toast';
import AutoSaveIndicator from './AutoSaveIndicator';
import { editorApiService } from '../services/EditorApiService';
import { parseService } from '../services/ParseService';
import { useState, useRef, useEffect } from 'react';

const TopBar = observer(() => {
  const navigate = useNavigate();
  const [showServerDropdown, setShowServerDropdown] = useState(false);
  const [showDeployDropdown, setShowDeployDropdown] = useState(false);
  const [showVersioningDropdown, setShowVersioningDropdown] = useState(false);
  const [showSettingsDropdown, setShowSettingsDropdown] = useState(false);
  const [performingAction, setPerformingAction] = useState(false);
  const [actionMessage, setActionMessage] = useState('Please wait while the server is being updated...');
  const [serverStatus, setServerStatus] = useState<{ running: boolean; loading: boolean }>({ running: false, loading: false });
  const [containerStatus, setContainerStatus] = useState<{ running: boolean; deployed: boolean; loading: boolean }>({ running: false, deployed: false, loading: false });
  const [parseServerUrl, setParseServerUrl] = useState<string>('');
  const [hasGitHubConfig, setHasGitHubConfig] = useState(false);
  const serverDropdownRef = useRef<HTMLDivElement>(null);
  const deployDropdownRef = useRef<HTMLDivElement>(null);
  const versioningDropdownRef = useRef<HTMLDivElement>(null);
  const settingsDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (serverDropdownRef.current && !serverDropdownRef.current.contains(e.target as Node)) {
        setShowServerDropdown(false);
      }
      if (deployDropdownRef.current && !deployDropdownRef.current.contains(e.target as Node)) {
        setShowDeployDropdown(false);
      }
      if (versioningDropdownRef.current && !versioningDropdownRef.current.contains(e.target as Node)) {
        setShowVersioningDropdown(false);
      }
      if (settingsDropdownRef.current && !settingsDropdownRef.current.contains(e.target as Node)) {
        setShowSettingsDropdown(false);
      }
    };

    const anyOpen = showServerDropdown || showDeployDropdown || showVersioningDropdown || showSettingsDropdown;
    if (anyOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showServerDropdown, showDeployDropdown, showVersioningDropdown, showSettingsDropdown]);

  // Fetch server status when server dropdown opens
  useEffect(() => {
    const fetchExpoStatus = async () => {
      if (!showServerDropdown || !componentStore.appUrl || !componentStore.currentAppId) return;

      setServerStatus({ running: false, loading: true });

      try {
        const status = await editorApiService.getExpoServerStatus();
        setServerStatus({ running: status.running, loading: false });
      } catch (error) {
        console.error('Failed to get server status:', error);
        setServerStatus({ running: false, loading: false });
      }
    };

    const fetchContainerStatus = async () => {
      if (!showServerDropdown || !appStore.currentApp) return;

      setContainerStatus({ running: false, deployed: false, loading: true });

      try {
        const status = await parseService.getContainerStatus(appStore.currentApp._id);
        setContainerStatus({ running: status.running, deployed: status.deployed, loading: false });
      } catch (error) {
        console.error('Failed to get container status:', error);
        setContainerStatus({ running: false, deployed: false, loading: false });
      }
    };

    if (showServerDropdown) {
      fetchExpoStatus();
      fetchContainerStatus();
    }
  }, [showServerDropdown]);

  // Fetch app config when deploy or settings dropdown opens
  useEffect(() => {
    const fetchAppConfig = async () => {
      if ((!showDeployDropdown && !showSettingsDropdown) || !appStore.currentApp) return;

      try {
        const response = await parseService.getAppConfig(appStore.currentApp._id);
        setHasGitHubConfig(!!response.config.githubRepoUrl);
        setParseServerUrl(response.config.parseServerUrl || '');
      } catch (error) {
        console.error('Failed to get app config:', error);
        setHasGitHubConfig(false);
      }
    };

    if (showDeployDropdown || showSettingsDropdown) {
      fetchAppConfig();
    }
  }, [showDeployDropdown, showSettingsDropdown]);

  const handleContainerAction = async (action: 'start' | 'stop' | 'restart') => {
    if (!appStore.currentApp) {
      showToast('App not found', 'error');
      return;
    }

    const actionLabels = {
      start: 'Starting',
      stop: 'Stopping',
      restart: 'Restarting'
    };

    setActionMessage(`${actionLabels[action]} container...`);
    setPerformingAction(true);
    setShowServerDropdown(false);

    try {
      if (action === 'start') {
        await parseService.containerStart(appStore.currentApp._id);
      } else if (action === 'stop') {
        await parseService.containerStop(appStore.currentApp._id);
      } else if (action === 'restart') {
        await parseService.containerRestart(appStore.currentApp._id);
      }

      showToast(`Container ${action}ed successfully`, 'success');
      
      // Reload page when container is stopped so ContainerGuard shows the stopped screen
      if (action === 'stop') {
        window.location.reload();
      }
    } catch (error: any) {
      console.error(`Failed to ${action} container:`, error);
      showToast(error.message || `Failed to ${action} container`, 'error');
    } finally {
      setPerformingAction(false);
    }
  };

  const handleExpoAction = async (action: 'start' | 'stop' | 'restart') => {
    if (!componentStore.appUrl || !componentStore.currentAppId) {
      showToast('App configuration not available', 'error');
      return;
    }

    setActionMessage('Please wait while the server is being updated...');
    setPerformingAction(true);
    setShowServerDropdown(false);

    try {
      if (action === 'start') {
        await editorApiService.startExpoServer();
        // Reload iframe after 1 second
        setTimeout(() => {
          const iframe = document.querySelector('iframe[title="App Preview"]') as HTMLIFrameElement;
          if (iframe) {
            iframe.src = iframe.src;
          }
        }, 1000);
      } else if (action === 'stop') {
        await editorApiService.stopExpoServer();
      } else if (action === 'restart') {
        await editorApiService.restartExpoServer();
        // Reload iframe after 1 second
        setTimeout(() => {
          const iframe = document.querySelector('iframe[title="App Preview"]') as HTMLIFrameElement;
          if (iframe) {
            iframe.src = iframe.src;
          }
        }, 1000);
      }

      showToast(`Expo server ${action}ed successfully`, 'success');
    } catch (error) {
      console.error(`Failed to ${action} Expo server:`, error);
      showToast(`Failed to ${action} Expo server`, 'error');
    } finally {
      setPerformingAction(false);
    }
  };

  const handlePublish = async () => {
    if (!componentStore.appUrl || !componentStore.currentAppId) {
      showToast('App configuration not available', 'error');
      return;
    }

    if (!appStore.currentApp) {
      showToast('App not found', 'error');
      return;
    }

    setActionMessage('Creating snapshot before publish...');
    setPerformingAction(true);
    setShowDeployDropdown(false);

    try {
      // Create snapshot before publish
      await parseService.createSnapshot(
        appStore.currentApp._id,
        `Pre-publish snapshot (${new Date().toLocaleString()})`
      );
      showToast('Snapshot created before publish', 'info');

      setActionMessage('Building production app. This may take a few minutes...');
      await editorApiService.publishApp();
      showToast('App published successfully', 'success');
      
      // Show success modal with URL
      uiStore.showPublishSuccessModal(componentStore.appUrl);
    } catch (error) {
      console.error('Failed to publish app:', error);
      showToast('Failed to publish app', 'error');
    } finally {
      setPerformingAction(false);
    }
  };

  const handlePushToGitHub = async () => {
    if (!appStore.currentApp) {
      showToast('App not found', 'error');
      return;
    }

    setActionMessage('Pushing code to GitHub...');
    setPerformingAction(true);
    setShowDeployDropdown(false);

    try {
      const result = await parseService.pushToGitHub(appStore.currentApp._id);
      showToast(result.message, 'success');
      if (result.forced) {
        showToast('Force push was used to resolve conflicts', 'info');
      }
    } catch (error: any) {
      console.error('Failed to push to GitHub:', error);
      showToast(error.response?.data?.error || 'Failed to push to GitHub', 'error');
    } finally {
      setPerformingAction(false);
    }
  };

  const handleThemeSave = async (theme: SavedTheme) => {
    try {
      await themeStore.saveTheme(theme);
      themeStore.setActiveTheme(theme.id);
      uiStore.setShowThemeEditor(false);
      showToast('Theme saved successfully', 'success');
    } catch (error) {
      console.error('Failed to save theme:', error);
      showToast('Failed to save theme', 'error');
    }
  };

  const handleThemeModeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    themeStore.setThemeMode(e.target.value as 'light' | 'dark');
  };

  const handleThemeChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value === 'new') {
      uiStore.setShowThemeEditor(true);
      return;
    }
    await themeStore.setActiveTheme(value);
  };

  const handleDeleteTheme = async () => {
    const savedTheme = themeStore.themes.find(t => t.id === themeStore.activeThemeId);
    const confirmed = await showConfirm(
      `Are you sure you want to delete the theme "${savedTheme?.name}"?`,
      {
        title: 'Delete Theme',
        confirmText: 'Delete',
        isDanger: true,
      }
    );
    if (confirmed) {
      await themeStore.deleteTheme(themeStore.activeThemeId);
    }
  };

  const handleLogout = () => {
    authStore.logout();
    window.location.href = '/';
  };

  const currentTheme = themeStore.themes.find(t => t.id === themeStore.activeThemeId);

  return (
    <>
      <div className="navbar bg-base-200 text-base-content border-b border-base-300 px-3 min-h-12 h-12">
        <div className="flex-1 flex items-center gap-2">

        <Link to="/apps" className="text-base font-semibold hover:opacity-80 transition-opacity flex items-center gap-2" title="Go to apps">
          <img src="/brand/ordox-logo-sm.png" alt="Ordox" className="h-8 w-8" />
          Apps
        </Link>

        {appStore.currentApp && (
          <>
            <span className="text-base-content/40">/</span>
            <span className="text-sm font-medium">
              {appStore.currentApp.name}
            </span>

            {!appStore.isOwner && (
              <span className={`badge badge-xs ${appStore.currentAppPermission === 'view' ? 'badge-info' : 'badge-success'} gap-1`}>
                {appStore.currentAppPermission === 'view' ? (
                  <><MdVisibility size={12} /> View Only</>
                ) : (
                  <><MdEdit size={12} /> Can Edit</>
                )}
              </span>
            )}
          </>
        )}

          {/* Auto-save indicator */}
          <AutoSaveIndicator />
          
          
        </div>
        <div className="flex-none">
          <div className="flex items-center gap-1.5">
            {/* Server Dropdown */}
            {appStore.currentApp && (
              <div className="dropdown dropdown-end" ref={serverDropdownRef}>
                <button
                  tabIndex={0}
                  className="btn btn-xs h-8 min-h-8 btn-ghost gap-1"
                  onClick={() => setShowServerDropdown(!showServerDropdown)}
                  disabled={performingAction}
                >
                  <MdDns size={14} />
                  Server
                  <MdExpandMore size={14} className={`transition-transform ${showServerDropdown ? 'rotate-180' : ''}`} />
                </button>

                {showServerDropdown && (
                  <ul tabIndex={0} className="dropdown-content menu menu-sm p-2 shadow bg-base-100 text-base-content rounded-box w-52 mt-2 z-[100]">
                    <li className="menu-title">
                      <span className="flex items-center justify-between">
                        <span>Expo Dev Server</span>
                        {serverStatus.loading ? (
                          <span className="loading loading-spinner loading-xs"></span>
                        ) : (
                          <span className={`badge badge-xs ${serverStatus.running ? 'badge-success' : 'badge-error'}`}>
                            {serverStatus.running ? 'Running' : 'Stopped'}
                          </span>
                        )}
                      </span>
                    </li>
                    <li>
                      <button
                        onClick={() => handleExpoAction('start')}
                        disabled={performingAction || serverStatus.loading || serverStatus.running}
                        className={performingAction || serverStatus.loading || serverStatus.running ? 'opacity-40 cursor-not-allowed' : ''}
                      >
                        <MdPlayArrow size={16} />
                        Start
                      </button>
                    </li>
                    <li>
                      <button
                        onClick={() => handleExpoAction('restart')}
                        disabled={performingAction || serverStatus.loading || !serverStatus.running}
                        className={performingAction || serverStatus.loading || !serverStatus.running ? 'opacity-40 cursor-not-allowed' : ''}
                      >
                        <MdRefresh size={16} />
                        Restart
                      </button>
                    </li>
                    <li>
                      <button
                        onClick={() => handleExpoAction('stop')}
                        disabled={performingAction || serverStatus.loading || !serverStatus.running}
                        className={performingAction || serverStatus.loading || !serverStatus.running ? 'opacity-40 cursor-not-allowed' : ''}
                      >
                        <MdStop size={16} />
                        Stop
                      </button>
                    </li>
                    <li className="menu-title pt-2">
                      <span className="flex items-center justify-between">
                        <span>Container</span>
                        {containerStatus.loading ? (
                          <span className="loading loading-spinner loading-xs"></span>
                        ) : !containerStatus.deployed ? (
                          <span className="badge badge-xs badge-ghost">Not Deployed</span>
                        ) : (
                          <span className={`badge badge-xs ${containerStatus.running ? 'badge-success' : 'badge-error'}`}>
                            {containerStatus.running ? 'Running' : 'Stopped'}
                          </span>
                        )}
                      </span>
                    </li>
                    <li>
                      <button
                        onClick={() => handleContainerAction('start')}
                        disabled={performingAction || containerStatus.loading || !containerStatus.deployed || containerStatus.running}
                        className={performingAction || containerStatus.loading || !containerStatus.deployed || containerStatus.running ? 'opacity-40 cursor-not-allowed' : ''}
                      >
                        <MdPlayArrow size={16} />
                        Start
                      </button>
                    </li>
                    <li>
                      <button
                        onClick={() => handleContainerAction('restart')}
                        disabled={performingAction || containerStatus.loading || !containerStatus.deployed || !containerStatus.running}
                        className={performingAction || containerStatus.loading || !containerStatus.deployed || !containerStatus.running ? 'opacity-40 cursor-not-allowed' : ''}
                      >
                        <MdRefresh size={16} />
                        Restart
                      </button>
                    </li>
                    <li>
                      <button
                        onClick={() => handleContainerAction('stop')}
                        disabled={performingAction || containerStatus.loading || !containerStatus.deployed || !containerStatus.running}
                        className={performingAction || containerStatus.loading || !containerStatus.deployed || !containerStatus.running ? 'opacity-40 cursor-not-allowed' : ''}
                      >
                        <MdStop size={16} />
                        Stop
                      </button>
                    </li>
                  </ul>
                )}
              </div>
            )}

            {/* Deploy Dropdown */}
            {appStore.currentApp && (
              <div className="dropdown dropdown-end" ref={deployDropdownRef}>
                <button
                  tabIndex={0}
                  className="btn btn-xs h-8 min-h-8 btn-ghost gap-1"
                  onClick={() => setShowDeployDropdown(!showDeployDropdown)}
                  disabled={performingAction}
                >
                  <MdCloud size={14} />
                  Deploy
                  <MdExpandMore size={14} className={`transition-transform ${showDeployDropdown ? 'rotate-180' : ''}`} />
                </button>

                {showDeployDropdown && (
                  <ul tabIndex={0} className="dropdown-content menu menu-sm p-2 shadow bg-base-100 text-base-content rounded-box w-48 mt-2 z-[100]">
                    <li>
                      <button
                        onClick={handlePublish}
                        disabled={performingAction}
                        className={performingAction ? 'opacity-40 cursor-not-allowed' : ''}
                      >
                        <MdPublish size={16} />
                        Publish App
                      </button>
                    </li>
                    <li>
                      <button
                        onClick={handlePushToGitHub}
                        disabled={performingAction || !hasGitHubConfig}
                        className={performingAction || !hasGitHubConfig ? 'opacity-40 cursor-not-allowed' : ''}
                        title={!hasGitHubConfig ? 'No GitHub repository linked. Configure in Settings.' : ''}
                      >
                        <FaGithub size={16} />
                        Push to GitHub
                      </button>
                    </li>
                  </ul>
                )}
              </div>
            )}

            {/* Versioning Dropdown */}
            {appStore.currentApp && (
              <div className="dropdown dropdown-end" ref={versioningDropdownRef}>
                <button
                  tabIndex={0}
                  className="btn btn-xs h-8 min-h-8 btn-ghost gap-1"
                  onClick={() => setShowVersioningDropdown(!showVersioningDropdown)}
                  disabled={performingAction}
                >
                  <MdHistory size={14} />
                  Versioning
                  <MdExpandMore size={14} className={`transition-transform ${showVersioningDropdown ? 'rotate-180' : ''}`} />
                </button>

                {showVersioningDropdown && (
                  <ul tabIndex={0} className="dropdown-content menu menu-sm p-2 shadow bg-base-100 text-base-content rounded-box w-48 mt-2 z-[100]">
                    <li>
                      <button
                        onClick={() => {
                          setShowVersioningDropdown(false);
                          uiStore.openCreateSnapshotModal();
                        }}
                      >
                        <MdSave size={16} />
                        Create Snapshot
                      </button>
                    </li>
                    <li>
                      <button
                        onClick={() => {
                          setShowVersioningDropdown(false);
                          uiStore.openSnapshotsModal();
                        }}
                      >
                        <MdHistory size={16} />
                        View Snapshots
                      </button>
                    </li>
                    <li>
                      <button
                        onClick={() => {
                          setShowVersioningDropdown(false);
                          uiStore.openScreenshotsModal();
                        }}
                      >
                        <MdImage size={16} />
                        View Screenshots
                      </button>
                    </li>
                  </ul>
                )}
              </div>
            )}

            {/* Settings Dropdown */}
            {appStore.currentApp && (
              <div className="dropdown dropdown-end" ref={settingsDropdownRef}>
                <button
                  tabIndex={0}
                  className="btn btn-xs h-8 min-h-8 btn-ghost gap-1"
                  onClick={() => setShowSettingsDropdown(!showSettingsDropdown)}
                  disabled={performingAction}
                >
                  <MdSettings size={14} />
                  Settings
                  <MdExpandMore size={14} className={`transition-transform ${showSettingsDropdown ? 'rotate-180' : ''}`} />
                </button>

                {showSettingsDropdown && (
                  <ul tabIndex={0} className="dropdown-content menu menu-sm p-2 shadow bg-base-100 text-base-content rounded-box w-52 mt-2 z-[100]">
                    <li className="menu-title">
                      <span>App Settings</span>
                    </li>
                    <li>
                      <button onClick={() => {
                        navigate(`/apps/${appStore.currentApp!._id}/settings/info`);
                        setShowSettingsDropdown(false);
                      }}>
                        <MdInfo size={16} />
                        App Information
                      </button>
                    </li>
                    <li>
                      <button onClick={() => {
                        navigate(`/apps/${appStore.currentApp!._id}/settings/permissions`);
                        setShowSettingsDropdown(false);
                      }}>
                        <MdPeople size={16} />
                        Permissions
                      </button>
                    </li>
                    <li>
                      <button onClick={() => {
                        navigate(`/apps/${appStore.currentApp!._id}/settings/backend`);
                        setShowSettingsDropdown(false);
                      }}>
                        <MdDns size={16} />
                        Backend Configuration
                      </button>
                    </li>
                    <li>
                      <button onClick={() => {
                        navigate(`/apps/${appStore.currentApp!._id}/settings/github`);
                        setShowSettingsDropdown(false);
                      }}>
                        <FaGithub size={16} />
                        GitHub
                      </button>
                    </li>
                    <li>
                      <button onClick={() => {
                        navigate(`/apps/${appStore.currentApp!._id}/settings/template`);
                        setShowSettingsDropdown(false);
                      }}>
                        <MdCode size={16} />
                        Template
                      </button>
                    </li>
                    <li>
                      <button onClick={() => {
                        navigate(`/apps/${appStore.currentApp!._id}/wireframe`);
                        setShowSettingsDropdown(false);
                      }}>
                        <MdAccountTree size={16} />
                        Navigation Wireframe
                      </button>
                    </li>
                    <li className="menu-title pt-2">
                      <span>Resources</span>
                    </li>
                    {parseServerUrl && (
                      <li>
                        <button onClick={() => {
                          window.open(parseServerUrl, '_blank');
                          setShowSettingsDropdown(false);
                        }}>
                          <MdStorage size={16} />
                          Database
                        </button>
                      </li>
                    )}
                    <li>
                      <button
                        onClick={() => {
                          setShowSettingsDropdown(false);
                          uiStore.openPackagesModal();
                        }}
                      >
                        <MdExtension size={16} />
                        Manage Packages
                      </button>
                    </li>
                  </ul>
                )}
              </div>
            )}

            {/* Theme Mode Selector */}
            <div className="relative">
              <select
                className="select select-xs select-bordered bg-base-100 text-base-content h-8 min-h-8 px-7 text-xs"
                value={themeStore.themeMode}
                onChange={handleThemeModeChange}
                title="Theme mode"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
              <div className="absolute left-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-base-content z-10">
                {themeStore.themeMode === 'light' ? <MdLightMode size={14} /> : <MdDarkMode size={14} />}
              </div>
            </div>

            {/* Theme Selector */}
            <select
              className="select select-xs select-bordered bg-base-100 text-base-content h-8 min-h-8 min-w-28 text-xs"
              value={themeStore.activeThemeId}
              onChange={handleThemeChange}
              title="Select theme"
            >
              <option value="default">Default</option>
              {themeStore.themes.map((theme) => (
                <option key={theme.id} value={theme.id}>
                  {theme.name}
                </option>
              ))}
              <option value="new">+ New</option>
            </select>

            {/* Theme Edit/Delete Buttons */}
            {themeStore.isCustomTheme && (
              <>
                <button
                  className="btn btn-xs btn-square btn-ghost hover:bg-success hover:text-success-content h-8 min-h-8 w-8"
                  onClick={() => uiStore.setShowThemeEditor(true)}
                  title="Edit theme"
                >
                  <MdEdit size={14} />
                </button>
                <button
                  className="btn btn-xs btn-square btn-ghost hover:bg-error hover:text-error-content h-8 min-h-8 w-8"
                  onClick={handleDeleteTheme}
                  title="Delete theme"
                >
                  <MdDelete size={14} />
                </button>
              </>
            )}

            {/* Separator */}
            <div className="divider divider-horizontal mx-0.5 h-6"></div>

            {/* Editor Mode Toggle */}
            <div className="join flex-shrink-0">
              <button
                className={`join-item btn btn-xs ${uiStore.editorMode === 'visual' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => uiStore.setEditorMode('visual')}
                title="Visual Builder - Manual editing mode"
              >
                Visual Builder
              </button>
              <button
                className={`join-item btn btn-xs ${uiStore.editorMode === 'agent' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => uiStore.setEditorMode('agent')}
                title="Ordo AI - AI-assisted building"
              >
                Ordo AI
              </button>
            </div>

            {/* Separator */}
            <div className="divider divider-horizontal mx-1 h-6"></div>

            {/* User Dropdown */}
            <div className="dropdown dropdown-end">
              <div tabIndex={0} role="button" className="btn btn-xs btn-ghost btn-circle h-8 min-h-8 w-8">
                {authStore.avatarUrl ? (
                  <img src={authStore.avatarUrl} alt={authStore.user?.email} className="rounded-full w-full h-full object-cover" />
                ) : (
                  <div className="bg-base-300 rounded-full w-full h-full flex items-center justify-center text-xs font-semibold">
                    {authStore.user?.email?.[0]?.toUpperCase()}
                  </div>
                )}
              </div>
              <ul tabIndex={0} className="dropdown-content menu menu-sm p-2 shadow bg-base-100 text-base-content rounded-box w-52 mt-2 z-[100]">
                <li className="menu-title">
                  <span>{authStore.user?.email}</span>
                </li>
                <li>
                  <Link to="/settings">
                    <MdSettings size={16} />
                    User Settings
                  </Link>
                </li>
                <li>
                  <a onClick={handleLogout}>
                    <MdLogout size={16} />
                    Logout
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      {uiStore.showThemeEditor && (
        <ThemeEditorModal
          theme={currentTheme || null}
          mode={themeStore.themeMode}
          onSave={handleThemeSave}
          onClose={() => uiStore.setShowThemeEditor(false)}
        />
      )}

      {/* Non-dismissible modal for expo actions and publishing */}
      {performingAction && (
        <dialog className="modal modal-open">
          <div className="modal-box">
            <div className="flex flex-col items-center gap-4">
              <span className="loading loading-spinner loading-lg"></span>
              <h3 className="text-lg font-semibold">Processing</h3>
              <p className="text-sm text-base-content/70">{actionMessage}</p>
            </div>
          </div>
          <div className="modal-backdrop bg-black/50"></div>
        </dialog>
      )}
    </>
  );
});

export default TopBar;
