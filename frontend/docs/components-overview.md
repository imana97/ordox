# Components

Ordox includes 30+ ready-to-use components for building your app. Drag them from the palette onto your canvas to add them to your screen.

![Component palette](screenshots/component-palette.png)
<!-- TODO: Add screenshot of component palette -->

## Finding Components

Components are organized into categories in the left panel:

| Category | What's Inside |
|----------|---------------|
| **Layout** | Containers and structure (View, ScrollView) |
| **Data** | Connect to your data stores |
| **Text** | Display text and labels |
| **Input** | Buttons, text fields, checkboxes |
| **Feedback** | Loading indicators, progress bars |
| **Icons** | Icons and avatars |
| **Surfaces** | Cards, dialogs, modals |
| **Navigation** | App bars, menus |
| **Lists** | List items and tables |
| **Custom** | Your saved component combinations |

## Layout Components

### View

The basic building block. Use View to:
- Create sections on your screen
- Group related components together
- Add backgrounds, borders, and spacing
- Control how children are arranged (row, column)

**Tip:** Start every screen with a View as the root container.

### ScrollView

A scrollable container. Use when content is longer than the screen:
- Long forms
- Articles
- Lists of items
- Any content that needs scrolling

## Data Components

### DataProvider

Connects your UI to a data store. Wrap components with DataProvider to:
- Display data from your store
- Update the UI when data changes
- Trigger store actions from buttons

See [Data Stores](data-stores) for details.

### Repeat

Shows the same component multiple times, once for each item in a list. Use for:
- Product grids
- Message lists
- User cards
- Any repeating content

## Custom Components

Save your own component combinations to reuse them.

### Creating a Custom Component

1. Build a component structure (e.g., a card with specific styling)
2. In the Structure panel, click the **save icon** next to the component
3. Enter a name
4. Find it in the **Custom** category

### Using Custom Components

Drag from the Custom category like any other component. The entire structure is added to your canvas.

**Limits:** 5 custom components per app on the free plan.

## Input Components

### Button

Triggers actions when tapped.

**Styles:**
- **Text** - Flat, minimal button
- **Outlined** - Button with border
- **Contained** - Filled button (use for primary action)
- **Elevated** - Button with shadow

### TextInput

For user text entry.

**Styles:**
- **Flat** - Filled background
- **Outlined** - Border only

**Features:**
- Labels and placeholders
- Error messages
- Password hiding
- Multi-line text

### Checkbox

For yes/no choices. Can show:
- Checked
- Unchecked
- Indeterminate (partial selection)

### Switch

Toggle between on and off. Use for settings and preferences.

### RadioButton

Select one option from a group. Use RadioButton.Group to manage multiple options.

### SegmentedButtons

Multiple choice in a row of buttons. User can select one or more.

### Searchbar

Search input with icon. Typically placed at the top of a screen.

## Text Components

### Text

Display text with different styles:
- **Headings** - displayLarge, headlineLarge, titleLarge
- **Body** - bodyLarge, bodyMedium, bodySmall
- **Labels** - labelLarge, labelMedium, labelSmall

Select a variant in the Properties panel to set the text style.

### Badge

Small notification indicator. Show counts or status.

### Divider

Horizontal line to separate content sections.

## Feedback Components

### ActivityIndicator

Spinning loader. Shows something is in progress.

### ProgressBar

Horizontal progress bar. Shows completion percentage.

### Snackbar

Brief message that appears at the bottom of the screen. Use for confirmations and alerts.

## Icons and Avatars

### Icon

Display any of 7,000+ Material Design icons. Search by name in the icon picker.

### IconButton

Icon that works as a button. Tap to trigger an action.

### Avatar.Icon

Circular avatar with an icon inside.

### Avatar.Image

Circular avatar with a photo.

### Avatar.Text

Circular avatar with initials.

## Cards and Surfaces

### Surface

A container with elevation (shadow). Use for cards and raised sections.

### Card

Content card with built-in structure:
- **Card.Title** - Header with title and subtitle
- **Card.Content** - Main content area
- **Card.Cover** - Full-width image
- **Card.Actions** - Buttons at the bottom

### Modal

Overlay that appears above everything. Use for important messages or forms.

### Dialog

Modal dialog with structure:
- **Dialog.Title** - Dialog header
- **Dialog.Content** - Main content
- **Dialog.Actions** - Confirm/cancel buttons

## Navigation Components

### Appbar

Top navigation bar with:
- **Appbar.Header** - Container
- **Appbar.BackAction** - Back button
- **Appbar.Content** - Title
- **Appbar.Action** - Action buttons

### FAB (Floating Action Button)

Circular button that floats over content. Use for the main action on a screen.

### FAB.Group

Expandable FAB with multiple actions.

### Menu

Dropdown menu with options.

### Banner

Important message at the top of the screen.

### Tooltip

Extra information shown when user presses and holds.

## List Components

### List.Item

Single row in a list with:
- Title
- Description
- Left icon or image
- Right action

### List.Accordion

Expandable section that shows/hides content.

### List.Section

Groups list items with an optional header.

### DataTable

Structured data in rows and columns:
- **DataTable.Header** - Column headers
- **DataTable.Row** - Data rows
- **DataTable.Cell** - Individual cells
- **DataTable.Pagination** - Page controls

## Drawer Components

For side navigation:

### Drawer.Item

Navigation link with icon and label.

### Drawer.Section

Groups drawer items with a header.

## Component Rules

Some components have requirements:

| Rule | Examples |
|------|----------|
| Sub-components need a parent | Card.Title must be inside Card |
| Some components must be at root | Modal, Searchbar |
| DataProvider wraps data-bound components | Put DataProvider around components using store data |
| Repeat contains the template | Add one component inside Repeat to repeat it |

If you get an error when dropping a component, check that it's in a valid location.

## Tips

- **Start with View** - Every screen should have a View as the root
- **Use the Structure panel** - See the component hierarchy and select nested items
- **Check Properties** - Every component has customizable settings
- **Style with AI** - Use the AI style generator for quick styling

## Next Steps

- **[Component Reference](components-reference)** - Detailed properties for each component
- **[Data Stores](data-stores)** - Connect components to data
- **[Themes](themes)** - Customize colors and styles
