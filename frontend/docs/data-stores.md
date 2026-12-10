# Data Stores

Data stores hold your app's data and logic. Use them to manage user information, app state, and connect your UI to your database.

## What is a Data Store?

A data store is like a container that holds:
- **Data** - Variables like username, item count, or a list of products
- **Actions** - Things your app can do, like "add to cart" or "log in"
- **Computed values** - Calculated results like "total price" or "item count"

When you connect your UI components to a data store, they automatically update when the data changes.

## Creating a Data Store

### Step 1: Open Data Stores

1. Open your app in the editor
2. In the **Files panel** (right side), find the **Data Stores** section
3. Or go to **Settings** > **Data Stores** tab

### Step 2: Create New Store

1. Click **"New Store"**
2. Enter a name (e.g., "ShoppingCart", "UserProfile")
3. Optionally add a description
4. Click **"Create"**

## Writing Store Code

Data stores use TypeScript with MobX for reactive state management. Ordox provides a code editor with TypeScript support, auto-completion, and error checking.

Here's the basic structure:

```typescript
import { makeAutoObservable } from 'mobx';

export class ShoppingCart {
  items: string[] = [];
  total: number = 0;

  constructor() {
    makeAutoObservable(this);
  }

  addItem(item: string) {
    this.items.push(item);
  }

  get itemCount() {
    return this.items.length;
  }
}
```

### Properties

Properties are the data your store holds:

```typescript
// Simple types
username: string = '';
itemCount: number = 0;
isLoggedIn: boolean = false;

// Arrays and objects
items: string[] = [];
user: { name: string; email: string } | null = null;
```

### Actions

Actions modify your store's data:

```typescript
addItem(item: string) {
  this.items.push(item);
}

async fetchUser(userId: string) {
  const response = await fetch(`/api/users/${userId}`);
  this.user = await response.json();
}
```

### Computed Values

Computed values are derived from your data:

```typescript
get itemCount() {
  return this.items.length;
}

get isEmpty() {
  return this.items.length === 0;
}
```

## Publishing Your Store

Before you can use a store in your app, you must publish it. Publishing validates your TypeScript code and makes it available to your components.

1. Write your store code in the Monaco editor
2. Click **"Validate"** to check for TypeScript errors
3. Fix any errors shown
4. Click **"Publish"** when validation passes
5. The store is now compiled and ready to use

**Note**: Only published stores appear in component bindings. Drafts are not accessible.

## Connecting Stores to Your UI

### Using DataProvider

Wrap your components with a **DataProvider** to connect them to a store:

1. Drag **DataProvider** from the component palette
2. Set the **storeName** to your published store
3. Add components inside the DataProvider

### Binding Properties

Connect component properties to store data:

1. Select a component inside a DataProvider
2. Find the property you want to bind (e.g., Text content)
3. Click the **binding icon**
4. Select the store property to bind to

Example: Bind a Text component to `ShoppingCart.itemCount` to show the cart count.

### Calling Actions

Trigger store actions from events:

1. Select a component (e.g., Button)
2. Go to the **Events** tab
3. Add an **onPress** event
4. Choose "Call Store Method"
5. Select the action to call

Example: When button is pressed, call `ShoppingCart.addItem()`.

## Example: Shopping Cart

Here's a complete shopping cart store:

```typescript
import { makeAutoObservable } from 'mobx';

export class ShoppingCart {
  items: { id: string; name: string; price: number }[] = [];

  constructor() {
    makeAutoObservable(this);
  }

  addItem(item: { id: string; name: string; price: number }) {
    this.items.push(item);
  }

  removeItem(id: string) {
    this.items = this.items.filter(item => item.id !== id);
  }

  clearCart() {
    this.items = [];
  }

  get itemCount() {
    return this.items.length;
  }

  get total() {
    return this.items.reduce((sum, item) => sum + item.price, 0);
  }

  get isEmpty() {
    return this.items.length === 0;
  }
}
```

## Tips

- **Keep stores focused** - One store per feature (cart, user, settings)
- **Use clear names** - "addToCart" is better than "add"
- **Start simple** - Add complexity as you need it
- **Publish often** - Publish after each change to test it
- **Use TypeScript types** - Helps catch errors early
- **Ask Ordo** - The AI agent can help you write store logic
- **Test your actions** - Try calling methods from component events

## Troubleshooting

**Store not appearing in DataProvider?**
- Make sure the store is published (not just saved)

**Property not updating in UI?**
- Verify the component is inside a DataProvider
- Check the binding is set correctly

**Action not working?**
- Check the event handler is configured
- Look for errors in the Console panel

## Next Steps

- **[Components](components-overview)** - Learn about DataProvider and Repeat
- **[AI Features](ai-features)** - Get AI help writing store logic
- **[Snapshots](snapshots)** - Save your work before big changes
