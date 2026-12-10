# Ordox: AI That Codes Within Boundaries

## Executive Summary

Ordox is AI that codes within boundaries—a visual development platform where AI builds React Native apps within structure, not chaos. Unlike traditional AI tools that let AI write whatever code it wants (wrong architecture, wrong patterns, hallucinated APIs), Ordox constrains the AI to work within a structured system: predefined components, validated data stores, and a real backend. Users design interfaces visually, chat with the Ordo AI agent to implement business logic, and deploy to iOS, Android, and web—all while retaining full ownership of their code.

---

## The Problem with Current App Builders

The app development landscape offers several approaches, each with significant limitations:

### Category 1: Visual No-Code Platforms
Platforms like FlutterFlow, Adalo, and Bubble provide visual builders but suffer from:
- **Vendor lock-in**: Apps cannot run outside the platform
- **Limited logic**: Complex business rules require workarounds
- **No AI assistance**: Users must manually configure everything
- **Expensive scaling**: Costs increase dramatically with users

### Category 2: Pure AI Code Generators
Tools like Bolt.new, Lovable, and v0.dev generate code quickly but face:
- **No backend**: Generated apps have no database or authentication
- **Unstructured output**: Code often requires significant cleanup
- **Prototype quality**: Not suitable for production deployment
- **No visual editing**: Iteration requires re-prompting the AI

### Category 3: AI-Enhanced IDEs
Traditional development environments with AI (Cursor, GitHub Copilot) require:
- **Programming knowledge**: Not accessible to non-developers
- **Manual setup**: Infrastructure configuration is user's responsibility
- **No visual design**: Pure code-based development

### Market Comparison

| Capability | FlutterFlow | Bolt.new | Lovable | v0.dev | Ordox |
|------------|-------------|----------|---------|--------|-------|
| Visual drag-and-drop builder | ✅ | ❌ | ❌ | ❌ | ✅ |
| AI assistant for logic | ❌ | ✅ | ✅ | ✅ | ✅ |
| Database included | Partial | ❌ | ❌ | ❌ | ✅ |
| User authentication built-in | ✅ | ❌ | ❌ | ❌ | ✅ |
| Native mobile apps (iOS/Android) | ✅ | ❌ | ❌ | ❌ | ✅ |
| Code export & ownership | ❌ | ✅ | ✅ | ✅ | ✅ |
| Self-host option | ❌ | ❌ | ❌ | ❌ | ✅ |
| Real-time preview | ✅ | ✅ | ✅ | ✅ | ✅ |
| Team collaboration | ✅ | ❌ | ✅ | ❌ | ✅ |
| Free tier with backend | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## The Ordox Approach

Ordox bridges the gap between visual builders and AI code generators by combining:

1. **Visual Component Design**: Drag-and-drop interface with 30+ Material Design 3 components
2. **Conversational AI Agent**: The Ordo agent builds app logic through natural language
3. **Complete Backend**: Each app gets its own Parse Server + MongoDB database
4. **Full Code Ownership**: Export production-ready React Native code to GitHub
5. **One-Click Deployment**: Deploy to iOS, Android, and web from a single codebase

### What Makes This Different

Traditional AI builders generate code and hand it over—leaving users to figure out hosting, databases, and deployment. Ordox takes a fundamentally different approach:

- **Apps run in isolated containers**: Each project gets dedicated infrastructure
- **The AI sees what you see**: Changes appear instantly in a live preview
- **Mistakes are recoverable**: Git-based snapshots enable rollback
- **Code is standard React Native**: No proprietary runtime or lock-in

---

## How Ordox Works

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         ORDOX IDE                                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │
│  │  Component   │  │   Canvas     │  │  Properties  │               │
│  │   Palette    │  │   Preview    │  │    Panel     │               │
│  └──────────────┘  └──────────────┘  └──────────────┘               │
│                                                                      │
│  ┌──────────────────────────────────────────────────┐               │
│  │              Ordo AI Agent Chat                   │               │
│  │  "Create a todo app with user authentication"     │               │
│  └──────────────────────────────────────────────────┘               │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              │ Manages
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    YOUR APP (Isolated Container)                     │
│                                                                      │
│  ┌────────────────────┐    ┌────────────────────┐                   │
│  │   Expo Web Dev     │    │   Parse Server     │                   │
│  │   (Live Preview)   │    │   (Your Backend)   │                   │
│  └────────────────────┘    └────────────────────┘                   │
│                                     │                                │
│                                     ▼                                │
│                            ┌────────────────────┐                   │
│                            │     MongoDB        │                   │
│                            │  (Your Database)   │                   │
│                            └────────────────────┘                   │
└─────────────────────────────────────────────────────────────────────┘
```

### Development Workflow

**Step 1: Visual Design**
- Drag components from the palette onto the canvas
- Arrange layouts with real-time preview in device frames
- Configure component properties through the side panel

**Step 2: Add Logic with AI**
- Chat with the Ordo agent: *"Add a login screen with email/password authentication"*
- The agent creates data stores (MobX) for state management
- Screen components are wired to the stores automatically

**Step 3: Preview Changes**
- Every change renders instantly in the Expo web preview
- Console logs are captured and visible in the IDE
- Runtime errors are shown immediately

**Step 4: Deploy**
- One-click deployment to your app's subdomain
- Push code to GitHub for version control
- Export for iOS/Android app store submission

### The Ordo AI Agent

The Ordo agent uses a structured approach to building apps:

**Planning Mode** (Default)
When you ask for a new feature, the agent first explains what it will build:
> "I'll create a TodoStore with properties for the todo list and methods for add/delete. Then I'll build a TodoList screen with a text input and a list component. Should I proceed?"

**Execution Mode**
On confirmation, the agent executes compound tools that:
1. Create or update MobX data stores with TypeScript validation
2. Build screen component trees with proper parent-child relationships
3. Wire up event handlers and data bindings
4. Verify the build compiles successfully

This planning-then-execution approach prevents the AI from making changes you didn't expect.

---

## Technology Stack

Ordox generates production applications using proven, open-source technologies:

| Layer | Technology | Why This Choice |
|-------|------------|-----------------|
| **Mobile Framework** | React Native + Expo | Single codebase for iOS, Android, and web. 500K+ apps in production. |
| **UI Components** | React Native Paper | Google's Material Design 3 with 30+ components. Accessible and customizable. |
| **State Management** | MobX | Reactive stores with automatic UI updates. Simpler than Redux. |
| **Backend** | Parse Server | Open-source BaaS with REST API, user auth, and real-time queries. |
| **Database** | MongoDB | Document database that scales from prototype to production. |
| **Deployment** | Dokku | Docker-based PaaS. Self-hostable alternative to Heroku. |

### Why These Technologies Matter

**React Native + Expo**: The same framework used by Discord, Shopify, and Microsoft. Apps built with Ordox can be published to the App Store and Google Play.

**Parse Server**: Originally created by Facebook, now open-source. Provides user authentication, database operations, file storage, and cloud functions out of the box.

**MongoDB**: The generated apps use a real database—not a spreadsheet or mock data. Users can query, filter, and paginate data at scale.

---

## How Ordox Keeps AI Within Boundaries

AI code generation is powerful but error-prone when unconstrained. Ordox implements multiple boundaries:

### 1. Planning Before Execution
The agent explains its plan before making changes. Users can correct misunderstandings before any code is written.

```
User: "Add a shopping cart"

