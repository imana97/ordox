# Agent UI Design

## Overview

This document describes the user-facing agent interaction flow with tool approval and execution logging.

## User Flow

```plantuml
@startuml
start

:User sends request;

:Agent shows "Thinking...";
:Agent proposes plan;

while (User satisfied?) is (no)
  :User requests changes;
  :Agent revises plan;
endwhile (yes)

:User clicks "Implement";

repeat
  :Get next tool call;
  
  if (Read tool?) then (yes)
    :Auto-execute tool;
    :Show expandable result;
  else (no)
    :Show Allow/Deny to user;
    
    if (User allows?) then (yes)
      :Execute tool;
      :Show result;
    else (no)
      :Send denial to agent;
      :Agent replans;
      :Back to plan review;
      stop
    endif
  endif
  
repeat while (More tools?) is (yes)

:Show completion message;
stop
@enduml
```

## Message Types

All messages stored in conversation history (database):

| Type | Role | Content |
|------|------|---------|
| `user` | user | User's text message |
| `assistant` | assistant | Agent's text response or plan |
| `tool_call` | assistant | Tool the agent wants to execute |
| `tool_result` | system | Result of executed tool |
| `tool_denied` | user | User denied a tool call |

## Data Model

### ChatMessage (Frontend Type)

```typescript
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: Date;
  
  // Message type
  type: 'text' | 'tool_call' | 'tool_denied';
  
  // Tool info (for tool_call and tool_denied types)
  tool?: {
    name: string;
    params: Record<string, any>;
    status: 'pending' | 'approved' | 'denied' | 'executed' | 'failed';
    result?: any;
    error?: string;
  };
}
```

## UI Components

### 1. Chat Message List

Shows all messages including tool calls:

```
+------------------------------------------+
| [User] Create a todo app with auth       |
+------------------------------------------+
| [Agent] I'll create:                     |
| - AuthStore for authentication           |
| - TodoStore for managing todos           |
| - Login screen                           |
| - Home screen with todo list             |
|                                          |
| [Implement]                              |
+------------------------------------------+
| [Tool] get_app_context          [v]      |  <- Expandable, auto-executed
+------------------------------------------+
| [Tool] get_component_reference  [v]      |  <- Expandable, auto-executed
+------------------------------------------+
| [Tool] create_or_update_data_store       |
| Name: AuthStore                          |
| [Allow] [Deny]                           |  <- Pending approval
+------------------------------------------+
```

### 2. Tool Call Card

**Read Tools (Auto-execute):**
```
+------------------------------------------+
| > get_app_context                   [ok] |
+------------------------------------------+
```

Expanded:
```
+------------------------------------------+
| v get_app_context                        |
|   Screens: Home, Login                   |
|   Data Stores: AuthStore (published)     |
|   Themes: Default                        |
+------------------------------------------+
```

**Modification Tools (Require Approval):**
```
+------------------------------------------+
| create_or_update_data_store              |
| ---------------------------------------- |
| Name: TodoStore                          |
| Code: class TodoStore { ... }            |
|                                          |
| [Allow]  [Deny]                          |
+------------------------------------------+
```

After execution:
```
+------------------------------------------+
| create_or_update_data_store         [ok] |
| ---------------------------------------- |
| Name: TodoStore                          |
| Result: Published successfully           |
+------------------------------------------+
```

### 3. Tool Status Indicators

| Status | Display |
|--------|---------|
| pending | Yellow dot, "Allow/Deny" buttons |
| approved | Blue dot, "Executing..." |
| executed | Green checkmark |
| failed | Red X with error message |
| denied | Gray X, "Denied by user" |

### 4. Agent Status Bar

Always visible at bottom of chat, above input:

```
+------------------------------------------+
| [Status Bar]                             |
| "Thinking..."              [Stop]        |  <- When processing
| "Implementing... (2/5)"    [Stop]        |  <- During execution
| "Waiting for approval"                   |  <- Awaiting Allow/Deny
| "Done"                                   |  <- Completed
| [Ready]                                  |  <- Idle, ready for input
+------------------------------------------+
| [Input field]              [Send]        |
+------------------------------------------+
```

**Agent States:**

| State | Status Text | Stop Button | Input Enabled |
|-------|-------------|-------------|---------------|
| idle | (none) | No | Yes |
| thinking | "Thinking..." | Yes | No |
| planning | "Planning..." | Yes | No |
| implementing | "Implementing... (X/Y)" | Yes | No |
| awaiting_approval | "Waiting for approval" | Yes | No |
| done | "Done" (fades after 3s) | No | Yes |
| error | "Error: ..." | No | Yes |
| stopped | "Stopped by user" | No | Yes |

### 5. Stop Button Behavior

When user clicks "Stop":
1. Cancel current operation
2. Show "Stopped by user" message in chat
3. Return to idle state
4. User can continue conversation or start fresh

## Tool Classification

**Read Tools (Auto-execute):**
- `get_app_context`
- `get_component_reference`
- `get_app_logs`

