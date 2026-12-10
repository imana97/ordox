import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { 
  MdCheck, 
  MdClose, 
  MdExpandMore, 
  MdExpandLess,
  MdHourglassEmpty,
  MdError,
  MdPerson,
  MdSkipNext
} from 'react-icons/md';
import type { ChatMessage, ToolInfo } from '../../types/chat';
import { agentStore } from '../../stores/AgentStore';
import ToolCodePreview from './ToolCodePreview';

interface ToolCallCardProps {
  message: ChatMessage;
  onApprove?: () => void;
  onDeny?: () => void;
  onHumanActionComplete?: (completed: boolean, notes?: string) => void;
}

// Human-readable tool descriptions
function getToolDescription(tool: ToolInfo): string {
  const { name, params } = tool;
  
  switch (name) {
    case 'get_app_context':
      return 'Getting app context...';
    case 'get_component_reference':
      return `Getting component reference for: ${(params.components || []).join(', ')}`;
    case 'get_expo_plugin_reference':
      return `Getting Expo plugin reference for: ${(params.plugins || []).join(', ')}`;
    case 'get_app_logs':
      return `Getting last ${params.limit || 20} app logs`;
    case 'clear_app_logs':
      return 'Clearing app logs';
    case 'get_dokku_logs':
      return `Getting last ${params.lines || 100} container logs`;
    case 'build_check':
      return 'Running build validation...';
    case 'lint_code':
      return params.path 
        ? `Running ESLint on "${params.path}"...` 
        : 'Running ESLint on entire codebase...';
    case 'create_or_update_data_store':
      return `Creating/updating data store "${params.name}"`;
    case 'create_or_update_screen':
      return `Creating/updating screen "${params.name}"`;
    case 'create_or_update_custom_component':
      return `Creating/updating custom component "${params.name}"`;
    case 'delete_data_store':
      return `Deleting data store "${params.name}"`;
    case 'delete_screen':
      return `Deleting screen "${params.name}"`;
    case 'delete_custom_component':
      return `Deleting custom component "${params.name}"`;
    case 'create_theme':
      return `Creating theme "${params.name}"`;
    case 'update_theme':
      return 'Updating theme';
    case 'delete_theme':
      return 'Deleting theme';
    case 'set_theme':
      return 'Applying theme';
    case 'set_theme_mode':
      return `Switching to ${params.mode} mode`;
    case 'install_package':
      return `Installing package "${params.name}"`;
    case 'remove_package':
      return `Removing package "${params.name}"`;
    case 'create_snapshot':
      return `Creating snapshot: "${params.message}"`;
    case 'revert_to_snapshot':
      return 'Reverting to snapshot';
    case 'get_database_schema':
      return 'Getting database schema...';
    case 'query_database':
      return `Querying ${params.className || 'database'}...`;
    case 'request_human_action':
      return 'Requesting human assistance';
    default:
      return name;
  }
}

function getStatusIcon(status: ToolInfo['status']) {
  switch (status) {
    case 'pending':
      return <MdHourglassEmpty size={16} className="text-warning" />;
    case 'queued':
      return <MdHourglassEmpty size={16} className="text-base-content/40" />;
    case 'approved':
      return <span className="loading loading-spinner loading-xs text-info"></span>;
    case 'executed':
      return <MdCheck size={16} className="text-success" />;
    case 'failed':
      return <MdError size={16} className="text-error" />;
    case 'denied':
      return <MdClose size={16} className="text-base-content/50" />;
    case 'cancelled':
      return <MdClose size={16} className="text-base-content/30" />;
    default:
      return null;
  }
}

function getStatusBadge(status: ToolInfo['status']) {
  const badges: Record<ToolInfo['status'], string> = {
    pending: 'badge-warning',
    queued: 'badge-neutral',
    approved: 'badge-info',
    executed: 'badge-success',
    failed: 'badge-error',
    denied: 'badge-ghost',
    cancelled: 'badge-ghost',
  };
  
  return badges[status] || '';
}

// Check if tool has code that should be shown in code preview
function isCodeTool(toolName: string): boolean {
  return [
    'create_or_update_data_store',
    'create_or_update_screen',
    'create_or_update_custom_component',
  ].includes(toolName);
}

