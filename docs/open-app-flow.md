# Open App Flow

## 0. User Activity Diagram

```plantuml
@startuml
|User|
start
:Click on app card in apps list;

|System|
:Navigate to /apps/:appId;
:Load Dashboard page;

partition "Initialization" {
  :Fetch app details;
  :Check user permission (owner/edit/view);
  :Load app theme;
  :Fetch app config (appUrl);
  :Configure editor service;
  :Load all screens;
  :Load custom components;
  :Load data stores;
  :Load chat history;
}

if (Deployment status = "deleting"?) then (yes)
  |User|
  :Redirect to apps list;
  :Show "App is being deleted" toast;
  stop
else (no)
endif

:Set up LiveQuery subscription;
:Set up auto-save watcher;
:Mark as initialized;

|User|
:See canvas with first screen;
:See component palette;
:See structure panel;
:See properties panel;
:Start editing;

|System|
:Sync screens to editor (background);
:Watch for changes (auto-save);

stop
@enduml
```

## 1. Flowchart

```plantuml
@startuml
start

:User clicks app card;
:Navigate to /apps/:appId;
:Dashboard component mounts;

:Extract appId from URL params;

if (appId exists?) then (no)
  :Navigate to /apps;
  stop
else (yes)
endif

partition "appStore.selectApp(appId)" {
  :parseService.getApp(appId);
  :Find existing app in list for permission;
  :Set currentApp;
  :Set currentAppPermission;
  
  :themeStore.loadAppTheme();
  :Fetch app themes from Parse;
  :Apply theme to canvas;
}

partition "Get App Config" {
  :parseService.getAppConfig(appId);
  :Extract appUrl (deployed app URL);
  :componentStore.setAppUrl();
  :componentStore.configureEditorService();
  note right
    Sets appId on EditorApiService
    for proxied Cloud Function calls
  end note
}

partition "componentStore.loadScreens(appId)" {
  :parseService.getScreens(appId);
  :Map screens to internal format;
  :Try to restore last active screen;
  if (Saved active screen exists?) then (yes)
    :Set as active screen;
  else (no)
    :Set first screen as active;
  endif
}

partition "Load Additional Data" {
  :componentStore.loadCustomComponents();
  :componentStore.loadDataStores(appId);
  :parseService.getChatHistory(appId);
  :uiStore.setChatMessages();
}

if (User can edit?) then (yes)
  :componentStore.syncAllScreensToEditor();
  note right
    Background sync
    (non-blocking)
  end note
endif

:setIsInitialized(true);

partition "Set Up Watchers" {
  :Watch for app deletion (LiveQuery);
  :Set up auto-save (autorun);
  :Set up keyboard shortcuts;
}

:Render Dashboard UI;

stop
@enduml
```

## 2. Sequence Diagram

