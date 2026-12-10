/**
 * AppDataStore Cloud Hooks
 * Handles data store validation
 * Note: ACLs are set by the frontend using role-based permissions
 */

/// <reference path="../types.d.ts" />

/**
 * beforeSave: AppDataStore
 * - Validate TypeScript code structure
 * - Ensure name is PascalCase
 */
Parse.Cloud.beforeSave('AppDataStore', async (request) => {
  const dataStore = request.object;
  const user = request.user;
  
  // Skip user check for master key operations (e.g., publishDataStore cloud function)
  if (!user && !request.master) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in to manage data stores');
  }
  
  // Validate name is PascalCase
  const name = dataStore.get('name');
  if (name) {
    const pascalCaseRegex = /^[A-Z][a-zA-Z0-9]*$/;
    if (!pascalCaseRegex.test(name)) {
      throw new Parse.Error(
        Parse.Error.VALIDATION_ERROR,
        'Store name must be PascalCase (e.g., UserStore, CartStore)'
      );
    }
  }
  
  // Set default status if not provided
  if (!dataStore.get('status')) {
    dataStore.set('status', 'draft');
  }
  
  // ACL is set by the frontend with role-based permissions
});

/**
 * afterSave: AppDataStore
 * - Log data store changes
 */
Parse.Cloud.afterSave('AppDataStore', async (request) => {
  const dataStore = request.object;
  const isNew = !request.original;
  
  if (isNew) {
    console.log(`New data store created: ${dataStore.get('name')}`);
  } else {
    const oldStatus = request.original?.get('status');
    const newStatus = dataStore.get('status');
    
    if (oldStatus !== 'published' && newStatus === 'published') {
      console.log(`Data store published: ${dataStore.get('name')}`);
    }
  }
});
