import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MdArrowBack } from 'react-icons/md';
import { authStore } from '../stores/AuthStore';
import { parseService } from '../services/ParseService';
import { applyAppTheme, DAISY_UI_THEMES, type AppTheme } from '../utils/appTheme';
import { showToast } from '../utils/toast';

interface ModelOption {
  id: string;
  name: string;
  provider: string;
}

interface ModelsState {
  text: ModelOption[];
  image: ModelOption[];
  selectedTextModel: string;
  selectedImageModel: string;
  isLoading: boolean;
}

const GlobalSettingsPage = observer(() => {
  const navigate = useNavigate();
  const [appTheme, setAppTheme] = useState<AppTheme>('dark');
  const [models, setModels] = useState<ModelsState>({
    text: [],
    image: [],
    selectedTextModel: '',
    selectedImageModel: '',
    isLoading: true,
  });

  useEffect(() => {
    // Load saved theme preference
    const savedTheme = (localStorage.getItem('app-theme') as AppTheme) || 'dark';
    setAppTheme(savedTheme);
  }, []);

  // Load available models
  useEffect(() => {
    const loadModels = async () => {
      try {
        const result = await parseService.getAvailableModels();
        setModels({
          text: result.text,
          image: result.image,
          selectedTextModel: result.userPreferences.text,
          selectedImageModel: result.userPreferences.image,
          isLoading: false,
        });
      } catch (error) {
        console.error('Failed to load models:', error);
        setModels(prev => ({ ...prev, isLoading: false }));
      }
    };
    loadModels();
  }, []);

  const handleTextModelChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const modelId = e.target.value;
    setModels(prev => ({ ...prev, selectedTextModel: modelId }));
    try {
      await parseService.setPreferredModel('text', modelId);
      showToast('Text model preference saved', 'success');
    } catch (error) {
      console.error('Failed to save text model preference:', error);
      showToast('Failed to save preference', 'error');
    }
  };

  const handleImageModelChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const modelId = e.target.value;
    setModels(prev => ({ ...prev, selectedImageModel: modelId }));
    try {
      await parseService.setPreferredModel('image', modelId);
      showToast('Image model preference saved', 'success');
    } catch (error) {
      console.error('Failed to save image model preference:', error);
      showToast('Failed to save preference', 'error');
    }
  };

  const handleThemeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const theme = e.target.value as AppTheme;
    setAppTheme(theme);
    localStorage.setItem('app-theme', theme);
    applyAppTheme(theme);
  };

  const handleBack = () => {
    navigate(-1);
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const storagePercentage = authStore.planInfo 
    ? (authStore.planInfo.storage.used / authStore.planInfo.storage.limit) * 100 
    : 0;

  const textGenPercentage = authStore.planInfo
    ? (authStore.planInfo.textGeneration.used / authStore.planInfo.textGeneration.limit) * 100
    : 0;

  const imageGenPercentage = authStore.planInfo
    ? (authStore.planInfo.imageGeneration.used / authStore.planInfo.imageGeneration.limit) * 100
    : 0;

  return (
    <div className="min-h-screen bg-base-200">
      {/* Header */}
      <header className="navbar bg-base-100 border-b border-base-300 px-6">
        <div className="navbar-start">
          <button onClick={handleBack} className="btn btn-ghost gap-2">
            <MdArrowBack size={20} />
            Back
          </button>
        </div>
        <div className="navbar-center">
          <span className="text-xl font-bold">User Settings</span>
        </div>
        <div className="navbar-end"></div>
      </header>

      {/* Main Content */}
      <div className="container max-w-4xl mx-auto px-6 py-8">
        {/* User Profile */}
        <div className="card bg-base-100 shadow-lg mb-6">
          <div className="card-body">
            <h2 className="card-title">User Profile</h2>
            <div className="flex items-center gap-4 mb-4">
              {authStore.avatarUrl && (
                <img
                  src={authStore.avatarUrl}
                  alt={authStore.user?.email}
                  className="w-16 h-16 rounded-full object-cover"
                />
              )}
              <div>
                <p className="font-semibold">{authStore.user?.email}</p>
                <p className="text-sm text-base-content/70">{authStore.user?.plan} plan</p>
              </div>
            </div>
          </div>
        </div>

        {/* Plan & Usage */}
        <div className="card bg-base-100 shadow-lg mb-6">
          <div className="card-body">
            <div className="flex items-center justify-between mb-4">
              <h2 className="card-title">Plan & Usage</h2>
              <div className="badge badge-primary badge-lg">{authStore.planInfo?.planName || 'Free'}</div>
            </div>

            {authStore.planInfo && (
              <div className="space-y-6">
                {/* Custom Components */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-semibold">Custom Components</h3>
                    <span className="text-sm text-base-content/70">
                      {authStore.planInfo.customComponents.used} of {authStore.planInfo.customComponents.limit}
                    </span>
                  </div>
                  <progress
                    className="progress progress-primary w-full"
                    value={(authStore.planInfo.customComponents.used / authStore.planInfo.customComponents.limit) * 100}
                    max="100"
                  ></progress>
                  <p className="text-xs text-base-content/70 mt-1">
                    {authStore.planInfo.customComponents.remaining > 0
                      ? `${authStore.planInfo.customComponents.remaining} ${authStore.planInfo.customComponents.remaining === 1 ? 'component' : 'components'} remaining`
                      : 'Custom component limit reached'}
                  </p>
                </div>

                {/* Storage */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-semibold">Storage</h3>
                    <span className="text-sm text-base-content/70">
                      {formatBytes(authStore.planInfo.storage.used)} of {formatBytes(authStore.planInfo.storage.limit)}
                    </span>
                  </div>
                  <progress
                    className="progress progress-primary w-full"
                    value={storagePercentage}
                    max="100"
                  ></progress>
                  <p className="text-xs text-base-content/70 mt-1">
                    {authStore.planInfo.storage.remaining > 0
                      ? `${formatBytes(authStore.planInfo.storage.remaining)} remaining`
                      : 'Storage limit reached'}
                  </p>
                </div>

                {/* Text AI Generations */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-semibold">AI Text Generation</h3>
                    <span className="text-sm text-base-content/70">
                      {authStore.planInfo.textGeneration.used} of {authStore.planInfo.textGeneration.limit}
                    </span>
                  </div>
                  <progress
                    className="progress progress-secondary w-full"
                    value={textGenPercentage}
                    max="100"
                  ></progress>
                  <p className="text-xs text-base-content/70 mt-1">
                    {authStore.planInfo.textGeneration.remaining > 0
                      ? `${authStore.planInfo.textGeneration.remaining} requests remaining`
                      : 'Monthly limit reached'}
                  </p>
                </div>

                {/* Image AI Generations */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-semibold">AI Image Generation</h3>
                    <span className="text-sm text-base-content/70">
                      {authStore.planInfo.imageGeneration.used} of {authStore.planInfo.imageGeneration.limit}
                    </span>
                  </div>
                  <progress
                    className="progress progress-accent w-full"
                    value={imageGenPercentage}
                    max="100"
                  ></progress>
                  <p className="text-xs text-base-content/70 mt-1">
                    {authStore.planInfo.imageGeneration.remaining > 0
                      ? `${authStore.planInfo.imageGeneration.remaining} images remaining`
                      : 'Monthly limit reached'}
                  </p>
                </div>

                <div className="divider"></div>

                <div className="alert alert-info">
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-semibold">Usage Reset Date</p>
                    <p className="text-xs">
                      Your usage limits will reset on {formatDate(authStore.planInfo.usageResetDate)}
                    </p>
                  </div>
                </div>
                
                <button
                  className="btn btn-outline btn-sm mt-4"
                  onClick={() => navigate('/agent-usage')}
                >
                  View Detailed Agent Usage
                </button>
              </div>
            )}
          </div>
        </div>

        {/* AI Models */}
        <div className="card bg-base-100 shadow-lg mb-6">
          <div className="card-body">
            <h2 className="card-title">AI Models</h2>
            <p className="text-sm text-base-content/70 mb-4">
              Choose preferred models for AI features. Agent model can be changed directly in the AI chat panel.
            </p>

            {models.isLoading ? (
              <div className="flex items-center gap-2">
                <span className="loading loading-spinner loading-sm"></span>
                <span className="text-sm text-base-content/70">Loading models...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Text Model */}
                <fieldset className="fieldset w-full">
                  <legend className="fieldset-legend">Text Generation Model</legend>
                  <select
                    className="select w-full"
                    value={models.selectedTextModel}
                    onChange={handleTextModelChange}
                    disabled={models.text.length === 0}
                  >
                    {models.text.length === 0 ? (
                      <option>No models available</option>
                    ) : (
                      models.text.map((model) => (
                        <option key={model.id} value={model.id}>
                          {model.name} ({model.provider})
                        </option>
                      ))
                    )}
                  </select>
                  <p className="label">
                    Used for style generation, data store generation, and prompt refinement
                  </p>
                </fieldset>

                {/* Image Model */}
                <fieldset className="fieldset w-full">
                  <legend className="fieldset-legend">Image Generation Model</legend>
                  <select
                    className="select w-full"
                    value={models.selectedImageModel}
                    onChange={handleImageModelChange}
                    disabled={models.image.length === 0}
                  >
                    {models.image.length === 0 ? (
                      <option>No models available</option>
                    ) : (
                      models.image.map((model) => (
                        <option key={model.id} value={model.id}>
                          {model.name} ({model.provider})
                        </option>
                      ))
                    )}
                  </select>
                  <p className="label">
                    Used for generating images in the assets tab
                  </p>
                </fieldset>
              </div>
            )}
          </div>
        </div>

        {/* App Theme */}
        <div className="card bg-base-100 shadow-lg">
          <div className="card-body">
            <h2 className="card-title">App Theme</h2>
            <fieldset className="fieldset w-full max-w-md">
              <legend className="fieldset-legend">Theme</legend>
              <select 
                className="select w-full"
                value={appTheme}
                onChange={handleThemeChange}
              >
                {DAISY_UI_THEMES.map(theme => (
                  <option key={theme.value} value={theme.value}>
                    {theme.label}
                  </option>
                ))}
              </select>
              <p className="label">
                Choose the appearance for the Ordox interface
              </p>
            </fieldset>
          </div>
        </div>
      </div>
    </div>
  );
});

export default GlobalSettingsPage;

