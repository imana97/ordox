# App Deletion Flow

## 0. User Activity Diagram

```plantuml
@startuml
|User|
start
:Click "Delete App" button;
:Confirm deletion in modal;

|System|
:Validate ownership;

if (User is owner?) then (yes)
  :Set status = "deleting";
  :Return immediately to user;
  
  |User|
  :See "Deleting..." status in apps list;
  :Can navigate away (async deletion);
  
  |System|
  :Start deletion job (async);
  
  partition "Cloud Job (background)" {
    :Delete Dokku app;
    :Delete all roles;
    :Delete all permissions;
    :Delete all screens;
    :Delete all assets;
    :Delete all themes;
    :Delete all data stores;
    :Delete all chat messages;
    :Delete all histories;
    :Delete all logs;
    :Delete all custom components;
    :Delete app from MongoDB;
  }
  
  |User|
  :App disappears from list (via LiveQuery);
else (no)
  |User|
  :View "Permission denied" error;
endif

stop
@enduml
```

## 1. Flowchart

```plantuml
@startuml
start

:User clicks "Delete App";
:User confirms in modal;

:Frontend: Call parseService.deleteApp(appId);
:ParseService: Call Cloud Function "requestAppDeletion";

partition "Cloud Function: requestAppDeletion" {
  if (User logged in?) then (no)
    :Throw OPERATION_FORBIDDEN;
    stop
  else (yes)
  endif
  
  :Get app by appId;
  :Get app.owner;
  
  if (User is owner?) then (no)
    :Throw OPERATION_FORBIDDEN;
    stop
  else (yes)
  endif
  
  if (Status already "deleting"?) then (yes)
    :Throw "Already being deleted";
    stop
  else (no)
  endif
  
  :Set deploymentStatus = "deleting";
  :Save app (triggers LiveQuery);
  
  :Start Cloud Job "deleteApp";
  :Return { success: true, status: "deleting" };
}

:Frontend: Receives success response;
:Frontend: LiveQuery notifies of status change;
:User sees "Deleting..." in apps list;

partition "Cloud Job: deleteApp (async)" #LightBlue {
  :message("Starting app deletion...");
  :Get app from MongoDB;
  
  group Step 1: Delete Dokku
    :message("Step 1/3: Deleting Dokku app...");
    :DokkuService.rollbackApp(subdomain):
    - Stop app
    - Disable Let's Encrypt
    - Unmount volumes
    - Unlink MongoDB
    - Destroy MongoDB service
    - Destroy Dokku app
    - Delete storage directories;
  end group
  
  group Step 2: Delete MongoDB Objects
    :message("Step 2/3: Cleaning up database...");
    :Delete Role "w-app-<appId>";
    :Delete Role "r-app-<appId>";
    :Delete all permissions;
    :Delete all screens;
    :Delete all assets;
    :Delete all themes;
    :Delete all data stores;
    :Delete all chat messages;
    :Delete all histories;
    :Delete all logs;
    :Delete all custom components;
  end group
  
  group Step 3: Delete App
    :message("Step 3/3: Deleting app record...");
    :app.destroy({ useMasterKey: true });
  end group
  
  :message("Deletion complete!");
}

:LiveQuery notifies frontend: App deleted;
:Frontend: Remove app from list;

stop
@enduml
```

## 2. Sequence Diagram

