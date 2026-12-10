import { observer } from 'mobx-react-lite';
import { useNavigate, useParams } from 'react-router-dom';
import { useEffect } from 'react';
import { MdClose, MdImage, MdStorage } from 'react-icons/md';
import { uiStore } from '../stores/UIStore';
import { appStore } from '../stores/AppStore';
import { componentStore } from '../stores/ComponentStore';
import { editorApiService } from '../services/EditorApiService';
import ImagesTab from '../components/app-settings/ImagesTab';
import DataStoresTab from '../components/app-settings/DataStoresTab';
import DataStoreModal from '../components/DataStoreModal';
import DataStorePublishModal from '../components/DataStorePublishModal';
import ConfirmModal from '../components/ConfirmModal';
import ImagePreviewModal from '../components/ImagePreviewModal';

const AppResourcesPage = observer(() => {
  const { appId } = useParams<{ appId: string }>();
  const navigate = useNavigate();
  const { appSettings } = uiStore;

  const handleClose = () => {
    navigate(`/apps/${appId}`);
  };

  // Load data stores when component mounts
  useEffect(() => {
    if (appId) {
      // Set appId on editor service
      editorApiService.setAppId(appId);
      
      // Load app if not already loaded
      if (!appStore.currentApp || appStore.currentApp._id !== appId) {
        appStore.selectApp(appId).catch((error) => {
          console.error('Failed to load app:', error);
        });
      }
      
      // Load data stores
      componentStore.loadDataStores(appId).catch((error) => {
        console.error('Failed to load data stores:', error);
      });
    }
  }, [appId]);

  return (
    <div className="fixed inset-0 z-40 bg-base-100 flex flex-col">
      {/* Header with Tabs */}
      <div className="flex items-center justify-between border-b border-base-300">
        <div className="flex items-center">
          <h2 className="text-xl font-bold px-6 py-3">Resources</h2>
          <div className="flex h-full">
            <button
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
                appSettings.activeTab === 'images'
                  ? 'text-primary border-b-2 border-primary bg-base-100'
                  : 'text-base-content/70 hover:text-base-content hover:bg-base-100/50'
              }`}
              onClick={() => uiStore.setAppSettingsTab('images')}
            >
              <MdImage size={18} />
              Images
            </button>
            <button
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
                appSettings.activeTab === 'dataStores'
                  ? 'text-primary border-b-2 border-primary bg-base-100'
                  : 'text-base-content/70 hover:text-base-content hover:bg-base-100/50'
              }`}
              onClick={() => uiStore.setAppSettingsTab('dataStores')}
            >
              <MdStorage size={18} />
              Data Stores
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3 px-6">
          <button
            onClick={handleClose}
            className="btn btn-sm btn-ghost btn-circle"
          >
            <MdClose size={20} />
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto">
        {appSettings.activeTab === 'images' && <ImagesTab />}
        {appSettings.activeTab === 'dataStores' && <DataStoresTab />}
      </div>

      {/* Modals */}
      <ConfirmModal />
      <ImagePreviewModal />
      <DataStoreModal />
      <DataStorePublishModal />
    </div>
  );
});

export default AppResourcesPage;

