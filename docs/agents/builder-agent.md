# Ordo Builder Agent

AI agent for building React Native apps through natural conversation. Uses OpenRouter for multi-model support with tool calling.

## Architecture Overview

```plantuml
@startuml
actor User
participant "AIAgentPanel\n(Frontend)" as Frontend
participant "agentChat\n(Cloud Function)" as AgentChat
participant "OpenRouter\n(AI)" as AI
participant "agentContinue\n(Cloud Function)" as Continue
database "Parse Server" as DB

User -> Frontend: Send message
Frontend -> AgentChat: Call with appContext
AgentChat -> DB: Save user message
AgentChat -> AI: Send conversation + tools
AI --> AgentChat: Response (text/tool_calls)
AgentChat -> DB: Save assistant message
AgentChat --> Frontend: Return actions[]

alt Tool calls present
    Frontend -> Frontend: Execute tools locally
    Frontend -> Continue: Send toolResults + appContext
    Continue -> AI: Continue with results
    AI --> Continue: More actions or done
    Continue --> Frontend: Next actions or complete
end

Frontend --> User: Display result
@enduml
```

## Agentic Loop Flow

### 1. Initial Request (`agentChat`)
1. User sends message with current `appContext`
2. Backend validates auth, quota, permissions
3. Fetches conversation history from `ChatMessage` table
4. Appends app context to user message
5. Calls OpenRouter with system prompt + tools
6. Returns `actions[]` for frontend execution

### 2. Tool Execution (Frontend)
1. Frontend receives `actions[]` array
2. Each action has: `id`, `tool`, `params`, `description`
3. Frontend executes tools via `EditorApiService` or local stores
4. Collects `toolResults[]` with success/error for each

### 3. Continuation (`agentContinue`)
1. Frontend sends `toolResults[]` + updated `appContext`
2. Backend builds OpenAI messages with tool results
3. Calls AI to continue or complete
4. Returns more actions or final message
5. Loop continues until `shouldContinue: false`

### 4. Termination Conditions
- `finish_reason: 'end_turn'` - AI signals completion
- `actions.length === 0` - No more tool calls
- Max iterations reached (configured in `agent-config.ts`)
- User interrupts or clears session

## System Prompt Modes

### Planning Mode (Default)
- Agent explains what it will build before doing it
- Asks for confirmation: "implement", "proceed", "yes"
- Prevents unexpected changes

### Execution Mode
- Triggered by user confirmation or `[IMPLEMENT_CONFIRMED]`
- Agent executes tools to build the app
- Can auto-continue if app has a `plan` from Ordo Planner

## Tools Reference

### Compound Tools (Primary)

| Tool | Purpose |
|------|---------|
| `create_or_update_data_store` | Create/update MobX store atomically (validates + publishes) |
| `create_or_update_screen` | Create/update screen with component tree (validates store bindings) |
| `delete_screen` | Delete a screen by name |
| `delete_data_store` | Delete a data store by name |

### Read/Context Tools

| Tool | Purpose |
|------|---------|
| `get_app_context` | Get full app state: screens, stores, themes, packages, plan |
| `get_app_logs` | Get console logs from running app (limit: 100) |
| `clear_app_logs` | Clear logs before testing changes |
| `get_component_reference` | Get React Native Paper component props documentation |
| `get_expo_plugin_reference` | Get Expo SDK plugin usage documentation |

### Debugging Tools

| Tool | Purpose |
|------|---------|
| `get_dokku_logs` | Get container logs from deployed app (max: 500 lines) |
| `build_check` | Run Expo build validation without affecting production |

### Custom Component Tools

| Tool | Purpose |
|------|---------|
| `create_or_update_custom_component` | Create/update reusable React component |
| `delete_custom_component` | Delete a custom component |

### Theme Tools

| Tool | Purpose |
|------|---------|
| `create_or_update_theme` | Create/update MD3 theme (auto-applies) |
| `delete_theme` | Delete a custom theme |
| `set_theme_mode` | Switch between light/dark mode |

### Package Tools

| Tool | Purpose |
|------|---------|
| `install_package` | Install npm package in the app |
| `remove_package` | Remove npm package from the app |