Agent: "I'll create:
- CartStore: manages cart items, quantities, and total
- CartScreen: displays items with quantity controls
- CheckoutScreen: collects shipping info and processes payment

Should I proceed?"
```

### 2. Component Reference System
The AI has access to complete documentation for every component—props, events, and valid values. It doesn't guess; it looks up the correct API.

### 3. Real-Time Preview
Changes appear instantly in the Expo web preview embedded in the IDE. If the AI makes a mistake, you see it immediately—not after deployment.

### 4. TypeScript Validation
All generated data stores are validated by the TypeScript compiler before publishing. Syntax errors and type mismatches are caught before runtime.

### 5. Console Interception
The preview app captures all console output (logs, warnings, errors) and sends them to the IDE. The AI agent can read these logs to diagnose issues.

### 6. Build Validation
Before any deployment, the agent can run a full build check to verify the app compiles. This catches issues that wouldn't appear in the preview.

### 7. Git-Based Snapshots
Every significant change creates a git commit in the app's repository. If something goes wrong, you can roll back to any previous state.

### 8. Human-in-the-Loop
Tool calls are logged with descriptions. Users can see exactly what the AI is doing and intervene if needed.

---

## Value Proposition

### For Non-Technical Founders

**Build real apps, not prototypes**
- Full backend with user authentication and database
- Deploy to iOS, Android, and web from day one
- No coding required for most use cases

**Focus on product, not infrastructure**
- Database is pre-configured and managed
- Deployment is one click
- AI handles the technical implementation

### For Developers

**Skip the boilerplate**
- Project structure, navigation, and state management are set up
- Common patterns (CRUD, auth, lists) are handled by the agent
- Focus on the unique parts of your app

**Keep your code**
- Standard React Native—no proprietary runtime
- Export to GitHub and continue development in any IDE
- Self-host when you outgrow the platform

### For Startups and Agencies

**Faster client delivery**
- Prototype in hours, not weeks
- Client reviews live, deployed apps—not mockups
- Iterate based on real user feedback

**Reduced technical risk**
- Production-ready technology stack
- Apps can be handed off to any React Native team
- No platform dependency for long-term maintenance

---

## Competitive Advantages

### Full-Stack from Day One

| What You Get | Ordox | Typical AI Builder |
|--------------|-------|-------------------|
| Frontend code | ✅ | ✅ |
| Backend API | ✅ | ❌ |
| Database | ✅ | ❌ |
| User authentication | ✅ | ❌ |
| File storage | ✅ | ❌ |
| Deployment infrastructure | ✅ | ❌ |

### Native Mobile, Not Web Wrappers

Ordox generates true React Native applications:
- **Native performance**: Compiled to native iOS and Android code
- **App store ready**: Submit directly to Apple and Google
- **Device features**: Camera, location, notifications via Expo SDK

### No Vendor Lock-In

| Aspect | Ordox Approach |
|--------|----------------|
| Code ownership | You own 100% of generated code |
| Export options | GitHub push, local download |
| Backend portability | Parse Server is open-source and self-hostable |
| Database access | Direct MongoDB access available |
| Deployment freedom | Deploy anywhere Docker runs |

---

## Free Tier

Ordox offers a generous free plan:

- **2 apps** with unlimited screens
- **Parse Server + MongoDB** per app (no external database needed)
- **100MB cloud storage** for images and files
- **Ordo AI agent** with text and image generation
- **Team collaboration** with permission-based sharing
- **One-click deployment** to ordox.dev subdomains
- **GitHub integration** for code export

No credit card required. Build and deploy production apps at zero cost.

---

## Getting Started

1. **Sign up** at ordox.dev with Google or email
2. **Create an app** and choose a subdomain
3. **Design screens** using drag-and-drop
4. **Chat with Ordo** to add features and logic
5. **Deploy** and share your app

Your first app can be live in minutes.

---

## Company

Ordox is built by **SilverGrid Technologies LLC**.

---

*Ordox: AI that codes within boundaries.*

