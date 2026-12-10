# Assets and Images

Upload and manage images, icons, and other files for your app.

## Viewing Your Assets

### From the Editor

1. Click on any component with an image property (like Image or Avatar)
2. In the Properties panel, click the **image picker**
3. Browse your uploaded assets

### From Resources

1. Click **"Resources"** in the top navigation
2. Select the **Assets** tab
3. View all your app's assets in a grid or list

![Assets library](screenshots/assets-library.png)
<!-- TODO: Add screenshot of assets page -->

## Uploading Assets

### Upload from Properties

1. Select a component that uses images
2. Find the image property in the Properties panel
3. Click **"Upload"**
4. Select an image from your computer

### Upload from Resources

1. Go to **Resources > Assets**
2. Click **"Upload"**
3. Select one or more files
4. Wait for upload to complete

![Upload button](screenshots/upload-assets.png)
<!-- TODO: Add screenshot of upload interface -->

### Drag and Drop

You can also drag files directly into the Assets page.

## Using Assets in Components

### Image Component

1. Drag an **Image** component to your canvas
2. Select the component
3. In Properties, find the **source** field
4. Click to open the asset picker
5. Select your image

### Avatar Component

1. Add an Avatar component
2. In Properties, find the **source** field
3. Select from your assets or enter a URL

### Card Cover

Many components support cover images:
1. Select a Card component
2. In Properties, find the **cover** section
3. Choose an asset for the cover image

## Storage Limits

Each app has a cloud storage allowance:

| Plan | Storage |
|------|---------|
| Free | 50 MB |

### Checking Storage Usage

1. Go to **Settings** (click your profile)
2. View the storage bar showing used/remaining space

### Managing Storage

If you're running low on storage:
- Delete unused assets
- Use smaller file sizes
- Compress images before uploading

## Deleting Assets

1. Go to **Resources > Assets**
2. Find the asset you want to delete
3. Click the **trash icon** or select and press Delete
4. Confirm deletion

**Warning:** Deleting an asset will break any components using it.

## Supported Formats

| Type | Formats |
|------|---------|
| Images | JPG, PNG, GIF, WebP, SVG |

## Tips for Images

### Optimize File Size
- Use JPG for photos
- Use PNG for graphics with transparency
- Compress images before uploading

### Right Size for the Job
- App icons: 1024x1024 pixels
- Hero images: 1920x1080 pixels
- Thumbnails: 200x200 pixels
- Use the smallest size that looks good

### AI-Generated Images

You can also create images using AI:
1. Click **"Generate Image"** instead of upload
2. Describe what you want
3. The generated image is automatically saved to your assets

See [AI Features](ai-features) for more on image generation.

## Troubleshooting

**Upload failing?**
- Check your storage quota
- Make sure the file format is supported
- Try a smaller file

**Image not showing?**
- Verify the asset was uploaded successfully
- Check that the component source is set correctly
- Refresh the editor

**Asset taking up too much space?**
- Download the original
- Delete it from Ordox
- Compress it and re-upload

## Next Steps

- **[AI Features](ai-features)** - Generate images with AI
- **[Components](components-overview)** - Learn about Image and Avatar components
- **[Themes](themes)** - Style your app's appearance
