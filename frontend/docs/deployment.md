# Publishing Your App

When your app is ready, deploy it to make it available to users. Ordox provides multiple deployment options: web deployment with custom domains, GitHub code export, and app store distribution files.

## Deployment Options

| Option | Description | Free Plan |
|--------|-------------|-----------|
| **Web App (Dokku)** | Deploy to production with a custom subdomain | ✅ Included |
| **Custom Domain** | Use your own domain name | ✅ Included |
| **GitHub** | Push generated code to your repository | ✅ Included |
| **iOS (IPA)** | Export for App Store submission | ✅ Included |
| **Android (APK)** | Export for Play Store submission | ✅ Included |

## Deploying to the Web (Dokku)

Ordox uses Dokku to deploy your app to production in isolated Docker containers. This gives you a live web app that users can access from any browser.

### Step 1: Open Deployment Settings

1. Open your app in the editor
2. Click **"Settings"** in the top bar
3. Go to the **Deployment** tab

### Step 2: Configure Your Subdomain

1. Enter your preferred subdomain (e.g., "myshop" becomes myshop.ordox.dev)
2. Click **"Check Availability"** to see if it's available
3. If taken, try a different subdomain

**Subdomain Rules:**
- Must be lowercase letters, numbers, and hyphens
- Must be 3-30 characters long
- Cannot start or end with a hyphen
- Must be unique across all Ordox apps

### Step 3: Deploy

1. Click **"Deploy to Dokku"**
2. Confirm the deployment
3. Wait for the build process (usually 2-5 minutes)

**What Happens During Deployment:**
- Ordox generates production React Native + Expo code
- Creates a Dockerfile and builds your app
- Pushes to Dokku via Git
- Dokku builds a Docker image
- Deploys to an isolated container
- Configures your subdomain
- Your app goes live!

### Step 4: View Your Live App

Once deployment completes:
1. You'll see a **"View Live App"** button
2. Click it to open your app in a new tab
3. Share this URL with anyone

Your app is now accessible at: `https://yourapp.ordox.dev`

## Deployment Status

The Deployment tab shows your current status:

- **Not Deployed**: App hasn't been deployed yet
- **Pending**: Deployment queued
- **Building**: Docker image being created
- **Deploying**: Pushing to Dokku
- **Live**: App is online and accessible
- **Failed**: Deployment encountered an error (check logs)

### Viewing Logs

If deployment fails:
1. Click **"View Deployment Logs"**
2. Check for errors in the build output
3. Fix issues in your app
4. Try deploying again

Common issues:
- Invalid component configurations
- Missing required props
- Data store errors
- Large asset sizes

## Updating Your Deployed App

After making changes to your app:

1. Save your changes (auto-save handles this)
2. Go to **Settings > Deployment**
3. Click **"Redeploy"**
4. Wait for the new build
5. Your changes are now live

**Important**: Changes are NOT automatically deployed. You must manually redeploy to push updates.

### Deployment Best Practices

- Test thoroughly before deploying
- Use snapshots to save versions before major changes
- Redeploy during low-traffic times if possible
- Check logs after each deployment
- Keep your app name and description updated

## Custom Domains

Want to use your own domain instead of `*.ordox.dev`? You can!

### Step 1: Configure DNS

1. Go to your domain registrar (GoDaddy, Namecheap, etc.)
2. Add a CNAME record:
   - **Host**: `www` (or subdomain of your choice)
   - **Points to**: `your-subdomain.ordox.dev`
   - **TTL**: 3600 (1 hour)
3. Save DNS changes (may take 24-48 hours to propagate)

### Step 2: Configure in Ordox

1. Go to **Settings > Deployment**
2. In the **Custom Domain** section
3. Enter your domain (e.g., `www.myapp.com`)
4. Click **"Add Custom Domain"**
5. Wait for SSL certificate provisioning

### Step 3: Verify

Once DNS propagates and SSL is configured:
- Visit your custom domain
- Your app should load with HTTPS
- Share this URL instead of the Ordox subdomain

**Note**: Keep the Ordox subdomain active as a fallback.

## Pushing Code to GitHub

Export your generated code and push it to a GitHub repository for version control, collaboration, or further customization.

### Step 1: Create GitHub Repository

1. Go to GitHub.com
2. Create a new repository (public or private)
3. Copy the repository URL (e.g., `https://github.com/username/myapp.git`)

### Step 2: Connect in Ordox

1. Go to **Settings > GitHub Integration**
2. Paste your repository URL
3. Enter a GitHub Personal Access Token (PAT) with `repo` scope
4. Click **"Connect Repository"**

### Step 3: Push Code

1. Click **"Generate and Push Code"**
2. Ordox generates your React Native + Expo code
3. Commits and pushes to your GitHub repository
4. View the code on GitHub

**What Gets Pushed:**
- Complete React Native project structure
- All screens as React components
- Data stores as MobX classes
- Custom components
- Theme configuration
- Assets (referenced, not uploaded)
- `package.json` with dependencies
- `app.json` for Expo configuration
- `README.md` with setup instructions

