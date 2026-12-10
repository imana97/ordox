import { observer } from 'mobx-react-lite';
import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MdArrowBack, MdAdd, MdDelete, MdSave, MdWarning, MdContentCopy, MdOpenInNew, MdVisibility, MdVisibilityOff, MdUpload, MdCheck, MdClose } from 'react-icons/md';
import CodeEditor from '@uiw/react-textarea-code-editor';
import { appStore } from '../stores/AppStore';
import { authStore } from '../stores/AuthStore';
import { parseService } from '../services/ParseService';
import { showToast } from '../utils/toast';
import GitHubTab from '../components/app-settings/GitHubTab';

const AppSettingsPage = observer(() => {
  const { appId, tab } = useParams<{ appId: string; tab?: string }>();
  const navigate = useNavigate();
  const addPermissionModalRef = useRef<HTMLDialogElement>(null);
  const deleteAppModalRef = useRef<HTMLDialogElement>(null);

  const [appName, setAppName] = useState('');
  const [appDescription, setAppDescription] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const activeTab = tab || 'info'; // Default to 'info' if no tab specified
  const [appConfig, setAppConfig] = useState<any>(null);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Expo app.json configuration state
  const [expoConfig, setExpoConfig] = useState<any>(null);
  const [loadingExpoConfig, setLoadingExpoConfig] = useState(false);
  const [savingExpoConfig, setSavingExpoConfig] = useState(false);
  
  // Simple fields
  const [version, setVersion] = useState('1.0.0');
  const [slug, setSlug] = useState('');
  const [owner, setOwner] = useState('');
  const [orientation, setOrientation] = useState('default');
  const [primaryColor, setPrimaryColor] = useState('#E6F4FE');
  const [backgroundColor, setBackgroundColor] = useState('#ffffff');
  const [githubUrl, setGithubUrl] = useState('');
  
  // iOS fields
  const [iosBundleId, setIosBundleId] = useState('');
  const [iosBuildNumber, setIosBuildNumber] = useState('1');
  const [iosSupportsTablet, setIosSupportsTablet] = useState(true);
  const [iosUserInterfaceStyle, setIosUserInterfaceStyle] = useState('light');
  
  // Android fields
  const [androidPackage, setAndroidPackage] = useState('');
  const [androidVersionCode, setAndroidVersionCode] = useState(1);
  const [androidUserInterfaceStyle, setAndroidUserInterfaceStyle] = useState('light');
  
  // Complex fields (JSON editors for advanced config)
  const [iosAdvancedConfig, setIosAdvancedConfig] = useState('{}');
  const [androidAdvancedConfig, setAndroidAdvancedConfig] = useState('{}');
  const [webConfig, setWebConfig] = useState('{}');
  const [splash, setSplash] = useState('{}');
  const [plugins, setPlugins] = useState('[]');
  const [extra, setExtra] = useState('{}');

  // Template state
  const [template, setTemplate] = useState<{
    id: string;
    title: string;
    description: string;
    keywords: string[];
    category: string;
    displayImage?: string;
    version: number;
    isApproved: boolean;
  } | null>(null);
  const [templateTitle, setTemplateTitle] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [templateKeywords, setTemplateKeywords] = useState('');
  const [templateCategory, setTemplateCategory] = useState('');
  const [templateCategories, setTemplateCategories] = useState<string[]>([]);
  const [templateImagePreview, setTemplateImagePreview] = useState<string | null>(null);
  const [templateImageFile, setTemplateImageFile] = useState<File | null>(null);
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [templateLoaded, setTemplateLoaded] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [updateTemplateCode, setUpdateTemplateCode] = useState(false);

  useEffect(() => {
    if (!appId) return;

    const loadData = async () => {
      try {
        await appStore.selectApp(appId);
        if (appStore.currentApp) {
          setAppName(appStore.currentApp.name);
          setAppDescription(appStore.currentApp.description);
        }

        // Only owner can manage permissions
        if (appStore.isOwner) {
          await appStore.fetchPermissions(appId);
        } else {
          navigate(`/apps/${appId}`);
        }
      } catch {
        showToast('Failed to load app settings', 'error');
        navigate('/apps');
      }
    };

    loadData();
    
    // Redirect to /info if no tab is specified
    if (!tab) {
      navigate(`/apps/${appId}/settings/info`, { replace: true });
    }
  }, [appId, tab, navigate]);

  // Load deployment config when backend tab is active
  useEffect(() => {
    if (activeTab === 'backend' && appId && !appConfig && !loadingConfig) {
      const loadConfig = async () => {
        try {
          setLoadingConfig(true);
          const data = await parseService.getAppConfig(appId);
          setAppConfig(data.config);
        } catch (error) {
          showToast('Failed to load backend configuration', 'error');
        } finally {
          setLoadingConfig(false);
        }
      };
      loadConfig();
    }
  }, [activeTab, appId, appConfig, loadingConfig]);

  // Load expo app.json config when info tab is active
  useEffect(() => {
    if (activeTab === 'info' && appId && !expoConfig && !loadingExpoConfig) {
      const loadExpoConfig = async () => {
        try {
          setLoadingExpoConfig(true);
          const config = await parseService.getAppConfig(appId);
          
          // Store appConfig for saving later
          setAppConfig(config.config);
          
          if (config.config.appUrl) {
            const { editorApiService } = await import('../services/EditorApiService');
            editorApiService.setAppId(appId || null);
            const expoData = await editorApiService.getAppConfig();
            
            setExpoConfig(expoData);
            // Populate simple fields
            setVersion(expoData.expo.version || '1.0.0');
            setSlug(expoData.expo.slug || '');
            setOwner(expoData.expo.owner || '');
            setOrientation(expoData.expo.orientation || 'default');
            setPrimaryColor(expoData.expo.primaryColor || '#E6F4FE');
            setBackgroundColor(expoData.expo.backgroundColor || '#ffffff');
            setGithubUrl(expoData.expo.githubUrl || '');
            
            // iOS fields
            setIosBundleId(expoData.expo.ios?.bundleIdentifier || '');
            setIosBuildNumber(expoData.expo.ios?.buildNumber || '1');
            setIosSupportsTablet(expoData.expo.ios?.supportsTablet ?? true);
            setIosUserInterfaceStyle(expoData.expo.ios?.userInterfaceStyle || 'light');
            
            // Android fields
            setAndroidPackage(expoData.expo.android?.package || '');
            setAndroidVersionCode(expoData.expo.android?.versionCode || 1);
            setAndroidUserInterfaceStyle(expoData.expo.android?.userInterfaceStyle || 'light');
            
            // Populate advanced config as JSON (exclude basic fields we're showing individually)
            const iosAdvanced = { ...expoData.expo.ios };
            delete iosAdvanced.bundleIdentifier;
            delete iosAdvanced.buildNumber;
            delete iosAdvanced.supportsTablet;
            delete iosAdvanced.userInterfaceStyle;
            setIosAdvancedConfig(JSON.stringify(iosAdvanced, null, 2));
            
            const androidAdvanced = { ...expoData.expo.android };
            delete androidAdvanced.package;
            delete androidAdvanced.versionCode;
            delete androidAdvanced.userInterfaceStyle;
            setAndroidAdvancedConfig(JSON.stringify(androidAdvanced, null, 2));
            
            setWebConfig(JSON.stringify(expoData.expo.web || {}, null, 2));
            setSplash(JSON.stringify(expoData.expo.splash || {}, null, 2));
            setPlugins(JSON.stringify(expoData.expo.plugins || [], null, 2));
            setExtra(JSON.stringify(expoData.expo.extra || {}, null, 2));
          }
        } catch (error) {
          console.error('Failed to load expo config:', error);
        } finally {
          setLoadingExpoConfig(false);
        }
      };
      loadExpoConfig();
    }
  }, [activeTab, appId, expoConfig, loadingExpoConfig]);

  // Load template data when template tab is active
  useEffect(() => {
    if (activeTab === 'template' && appId && !loadingTemplate && !templateLoaded) {
      const loadTemplateData = async () => {
        try {
          setLoadingTemplate(true);
          
          // Load categories
          const { categories } = await parseService.getTemplateCategories();
          setTemplateCategories(categories);
          
          // Load existing template for this app
          const { template: existingTemplate } = await parseService.getMyTemplate(appId);
          
          if (existingTemplate) {
            setTemplate(existingTemplate);
            setTemplateTitle(existingTemplate.title);
            setTemplateDescription(existingTemplate.description || '');
            setTemplateKeywords(existingTemplate.keywords?.join(', ') || '');
            setTemplateCategory(existingTemplate.category);
            setTemplateImagePreview(existingTemplate.displayImage || null);
          } else {
            // Pre-fill with app name if no template exists
            setTemplateTitle(appStore.currentApp?.name || '');
            setTemplateDescription(appStore.currentApp?.description || '');
            setTemplateCategory(categories[0] || '');
          }
        } catch (error) {
          console.error('Failed to load template data:', error);
        } finally {
          setLoadingTemplate(false);
          setTemplateLoaded(true);
        }
      };
      loadTemplateData();
    }
  }, [activeTab, appId, loadingTemplate, templateLoaded]);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast(`${label} copied to clipboard`, 'success');
  };

  const handleUpdateApp = async () => {
    if (!appId || !appName.trim()) {
      showToast('App name is required', 'error');
      return;
    }

    setSavingExpoConfig(true);
    try {
      const trimmedName = appName.trim();
      const trimmedDescription = appDescription.trim();
      
      await appStore.updateApp(appId, {
        name: trimmedName,
        description: trimmedDescription,
      });
      
      // Keep the trimmed values in the form
      setAppName(trimmedName);
      setAppDescription(trimmedDescription);
      
      showToast('App updated successfully', 'success');
      
      // Also sync to app.json if expo config exists
      if (expoConfig && appConfig) {
        try {
          const updatedExpoConfig = {
            ...expoConfig,
            expo: {
              ...expoConfig.expo,
              name: trimmedName,
              description: trimmedDescription,
            }
          };
          
          const { editorApiService } = await import('../services/EditorApiService');
          editorApiService.setAppId(appId || null);
          await editorApiService.updateAppConfig(updatedExpoConfig);
          setExpoConfig(updatedExpoConfig);
        } catch (error) {
          console.error('Failed to sync to app.json:', error);
          // Don't show error to user, MongoDB update succeeded
        }
      }
    } catch {
      showToast('Failed to update app', 'error');
    } finally {
      setSavingExpoConfig(false);
    }
  };

  const handleSaveExpoConfig = async () => {
    if (!expoConfig || !appConfig) {
      showToast('App configuration not loaded', 'error');
      return;
    }

    if (!appName.trim()) {
      showToast('App name is required', 'error');
      return;
    }

    setSavingExpoConfig(true);
    try {
      const trimmedName = appName.trim();
      const trimmedDescription = appDescription.trim();
      
      // 1. Update MongoDB first (app name and description)
      await appStore.updateApp(appId!, {
        name: trimmedName,
        description: trimmedDescription,
      });
      
      // Keep the trimmed values in the form
      setAppName(trimmedName);
      setAppDescription(trimmedDescription);
      
      // 2. Parse JSON fields for app.json
      let iosAdvanced, androidAdvanced, web, splashObj, pluginsArr, extraObj;
      try {
        iosAdvanced = JSON.parse(iosAdvancedConfig);
        androidAdvanced = JSON.parse(androidAdvancedConfig);
        web = JSON.parse(webConfig);
        splashObj = JSON.parse(splash);
        pluginsArr = JSON.parse(plugins);
        extraObj = JSON.parse(extra);
      } catch (parseError) {
        showToast('Invalid JSON in one or more fields', 'error');
        setSavingExpoConfig(false);
        return;
      }

      // 3. Merge basic fields with advanced config
      const ios = {
        ...iosAdvanced,
        bundleIdentifier: iosBundleId,
        buildNumber: iosBuildNumber,
        supportsTablet: iosSupportsTablet,
        userInterfaceStyle: iosUserInterfaceStyle,
      };
      
      const android = {
        ...androidAdvanced,
        package: androidPackage,
        versionCode: androidVersionCode,
        userInterfaceStyle: androidUserInterfaceStyle,
      };

      // 4. Update app.json with all fields
      const updatedExpoConfig = {
        ...expoConfig,
        expo: {
          ...expoConfig.expo,
          name: trimmedName,
          description: trimmedDescription,
          version,
          slug,
          owner,
          orientation,
          primaryColor,
          backgroundColor,
          githubUrl,
          ios,
          android,
          web,
          splash: splashObj,
          plugins: pluginsArr,
          extra: extraObj,
        }
      };

      const { editorApiService } = await import('../services/EditorApiService');
      editorApiService.setAppId(appId || null);
      await editorApiService.updateAppConfig(updatedExpoConfig);
      
      setExpoConfig(updatedExpoConfig);
      showToast('App configuration saved successfully', 'success');
    } catch (error) {
      console.error('Failed to save config:', error);
      showToast('Failed to save app configuration', 'error');
    } finally {
      setSavingExpoConfig(false);
    }
  };

  const handleAddPermission = () => {
    addPermissionModalRef.current?.showModal();
  };

  const handleSubmitAddPermission = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!appId) return;

    const formData = new FormData(e.currentTarget);
    const userEmail = (formData.get('userEmail') as string).toLowerCase();
    const permission = formData.get('permission') as 'view' | 'edit';

    if (!userEmail.trim()) {
      showToast('Email is required', 'error');
      return;
    }

    try {
      await appStore.grantPermission(appId, userEmail.trim(), permission);
      addPermissionModalRef.current?.close();
      showToast('Permission granted successfully', 'success');
    } catch (error) {
      const err = error as { response?: { status?: number } };
      if (err.response?.status === 409) {
        showToast('Permission already exists for this user', 'error');
      } else {
        showToast('Failed to grant permission', 'error');
      }
    }
  };

  const handleUpdatePermission = async (permissionId: string, newPermission: 'view' | 'edit') => {
    if (!appId) return;

    try {
      await appStore.updatePermission(appId, permissionId, newPermission);
      showToast('Permission updated successfully', 'success');
    } catch {
      showToast('Failed to update permission', 'error');
    }
  };

  const handleRevokePermission = async (permissionId: string, userEmail: string) => {
    if (!appId) return;

    const confirmed = window.confirm(`Revoke access for ${userEmail}?`);
    if (!confirmed) {
      return;
    }

    try {
      await appStore.revokePermission(appId, permissionId);
      showToast('Permission revoked successfully', 'success');
    } catch {
      showToast('Failed to revoke permission', 'error');
    }
  };

  const handleOpenDeleteModal = () => {
    setDeleteConfirmText('');
    deleteAppModalRef.current?.showModal();
  };

  const handleConfirmDelete = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!appId || !appStore.currentApp) return;

    const expectedName = appStore.currentApp.name;
    if (deleteConfirmText !== expectedName) {
      showToast('App name does not match', 'error');
      return;
    }

    setIsDeleting(true);
    try {
      deleteAppModalRef.current?.close();
      
      // Ensure apps are loaded before deleting
      if (appStore.apps.length === 0) {
        await appStore.fetchApps();
      }
      
      // Navigate to apps page immediately (like deployment)
      navigate('/apps');
      
      // Start deletion (LiveQuery will update the UI)
      await appStore.deleteApp(appId);
      showToast('App is being deleted...', 'info');
      
      // Refresh plan info to update app count
      await authStore.fetchPlanInfo();
    } catch (error) {
      console.error('❌ Delete handler caught error:', error);
      showToast('Failed to delete app', 'error');
      setIsDeleting(false);
    }
  };

  // Template handlers
  const handleTemplateImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showToast('Image must be less than 2MB', 'error');
        return;
      }
      setTemplateImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setTemplateImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveTemplate = async () => {
    if (!appId) return;

    if (!templateTitle.trim()) {
      showToast('Template title is required', 'error');
      return;
    }

    if (!templateCategory) {
      showToast('Please select a category', 'error');
      return;
    }

    setSavingTemplate(true);
    try {
      // Parse keywords from comma-separated string
      const keywords = templateKeywords
        .split(',')
        .map(k => k.trim())
        .filter(k => k.length > 0);

      // Create or update template
      const result = await parseService.createOrUpdateTemplate({
        appId,
        title: templateTitle.trim(),
        description: templateDescription.trim(),
        keywords,
        category: templateCategory,
        updateCode: updateTemplateCode,
      });

      // Upload image if changed
      if (templateImageFile) {
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = (reader.result as string).split(',')[1];
          try {
            const imageResult = await parseService.uploadTemplateImage(
              result.template.objectId,
              base64,
              templateImageFile.name
            );
            setTemplateImagePreview(imageResult.imageUrl);
          } catch (error) {
            console.error('Failed to upload image:', error);
            showToast('Template saved but image upload failed', 'error');
          }
        };
        reader.readAsDataURL(templateImageFile);
      }

      // Update local state
      setTemplate({
        id: result.template.objectId,
        title: result.template.title,
        description: result.template.description || '',
        keywords: result.template.keywords || [],
        category: result.template.category,
        displayImage: result.template.displayImage?.url,
        version: result.version,
        isApproved: false, // Reset on save
      });

      setTemplateImageFile(null);
      setUpdateTemplateCode(false);

      showToast(
        result.isNew 
          ? 'Template created! Awaiting admin approval.' 
          : 'Template updated! Awaiting admin approval.',
        'success'
      );
    } catch (error: any) {
      console.error('Failed to save template:', error);
      showToast(error.message || 'Failed to save template', 'error');
    } finally {
      setSavingTemplate(false);
    }
  };

  if (!appStore.isOwner) {
    return null;
  }

  return (
    <div className="min-h-screen bg-base-200">
      {/* Header */}
      <header className="navbar bg-base-100 border-b border-base-300 px-6">
        <div className="navbar-start">
          <button onClick={() => navigate(`/apps/${appId}`)} className="btn btn-ghost gap-2">
            <MdArrowBack size={20} />
            Back to Editor
          </button>
        </div>
        <div className="navbar-center">
          <span className="text-xl font-bold">
            {activeTab === 'info' && 'App Information'}
            {activeTab === 'permissions' && 'Permissions'}
            {activeTab === 'backend' && 'Backend Configuration'}
            {activeTab === 'github' && 'GitHub'}
            {activeTab === 'template' && 'Template'}
          </span>
        </div>
        <div className="navbar-end"></div>
      </header>

      {/* Main Content */}
      <div className="container max-w-4xl mx-auto px-6 py-8">

        {/* App Info Tab */}
        {activeTab === 'info' && (
          <>
            <div className="card bg-base-100 shadow-lg mb-6">
              <div className="card-body">
                <h2 className="card-title mb-4">App Configuration</h2>
                
                {loadingExpoConfig ? (
                  <div className="flex justify-center py-8">
                    <span className="loading loading-spinner loading-lg"></span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* App Name (MongoDB) */}
                    <fieldset className="fieldset w-full">
                      <legend className="fieldset-legend">App Name *</legend>
                      <input
                        type="text"
                        className="input w-full"
                        value={appName}
                        onChange={(e) => setAppName(e.target.value)}
                      />
                    </fieldset>

                    {/* Description (MongoDB) */}
                    <fieldset className="fieldset w-full">
                      <legend className="fieldset-legend">Description</legend>
                      <textarea
                        className="textarea w-full"
                        rows={3}
                        value={appDescription}
                        onChange={(e) => setAppDescription(e.target.value)}
                      />
                      <p className="label">Optional</p>
                    </fieldset>

                    {expoConfig && (
                      <>
                        <div className="divider">App.json Configuration</div>

                        {/* Version */}
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text font-semibold">Version</span>
                          </label>
                          <input
                            type="text"
                            className="input input-bordered w-full"
                            placeholder="1.0.0"
                            value={version}
                            onChange={(e) => setVersion(e.target.value)}
                          />
                        </div>

                        {/* Slug */}
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text font-semibold">Slug</span>
                          </label>
                          <input
                            type="text"
                            className="input input-bordered w-full"
                            placeholder="my-app"
                            value={slug}
                            onChange={(e) => setSlug(e.target.value)}
                          />
                          <label className="label">
                            <span className="label-text-alt">URL-friendly name</span>
                          </label>
                        </div>

                        {/* Owner */}
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text font-semibold">Owner</span>
                          </label>
                          <input
                            type="text"
                            className="input input-bordered w-full"
                            placeholder="Your Organization"
                            value={owner}
                            onChange={(e) => setOwner(e.target.value)}
                          />
                        </div>

                        {/* GitHub URL */}
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text font-semibold">GitHub URL</span>
                          </label>
                          <input
                            type="text"
                            className="input input-bordered w-full"
                            placeholder="https://github.com/user/repo"
                            value={githubUrl}
                            onChange={(e) => setGithubUrl(e.target.value)}
                          />
                        </div>

                        {/* Orientation */}
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text font-semibold">Orientation</span>
                          </label>
                          <select
                            className="select select-bordered w-full"
                            value={orientation}
                            onChange={(e) => setOrientation(e.target.value)}
                          >
                            <option value="default">Default</option>
                            <option value="portrait">Portrait</option>
                            <option value="landscape">Landscape</option>
                          </select>
                        </div>

                        {/* Colors */}
                        <div className="grid grid-cols-2 gap-4">
                          <div className="form-control">
                            <label className="label">
                              <span className="label-text font-semibold">Primary Color</span>
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="color"
                                className="w-12 h-10 rounded cursor-pointer"
                                value={primaryColor}
                                onChange={(e) => setPrimaryColor(e.target.value)}
                              />
                              <input
                                type="text"
                                className="input input-bordered flex-1"
                                value={primaryColor}
                                onChange={(e) => setPrimaryColor(e.target.value)}
                              />
                            </div>
                          </div>

                          <div className="form-control">
                            <label className="label">
                              <span className="label-text font-semibold">Background Color</span>
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="color"
                                className="w-12 h-10 rounded cursor-pointer"
                                value={backgroundColor}
                                onChange={(e) => setBackgroundColor(e.target.value)}
                              />
                              <input
                                type="text"
                                className="input input-bordered flex-1"
                                value={backgroundColor}
                                onChange={(e) => setBackgroundColor(e.target.value)}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Platform Configuration */}
                        <div className="divider mt-6">iOS Configuration</div>

                        {/* iOS Bundle Identifier */}
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text font-semibold">Bundle Identifier</span>
                          </label>
                          <input
                            type="text"
                            className="input input-bordered w-full"
                            placeholder="com.company.appname"
                            value={iosBundleId}
                            onChange={(e) => setIosBundleId(e.target.value)}
                          />
                        </div>

                        {/* iOS Build Number */}
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text font-semibold">Build Number</span>
                          </label>
                          <input
                            type="text"
                            className="input input-bordered w-full"
                            placeholder="1"
                            value={iosBuildNumber}
                            onChange={(e) => setIosBuildNumber(e.target.value)}
                          />
                        </div>

                        {/* iOS Supports Tablet */}
                        <div className="form-control">
                          <label className="label cursor-pointer justify-start gap-2">
                            <input
                              type="checkbox"
                              className="checkbox checkbox-sm"
                              checked={iosSupportsTablet}
                              onChange={(e) => setIosSupportsTablet(e.target.checked)}
                            />
                            <span className="label-text font-semibold">Supports Tablet</span>
                          </label>
                        </div>

                        {/* iOS User Interface Style */}
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text font-semibold">User Interface Style</span>
                          </label>
                          <select
                            className="select select-bordered w-full"
                            value={iosUserInterfaceStyle}
                            onChange={(e) => setIosUserInterfaceStyle(e.target.value)}
                          >
                            <option value="light">Light</option>
                            <option value="dark">Dark</option>
                            <option value="automatic">Automatic</option>
                          </select>
                        </div>

                        <div className="divider">Android Configuration</div>

                        {/* Android Package */}
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text font-semibold">Package Name</span>
                          </label>
                          <input
                            type="text"
                            className="input input-bordered w-full"
                            placeholder="com.company.appname"
                            value={androidPackage}
                            onChange={(e) => setAndroidPackage(e.target.value)}
                          />
                        </div>

                        {/* Android Version Code */}
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text font-semibold">Version Code</span>
                          </label>
                          <input
                            type="number"
                            className="input input-bordered w-full"
                            placeholder="1"
                            value={androidVersionCode}
                            onChange={(e) => setAndroidVersionCode(parseInt(e.target.value) || 1)}
                          />
                        </div>

                        {/* Android User Interface Style */}
                        <div className="form-control">
                          <label className="label">
                            <span className="label-text font-semibold">User Interface Style</span>
                          </label>
                          <select
                            className="select select-bordered w-full"
                            value={androidUserInterfaceStyle}
                            onChange={(e) => setAndroidUserInterfaceStyle(e.target.value)}
                          >
                            <option value="light">Light</option>
                            <option value="dark">Dark</option>
                            <option value="automatic">Automatic</option>
                          </select>
                        </div>

                        {/* Advanced Configuration */}
                        <div className="divider mt-6">Advanced Configuration</div>

                        <details className="collapse collapse-arrow bg-base-200 mt-2">
                          <summary className="collapse-title font-semibold">
                            iOS Advanced Settings
                          </summary>
                          <div className="collapse-content">
                            <p className="text-xs text-base-content/70 mb-2">
                              Additional iOS configuration (splash, permissions, entitlements, etc.)
                            </p>
                            <CodeEditor
                              value={iosAdvancedConfig}
                              language="json"
                              placeholder="iOS advanced configuration JSON"
                              onChange={(e) => setIosAdvancedConfig(e.target.value)}
                              padding={15}
                              style={{
                                fontSize: 12,
                                backgroundColor: '#1e1e1e',
                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                                borderRadius: '0.5rem',
                                minHeight: '200px',
                              }}
                            />
                          </div>
                        </details>

                        <details className="collapse collapse-arrow bg-base-200 mt-2">
                          <summary className="collapse-title font-semibold">
                            Android Advanced Settings
                          </summary>
                          <div className="collapse-content">
                            <p className="text-xs text-base-content/70 mb-2">
                              Additional Android configuration (permissions, splash, adaptive icon, etc.)
                            </p>
                            <CodeEditor
                              value={androidAdvancedConfig}
                              language="json"
                              placeholder="Android advanced configuration JSON"
                              onChange={(e) => setAndroidAdvancedConfig(e.target.value)}
                              padding={15}
                              style={{
                                fontSize: 12,
                                backgroundColor: '#1e1e1e',
                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                                borderRadius: '0.5rem',
                                minHeight: '200px',
                              }}
                            />
                          </div>
                        </details>

                        <details className="collapse collapse-arrow bg-base-200 mt-2">
                          <summary className="collapse-title font-semibold">
                            Web Configuration
                          </summary>
                          <div className="collapse-content">
                            <CodeEditor
                              value={webConfig}
                              language="json"
                              placeholder="Web configuration JSON"
                              onChange={(e) => setWebConfig(e.target.value)}
                              padding={15}
                              style={{
                                fontSize: 12,
                                backgroundColor: '#1e1e1e',
                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                                borderRadius: '0.5rem',
                                minHeight: '200px',
                              }}
                            />
                          </div>
                        </details>

                        <details className="collapse collapse-arrow bg-base-200 mt-2">
                          <summary className="collapse-title font-semibold">
                            Splash Screen Configuration
                          </summary>
                          <div className="collapse-content">
                            <CodeEditor
                              value={splash}
                              language="json"
                              placeholder="Splash screen configuration JSON"
                              onChange={(e) => setSplash(e.target.value)}
                              padding={15}
                              style={{
                                fontSize: 12,
                                backgroundColor: '#1e1e1e',
                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                                borderRadius: '0.5rem',
                                minHeight: '200px',
                              }}
                            />
                          </div>
                        </details>

                        <details className="collapse collapse-arrow bg-base-200 mt-2">
                          <summary className="collapse-title font-semibold">
                            Plugins
                          </summary>
                          <div className="collapse-content">
                            <CodeEditor
                              value={plugins}
                              language="json"
                              placeholder="Plugins array JSON"
                              onChange={(e) => setPlugins(e.target.value)}
                              padding={15}
                              style={{
                                fontSize: 12,
                                backgroundColor: '#1e1e1e',
                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                                borderRadius: '0.5rem',
                                minHeight: '200px',
                              }}
                            />
                          </div>
                        </details>

                        <details className="collapse collapse-arrow bg-base-200 mt-2">
                          <summary className="collapse-title font-semibold">
                            Extra Configuration
                          </summary>
                          <div className="collapse-content">
                            <CodeEditor
                              value={extra}
                              language="json"
                              placeholder="Extra configuration JSON"
                              onChange={(e) => setExtra(e.target.value)}
                              padding={15}
                              style={{
                                fontSize: 12,
                                backgroundColor: '#1e1e1e',
                                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                                borderRadius: '0.5rem',
                                minHeight: '200px',
                              }}
                            />
                          </div>
                        </details>
                      </>
                    )}

                    {/* Save Button */}
                    <div className="flex justify-end pt-4">
                      <button
                        className="btn btn-primary gap-2"
                        onClick={expoConfig ? handleSaveExpoConfig : handleUpdateApp}
                        disabled={savingExpoConfig}
                      >
                        {savingExpoConfig ? (
                          <>
                            <span className="loading loading-spinner loading-sm"></span>
                            Saving...
                          </>
                        ) : (
                          <>
                            <MdSave size={18} />
                            Save Configuration
                          </>
                        )}
                      </button>
                    </div>

                    {!expoConfig && (
                      <div className="alert alert-info mt-4">
                        <span className="text-sm">Deploy your app to access advanced configuration options</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Danger Zone */}
            <div className="card bg-base-100 shadow-lg border-2 border-error">
              <div className="card-body">
                <h2 className="card-title text-error">Danger Zone</h2>
                <div className="alert alert-warning">
                  <MdWarning size={20} />
                  <div className="flex-1">
                    <p className="font-semibold">Delete this app</p>
                    <p className="text-sm">
                      This will permanently delete all screens, assets, permissions, and the Dokku deployment. This action cannot be undone.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end mt-4">
                  <button 
                    className="btn btn-error gap-2" 
                    onClick={handleOpenDeleteModal}
                    disabled={isDeleting}
                  >
                    <MdDelete size={18} />
                    {isDeleting ? 'Deleting...' : 'Delete App'}
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Permissions Tab */}
        {activeTab === 'permissions' && (
          <div className="card bg-base-100 shadow-lg mb-6">
            <div className="card-body">
              <div className="flex items-center justify-between mb-4">
                <h2 className="card-title">Permissions</h2>
                <button className="btn btn-primary btn-sm gap-2" onClick={handleAddPermission}>
                  <MdAdd size={18} />
                  Add Permission
                </button>
              </div>

              {appStore.appPermissions.length === 0 ? (
                <div className="text-center py-8 text-base-content/60">
                  <p>No permissions granted yet</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>User Email</th>
                        <th>Permission</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appStore.appPermissions.map((perm) => (
                        <tr key={perm._id}>
                          <td>{perm.userEmail}</td>
                          <td>
                            <select
                              className="select select-sm"
                              value={perm.permission}
                              onChange={(e) =>
                                handleUpdatePermission(perm._id, e.target.value as 'view' | 'edit')
                              }
                            >
                              <option value="view">View</option>
                              <option value="edit">Edit</option>
                            </select>
                          </td>
                          <td>
                            <button
                              className="btn btn-error btn-sm gap-2"
                              onClick={() => handleRevokePermission(perm._id, perm.userEmail)}
                            >
                              <MdDelete size={16} />
                              Revoke
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Backend Configuration Tab */}
        {activeTab === 'backend' && (
          <div className="card bg-base-100 shadow-lg mb-6">
            <div className="card-body">
              <h2 className="card-title mb-4">Backend Configuration</h2>
              
              {loadingConfig ? (
                <div className="flex justify-center py-8">
                  <span className="loading loading-spinner loading-lg"></span>
                </div>
              ) : appConfig ? (
                <div className="space-y-4">
                  {/* Subdomain */}
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Subdomain</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={appConfig.subdomain}
                        readOnly
                        className="input input-bordered flex-1"
                      />
                      <button
                        className="btn btn-square"
                        onClick={() => copyToClipboard(appConfig.subdomain, 'Subdomain')}
                      >
                        <MdContentCopy size={18} />
                      </button>
                    </div>
                  </div>

                  {/* App URL */}
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">App URL</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={appConfig.appUrl}
                        readOnly
                        className="input input-bordered flex-1"
                      />
                      <button
                        className="btn btn-square"
                        onClick={() => copyToClipboard(appConfig.appUrl, 'App URL')}
                      >
                        <MdContentCopy size={18} />
                      </button>
                      <button
                        className="btn btn-square btn-primary"
                        onClick={() => window.open(appConfig.appUrl, '_blank')}
                      >
                        <MdOpenInNew size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="divider">
                    Parse Dashboard
                    <button
                      className="btn btn-xs btn-ghost gap-1 ml-2"
                      onClick={() => window.open(appConfig.dashboardUrl, '_blank')}
                      type="button"
                    >
                      <MdOpenInNew size={14} />
                      Open
                    </button>
                  </div>

                  {/* Dashboard Username */}
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Dashboard Username</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={appConfig.parseDashboardUser}
                        readOnly
                        className="input input-bordered flex-1"
                      />
                      <button
                        className="btn btn-square"
                        onClick={() => copyToClipboard(appConfig.parseDashboardUser, 'Username')}
                      >
                        <MdContentCopy size={18} />
                      </button>
                    </div>
                  </div>

                  {/* Dashboard Password */}
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Dashboard Password</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={appConfig.parseDashboardPass}
                        readOnly
                        className="input input-bordered flex-1 font-mono text-sm"
                      />
                      <button
                        className="btn btn-square"
                        onClick={() => setShowPassword(!showPassword)}
                        type="button"
                      >
                        {showPassword ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                      </button>
                      <button
                        className="btn btn-square"
                        onClick={() => copyToClipboard(appConfig.parseDashboardPass, 'Password')}
                      >
                        <MdContentCopy size={18} />
                      </button>
                    </div>
                  </div>

                  {/* Deployment Status */}
                  <div className="border border-base-300 rounded-lg p-3 mt-4 bg-base-200">
                    <span className="text-sm text-base-content/70">
                      Status: <span className="font-semibold text-base-content">{appConfig.deploymentStatus}</span>
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-base-content/60">
                  <p>No backend configuration found</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* GitHub Tab */}
        {activeTab === 'github' && <GitHubTab />}

        {/* Template Tab */}
        {activeTab === 'template' && (
          <div className="card bg-base-100 shadow-lg mb-6">
            <div className="card-body">
              <h2 className="card-title mb-4">App Template</h2>
              <p className="text-sm text-base-content/70 mb-4">
                Publish your app as a template so others can create new apps from it.
                Templates require admin approval before being featured publicly.
              </p>

              {loadingTemplate ? (
                <div className="flex justify-center py-8">
                  <span className="loading loading-spinner loading-lg"></span>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Status Badge */}
                  {template && (
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-sm text-base-content/70">Status:</span>
                      {template.isApproved ? (
                        <span className="badge badge-success gap-1">
                          <MdCheck size={14} />
                          Approved
                        </span>
                      ) : (
                        <span className="badge badge-warning gap-1">
                          <MdClose size={14} />
                          Pending Approval
                        </span>
                      )}
                      <span className="text-sm text-base-content/50">
                        Version {template.version}
                      </span>
                    </div>
                  )}

                  {/* Display Image */}
                  <div className="form-control">
                    <label className="label">
                      <span className="label-text font-semibold">Display Image</span>
                    </label>
                    <div className="flex items-start gap-4">
                      {templateImagePreview ? (
                        <img
                          src={templateImagePreview}
                          alt="Template preview"
                          className="w-32 h-32 object-cover rounded-lg border border-base-300"
                        />
                      ) : (
                        <div className="w-32 h-32 bg-base-200 rounded-lg border border-base-300 flex items-center justify-center">
                          <span className="text-xs text-base-content/50">No image</span>
                        </div>
                      )}
                      <div className="flex-1">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleTemplateImageChange}
                          className="file-input file-input-bordered w-full max-w-xs"
                        />
                        <p className="text-xs text-base-content/50 mt-1">
                          Recommended: 1200x630px, max 2MB
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Title */}
                  <fieldset className="fieldset w-full">
                    <legend className="fieldset-legend">Title *</legend>
                    <input
                      type="text"
                      className="input w-full"
                      value={templateTitle}
                      onChange={(e) => setTemplateTitle(e.target.value)}
                      placeholder="My Awesome Template"
                      maxLength={100}
                    />
                  </fieldset>

                  {/* Description */}
                  <fieldset className="fieldset w-full">
                    <legend className="fieldset-legend">Description</legend>
                    <textarea
                      className="textarea w-full"
                      rows={3}
                      value={templateDescription}
                      onChange={(e) => setTemplateDescription(e.target.value)}
                      placeholder="Describe what this template does and who it's for..."
                      maxLength={500}
                    />
                  </fieldset>

                  {/* Category */}
                  <fieldset className="fieldset w-full">
                    <legend className="fieldset-legend">Category *</legend>
                    <select
                      className="select w-full"
                      value={templateCategory}
                      onChange={(e) => setTemplateCategory(e.target.value)}
                    >
                      <option value="">Select a category</option>
                      {templateCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </fieldset>

                  {/* Keywords */}
                  <fieldset className="fieldset w-full">
                    <legend className="fieldset-legend">Keywords</legend>
                    <input
                      type="text"
                      className="input w-full"
                      value={templateKeywords}
                      onChange={(e) => setTemplateKeywords(e.target.value)}
                      placeholder="productivity, todo, tasks"
                    />
                    <p className="label text-xs">Comma-separated tags for search</p>
                  </fieldset>

                  {/* Update Code Checkbox (only shown if template exists) */}
                  {template && (
                    <div className="form-control">
                      <label className="label cursor-pointer justify-start gap-2">
                        <input
                          type="checkbox"
                          className="checkbox checkbox-sm"
                          checked={updateTemplateCode}
                          onChange={(e) => setUpdateTemplateCode(e.target.checked)}
                        />
                        <span className="label-text">
                          Update template code from current app state
                        </span>
                      </label>
                      <p className="text-xs text-base-content/50 ml-6">
                        This will copy all screens, themes, data stores, and custom components
                      </p>
                    </div>
                  )}

                  {/* Info about approval */}
                  <div className="alert alert-info">
                    <MdWarning size={20} />
                    <div>
                      <p className="font-semibold">Admin Approval Required</p>
                      <p className="text-sm">
                        {template 
                          ? 'Any changes will reset approval status and require admin review.'
                          : 'New templates require admin approval before being featured publicly.'}
                      </p>
                    </div>
                  </div>

                  {/* Save Button */}
                  <div className="flex justify-end pt-4">
                    <button
                      className="btn btn-primary gap-2"
                      onClick={handleSaveTemplate}
                      disabled={savingTemplate}
                    >
                      {savingTemplate ? (
                        <>
                          <span className="loading loading-spinner loading-sm"></span>
                          Saving...
                        </>
                      ) : (
                        <>
                          <MdUpload size={18} />
                          {template ? 'Update Template' : 'Create Template'}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Delete App Confirmation Modal */}
      <dialog ref={deleteAppModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4 text-error">Delete App</h3>
          <form onSubmit={handleConfirmDelete}>
            <div className="alert alert-error mb-4">
              <MdWarning size={20} />
              <div className="flex-1">
                <p className="font-semibold">Warning: This action cannot be undone!</p>
                <p className="text-sm mt-1">
                  This will permanently delete:
                </p>
                <ul className="text-sm mt-1 ml-4 list-disc">
                  <li>All screens and components</li>
                  <li>All uploaded assets</li>
                  <li>All permissions</li>
                </ul>
              </div>
            </div>

            <fieldset className="fieldset w-full mb-4">
              <legend className="fieldset-legend">
                Type <strong>{appStore.currentApp?.name}</strong> to confirm:
              </legend>
              <input
                type="text"
                className="input w-full"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Enter app name"
                autoFocus
              />
            </fieldset>

            <div className="modal-action">
              <button
                type="button"
                className="btn"
                onClick={() => deleteAppModalRef.current?.close()}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-error"
                disabled={deleteConfirmText !== appStore.currentApp?.name || isDeleting}
              >
                <MdDelete size={18} />
                {isDeleting ? 'Deleting...' : 'Delete App'}
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>

      {/* Add Permission Modal */}
      <dialog ref={addPermissionModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">Grant Permission</h3>
          <form onSubmit={handleSubmitAddPermission}>
            <fieldset className="fieldset w-full mb-4">
              <legend className="fieldset-legend">GitHub Email *</legend>
              <input
                type="email"
                name="userEmail"
                placeholder="user@example.com"
                className="input w-full"
                required
              />
              <p className="label">
                Enter the GitHub email of the user you want to share with
              </p>
            </fieldset>
            <fieldset className="fieldset w-full mb-4">
              <legend className="fieldset-legend">Permission Level *</legend>
              <select name="permission" className="select w-full" defaultValue="view">
                <option value="view">View (read-only)</option>
                <option value="edit">Edit (can modify)</option>
              </select>
            </fieldset>
            <div className="modal-action">
              <button
                type="button"
                className="btn"
                onClick={() => addPermissionModalRef.current?.close()}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Grant Permission
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>
    </div>
  );
});

export default AppSettingsPage;

