# Usage Guide

## Getting Started

### Running the Application

1. Install frontend dependencies:
```bash
cd frontend
npm install
```

2. Start the frontend development server:
```bash
npm run dev
```

3. Open your browser to the URL shown (typically http://localhost:5173)

Note: If you need the backend API, follow backend setup instructions in `backend/` folder.

## Interface Overview

The application consists of four main areas:

```plantuml
@startuml
!theme plain

rectangle "Top Bar" as TB {
  [Platform Selector] as PS
  [Clear Canvas] as CC
  [Export Code] as EC
}

rectangle "Main Content" {
  rectangle "Left Sidebar\n(Component Palette)" as CP {
    [Layout]
    [Container]
    [Display]
    [Input]
  }
  
  rectangle "Center Area\n(Canvas)" as CA {
    rectangle "Device Frame" as DF {
      [Drop Zone]
      [Component Tree]
    }
  }
  
  rectangle "Right Sidebar\n(Properties Panel)" as PP {
    [Component Props]
    [Style Settings]
    [Delete Button]
  }
}

@enduml
```

<div align="center">

```plantuml
@startuml
!theme plain

rectangle "Top Bar" as TB {
  [Platform Selector] as PS
  [Clear Canvas] as CC
  [Export Code] as EC
}

rectangle "Main Content" {
  rectangle "Left Sidebar\n(Component Palette)" as CP {
    [Layout]
    [Container]
    [Display]
    [Input]
  }
  
  rectangle "Center Area\n(Canvas)" as CA {
    rectangle "Device Frame" as DF {
      [Drop Zone]
      [Component Tree]
    }
  }
  
  rectangle "Right Sidebar\n(Properties Panel)" as PP {
    [Component Props]
    [Style Settings]
    [Delete Button]
  }
}

@enduml
```

</div>

## Building a Component

### Step 1: Add Layout Container

1. From the **Layout** section in the left sidebar, drag a **View** component to the canvas
2. The View will appear in the device frame

### Step 2: Add Display Components

1. Drag a **Title** component and drop it inside the View
2. Drag a **Paragraph** component below the Title
3. Click on the Title to select it
4. In the right panel, change the text to "Welcome"

### Step 3: Add Interactive Components

1. From the **Input** section, drag a **Button** component
2. Drop it below the Paragraph inside the View
3. Select the Button and edit its properties:
   - Label: "Get Started"
   - Mode: "contained"

### Step 4: Style Components

1. Select any component
2. In the Properties Panel, adjust:
   - **Layout**: width, height, padding, margin
   - **Appearance**: backgroundColor, borderRadius

### Step 5: Create Nested Layouts

1. Drag a **Card** component to the canvas
2. Drop other components inside the Card
3. The Card will automatically wrap children in Card.Content

### Step 6: Export Code

1. Click **Export Code** in the top bar
2. Review the generated React Native code
3. Click **Copy to Clipboard**
4. Paste into your React Native project

## Component Categories

### Layout Components
- **View**: Basic container for other components
- **ScrollView**: Scrollable container

### Container Components
- **Card**: Material Design card with elevation
- **Surface**: Surface with elevation and padding

### Display Components
- **Text**: Basic text display
- **Title**: Larger heading text
- **Paragraph**: Paragraph text styling
- **Divider**: Horizontal line separator

### Input Components
- **Button**: Pressable button with various modes
- **TextInput**: Text input field
- **IconButton**: Icon-only button
- **Switch**: Toggle switch
- **Checkbox**: Checkbox input

## Tips and Tricks

### Nesting Components

Container components (View, ScrollView, Card, Surface) can accept child components:
1. Drag a component over a container
2. The container will highlight when ready to accept the drop
3. Drop the component to nest it inside

### Selecting Components

- Click any component on the canvas to select it
- Selected components show a blue outline
- Selection enables the Properties Panel

### Platform Preview

Switch between iPhone 16 and iPad Air 11" to see how your layout adapts to different screen sizes.

### Clearing the Canvas

Use the "Clear Canvas" button to start fresh. This action requires confirmation.

## Example Workflow

Create a simple login screen:

1. Add a **View** with padding: 20
2. Inside the View, add:
   - **Title** with text "Login"
   - **TextInput** with label "Email"
   - **TextInput** with label "Password" and secureTextEntry enabled
   - **Button** with label "Sign In" and mode "contained"
   - **Button** with label "Forgot Password?" and mode "text"

3. Export the code and integrate into your app!

## Keyboard Shortcuts

Currently, all actions require mouse/touch input. Future versions may include keyboard shortcuts.

## Known Limitations

- Event handlers in generated code are empty functions (implement your logic after export)
- Some advanced React Native Paper props may not be available in the UI
- Styling is limited to common properties; use the generated code for advanced styling

