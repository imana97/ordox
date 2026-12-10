import { observer } from 'mobx-react-lite';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MdArrowBack, MdRefresh, MdExpandMore, MdExpandLess, MdImage, MdBuild, MdChat, MdMessage } from 'react-icons/md';
import Parse from 'parse';
import { showToast } from '../utils/toast';

interface UsageRecord {
  id: string;
  appId: string;
  appName: string;
  function: string;
  model: string;
  // System prompt
  systemPromptChars: number;
  systemPromptTokensEst: number;
  // Conversation
  conversationMessages: number;
  conversationChars: number;
  conversationTokensEst: number;
  // Images
  imageCount: number;
  imageTokensEst: number;
  imageTokensActual: number;
  // Tool definitions
  toolCount: number;
  toolDefinitionsChars: number;
  toolDefinitionsTokensEst: number;
  // Tool results (for agentContinue)
  toolResultsCount: number;
  toolResultsChars: number;
  toolResultsTokensEst: number;
  // Actual API usage
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  // Cost
  cost: number;
  costPrompt: number;
  costCompletion: number;
  // Response
  responseToolCalls: number;
  responseHasText: boolean;
  // Meta
  durationMs: number;
  finishReason: string;
  createdAt: Date;
}

interface UsageSummary {
  totalRequests: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalTokens: number;
  totalCacheRead: number;
  totalCacheWrite: number;
  totalCost: number;
  avgDurationMs: number;
  // Estimated breakdown totals
  totalSystemPromptTokensEst: number;
  totalConversationTokensEst: number;
  totalImageTokensEst: number;
  totalToolDefinitionsTokensEst: number;
  totalToolResultsTokensEst: number;
  // Response totals
  totalResponseToolCalls: number;
  chatRequests: number;
  continueRequests: number;
  // Claude API specific
  totalCacheWrite5m: number;
  totalCacheWrite1h: number;
  totalWebSearchRequests: number;
  totalCacheSavings: number;
}

interface AppInfo {
  id: string;
  name: string;
}

