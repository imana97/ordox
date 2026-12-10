import { observer } from 'mobx-react-lite';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MdArrowBack, MdWarning, MdRefresh } from 'react-icons/md';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  MarkerType,
  Position,
  Panel,
  Handle,
} from '@xyflow/react';
import type { Node, Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import Dagre from '@dagrejs/dagre';
import { appStore } from '../stores/AppStore';
import Parse from 'parse';

// ============================================================================
// Types
// ============================================================================

interface ComponentContext {
  id: string;
  type: string;
  label: string | null;
  path: string;
  siblingIndex: number;
}

interface NavigationEdge {
  from: string;
  to: string;
  trigger: string;
  method: 'navigate' | 'reset' | 'replace' | 'goBack';
  component?: ComponentContext;
  storeCall?: string;
  traceChain?: string;
}

interface ScreenNode {
  name: string;
  route: string;
  params: string[];
  components: string[];
}

interface Wireframe {
  screens: ScreenNode[];
  edges: NavigationEdge[];
  storeNavigations: Array<{ storeName: string; methods: Record<string, { target: string; method: string }[]> }>;
  warnings: string[];
  generatedAt: string;
}

// ============================================================================
// Custom Node Component
// ============================================================================

interface ScreenNodeData {
  name: string;
  route: string;
  params: string[];
  components: string[];
  isStartScreen?: boolean;
}

function ScreenNodeComponent({ data }: { data: ScreenNodeData }) {
  const isStart = data.isStartScreen || data.route === '/';
  
  return (
    <div className={`bg-base-100 border-2 rounded-lg shadow-lg min-w-48 max-w-64 relative ${
      isStart ? 'border-success ring-2 ring-success/30' : 'border-primary'
    }`}>
      {/* Target Handle (left side - receives connections) */}
      <Handle
        type="target"
        position={Position.Left}
        className={`!w-3 !h-3 !border-2 ${isStart ? '!bg-success !border-success-content' : '!bg-primary !border-primary-content'}`}
      />
      
      {/* Header */}
      <div className={`px-3 py-2 rounded-t-md flex items-center gap-2 ${
        isStart ? 'bg-success text-success-content' : 'bg-primary text-primary-content'
      }`}>
        {isStart && <span className="text-xs font-bold">[START]</span>}
        <div className="font-semibold text-sm truncate">{data.name}</div>
      </div>
      
      {/* Body */}
      <div className="p-3 space-y-2">
        {/* Route */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-base-content/60">Route:</span>
          <code className="text-xs bg-base-200 px-1.5 py-0.5 rounded font-mono">
            {data.route}
          </code>
        </div>
        
        {/* Params */}
        {data.params.length > 0 && (
          <div className="flex items-start gap-2">
            <span className="text-xs text-base-content/60">Params:</span>
            <div className="flex flex-wrap gap-1">
              {data.params.map((param) => (
                <span key={param} className="text-xs bg-warning/20 text-warning-content px-1.5 py-0.5 rounded">
                  :{param}
                </span>
              ))}
            </div>
          </div>
        )}
        
        {/* Key Components */}
        {data.components.length > 0 && (
          <div>
            <span className="text-xs text-base-content/60">Components:</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {data.components.slice(0, 6).map((comp) => (
                <span key={comp} className="text-xs bg-base-200 px-1.5 py-0.5 rounded">
                  {comp}
                </span>
              ))}
              {data.components.length > 6 && (
                <span className="text-xs text-base-content/50">
                  +{data.components.length - 6} more
                </span>
              )}
            </div>
          </div>
        )}
      </div>
      
      {/* Source Handle (right side - sends connections) */}
      <Handle
        type="source"
        position={Position.Right}
        className={`!w-3 !h-3 !border-2 ${isStart ? '!bg-success !border-success-content' : '!bg-primary !border-primary-content'}`}
      />
    </div>
  );
}

// Memoize nodeTypes outside component to avoid React Flow warning
const nodeTypes = {
  screenNode: ScreenNodeComponent,
} as const;

// ============================================================================
// Layout Helper (Dagre)
// ============================================================================

const NODE_WIDTH = 250;
const NODE_HEIGHT = 180;

/**
 * Dagre-based hierarchical layout
 * Positions nodes based on their connections for a clean flow
 */
function layoutNodes(screens: ScreenNode[], navEdges: NavigationEdge[]): Node[] {
  const g = new Dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
  
  // Configure dagre layout
  g.setGraph({
    rankdir: 'LR',      // Left to Right flow
    nodesep: 80,        // Vertical spacing between nodes
    ranksep: 120,       // Horizontal spacing between ranks
    marginx: 50,
    marginy: 50,
  });
  
  // Add nodes to dagre graph
  const screenNames = new Set(screens.map(s => s.name));
  for (const screen of screens) {
    g.setNode(screen.name, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }
  
  // Add edges to dagre graph (this informs the layout)
  for (const edge of navEdges) {
    if (edge.to === '__BACK__') continue;
    if (!screenNames.has(edge.from) || !screenNames.has(edge.to)) continue;
    // Skip self-loops for layout purposes
    if (edge.from === edge.to) continue;
    g.setEdge(edge.from, edge.to);
  }
  
  // Run dagre layout
  Dagre.layout(g);
  
  // Convert to React Flow nodes
  return screens.map((screen) => {
    const nodeWithPosition = g.node(screen.name);
    
    return {
      id: screen.name,
      type: 'screenNode',
      position: {
        // Dagre returns center position, adjust to top-left
        x: nodeWithPosition.x - NODE_WIDTH / 2,
        y: nodeWithPosition.y - NODE_HEIGHT / 2,
      },
      data: {
        name: screen.name,
        route: screen.route,
        params: screen.params,
        components: screen.components,
      },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    };
  });
}

/**
 * Convert wireframe edges to React Flow edges
 */
function createEdges(navEdges: NavigationEdge[], screenNames: Set<string>): Edge[] {
  const edges: Edge[] = [];
  const edgeCounts = new Map<string, number>();
  
  // Use explicit colors for SVG (CSS variables don't work well in SVG)
  const primaryColor = '#14b8a6'; // teal-500
  const errorColor = '#ef4444'; // red-500
  
  for (const navEdge of navEdges) {
    // Skip goBack edges and edges to non-existent screens
    if (navEdge.to === '__BACK__') continue;
    if (!screenNames.has(navEdge.from) || !screenNames.has(navEdge.to)) continue;
    
    // Create unique edge ID
    const baseId = `${navEdge.from}-${navEdge.to}`;
    const count = edgeCounts.get(baseId) || 0;
    edgeCounts.set(baseId, count + 1);
    const edgeId = `${baseId}-${count}`;
    
    // Determine edge style based on trigger
    const isLifecycle = navEdge.trigger === 'onEnter' || navEdge.trigger === 'onLeave';
    const isSelfLoop = navEdge.from === navEdge.to;
    
    // Create label
    let label = navEdge.trigger;
    if (navEdge.storeCall) {
      label = `${navEdge.trigger} via ${navEdge.storeCall}`;
    }
    if (navEdge.component?.label) {
      label = `"${navEdge.component.label}" ${navEdge.trigger}`;
    }
    
    const edgeColor = isSelfLoop ? errorColor : primaryColor;
    
    edges.push({
      id: edgeId,
      source: navEdge.from,
      target: navEdge.to,
      label,
      labelStyle: { fontSize: 11, fill: '#374151', fontWeight: 500 },
      labelBgStyle: { fill: '#ffffff', fillOpacity: 0.95 },
      labelBgPadding: [6, 4] as [number, number],
      labelBgBorderRadius: 4,
      animated: isLifecycle,
      style: {
        stroke: edgeColor,
        strokeWidth: isSelfLoop ? 2.5 : 2,
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: edgeColor,
        width: 20,
        height: 20,
      },
      type: 'smoothstep',
    });
  }
  
  return edges;
}

// ============================================================================
// Main Component
// ============================================================================

const WireframePage = observer(() => {
  const { appId } = useParams<{ appId: string }>();
  const navigate = useNavigate();
  
  const [wireframe, setWireframe] = useState<Wireframe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  
  // Regenerate wireframe via cloud function
  const regenerate = useCallback(async () => {
    if (!appId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const result = await Parse.Cloud.run('regenerateWireframe', { appId });
      
      if (result.wireframe && result.wireframe.screens.length > 0) {
        setWireframe(result.wireframe);
        
        // Generate nodes and edges
        const screenNames = new Set<string>(result.wireframe.screens.map((s: ScreenNode) => s.name));
        const layoutedNodes = layoutNodes(result.wireframe.screens, result.wireframe.edges);
        const flowEdges = createEdges(result.wireframe.edges, screenNames);
        
        setNodes(layoutedNodes);
        setEdges(flowEdges);
      } else {
        setWireframe(null);
        setNodes([]);
        setEdges([]);
      }
    } catch (err) {
      console.error('Failed to generate wireframe:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate wireframe');
    } finally {
      setLoading(false);
    }
  }, [appId, setNodes, setEdges]);
  
  useEffect(() => {
    regenerate();
  }, [regenerate]);
  
  // Memoized values
  const hasWarnings = useMemo(() => (wireframe?.warnings.length ?? 0) > 0, [wireframe]);
  
  // Handlers
  const handleBack = () => {
    navigate(`/apps/${appId}`);
  };
  
  const handleRefresh = () => {
    regenerate();
  };
  
  return (
    <div className="h-screen flex flex-col bg-base-200">
      {/* Header */}
      <header className="navbar bg-base-100 border-b border-base-300 px-4 flex-shrink-0">
        <div className="navbar-start">
          <button onClick={handleBack} className="btn btn-ghost gap-2">
            <MdArrowBack size={20} />
            Back to Dashboard
          </button>
        </div>
        <div className="navbar-center">
          <span className="text-lg font-semibold">
            {appStore.currentApp?.name || 'App'} - Navigation Wireframe
          </span>
        </div>
        <div className="navbar-end gap-2">
          <button onClick={handleRefresh} className="btn btn-ghost btn-sm gap-1" disabled={loading}>
            <MdRefresh size={18} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </header>
      
      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Canvas */}
        <div className="flex-1 relative">
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <span className="loading loading-spinner loading-lg text-primary"></span>
                <p className="mt-4 text-base-content/70">Generating wireframe...</p>
              </div>
            </div>
          ) : error ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="alert alert-error max-w-md">
                <MdWarning size={24} />
                <span>{error}</span>
              </div>
            </div>
          ) : !wireframe || wireframe.screens.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center text-base-content/60">
                <p className="text-lg mb-2">No wireframe data available</p>
                <p className="text-sm">Create some screens to see the navigation wireframe</p>
              </div>
            </div>
          ) : (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.2 }}
              minZoom={0.1}
              maxZoom={2}
              defaultEdgeOptions={{
                type: 'smoothstep',
              }}
            >
              <Background color="var(--fallback-bc,oklch(var(--bc)/0.1))" gap={20} />
              <Controls showInteractive={false} />
              <MiniMap
                nodeColor={() => 'var(--fallback-p,oklch(var(--p)))'}
                maskColor="var(--fallback-b2,oklch(var(--b2)/0.8))"
                style={{ backgroundColor: 'var(--fallback-b1,oklch(var(--b1)))' }}
              />
              
              {/* Info Panel */}
              <Panel position="top-left" className="!m-3">
                <div className="bg-base-100 rounded-lg shadow-lg p-3 text-sm space-y-1">
                  <div className="text-base-content/70">
                    <span className="font-medium">{wireframe.screens.length}</span> screens
                  </div>
                  <div className="text-base-content/70">
                    <span className="font-medium">{wireframe.edges.length}</span> navigation edges
                  </div>
                  {wireframe.generatedAt && (
                    <div className="text-xs text-base-content/50">
                      Generated: {new Date(wireframe.generatedAt).toLocaleString()}
                    </div>
                  )}
                </div>
              </Panel>
            </ReactFlow>
          )}
        </div>
        
        {/* Warnings Sidebar */}
        {hasWarnings && (
          <div className="w-80 bg-base-100 border-l border-base-300 overflow-y-auto flex-shrink-0">
            <div className="p-4">
              <h3 className="font-semibold text-error flex items-center gap-2 mb-3">
                <MdWarning size={20} />
                Warnings ({wireframe?.warnings.length})
              </h3>
              <div className="space-y-2">
                {wireframe?.warnings.map((warning, index) => (
                  <div
                    key={index}
                    className="bg-error/10 border border-error/20 rounded-lg p-3 text-sm"
                  >
                    {warning}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

export default WireframePage;