**Modification Tools (Require Approval):**
- `create_or_update_data_store`
- `create_or_update_screen`
- `create_or_update_custom_component`
- `delete_data_store`
- `delete_screen`
- `delete_custom_component`
- `create_theme`
- `update_theme`
- `delete_theme`
- `set_theme`
- `set_theme_mode`
- `install_package`
- `remove_package`
- `create_snapshot`
- `revert_to_snapshot`

## State Management (AgentStore)

```typescript
type AgentPhase = 
  | 'idle'
  | 'thinking'
  | 'planning'
  | 'implementing'
  | 'awaiting_approval'
  | 'done'
  | 'error'
  | 'stopped';

interface AgentStore {
  // State
  messages: ChatMessage[];
  phase: AgentPhase;
  pendingToolCall: ChatMessage | null;
  
  // Progress tracking
  currentActionIndex: number;
  totalActions: number;
  
  // Cancellation
  abortController: AbortController | null;
  
  // Actions
  addToolCall(tool: string, params: any): void;
  approveToolCall(messageId: string): void;
  denyToolCall(messageId: string): void;
  updateToolResult(messageId: string, result: any): void;
  
  // Control
  stop(): void;  // Cancel current operation
  reset(): void; // Clear state for new conversation
}
```

## Execution Flow

```plantuml
@startuml
participant "AIAgentPanel" as UI
participant "AgentStore" as Store
participant "Backend" as API
database "MongoDB" as DB

UI -> API: agentChat(message)
API --> UI: { actions: [...] }

loop For each action
  UI -> Store: addToolCall(action)
  Store -> DB: Save message (pending)
  
  alt Read Tool
    UI -> UI: Auto-execute
    UI -> Store: updateToolResult()
    Store -> DB: Update message (executed)
  else Modification Tool
    UI -> UI: Show Allow/Deny
    
    alt User Allows
      UI -> Store: approveToolCall()
      UI -> UI: Execute tool
      UI -> Store: updateToolResult()
      Store -> DB: Update message (executed)
    else User Denies
      UI -> Store: denyToolCall()
      Store -> DB: Update message (denied)
      UI -> API: agentContinue(denial)
      API --> UI: New plan
      UI -> UI: Back to planning
    end
  end
end
@enduml
```

## Backend Changes

### Save Messages to Database

Currently messages are only in frontend state. Need to:

1. Create `ChatMessage` Parse class
2. Save each message to App's messages relation
3. Load messages when opening app

### ChatMessage Schema (Parse)

**Existing fields:**
- `app` (Pointer) - App reference
- `role` (String) - user, assistant, system
- `content` (String) - message text
- `toolCalls` (Array) - raw LLM tool calls (keep for backend)
- `plan` (Object) - plan data (keep for backend)
- `actions` (Array) - action list (keep for backend)

**New fields to add:**
```javascript
{
  type: { type: 'String', defaultValue: 'text' },  // text, tool_call, tool_denied
  tool: { type: 'Object' }  // { name, params, status, result, error }
}
```

**Message patterns:**

| Type | Role | Content | Tool |
|------|------|---------|------|
| User message | user | "Create a todo app" | - |
| Agent plan | assistant | "I'll create..." | - |
| Tool call | assistant | - | { name, params, status: 'pending' } |
| Tool executed | assistant | - | { name, params, status: 'executed', result } |
| Tool failed | assistant | - | { name, params, status: 'failed', error } |
| Tool denied | user | "Denied" | { name, params, status: 'denied' } |

## Implementation Steps

1. **Update ChatMessage Schema**
   - Add `type` and `tool` fields to parseServerSchema.json
   - ChatMessage already has relation to App

2. **Create Backend Endpoints**
   - `saveChatMessage` - Save message to database
   - `getChatMessages` - Load messages for app (last 100)
   - `updateChatMessage` - Update tool.status/result/error

3. **Update AgentStore**
   - Add `pendingToolCall` state
   - Add `phase` states (thinking, implementing, awaiting_approval, etc.)
   - Add `currentActionIndex` / `totalActions` for progress
   - Add `abortController` for cancellation
   - Add `stop()` method
   - Add message persistence methods (save, load, update)

4. **Update AIAgentPanel**
   - Add status bar with current state
   - Add Stop button
   - Render tool calls as cards
   - Add Allow/Deny buttons for modification tools
   - Auto-execute and show expandable for read tools
   - Handle denial -> replan flow
   - Load messages on mount

5. **Create UI Components**
   - `AgentStatusBar` - Shows current state + Stop button
   - `ToolCallCard` - Display tool call with status
   - `ToolResultSection` - Expandable result display

## Design Decisions

1. **Read tools display**: Show each separately as expandable sections
2. **Message history**: Load last 100 messages on mount
3. **Tool results**: Summarized with "Show details" toggle for full JSON
4. **Clear chat**: Existing clear button clears context and starts fresh
5. **Tool call content**: Human-readable summary (e.g., "Creating TodoStore...")
6. **Failed tool retry**: Show "Retry" button on failed tools
