# Sharing & Collaboration

Ordox lets you collaborate with others by sharing your apps. Invite team members, clients, or stakeholders to view or edit your apps using email-based permissions.

## Permission Levels

Ordox uses three permission levels:

| Permission | Can View | Can Edit | Can Delete | Can Share | Can Deploy |
|------------|----------|----------|------------|-----------|------------|
| **Owner** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Edit** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **View** | ✅ | ❌ | ❌ | ❌ | ❌ |

### Owner
- Full control over the app
- Can delete the app
- Can manage permissions (grant/revoke access)
- Can deploy to production
- Can modify all settings
- Only one owner per app (the creator)

### Edit
- Can modify screens and components
- Can create/edit/delete data stores
- Can create/edit/delete custom components
- Can upload/delete assets
- Can modify themes
- Cannot delete the app
- Cannot change permissions
- Cannot deploy (but can test)

### View
- Can see all screens and components
- Can see data stores and custom components (read-only)
- Can see assets
- Cannot make any changes
- Useful for stakeholders, clients, or reviewers

## Granting Access

Share your app with others by email:

### Step 1: Open Permissions

1. Open your app in the editor
2. Click **"Settings"** in the top bar
3. Go to the **Permissions** tab

### Step 2: Add a Collaborator

1. Click **"+ Add Permission"**
2. Enter their email address (must match their Ordox account email)
3. Choose permission level: **Edit** or **View**
4. Optionally add a note about why you're sharing
5. Click **"Grant Permission"**

### Step 3: They Receive Access

The person you invited will:
1. Receive an email notification
2. See the shared app in their Apps page when they log in
3. Be able to open and interact with it based on their permission level

**Important**: They must have an Ordox account with that email address. If they don't, they'll need to sign up first.

## Managing Permissions

### View All Collaborators

In the Permissions tab, you'll see a list of everyone with access:
- Their email
- Permission level
- Date granted
- Current status

### Change Permission Level

1. Find the person in the permissions list
2. Click **"Edit"**
3. Change from Edit to View (or vice versa)
4. Click **"Update"**

Permission changes take effect immediately.

### Revoke Access

1. Find the person in the permissions list
2. Click **"Delete"** (trash icon)
3. Confirm the removal

They will:
- Immediately lose access to the app
- No longer see it in their Apps page
- Receive an email notification (optional)

## How Permissions Work

### Role-Based Access Control (RBAC)

Ordox uses Parse Server's role system to manage permissions:
- Each app has two Parse roles: `r-app-{appId}` (read) and `w-app-{appId}` (write)
- Users are added to roles based on their permission level
- The app object has ACL rules that check these roles
- All related objects (screens, assets, etc.) inherit the app's permissions

### Permission Checks

The editor UI adapts based on your permission:

