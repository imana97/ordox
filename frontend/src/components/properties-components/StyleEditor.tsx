import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { reaction } from 'mobx';
import { MdAutoAwesome } from 'react-icons/md';
import CodeEditor from '@uiw/react-textarea-code-editor';
import PropertyGroup from './PropertyGroup';
import { parseService } from '../../services/ParseService';
import { showToast } from '../../utils/toast';
import { propertiesStore } from '../../stores/PropertiesStore';
import { componentStore } from '../../stores/ComponentStore';
import { appStore } from '../../stores/AppStore';
import { authStore } from '../../stores/AuthStore';
import { uiStore } from '../../stores/UIStore';
import { UI_TEXT, SUCCESS_MESSAGES } from '../../config/AIConfig';

const StyleEditor = observer(() => {
  const componentType = propertiesStore.getComponentType();

  useEffect(() => {
    // Check if LLM is configured
    uiStore.setStyleEditorLLMConfigured(authStore.isAIConfigured);
  }, []);

  useEffect(() => {
    // Sync code when component, breakpoint, or responsive styles change
    const disposer = reaction(
      () => {
        const selectedId = componentStore.selectedComponentId;
        const selectedComponent = selectedId ? componentStore.findComponentById(selectedId) : null;
        const currentBreakpoint = uiStore.selectedBreakpoint;
        
        return {
          selectedId,
          componentType: propertiesStore.getComponentType(),
          selectedBreakpoint: currentBreakpoint,
          // Watch responsive style changes for View/ScrollView
          responsiveStyle: selectedComponent && (selectedComponent.type === 'View' || selectedComponent.type === 'ScrollView' || selectedComponent.type === 'KeyboardAwareScrollView')
            ? JSON.stringify(selectedComponent.responsive?.[currentBreakpoint]?.style || {})
            : null,
          // Watch regular style for other components
          regularStyle: selectedComponent && selectedComponent.type !== 'View' && selectedComponent.type !== 'ScrollView' && selectedComponent.type !== 'KeyboardAwareScrollView'
            ? JSON.stringify(selectedComponent.props?.style || {})
            : null,
        };
      },
      () => {
        propertiesStore.resetEditing();
        const currentStyle = propertiesStore.getCurrentStyle();
        uiStore.setStyleEditorCode(JSON.stringify(currentStyle, null, 2));
      },
      { fireImmediately: true }
    );

    return () => disposer();
  }, []);

  const handleCodeChange = (newCode: string) => {
    if (!appStore.canEdit) return;
    
    uiStore.setStyleEditorCode(newCode);
    
    // Try to parse and apply in real-time
    try {
      const parsed = JSON.parse(newCode || '{}');
      propertiesStore.updateEditingStyle(parsed);
      propertiesStore.applyStyle();
      uiStore.setStyleEditorError('');
    } catch {
      // Show error but don't block typing
      if (newCode.trim()) {
        uiStore.setStyleEditorError('Invalid JSON syntax');
      } else {
        uiStore.setStyleEditorError('');
      }
    }
  };

  const handleGenerateStyle = async () => {
    if (!appStore.canEdit) return;
    
    if (!uiStore.styleEditor.aiPrompt.trim()) {
      showToast('Please enter a prompt', 'error');
      return;
    }

    if (!authStore.hasTextGenerationsRemaining) {
      showToast('Monthly text generation limit reached', 'error');
      return;
    }

    uiStore.setStyleEditorGenerating(true);
    try {
      const currentStyle = propertiesStore.getCurrentStyle();
      const result = await parseService.generateStyle({
        prompt: uiStore.styleEditor.aiPrompt,
        componentType: componentType || 'Unknown',
        currentStyle,
      });

      // Update plan info with new usage
      await authStore.fetchPlanInfo();

      // Apply the generated style
      propertiesStore.updateEditingStyle(result.style);
      propertiesStore.applyStyle();
      uiStore.setStyleEditorCode(JSON.stringify(result.style, null, 2));
      showToast(SUCCESS_MESSAGES.styleGenerated, 'success');
      uiStore.setStyleEditorAiPrompt(''); // Clear prompt after successful generation
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to generate style', 'error');
    } finally {
      uiStore.setStyleEditorGenerating(false);
    }
  };

  const { styleEditor } = uiStore;

  return (
    <>
      <PropertyGroup title="AI Style Generator">
        <fieldset className="fieldset">
          <legend className="fieldset-legend text-xs font-medium text-base-content/70">
            Describe the style you want
          </legend>
          <textarea
            className="textarea textarea-bordered w-full text-sm"
            placeholder={UI_TEXT.styleEditor.promptPlaceholder}
            rows={3}
            value={styleEditor.aiPrompt}
            onChange={(e) => uiStore.setStyleEditorAiPrompt(e.target.value)}
            disabled={!styleEditor.isLLMConfigured || !appStore.canEdit}
          />
          <div className="flex items-center justify-between mt-2">
            <span className="label-text-alt text-base-content/60">
              {!appStore.canEdit
                ? 'View-only mode'
                : styleEditor.isLLMConfigured 
                  ? `${authStore.remainingTextGenerations} generations remaining`
                  : UI_TEXT.styleEditor.notConfiguredText}
            </span>
            <button
              className="btn btn-primary btn-sm gap-2"
              onClick={handleGenerateStyle}
              disabled={!authStore.hasTextGenerationsRemaining || !styleEditor.aiPrompt.trim() || styleEditor.isGenerating || !appStore.canEdit}
              title={!authStore.hasTextGenerationsRemaining ? 'Monthly limit reached' : ''}
            >
              {styleEditor.isGenerating ? (
                <>
                  <span className="loading loading-spinner loading-xs"></span>
                  Generating...
                </>
              ) : (
                <>
                  <MdAutoAwesome size={16} />
                  Generate Style
                </>
              )}
            </button>
          </div>
        </fieldset>
      </PropertyGroup>

      <PropertyGroup title="Style (JSON)">
        <fieldset className="fieldset">
          <legend className="fieldset-legend text-xs font-medium text-base-content/70">
            Edit style as JSON
          </legend>
          <div 
            className={`border border-base-300 rounded-lg overflow-hidden bg-base-200 ${!appStore.canEdit ? 'opacity-50 cursor-not-allowed' : ''}`}
            style={!appStore.canEdit ? { pointerEvents: 'none' } : undefined}
          >
            <CodeEditor
              value={styleEditor.code}
              language="json"
              placeholder='{}'
              onChange={(e) => handleCodeChange(e.target.value)}
              padding={12}
              data-color-mode="light"
              disabled={!appStore.canEdit}
              style={{
                fontSize: 12,
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                minHeight: '200px',
              }}
            />
          </div>
          {styleEditor.error && (
            <p className="label text-error">{styleEditor.error}</p>
          )}
        </fieldset>
      </PropertyGroup>
    </>
  );
});

export default StyleEditor;
