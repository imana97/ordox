import { observer } from 'mobx-react-lite';
import { useState, useEffect } from 'react';
import { MdClose, MdExtension, MdDelete, MdAdd, MdSearch } from 'react-icons/md';
import { uiStore } from '../stores/UIStore';
import { editorApiService } from '../services/EditorApiService';
import { showToast } from '../utils/toast';

interface PackageInfo {
  name: string;
  version: string;
  isDev: boolean;
}

const PackagesModal = observer(() => {
  const [packages, setPackages] = useState<PackageInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [newPackage, setNewPackage] = useState('');
  const [isDevDep, setIsDevDep] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState('');

  useEffect(() => {
    if (uiStore.packagesModal.isOpen) {
      setSearchFilter('');
      loadPackages();
    }
  }, [uiStore.packagesModal.isOpen]);

  const loadPackages = async () => {
    setLoading(true);
    try {
      const response = await editorApiService.getInstalledPackages();
      const packageList: PackageInfo[] = [];
      
      // Add production dependencies
      Object.entries(response.dependencies || {}).forEach(([name, version]) => {
        packageList.push({ name, version: version as string, isDev: false });
      });
      
      // Add dev dependencies
      Object.entries(response.devDependencies || {}).forEach(([name, version]) => {
        packageList.push({ name, version: version as string, isDev: true });
      });
      
      // Sort alphabetically
      packageList.sort((a, b) => a.name.localeCompare(b.name));
      setPackages(packageList);
    } catch (error: any) {
      console.error('Failed to load packages:', error);
      showToast('Failed to load packages', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInstall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPackage.trim()) return;

    setInstalling(true);
    try {
      await editorApiService.installPackage(newPackage.trim(), isDevDep);
      showToast(`Package "${newPackage}" installed successfully`, 'success');
      setNewPackage('');
      setIsDevDep(false);
      await loadPackages();
    } catch (error: any) {
      console.error('Failed to install package:', error);
      showToast(error.message || 'Failed to install package', 'error');
    } finally {
      setInstalling(false);
    }
  };

  const handleRemove = async (packageName: string) => {
    setRemoving(packageName);
    try {
      await editorApiService.removePackage(packageName);
      showToast(`Package "${packageName}" removed successfully`, 'success');
      await loadPackages();
    } catch (error: any) {
      console.error('Failed to remove package:', error);
      showToast(error.message || 'Failed to remove package', 'error');
    } finally {
      setRemoving(null);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !installing && !removing) {
      uiStore.closePackagesModal();
    }
  };

  if (!uiStore.packagesModal.isOpen) return null;

  return (
    <dialog className="modal modal-open" onClick={handleOverlayClick}>
      <div className="modal-box max-w-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <MdExtension size={22} />
            Manage Packages
          </h3>
          <button
            className="btn btn-ghost btn-square btn-sm"
            onClick={() => uiStore.closePackagesModal()}
            disabled={installing || !!removing}
          >
            <MdClose size={20} />
          </button>
        </div>

        {/* Install new package form */}
        <form onSubmit={handleInstall} className="mb-4">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Package name (e.g. lodash, axios@1.6.0)"
              className="input input-bordered flex-1"
              value={newPackage}
              onChange={(e) => setNewPackage(e.target.value)}
              disabled={installing}
            />
            <button
              type="submit"
              className="btn btn-primary gap-2"
              disabled={installing || !newPackage.trim()}
            >
              {installing ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                <MdAdd size={18} />
              )}
              Install
            </button>
          </div>
          <label className="label cursor-pointer justify-start gap-2 mt-1">
            <input
              type="checkbox"
              className="checkbox checkbox-sm"
              checked={isDevDep}
              onChange={(e) => setIsDevDep(e.target.checked)}
              disabled={installing}
            />
            <span className="label-text text-sm">Install as dev dependency</span>
          </label>
        </form>

        {/* Search filter */}
        {packages.length > 0 && (
          <div className="relative mb-4">
            <MdSearch size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40" />
            <input
              type="text"
              placeholder="Filter packages..."
              className="input input-bordered input-sm w-full pl-9"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
            />
          </div>
        )}

        {/* Package list */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        ) : packages.length === 0 ? (
          <div className="text-center py-12 text-base-content/60">
            <MdExtension size={48} className="mx-auto mb-3 opacity-30" />
            <p>No packages installed</p>
            <p className="text-sm mt-1">Install your first package above</p>
          </div>
        ) : (
          <div className="space-y-1 max-h-[400px] overflow-y-auto">
            {(() => {
              const filteredPackages = packages.filter(p =>
                p.name.toLowerCase().includes(searchFilter.toLowerCase())
              );
              const filteredDeps = filteredPackages.filter(p => !p.isDev);
              const filteredDevDeps = filteredPackages.filter(p => p.isDev);

              if (filteredPackages.length === 0 && searchFilter) {
                return (
                  <div className="text-center py-8 text-base-content/60">
                    <MdSearch size={36} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No packages match "{searchFilter}"</p>
                  </div>
                );
              }

              return (
                <>
                  {/* Dependencies section */}
                  <div className="mb-2">
                    <div className="text-xs font-semibold text-base-content/60 uppercase tracking-wide mb-2">
                      Dependencies ({filteredDeps.length})
                    </div>
                    {filteredDeps.map((pkg) => (
                      <div
                        key={pkg.name}
                        className="flex items-center justify-between bg-base-200 px-3 py-2 rounded-lg mb-1 hover:bg-base-300 transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <span className="font-medium text-sm">{pkg.name}</span>
                          <span className="text-xs text-base-content/60 ml-2">{pkg.version}</span>
                        </div>
                        <button
                          className="btn btn-ghost btn-xs btn-square text-error"
                          onClick={() => handleRemove(pkg.name)}
                          disabled={!!removing}
                          title="Remove package"
                        >
                          {removing === pkg.name ? (
                            <span className="loading loading-spinner loading-xs"></span>
                          ) : (
                            <MdDelete size={16} />
                          )}
                        </button>
                      </div>
                    ))}
                    {filteredDeps.length === 0 && !searchFilter && (
                      <div className="text-xs text-base-content/40 italic px-3 py-2">No production dependencies</div>
                    )}
                  </div>

                  {/* Dev Dependencies section */}
                  <div>
                    <div className="text-xs font-semibold text-base-content/60 uppercase tracking-wide mb-2">
                      Dev Dependencies ({filteredDevDeps.length})
                    </div>
                    {filteredDevDeps.map((pkg) => (
                      <div
                        key={pkg.name}
                        className="flex items-center justify-between bg-base-200 px-3 py-2 rounded-lg mb-1 hover:bg-base-300 transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <span className="font-medium text-sm">{pkg.name}</span>
                          <span className="text-xs text-base-content/60 ml-2">{pkg.version}</span>
                        </div>
                        <button
                          className="btn btn-ghost btn-xs btn-square text-error"
                          onClick={() => handleRemove(pkg.name)}
                          disabled={!!removing}
                          title="Remove package"
                        >
                          {removing === pkg.name ? (
                            <span className="loading loading-spinner loading-xs"></span>
                          ) : (
                            <MdDelete size={16} />
                          )}
                        </button>
                      </div>
                    ))}
                    {filteredDevDeps.length === 0 && !searchFilter && (
                      <div className="text-xs text-base-content/40 italic px-3 py-2">No dev dependencies</div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        )}

        <div className="modal-action">
          <button
            className="btn btn-ghost"
            onClick={() => uiStore.closePackagesModal()}
            disabled={installing || !!removing}
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
});

export default PackagesModal;