### Snapshot Tools

| Tool | Purpose |
|------|---------|
| `create_snapshot` | Create backup before changes |
| `revert_to_snapshot` | Restore app to previous state |

## Tool Execution Flow

```plantuml
@startuml
start
:Agent returns action[];

while (actions remaining?) is (yes)
  :Get next action;
  :Execute via EditorApiService;
  
  if (success?) then (yes)
    :Add to toolResults (success);
  else (no)
    :Add to toolResults (error);
  endif
endwhile (no)

:Call agentContinue with results;

if (shouldContinue?) then (yes)
  :Process new actions;
else (no)
  :Display final message;
endif

stop
@enduml
```

## Cloud Functions

| Function | Purpose |
|----------|---------|
| `agentChat` | Initial chat - sends message, returns actions |
| `agentContinue` | Continue after tool execution |
| `agentGetSession` | Load chat history for an app |
| `agentClearSession` | Clear all chat messages |
| `agentGetAppLogs` | Get app console logs |
| `agentGetDokkuLogs` | Get Dokku container logs |
| `agentBuildCheck` | Run build validation |
| `getAvailableModels` | List available AI models |
| `setPreferredModel` | Set user's preferred model |
| `getAgentConfig` | Get agent configuration |
| `saveChatMessage` | Persist chat message |
| `getChatMessages` | Fetch chat history |
| `updateChatMessage` | Update message (tool status) |
| `clearChatMessages` | Delete all messages for app |
| `getComponentReference` | Get component documentation |
| `getExpoPluginReference` | Get Expo plugin documentation |

## Configuration

Located in `backend/src/config/agent-config.ts`:

```typescript
{
  maxIterations: 10,           // Max tool loops before stopping
  repetitiveLoopThreshold: 10, // Max same-tool calls to detect loops
  maxTokens: 16384,            // Max response tokens
  reasoningEffort: 'low',      // For models with reasoning (high/medium/low/minimal/none)
  apiTimeoutMs: 120000,        // 2 minute timeout
  logToolCalls: true,          // Log tool execution
  logConversationHistory: true // Log conversation sent to model
}
```

## Data Models

### ChatMessage (Parse Class)
```typescript
{
  app: Pointer<App>,      // App this message belongs to
  role: 'user' | 'assistant',
  content: string,
  type: 'text' | 'tool_call',
  toolCalls: ToolCall[],  // OpenAI tool call format
  actions: Action[],      // Simplified format for frontend
  plan: object,           // Ordo Planner data if present
}
```

### Action (Frontend Format)
```typescript
{
  id: string,          // Unique tool call ID
  tool: string,        // Tool name (e.g., 'create_or_update_screen')
  params: object,      // Tool parameters
  description: string, // Human-readable description
}
```

### ToolResult (Continuation Format)
```typescript
{
  id: string,      // Matches action.id
  success: boolean,
  result?: any,    // Success data
  error?: string,  // Error message if failed
}
```

## Key Implementation Details

### App Context Injection
User messages are enriched with current app state:
- Active screen with full component tree
- Data store names and published code (truncated)
- Available themes
- Installed packages
- App plan (if created from Ordo Planner)

### Store Creation Order
**Critical**: Data stores must be created BEFORE screens that reference them. The `create_or_update_screen` tool validates that all bound stores exist.

### Component Tree Structure
```typescript
{
  type: string,      // 'View', 'Card', 'Button', etc.
  props: object,     // Component props
  style: object,     // React Native styles
  events: object,    // Event handlers as code strings
  children: array,   // Nested components
}
```

### Event Handler Format
```typescript
// Value bindings use curly braces
"value": "{TodoStore.newTitle}"

// Event handlers are code strings
"onPress": "() => TodoStore.addTodo()"
"onChangeText": "(text) => TodoStore.setTitle(text)"
```

### Repeat Component (Lists)
```typescript
{
  type: 'Repeat',
  props: {
    arrayPath: '{TodoStore.todos}',  // REQUIRED
    itemName: 'item',                // Variable name
    keyPath: 'item.id'               // Unique key field
  },
  children: [/* components rendered for each item */]
}
```

