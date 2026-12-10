import { observer } from 'mobx-react-lite';
import {
  MdSave,
  MdPublish,
  MdCheck,
  MdFormatAlignLeft,
  MdUnfoldMore,
  MdUnfoldLess,
} from 'react-icons/md';

interface CodeEditorToolbarProps {
  title: string;
  canEdit: boolean;
  
  // Code state
  draftCode: string;
  savedDraftCode: string;
  publishedCode: string;
  
  // Validation state
  isValidating: boolean;
  validationResult: { valid: boolean; errors?: string[] } | null;
  
  // Saving/Publishing state
  isSaving: boolean;
  isPublishing: boolean;
  
  // Handlers
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onFormat: () => void;
  onSaveDraft: () => void;
  onValidate: () => void;
  onPublish: () => void;
}

const CodeEditorToolbar = observer(({
  title,
  canEdit,
  draftCode,
  savedDraftCode,
  publishedCode,
  isValidating,
  validationResult,
  isSaving,
  isPublishing,
  onExpandAll,
  onCollapseAll,
  onFormat,
  onSaveDraft,
  onValidate,
  onPublish,
}: CodeEditorToolbarProps) => {
  // Determine button states
  const hasUnsavedChanges = draftCode !== savedDraftCode;
  const hasUnpublishedChanges = savedDraftCode !== publishedCode;
  const isDraftValidated = validationResult?.valid === true && draftCode === savedDraftCode;
  
  // Button enable/disable logic
  const canSaveDraft = canEdit && hasUnsavedChanges && !isSaving;
  const canValidate = canEdit && draftCode && !isValidating && (hasUnsavedChanges || !isDraftValidated);
  const canPublish = canEdit && isDraftValidated && !isPublishing && !isSaving && !isValidating && hasUnpublishedChanges;

  return (
    <div className="flex items-center justify-between px-3 py-2 border-b border-base-300 bg-base-100 flex-shrink-0">
      <div className="flex-1 min-w-0">
        <h3 className="text-xs font-semibold truncate">{title}</h3>
      </div>
      <div className="flex gap-2">
        {/* Expand All */}
        <button
          className="btn btn-xs h-7 min-h-7 btn-ghost gap-1"
          onClick={onExpandAll}
          disabled={!draftCode}
          title="Expand all code"
        >
          <MdUnfoldMore size={14} />
          <span className="text-xs">Expand All</span>
        </button>

        {/* Collapse All */}
        <button
          className="btn btn-xs h-7 min-h-7 btn-ghost gap-1"
          onClick={onCollapseAll}
          disabled={!draftCode}
          title="Collapse all code"
        >
          <MdUnfoldLess size={14} />
          <span className="text-xs">Collapse All</span>
        </button>

        {/* Format */}
        <button
          className="btn btn-xs h-7 min-h-7 btn-ghost gap-1"
          onClick={onFormat}
          disabled={!canEdit || !draftCode}
          title={!canEdit ? 'View-only mode' : 'Format code'}
        >
          <MdFormatAlignLeft size={14} />
          <span className="text-xs">Format</span>
        </button>

        {/* Save Draft */}
        <button
          className={`btn btn-xs h-7 min-h-7 gap-1 ${!hasUnsavedChanges ? 'btn-ghost opacity-50' : 'btn-ghost'}`}
          onClick={onSaveDraft}
          disabled={!canSaveDraft}
          title={
            !canEdit
              ? 'View-only mode'
              : !hasUnsavedChanges
              ? 'No changes to save'
              : 'Save draft'
          }
        >
          {isSaving ? (
            <>
              <span className="loading loading-spinner loading-xs"></span>
              <span className="text-xs">Saving...</span>
            </>
          ) : (
            <>
              <MdSave size={14} />
              <span className="text-xs">Save Draft</span>
            </>
          )}
        </button>

        {/* Validate */}
        <button
          className={`btn btn-xs h-7 min-h-7 gap-1 ${isDraftValidated ? 'btn-secondary opacity-50' : 'btn-secondary'}`}
          onClick={onValidate}
          disabled={!canValidate}
          title={
            !canEdit
              ? 'View-only mode'
              : isDraftValidated
              ? 'Draft is validated'
              : hasUnsavedChanges
              ? 'Save draft first'
              : 'Validate code'
          }
        >
          {isValidating ? (
            <>
              <span className="loading loading-spinner loading-xs"></span>
              <span className="text-xs">Validating...</span>
            </>
          ) : (
            <>
              <MdCheck size={14} />
              <span className="text-xs">Validate</span>
            </>
          )}
        </button>

        {/* Publish */}
        <button
          className={`btn btn-xs h-7 min-h-7 gap-1 ${!hasUnpublishedChanges ? 'btn-success opacity-50' : canPublish ? 'btn-success' : 'btn-success opacity-50'}`}
          onClick={onPublish}
          disabled={!canPublish}
          title={
            !canEdit
              ? 'View-only mode'
              : !isDraftValidated
              ? 'Validate code first'
              : !hasUnpublishedChanges
              ? 'No changes to publish'
              : 'Publish code'
          }
        >
          {isPublishing ? (
            <>
              <span className="loading loading-spinner loading-xs"></span>
              <span className="text-xs">Publishing...</span>
            </>
          ) : (
            <>
              <MdPublish size={14} />
              <span className="text-xs">Publish</span>
              {hasUnpublishedChanges && <span className="text-error">●</span>}
            </>
          )}
        </button>
      </div>
    </div>
  );
});

export default CodeEditorToolbar;

