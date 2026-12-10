# AI Features

Ordox includes powerful AI features to accelerate your app development. Meet Ordo, your AI assistant, and use AI to generate styles and images - all included in your plan.

## Ordo AI Agent

Ordo is your conversational AI partner for building apps. Instead of learning tools and clicking through menus, just tell Ordo what you want to build and it helps you create it.

### Opening Ordo

Click the **AI chat icon** (robot face) in the bottom right corner of the editor to open the Ordo panel.

### What Ordo Can Do

Ordo understands your app context and can:

- **Add Components**: "Add a login form with email and password fields"
- **Modify Screens**: "Make this button bigger and blue"
- **Explain Features**: "How do I connect this to my database?"
- **Generate Code**: "Create a data store for managing user profiles"
- **Fix Issues**: "Why isn't my button showing up?"
- **Provide Guidance**: "What's the best way to build a settings screen?"

### How to Use Ordo

1. **Open the chat panel** by clicking the AI icon
2. **Describe what you want** in natural language
3. **Review Ordo's suggestions** and tool calls
4. **Approve or modify** the actions
5. **Continue the conversation** to refine

### Example Conversations

**Building a Login Screen:**
```
You: I need a login screen with email, password, and a login button

Ordo: I'll create a login screen for you with:
- A View container with proper padding
- TextInput for email
- TextInput for password (secure)
- A Button to submit
- Proper styling and layout

Would you like me to add this?

You: Yes, and make the button blue

Ordo: Done! I've added the login form and made the button blue with primary color.
```

**Creating Data Stores:**
```
You: Create a data store to manage a shopping cart

Ordo: I'll create a CartStore with:
- Array to hold cart items
- Methods to add/remove items
- Calculate total price
- Clear cart

Should I proceed?

You: Yes please

Ordo: CartStore created! You can now use it in your components by binding to cartStore.
```

### Tips for Better Results

- **Be specific**: Instead of "make it look better", say "make the text larger and add more padding"
- **One task at a time**: Break complex requests into steps
- **Provide context**: Mention what you're trying to achieve
- **Review before approving**: Check Ordo's suggestions before accepting

### Ordo's Capabilities

Ordo can access and manipulate:
- Your component tree (add, modify, delete components)
- Data stores (create, update TypeScript code)
- App settings and configuration
- Assets and images
- Your app's Parse Server and database schema

### Conversation History

Your conversations with Ordo are saved per app. When you return, Ordo remembers the context of your project.

### Usage Limits

The free plan includes:
- Unlimited conversations with Ordo
- Plan-limited AI model usage (DeepSeek or other models)
- Fair use policy applies

## Style Generation

Let AI write component styles for you using natural language prompts.

### How to Use

1. **Select a component** on the canvas
2. **Open Properties panel** on the right
3. **Go to the Style tab**
4. **Click the magic wand icon** (AI button)
5. **Describe the style you want**
6. **AI generates the React Native style code**
7. **Review and apply** the generated styles

### Example Prompts

**Buttons:**
- "rounded blue button with white text and shadow"
- "large red button with bold text"
- "outlined green button with no fill"

**Cards:**
- "white card with gray border and rounded corners"
- "elevated card with shadow and padding"

**Text:**
- "large bold heading in dark gray"
- "small italic subtitle in light gray"
- "centered white text with shadow"

**Containers:**
- "flex column with centered items and blue background"
- "horizontal row with space between and padding"

### Tips for Better Results

- **Be specific about colors**: Use color names or hex codes
- **Mention sizes**: "large", "small", "24px font size"
- **Include effects**: "with shadow", "with border", "rounded corners"
- **Reference positions**: "centered", "aligned right", "space between"

### What AI Can Generate

AI can create styles for:
- Colors (background, text, border)
- Sizing (width, height, padding, margin)
- Typography (font size, weight, style)
- Layout (flex, alignment, positioning)
- Effects (shadows, borders, opacity)
- Transforms (rotation, scale)

### Editing Generated Styles

After AI generates styles, you can:
- Manually edit the code in the style editor
- Generate again with a different prompt
- Combine multiple AI generations
- Add your own custom styles

