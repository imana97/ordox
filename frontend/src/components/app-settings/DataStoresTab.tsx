import { observer } from 'mobx-react-lite';
import { useState, useRef, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MdAdd, MdStorage, MdDelete, MdCheck, MdError } from 'react-icons/md';
import Editor from '@monaco-editor/react';
import { componentStore } from '../../stores/ComponentStore';
import { appStore } from '../../stores/AppStore';
import { uiStore } from '../../stores/UIStore';
import { editorApiService } from '../../services/EditorApiService';
import { showToast } from '../../utils/toast';
import * as prettier from 'prettier/standalone';
import * as prettierPluginTypescript from 'prettier/plugins/typescript';
import * as prettierPluginEstree from 'prettier/plugins/estree';
import CodeEditorToolbar from '../CodeEditorToolbar';

// Configure Monaco editor with MobX types
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const handleEditorWillMount = (monaco: any) => {
  // Add MobX type definitions
  monaco.languages.typescript.typescriptDefaults.addExtraLib(
    `
    declare module 'mobx' {
      export function makeAutoObservable<T extends object>(
        target: T,
        overrides?: any,
        options?: any
      ): T;
      
      export function runInAction<T>(fn: () => T): T;
    }
    
    // Make MobX functions available globally in the editor
    declare function makeAutoObservable<T extends object>(
      target: T,
      overrides?: any,
      options?: any
    ): T;
    
    declare function runInAction<T>(fn: () => T): T;
    `,
    'mobx.d.ts'
  );

  // Set compiler options
  monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
    target: monaco.languages.typescript.ScriptTarget.ES2020,
    allowNonTsExtensions: true,
    moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
    module: monaco.languages.typescript.ModuleKind.CommonJS,
    noEmit: true,
    esModuleInterop: true,
    strict: true,
  });
};

interface DataStoresTabProps {
  initialStoreId?: string;
  inlineMode?: boolean;
}

