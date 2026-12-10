import { useState, useEffect } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import * as Diff from 'diff';
import { MdCompareArrows, MdCode } from 'react-icons/md';
import { componentStore } from '../../stores/ComponentStore';
import type { ToolStatus } from '../../types/chat';

interface ToolCodePreviewProps {
  toolName: string;
  params: Record<string, any>;
  status?: ToolStatus;
}

// Get the existing code for comparison
function getExistingCode(toolName: string, params: Record<string, any>): string | null {
  const name = params.name;
  if (!name) return null;

  switch (toolName) {
    case 'create_or_update_data_store': {
      const store = componentStore.customDataStores.find(s => s.name === name);
      return store?.publishedCode || store?.draftCode || null;
    }
    case 'create_or_update_custom_component': {
      const comp = componentStore.customComponents.find(c => c.name === name);
      return comp?.publishedCode || comp?.draftCode || null;
    }
    case 'create_or_update_screen': {
      const screen = componentStore.screens.find(s => s.name === name);
      if (screen?.components) {
        return JSON.stringify(screen.components, null, 2);
      }
      return null;
    }
    default:
      return null;
  }
}

// Get the new code from params
function getNewCode(toolName: string, params: Record<string, any>): string | null {
  switch (toolName) {
    case 'create_or_update_data_store':
    case 'create_or_update_custom_component':
      return params.code || null;
    case 'create_or_update_screen':
      if (params.components) {
        return typeof params.components === 'string' 
          ? params.components 
          : JSON.stringify(params.components, null, 2);
      }
      return null;
    default:
      return null;
  }
}

// Get language for syntax highlighting
function getLanguage(toolName: string): string {
  switch (toolName) {
    case 'create_or_update_screen':
      return 'json';
    default:
      return 'typescript';
  }
}

// Generate unified diff with line markers
function generateDiff(oldCode: string, newCode: string): { lines: DiffLine[], hasChanges: boolean } {
  const diff = Diff.diffLines(oldCode, newCode);
  const lines: DiffLine[] = [];
  let hasChanges = false;

  diff.forEach(part => {
    const partLines = part.value.split('\n');
    // Remove last empty line from split
    if (partLines[partLines.length - 1] === '') {
      partLines.pop();
    }
    
    partLines.forEach(line => {
      if (part.added) {
        lines.push({ type: 'added', content: line });
        hasChanges = true;
      } else if (part.removed) {
        lines.push({ type: 'removed', content: line });
        hasChanges = true;
      } else {
        lines.push({ type: 'unchanged', content: line });
      }
    });
  });

  return { lines, hasChanges };
}

interface DiffLine {
  type: 'added' | 'removed' | 'unchanged';
  content: string;
}

const DiffView = ({ oldCode, newCode }: { oldCode: string; newCode: string }) => {
  const { lines, hasChanges } = generateDiff(oldCode, newCode);

  if (!hasChanges) {
    return (
      <div className="text-xs text-base-content/60 p-3 bg-base-300 rounded">
        No changes detected
      </div>
    );
  }

  return (
    <div className="text-xs font-mono overflow-x-auto bg-[#282c34] rounded max-h-80 overflow-y-auto">
      {lines.map((line, index) => (
        <div
          key={index}
          className={`px-3 py-0.5 whitespace-pre ${
            line.type === 'added'
              ? 'bg-success/20 text-success'
              : line.type === 'removed'
              ? 'bg-error/20 text-error line-through'
              : 'text-base-content/80'
          }`}
        >
          <span className="inline-block w-4 opacity-50">
            {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
          </span>
          {line.content || ' '}
        </div>
      ))}
    </div>
  );
};

const ToolCodePreview = ({ toolName, params, status }: ToolCodePreviewProps) => {
  const [showDiff, setShowDiff] = useState(false);
  const [existingCode, setExistingCode] = useState<string | null>(null);

  const newCode = getNewCode(toolName, params);
  const language = getLanguage(toolName);
  
  // After execution, store has new code - diff comparison is meaningless
  const isExecuted = status === 'executed';

  // Fetch existing code on mount (only useful before execution)
  useEffect(() => {
    if (!isExecuted) {
      const code = getExistingCode(toolName, params);
      setExistingCode(code);
    }
  }, [toolName, params, isExecuted]);

  if (!newCode) {
    return null;
  }

  // After execution, don't show diff toggle (comparison is meaningless)
  const canShowDiff = !isExecuted && existingCode !== null;
  const isNewItem = existingCode === null && !isExecuted;

  return (
    <div className="mt-2">
      <div className="flex items-center justify-between mb-1">
        <div className="text-xs font-medium text-base-content/60">
          {isExecuted ? 'Code (Applied)' : isNewItem ? 'New Code' : 'Code Changes'}
        </div>
        {canShowDiff && (
          <button
            className={`btn btn-xs gap-1 ${showDiff ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setShowDiff(!showDiff)}
          >
            {showDiff ? <MdCode size={14} /> : <MdCompareArrows size={14} />}
            {showDiff ? 'Code' : 'Diff'}
          </button>
        )}
      </div>

      {showDiff && existingCode ? (
        <DiffView oldCode={existingCode} newCode={newCode} />
      ) : (
        <SyntaxHighlighter
          language={language}
          style={oneDark}
          customStyle={{
            margin: 0,
            padding: '0.75rem',
            borderRadius: '0.375rem',
            fontSize: '0.75rem',
            maxHeight: '320px',
            overflow: 'auto',
          }}
          wrapLongLines
        >
          {newCode}
        </SyntaxHighlighter>
      )}
    </div>
  );
};

export default ToolCodePreview;