## Image Generation

Create custom images for your app using AI - no design tools needed.

### How to Use

1. **Go to Settings** > **Assets** tab
2. **Click "Generate Image"**
3. **Describe the image** you want
4. **Choose image size** (square, portrait, landscape)
5. **Click "Generate"**
6. **Wait a few seconds** for the AI to create it
7. **Image automatically uploads** to your S3 storage
8. **Use the image** in your components

### Example Prompts

**App Icons:**
- "modern blue mobile app icon with a stylized letter M"
- "gradient purple icon with a shopping cart symbol"

**Backgrounds:**
- "abstract geometric pattern in pastel colors"
- "soft gradient from blue to purple"

**Illustrations:**
- "friendly robot character in flat design style"
- "minimalist mountain landscape at sunset"

**UI Elements:**
- "3D button with glass morphism effect"
- "colorful confetti celebration graphic"

### Image Specifications

- **Powered by**: Fal.ai (Flux model)
- **Quality**: High-resolution, suitable for mobile apps
- **Formats**: PNG with transparency support
- **Usage**: Automatically saved to your S3 storage
- **Limits**: 100 images per month on free plan

### Using Generated Images

After generation, your image appears in the Assets list. To use it:

1. **Add an image component** (Avatar.Image, Card.Cover, etc.)
2. **Select your generated image** from the assets dropdown
3. **The image URL is automatically configured**

You can also:
- Download the image
- Delete it if not needed
- Regenerate with a different prompt

### Tips for Better Images

- **Be descriptive**: More details = better results
- **Specify style**: "flat design", "3D render", "watercolor", "minimalist"
- **Mention colors**: "blue and white", "pastel rainbow", "dark mode friendly"
- **Set the mood**: "playful", "professional", "elegant", "modern"
- **Reference examples**: "like iOS icons", "similar to Material Design"

## AI Model Configuration

Ordox uses different AI models for different tasks.

### Text Generation (Styles, Code, Ordo)
- Default: DeepSeek (fast and affordable)
- Alternative: GPT-4, Claude, or other OpenRouter models
- Configurable in **Settings** > **AI Configuration**

### Image Generation
- Model: Fal.ai Flux
- Not configurable (optimized for quality)

### Usage Tracking

View your AI usage in **Settings** > **Usage**:
- Text generations used this month
- Image generations used this month
- Remaining quota for your plan

### Upgrading

Need more AI generations? Paid plans offer:
- Higher monthly limits
- Access to premium models
- Priority processing

## Best Practices

### For Ordo Conversations

1. **Start simple**: Begin with basic requests
2. **Build incrementally**: Add features one at a time
3. **Be clear**: Use specific language
4. **Review results**: Check what Ordo creates before proceeding
5. **Ask questions**: Ordo can explain anything about your app

### For Style Generation

1. **Select the right component**: Make sure you're styling what you intend
2. **Use clear descriptions**: Specific prompts work better
3. **Iterate**: Generate, review, refine
4. **Combine with manual edits**: AI + your touch = perfect result

### For Image Generation

1. **Plan ahead**: Know what image you need before generating
2. **Be specific about style**: Match your app's aesthetic
3. **Consider usage**: Where will this image appear? Size appropriately
4. **Iterate if needed**: First result not perfect? Try a different prompt

## Limitations

### What AI Can't Do

- **Understand vague requests**: "Make it better" won't work well
- **Read your mind**: Be explicit about what you want
- **Fix everything**: Some issues require manual intervention
- **Generate perfect code every time**: Review and test AI output

### Privacy and Data

- Your prompts and app data are processed through our AI proxy
- We don't train models on your data
- Conversations are stored encrypted in your Parse database
- You can delete conversation history anytime

## Getting Help with AI Features

- **Experiment**: Try different prompts to see what works
- **Ask Ordo**: Ordo can explain its own capabilities
- **Check documentation**: Browse other docs for non-AI help
- **Contact support**: Email support@ordox.dev for issues

The more you use AI features in Ordox, the faster you'll build amazing apps! 🤖✨