## Restrictions

The agent CANNOT:
- Publish/deploy the app (guide user to Development menu)
- Upload images (guide user to Assets tab)
- Access external APIs directly
- Modify Parse Server schema

## Error Handling

### Quota Exceeded
- Checks `textGenerationsUsed` vs `textGenerationLimit`
- Returns error if exceeded
- Resets monthly based on `usageResetDate`

### Tool Failures
- Errors are passed back to AI in `agentContinue`
- AI can attempt fixes or report the issue

### Build Errors
- Use `build_check` to validate after changes
- Errors returned with file/line information

---

# Analysis & Improvement Recommendations

## Critical Issues

### 1. Race Conditions

#### Tool Queue Mutation During Iteration
**Location**: `AIAgentPanel.tsx` - `processNextTool()`

```typescript
// PROBLEM: Filtering messages while async operations modify them
const queuedTools = agentStore.messages.filter(
  m => m.type === 'tool_call' && m.tool?.status === 'queued'
);
```

**Impact**: If multiple async operations complete rapidly, the queue state may be inconsistent.

**Recommendation**:
```typescript
// Use a separate queue array in AgentStore, not derived from messages
class AgentStore {
  toolQueue: AgentAction[] = [];
  
  dequeueNextTool(): AgentAction | null {
    return this.toolQueue.shift() || null;
  }
}
```

#### Conversation History Race
**Location**: `AIAgentPanel.tsx` - `getConversationHistory()`

**Problem**: History is computed from `agentStore.messages` which mutates during tool execution. The AI may receive stale or partial conversation.

**Recommendation**: Snapshot conversation at the start of each agentic loop iteration:
```typescript
// Store immutable snapshot when starting execution
agentStore.snapshotConversation();
// Use snapshot throughout the iteration
const history = agentStore.getConversationSnapshot();
```

#### Concurrent Screen Operations
**Location**: `AIAgentPanel.tsx` - `create_or_update_screen` tool

```typescript
// These run sequentially but nothing prevents concurrent calls
await componentStore.createScreen(params.name, params.route);
componentStore.setActiveScreen(screen.id);
```

**Recommendation**: Add operation locking:
```typescript
class ComponentStore {
  private operationLock: Promise<void> = Promise.resolve();
  
  async withLock<T>(fn: () => Promise<T>): Promise<T> {
    const release = this.operationLock;
    let resolve: () => void;
    this.operationLock = new Promise(r => resolve = r);
    await release;
    try {
      return await fn();
    } finally {
      resolve!();
    }
  }
}
```

### 2. Context Management Issues

#### Unbounded Context Size
**Location**: `ordo-builder.ts` - context injection

**Problem**: Full component trees and store code can exceed token limits for large apps.

```typescript
// Store code truncated to 1500 chars - may cut mid-function
code: d.publishedCode ? d.publishedCode.substring(0, 1500) + '...' : '(not published)'
```

**Recommendation**: Implement smart truncation:
```typescript
function truncateCode(code: string, maxChars: number): string {
  if (code.length <= maxChars) return code;
  
  // Find natural break points (end of function, class, etc.)
  const breakPoints = [...code.matchAll(/\n\s*\}/g)].map(m => m.index!);
  const validBreak = breakPoints.filter(i => i < maxChars).pop();
  
  return validBreak 
    ? code.substring(0, validBreak + 2) + '\n// ... truncated'
    : code.substring(0, maxChars) + '... (truncated)';
}
```

#### Stale Context During Execution
**Problem**: Context fetched at start becomes stale as tools modify the app.

**Recommendation**: Refresh context between tool executions or use delta updates:
```typescript
// After each tool execution
const deltaContext = computeContextDelta(previousContext, currentContext);
// Send only changes to AI
```

#### No Context Caching
**Problem**: `getAppContext()` recomputes everything on each call.

**Recommendation**: Implement memoization with invalidation:
```typescript
class AppContextCache {
  private cache: AppContext | null = null;
  private version: number = 0;
  
  invalidate() { this.version++; }
  
  get(compute: () => AppContext): AppContext {
    if (!this.cache || this.isDirty) {
      this.cache = compute();
    }
    return this.cache;
  }
}
```

