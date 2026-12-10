import { observer } from 'mobx-react-lite';
import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MdAdd, MdWidgets, MdDelete, MdCheck, MdError } from 'react-icons/md';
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
import {
  configureMonacoForTsx,
  preloadCoreTypes,
  loadTypesForImports,
} from '../../utils/monacoTypeLoader';

// Store Monaco instance for type loading
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let monacoInstance: any = null;

interface CustomComponentsTabProps {
  initialComponentId?: string;
  inlineMode?: boolean;
}

const CustomComponentsTab = observer(({ initialComponentId, inlineMode = true }: CustomComponentsTabProps) => {
  const { customComponents } = componentStore;
  const canEdit = appStore.canEdit;
  const { appId } = useParams<{ appId: string }>();
  const navigate = useNavigate();
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(initialComponentId || null);
  const [draftCode, setDraftCode] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    props?: Array<{ name: string; type: string; required: boolean; tsType: string }>;
    acceptsChildren?: boolean;
    errors?: string[];
  } | null>(null);
  const [editorTheme, setEditorTheme] = useState<'vs-dark' | 'vs-light'>('vs-dark');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const editorRef = useRef<any>(null);
  const [installedPackages, setInstalledPackages] = useState<Record<string, string>>({});
  const [typesLoaded, setTypesLoaded] = useState(false);
  const typeLoadTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const selectedComponent = customComponents.find((c) => c._id === selectedComponentId);

  // Detect app theme and set Monaco editor theme accordingly
  useEffect(() => {
    const updateEditorTheme = () => {
      const dataTheme = document.documentElement.getAttribute('data-theme');
      // Check theme for Monaco editor
      setEditorTheme(dataTheme === 'light' ? 'vs-light' : 'vs-dark');
    };
    
    // Initial check
    updateEditorTheme();
    
    // Watch for theme changes via MutationObserver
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

  // Set appId on editorApiService and fetch installed packages on mount
  useEffect(() => {
    if (!appId) return;
    
    // Set the appId for editor API calls
    editorApiService.setAppId(appId);
    
    const fetchPackages = async () => {
      try {
        const packages = await editorApiService.getInstalledPackages();
        setInstalledPackages(packages.dependencies || {});
      } catch (error) {
        console.warn('Failed to fetch installed packages:', error);
      }
    };
    fetchPackages();
  }, [appId]);

  // Pre-load core types when Monaco is ready and packages are loaded
  useEffect(() => {
    if (monacoInstance && Object.keys(installedPackages).length > 0 && !typesLoaded) {
      preloadCoreTypes(monacoInstance, installedPackages).then(() => {
        setTypesLoaded(true);
        console.log('Core types pre-loaded');
      });
    }
  }, [installedPackages, typesLoaded]);

  // Load types for imports when code changes (debounced)
  const loadTypesForCode = useCallback(async (code: string) => {
    if (!monacoInstance || Object.keys(installedPackages).length === 0) return;
    
    try {
      const result = await loadTypesForImports(monacoInstance, code, installedPackages);
      // Only log newly loaded types (not cached ones)
      if (result.newlyLoaded && result.newlyLoaded.length > 0) {
        console.log('Loaded types for:', result.newlyLoaded);
      }
      if (result.missing.length > 0) {
        console.log('Missing packages (not installed):', result.missing);
      }
    } catch (error) {
      console.warn('Failed to load types for imports:', error);
    }
  }, [installedPackages]);

  // Debounced type loading on code change
  useEffect(() => {
    if (draftCode && typesLoaded) {
      if (typeLoadTimeoutRef.current) {
        clearTimeout(typeLoadTimeoutRef.current);
      }
      typeLoadTimeoutRef.current = setTimeout(() => {
        loadTypesForCode(draftCode);
      }, 500);
    }
    return () => {
      if (typeLoadTimeoutRef.current) {
        clearTimeout(typeLoadTimeoutRef.current);
      }
    };
  }, [draftCode, typesLoaded, loadTypesForCode]);

  // Load draft code when component is selected
  const handleSelectComponent = (componentId: string) => {
    const component = customComponents.find((c) => c._id === componentId);
    if (component) {
      setSelectedComponentId(componentId);
      setDraftCode(component.draftCode || '');
      setValidationResult(null);

      if (inlineMode) {
        // Update UIStore selection in inline mode
        uiStore.setActiveResource('component', componentId);
      } else if (appId) {
        // Update URL to reflect selected component
        navigate(`/apps/${appId}/components/${componentId}`, { replace: true });
      }
    }
  };

  // Sync with initialComponentId prop when it changes (inline mode)
  useEffect(() => {
    if (!inlineMode || !initialComponentId) return;
    if (initialComponentId === selectedComponentId) return;
    
    const component = customComponents.find((c) => c._id === initialComponentId);
    if (component) {
      setSelectedComponentId(initialComponentId);
      setDraftCode(component.draftCode || '');
      setValidationResult(null);
    }
  }, [initialComponentId, inlineMode, customComponents, selectedComponentId]);

  // Auto-select first component when no selection
  useEffect(() => {
    // If no components loaded yet, skip
    if (customComponents.length === 0) return;
    
    // If we have a selected component but no code loaded, load it
    if (selectedComponentId && !draftCode) {
      const component = customComponents.find((c) => c._id === selectedComponentId);
      if (component) {
        setDraftCode(component.draftCode || '');
        return;
      }
    }
    
    // If we already have a selected component with code, skip
    if (selectedComponentId) return;
    
    // Try to select the initial component from URL
    if (initialComponentId) {
      const component = customComponents.find((c) => c._id === initialComponentId);
      if (component) {
        setSelectedComponentId(initialComponentId);
        setDraftCode(component.draftCode || '');
        setValidationResult(null);
        return;
      }
    }
    
    // Otherwise auto-select the first component
    const firstComponent = customComponents[0];
    if (firstComponent) {
      setSelectedComponentId(firstComponent._id);
      setDraftCode(firstComponent.draftCode || '');
      setValidationResult(null);
      if (inlineMode) {
        uiStore.setActiveResource('component', firstComponent._id);
      } else if (appId) {
        navigate(`/apps/${appId}/components/${firstComponent._id}`, { replace: true });
      }
    }
  }, [initialComponentId, customComponents, selectedComponentId, appId, navigate, inlineMode]);

  const handleCreateComponent = () => {
    uiStore.openCustomComponentModal('create');
  };

  const handleDeleteComponent = (componentId: string, componentName: string) => {
    uiStore.showConfirmModal({
      title: 'Delete Custom Component',
      message: `Are you sure you want to delete "${componentName}"? This action cannot be undone.`,
      confirmText: 'Delete',
      isDanger: true,
      onConfirm: async () => {
        try {
          await componentStore.deleteCustomComponent(componentId);
          showToast('Component deleted successfully', 'success');
          
          // Clear selection if this was the active component
          if (selectedComponentId === componentId) {
            setSelectedComponentId(null);
            setDraftCode('');
            setValidationResult(null);
          }
        } catch (error: unknown) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to delete component';
          showToast(errorMessage, 'error');
        }
      },
    });
  };

  const handleValidate = async () => {
    if (!selectedComponent || !canEdit) return;

    setIsValidating(true);
    setValidationResult(null);

    try {
      // Save the file to the template app for validation
      const componentPath = `src/components/${selectedComponent.name}.tsx`;
      await editorApiService.createOrUpdateFile(componentPath, draftCode);

      // Validate the component
      const result = await editorApiService.validateComponent(componentPath);
      setValidationResult(result);

      if (result.valid) {
        showToast('Component is valid', 'success');
      } else {
        showToast('Component has errors', 'error');
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Validation failed';
      setValidationResult({ valid: false, errors: [errorMessage] });
      showToast(errorMessage, 'error');
    } finally {
      setIsValidating(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!selectedComponent || !canEdit) return;

    setIsSaving(true);
    try {
      // Just save the code - no validation needed for drafts
      await componentStore.updateCustomComponent(selectedComponent._id, {
        name: selectedComponent.name,
        draftCode,
      });
      showToast('Draft saved', 'success');
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to save draft';
      showToast(errorMessage, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedComponent || !canEdit) return;

    // If not validated or validation failed, validate first
    if (!validationResult?.valid) {
      await handleValidate();
      // Wait for validation result
      return;
    }

    setIsSaving(true);
    try {
      // Cast props to the correct type
      const typedProps = (validationResult.props || []).map(p => ({
        ...p,
        type: p.type as 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array' | 'function' | 'style',
      }));

      // Save draft first
      await componentStore.updateCustomComponent(selectedComponent._id, {
        name: selectedComponent.name,
        draftCode,
        properties: typedProps,
        acceptsChildren: validationResult.acceptsChildren || false,
      });
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to save draft';
      showToast(errorMessage, 'error');
      setIsSaving(false);
      return;
    }
    setIsSaving(false);

    // Now publish
    setIsPublishing(true);
    try {
      await componentStore.publishCustomComponent(selectedComponent._id);
      showToast('Component published successfully!', 'success');
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to publish component';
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
      setValidationResult(null); // Reset validation after formatting
      showToast('Code formatted successfully', 'success');
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Format error';
      showToast(`Format error: ${errorMessage}`, 'error');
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
    selectedComponent &&
    (selectedComponent.publishedCode === null ||
      selectedComponent.draftCode !== selectedComponent.publishedCode);

  return (
    <div className="flex flex-col h-full">
      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Component List (hidden in inline mode) */}
        {!inlineMode && (
          <div className="w-48 border-r border-base-300 flex flex-col bg-base-200">
            <div className="px-3 py-2 border-b border-base-300 bg-base-100 flex items-center justify-between">
              <h3 className="text-xs font-semibold">Components ({customComponents.length}/5)</h3>
              <button
                className="btn btn-primary btn-xs btn-square"
                onClick={handleCreateComponent}
                disabled={!canEdit || customComponents.length >= 5}
                title={!canEdit ? 'View-only mode' : customComponents.length >= 5 ? 'Maximum 5 components' : 'Create Component'}
              >
                <MdAdd size={14} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {customComponents.length === 0 ? (
                <div className="p-3 text-center text-xs text-base-content/50">
                  <MdWidgets size={28} className="mx-auto mb-2 opacity-30" />
                  No components yet
                </div>
              ) : (
                <div className="p-1.5 space-y-0.5">
                  {customComponents.map((component) => {
                    const isSelected = selectedComponentId === component._id;
                    const hasChanges =
                      component.publishedCode === null ||
                      component.draftCode !== component.publishedCode;

                    return (
                      <div key={component._id} className="relative">
                        <button
                          className={`w-full text-left px-2 py-1.5 rounded text-xs transition-colors ${
                            isSelected
                              ? 'bg-primary text-primary-content'
                              : 'hover:bg-base-100'
                          }`}
                          onClick={() => handleSelectComponent(component._id)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-medium truncate">{component.name}</span>
                                {hasChanges && (
                                  <span className="text-error text-xs">●</span>
                                )}
                              </div>
                              <div className="text-xs opacity-70 mt-0.5">
                                {component.publishedCode === null ? (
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
                              handleDeleteComponent(component._id, component.name);
                            }}
                            title="Delete component"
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

        {/* Editor Panel */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selectedComponent ? (
            <>
              {/* Editor Toolbar */}
              <CodeEditorToolbar
                title={selectedComponent.name}
                canEdit={canEdit}
                draftCode={draftCode}
                savedDraftCode={selectedComponent.draftCode}
                publishedCode={selectedComponent.publishedCode || ''}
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
                <div className={`px-3 py-2 border-b border-base-300 flex-shrink-0 ${validationResult.valid ? 'bg-success/10' : 'bg-error/10'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    {validationResult.valid ? (
                      <>
                        <MdCheck size={16} className="text-success" />
                        <span className="font-medium text-success text-sm">Component is valid</span>
                      </>
                    ) : (
                      <>
                        <MdError size={16} className="text-error" />
                        <span className="font-medium text-error text-sm">Validation failed</span>
                      </>
                    )}
                  </div>
                  
                  {validationResult.valid && validationResult.props && (
                    <div className="text-xs">
                      <p className="text-base-content/70 mb-1">
                        Extracted {validationResult.props.length} props
                        {validationResult.acceptsChildren && ' (accepts children)'}:
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {validationResult.props.map((prop, idx) => (
                          <span key={idx} className="badge badge-sm badge-ghost">
                            {prop.name}: {prop.type}
                            {prop.required && <span className="text-error ml-1">*</span>}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {!validationResult.valid && validationResult.errors && (
                    <div className="text-xs text-error max-h-24 overflow-y-auto">
                      {validationResult.errors.map((error, idx) => (
                        <p key={idx} className="font-mono">{error}</p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Monaco Editor */}
              <div className="flex-1 overflow-hidden" style={{ minHeight: '400px' }}>
                <Editor
                  key={`editor-${selectedComponent._id}`}
                  value={draftCode}
                  onChange={(value) => {
                    setDraftCode(value || '');
                    setValidationResult(null); // Reset validation when code changes
                  }}
                  onMount={(editor, monaco) => {
                    editorRef.current = editor;
                    monacoInstance = monaco;
                    configureMonacoForTsx(monaco);
                    console.log('Monaco editor mounted');
                  }}
                  path={`file:///component.tsx`}
                  defaultLanguage="typescript"
                  language="typescript"
                  theme={editorTheme}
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
                    {selectedComponent.publishedCode === null ? (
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
                  Props: {selectedComponent.properties?.length ?? 0} | 
                  Children: {selectedComponent.acceptsChildren ? 'Yes' : 'No'}
                </span>
              </div>
            </>
          ) : (
            // In inline mode, show empty area; in standalone mode, show helper message
            inlineMode ? (
              <div className="flex-1 bg-base-200" />
            ) : (
              <div className="flex-1 flex items-center justify-center text-center p-6">
                <div>
                  <MdWidgets size={56} className="mx-auto text-base-content/20 mb-3" />
                  <h3 className="text-base font-semibold mb-1.5">No Component Selected</h3>
                  <p className="text-xs text-base-content/70 mb-4">
                    {customComponents.length === 0
                      ? 'Create your first custom component to get started'
                      : 'Select a component from the left panel to view and edit'}
                  </p>
                  {customComponents.length === 0 && (
                    <button
                      className="btn btn-primary btn-sm gap-2"
                      onClick={handleCreateComponent}
                      disabled={!canEdit}
                    >
                      <MdAdd size={18} />
                      Create Component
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

export default CustomComponentsTab;

