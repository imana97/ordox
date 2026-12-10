# Themes and Styling

Customize how your app looks with themes and component styles.

## Understanding Themes

A theme controls your app's overall look:
- **Primary color** - Main brand color (buttons, highlights)
- **Secondary color** - Supporting color
- **Background color** - Screen backgrounds
- **Text colors** - Headings and body text
- **Surface colors** - Cards and containers

Changing the theme updates the entire app at once.

## Choosing a Theme

### Built-in Themes

Ordox includes several ready-made themes:

1. Click the **palette icon** in the top toolbar
2. Browse available themes
3. Click to preview
4. Select **"Apply"** to use it

![Theme selector](screenshots/theme-selector.png)
<!-- TODO: Add screenshot of theme picker -->

### Light and Dark Mode

Toggle between light and dark mode:

1. Click the **sun/moon icon** in the toolbar
2. Your app switches between modes
3. Users will see this mode by default

## Creating Custom Themes

### Step 1: Open Theme Editor

1. Click the **palette icon**
2. Click **"Create Theme"**
3. Enter a name for your theme

![Theme editor](screenshots/theme-editor.png)
<!-- TODO: Add screenshot of theme editor -->

### Step 2: Choose Colors

Pick colors for each element:

| Element | What It Affects |
|---------|-----------------|
| Primary | Main buttons, links, active states |
| Secondary | Secondary buttons, accents |
| Background | Screen backgrounds |
| Surface | Cards, dialogs, menus |
| Error | Error messages, destructive actions |

Use the color picker or enter hex codes directly.

### Step 3: Preview and Save

- The preview shows how your app will look
- Make adjustments until you're happy
- Click **"Save"** to keep your theme

## Styling Individual Components

Beyond themes, you can style each component:

### Using the Style Tab

1. Select a component on the canvas
2. Go to the **Style** tab in Properties
3. Adjust settings like:
   - Background color
   - Text color
   - Padding and margins
   - Border radius
   - Shadows

![Style tab](screenshots/style-tab.png)
<!-- TODO: Add screenshot of style tab -->

### AI Style Generation

Let AI write styles for you:

1. Select a component
2. In the Style tab, click the **magic wand**
3. Describe what you want: "rounded blue button with shadow"
4. AI generates the style

See [AI Features](ai-features) for more details.

## Style Priority

Styles are applied in this order (later overrides earlier):

1. **Theme defaults** - Base colors and styles
2. **Component defaults** - Built-in component styling
3. **Your custom styles** - What you set in the Style tab

So your custom styles always win.

## Tips for Good Design

### Use Your Theme Colors

Reference theme colors instead of hard-coded values:
- Components using theme colors update automatically when you change themes
- Keeps your app consistent

### Maintain Contrast

Make sure text is readable:
- Dark text on light backgrounds
- Light text on dark backgrounds
- Test both light and dark modes

### Keep It Simple

- Stick to 2-3 main colors
- Use consistent spacing
- Match your brand guidelines

### Test on Different Devices

Preview your app on different screen sizes:
- Click the device selector in the canvas
- Check iPhone, iPad, and different Android sizes

## Common Styling Tasks

### Making a Button Stand Out

1. Select the button
2. In Style tab, adjust:
   - Background: Use primary color
   - Text: Use contrasting color
   - Border radius: Round the corners
   - Shadow: Add subtle depth

### Creating a Card

1. Add a Surface or Card component
2. Style with:
   - Background: Surface color
   - Padding: 16px all around
   - Border radius: 8px
   - Shadow: Subtle elevation

### Styling Text

1. Select the Text component
2. Adjust:
   - Font size: Match your hierarchy
   - Font weight: Bold for headings
   - Color: Theme text color
   - Line height: For readability

## Troubleshooting

**Colors not changing?**
- Make sure you saved the theme
- Check if component has override styles

**Theme not applying to component?**
- The component might have custom styles set
- Clear custom styles to use theme defaults

**Dark mode looks wrong?**
- Test both modes when designing
- Make sure text contrasts with backgrounds

## Next Steps

- **[Components](components-overview)** - Learn about all available components
- **[AI Features](ai-features)** - Generate styles with AI
- **[Deployment](deployment)** - Publish your styled app
