import { observer } from 'mobx-react-lite';
import { useEffect, useRef } from 'react';
import { MdImage, MdDelete, MdDownload, MdViewModule, MdViewList, MdContentCopy, MdAutoAwesome } from 'react-icons/md';
import JSZip from 'jszip';
import { uiStore } from '../../stores/UIStore';
import { appStore } from '../../stores/AppStore';
import { authStore } from '../../stores/AuthStore';
import { editorApiService } from '../../services/EditorApiService';
import { parseService } from '../../services/ParseService';
import { showToast } from '../../utils/toast';

interface Image {
  _id: string;
  name: string;
  url: string;
  size: number;
  width?: number;
  height?: number;
  createdAt: string;
}

const ImagesTab = observer(() => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Set appId and load images when app is loaded
    if (appStore.currentApp?._id) {
      editorApiService.setAppId(appStore.currentApp._id);
      loadImages();
    }
  }, [appStore.currentApp?._id]);

  const loadImages = async () => {
    if (!appStore.currentApp) return;

    try {
      editorApiService.setAppId(appStore.currentApp._id);
      const result = await editorApiService.listAssets();
      
      // Download each image and convert to data URL for display
      const imagesWithDataUrls = await Promise.all(
        result.assets.map(async (a: any) => {
          try {
            const asset = await editorApiService.getAsset(a.filename);
            // Convert base64 to data URL
            const dataUrl = `data:${asset.mimeType};base64,${asset.content}`;
            return {
              _id: a.filename,
              name: a.filename,
              url: dataUrl,
              size: a.size,
              createdAt: a.modified,
            };
          } catch (error) {
            console.error(`Failed to load image ${a.filename}:`, error);
            // Return placeholder for failed images
            return {
              _id: a.filename,
              name: a.filename,
              url: '',
              size: a.size,
              createdAt: a.modified,
            };
          }
        })
      );
      
      uiStore.setImages(imagesWithDataUrls);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to load images', 'error');
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!appStore.canEdit || !appStore.currentApp) return;

    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    
    // Validate file type
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file', 'error');
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      showToast('File size must be less than 10MB', 'error');
      return;
    }

    uiStore.setUploadingImage(true);
    try {
      // Check for duplicate name
      const existingImage = uiStore.imageManagement.images.find(
        (img: any) => img.name === file.name
      );
      if (existingImage) {
        showToast(`Image with name "${file.name}" already exists`, 'error');
        uiStore.setUploadingImage(false);
        return;
      }

      // Convert file to base64
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const result = reader.result as string;
          // Remove data URL prefix (e.g., "data:image/png;base64,")
          const base64 = result.split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
      });
      reader.readAsDataURL(file);
      const base64Content = await base64Promise;

      // Upload via Editor API
      const result = await editorApiService.uploadAsset(file.name, base64Content);
      
      // Download the uploaded image to get data URL for display
      const asset = await editorApiService.getAsset(file.name);
      const dataUrl = `data:${asset.mimeType};base64,${asset.content}`;
      
      uiStore.addImage({
        _id: result.filename,
        name: result.filename,
        url: dataUrl,
        size: result.size,
        createdAt: new Date().toISOString(),
      });
      showToast('Image uploaded successfully', 'success');
      
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error: any) {
      showToast(error instanceof Error ? error.message : 'Failed to upload image', 'error');
    } finally {
      uiStore.setUploadingImage(false);
    }
  };

  const handleRefinePrompt = async () => {
    const prompt = uiStore.imageManagement.aiImagePrompt.trim();
    if (!prompt) {
      showToast('Please enter a prompt', 'error');
      return;
    }

    if (!authStore.hasTextGenerationsRemaining) {
      showToast('Monthly text generation limit reached', 'error');
      return;
    }

    uiStore.setRefiningPrompt(true);
    try {
      const result = await parseService.refinePrompt(prompt);
      uiStore.setAiImagePrompt(result.refinedPrompt);
      
      // Update plan info with new usage
      await authStore.fetchPlanInfo();
      
      showToast('Prompt refined successfully', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to refine prompt', 'error');
    } finally {
      uiStore.setRefiningPrompt(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!appStore.canEdit || !appStore.currentApp) return;

    const prompt = uiStore.imageManagement.aiImagePrompt.trim();
    if (!prompt) {
      showToast('Please enter a prompt', 'error');
      return;
    }

    if (!authStore.hasImageGenerationsRemaining) {
      showToast('Monthly image generation limit reached', 'error');
      return;
    }

    const { aiImageWidth, aiImageHeight } = uiStore.imageManagement;

    uiStore.setGeneratingImage(true);
    try {
      // Generate image via fal.ai cloud function
      const result = await parseService.generateImage({
        prompt,
        width: aiImageWidth,
        height: aiImageHeight,
      });

      // Create filename for the asset
      const filename = `ai-generated-${Date.now()}.png`;

      // Check for duplicate name
      const existingImage = uiStore.imageManagement.images.find(
        (img: any) => img.name === filename
      );
      if (existingImage) {
        showToast(`Image with name "${filename}" already exists`, 'error');
        uiStore.setGeneratingImage(false);
        return;
      }

      // Upload the generated image to app assets
      await editorApiService.uploadAsset(filename, result.base64);
      
      // Create data URL for display
      const dataUrl = `data:image/png;base64,${result.base64}`;
      
      uiStore.addImage({
        _id: filename,
        name: filename,
        url: dataUrl,
        size: Math.ceil(result.base64.length * 0.75), // Approximate size from base64
        width: aiImageWidth,
        height: aiImageHeight,
        createdAt: new Date().toISOString(),
      });
      
      // Update plan info with new usage
      await authStore.fetchPlanInfo();
      
      showToast('Image generated successfully', 'success');
    } catch (error: any) {
      showToast(error instanceof Error ? error.message : 'Failed to generate image', 'error');
    } finally {
      uiStore.setGeneratingImage(false);
    }
  };

  const handleCopyUrl = (image: Image) => {
    // Copy the relative path for use in React Native code
    const path = `assets/images/${image.name}`;
    navigator.clipboard.writeText(path).then(() => {
      showToast('Path copied to clipboard', 'success');
    }).catch(() => {
      showToast('Failed to copy path', 'error');
    });
  };

  const handlePreviewImage = (image: Image) => {
    uiStore.openImagePreview(image.url, image.name);
  };

  const handleDeleteImage = async (filename: string) => {
    if (!appStore.canEdit || !appStore.currentApp) return;

    uiStore.showConfirmModal({
      title: 'Delete Image',
      message: 'Are you sure you want to delete this image? This action cannot be undone.',
      confirmText: 'Delete',
      isDanger: true,
      onConfirm: async () => {
        try {
          await editorApiService.deleteAsset(filename);
          uiStore.removeImage(filename);
          showToast('Image deleted successfully', 'success');
        } catch (error) {
          showToast(error instanceof Error ? error.message : 'Failed to delete image', 'error');
        }
      },
    });
  };

  const handleDeleteAll = async () => {
    if (!appStore.canEdit || !appStore.currentApp) return;
    if (uiStore.imageManagement.images.length === 0) {
      showToast('No images to delete', 'info');
      return;
    }

    uiStore.showConfirmModal({
      title: 'Delete All Images',
      message: `Are you sure you want to delete all ${uiStore.imageManagement.images.length} images? This action cannot be undone.`,
      confirmText: 'Delete All',
      isDanger: true,
      onConfirm: async () => {
        try {
          // Delete each image via API
          for (const image of uiStore.imageManagement.images) {
            await editorApiService.deleteAsset(image.name);
          }
          uiStore.clearImages();
          showToast('All images deleted successfully', 'success');
        } catch (error) {
          showToast(error instanceof Error ? error.message : 'Failed to delete images', 'error');
        }
      },
    });
  };

  const handleDownloadAll = async () => {
    if (uiStore.imageManagement.images.length === 0) {
      showToast('No images to download', 'info');
      return;
    }

    try {
      const zip = new JSZip();

      // Fetch each image
      for (const image of uiStore.imageManagement.images) {
        const response = await fetch(image.url);
        const blob = await response.blob();
        zip.file(image.name, blob);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `images-${Date.now()}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast('Images downloaded successfully', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to download images', 'error');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (timestamp: string | number): string => {
    const date = typeof timestamp === 'string' ? new Date(timestamp) : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const { imageManagement } = uiStore;
  const isImageConfigured = authStore.isImageAIConfigured;

  return (
    <div className="flex flex-col h-full">
      {/* Fixed Header Section */}
      <div className="flex-shrink-0 p-6 space-y-6 border-b border-base-300">
        {/* Tabs */}
        <div className="tabs tabs-boxed">
          <button
            className={`tab ${imageManagement.activeImageTab === 'upload' ? 'tab-active' : ''}`}
            onClick={() => uiStore.setImageTab('upload')}
          >
            Upload Image
          </button>
          {isImageConfigured && (
            <button
              className={`tab ${imageManagement.activeImageTab === 'generate' ? 'tab-active' : ''}`}
              onClick={() => uiStore.setImageTab('generate')}
            >
              Generate Image (AI)
            </button>
          )}
        </div>

        {/* Upload Section */}
        {imageManagement.activeImageTab === 'upload' && (
          <div>
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.gif,.webp,.svg,image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              <button
                className="btn btn-primary gap-2"
                onClick={() => fileInputRef.current?.click()}
                disabled={imageManagement.uploadingImage || !appStore.canEdit}
                title={!appStore.canEdit ? 'View-only mode' : undefined}
              >
                {imageManagement.uploadingImage ? (
                  <>
                    <span className="loading loading-spinner loading-sm"></span>
                    Uploading...
                  </>
                ) : (
                  <>
                    <MdImage size={18} />
                    Select Image
                  </>
                )}
              </button>
              <p className="text-sm text-base-content opacity-70">
                Supported formats: PNG, JPG, GIF, WebP, SVG (max 10MB)
              </p>
            </div>
          </div>
        )}

        {/* AI Image Generation Section */}
        {imageManagement.activeImageTab === 'generate' && isImageConfigured && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Left Column: Prompt */}
            <div className="space-y-3">
              <fieldset className="fieldset w-full">
                <legend className="fieldset-legend">Prompt</legend>
                <textarea
                  className="textarea w-full h-32"
                  placeholder="Describe the image you want to generate..."
                  value={imageManagement.aiImagePrompt}
                  onChange={(e) => uiStore.setAiImagePrompt(e.target.value)}
                />
              </fieldset>

              <button
                className="btn btn-secondary btn-sm gap-2"
                onClick={handleRefinePrompt}
                disabled={!authStore.hasTextGenerationsRemaining || imageManagement.refiningPrompt || !imageManagement.aiImagePrompt.trim()}
                title={!authStore.hasTextGenerationsRemaining ? 'Monthly text generation limit reached' : ''}
              >
                {imageManagement.refiningPrompt ? (
                  <>
                    <span className="loading loading-spinner loading-sm"></span>
                    Refining...
                  </>
                ) : (
                  <>
                    <MdAutoAwesome size={16} />
                    Refine ({authStore.remainingTextGenerations} left)
                  </>
                )}
              </button>
            </div>

            {/* Right Column: Dimensions, Format & Generate */}
            <div className="space-y-3">
              <div className="flex gap-3">
                <fieldset className="fieldset flex-1">
                  <legend className="fieldset-legend">Width (px)</legend>
                  <input
                    type="text"
                    className={`input input-sm w-full ${
                      imageManagement.aiImageWidth < 16 || imageManagement.aiImageWidth > 2048
                        ? 'input-error'
                        : ''
                    }`}
                    placeholder="16-2048"
                    value={imageManagement.aiImageWidth}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      uiStore.setAiImageWidth(isNaN(val) ? 0 : val);
                    }}
                  />
                  {(imageManagement.aiImageWidth < 16 || imageManagement.aiImageWidth > 2048) && (
                    <span className="text-xs text-error mt-1">Must be 16-2048</span>
                  )}
                </fieldset>

                <fieldset className="fieldset flex-1">
                  <legend className="fieldset-legend">Height (px)</legend>
                  <input
                    type="text"
                    className={`input input-sm w-full ${
                      imageManagement.aiImageHeight < 16 || imageManagement.aiImageHeight > 2048
                        ? 'input-error'
                        : ''
                    }`}
                    placeholder="16-2048"
                    value={imageManagement.aiImageHeight}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      uiStore.setAiImageHeight(isNaN(val) ? 0 : val);
                    }}
                  />
                  {(imageManagement.aiImageHeight < 16 || imageManagement.aiImageHeight > 2048) && (
                    <span className="text-xs text-error mt-1">Must be 16-2048</span>
                  )}
                </fieldset>
              </div>

              <fieldset className="fieldset w-full">
                <legend className="fieldset-legend">Format</legend>
                <select
                  className="select select-sm w-full"
                  value={imageManagement.aiImageFormat}
                  onChange={(e) => uiStore.setAiImageFormat(e.target.value as 'png' | 'jpeg' | 'webp')}
                >
                  <option value="png">PNG</option>
                  <option value="jpeg">JPEG</option>
                  <option value="webp">WebP</option>
                </select>
              </fieldset>

              <button
                className="btn btn-primary btn-sm w-full gap-2"
                onClick={handleGenerateImage}
                disabled={
                  !authStore.hasImageGenerationsRemaining ||
                  imageManagement.generatingImage ||
                  !imageManagement.aiImagePrompt.trim() ||
                  !appStore.canEdit ||
                  imageManagement.aiImageWidth < 16 ||
                  imageManagement.aiImageWidth > 2048 ||
                  imageManagement.aiImageHeight < 16 ||
                  imageManagement.aiImageHeight > 2048
                }
                title={
                  !authStore.hasImageGenerationsRemaining
                    ? 'Monthly image generation limit reached'
                    : !appStore.canEdit
                    ? 'View-only mode'
                    : imageManagement.aiImageWidth < 16 || imageManagement.aiImageWidth > 2048
                    ? 'Width must be between 16 and 2048'
                    : imageManagement.aiImageHeight < 16 || imageManagement.aiImageHeight > 2048
                    ? 'Height must be between 16 and 2048'
                    : ''
                }
              >
                {imageManagement.generatingImage ? (
                  <>
                    <span className="loading loading-spinner loading-sm"></span>
                    Generating...
                  </>
                ) : (
                  <>
                    <MdAutoAwesome size={16} />
                    Generate ({authStore.remainingImageGenerations} left)
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Images Library Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Images Library ({imageManagement.images.length})</h3>
          <div className="flex gap-2">
            <div className="join">
              <button
                className={`btn btn-sm join-item ${imageManagement.activeView === 'grid' ? 'btn-active' : ''}`}
                onClick={() => uiStore.setImageView('grid')}
              >
                <MdViewModule size={18} />
              </button>
              <button
                className={`btn btn-sm join-item ${imageManagement.activeView === 'list' ? 'btn-active' : ''}`}
                onClick={() => uiStore.setImageView('list')}
              >
                <MdViewList size={18} />
              </button>
            </div>
            <button
              className="btn btn-sm btn-primary gap-2"
              onClick={handleDownloadAll}
              disabled={imageManagement.images.length === 0}
            >
              <MdDownload size={16} />
              Download All
            </button>
            <button
              className="btn btn-sm btn-error gap-2"
              onClick={handleDeleteAll}
              disabled={imageManagement.images.length === 0 || !appStore.canEdit}
              title={!appStore.canEdit ? 'View-only mode' : undefined}
            >
              <MdDelete size={16} />
              Delete All
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Images Section */}
      <div className="flex-1 overflow-y-auto p-6">
        {imageManagement.images.length === 0 ? (
          <div className="text-center py-12 text-base-content opacity-50">
            <MdImage size={48} className="mx-auto mb-2 opacity-30" />
            <p>No images yet. Upload or generate an image to get started.</p>
          </div>
        ) : imageManagement.activeView === 'grid' ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {imageManagement.images.map((image: any) => (
              <div key={image._id} className="card bg-base-200 shadow-sm">
                <figure className="px-4 pt-4 cursor-pointer" onClick={() => handlePreviewImage(image)}>
                  <img
                    src={image.url}
                    alt={image.name}
                    className="rounded-lg w-full h-32 object-cover hover:opacity-90 transition-opacity"
                  />
                </figure>
                <div className="card-body p-4">
                  <h4 className="text-sm font-semibold truncate" title={image.name}>
                    {image.name}
                  </h4>
                  {image.width && image.height && (
                    <p className="text-xs text-base-content opacity-70">
                      {image.width} x {image.height} px
                    </p>
                  )}
                  <p className="text-xs text-base-content opacity-70">
                    {formatFileSize(image.size)}
                  </p>
                  <p className="text-xs text-base-content opacity-70">
                    {formatDate(image.createdAt)}
                  </p>
                  <div className="card-actions justify-end mt-2">
                    <button
                      className="btn btn-xs btn-ghost gap-1"
                      onClick={() => handleCopyUrl(image)}
                      title="Copy Path"
                    >
                      <MdContentCopy size={14} />
                    </button>
                    <button
                      className="btn btn-xs btn-error gap-1"
                      onClick={() => handleDeleteImage(image._id)}
                      title={appStore.canEdit ? "Delete" : "View-only mode"}
                      disabled={!appStore.canEdit}
                    >
                      <MdDelete size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-zebra">
              <thead>
                <tr>
                  <th>Preview</th>
                  <th>Name</th>
                  <th>Dimensions</th>
                  <th>Size</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {imageManagement.images.map((image: any) => (
                  <tr key={image._id}>
                    <td>
                      <img
                        src={image.url}
                        alt={image.name}
                        className="w-16 h-16 rounded object-cover cursor-pointer hover:opacity-90 transition-opacity"
                        onClick={() => handlePreviewImage(image)}
                      />
                    </td>
                    <td className="font-medium">{image.name}</td>
                    <td>
                      {image.width && image.height ? (
                        <span className="badge badge-ghost">
                          {image.width} x {image.height}
                        </span>
                      ) : (
                        <span className="text-base-content opacity-50">-</span>
                      )}
                    </td>
                    <td>{formatFileSize(image.size)}</td>
                    <td>{formatDate(image.createdAt)}</td>
                    <td>
                      <div className="flex gap-2">
                        <button
                          className="btn btn-xs btn-ghost gap-1"
                          onClick={() => handleCopyUrl(image)}
                          title="Copy Path"
                        >
                          <MdContentCopy size={14} />
                          Copy
                        </button>
                        <button
                          className="btn btn-xs btn-error gap-1"
                          onClick={() => handleDeleteImage(image._id)}
                          disabled={!appStore.canEdit}
                          title={appStore.canEdit ? "Delete" : "View-only mode"}
                        >
                          <MdDelete size={14} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
});

export default ImagesTab;

