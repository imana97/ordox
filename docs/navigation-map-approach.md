# Auto-Derived Navigation Map Approach

## Overview

This document describes how Ordox can automatically derive a navigation map from existing screen and store code, then use it to help the agent avoid navigation anti-patterns.

## Data Flow

```plantuml
@startuml
!theme plain
skinparam backgroundColor white

title Auto-Derived Navigation Map Flow

rectangle "Existing App Data" as source {
  rectangle "Screens" {
    card "Component Tree" as ct
    card "Event Handlers" as eh
    card "Lifecycle (onEnter/onLeave)" as lc
  }
  rectangle "Stores" {
    card "Store Methods" as sm
  }
}

rectangle "Navigation Parser Service" as parser {
  card "Parse NavigationService.navigate('X')" as p1
  card "Parse NavigationService.reset('X')" as p2
  card "Parse NavigationService.goBack()" as p3
  card "Trace Store Method Calls" as p4
}

rectangle "Navigation Map" as navmap {
  card "Nodes (Screens)" as nodes
  card "Edges (Transitions)" as edges
  card "Warnings (Anti-patterns)" as warnings
}

rectangle "Agent Context" as agent {
  card "get_app_context response" as gac
}

ct --> parser
eh --> parser
lc --> parser
sm --> parser

parser --> nodes
parser --> edges
parser --> warnings

navmap --> gac

note right of warnings
  - Self-navigation detected
  - Navigation to non-existent screen
  - Potential infinite loops
end note

@enduml
```

## Navigation Map Structure

```plantuml
@startuml
!theme plain
skinparam backgroundColor white

title Navigation Map JSON Structure

object "navigationMap" as nm {
  screens: [...]
  edges: [...]
  authZones: {...}
  warnings: [...]
}

object "screen" as scr {
  name: "Login"
  route: "/login"
  authZone: "public"
  params: []
}

object "edge" as edge {
  from: "Login"
  to: "Dashboard"
  trigger: "auth_success"
  source: "AuthStore.login()"
}

object "warning" as warn {
  type: "SELF_NAVIGATION"
  screen: "Login"
  location: "onEnter lifecycle"
  message: "Navigates to self..."
}

nm --> scr : screens[]
nm --> edge : edges[]
nm --> warn : warnings[]

@enduml
```

## Example: PDFLingua App Navigation

```plantuml
@startuml
!theme plain
skinparam backgroundColor white

title PDFLingua Navigation Graph (Derived)

state "Public Zone" as public {
  state Login
  state Signup
  state ForgotPassword
  
  Login --> Signup : button\n"Create account"
  Signup --> Login : button\n"Already have account"
  Login --> ForgotPassword : button\n"Forgot password"
  ForgotPassword --> Login : button\n"Back to login"
}

state "Protected Zone" as protected {
  state Dashboard
  state DocumentView
  state Settings
  
  Dashboard --> DocumentView : list_item\nparams: {docId}
  Dashboard --> Settings : button\n"Settings"
  DocumentView --> Dashboard : back
  Settings --> Dashboard : back
}

Login --> Dashboard : auth_success\n(AuthStore.login)
Signup --> Dashboard : auth_success\n(AuthStore.signup)
Dashboard --> Login : logout\n(AuthStore.logout)
Settings --> Login : logout\n(AuthStore.logout)

[*] --> Login : unauthenticated
[*] --> Dashboard : authenticated

note bottom of Login
  WARNING: Current implementation
  has self-navigation in onEnter
  causing infinite loop
end note

@enduml
```

## Anti-Pattern Detection

```plantuml
@startuml
!theme plain
skinparam backgroundColor white

title Navigation Anti-Pattern Detection

rectangle "Parser finds navigation call" as find

diamond "Is target same as source?" as check1
rectangle "WARNING: Self-navigation" as warn1 #ffcccc

diamond "Does target screen exist?" as check2
rectangle "WARNING: Navigation to non-existent screen" as warn2 #ffcccc

diamond "Is this a public screen?" as check3
diamond "Does it navigate to itself when unauth?" as check4
rectangle "WARNING: Potential auth loop" as warn3 #ffcccc

rectangle "Add to navigation map" as add #ccffcc

find --> check1
check1 --> warn1 : yes
check1 --> check2 : no

check2 --> warn2 : no
check2 --> check3 : yes

check3 --> check4 : yes (public)
check3 --> add : no (protected)

check4 --> warn3 : yes
check4 --> add : no

warn1 --> add
warn2 --> add
warn3 --> add

@enduml
```

## Implementation Plan

```plantuml
@startuml
!theme plain
skinparam backgroundColor white

title Implementation Components

package "Backend" {
  rectangle "NavigationParserService" as nps {
    card "parseScreenNavigation(screen)" as psn
    card "parseStoreNavigation(store)" as pston
    card "buildNavigationMap(app)" as bnm
    card "detectAntiPatterns(map)" as dap
  }
  
  rectangle "agentGetAppContext.ts" as gac {
    card "Include navigationMap in response" as inc
  }
}

package "Agent Prompt" {
  rectangle "prompt.ts" as prompt {
    card "Navigation rules section" as rules
    card "How to interpret warnings" as interp
  }
}

nps --> gac : provides map
gac --> prompt : agent receives

note bottom of nps
  New service file:
  backend/src/cloud/services/navigationParserService.ts
end note

@enduml
```

## Agent Workflow with Navigation Map

```plantuml
@startuml
!theme plain
skinparam backgroundColor white

title Agent Workflow with Navigation Awareness

|Agent|
start
:Receive user request;

:Call get_app_context();

|Backend|
:Fetch screens, stores;
:Parse navigation from code;
:Build navigation map;
:Detect anti-patterns;
:Return context + navigationMap + warnings;

|Agent|
:Review navigation map;

if (Warnings present?) then (yes)
  :Acknowledge issues;
  :Plan fixes as part of task;
else (no)
endif

:Plan screen changes;

if (Adding navigation?) then (yes)
  :Check if target exists in map;
  :Check if creates loop;
  :Check auth zone compatibility;
else (no)
endif

:Execute create_or_update_code;

|Backend|
:Save changes;
:Re-derive navigation map;

|Agent|
:Report completion;
:Mention any navigation fixes made;

stop

@enduml
```

