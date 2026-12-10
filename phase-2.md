# Phase 2: Live Preview with Editor API Integration

## Overview

Replace the current Canvas component with an iframe showing the live ordox-template app. When users drop components into the structure or modify properties, Ordox will use the ordox-template Editor API to update the code in real-time, and the iframe will auto-refresh to show changes.

## Current State (Phase 1 - Completed)

- ✅ Users can create apps with unique subdomains
- ✅ Each app deploys to Dokku as a ordox-template container
- ✅ MongoDB 8 database created and linked
- ✅ HTTPS enabled via Let's Encrypt
- ✅ Parse Dashboard accessible with credentials
- ✅ Apps available at `https://{subdomain}.ordox.dev`

## Phase 2 Goals

Replace the mock canvas with a live iframe preview that:
1. Shows the actual deployed app running in ordox-template
2. Auto-updates when components are added/removed/modified
3. Uses the ordox-template Editor API to sync component tree changes
4. Maintains the device frame UI (iPhone 16, iPad Air)
5. Keeps the existing drag-and-drop structure panel

---

## Architecture Changes

### Frontend Changes

#### 1. Replace Canvas Component (`frontend/src/components/Canvas.tsx`)

**Current:** Renders React Native Paper components using `react-native-web`

**Phase 2:** Replace with iframe showing the deployed app

```tsx
// New implementation
<iframe
  src={`https://${subdomain}.ordox.dev?editor=true`}
  title="App Preview"
  className="w-full h-full"
  sandbox="allow-scripts allow-same-origin"