### Step 4: Use the Code

Clone the repository and run locally:

```bash
git clone https://github.com/username/myapp.git
cd myapp
npm install
npm start
```

You can now:
- Modify the code directly
- Add features Ordox doesn't support
- Deploy to your own infrastructure
- Submit to app stores using EAS Build

**Important**: Changes made to the GitHub code are separate from Ordox. If you edit in Ordox and push again, your GitHub changes may be overwritten.

## Exporting for App Stores

Build your app for iOS App Store and Google Play Store.

### iOS App Store (IPA)

**Requirements:**
- Apple Developer Account ($99/year)
- Mac computer with Xcode
- iOS device or simulator for testing

**Steps:**
1. Go to **Settings > Export**
2. Click **"Generate IPA"**
3. Configure app details:
   - Bundle ID (e.g., com.yourcompany.yourapp)
   - Version number
   - App icons
4. Download the IPA file
5. Open in Xcode
6. Configure signing with your Apple Developer account
7. Archive and upload to App Store Connect
8. Submit for review

**Note**: The IPA generation creates a standard Expo/React Native project. You'll need to handle code signing and app store submission separately.

### Android App Store (APK)

**Requirements:**
- Google Play Developer Account ($25 one-time)
- Keystore for signing

**Steps:**
1. Go to **Settings > Export**
2. Click **"Generate APK"**
3. Configure app details:
   - Package name (e.g., com.yourcompany.yourapp)
   - Version code
   - App icons
4. Download the APK file
5. Sign the APK with your keystore
6. Upload to Google Play Console
7. Submit for review

**Recommended**: Use Expo Application Services (EAS Build) for automated building:
```bash
# After pushing code to GitHub
npm install -g eas-cli
eas build --platform all
```

## Expo Configuration

Your app is built with Expo, which simplifies deployment to app stores.

### App.json Settings

Configure in **Settings > App Configuration**:

- **Name**: Display name in app stores
- **Slug**: URL-friendly app identifier
- **Version**: Semantic versioning (1.0.0, 1.1.0, etc.)
- **Orientation**: Portrait, landscape, or both
- **Icon**: App icon (1024x1024 PNG)
- **Splash Screen**: Launch screen settings
- **iOS Settings**: Bundle ID, build number
- **Android Settings**: Package name, version code

### Expo Plugins

Ordox apps support common Expo plugins:
- expo-camera
- expo-location
- expo-notifications
- And more...

Add plugins in **Settings > Packages** and redeploy.

## Deployment Checklist

Before deploying your app:

- [ ] Test all screens thoroughly
- [ ] Verify data stores work correctly
- [ ] Check all navigation flows
- [ ] Test on multiple device sizes
- [ ] Upload all required assets
- [ ] Configure app name and description
- [ ] Set up themes and branding
- [ ] Review permissions and sharing
- [ ] Create a snapshot (backup)
- [ ] Deploy to web first
- [ ] Test the deployed version
- [ ] Fix any issues
- [ ] Redeploy if needed
- [ ] Share with testers
- [ ] Gather feedback
- [ ] Make final adjustments
- [ ] Export for app stores

## Monitoring Your Deployed App

### App Logs

View runtime logs from your deployed app:
1. Go to **Settings > Logs**
2. See real-time logs from users
3. Debug issues in production
4. Monitor API calls and errors

### Usage Analytics

Track how users interact with your app:
- Screen views
- Button clicks
- API requests
- Error rates

**Note**: Analytics configuration coming soon.

## Deployment Limits

### Free Plan

- 2 apps deployed simultaneously
- Unlimited redeploys
- Standard container resources
- Shared infrastructure

### Paid Plans

- More apps
- Dedicated containers
- Custom resources
- Priority support
- Advanced monitoring

## Troubleshooting

### Deployment Fails

**Check:**
1. Component configurations are valid
2. Data stores have no TypeScript errors
3. Assets are within size limits
4. All required props are set

**Solution:**
- Review deployment logs
- Fix reported errors
- Test locally first (code export)
- Try deploying again

### App Not Loading

**Check:**
1. DNS settings (if using custom domain)
2. Deployment status (is it "Live"?)
3. Browser console for errors
4. Network tab for failed requests

**Solution:**
- Wait for DNS propagation (up to 48 hours)
- Redeploy the app
- Clear browser cache
- Try incognito mode

### Custom Domain Issues

**Check:**
1. CNAME record is correct
2. DNS has propagated (use dnschecker.org)
3. SSL certificate is provisioned

**Solution:**
- Wait 24-48 hours for DNS
- Verify CNAME points to correct subdomain
- Contact support if SSL fails

## Getting Help

- **Deployment Logs**: First place to check for errors
- **Ordo AI**: Ask "Why did my deployment fail?"
- **Documentation**: Review this guide
- **Support**: Email support@ordox.dev with deployment URL

Your app deserves to be seen by the world. Deploy with confidence using Ordox! 🚀