### 3. Flow Issues

#### No Parallel Tool Execution
**Location**: `AIAgentPanel.tsx` - `processNextTool()`

**Problem**: Tools execute sequentially even when independent (e.g., creating 3 unrelated stores).

**Recommendation**: Add dependency analysis:
```typescript
function canParallelize(actions: AgentAction[]): AgentAction[][] {
  // Group independent actions
  const groups: AgentAction[][] = [];
  const storeCreations = actions.filter(a => a.tool === 'create_or_update_data_store');
  const screenCreations = actions.filter(a => a.tool === 'create_or_update_screen');
  
  // Stores can run in parallel
  if (storeCreations.length > 1) groups.push(storeCreations);
  // Screens depend on stores, run after
  if (screenCreations.length > 0) groups.push(screenCreations);
  
  return groups;
}
```

#### No Transactional Rollback
**Problem**: If tool 3 of 5 fails, tools 1-2 persist. Partial state.

**Recommendation**: Implement snapshot-based rollback:
```typescript
async function executeWithRollback(actions: AgentAction[]) {
  // Create snapshot before batch
  const snapshotId = await parseService.createSnapshot(appId, 'Auto: before agent changes');
  
  try {
    for (const action of actions) {
      await executeAction(action);
    }
  } catch (error) {
    // Offer rollback option
    if (await confirmRollback()) {
      await parseService.restoreSnapshot(snapshotId);
    }
    throw error;
  }
}
```

#### Infinite Loop Detection Gap
**Location**: Backend has `repetitiveLoopThreshold`, frontend has different default.

```typescript
// Backend: agent-config.ts
repetitiveLoopThreshold: 10

// Frontend: AIAgentPanel.tsx
const defaultAgentConfig = {
  repetitiveLoopThreshold: 3, // DIFFERENT!
}
```

**Recommendation**: Single source of truth - always fetch from backend:
```typescript
// Remove frontend defaults, require backend config
const config = await parseService.getAgentConfig();
if (!config) throw new Error('Failed to load agent config');
```

#### Inconsistent Cancellation Checks
**Problem**: `checkCancelled()` called in some places, not others.

**Recommendation**: Wrap all async operations:
```typescript
async function cancellableOperation<T>(
  operation: () => Promise<T>,
  checkCancelled: () => void
): Promise<T> {
  checkCancelled();
  const result = await operation();
  checkCancelled();
  return result;
}
```

### 4. Error Handling Issues

#### Silent Failures
**Location**: Multiple catch blocks

```typescript
} catch (error) {
  console.error('Continue error:', error);
  // No user notification, no recovery
  agentStore.setPhase('done');
}
```

**Recommendation**: Consistent error handling:
```typescript
function handleAgentError(error: Error, context: string) {
  console.error(`[Agent] ${context}:`, error);
  showToast(`${context}: ${error.message}`, 'error');
  agentStore.setError(error.message);
  agentStore.setPhase('error');
}
```

#### No Retry Logic
**Problem**: Network failures during tool execution are not retried.

**Recommendation**: Add retry with exponential backoff:
```typescript
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await sleep(baseDelay * Math.pow(2, i));
    }
  }
  throw new Error('Unreachable');
}
```

#### Error Recovery Loop Risk
**Problem**: If AI keeps suggesting same broken fix, infinite retry loop.

**Recommendation**: Track failed attempts:
```typescript
class FailedAttemptTracker {
  private attempts: Map<string, number> = new Map();
  
  recordFailure(toolName: string, errorHash: string) {
    const key = `${toolName}:${errorHash}`;
    this.attempts.set(key, (this.attempts.get(key) || 0) + 1);
  }
  
  shouldAbort(toolName: string, errorHash: string): boolean {
    return (this.attempts.get(`${toolName}:${errorHash}`) || 0) >= 3;
  }
}
```

### 5. Performance Issues

#### Full Conversation History
**Location**: `ordo-builder.ts` - `agentChat`

```typescript
chatQuery.limit(1000); // Sends ALL messages to AI
```

