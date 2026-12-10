/**
 * Memory Tool Handler for the Ordo-Builder Agent
 * Handles client-side memory tool operations for cross-session learning
 * 
 * Memory files are stored per-app in Parse/S3:
 * - Path: memories/{appId}/{filename}.md
 * 
 * Operations:
 * - list_directory: List files in /memories for app
 * - read_file: Read memory file content
 * - write_file: Create/update memory file
 * - delete_file: Remove memory file
 */

/// <reference path="../../../types.d.ts" />

import { setAppACL } from '../../../utils/roleHelper';

// Memory file class for storing agent memories per app
const MEMORY_CLASS = 'AgentMemory';

/**
 * List memory files for an app
 */
Parse.Cloud.define('agentMemoryList', async (request) => {
  const { appId } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!appId) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID is required');
  }

  // Get app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });

  // Check access
  const isOwner = app.get('owner').id === user.id;
  if (!isOwner) {
    const permQuery = new Parse.Query('AppPermission');
    permQuery.equalTo('app', app);
    permQuery.equalTo('userEmail', user.get('email'));
    const permission = await permQuery.first({ useMasterKey: true });
    if (!permission) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'No access to this app');
    }
  }

  // Query memory files for this app
  const memoryQuery = new Parse.Query(MEMORY_CLASS);
  memoryQuery.equalTo('app', app);
  memoryQuery.select(['filename', 'description', 'createdAt', 'updatedAt']);
  memoryQuery.ascending('filename');
  const memories = await memoryQuery.find({ useMasterKey: true });

  return {
    success: true,
    files: memories.map((m) => ({
      id: m.id,
      filename: m.get('filename'),
      description: m.get('description'),
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
    })),
  };
});

/**
 * Read a memory file
 */
Parse.Cloud.define('agentMemoryRead', async (request) => {
  const { appId, filename } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!appId || !filename) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID and filename are required');
  }

  // Get app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });

  // Check access
  const isOwner = app.get('owner').id === user.id;
  if (!isOwner) {
    const permQuery = new Parse.Query('AppPermission');
    permQuery.equalTo('app', app);
    permQuery.equalTo('userEmail', user.get('email'));
    const permission = await permQuery.first({ useMasterKey: true });
    if (!permission) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'No access to this app');
    }
  }

  // Find the memory file
  const memoryQuery = new Parse.Query(MEMORY_CLASS);
  memoryQuery.equalTo('app', app);
  memoryQuery.equalTo('filename', filename);
  const memory = await memoryQuery.first({ useMasterKey: true });

  if (!memory) {
    return {
      success: false,
      error: `Memory file "${filename}" not found`,
    };
  }

  return {
    success: true,
    filename: memory.get('filename'),
    content: memory.get('content'),
    description: memory.get('description'),
    createdAt: memory.createdAt,
    updatedAt: memory.updatedAt,
  };
});

/**
 * Write a memory file
 */
Parse.Cloud.define('agentMemoryWrite', async (request) => {
  const { appId, filename, content, description } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!appId || !filename || content === undefined) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID, filename, and content are required');
  }

  // Validate filename
  if (!/^[\w\-\.]+$/.test(filename)) {
    throw new Parse.Error(
      Parse.Error.VALIDATION_ERROR,
      'Invalid filename. Use only letters, numbers, underscores, hyphens, and dots.'
    );
  }

  // Get app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });

  // Check edit permission
  const isOwner = app.get('owner').id === user.id;
  let canEdit = isOwner;

  if (!isOwner) {
    const permQuery = new Parse.Query('AppPermission');
    permQuery.equalTo('app', app);
    permQuery.equalTo('userEmail', user.get('email'));
    const permission = await permQuery.first({ useMasterKey: true });
    if (!permission) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'No access to this app');
    }
    canEdit = permission.get('permission') === 'edit';
  }

  if (!canEdit) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Edit permission required');
  }

  // Find existing or create new
  const memoryQuery = new Parse.Query(MEMORY_CLASS);
  memoryQuery.equalTo('app', app);
  memoryQuery.equalTo('filename', filename);
  let memory = await memoryQuery.first({ useMasterKey: true });

  const isNew = !memory;
  if (!memory) {
    const AgentMemory = Parse.Object.extend(MEMORY_CLASS);
    memory = new AgentMemory();
    memory.set('app', app);
    memory.set('filename', filename);
    setAppACL(memory, appId, user.id);
  }

  memory.set('content', content);
  if (description !== undefined) {
    memory.set('description', description);
  }

  await memory.save(null, { useMasterKey: true });

  return {
    success: true,
    action: isNew ? 'created' : 'updated',
    filename: memory.get('filename'),
    id: memory.id,
  };
});

/**
 * Delete a memory file
 */
Parse.Cloud.define('agentMemoryDelete', async (request) => {
  const { appId, filename } = request.params;
  const user = request.user;

  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in');
  }

  if (!appId || !filename) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'App ID and filename are required');
  }

  // Get app
  const appQuery = new Parse.Query('App');
  const app = await appQuery.get(appId, { useMasterKey: true });

  // Check edit permission
  const isOwner = app.get('owner').id === user.id;
  let canEdit = isOwner;

  if (!isOwner) {
    const permQuery = new Parse.Query('AppPermission');
    permQuery.equalTo('app', app);
    permQuery.equalTo('userEmail', user.get('email'));
    const permission = await permQuery.first({ useMasterKey: true });
    if (!permission) {
      throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'No access to this app');
    }
    canEdit = permission.get('permission') === 'edit';
  }

  if (!canEdit) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Edit permission required');
  }

  // Find and delete
  const memoryQuery = new Parse.Query(MEMORY_CLASS);
  memoryQuery.equalTo('app', app);
  memoryQuery.equalTo('filename', filename);
  const memory = await memoryQuery.first({ useMasterKey: true });

  if (!memory) {
    return {
      success: false,
      error: `Memory file "${filename}" not found`,
    };
  }

  await memory.destroy({ useMasterKey: true });

  return {
    success: true,
    action: 'deleted',
    filename,
  };
});