```plantuml
@startuml
skinparam sequenceMessageAlign center

actor User
participant "Frontend\n(React Router)" as Router
participant "Dashboard" as Dashboard
participant "AppStore" as AppStore
participant "ThemeStore" as ThemeStore
participant "ComponentStore" as ComponentStore
participant "UIStore" as UIStore
participant "ParseService" as ParseService
participant "Parse Server" as ParseServer
database "MongoDB" as DB
participant "LiveQuery" as LQ

User -> Router: Click app card
Router -> Dashboard: Navigate to /apps/:appId
activate Dashboard

Dashboard -> Dashboard: Extract appId from params

alt No appId
  Dashboard -> Router: Navigate to /apps
else appId exists
end

== Load App Details ==

Dashboard -> AppStore: selectApp(appId)
activate AppStore

AppStore -> ParseService: getApp(appId)
ParseService -> ParseServer: Query App
ParseServer -> DB: Find by id
DB --> ParseServer: App object
ParseServer --> ParseService: App data
ParseService --> AppStore: App data

AppStore -> AppStore: Set currentApp
AppStore -> AppStore: Set currentAppPermission (owner/edit/view)

AppStore -> ThemeStore: loadAppTheme(appId, themeId, themeMode)
activate ThemeStore
ThemeStore -> ParseService: getThemes(appId)
ParseService -> ParseServer: Query AppTheme relation
ParseServer --> ParseService: Themes array
ParseService --> ThemeStore: Themes
ThemeStore -> ThemeStore: Apply active theme
deactivate ThemeStore

deactivate AppStore

== Load App Config ==

Dashboard -> ParseService: getAppConfig(appId)
ParseService -> ParseServer: Query App config fields
ParseServer --> ParseService: Config data
ParseService --> Dashboard: { appUrl, ... }

Dashboard -> ComponentStore: setAppUrl(appUrl)
Dashboard -> ComponentStore: configureEditorService()
note right: Sets appId on EditorApiService for Cloud Function calls

== Load Screens ==

Dashboard -> ComponentStore: loadScreens(appId)
activate ComponentStore

ComponentStore -> ParseService: getScreens(appId)
ParseService -> ParseServer: Query screens relation
ParseServer -> DB: Find all screens
DB --> ParseServer: Screens array
ParseServer --> ParseService: Screens data
ParseService --> ComponentStore: Screens

ComponentStore -> ComponentStore: Map to internal format
ComponentStore -> ComponentStore: Try restore last active screen
ComponentStore -> ComponentStore: Set activeScreenId

deactivate ComponentStore

== Load Additional Data ==

par Parallel Loading
  Dashboard -> ComponentStore: loadCustomComponents()
  ComponentStore -> ParseService: getCustomComponents(appId)
  ParseService --> ComponentStore: Components
and
  Dashboard -> ComponentStore: loadDataStores(appId)
  ComponentStore -> ParseService: getDataStores(appId)
  ParseService --> ComponentStore: Data stores
and
  Dashboard -> ParseService: getChatHistory(appId)
  ParseService -> ParseServer: Query chat messages
  ParseServer --> ParseService: Messages
  ParseService --> Dashboard: Chat history
  Dashboard -> UIStore: setChatMessages(messages)
end

== Editor Sync (if canEdit) ==

alt User can edit
  Dashboard -> ComponentStore: syncAllScreensToEditor()
  note right: Background (non-blocking)
  
  ComponentStore -> ComponentStore: For each screen
  ComponentStore -> ParseServer: Cloud Function (editorBatchUpdateFiles)
  note right: Proxied through backend, editorApiKey never exposed
end

Dashboard -> Dashboard: setIsInitialized(true)

== Set Up Watchers ==

Dashboard -> LQ: Subscribe to App changes
note right
  Watch for:
  - Status changes
  - Deletion
end note

Dashboard -> Dashboard: Set up autorun (MobX)
note right
  Auto-save screens
  when changed
  (1s debounce)
end note

Dashboard -> Dashboard: Set up keyboard shortcuts

== Render UI ==

Dashboard --> User: Show Dashboard
note right
  - TopBar
  - ScreenTabs
  - ComponentPalette
  - Canvas
  - StructurePanel
  - PropertiesPanel
  - ChatPanel
end note

== Ongoing: Auto-Save ==

loop On screen change (debounced 1s)
  ComponentStore -> ParseService: updateScreen(appId, screenId, data)
  ParseService -> ParseServer: Save screen
  ParseServer -> DB: Update
end

== Ongoing: LiveQuery Updates ==

LQ --> Dashboard: App status changed
Dashboard -> Dashboard: Update UI

alt Status = "deleting"
  Dashboard -> Router: Navigate to /apps
  Dashboard --> User: Show "App is being deleted" toast
end

deactivate Dashboard

@enduml
```

## Summary

| Step | Component | Action |
|------|-----------|--------|
| 1 | Router | Navigate to `/apps/:appId` |
| 2 | Dashboard | Extract appId, start initialization |
| 3 | AppStore | Fetch app details, set permission |
| 4 | ThemeStore | Load and apply app theme |
| 5 | Dashboard | Get appUrl, configure editor service |
| 6 | ComponentStore | Load all screens |
| 7 | ComponentStore | Load custom components |
| 8 | ComponentStore | Load data stores |
| 9 | UIStore | Load chat history |
| 10 | ComponentStore | Sync to editor (background, if canEdit) |
| 11 | Dashboard | Set up LiveQuery + auto-save |
| 12 | Dashboard | Render full UI |

## Data Loaded

| Data | Source | Store |
|------|--------|-------|
| App details | `App` class | AppStore.currentApp |
| Permission level | From apps list | AppStore.currentAppPermission |
| Theme | `AppTheme` relation | ThemeStore |
| App config | `App` fields | ComponentStore (appUrl) |
| Screens | `AppScreen` relation | ComponentStore.screens |
| Custom components | `AppCustomComponent` relation | ComponentStore.customComponents |
| Data stores | `AppDataStore` relation | ComponentStore.dataStores |
| Chat history | `ChatMessage` relation | UIStore.chatMessages |

## Permission Levels

| Permission | Can View | Can Edit | Can Delete |
|------------|----------|----------|------------|
| owner | Yes | Yes | Yes |
| edit | Yes | Yes | No |
| view | Yes | No | No |

## Auto-Save Mechanism

```plantuml
@startuml
start

:User makes change to screen;
:MobX autorun detects change;

if (First run?) then (yes)
  :Skip (initial load);
  stop
else (no)
endif

if (Within 1s debounce?) then (yes)
  :Clear previous timeout;
endif

:Set 1s debounce timeout;

:After 1s, save screen;
:parseService.updateScreen(appId, screenId, data);

if (appUrl + currentAppId available?) then (yes)
  :Sync to editor via Cloud Function;
  note right
    EditorApiService calls
    Parse Cloud Functions
    (editorApiKey on server)
  end note
endif

stop
@enduml
```

## Error Handling

| Error | Behavior |
|-------|----------|
| App not found | Navigate to /apps, show error toast |
| Config load fails | Use appUrl from currentApp |
| Theme load fails | Use default theme |
| Screens load fails | Navigate to /apps, show error |
| Chat history fails | Ignore (optional feature) |
| Editor sync fails | Log error, continue |