```plantuml
@startuml
skinparam sequenceMessageAlign center

actor User
participant "Frontend\n(React)" as Frontend
participant "ParseService" as ParseService
participant "Parse Server" as ParseServer
database "MongoDB" as DB
participant "Cloud Function\nrequestAppDeletion" as CF
participant "Cloud Job\ndeleteApp" as Job
participant "DokkuService" as Dokku
participant "LiveQuery" as LQ

User -> Frontend: Click "Delete App"
Frontend -> Frontend: Show confirmation modal
User -> Frontend: Confirm deletion

Frontend -> ParseService: deleteApp(appId)
ParseService -> ParseServer: Parse.Cloud.run("requestAppDeletion", { appId })

ParseServer -> CF: Execute Cloud Function

activate CF
CF -> CF: Validate user is logged in
CF -> DB: Get App by appId
DB --> CF: App object
CF -> CF: Check user.id === owner.id

alt User is NOT owner
  CF --> ParseServer: Throw OPERATION_FORBIDDEN
  ParseServer --> ParseService: Error
  ParseService --> Frontend: Error
  Frontend --> User: Show "Permission denied"
else User is owner
  CF -> CF: Check current status
  
  alt Already deleting
    CF --> ParseServer: Throw "Already being deleted"
  else Not deleting
    CF -> DB: Set deploymentStatus = "deleting"
    DB --> CF: Saved
    CF -> LQ: Trigger update event
    
    CF -> Job: Parse.Cloud.startJob("deleteApp", { appId })
    note right: Fire-and-forget\n(async job)
    
    CF --> ParseServer: { success: true, status: "deleting" }
  end
end
deactivate CF

ParseServer --> ParseService: Success response
ParseService --> Frontend: { success: true }

LQ --> Frontend: App updated (status: "deleting")
Frontend --> User: Show "Deleting..." in apps list

== Async Deletion (Cloud Job) ==

activate Job
Job -> Job: message("Starting app deletion...")
Job -> DB: Get App by appId
DB --> Job: App object

group Step 1: Delete Dokku Infrastructure
  Job -> Job: message("Step 1/3: Deleting Dokku app...")
  Job -> Dokku: rollbackApp(subdomain)
  activate Dokku
  
  Dokku -> Dokku: Stop app
  Dokku -> Dokku: Disable Let's Encrypt
  Dokku -> Dokku: Unmount volumes
  Dokku -> Dokku: Unlink MongoDB
  Dokku -> Dokku: Destroy MongoDB service
  Dokku -> Dokku: Destroy Dokku app
  Dokku -> Dokku: Delete storage directories
  
  Dokku --> Job: Complete (or error logged)
  deactivate Dokku
end

group Step 2: Delete MongoDB Objects
  Job -> Job: message("Step 2/3: Cleaning up database...")
  
  Job -> DB: Delete Role "w-app-<appId>"
  Job -> DB: Delete Role "r-app-<appId>"
  Job -> DB: Query & destroy permissions
  Job -> DB: Query & destroy screens
  Job -> DB: Query & destroy assets
  Job -> DB: Query & destroy themes
  Job -> DB: Query & destroy data stores
  Job -> DB: Query & destroy chat messages
  Job -> DB: Query & destroy histories
  Job -> DB: Query & destroy logs
  Job -> DB: Query & destroy custom components
end

group Step 3: Delete App
  Job -> Job: message("Step 3/3: Deleting app record...")
  Job -> DB: app.destroy({ useMasterKey: true })
  DB --> Job: App deleted
end

Job -> Job: message("Deletion complete!")
deactivate Job

LQ --> Frontend: App deleted event
Frontend -> Frontend: Remove app from list
Frontend --> User: App no longer visible

@enduml
```

## Summary

| Step | Component | Action | User Experience |
|------|-----------|--------|-----------------|
| 1 | Frontend | User confirms deletion | Modal dialog |
| 2 | ParseService | Calls `requestAppDeletion` | Loading state |
| 3 | Cloud Function | Validates ownership | - |
| 4 | Cloud Function | Sets status = "deleting" | - |
| 5 | Cloud Function | Starts deletion job | - |
| 6 | Cloud Function | Returns immediately | User sees "Deleting..." |
| 7 | Cloud Job | Deletes Dokku (async) | User can navigate away |
| 8 | Cloud Job | Deletes all related objects | - |
| 9 | Cloud Job | Deletes app from MongoDB | - |
| 10 | LiveQuery | Notifies frontend | App disappears from list |

## Key Benefits of This Approach

1. **Immediate feedback**: User sees "Deleting..." status right away
2. **Non-blocking**: User can navigate away while deletion happens
3. **Dokku first**: Infrastructure deleted before database (no orphans)
4. **Resilient**: Each cleanup step wrapped in try/catch
5. **LiveQuery**: Real-time updates without polling

## Deletion Order (Important)

```
1. Dokku Infrastructure (external)
   - SSH to Dokku server
   - Stop app, cleanup certs, volumes, MongoDB, app itself
   
2. MongoDB Objects (internal)
   - Roles (w-app-*, r-app-*)
   - Permissions
   - Screens, Assets, Themes, DataStores
   - ChatMessages, Histories, Logs
   - CustomComponents
   
3. App Document (last)
   - Triggers LiveQuery delete event
   - Frontend removes from list
```

## Error Handling

| Error Location | Behavior |
|----------------|----------|
| Cloud Function | Returns error to user, no changes made |
| Dokku deletion | Logged, continues with DB cleanup |
| DB object deletion | Logged, continues with next objects |
| App deletion | Logged, status set to "failed" |

## Deployment Status State Machine

```plantuml
@startuml
[*] --> pending : App created
pending --> deploying : Job started
deploying --> deployed : Success
deploying --> failed : Error

deployed --> deleting : User requests deletion
deleting --> [*] : Job completes (app deleted)
deleting --> failed : Job error (can retry)

failed --> deploying : Retry deploy
failed --> deleting : Retry delete
@enduml
```
