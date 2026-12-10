# Troubleshooting

Solutions to common issues when building with Ordox.

## Sign In Issues

### Can't Create Account

**Problem:** Sign up not working

**Solutions:**
- Try a different sign-in method (Email, Google, or GitHub)
- Check your internet connection
- Clear your browser cache and try again

### Email Not Verified

**Problem:** "Please verify your email" message

**Solutions:**
- Check your inbox for the verification email
- Check your spam/junk folder
- Click "Resend verification email" to get a new one
- Wait a few minutes and check again

### Access Code Not Working

**Problem:** Code rejected

**Solutions:**
- Check for typos (codes are case-sensitive)
- Make sure the code hasn't expired
- Request a new access code if needed

## App and Screen Issues

### App Not Loading

**Problem:** Blank screen or loading forever

**Solutions:**
- Refresh the page
- Check your internet connection
- Try a different browser
- Clear browser cache and cookies

### Changes Not Saving

**Problem:** Work is lost after refresh

**Solutions:**
- Look for the auto-save indicator (should show "Saved")
- Check your internet connection
- Wait for "Saving..." to complete before closing

### Can't Create New Screen

**Problem:** Add screen button doesn't work

**Solutions:**
- Check if you have edit permission
- Try refreshing the page
- Check for error messages

## Component Issues

### Component Not Appearing

**Problem:** Dragged component doesn't show

**Solutions:**
- Make sure you dropped it inside a valid container (View, ScrollView)
- Check if the screen has a root component
- Some components need a parent (e.g., List.Item needs List.Section)

### Can't Select Component

**Problem:** Click doesn't select

**Solutions:**
- The component might be behind another one
- Try selecting from the Structure panel (left side)
- Check if the component is inside a collapsed group

### Component Looks Wrong

**Problem:** Component doesn't match preview

**Solutions:**
- Some components render differently in the editor vs. real app
- Check your custom styles
- Try removing styles to see the default

## Properties Issues

### Can't Edit Properties

**Problem:** Properties panel is read-only

**Solutions:**
- You might be in View-only mode (check for indicator)
- Make sure you have edit permission
- Select a component first

### Style Not Applying

**Problem:** Changed style but no effect

**Solutions:**
- Some styles only work on certain components
- Check for conflicting styles
- Try the AI style generator for help

## Asset Issues

### Upload Failing

**Problem:** Can't upload images

**Solutions:**
- Check your storage quota (50 MB limit on free plan)
- Make sure the file format is supported (JPG, PNG, GIF, WebP)
- Try a smaller file size

### Image Not Showing

**Problem:** Uploaded image is blank

**Solutions:**
- Wait for upload to complete
- Try refreshing the page
- Re-upload the image

## AI Issues

### AI Not Responding

**Problem:** Chat or generation times out

**Solutions:**
- Wait a moment and try again
- Check your monthly usage limits
- Simplify your request

### AI Generating Wrong Styles

**Problem:** Style doesn't match what you asked

**Solutions:**
- Be more specific in your description
- Include colors, sizes, and effects explicitly
- Try breaking complex requests into smaller parts

### Image Generation Failed

**Problem:** "Failed to generate image" error

**Solutions:**
- Check your monthly image generation limit
- Try a simpler prompt
- Wait a few seconds and retry

## Snapshot Issues

### Can't Create Snapshot

**Problem:** Snapshot button doesn't work

**Solutions:**
- You need edit permission
- Check your internet connection
- Try refreshing the page

### Restore Not Working

**Problem:** Snapshot restore fails

**Solutions:**
- Wait for the restore to complete
- Refresh the page after restore
- Try restoring again

## Deployment Issues

### Deployment Stuck

**Problem:** "Building" status for too long

**Solutions:**
- Deployment can take 5-10 minutes
- Refresh the page to check status
- If stuck for over 30 minutes, try redeploying

### App Not Updating After Deploy

**Problem:** Old version still showing

**Solutions:**
- Clear your browser cache
- Try incognito/private browsing
- Wait a few minutes for CDN to update

### Subdomain Taken

**Problem:** Wanted subdomain not available

**Solutions:**
- Try adding numbers or words
- Use your brand name variations
- Subdomains are first-come, first-served

## Data Store Issues

### Store Not Publishing

**Problem:** Publish button shows error

**Solutions:**
- Check for syntax errors in your blocks
- Make sure all required fields are filled
- Review the error message for specifics

### DataProvider Not Working

**Problem:** Connected components not updating

**Solutions:**
- Verify the store is published
- Check the storeName matches exactly
- Make sure components are inside the DataProvider

## General Tips

### Clear Your Cache

Many issues are solved by clearing browser data:
1. Open browser settings
2. Find "Clear browsing data"
3. Select "Cached images and files"
4. Clear and refresh Ordox

### Try a Different Browser

If issues persist:
- Try Chrome, Firefox, Safari, or Edge
- Ordox works best on modern browsers
- Disable browser extensions that might interfere

### Check Your Connection

A stable internet connection is required:
- Auto-save needs connectivity
- AI features need internet
- Deployment requires sustained connection

### Contact Support

If nothing helps:
- Use the AI chat to describe your issue
- Check for announcements about known issues
- Reach out through the app's help options

## Next Steps

- **[Getting Started](getting-started)** - Review the basics
- **[AI Features](ai-features)** - Get AI help with problems
- **[Snapshots](snapshots)** - Recover from mistakes