**View-Only Mode:**
- Component palette is disabled (can't drag)
- Properties panel shows "View-only mode" alert
- All edit buttons are disabled
- Delete/duplicate actions are hidden
- Save operations are blocked

**Edit Mode:**
- Full editing capabilities
- Can save changes
- Auto-save works normally
- All panels are interactive

**Owner Mode:**
- Everything Edit has
- Settings tab is accessible
- Permissions management available
- Deployment controls enabled
- Delete app option visible

## Email-Based Invitations

### How It Works

1. You enter an email address
2. Ordox checks if a user exists with that email
3. If yes: Permission is granted immediately
4. If no: An invitation is stored, waiting for them to sign up

### Pending Invitations

If someone hasn't signed up yet:
- The invitation shows as "Pending"
- When they create an account with that email, they automatically get access
- Pending invitations don't count against any limits

### Managing Pending Invitations

You can:
- View pending invitations in the Permissions tab
- Cancel pending invitations before they're accepted
- Resend notification emails

## Collaboration Best Practices

### For Owners

- **Start with View**: Give View access first, upgrade to Edit if needed
- **Communicate**: Let collaborators know what they should work on
- **Use Snapshots**: Create snapshots before letting others edit
- **Monitor Changes**: Check who made what changes
- **Revoke When Done**: Remove access when collaboration ends

### For Collaborators

- **Understand Your Role**: Know whether you can edit or just view
- **Ask Before Major Changes**: Check with the owner before big edits
- **Test Your Changes**: Make sure your edits don't break things
- **Communicate**: Let the owner know what you changed

## Sharing Scenarios

### Client Review

**Scenario**: Show your app to a client for feedback

**Solution**:
1. Grant them **View** permission
2. They can see everything but can't change it
3. They provide feedback via other channels
4. You make changes based on their input
5. Revoke access when project is complete

### Team Development

**Scenario**: Multiple developers working on the same app

**Solution**:
1. Grant **Edit** permission to all developers
2. Use Snapshots to save versions before big changes
3. Communicate about who is working on what
4. Owner reviews and deploys when ready

### Designer Handoff

**Scenario**: A designer creates the UI, developer adds logic

**Solution**:
1. Designer (owner) builds the screens
2. Grant developer **Edit** permission
3. Developer adds data stores and event handlers
4. Designer retains ownership for final approval

## Storage and Permissions

### Asset Storage

- Storage quota is per-user, not per-app
- Collaborators can upload assets (if they have Edit permission)
- Assets uploaded by collaborators count toward their own storage quota
- Owner can see who uploaded each asset

### AI Usage

- AI generation (styles, images, Ordo agent) counts toward the user who uses it
- Each collaborator has their own AI quota
- Owner's quota is not affected by collaborators' AI usage

## Security

### Data Access

- Collaborators can see all app data, including:
  - All screens and components
  - All data stores (code included)
  - All assets
  - All themes
  - Parse Server connection details (if Edit permission)

- Collaborators **cannot** see:
  - Other apps you own
  - Your global settings
  - Your AI keys or configurations
  - Billing information

### Best Practices

- **Only share with trusted individuals**
- **Review code changes** if collaborators edit data stores
- **Use View for sensitive apps** when possible
- **Revoke access promptly** when no longer needed
- **Change Parse keys** if you suspect unauthorized access

## Notifications

Users receive email notifications when:
- They're granted access to an app
- Their permission level changes
- Their access is revoked
- The app they have access to is deleted

Notification settings can be managed in user profile settings.

## Limitations

### Free Plan

- Unlimited collaborators per app
- No limit on number of apps you can be invited to
- All permission levels available

### Paid Plans

Same as free - collaboration is unrestricted on all plans.

## Troubleshooting

### Collaborator Can't See the App

**Check:**
- They signed up with the correct email
- Permission was granted (check Permissions tab)
- They refreshed their Apps page

**Solution:**
- Verify the email in the permissions list
- Resend the invitation
- Ask them to log out and log back in

### Edit Permission Not Working

**Check:**
- Permission level is "Edit" not "View"
- They're looking at the right app
- No browser caching issues

**Solution:**
- Change to View and back to Edit
- Ask them to clear browser cache
- Check browser console for errors

### Can't Remove a Collaborator

**Check:**
- You are the owner (not an editor)
- The person exists in the permissions list

**Solution:**
- Only owners can revoke permissions
- If you're not the owner, ask the owner to remove them

## API and Programmatic Access

Permissions are managed through Parse Server Cloud Functions:

- `grantPermission(appId, email, level)` - Grant access
- `updatePermission(permissionId, level)` - Change level
- `revokePermission(permissionId)` - Remove access
- `getAppPermissions(appId)` - List all permissions

These are used internally by Ordox but are available if you're extending the platform.

## Next Steps

- **[Snapshots](snapshots)** - Save versions before collaborating
- **[Deployment](deployment)** - Learn about owner-only deployment
- **[Data Stores](data-stores)** - Collaborate on app logic

Collaboration makes building apps faster and more fun. Share your work with confidence! 🤝
