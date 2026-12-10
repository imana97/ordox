/**
 * AppCustomComponent Cloud Hooks
 * Handles custom component limits and validation
 * Note: ACLs are set by the frontend using role-based permissions
 */

/// <reference path="../types.d.ts" />

/**
 * Validate property structure
 */
function validateProperty(prop: any): boolean {
  if (!prop || typeof prop !== 'object') return false;
  if (typeof prop.name !== 'string' || !prop.name) return false;
  if (typeof prop.type !== 'string' || !prop.type) return false;
  if (typeof prop.required !== 'boolean') return false;
  
  const validTypes = ['string', 'number', 'boolean', 'date', 'object', 'array', 'function', 'style'];
  if (!validTypes.includes(prop.type)) return false;
  
  return true;
}

/**
 * beforeSave: AppCustomComponent
 * - Check user's maxCustomComponents limit
 * - Validate component structure and properties
 */
Parse.Cloud.beforeSave('AppCustomComponent', async (request) => {
  const component = request.object;
  const user = request.user;
  
  // Allow master key operations (e.g., restore from snapshot)
  if (request.master) {
    return;
  }
  
  if (!user) {
    throw new Parse.Error(Parse.Error.OPERATION_FORBIDDEN, 'Must be logged in to manage custom components');
  }
  
  // For new components, check limit
  if (!request.original) {
    // Get user with plan
    const userWithPlan = await new Parse.Query(Parse.User)
      .include('userPlan')
      .get(user.id, { useMasterKey: true });
    
    const plan = userWithPlan.get('userPlan');
    if (!plan) {
      throw new Parse.Error(Parse.Error.INTERNAL_SERVER_ERROR, 'User plan not found');
    }
    
    const maxComponents = plan.get('maxCustomComponents');
    
    // Count existing components for this user
    // Since components are per-app via relation, we need to count across all apps
    const appsQuery = new Parse.Query('App');
    appsQuery.equalTo('owner', user);
    const apps = await appsQuery.find({ useMasterKey: true });
    
    let totalComponents = 0;
    for (const app of apps) {
      const componentsQuery = app.relation('customComponents').query();
      const count = await componentsQuery.count({ useMasterKey: true });
      totalComponents += count;
    }
    
    if (totalComponents >= maxComponents) {
      throw new Parse.Error(
        Parse.Error.OPERATION_FORBIDDEN,
        `You have reached the maximum number of custom components (${maxComponents}) for your plan.`
      );
    }
    
    // ACL is set by the frontend with role-based permissions
  }
  
  // Validate required fields
  if (!component.get('name')) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Component name is required');
  }
  
  // Validate component name format (PascalCase, no spaces)
  const name = component.get('name');
  if (!/^[A-Z][a-zA-Z0-9]*$/.test(name)) {
    throw new Parse.Error(
      Parse.Error.VALIDATION_ERROR, 
      'Component name must be PascalCase (start with uppercase, no spaces or special characters)'
    );
  }
  
  if (!component.get('draftCode')) {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Component code is required');
  }
  
  // Validate properties array if provided
  const properties = component.get('properties');
  if (properties !== undefined) {
    if (!Array.isArray(properties)) {
      throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'Properties must be an array');
    }
    
    for (let i = 0; i < properties.length; i++) {
      if (!validateProperty(properties[i])) {
        throw new Parse.Error(
          Parse.Error.VALIDATION_ERROR, 
          `Invalid property at index ${i}. Each property must have name (string), type (string), and required (boolean).`
        );
      }
    }
  }
  
  // Validate acceptsChildren if provided
  const acceptsChildren = component.get('acceptsChildren');
  if (acceptsChildren !== undefined && typeof acceptsChildren !== 'boolean') {
    throw new Parse.Error(Parse.Error.VALIDATION_ERROR, 'acceptsChildren must be a boolean');
  }
});

/**
 * afterSave: AppCustomComponent
 * - Log component changes
 */
Parse.Cloud.afterSave('AppCustomComponent', async (request) => {
  const component = request.object;
  const isNew = !request.original;
  
  if (isNew) {
    console.log(`New custom component created: ${component.get('name')}`);
  }
});