/>
```

**Key Changes:**
- Remove all `react-native-web` rendering logic
- Remove `CanvasComponent.tsx` (no longer needed)
- Keep device frame wrapper (iPhone/iPad)
- Add `?editor=true` query param for editor mode
- Handle iframe communication for screen updates

#### 2. Editor API Integration (`frontend/src/services/EditorApiService.ts`)

**New Service:** Communicate with ordox-template's Editor API

**Endpoints to call:**
- `POST /editor/update` - Send component tree updates
- `GET /editor/files` - Get current file structure (optional)
- `POST /editor/screen` - Create/update screen file

**Authentication:**
- Use `EDITOR_API_KEY` stored in AppConfig
- Send as `Authorization: Bearer {key}` header

**API Call Flow:**
```typescript
class EditorApiService {
  async updateScreen(appUrl: string, apiKey: string, screenData: {
    name: string;
    components: any[];
    rootViewStyle: any;
  }) {
    const response = await axios.post(
      `${appUrl}/editor/update`,
      screenData,
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      }
    );
    return response.data;
  }
}
```

#### 3. Update ComponentStore (`frontend/src/stores/ComponentStore.ts`)

**Add Editor API Integration:**

```typescript
// After component changes, sync to ordox-template
async syncToEditor() {
  if (!this.appUrl || !this.editorApiKey) return;
  
  try {
    await EditorApiService.updateScreen(
      this.appUrl,
      this.editorApiKey,
      {
        name: this.activeScreen.name,
        components: this.components,
        rootViewStyle: this.rootViewStyle
      }
    );
  } catch (error) {
    console.error('Failed to sync to editor:', error);
  }
}
```

**Trigger sync on:**
- Component added
- Component removed
- Component properties changed
- Component reordered
- Screen switched

**Debounce:** Add 500ms debounce to avoid excessive API calls

#### 4. Load AppConfig on Dashboard Load (`frontend/src/pages/Dashboard.tsx`)

**Current:** Loads app, screens, themes

**Phase 2:** Also load AppConfig to get `appUrl` and `editorApiKey`

```typescript
useEffect(() => {
  const loadData = async () => {
    await appStore.selectApp(appId);
    const config = await apiService.getAppConfig(appId);
    
    // Store in ComponentStore for Editor API calls
    componentStore.setEditorConfig(
      config.appUrl,
      config.editorApiKey
    );
  };
  loadData();
}, [appId]);
```

#### 5. Remove Unnecessary Components

**Files to delete:**
- `frontend/src/components/CanvasComponent.tsx` (no longer renders RN components)
- `frontend/src/components/paper-components/*` (all 30+ wrapper components)
- Keep `frontend/src/components/properties-components/*` (still needed for editing)

#### 6. Update Device Frames (`frontend/src/components/device/*.tsx`)

**Keep:** Device frame SVGs and wrappers

**Update:** Replace canvas content area with iframe

```tsx
// iPhone16Frame.tsx
<div className="device-screen">
  <iframe
    src={iframeUrl}
    className="w-full h-full"
    title="App Preview"
  />
</div>
```

---

### Backend Changes (ordox-template)

#### 1. Create Editor API Routes (`backend/routes/editor.js`)

**New Express route:** `/editor/update`

**Authentication:** Validate `EDITOR_API_KEY` from env

```javascript
router.post('/update', validateApiKey, async (req, res) => {
  const { name, components, rootViewStyle } = req.body;
  
  try {
    // Generate React Native code from component tree
    const code = generateScreenCode(components, rootViewStyle);
    
    // Write to frontend/screens/{name}.tsx
    const filePath = path.join(__dirname, '../../frontend/screens', `${name}.tsx`);
    fs.writeFileSync(filePath, code);
    
    // Trigger auto-reload (handled by Metro bundler)
    res.json({ success: true, message: 'Screen updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

**Key Features:**
- API key validation middleware
- Code generation from component tree
- File write to `frontend/screens/` directory
- Metro bundler auto-detects changes and reloads

#### 2. Code Generator (`backend/services/codeGenerator.js`)

**Purpose:** Convert Ordox component tree to React Native code

**Input:** Component tree from Ordox

**Output:** `.tsx` file with:
- Imports from `react-native` and `react-native-paper`
- Functional component
- JSX structure
- StyleSheet definitions

**Example:**
```typescript
// Input from Ordox
{
  type: 'View',
  props: { style: { flex: 1, padding: 16 } },
  children: [
    { type: 'Button', props: { children: 'Click Me', onPress: 'handleClick' } }
  ]
}

// Output .tsx file
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';

export default function Screen() {
  const handleClick = () => {
    console.log('Button clicked');
  };

  return (
    <View style={styles.container}>
      <Button onPress={handleClick}>Click Me</Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
});
```

**Reuse:** Use Ordox's existing `CodeGenerator.ts` logic, port to Node.js

#### 3. Auto-Reload Mechanism

**Metro Bundler:** Already watches file changes and auto-reloads

**No additional work needed** - Metro handles this automatically

#### 4. Editor Mode Query Param

**Purpose:** Allow iframe to detect editor mode

**Implementation:**
```javascript
// In App.tsx
const isEditorMode = new URLSearchParams(window.location.search).get('editor') === 'true';

if (isEditorMode) {
  // Disable user interactions that might interfere with preview
  // Show "Preview Mode" indicator
}
```

---

## Implementation Steps

### Step 1: Backend (ordox-template)

1. ✅ Already deployed with Phase 1
2. Create `/editor` route
3. Create code generator service
4. Add API key validation middleware
5. Test file writing and Metro reload

### Step 2: Frontend (ordox)

1. Create `EditorApiService.ts`
2. Update `ComponentStore` with editor sync
3. Load `appUrl` and `editorApiKey` in Dashboard
4. Replace Canvas with iframe
5. Remove unused paper-component wrappers
6. Update device frames to use iframe
7. Test component sync flow

### Step 3: Testing

1. Create app via Ordox
2. Navigate to Dashboard
3. Add component to structure
4. Verify Editor API call
5. Verify iframe shows updated component
6. Test real-time updates (add, remove, modify)
7. Test screen switching
8. Test device frame switching

---

## Data Flow

```
User Action (Drop Component)
    ↓
ComponentStore.addComponent()
    ↓
ComponentStore.syncToEditor() [debounced 500ms]
    ↓
EditorApiService.updateScreen()
    ↓
POST https://{subdomain}.ordox.dev/editor/update
    ↓
ordox-template: validateApiKey()
    ↓
ordox-template: generateScreenCode()
    ↓
ordox-template: write to frontend/screens/{name}.tsx
    ↓
Metro Bundler: detects file change
    ↓
Metro Bundler: rebuilds and hot-reloads
    ↓
Iframe: auto-refreshes
    ↓
User sees updated preview
```

---

## API Reference

### Editor API Endpoints (ordox-template)

#### POST /editor/update

Update a screen file with new component tree.

**Headers:**
```
Authorization: Bearer {EDITOR_API_KEY}
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "Home",
  "components": [
    {
      "id": "comp-1",
      "type": "View",
      "props": { "style": { "flex": 1 } },
      "children": [
        {
          "id": "comp-2",
          "type": "Button",
          "props": { "children": "Click Me" }
        }
      ]
    }
  ],
  "rootViewStyle": { "flex": 1, "backgroundColor": "#fff" }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Screen updated",
  "file": "frontend/screens/Home.tsx"
}
```

**Errors:**
- 401: Invalid API key
- 400: Invalid component tree
- 500: File write error

---

## Security Considerations

1. **API Key Storage:**
   - Stored in AppConfig (owner-only access)
   - Never exposed to frontend beyond owner
   - Sent via HTTPS only

2. **Iframe Sandboxing:**
   - Use `sandbox="allow-scripts allow-same-origin"`
   - Prevents malicious code execution
   - Isolates iframe from parent

3. **Editor API Access:**
   - API key required for all requests
   - Rate limiting (optional)
   - CORS configured for Ordox domain

4. **File System Access:**
   - Only write to `frontend/screens/` directory
   - Validate file paths to prevent directory traversal
   - Sanitize file names

---

## Performance Optimizations

1. **Debouncing:**
   - 500ms debounce on component changes
   - Prevents excessive API calls
   - Batches rapid changes

2. **Iframe Caching:**
   - Add cache-busting query param on update
   - `?editor=true&t={timestamp}`

3. **Code Generation:**
   - Cache component type mappings
   - Reuse style definitions
   - Optimize import statements

---

## Fallback Handling

**If Editor API fails:**
1. Show error toast to user
2. Keep changes in ComponentStore (local state)
3. Retry on next change (with backoff)
4. Allow user to manually sync via button

**If iframe fails to load:**
1. Show "Preview unavailable" message
2. Link to open app in new tab
3. Keep structure panel functional
4. Log deployment status

---

## Future Enhancements (Phase 3+)

- **Real-time collaboration:** Multiple users editing same screen
- **Version history:** Track component tree changes
- **Preview modes:** Light/dark theme toggle in iframe
- **Hot reload notifications:** Show "Preview updated" toast
- **Component inspector:** Click iframe element to select in structure
- **Bi-directional sync:** Detect manual code changes in dashboard

---

## Testing Checklist

### Functionality
- [ ] Component add syncs to editor
- [ ] Component remove syncs to editor
- [ ] Property change syncs to editor
- [ ] Component reorder syncs to editor
- [ ] Screen switch loads correct file
- [ ] Iframe shows live preview
- [ ] Metro auto-reloads on file change
- [ ] Device frame switches correctly

### Error Handling
- [ ] Invalid API key shows error
- [ ] Network failure retries
- [ ] Iframe load failure shows fallback
- [ ] Malformed component tree handled

### Performance
- [ ] Debouncing prevents spam
- [ ] API calls complete < 1s
- [ ] Iframe reload < 2s
- [ ] No memory leaks on rapid changes

### Security
- [ ] API key not exposed in frontend
- [ ] Editor API requires authentication
- [ ] File paths validated
- [ ] Iframe sandboxed correctly

---

## Estimated Effort

- **Backend (ordox-template):** 4-6 hours
  - Editor API routes
  - Code generator
  - API key validation
  
- **Frontend (ordox):** 6-8 hours
  - EditorApiService
  - ComponentStore sync
  - Canvas replacement
  - Device frame updates
  
- **Testing:** 2-3 hours
  - Integration testing
  - Error scenarios
  - Performance validation

**Total:** 12-17 hours

---

## Dependencies

- **ordox-template:** Must be deployed and running
- **Phase 1:** Must be completed (app creation, Dokku deployment)
- **Metro Bundler:** Must support hot reload (already configured)
- **Parse Server:** Must be running for app data

---

## Success Criteria

✅ User can drag-and-drop components in Ordox
✅ Changes appear in iframe within 3 seconds
✅ No manual refresh required
✅ All 30+ components work in preview
✅ Multiple screens can be created and switched
✅ Device frames render correctly
✅ Error states handled gracefully
✅ API key secured (owner-only access)

