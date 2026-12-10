/**
 * Permission Cloud Functions
 * Handles role-based permission management for apps
 */

/// <reference path="../types.d.ts" />

import { getWriteRoleName, getReadRoleName } from '../utils/roleHelper';

/**
 * Grant permission to a user for an app
 * - Finds user by email
 * - Adds user to appropriate roles based on permission level
 * - Creates AppPermission record
 */
Parse.Cloud.define('grantPermission', async (request) => {
  const { appId, userEmail, permission } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId || !userEmail || !permission) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId, userEmail, and permission are required');
  }
  
  if (!['view', 'edit'].includes(permission)) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'permission must be "view" or "edit"');
  }
  
  // Get the app and verify ownership
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can grant permissions');
  }
  
  // Check if permission already exists
  const existingQuery = new Parse.Query('AppPermission');
  existingQuery.equalTo('app', app);
  existingQuery.equalTo('userEmail', userEmail.toLowerCase());
  const existing = await existingQuery.first({ useMasterKey: true });
  
  if (existing) {
    throw new Parse.Error(Parse.Error.DUPLICATE_VALUE, 'Permission already exists for this user');
  }
  
  // Find the user by email (if they exist)
  const targetUserQuery = new Parse.Query(Parse.User);
  targetUserQuery.equalTo('email', userEmail.toLowerCase());
  const targetUser = await targetUserQuery.first({ useMasterKey: true });
  
  // Get roles
  const writeRoleName = getWriteRoleName(appId);
  const readRoleName = getReadRoleName(appId);
  
  const writeRoleQuery = new Parse.Query('_Role');
  writeRoleQuery.equalTo('name', writeRoleName);
  const writeRole = await writeRoleQuery.first({ useMasterKey: true });
  
  const readRoleQuery = new Parse.Query('_Role');
  readRoleQuery.equalTo('name', readRoleName);
  const readRole = await readRoleQuery.first({ useMasterKey: true });
  
  if (!writeRole || !readRole) {
    throw new Parse.Error(Parse.Error.OBJECT_NOT_FOUND, 'App roles not found');
  }
  
  // Add user to roles if they exist
  if (targetUser) {
    if (permission === 'edit') {
      // Editor: add to both write and read roles
      writeRole.getUsers().add(targetUser);
      readRole.getUsers().add(targetUser);
    } else {
      // Viewer: add to read role only
      readRole.getUsers().add(targetUser);
    }
    
    await Parse.Object.saveAll([writeRole, readRole], { useMasterKey: true });
  }
  
  // Create permission record
  const AppPermission = Parse.Object.extend('AppPermission');
  const permissionRecord = new AppPermission();
  permissionRecord.set('app', app);
  permissionRecord.set('userEmail', userEmail.toLowerCase());
  permissionRecord.set('permission', permission);
  permissionRecord.set('grantedBy', user);
  permissionRecord.set('status', targetUser ? 'accepted' : 'invited');
  
  // Set ACL - owner and grantee can read, only owner can write
  const acl = new Parse.ACL();
  acl.setReadAccess(user.id, true);
  acl.setWriteAccess(user.id, true);
  if (targetUser) {
    acl.setReadAccess(targetUser.id, true);
  }
  permissionRecord.setACL(acl);
  
  await permissionRecord.save(null, { useMasterKey: true });
  
  // Add to app's permissions relation
  const permissionsRelation = app.relation('permissions');
  permissionsRelation.add(permissionRecord);
  await app.save(null, { useMasterKey: true });
  
  return {
    id: permissionRecord.id,
    userEmail: permissionRecord.get('userEmail'),
    permission: permissionRecord.get('permission'),
    status: permissionRecord.get('status'),
    createdAt: permissionRecord.createdAt
  };
});

/**
 * Update permission level for a user
 * - Changes user's role membership based on new permission level
 * - Updates AppPermission record
 */
Parse.Cloud.define('updatePermission', async (request) => {
  const { appId, permissionId, permission } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId || !permissionId || !permission) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId, permissionId, and permission are required');
  }
  
  if (!['view', 'edit'].includes(permission)) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'permission must be "view" or "edit"');
  }
  
  // Get the app and verify ownership
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can update permissions');
  }
  
  // Get permission record
  const permissionQuery = new Parse.Query('AppPermission');
  const permissionRecord = await permissionQuery.get(permissionId, { useMasterKey: true });
  
  const oldPermission = permissionRecord.get('permission');
  if (oldPermission === permission) {
    // No change needed
    return {
      id: permissionRecord.id,
      userEmail: permissionRecord.get('userEmail'),
      permission: permissionRecord.get('permission'),
      status: permissionRecord.get('status')
    };
  }
  
  // Find the target user
  const userEmail = permissionRecord.get('userEmail');
  const targetUserQuery = new Parse.Query(Parse.User);
  targetUserQuery.equalTo('email', userEmail);
  const targetUser = await targetUserQuery.first({ useMasterKey: true });
  
  if (targetUser) {
    // Get roles
    const writeRoleName = getWriteRoleName(appId);
    const readRoleName = getReadRoleName(appId);
    
    const writeRoleQuery = new Parse.Query('_Role');
    writeRoleQuery.equalTo('name', writeRoleName);
    const writeRole = await writeRoleQuery.first({ useMasterKey: true });
    
    const readRoleQuery = new Parse.Query('_Role');
    readRoleQuery.equalTo('name', readRoleName);
    const readRole = await readRoleQuery.first({ useMasterKey: true });
    
    if (writeRole && readRole) {
      if (permission === 'edit') {
        // Upgrading to editor: add to write role (already in read)
        writeRole.getUsers().add(targetUser);
      } else {
        // Downgrading to viewer: remove from write role
        writeRole.getUsers().remove(targetUser);
      }
      
      await Parse.Object.saveAll([writeRole, readRole], { useMasterKey: true });
    }
  }
  
  // Update permission record
  permissionRecord.set('permission', permission);
  await permissionRecord.save(null, { useMasterKey: true });
  
  return {
    id: permissionRecord.id,
    userEmail: permissionRecord.get('userEmail'),
    permission: permissionRecord.get('permission'),
    status: permissionRecord.get('status')
  };
});

