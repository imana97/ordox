# Getting Started with Ordox

Ordox lets you build complete mobile apps visually with a full backend included. Design your screens, add app logic with TypeScript, connect to your database, and deploy to production - all from your browser.

## What You Can Build

With Ordox, you can create fully functional mobile apps including:
- User authentication and accounts
- Database-driven content with Parse Server + MongoDB
- Forms and data collection
- Real-time features with Parse LiveQuery
- Social features
- E-commerce functionality
- Custom business logic with TypeScript data stores
- And much more

Your app runs natively on iOS, Android, and Web using React Native and Expo.

## Creating Your Account

### Sign Up Options

You can create an account using:

1. **Email and Password** - Enter your email and create a password (verification email required)
2. **Google** - Sign in with your Google account (instant access)

**Note**: GitHub authentication is not currently available.

### Verify Your Email

If you signed up with email and password, check your inbox for a verification link and click it. Make sure to check your spam folder if you don't see it within a few minutes.

## Free Plan

When you sign up, you automatically get the free plan which includes:

- **2 apps** with unlimited screens each
- **Parse Server + MongoDB** per app in isolated Docker containers
- **100MB cloud storage** for assets (images, files)
- **Ordo AI agent** for conversational app building
- **AI text and image generation** for styles and assets
- **Team collaboration** with email-based permissions
- **Dokku deployment** to custom domains
- **GitHub integration** to push your generated code
- **No credit card required**

No access code or coupon needed - just sign up and start building!

## Creating Your First App

### Step 1: Navigate to Apps Page

After logging in, you'll be on the Apps page where you can see all your apps and create new ones.

### Step 2: Create a New App

1. Click **"+ New App"**
2. Enter a name for your app (e.g., "My First App")
3. Optionally add a description
4. Click **"Create App"**

Behind the scenes, Ordox automatically:
- Creates a unique subdomain for your app
- Sets up an isolated Parse Server instance
- Provisions a MongoDB database
- Configures user authentication
- Creates default permissions (you as owner)

This takes just a few seconds!

### Step 3: The Visual Editor

When you open your app, you see the visual editor with four main areas:

**1. Left Panel - Component Palette**
All the UI components you can add to your app:
- Layout containers (View, ScrollView)
- Navigation (Appbar, Drawer, Menu)
- Form controls (Button, TextInput, Checkbox, etc.)
- Display components (Text, Icon, Avatar, Card)
- Data tables, lists, dialogs
- And 30+ more React Native Paper components

**2. Center - Canvas**
A live preview of your screen in a device frame (iPhone or iPad):
- See exactly how your app will look
- Click to select components
- Drag to reposition
- Real-time rendering with react-native-web

**3. Right Panel - Properties & Files**
- **Properties Tab**: Edit the selected component's settings
  - Change text, colors, sizes
  - Configure behavior and events
  - Add custom styles with AI assistance
- **Files Tab**: Manage screens, data stores, and custom components

**4. Bottom Panel - Ordo AI Agent**
Your conversational AI assistant for building apps. Just describe what you want to build and Ordo helps you create it.

## Building Your First Screen

### Add a Container

1. From the Component Palette, drag **"View"** onto the canvas
2. This creates a container to hold other components
3. Select it and adjust padding in Properties if needed

### Add Content

1. Drag **"Text"** component inside the View
2. Select the Text component
3. In Properties, change the text to "Welcome to My App"
4. Adjust font size, color, and alignment

### Add a Button

1. Drag **"Button"** below the Text
2. Select the button
3. Change the button text to "Get Started"
4. Choose a mode (contained, outlined, text)
5. Set the button color

### Preview Your Work

Your changes save automatically every second. What you see in the canvas is exactly what users will see on their devices.

### Try the Ordo AI Agent

1. Click the **AI icon** in the bottom right
2. Type: "Add a Card with a title and some content"
3. Ordo will help you add and configure the components
4. Continue the conversation to refine your screen

## Adding More Screens

Apps typically need multiple screens (Login, Home, Profile, Settings, etc.).

### Create a New Screen

1. Click the **folder icon** in the Files panel (right side)
2. Click **"+ New Screen"**
3. Enter a screen name (e.g., "Profile")
4. Click **"Create"**

### Switch Between Screens

In the Files panel, click on any screen name to edit it. Each screen is independent with its own component tree.

### Screen Navigation

To navigate between screens in your app:
1. Add a Button component
2. Select the button
3. In Properties > Events tab
4. Add an `onPress` event
5. Write: `navigation.navigate('Profile')`

Learn more in the **Navigation** documentation.

## Using Data Stores

Data stores let you add app logic, manage state, and connect to your backend database.

### Create a Data Store

1. In the Files panel, go to the **Data Stores** section
2. Click **"+ New Store"**
3. Name it (e.g., "UserStore")
4. Write your TypeScript code using MobX patterns

Example:
```typescript
import { makeObservable, observable, action } from 'mobx';

class UserStore {
  @observable username = '';
  @observable isLoggedIn = false;

  constructor() {
    makeObservable(this);
  }

  @action setUsername(name: string) {
    this.username = name;
  }

  @action login() {
    this.isLoggedIn = true;
  }
}

export const userStore = new UserStore();
```

### Use in Components

1. Select a component
2. In Properties, bind properties to store values
3. Example: Bind a Text component's children to `userStore.username`

Learn more in the **Data Stores** documentation.

## Working with Assets

Upload images and other files for use in your app.

### Upload an Asset

1. Go to **Settings** > **Assets** tab
2. Click **"Upload Asset"**
3. Select an image file
4. The file uploads to S3 and becomes available

### Use in Components

1. Add an **Avatar.Image** or **Card.Cover** component
2. In Properties, select your uploaded image
3. The image URL is automatically configured

Your free plan includes 100MB of storage.

## Collaborating with Others

Share your app with team members or clients.

### Grant Access

1. Go to **Settings** > **Permissions** tab
2. Click **"Add Permission"**
3. Enter their email address
4. Choose permission level:
   - **View**: Can see the app but not edit
   - **Edit**: Can modify screens, assets, themes, data stores
   - **Owner**: Full control (you only)
5. Click **"Grant"**

They'll receive an email invitation and can access the app after logging in.

### Remove Access

In the Permissions tab, click the delete icon next to any user to revoke their access.

Learn more in the **Permissions** documentation.

## Deploying Your App

When you're ready to make your app live:

1. Go to **Settings** > **Deployment** tab
2. Configure your subdomain (e.g., "myapp" for myapp.ordox.dev)
3. Click **"Deploy"**
4. Wait a few minutes for the build
5. Your app is live!

You can also:
- Use a custom domain
- Export IPA for iOS App Store
- Export APK for Google Play Store
- Push code to GitHub

Learn more in the **Deployment** documentation.

## Next Steps

Now that you know the basics:

1. **Explore Components** - Try all 30+ React Native Paper components
2. **Learn Data Stores** - Build app logic with TypeScript
3. **Customize Themes** - Change colors and styling for your brand
4. **Use AI Features** - Let Ordo and AI assist your development
5. **Deploy** - Make your app live for users

Check out the other documentation sections for detailed guides on each feature.

## Getting Help

- **Ordo AI Agent**: Ask questions directly in the editor
- **Documentation**: Browse all guides in the Docs menu
- **Support**: Email support@ordox.dev

Welcome to Ordox! 🎉
