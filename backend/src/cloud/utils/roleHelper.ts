/**
 * Role Helper Utilities
 * Provides ACL helpers for role-based access control
 */

/// <reference path="../types.d.ts" />

import type ParseSDK from 'parse/node';

/**
 * Set ACL for an app-related object using role-based permissions
 * 
 * ACL structure:
 * - Owner: read + write
 * - w-app-<appId> role: write only (editors are added to this role)
 * - r-app-<appId> role: read only (viewers are added to this role)
 * 
 * Editors are added to both roles, viewers only to r-app role
 */
export function setAppACL(object: any, appId: string, ownerId: string): void {
  const acl = new Parse.ACL();
  acl.setReadAccess(ownerId, true);
  acl.setWriteAccess(ownerId, true);
  acl.setRoleWriteAccess(`w-app-${appId}`, true);
  acl.setRoleReadAccess(`r-app-${appId}`, true);
  object.setACL(acl);
}

/**
 * Get write role name for an app
 */
export function getWriteRoleName(appId: string): string {
  return `w-app-${appId}`;
}

/**
 * Get read role name for an app
 */
export function getReadRoleName(appId: string): string {
  return `r-app-${appId}`;
}

/** Fetch privileged app fields only for the owner or an editor of this app. */
export async function getAppForEditor(appId: string, user?: InstanceType<typeof ParseSDK.User>): Promise<InstanceType<typeof ParseSDK.Object>> {
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }
  const app = await new Parse.Query('App').get(appId, { useMasterKey: true });
  if (app.get('owner')?.id !== user.id) {
    const permission = await new Parse.Query('AppPermission')
      .equalTo('app', app)
      .equalTo('userEmail', user.get('email'))
      .equalTo('permission', 'edit')
      .first({ useMasterKey: true });
    if (!permission) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Edit permission required');
    }
  }
  return app;
}