/**
 * Revoke permission for a user
 * - Removes user from all app roles
 * - Deletes AppPermission record
 */
Parse.Cloud.define('revokePermission', async (request) => {
  const { appId, permissionId } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId || !permissionId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId and permissionId are required');
  }
  
  // Get the app and verify ownership
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can revoke permissions');
  }
  
  // Get permission record
  const permissionQuery = new Parse.Query('AppPermission');
  const permissionRecord = await permissionQuery.get(permissionId, { useMasterKey: true });
  
  // Find the target user
  const userEmail = permissionRecord.get('userEmail');
  const targetUserQuery = new Parse.Query(Parse.User);
  targetUserQuery.equalTo('email', userEmail);
  const targetUser = await targetUserQuery.first({ useMasterKey: true });
  
  if (targetUser) {
    // Get roles and remove user from both
    const writeRoleName = getWriteRoleName(appId);
    const readRoleName = getReadRoleName(appId);
    
    const writeRoleQuery = new Parse.Query('_Role');
    writeRoleQuery.equalTo('name', writeRoleName);
    const writeRole = await writeRoleQuery.first({ useMasterKey: true });
    
    const readRoleQuery = new Parse.Query('_Role');
    readRoleQuery.equalTo('name', readRoleName);
    const readRole = await readRoleQuery.first({ useMasterKey: true });
    
    if (writeRole) {
      writeRole.getUsers().remove(targetUser);
      await writeRole.save(null, { useMasterKey: true });
    }
    
    if (readRole) {
      readRole.getUsers().remove(targetUser);
      await readRole.save(null, { useMasterKey: true });
    }
  }
  
  // Remove from app's permissions relation
  const permissionsRelation = app.relation('permissions');
  permissionsRelation.remove(permissionRecord);
  await app.save(null, { useMasterKey: true });
  
  // Delete permission record
  await permissionRecord.destroy({ useMasterKey: true });
  
  return { success: true };
});

/**
 * Accept pending permission invitation
 * Called when a user logs in and has pending invitations
 */
Parse.Cloud.define('acceptPermissionInvitation', async (request) => {
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  const userEmail = user.get('email');
  if (!userEmail) {
    return { accepted: 0 };
  }
  
  // Find all pending invitations for this user's email
  const invitationsQuery = new Parse.Query('AppPermission');
  invitationsQuery.equalTo('userEmail', userEmail.toLowerCase());
  invitationsQuery.equalTo('status', 'invited');
  invitationsQuery.include('app');
  const invitations = await invitationsQuery.find({ useMasterKey: true });
  
  let acceptedCount = 0;
  
  for (const invitation of invitations) {
    try {
      const app = invitation.get('app');
      if (!app) continue;
      
      const appId = app.id;
      const permission = invitation.get('permission');
      
      // Get roles
      const writeRoleName = getWriteRoleName(appId);
      const readRoleName = getReadRoleName(appId);
      
      const writeRoleQuery = new Parse.Query('_Role');
      writeRoleQuery.equalTo('name', writeRoleName);
      const writeRole = await writeRoleQuery.first({ useMasterKey: true });
      
      const readRoleQuery = new Parse.Query('_Role');
      readRoleQuery.equalTo('name', readRoleName);
      const readRole = await readRoleQuery.first({ useMasterKey: true });
      
      if (writeRole && readRole) {
        if (permission === 'edit') {
          writeRole.getUsers().add(user);
          readRole.getUsers().add(user);
        } else {
          readRole.getUsers().add(user);
        }
        
        await Parse.Object.saveAll([writeRole, readRole], { useMasterKey: true });
      }
      
      // Update permission status and add user read access to the permission record
      invitation.set('status', 'accepted');
      const acl = invitation.getACL() || new Parse.ACL();
      acl.setReadAccess(user.id, true);
      invitation.setACL(acl);
      await invitation.save(null, { useMasterKey: true });
      
      acceptedCount++;
    } catch (error) {
      console.error('Error accepting invitation:', error);
    }
  }
  
  return { accepted: acceptedCount };
});

/**
 * Get permissions for an app (owner only)
 */
Parse.Cloud.define('getAppPermissions', async (request) => {
  const { appId } = request.params;
  const user = request.user;
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  
  if (!appId) {
    throw new Parse.Error(Parse.Error.INVALID_QUERY, 'appId is required');
  }
  
  // Get the app and verify ownership
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });
  
  const owner = app.get('owner');
  if (owner.id !== user.id) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Only the owner can view permissions');
  }
  
  // Get all permissions for this app
  const permissionsQuery = app.relation('permissions').query();
  permissionsQuery.include('grantedBy');
  const permissions = await permissionsQuery.find({ useMasterKey: true });
  
  return permissions.map(p => ({
    id: p.id,
    userEmail: p.get('userEmail'),
    permission: p.get('permission'),
    status: p.get('status'),
    grantedBy: p.get('grantedBy')?.get('displayName') || p.get('grantedBy')?.get('email'),
    createdAt: p.createdAt
  }));
});