**Problem**: Token waste, slower responses, higher costs.

**Recommendation**: Implement sliding window with summarization:
```typescript
function prepareConversation(messages: ChatMessage[], maxTokens: number) {
  const recent = messages.slice(-20); // Keep last 20
  const older = messages.slice(0, -20);
  
  if (older.length > 0) {
    const summary = await summarizeMessages(older);
    return [{ role: 'system', content: `Previous context: ${summary}` }, ...recent];
  }
  return recent;
}
```

#### Redundant Context Fetches
**Problem**: `getAppContext()` called multiple times per iteration.

**Recommendation**: Cache per-iteration:
```typescript
let cachedContext: AppContext | null = null;

function getAppContextCached() {
  if (!cachedContext) {
    cachedContext = getAppContext();
  }
  return cachedContext;
}

function invalidateContextCache() {
  cachedContext = null;
}
```

### 6. Security Concerns

#### Unvalidated Code Execution
**Problem**: Agent-generated TypeScript is published without sandboxing.

**Recommendation**: Add security scanning:
```typescript
function validateGeneratedCode(code: string): ValidationResult {
  const forbidden = [
    /eval\s*\(/,
    /Function\s*\(/,
    /require\s*\(['"]/,
    /import\s+.*from\s+['"](?!react|mobx|parse)/,
    /process\.env/,
    /child_process/,
  ];
  
  for (const pattern of forbidden) {
    if (pattern.test(code)) {
      return { valid: false, reason: `Forbidden pattern: ${pattern}` };
    }
  }
  return { valid: true };
}
```

#### No Rate Limiting Beyond Quota
**Problem**: User can make rapid requests up to quota limit.

**Recommendation**: Add request throttling:
```typescript
const rateLimiter = new Map<string, number[]>();

function checkRateLimit(userId: string, windowMs: number = 60000, maxRequests: number = 20) {
  const now = Date.now();
  const timestamps = rateLimiter.get(userId) || [];
  const recent = timestamps.filter(t => now - t < windowMs);
  
  if (recent.length >= maxRequests) {
    throw new Error('Rate limit exceeded. Please wait before sending more messages.');
  }
  
  recent.push(now);
  rateLimiter.set(userId, recent);
}
```

## Improvement Roadmap

```plantuml
@startuml
|Phase 1: Critical|
:Fix race conditions;
:Add operation locking;
:Consistent error handling;

|Phase 2: Reliability|
:Implement retry logic;
:Add transactional rollback;
:Fix infinite loop detection;

|Phase 3: Performance|
:Context caching;
:Conversation summarization;
:Parallel tool execution;

|Phase 4: Security|
:Code validation;
:Rate limiting;
:Input sanitization;
@enduml
```

## Recommended Flow Improvements

### Current Flow (Sequential)
```plantuml
@startuml
User -> Agent: Request
Agent -> Tool1: Execute
Tool1 --> Agent: Result
Agent -> Tool2: Execute
Tool2 --> Agent: Result
Agent -> Tool3: Execute
Tool3 --> Agent: Result
Agent --> User: Complete
@enduml
```

### Proposed Flow (Parallel + Batched)
```plantuml
@startuml
User -> Agent: Request
Agent -> Snapshot: Create backup

group Parallel Execution
  Agent -> Tool1: Execute
  Agent -> Tool2: Execute
  Agent -> Tool3: Execute
end

alt All Success
  Agent --> User: Complete
else Any Failure
  Agent -> Snapshot: Rollback
  Agent --> User: Error + Recovery
end
@enduml
```

## Testing Recommendations

### Unit Tests Needed
1. `getConversationHistory()` - race condition simulation
2. `processNextTool()` - concurrent execution
3. `validateActionBeforeExecution()` - edge cases
4. Context truncation - large apps

### Integration Tests Needed
1. Full agentic loop with 10+ tools
2. Error recovery scenarios
3. User cancellation mid-execution
4. Rate limiting behavior

### Load Tests Needed
1. Multiple users executing agents simultaneously
2. Large conversation histories (1000+ messages)
3. Large app contexts (50+ screens, 20+ stores)
