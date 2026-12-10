# Ordox

[Project site and architecture diagrams](https://imana97.github.io/ordox/)

**Visual no-code platform for building professional native mobile apps with complete backend infrastructure.** Built with React, TypeScript, MobX, React Native Paper, and Parse Server.

## Features

### **Complete Platform**
- **Visual Canvas**: Drag-and-drop interface builder with real-time React Native Paper preview
- **30+ Components**: Full Material Design 3 component library
- **Backend Per App**: Automatic Parse Server + MongoDB in isolated Docker containers
- **User Authentication**: Built-in user management with Google OAuth support
- **Database**: MongoDB database per app with Parse Dashboard access
- **TypeScript Data Stores**: Build app logic with MobX stores
- **Ordo AI Agent**: Conversational AI assistant for building apps through natural language
- **AI Generation**: Style generation and image generation (Fal.ai)
- **Team Collaboration**: Email-based permissions (owner/edit/view) with role-based access control
- **Dokku Deployment**: One-click deployment to production with custom domains
- **GitHub Integration**: Push generated code to repositories
- **App Snapshots**: Version control and restore functionality
- **Asset Management**: Cloud storage with S3 (100MB free plan)
- **Code Export**: Production-ready React Native + Expo code
- **Multi-Screen**: Unlimited screens per app
- **Material Design 3**: Full theme customization with light/dark mode
- **Device Frames**: Preview in iPhone and iPad frames

## Tech Stack

### Frontend
- React 19 + TypeScript
- Vite (build tool)
- MobX 6 (state management)
- react-native-web (React Native for web)
- React Native Paper (Material Design 3 components)
- DaisyUI 5 + Tailwind CSS 4 (editor UI)
- @dnd-kit (drag-and-drop)
- Monaco Editor (code editing)

### Backend
- Parse Server (BaaS)
- MongoDB (database)
- AWS S3 (file storage)
- Docker (app isolation)
- Dokku (deployment)
- Google OAuth (authentication)
- OpenRouter API (AI text generation)
- Fal.ai (AI image generation)

### Architecture
- Multi-tenant with role-based ACL
- Real-time updates via Parse LiveQuery
- Isolated Docker containers per app
- Auto-save to cloud every second
- Permission-based sharing and collaboration

## Run Ordox locally

Use Node.js 22.13 or newer on the Node 22 release line, npm 10, and MongoDB 8.0 or 7.0.16+. Keep the database on loopback for local development.

```bash
npm ci
npm ci --prefix backend
npm ci --prefix frontend
cp backend/env.example backend/.env
```

Set `PARSE_MASTER_KEY` in `backend/.env` to a new random value such as the output of `openssl rand -hex 32`. Set `MONGODB_URI` to your local database. The frontend defaults to the local Parse API and the `ordox` app ID. If you change those defaults, copy `frontend/.env.example` to `frontend/.env` and match the settings on both sides.

```bash
npm run dev
```

Open the editor at http://localhost:5173. The backend health check is at http://127.0.0.1:3001/health.

With the server running, create the first local operator account and a one-use app creation code from another terminal.

```bash
npm --prefix backend run bootstrap:local -- owner@example.test
```

Sign in with the generated credentials. Use the generated code when creating your first app. Store the generated password securely. Re-running the command for an existing operator issues another code and leaves their password intact.

You can create and edit apps locally. Live Expo previews require a Dokku deployment.

## Self-hosting and integrations

Build the frontend and backend with `npm run build`, then run `npm start`. The server serves the built frontend and API from the same origin. It binds to loopback by default. For a public installation, configure your reverse proxy and HTTPS and set `APP_URL` and `PARSE_PUBLIC_SERVER_URL`. Keep the Parse master key on the server and restrict any additional master-key addresses in `PARSE_MASTER_KEY_IPS`.

| Feature | Configuration |
| --- | --- |
| Email and password recovery | Set `SMTP_HOST` and `SMTP_FROM`, plus SMTP credentials where required. Local bootstrap supports password login without SMTP. |
| Google sign-in | Set the backend OAuth credentials and the matching frontend `VITE_GOOGLE_CLIENT_ID`. |
| Parse Dashboard | Set a dashboard username and a strong password to enable it. |
| Asset storage and AI | Configure your own S3 and AI provider credentials in `backend/.env` when using those features. |
| App containers and Expo preview | Configure your own Dokku host, SSH key, base domain, MongoDB services, template image, and the editor origin. |

The builder deploys containers from [Ordox Template](https://github.com/imana97/ordox-template). Set `DOKKU_HOST`, `DOKKU_BASE_DOMAIN`, `DOKKU_DEPLOYMENT_KEY`, and the verified SSH fingerprint in `DOKKU_HOST_KEY_SHA256`. Use `DOKKU_TEMPLATE_IMAGE` and `DOKKU_TEMPLATE_IMAGE_TAG` for a registry and version you control. Use `DOKKU_TEMPLATE_MASTER_KEY_IPS` to restrict the template's master-key API to the builder's source IP when it isn't on the same host. The template receives the editor origin from `APP_URL`, which must match the URL users open.

## Project Structure

```
ordox/
├── frontend/                       # React application
│   ├── src/
│   │   ├── components/            # UI components
│   │   │   ├── Canvas.tsx            # Main canvas
│   │   │   ├── ComponentPalette.tsx  # Component library
│   │   │   ├── PropertiesPanel.tsx   # Property editor
│   │   │   ├── StructurePanel.tsx    # Component tree
│   │   │   ├── TopBar.tsx            # Navigation
│   │   │   ├── FilesPanel.tsx        # Files/screens manager
│   │   │   ├── AIAgentPanel.tsx      # Ordo AI chat
│   │   │   ├── ordo/                 # Ordo components
│   │   │   ├── paper-components/     # RN Paper wrappers
│   │   │   └── properties-components/ # Property editors
│   │   ├── pages/
│   │   │   ├── Landing.tsx           # Landing page
│   │   │   ├── AppsPage.tsx          # App listing
│   │   │   ├── Dashboard.tsx         # Screen builder
│   │   │   ├── AppSettingsPage.tsx   # App settings
│   │   │   └── GlobalSettingsPage.tsx # User settings
│   │   ├── stores/                # MobX stores
│   │   │   ├── AuthStore.ts          # Authentication
│   │   │   ├── AppStore.ts           # Multi-app management
│   │   │   ├── ComponentStore.ts     # Canvas state
│   │   │   ├── ThemeStore.ts         # Themes
│   │   │   ├── PropertiesStore.ts    # Properties
│   │   │   ├── UIStore.ts            # UI state
│   │   │   ├── AgentStore.ts         # AI agent
│   │   │   └── OrdoStore.ts          # Ordo planner
│   │   ├── services/
│   │   │   ├── ParseService.ts       # Parse SDK wrapper
│   │   │   └── EditorApiService.ts   # Editor API
│   │   └── utils/
│   │       └── CodeGenerator.ts      # Code export
│   └── docs/                      # User documentation
│
├── backend/                        # Parse Server
│   ├── src/
│   │   ├── cloud/
│   │   │   ├── functions/            # Cloud Functions
│   │   │   │   ├── agent.ts          # AI agent
│   │   │   │   ├── ai.ts             # AI generation
│   │   │   │   ├── deployment.ts     # Dokku deployment
│   │   │   │   ├── permissions.ts    # Sharing
│   │   │   │   ├── snapshot.ts       # Versioning
│   │   │   │   └── ordo-planner.ts   # Ordo planner
│   │   │   ├── hooks/                # Parse Hooks
│   │   │   │   ├── app.ts            # App lifecycle
│   │   │   │   ├── asset.ts          # Storage tracking
│   │   │   │   └── user.ts           # User setup
│   │   │   ├── jobs/                 # Background jobs
│   │   │   └── services/             # Backend services
│   │   │       ├── dokkuService.ts   # Dokku SSH
│   │   │       ├── openrouterService.ts # AI proxy
│   │   │       └── typeScriptService.ts # TS validation
│   │   ├── config/
│   │   │   ├── plans.json            # Subscription plans
│   │   │   ├── models.json           # AI models
│   │   │   └── componentReference.json # Component docs
│   │   └── server.ts                 # Express + Parse
│   └── package.json
│
├── docs/                           # Project documentation
└── README.md                       # This file
```

## Data Models (Parse Classes)

- **User**: User profile with plan, storage usage, preferences
- **Plan**: Subscription plans with limits
- **App**: User apps with name, subdomain, deployment status
- **AppScreen**: Component trees per screen
- **AppAsset**: S3 file references
- **AppTheme**: Material Design 3 themes
- **AppDataStore**: MobX stores with TypeScript code
- **AppCustomComponent**: Custom React Native components
- **AppPermission**: Email-based sharing with roles
- **AppSnapshot**: Version snapshots
- **ChatMessage**: Ordo AI conversation history

## Key Features

### Multi-App Architecture
- Users can create multiple apps (2 on free plan)
- Each app has isolated screens, assets, themes, data stores
- Separate Parse Server + MongoDB per app in Docker
- Permission-based sharing per app

### Ordo AI Agent
- Conversational AI for building apps
- Tool calling for component manipulation
- Context-aware assistance
- Chat history stored in Parse

### Auto-Save System
- Screens save to Parse Server every second
- Only when user has edit permission
- Silent background saves
- Conflict resolution via Parse

### Permission System
- **Owner**: Full control, delete app, manage permissions
- **Edit**: Modify screens, assets, themes, data stores
- **View**: Read-only access
- Email-based invitations
- Role-based ACL (Parse Roles)

### Deployment
- One-click Dokku deployment
- Custom domain support
- Docker container per app
- GitHub code push
- IPA/APK export for app stores

## Development

```bash
npm run build
npm run test:backend
npm run test:frontend
```

## Documentation

User documentation is available in `frontend/docs/`:
- getting-started.md
- components-overview.md
- data-stores.md
- themes.md
- ai-features.md
- deployment.md
- permissions.md
- And more...

## License

Ordox is licensed under the [MIT License](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for material distributed under its original license.

Originally developed by SilverGrid Technologies LLC.
