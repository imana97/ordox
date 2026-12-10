# App Creation Flow

## 0. User Activity Diagram

```plantuml
@startuml
|User|
start
:Click "Create New App" button;
:Enter app name and description;
:Submit form;

|System|
:Validate input;
:Check user authentication;

if (User authenticated?) then (yes)
  :Check app limit;
  if (Within limit?) then (yes)
    :Generate Dokku config;
    :Create app record;
    :Create access roles;
    :Set up ACL permissions;
    :Start deployment job;
    |User|
    :Redirect to app dashboard;
    :See "Deploying..." status;
    
    |System|
    :Deploy to Dokku (async);
    :Update deployment status via LiveQuery;
    
    |User|
    :See "Deployed" status;
    :Access app URL;
  else (no)
    |User|
    :View "App limit reached" error;
  endif
else (no)
  |User|
  :Redirect to login;
endif

stop
@enduml
```

## 1. Flowchart

```plantuml
@startuml
start

:User submits Create App form;

:Frontend: Create Parse App object;
:Frontend: Set name, description;
:Frontend: Call app.save();

partition "beforeSave:App Hook" {
  if (User logged in?) then (no)
    :Throw OPERATION_FORBIDDEN;
    stop
  else (yes)
  endif
  
  if (New app?) then (yes)
    :Fetch user with Plan;
    :Get maxApps from Plan;
    :Count user's existing apps;
    
    if (appCount >= maxApps?) then (yes)
      :Throw "Max apps reached" error;
      stop
    else (no)
    endif
    
    :Set owner = current user;
    
    :Generate Dokku config:
    - subdomain (from name + userId)
    - baseDomain
    - parseAppId
    - parseMasterKey
    - parseServerUrl
    - parseDashboardAppName
    - parseDashboardUser
    - parseDashboardPass
    - cookieSessionSecret
    - editorApiKey;
    
    :Set deploymentStatus = "pending";
    :Set temporary ACL (owner only);
  else (no)
    :Allow update (existing app);
  endif
}

:App saved to MongoDB;

partition "afterSave:App Hook" {
  if (New app?) then (yes)
    :Create write role: w-app-<appId>;
    :Add owner to write role;
    :Save write role;
    
    :Create read role: r-app-<appId>;
    :Add owner to read role;
    :Save read role;
    
    :Create new ACL:
    - Owner: read + write
    - w-app-<appId>: write
    - r-app-<appId>: read;
    
    :Update app with new ACL;
    :Save app (masterKey);
    
    :Log "New app created";
    
    :Start Cloud Job "deployApp";
  else (no)
    :Skip role/deployment;
  endif
}

:Return saved app to frontend;
:Frontend: Navigate to app dashboard;
:Frontend: Subscribe to LiveQuery;

partition "Cloud Job: deployApp (async)" #LightBlue {
  :Update deploymentStatus = "deploying";
  :message("Deploying...");
  
  :DokkuService.deployApp():
  - Create Dokku app
  - Set domain
  - Create MongoDB service
  - Link MongoDB
  - Set environment variables
  - Create volumes
  - Configure ports
  - Enable Let's Encrypt
  - Configure nginx
  - Deploy Docker image
  - Wait for warmup
  - Verify accessible;
  
  if (Deployment successful?) then (yes)
    :deploymentStatus = "deployed";
    :message("Success!");
  else (no)
    :deploymentStatus = "failed";
    :Set deploymentError;
    :message("Failed");
  endif
}

:LiveQuery notifies frontend of status change;
:Frontend updates UI;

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
participant "beforeSave\nHook" as BeforeSave
participant "afterSave\nHook" as AfterSave
participant "Cloud Job\ndeployApp" as Job
participant "DokkuService" as Dokku
participant "LiveQuery" as LQ

User -> Frontend: Click "Create App"
User -> Frontend: Enter name, description
User -> Frontend: Submit form

Frontend -> ParseService: createApp({ name, description })
ParseService -> ParseService: new Parse.Object("App")
ParseService -> ParseService: app.set("name", name)
ParseService -> ParseService: app.set("description", description)
ParseService -> ParseServer: app.save()

ParseServer -> BeforeSave: trigger beforeSave:App

activate BeforeSave
BeforeSave -> BeforeSave: Validate user is authenticated
BeforeSave -> DB: Query user with Plan
DB --> BeforeSave: User + Plan data
BeforeSave -> BeforeSave: Get maxApps from Plan
BeforeSave -> DB: Count user's apps
DB --> BeforeSave: App count

alt appCount >= maxApps
  BeforeSave --> ParseServer: Throw error "Max apps reached"
  ParseServer --> ParseService: Error
  ParseService --> Frontend: Error
  Frontend --> User: Show error notification
else Within limit
  BeforeSave -> BeforeSave: Set owner = user
  BeforeSave -> BeforeSave: Generate subdomain
  BeforeSave -> BeforeSave: Generate Dokku config
  BeforeSave -> BeforeSave: Set deploymentStatus = "pending"
  BeforeSave -> BeforeSave: Set temporary ACL
  BeforeSave --> ParseServer: Continue save
end
deactivate BeforeSave

ParseServer -> DB: Insert App document
DB --> ParseServer: App saved with objectId

ParseServer -> AfterSave: trigger afterSave:App

activate AfterSave
AfterSave -> AfterSave: Check if new app

group Role Creation
  AfterSave -> DB: Create Role "w-app-<appId>"
  AfterSave -> DB: Add user to write role
  DB --> AfterSave: Write role saved
  
  AfterSave -> DB: Create Role "r-app-<appId>"
  AfterSave -> DB: Add user to read role
  DB --> AfterSave: Read role saved
end

group ACL Update
  AfterSave -> AfterSave: Create new ACL with roles
  AfterSave -> DB: Update App with new ACL
  DB --> AfterSave: App updated
end

AfterSave -> Job: Parse.Cloud.startJob("deployApp", {appId})
note right: Fire-and-forget\n(async job)

AfterSave -> AfterSave: Log "New app created"
deactivate AfterSave

ParseServer --> ParseService: Return saved App
ParseService -> ParseService: parseObjectToAppData(app)
ParseService --> Frontend: Return AppData

Frontend -> Frontend: Add app to apps list
Frontend -> Frontend: Navigate to /apps/<appId>
Frontend -> LQ: Subscribe to App changes
Frontend --> User: Show app dashboard\n(status: pending)

== Async Deployment (Cloud Job) ==

activate Job
Job -> DB: Get App by appId
DB --> Job: App data

Job -> Job: Update deploymentStatus = "deploying"
Job -> DB: Save App
DB --> Job: Saved
Job -> LQ: Trigger update event
LQ --> Frontend: App updated (status: deploying)
Frontend --> User: Show "Deploying..."

Job -> Dokku: deployApp(config)
activate Dokku

Dokku -> Dokku: Step 1: Create Dokku app
Dokku -> Dokku: Step 2: Set domain
Dokku -> Dokku: Step 3: Create MongoDB
Dokku -> Dokku: Step 4: Link MongoDB
Dokku -> Dokku: Step 5: Set env vars
Dokku -> Dokku: Step 6: Create volumes
Dokku -> Dokku: Step 7: Configure ports
Dokku -> Dokku: Step 8: Enable Let's Encrypt
Dokku -> Dokku: Step 9: Configure nginx
Dokku -> Dokku: Step 10: Deploy Docker image
Dokku -> Dokku: Step 11: Wait 30s warmup
Dokku -> Dokku: Step 12: Verify accessible

alt Deployment successful
  Dokku --> Job: Success
  deactivate Dokku
  
  Job -> Job: Update deploymentStatus = "deployed"
  Job -> DB: Save App
  DB --> Job: Saved
  Job -> LQ: Trigger update event
  LQ --> Frontend: App updated (status: deployed)
  Frontend --> User: Show "Deployed"\nwith app URL
  
else Deployment failed
  Dokku --> Job: Error
  
  Job -> Job: Update deploymentStatus = "failed"
  Job -> Job: Set deploymentError
  Job -> DB: Save App
  DB --> Job: Saved
  Job -> LQ: Trigger update event
  LQ --> Frontend: App updated (status: failed)
  Frontend --> User: Show error message
end

deactivate Job

@enduml
```