const ToolCallCard = observer(({ message, onApprove, onDeny, onHumanActionComplete }: ToolCallCardProps) => {
  const [expanded, setExpanded] = useState(false);
  const [humanNotes, setHumanNotes] = useState('');
  const tool = message.tool;
  
  if (!tool) return null;

  const isReadTool = agentStore.isReadTool(tool.name);
  const isHumanActionTool = tool.name === 'request_human_action';
  const showApprovalButtons = tool.status === 'pending' && !isReadTool && !isHumanActionTool;
  const showHumanActionUI = isHumanActionTool && (tool.status === 'pending' || tool.status === 'approved');
  
  // Agent's reasoning is in message.content, fallback to generated description
  const agentReasoning = message.content && message.content !== tool.name 
    ? message.content 
    : null;

  return (
    <div className={`rounded-lg border ${tool.status === 'failed' ? 'border-error/30 bg-error/5' : 'border-base-300 bg-base-200'}`}>
      {/* Header */}
      <div 
        className="flex items-center justify-between p-3 cursor-pointer hover:bg-base-300/50 transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {getStatusIcon(tool.status)}
          <div className="flex-1 min-w-0">
            <span className="text-sm font-medium truncate block">
              {getToolDescription(tool)}
            </span>
            {agentReasoning && (
              <span className="text-xs text-base-content/60 truncate block">
                {agentReasoning}
              </span>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <span className={`badge badge-sm ${getStatusBadge(tool.status)}`}>
            {tool.status}
          </span>
          {expanded ? <MdExpandLess size={18} /> : <MdExpandMore size={18} />}
        </div>
      </div>
      
      {/* Expanded content */}
      {expanded && (
        <div className="px-3 pb-3 border-t border-base-300">
          {/* Agent's reasoning */}
          {agentReasoning && (
            <div className="mt-2">
              <div className="text-xs font-medium text-base-content/60 mb-1">Reasoning</div>
              <div className="text-sm text-base-content/80 bg-base-300/50 p-2 rounded break-words">
                {agentReasoning}
              </div>
            </div>
          )}
          
          {/* Code preview for code-related tools */}
          {isCodeTool(tool.name) ? (
            <ToolCodePreview toolName={tool.name} params={tool.params} status={tool.status} />
          ) : (
            /* Parameters for non-code tools */
            <div className="mt-2">
              <div className="text-xs font-medium text-base-content/60 mb-1">Parameters</div>
              <pre className="text-xs bg-base-300 p-2 rounded overflow-x-auto max-h-40 break-words whitespace-pre-wrap">
                {JSON.stringify(tool.params, null, 2)}
              </pre>
            </div>
          )}
          
          {/* Result */}
          {tool.result && (
            <div className="mt-2">
              <div className="text-xs font-medium text-base-content/60 mb-1">Result</div>
              
              {/* Special handling for screenshot results */}
              {tool.name === 'take_screenshot' && tool.result.base64 ? (
                <div className="space-y-2">
                  {/* Screenshot preview */}
                  <div className="relative bg-base-300 rounded overflow-hidden max-w-md">
                    <img 
                      src={`data:image/png;base64,${tool.result.base64}`}
                      alt={tool.result.screenName || 'Screenshot'}
                      className="w-full h-auto"
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-white px-2 py-1 text-xs">
                      {tool.result.screenName} ({tool.result.width}×{tool.result.height})
                    </div>
                  </div>
                  {/* Collapsible JSON result */}
                  <details className="text-xs">
                    <summary className="cursor-pointer hover:text-primary">View full result data</summary>
                    <pre className="mt-2 bg-base-300 p-2 rounded overflow-x-auto max-h-40 break-words whitespace-pre-wrap">
                      {JSON.stringify({ ...tool.result, base64: '[base64 data hidden]' }, null, 2)}
                    </pre>
                  </details>
                </div>
              ) : (
                <pre className="text-xs bg-base-300 p-2 rounded overflow-x-auto max-h-40 break-words whitespace-pre-wrap">
                  {typeof tool.result === 'string' ? tool.result : JSON.stringify(tool.result, null, 2)}
                </pre>
              )}
            </div>
          )}
          
          {/* Error */}
          {tool.error && (
            <div className="mt-2">
              <div className="text-xs font-medium text-error mb-1">Error</div>
              <div className="text-xs text-error bg-error/10 p-2 rounded break-words">
                {tool.error}
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Action buttons */}
      {showApprovalButtons && (
        <div className="flex justify-end gap-2 p-3 border-t border-base-300">
          <button 
            className="btn btn-sm btn-ghost text-error"
            onClick={(e) => {
              e.stopPropagation();
              onDeny?.();
            }}
          >
            <MdClose size={16} />
            Deny
          </button>
          <button 
            className="btn btn-sm btn-primary"
            onClick={(e) => {
              e.stopPropagation();
              onApprove?.();
            }}
          >
            <MdCheck size={16} />
            Allow
          </button>
        </div>
      )}

      {/* Human action request UI */}
      {showHumanActionUI && (
        <div className="p-3 border-t border-base-300 bg-warning/10">
          <div className="flex items-start gap-2 mb-3">
            <MdPerson size={20} className="text-warning flex-shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-medium text-base-content mb-1">
                Human Action Requested
              </div>
              <div className="text-sm text-base-content whitespace-pre-wrap">
                {(tool.params.action || '').replace(/\\n/g, '\n')}
              </div>
              {tool.params.reason && (
                <div className="text-xs text-base-content/60 mt-2 whitespace-pre-wrap">
                  <span className="font-medium">Why: </span>
                  {(tool.params.reason || '').replace(/\\n/g, '\n')}
                </div>
              )}
            </div>
          </div>
          
          {/* Optional notes input */}
          <div className="mb-3">
            <textarea
              className="textarea textarea-bordered textarea-sm w-full"
              placeholder="Optional: Add notes about what you did..."
              value={humanNotes}
              onChange={(e) => setHumanNotes(e.target.value)}
              rows={2}
            />
          </div>
          
          {/* Action buttons */}
          <div className="flex justify-end gap-2">
            <button 
              className="btn btn-sm btn-ghost"
              onClick={(e) => {
                e.stopPropagation();
                onHumanActionComplete?.(false, humanNotes || undefined);
              }}
            >
              <MdSkipNext size={16} />
              Skip
            </button>
            <button 
              className="btn btn-sm btn-success"
              onClick={(e) => {
                e.stopPropagation();
                onHumanActionComplete?.(true, humanNotes || undefined);
              }}
            >
              <MdCheck size={16} />
              Completed
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

export default ToolCallCard;