const AgentUsagePage = observer(() => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [usage, setUsage] = useState<UsageRecord[]>([]);
  const [summary, setSummary] = useState<UsageSummary | null>(null);
  const [apps, setApps] = useState<AppInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [selectedApp, setSelectedApp] = useState<string>(searchParams.get('app') || 'all');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Update URL when app filter changes
  const handleAppChange = (appId: string) => {
    setSelectedApp(appId);
    if (appId === 'all') {
      searchParams.delete('app');
    } else {
      searchParams.set('app', appId);
    }
    setSearchParams(searchParams, { replace: true });
  };

  // Load apps list and summary from aggregates on mount
  useEffect(() => {
    loadAppsAndSummary();
  }, []);

  // Load summary when app filter changes
  useEffect(() => {
    loadSummary();
    loadUsageDetails();
  }, [selectedApp]);

  // Load all app aggregates to build apps list
  const loadAppsAndSummary = async () => {
    setIsLoading(true);
    try {
      // Query all app-level aggregates to get the apps list
      const aggQuery = new Parse.Query('AgentUsageAggregate');
      aggQuery.equalTo('scope', 'app');
      aggQuery.include('app');
      const aggregates = await aggQuery.find();

      // Build apps list from aggregates
      const appsList: AppInfo[] = [];
      for (const agg of aggregates) {
        const app = agg.get('app');
        if (app) {
          appsList.push({
            id: app.id,
            name: app.get('name') || 'Unknown',
          });
        }
      }
      setApps(appsList);

      // Load initial summary
      await loadSummary();
      await loadUsageDetails();
    } catch (error) {
      console.error('Failed to load apps:', error);
      showToast('Failed to load apps', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Load summary from AgentUsageAggregate
  const loadSummary = async () => {
    try {
      let aggregate: Parse.Object | undefined;

      if (selectedApp === 'all') {
        // Get user-level aggregate
        const query = new Parse.Query('AgentUsageAggregate');
        query.equalTo('scope', 'user');
        aggregate = await query.first();
      } else {
        // Get app-level aggregate
        const query = new Parse.Query('AgentUsageAggregate');
        query.equalTo('scope', 'app');
        const appPointer = Parse.Object.extend('App').createWithoutData(selectedApp);
        query.equalTo('app', appPointer);
        aggregate = await query.first();
      }

      if (aggregate) {
        const totalRequests = aggregate.get('totalRequests') || 0;
        const totalDurationMs = aggregate.get('totalDurationMs') || 0;

        setSummary({
          totalRequests,
          totalPromptTokens: aggregate.get('totalPromptTokens') || 0,
          totalCompletionTokens: aggregate.get('totalCompletionTokens') || 0,
          totalTokens: aggregate.get('totalTokens') || 0,
          totalCacheRead: aggregate.get('totalCacheRead') || 0,
          totalCacheWrite: aggregate.get('totalCacheWrite') || 0,
          totalCost: aggregate.get('totalCost') || 0,
          avgDurationMs: totalRequests > 0 ? Math.round(totalDurationMs / totalRequests) : 0,
          totalSystemPromptTokensEst: aggregate.get('totalSystemPromptTokensEst') || 0,
          totalConversationTokensEst: aggregate.get('totalConversationTokensEst') || 0,
          totalImageTokensEst: aggregate.get('totalImageTokensEst') || 0,
          totalToolDefinitionsTokensEst: aggregate.get('totalToolDefinitionsTokensEst') || 0,
          totalToolResultsTokensEst: aggregate.get('totalToolResultsTokensEst') || 0,
          totalResponseToolCalls: aggregate.get('totalToolCalls') || 0,
          chatRequests: aggregate.get('chatRequests') || 0,
          continueRequests: aggregate.get('continueRequests') || 0,
          // Claude API specific
          totalCacheWrite5m: aggregate.get('totalCacheWrite5m') || 0,
          totalCacheWrite1h: aggregate.get('totalCacheWrite1h') || 0,
          totalWebSearchRequests: aggregate.get('totalWebSearchRequests') || 0,
          totalCacheSavings: aggregate.get('totalCacheSavings') || 0,
        });
      } else {
        setSummary(null);
      }
    } catch (error) {
      console.error('Failed to load summary:', error);
    }
  };

  // Load individual usage records for the details table
  const loadUsageDetails = async () => {
    setIsLoadingDetails(true);
    try {
      const query = new Parse.Query('AgentUsage');
      
      if (selectedApp !== 'all') {
        const appPointer = Parse.Object.extend('App').createWithoutData(selectedApp);
        query.equalTo('app', appPointer);
      }
      
      query.include('app');
      query.descending('createdAt');
      query.limit(500); // Limit for performance
      
      const records = await query.find();
      
      const usageData = records.map((record) => {
        const app = record.get('app');
        
        return {
          id: record.id || '',
          appId: app?.id || '',
          appName: app?.get('name') || 'Unknown',
          function: record.get('function'),
          model: record.get('model'),
          systemPromptChars: record.get('systemPromptChars') || 0,
          systemPromptTokensEst: record.get('systemPromptTokensEst') || 0,
          conversationMessages: record.get('conversationMessages') || 0,
          conversationChars: record.get('conversationChars') || 0,
          conversationTokensEst: record.get('conversationTokensEst') || 0,
          imageCount: record.get('imageCount') || 0,
          imageTokensEst: record.get('imageTokensEst') || 0,
          imageTokensActual: record.get('imageTokensActual') || 0,
          toolCount: record.get('toolCount') || 0,
          toolDefinitionsChars: record.get('toolDefinitionsChars') || 0,
          toolDefinitionsTokensEst: record.get('toolDefinitionsTokensEst') || 0,
          toolResultsCount: record.get('toolResultsCount') || 0,
          toolResultsChars: record.get('toolResultsChars') || 0,
          toolResultsTokensEst: record.get('toolResultsTokensEst') || 0,
          promptTokens: record.get('promptTokens') || 0,
          completionTokens: record.get('completionTokens') || 0,
          totalTokens: record.get('totalTokens') || 0,
          cacheReadTokens: record.get('cacheReadTokens') || 0,
          cacheWriteTokens: record.get('cacheWriteTokens') || 0,
          cost: record.get('cost') || 0,
          costPrompt: record.get('costPrompt') || 0,
          costCompletion: record.get('costCompletion') || 0,
          responseToolCalls: record.get('responseToolCalls') || 0,
          responseHasText: record.get('responseHasText') || false,
          durationMs: record.get('durationMs') || 0,
          finishReason: record.get('finishReason') || '',
          createdAt: record.createdAt || new Date(),
        };
      });
      
      setUsage(usageData);
    } catch (error) {
      console.error('Failed to load usage details:', error);
      showToast('Failed to load usage data', 'error');
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const handleRefresh = async () => {
    setIsLoading(true);
    await loadSummary();
    await loadUsageDetails();
    setIsLoading(false);
  };

  const handleBack = () => {
    navigate('/settings');
  };

  const toggleRowExpand = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const formatNumber = (num: number) => num.toLocaleString();

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  const formatDate = (date: Date) => new Date(date).toLocaleString();

  const getPercentage = (part: number, total: number) => {
    if (total === 0) return 0;
    return Math.round((part / total) * 100);
  };

  // Token breakdown bar component
  const TokenBreakdownBar = ({ record }: { record: UsageRecord }) => {
    const totalEst = record.systemPromptTokensEst + record.conversationTokensEst + 
                     record.imageTokensEst + record.toolDefinitionsTokensEst + record.toolResultsTokensEst;
    
    const segments = [
      { label: 'System', value: record.systemPromptTokensEst, color: 'bg-primary' },
      { label: 'Conv', value: record.conversationTokensEst, color: 'bg-secondary' },
      { label: 'Images', value: record.imageTokensEst, color: 'bg-accent' },
      { label: 'Tools', value: record.toolDefinitionsTokensEst, color: 'bg-info' },
      { label: 'Results', value: record.toolResultsTokensEst, color: 'bg-warning' },
    ].filter(s => s.value > 0);

    return (
      <div className="flex flex-col gap-1">
        <div className="flex h-2 rounded overflow-hidden">
          {segments.map((seg, i) => (
            <div
              key={i}
              className={`${seg.color}`}
              style={{ width: `${getPercentage(seg.value, totalEst)}%` }}
              title={`${seg.label}: ${formatNumber(seg.value)} tokens (${getPercentage(seg.value, totalEst)}%)`}
            />
          ))}
        </div>
        <div className="flex gap-2 flex-wrap">
          {segments.map((seg, i) => (
            <div key={i} className="flex items-center gap-1 text-xs">
              <div className={`w-2 h-2 rounded ${seg.color}`} />
              <span className="text-base-content/70">{seg.label}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-base-200">
      {/* Header */}
      <header className="navbar bg-base-100 border-b border-base-300 px-6">
        <div className="navbar-start">
          <button onClick={handleBack} className="btn btn-ghost gap-2">
            <MdArrowBack size={20} />
            Back
          </button>
        </div>
        <div className="navbar-center">
          <span className="text-xl font-bold">Agent Usage Analytics</span>
        </div>
        <div className="navbar-end">
          <button 
            onClick={handleRefresh} 
            className="btn btn-ghost btn-square"
            disabled={isLoading}
          >
            <MdRefresh size={20} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>

      <div className="container mx-auto p-6 max-w-7xl">
        {/* Summary Cards - Row 1: Key metrics */}
        {summary && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
              <div className="card bg-base-100 shadow">
                <div className="card-body p-4">
                  <div className="text-xs text-base-content/70 font-medium">Total Requests</div>
                  <div className="text-2xl font-bold">{formatNumber(summary.totalRequests)}</div>
                  <div className="text-xs text-base-content/70">
                    {summary.chatRequests} chat + {summary.continueRequests} continue
                  </div>
                </div>
              </div>
              
              <div className="card bg-base-100 shadow">
                <div className="card-body p-4">
                  <div className="text-xs text-base-content/70 font-medium">Total Cost</div>
                  <div className="text-2xl font-bold text-warning">${summary.totalCost.toFixed(4)}</div>
                  <div className="text-xs text-base-content/70">
                    {formatNumber(summary.totalTokens)} tokens
                  </div>
                </div>
              </div>
              
              <div className="card bg-base-100 shadow">
                <div className="card-body p-4">
                  <div className="text-xs text-base-content/70 font-medium">Total Tokens</div>
                  <div className="text-2xl font-bold">{formatNumber(summary.totalTokens)}</div>
                  <div className="text-xs text-base-content/70">
                    {formatNumber(summary.totalPromptTokens)} in + {formatNumber(summary.totalCompletionTokens)} out
                  </div>
                </div>
              </div>
              
              <div className="card bg-base-100 shadow">
                <div className="card-body p-4">
                  <div className="text-xs text-base-content/70 font-medium">Cache Savings</div>
                  <div className="text-2xl font-bold text-success">${summary.totalCacheSavings.toFixed(4)}</div>
                  <div className="text-xs text-base-content/70">
                    {formatNumber(summary.totalCacheRead)} tokens from cache
                  </div>
                </div>
              </div>
              
              <div className="card bg-base-100 shadow">
                <div className="card-body p-4">
                  <div className="text-xs text-base-content/70 font-medium">Avg Duration</div>
                  <div className="text-2xl font-bold">{formatDuration(summary.avgDurationMs)}</div>
                  <div className="text-xs text-base-content/70">
                    {formatNumber(summary.totalResponseToolCalls)} tool calls made
                  </div>
                </div>
              </div>
            </div>

            {/* Row 1.5: Additional Claude metrics */}
            {(summary.totalWebSearchRequests > 0 || summary.totalCacheWrite5m > 0 || summary.totalCacheWrite1h > 0) && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="card bg-base-100 shadow">
                  <div className="card-body p-4">
                    <div className="text-xs text-base-content/70 font-medium">Web Searches</div>
                    <div className="text-2xl font-bold text-info">{formatNumber(summary.totalWebSearchRequests)}</div>
                    <div className="text-xs text-base-content/70">API web search uses</div>
                  </div>
                </div>
                <div className="card bg-base-100 shadow">
                  <div className="card-body p-4">
                    <div className="text-xs text-base-content/70 font-medium">Cache Write (5m)</div>
                    <div className="text-2xl font-bold">{formatNumber(summary.totalCacheWrite5m)}</div>
                    <div className="text-xs text-base-content/70">ephemeral 5-min tokens</div>
                  </div>
                </div>
                <div className="card bg-base-100 shadow">
                  <div className="card-body p-4">
                    <div className="text-xs text-base-content/70 font-medium">Cache Write (1h)</div>
                    <div className="text-2xl font-bold">{formatNumber(summary.totalCacheWrite1h)}</div>
                    <div className="text-xs text-base-content/70">ephemeral 1-hour tokens</div>
                  </div>
                </div>
                <div className="card bg-base-100 shadow">
                  <div className="card-body p-4">
                    <div className="text-xs text-base-content/70 font-medium">Total Cache Write</div>
                    <div className="text-2xl font-bold">{formatNumber(summary.totalCacheWrite)}</div>
                    <div className="text-xs text-base-content/70">tokens written to cache</div>
                  </div>
                </div>
              </div>
            )}

            {/* Row 2: Token breakdown */}
            <div className="card bg-base-100 shadow mb-6">
              <div className="card-body p-4">
                <div className="text-sm font-medium mb-3">
                  Input Token Breakdown
                  <span className="text-xs text-base-content/60 ml-2">(Text: Anthropic tokenizer, Images: Estimated)</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-primary" />
                    <div>
                      <div className="text-xs text-base-content/70">System Prompt</div>
                      <div className="font-mono text-sm">{formatNumber(summary.totalSystemPromptTokensEst)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-secondary" />
                    <div>
                      <div className="text-xs text-base-content/70">Conversation</div>
                      <div className="font-mono text-sm">{formatNumber(summary.totalConversationTokensEst)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-accent" />
                    <div>
                      <div className="text-xs text-base-content/70">Images</div>
                      <div className="font-mono text-sm">{formatNumber(summary.totalImageTokensEst)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-info" />
                    <div>
                      <div className="text-xs text-base-content/70">Tool Definitions</div>
                      <div className="font-mono text-sm">{formatNumber(summary.totalToolDefinitionsTokensEst)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-warning" />
                    <div>
                      <div className="text-xs text-base-content/70">Tool Results</div>
                      <div className="font-mono text-sm">{formatNumber(summary.totalToolResultsTokensEst)}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Filters */}
        <div className="card bg-base-100 shadow mb-6">
          <div className="card-body p-4">
            <div className="flex gap-4 items-center">
              <label className="text-sm font-medium">Filter by App:</label>
              <select 
                className="select select-sm select-bordered"
                value={selectedApp}
                onChange={(e) => handleAppChange(e.target.value)}
              >
                <option value="all">All Apps</option>
                {apps.map(app => (
                  <option key={app.id} value={app.id}>{app.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Usage Table */}
        <div className="card bg-base-100 shadow">
          <div className="card-body p-0">
            {isLoading || isLoadingDetails ? (
              <div className="flex justify-center items-center py-12">
                <span className="loading loading-spinner loading-lg"></span>
              </div>
            ) : usage.length === 0 ? (
              <div className="text-center py-12 text-base-content/70">
                <p>No usage data yet</p>
                <p className="text-sm mt-2">Agent requests will appear here</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th className="w-8"></th>
                      <th>Time</th>
                      <th>App</th>
                      <th>Type</th>
                      <th>Model</th>
                      <th>Input</th>
                      <th>Output</th>
                      <th>Cache</th>
                      <th>Cost</th>
                      <th>Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usage.map((record) => (
                      <>
                        <tr 
                          key={record.id} 
                          className="hover cursor-pointer"
                          onClick={() => toggleRowExpand(record.id)}
                        >
                          <td>
                            <button className="btn btn-ghost btn-xs btn-square">
                              {expandedRows.has(record.id) ? <MdExpandLess size={16} /> : <MdExpandMore size={16} />}
                            </button>
                          </td>
                          <td className="text-xs">{formatDate(record.createdAt)}</td>
                          <td className="text-xs font-medium">{record.appName}</td>
                          <td className="text-xs">
                            <span className={`badge badge-xs ${record.function === 'agentChat' ? 'badge-primary' : 'badge-secondary'}`}>
                              {record.function === 'agentChat' ? 'chat' : 'continue'}
                            </span>
                          </td>
                          <td className="text-xs">{record.model.split('/').pop()}</td>
                          <td className="text-xs font-mono">{formatNumber(record.promptTokens)}</td>
                          <td className="text-xs font-mono">{formatNumber(record.completionTokens)}</td>
                          <td className="text-xs font-mono text-success">
                            {record.cacheReadTokens > 0 ? formatNumber(record.cacheReadTokens) : '-'}
                          </td>
                          <td className="text-xs font-mono text-warning">${record.cost.toFixed(5)}</td>
                          <td className="text-xs">{formatDuration(record.durationMs)}</td>
                        </tr>
                        {expandedRows.has(record.id) && (
                          <tr key={`${record.id}-detail`} className="bg-base-200/50">
                            <td colSpan={9} className="p-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {/* Input Breakdown */}
                                <div className="space-y-2">
                                  <div className="text-xs font-semibold text-base-content/70 mb-2">Input Breakdown (Estimated)</div>
                                  <div className="flex items-center gap-2 text-xs">
                                    <MdMessage className="text-primary" size={14} />
                                    <span>System Prompt:</span>
                                    <span className="font-mono">{formatNumber(record.systemPromptTokensEst)} tokens</span>
                                    <span className="text-base-content/50">({formatNumber(record.systemPromptChars)} chars)</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-xs">
                                    <MdChat className="text-secondary" size={14} />
                                    <span>Conversation:</span>
                                    <span className="font-mono">{formatNumber(record.conversationTokensEst)} tokens</span>
                                    <span className="text-base-content/50">({record.conversationMessages} msgs)</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-xs">
                                    <MdImage className="text-accent" size={14} />
                                    <span>Images:</span>
                                    <span className="font-mono">{formatNumber(record.imageTokensEst)} tokens</span>
                                    <span className="text-base-content/50">({record.imageCount} images)</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-xs">
                                    <MdBuild className="text-info" size={14} />
                                    <span>Tool Definitions:</span>
                                    <span className="font-mono">{formatNumber(record.toolDefinitionsTokensEst)} tokens</span>
                                    <span className="text-base-content/50">({record.toolCount} tools)</span>
                                  </div>
                                  {record.toolResultsCount > 0 && (
                                    <div className="flex items-center gap-2 text-xs">
                                      <MdBuild className="text-warning" size={14} />
                                      <span>Tool Results:</span>
                                      <span className="font-mono">{formatNumber(record.toolResultsTokensEst)} tokens</span>
                                      <span className="text-base-content/50">({record.toolResultsCount} results)</span>
                                    </div>
                                  )}
                                </div>

                                {/* Visual breakdown */}
                                <div>
                                  <div className="text-xs font-semibold text-base-content/70 mb-2">Visual Breakdown</div>
                                  <TokenBreakdownBar record={record} />
                                </div>

                                {/* Response & Cache */}
                                <div className="space-y-2">
                                  <div className="text-xs font-semibold text-base-content/70 mb-2">Response & Cost</div>
                                  <div className="flex items-center gap-2 text-xs">
                                    <span>Total Cost:</span>
                                    <span className="font-mono text-warning font-semibold">${record.cost.toFixed(6)}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-xs">
                                    <span>Prompt Cost:</span>
                                    <span className="font-mono">${record.costPrompt.toFixed(6)}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-xs">
                                    <span>Completion Cost:</span>
                                    <span className="font-mono">${record.costCompletion.toFixed(6)}</span>
                                  </div>
                                  <div className="divider my-1"></div>
                                  <div className="flex items-center gap-2 text-xs">
                                    <span>Tool Calls:</span>
                                    <span className="font-mono font-semibold">{record.responseToolCalls}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-xs">
                                    <span>Has Text:</span>
                                    <span className="font-mono">{record.responseHasText ? 'Yes' : 'No'}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-xs">
                                    <span>Finish:</span>
                                    <span className="badge badge-xs">{record.finishReason}</span>
                                  </div>
                                  <div className="divider my-1"></div>
                                  <div className="flex items-center gap-2 text-xs">
                                    <span>Cache Read:</span>
                                    <span className="font-mono text-success">{formatNumber(record.cacheReadTokens)}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-xs">
                                    <span>Cache Write:</span>
                                    <span className="font-mono">{formatNumber(record.cacheWriteTokens)}</span>
                                  </div>
                                  {record.imageTokensActual > 0 && (
                                    <div className="flex items-center gap-2 text-xs">
                                      <span>Image Tokens (Actual):</span>
                                      <span className="font-mono">{formatNumber(record.imageTokensActual)}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

export default AgentUsagePage;