## Summary

| Step | Component | Action |
|------|-----------|--------|
| 1 | Frontend | User fills form, calls `createApp()` |
| 2 | ParseService | Creates Parse App object, calls `save()` |
| 3 | beforeSave | Validates auth, checks limits, generates Dokku config |
| 4 | MongoDB | Saves app document |
| 5 | afterSave | Creates roles (w-app-*, r-app-*) |
| 6 | afterSave | Updates app ACL with roles |
| 7 | afterSave | Starts `deployApp` Cloud Job |
| 8 | Frontend | Receives app, navigates to dashboard, subscribes to LiveQuery |
| 9 | Cloud Job | Updates status to "deploying", saves to DB |
| 10 | LiveQuery | Notifies frontend of status change |
| 11 | Cloud Job | Calls DokkuService.deployApp() (12 steps, ~5-30 min) |
| 12 | Cloud Job | Updates status to "deployed" or "failed" |
| 13 | LiveQuery | Notifies frontend of final status |

## Deployment Status Flow

```plantuml
@startuml
[*] --> pending : App created

pending --> deploying : Cloud Job started
deploying --> deployed : Dokku success
deploying --> failed : Dokku error

failed --> deploying : Retry (redeployApp job)
deployed --> redeploying : Config change
redeploying --> deployed : Success
redeploying --> failed : Error

deployed --> deleting : User deletes app
deleting --> [*] : Dokku rollback complete
@enduml
```

## Cloud Jobs

| Job | Trigger | Purpose |
|-----|---------|---------|
| `deployApp` | afterSave:App (new) | Deploy app to Dokku infrastructure |
| `deleteApp` | afterDelete:App | Rollback/delete app from Dokku |
| `redeployApp` | Manual (frontend) | Redeploy after config changes |
