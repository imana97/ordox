# Snapshots

Snapshots let you save a version of your app that you can restore later. Think of them as checkpoints you can return to.

## Why Use Snapshots

- **Before big changes** - Save before redesigning a screen
- **Before sharing** - Create a checkpoint before collaborators edit
- **Track milestones** - Save when you complete a feature
- **Experiment safely** - Try something new knowing you can go back

## Creating a Snapshot

### Step 1: Open Snapshots

1. Open your app
2. Click the **camera icon** in the top toolbar
3. Or go to **Settings > Snapshots**

### Step 2: Create New Snapshot

1. Click **"Create Snapshot"**
2. Enter a name (e.g., "Before redesign", "v1.0 complete")
3. Optionally add a description
4. Click **"Create"**

![Create snapshot](screenshots/create-snapshot.png)
<!-- TODO: Add screenshot of create snapshot dialog -->

The snapshot captures:
- All screens and their components
- Component properties and styles
- Screen settings and layouts

## Viewing Snapshots

1. Click the **camera icon** or go to **Settings > Snapshots**
2. See a list of all your snapshots
3. Each shows the name, date created, and description

![Snapshots list](screenshots/snapshots-list.png)
<!-- TODO: Add screenshot of snapshots list -->

## Restoring a Snapshot

### Step 1: Choose a Snapshot

1. Open the Snapshots panel
2. Find the snapshot you want to restore
3. Click **"Restore"**

### Step 2: Confirm

A dialog asks you to confirm:
- Restoring will replace your current app state
- Consider creating a new snapshot of the current state first

### Step 3: Restore Complete

After confirming:
- Your app returns to the snapshot state
- All screens match how they were when the snapshot was created

## What Gets Restored

| Included | Not Included |
|----------|--------------|
| All screens | Assets (images stay in library) |
| Component tree | Data store data |
| Properties and styles | User accounts |
| Screen settings | App settings |

## Tips

### Name Snapshots Clearly

Good names tell you what the snapshot contains:
- "Before header redesign"
- "Login flow complete"
- "v2.0 ready for review"

Bad names leave you guessing:
- "Snapshot 1"
- "backup"
- "test"

### Create Often

Snapshots are free and take seconds to create. When in doubt, make a snapshot.

### Clean Up Old Ones

After your app is stable, consider deleting old snapshots you no longer need to keep the list manageable.

## Troubleshooting

**Snapshot not restoring?**
- Check your internet connection
- Wait a moment and try again
- Refresh the page

**Can't create snapshot?**
- You need Editor or Owner permission
- Check if you're in view-only mode

**Missing content after restore?**
- Assets are not included in snapshots
- Re-upload any missing images

## Next Steps

- **[Deployment](deployment)** - Publish your app
- **[Sharing](permissions)** - Collaborate with your team
- **[Troubleshooting](troubleshooting)** - More help