const DataStoresTab = observer(({ initialStoreId, inlineMode = true }: DataStoresTabProps) => {
  const { customDataStores } = componentStore;
  const canEdit = appStore.canEdit;
  const { appId } = useParams<{ appId: string }>();
  const navigate = useNavigate();
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(initialStoreId || null);
  const [draftCode, setDraftCode] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    errors?: string[];
  } | null>(null);
  const [editorTheme, setEditorTheme] = useState<'vs-dark' | 'vs-light'>('vs-dark');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const editorRef = useRef<any>(null);

  const selectedStore = customDataStores.find((s) => s._id === selectedStoreId);

  // Detect app theme and set Monaco editor theme accordingly
  useEffect(() => {
    const updateEditorTheme = () => {
      const dataTheme = document.documentElement.getAttribute('data-theme');
      setEditorTheme(dataTheme === 'light' ? 'vs-light' : 'vs-dark');
    };
    
    updateEditorTheme();
    
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === 'data-theme') {
          updateEditorTheme();
        }
      });
    });
    observer.observe(document.documentElement, { attributes: true });
    
    return () => observer.disconnect();
  }, []);

  // Set appId on editorApiService
  useEffect(() => {
    if (appId) {
      editorApiService.setAppId(appId);
    }
  }, [appId]);

  // Load draft code when store is selected
  const handleSelectStore = (storeId: string) => {
    const store = customDataStores.find((s) => s._id === storeId);
    if (store) {
      setSelectedStoreId(storeId);
      setDraftCode(store.draftCode || '');
      setValidationResult(null);

      if (inlineMode) {
        // Update UIStore selection in inline mode
        uiStore.setActiveResource('store', storeId);
      } else if (appId) {
        navigate(`/apps/${appId}/stores/${storeId}`, { replace: true });
      }
    }
  };

  // Sync with initialStoreId prop when it changes (inline mode)
  useEffect(() => {
    if (!inlineMode || !initialStoreId) return;
    if (initialStoreId === selectedStoreId) return;
    
    const store = customDataStores.find((s) => s._id === initialStoreId);
    if (store) {
      setSelectedStoreId(initialStoreId);
      setDraftCode(store.draftCode || '');
      setValidationResult(null);
    }
  }, [initialStoreId, inlineMode, customDataStores, selectedStoreId]);

  // Auto-select first store when no selection
  useEffect(() => {
    if (customDataStores.length === 0) return;
    
    // If we have a selected store but no code loaded, load it
    if (selectedStoreId && !draftCode) {
      const store = customDataStores.find((s) => s._id === selectedStoreId);
      if (store) {
        setDraftCode(store.draftCode || '');
        return;
      }
    }
    
    if (selectedStoreId) return;
    
    if (initialStoreId) {
      const store = customDataStores.find((s) => s._id === initialStoreId);
      if (store) {
        setSelectedStoreId(initialStoreId);
        setDraftCode(store.draftCode || '');
        setValidationResult(null);
        return;
      }
    }
    
    const firstStore = customDataStores[0];
    if (firstStore) {
      setSelectedStoreId(firstStore._id);
      setDraftCode(firstStore.draftCode || '');
      setValidationResult(null);
      if (inlineMode) {
        uiStore.setActiveResource('store', firstStore._id);
      } else if (appId) {
        navigate(`/apps/${appId}/stores/${firstStore._id}`, { replace: true });
      }
    }
  }, [initialStoreId, customDataStores, selectedStoreId, appId, navigate, draftCode, inlineMode]);

  const handleCreateStore = () => {
    uiStore.openDataStoreModal('create');
  };

  const handleDeleteStore = (storeId: string, storeName: string) => {
    const references = componentStore.findStoreReferences(storeName);
    
    const affectedScreens = references.screens.map(screen => ({
      screenId: screen.screenId,
      screenName: screen.screenName,
      componentCount: screen.components.length,
    }));

    uiStore.openDeleteStoreConfirmModal(
      storeName,
      storeId,
      affectedScreens,
      async () => {
        try {
          componentStore.removeStoreReferences(storeName);
          await componentStore.deleteDataStore(appStore.currentApp!._id, storeId);
          showToast('Data store deleted successfully', 'success');
          
          if (selectedStoreId === storeId) {
            setSelectedStoreId(null);
            setDraftCode('');
            setValidationResult(null);
          }
        } catch (error: unknown) {
          const errorMessage = (error as Error).message || 'Failed to delete store';
          showToast(errorMessage, 'error');
        }
      }
    );
  };

  const handleValidate = async () => {
    if (!selectedStore || !canEdit) return;

    setIsValidating(true);
    setValidationResult(null);

    try {
      // Save the file to the template app for validation
      const storePath = `src/stores/${selectedStore.name}.ts`;
      await editorApiService.createOrUpdateFile(storePath, draftCode);

      // Validate the data store
      const result = await editorApiService.validateDataStore(storePath);
      setValidationResult(result);

      if (result.valid) {
        showToast('Data store is valid', 'success');
      } else {
        showToast('Data store has errors', 'error');
      }
    } catch (error: unknown) {
      const errorMessage = (error as Error).message || 'Validation failed';
      setValidationResult({ valid: false, errors: [errorMessage] });
      showToast(errorMessage, 'error');
    } finally {
      setIsValidating(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!selectedStore || !canEdit) return;

    setIsSaving(true);
    try {
      await componentStore.updateDataStore(appStore.currentApp!._id, selectedStore._id, draftCode);
      showToast('Draft saved', 'success');
    } catch (error: unknown) {
      const errorMessage = (error as Error).message || 'Failed to save draft';
      showToast(errorMessage, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedStore || !canEdit) return;

    // Require validation before publish
    if (!validationResult?.valid) {
      await handleValidate();
      return;
    }

    // Save draft first if changed
    if (draftCode !== selectedStore.draftCode) {
      setIsSaving(true);
      try {
        await componentStore.updateDataStore(appStore.currentApp!._id, selectedStore._id, draftCode);
      } catch (error: unknown) {
        const errorMessage = (error as Error).message || 'Failed to save draft';
        showToast(errorMessage, 'error');
        setIsSaving(false);
        return;
      }
      setIsSaving(false);
    }

    setIsPublishing(true);
    try {
      await componentStore.publishDataStore(appStore.currentApp!._id, selectedStore._id);
      showToast('Store published successfully!', 'success');
    } catch (error: unknown) {
      const errorMessage = (error as Error).message || 'Failed to publish store';
      showToast(errorMessage, 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleFormatCode = async () => {
    if (!draftCode) return;
    
    try {
      const formatted = await prettier.format(draftCode, {
        parser: 'typescript',
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        plugins: [prettierPluginTypescript as any, prettierPluginEstree as any],
        semi: true,
        singleQuote: true,
        tabWidth: 2,
        trailingComma: 'es5',
        printWidth: 100,
      });
      
      setDraftCode(formatted);
      setValidationResult(null);
      showToast('Code formatted successfully', 'success');
    } catch (error: unknown) {
      showToast(`Format error: ${(error as Error).message}`, 'error');
    }
  };

  const handleExpandAll = () => {
    if (editorRef.current) {
      editorRef.current.getAction('editor.unfoldAll')?.run();
    }
  };

  const handleCollapseAll = () => {
    if (editorRef.current) {
      editorRef.current.getAction('editor.foldAll')?.run();
    }
  };

  const hasUnpublishedChanges =
    selectedStore &&
    (selectedStore.status === 'draft' ||
      (selectedStore.publishedCode !== null && selectedStore.draftCode !== selectedStore.publishedCode));

  return (
    <div className="flex flex-col h-full">
      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Store List (hidden in inline mode) */}
        {!inlineMode && (
          <div className="w-48 border-r border-base-300 flex flex-col bg-base-200">
            <div className="px-3 py-2 border-b border-base-300 bg-base-100 flex items-center justify-between">
              <h3 className="text-xs font-semibold">Stores ({customDataStores.length})</h3>
              <button
                className="btn btn-primary btn-xs btn-square"
                onClick={handleCreateStore}
                disabled={!canEdit}
                title={!canEdit ? 'View-only mode' : 'Create Store'}
              >
                <MdAdd size={14} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {customDataStores.length === 0 ? (
                <div className="p-3 text-center text-xs text-base-content/50">
                  <MdStorage size={28} className="mx-auto mb-2 opacity-30" />
                  No stores yet
                </div>
              ) : (
                <div className="p-1.5 space-y-0.5">
                  {customDataStores.map((store) => {
                    const isSelected = selectedStoreId === store._id;
                    const hasChanges =
                      store.status === 'draft' ||
                      (store.publishedCode !== null && store.draftCode !== store.publishedCode);

                    return (
                      <div key={store._id} className="relative">
                        <button
                          className={`w-full text-left px-2 py-1.5 rounded text-xs transition-colors ${
                            isSelected
                              ? 'bg-primary text-primary-content'
                              : 'hover:bg-base-100'
                          }`}
                          onClick={() => handleSelectStore(store._id)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-medium truncate">{store.name}</span>
                                {hasChanges && (
                                  <span className="text-error text-xs">●</span>
                                )}
                              </div>
                              <div className="text-xs opacity-70 mt-0.5">
                                {store.status === 'draft' ? (
                                  <span className="badge badge-xs badge-warning">Draft</span>
                                ) : (
                                  <span className="badge badge-xs badge-success">Published</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </button>
                        {canEdit && (
                          <button
                            className="absolute top-1.5 right-1.5 btn btn-xs btn-ghost btn-square opacity-0 hover:opacity-100"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteStore(store._id, store.name);
                            }}
                            title="Delete store"
                          >
                            <MdDelete size={12} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Right Panel - Editor */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selectedStore ? (
            <>
              {/* Editor Toolbar */}
              <CodeEditorToolbar
                title={selectedStore.name}
                canEdit={canEdit}
                draftCode={draftCode}
                savedDraftCode={selectedStore.draftCode}
                publishedCode={selectedStore.publishedCode || ''}
                isValidating={isValidating}
                validationResult={validationResult}
                isSaving={isSaving}
                isPublishing={isPublishing}
                onExpandAll={handleExpandAll}
                onCollapseAll={handleCollapseAll}
                onFormat={handleFormatCode}
                onSaveDraft={handleSaveDraft}
                onValidate={handleValidate}
                onPublish={handlePublish}
              />

              {/* Validation Result */}
              {validationResult && (
                <div className={`px-3 py-2 ${validationResult.valid ? 'bg-success/20 border-b border-success' : 'bg-error/20 border-b border-error'} flex-shrink-0`}>
                  <div className="flex items-center gap-2 mb-1">
                    {validationResult.valid ? (
                      <>
                        <MdCheck size={18} className="text-success" />
                        <span className="font-medium text-success">Store is valid</span>
                      </>
                    ) : (
                      <>
                        <MdError size={18} className="text-error" />
                        <span className="font-medium text-error">Validation failed</span>
                      </>
                    )}
                  </div>
                  
                  
                  {!validationResult.valid && validationResult.errors && (
                    <div className="text-xs text-error max-h-24 overflow-y-auto">
                      {validationResult.errors.map((error, idx) => (
                        <p key={idx} className="font-mono">{error}</p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Code Editor */}
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Monaco Editor */}
                <div className="flex-1 overflow-hidden" style={{ minHeight: '400px' }}>
                  <Editor
                    key={`editor-${selectedStore._id}`}
                    value={draftCode}
                    onChange={(value) => {
                      setDraftCode(value || '');
                      setValidationResult(null);
                    }}
                    onMount={(editor) => (editorRef.current = editor)}
                    path="file:///store.ts"
                    defaultLanguage="typescript"
                    language="typescript"
                    theme={editorTheme}
                    beforeMount={handleEditorWillMount}
                    loading={<div className="flex items-center justify-center h-full">Loading editor...</div>}
                    options={{
                      readOnly: !canEdit,
                      minimap: { enabled: true },
                      fontSize: 13,
                      lineNumbers: 'on',
                      scrollBeyondLastLine: false,
                      wordWrap: 'on',
                      tabSize: 2,
                      automaticLayout: true,
                    }}
                  />
                </div>

                {/* Status Bar */}
                <div className="flex items-center justify-between px-3 py-1.5 border-t border-base-300 bg-base-200 text-xs flex-shrink-0">
                  <div className="flex items-center gap-4">
                    <span>
                      Status:{' '}
                      {selectedStore.status === 'draft' ? (
                        <span className="text-warning font-semibold">Draft</span>
                      ) : (
                        <span className="text-success font-semibold">Published</span>
                      )}
                    </span>
                    {hasUnpublishedChanges && (
                      <span className="text-error">● Unpublished changes</span>
                    )}
                  </div>
                  <span className="text-base-content/50">
                    Created: {new Date(selectedStore.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </>
          ) : (
            // In inline mode, show empty area; in standalone mode, show helper message
            inlineMode ? (
              <div className="flex-1 bg-base-200" />
            ) : (
              <div className="flex-1 flex items-center justify-center text-center p-6">
                <div>
                  <MdStorage size={56} className="mx-auto text-base-content/20 mb-3" />
                  <h3 className="text-base font-semibold mb-1.5">No Store Selected</h3>
                  <p className="text-xs text-base-content/70 mb-4">
                    {customDataStores.length === 0
                      ? 'Create your first data store to get started'
                      : 'Select a store from the left panel to view and edit'}
                  </p>
                  {customDataStores.length === 0 && (
                    <button
                      className="btn btn-primary btn-sm gap-2"
                      onClick={() => uiStore.openDataStoreModal('create')}
                    >
                      <MdAdd size={18} />
                      Create Data Store
                    </button>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
});

export default DataStoresTab;
