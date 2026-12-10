# Agent Flow

## Overview

The Ordox AI Agent helps users build React Native apps through natural conversation. It uses compound tools to create data stores and screens atomically, reducing back-and-forth iterations.

## Architecture

```plantuml
@startuml
actor User
participant "AIAgentPanel\n(Frontend)" as Frontend
participant "agentChat\n(Backend)" as Backend
participant "OpenRouter\n(LLM)" as LLM
database "MongoDB" as DB

User -> Frontend: "Create a todo app"
Frontend -> Backend: agentChat(message, appContext)
Backend -> LLM: System prompt + user message
LLM --> Backend: Plan response (no tools)
Backend --> Frontend: { message: "I'll create...", actions: null }
Frontend --> User: Shows plan

User -> Frontend: "Implement"
Frontend -> Backend: agentChat("[IMPLEMENT_CONFIRMED]", appContext)
Backend -> LLM: Execute plan
LLM --> Backend: Tool calls
Backend --> Frontend: { actions: [...] }

Frontend -> Frontend: executeAction(create_or_update_data_store)
Frontend -> DB: Create/update store
Frontend -> Frontend: executeAction(create_or_update_screen)
Frontend -> DB: Create/update screen

Frontend -> Backend: agentContinue(results, appLogs)
Backend -> LLM: Check if more work needed
LLM --> Backend: Done or more actions
Backend --> Frontend: { message: "Done!", actions: null }
@enduml
```

## Modes

### Planning Mode (Default)
When user asks to build something new:
1. Agent does NOT call any tools
2. Responds with a clear plan
3. Asks for confirmation

### Execution Mode
Triggered when:
- User says "implement", "proceed", "yes"
- Message contains `[IMPLEMENT_CONFIRMED]`

## Compound Tools

### create_or_update_data_store
Handles the complete data store lifecycle atomically:

```plantuml
@startuml
start
:Receive name, description, code;
if (Store with name exists?) then (yes)
  :Find existing store;
else (no)
  :Create new store;
endif
:Update store code;
:Validate TypeScript;
if (Validation passes?) then (yes)
  :Publish store;
  :Return success;
else (no)
  :Return validation error;
  stop
endif
stop
@enduml
```

**Parameters:**
- `name` (required): PascalCase store name (e.g., "TodoStore")
- `description`: What the store manages
- `code` (required): Complete MobX store TypeScript code

### create_or_update_screen
Handles the complete screen setup atomically:

```plantuml
@startuml
start
:Receive name, route, componentTree, stores, lifecycle;
if (Screen with name exists?) then (yes)
  :Find existing screen;
else (no)
  :Create new screen;
endif
:Set as active screen;
:Update route;
if (stores provided?) then (yes)
  :Validate all stores exist and are published;
  if (All stores valid?) then (yes)
    :Bind stores to screen;
  else (no)
    :Return error - stores not found;
    stop
  endif
endif
:Set component tree;
if (rootViewStyle provided?) then (yes)
  :Update root view style;
endif
if (lifecycle provided?) then (yes)
  :Bind lifecycle events;
endif
:Return success;
stop
@enduml
```

**Parameters:**
- `name` (required): Screen name (e.g., "Home")
- `route` (required): Route path (e.g., "/home")
- `componentTree` (required): Full component tree array
- `stores`: Array of store names to bind
- `rootViewStyle`: Style for root View
- `lifecycle`: { onMount, onUnmount, onFocus, onBlur }

## Execution Flow

```plantuml
@startuml
|User|
start
:Ask to build feature;

|Agent|
:Analyze request;
:Create plan;
:Ask for confirmation;

|User|
:Confirm ("Implement");

|Agent|
fork
  :get_app_context;
  note right: Understand current state
fork again
  :get_component_reference;
  note right: Get props for planned components
end fork

:Create data stores first;
repeat
  :create_or_update_data_store;
  if (Success?) then (no)
    :Report error to user;
    stop
  endif
repeat while (More stores?) is (yes)

:Create screens;
repeat
  :create_or_update_screen;
  if (Success?) then (no)
    :Report error to user;
    stop
  endif
repeat while (More screens?) is (yes)

:Check get_app_logs;
if (Runtime errors?) then (yes)
  :Diagnose and fix;
else (no)
  :Report success;
endif

stop
@enduml
```

## Error Handling

### Store Errors
- **Validation fails**: Returns TypeScript errors to agent
- **Publish fails**: Returns error message, agent can fix code

### Screen Errors
- **Store not found**: Returns which stores are missing
- **Component tree invalid**: Returns structure error

### Runtime Errors
- Agent can call `get_app_logs` to check console output
- App logs are automatically included in `agentContinue` context

## Available Tools

| Tool | Purpose |
|------|---------|
| `create_or_update_data_store` | Create/update MobX store atomically |
| `create_or_update_screen` | Create/update screen with components |
| `create_or_update_custom_component` | Create/update custom React component atomically |
| `delete_data_store` | Delete store by name |
| `delete_screen` | Delete screen by name |
| `delete_custom_component` | Delete custom component by name |
| `get_app_context` | Get current app state |
| `get_app_logs` | Get runtime console logs |
| `get_component_reference` | Get component prop documentation |
| `create_theme` | Create Material Design 3 theme |
| `update_theme` | Update theme colors |
| `delete_theme` | Delete theme |
| `set_theme` | Apply theme to app |
| `set_theme_mode` | Switch light/dark mode |
| `install_package` | Install npm package |
| `remove_package` | Remove npm package |
| `create_snapshot` | Save app state snapshot |
| `revert_to_snapshot` | Restore from snapshot |

## Key Principles

1. **Stores before screens**: Always create data stores before screens that use them
2. **Names as identifiers**: Screen names and store names are unique identifiers
3. **Atomic operations**: Compound tools handle multiple steps in one call
4. **Error feedback**: All errors include actionable messages for the agent
5. **Context awareness**: Agent always calls `get_app_context` first to understand current state
